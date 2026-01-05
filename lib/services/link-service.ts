import { shortUrls } from '@/drizzle/schema';
import { linkCache } from '@/lib/cache/link-cache';
import { db } from '@/lib/db';
import type { LinkDetail, LinkSummary } from '@/lib/db/links-queries';
import {
  getLinkByShortCode,
  getLinkList,
  logLinkActivity,
  searchLinks,
} from '@/lib/db/links-queries';
import type { PaginationOptions, PaginationResult } from '@/lib/utils/pagination';
import { and, eq, gt, isNotNull } from 'drizzle-orm/sql';
import { cacheService } from './cache-service';

export interface LinkServiceOptions extends PaginationOptions {
  search?: string;
  active?: boolean;
}

export class LinkService {
  // Get list of links with caching
  static async getLinks(options: LinkServiceOptions = {}): Promise<PaginationResult<LinkSummary>> {
    const { search, ...paginationOptions } = options;

    // Generate cache key
    const cacheKey = search
      ? `search:${Buffer.from(search).toString('base64')}:${JSON.stringify(paginationOptions)}`
      : `list:${JSON.stringify(paginationOptions)}`;

    // Try to get from cache first
    const cached = await linkCache.get<PaginationResult<LinkSummary>>(cacheKey);
    if (cached) {
      return cached;
    }

    let result: PaginationResult<LinkSummary>;

    if (search) {
      result = await searchLinks(search, paginationOptions);
    } else {
      result = await getLinkList(paginationOptions);
    }

    // Cache the result for 5 minutes
    await linkCache.set(cacheKey, result, 300);

    return result;
  }

  // Get link details with caching
  static async getLink(shortCode: string): Promise<LinkDetail | null> {
    const cacheKey = `link:${shortCode}`;

    // Try cache first
    const cached = await linkCache.get<LinkDetail>(cacheKey);
    if (cached) {
      return cached;
    }

    const link = await getLinkByShortCode(shortCode);

    if (link) {
      // Cache for 10 minutes
      await linkCache.set(cacheKey, link, 600);
    }

    return link;
  }

  // Update link metadata
  static async updateLink(
    shortCode: string,
    updates: {
      title?: string;
      description?: string;
      tags?: string[];
      expiresAt?: Date;
      isActive?: boolean;
    },
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<LinkDetail | null> {
    // Get current link for activity logging
    const currentLink = await getLinkByShortCode(shortCode);
    if (!currentLink) {
      return null;
    }

    // Prepare update data
    const updateData: any = { ...updates, updatedAt: new Date() };

    if (updates.tags && Array.isArray(updates.tags)) {
      updateData.tags = updates.tags.join(',');
    }

    // Update in database
    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { eq } = await import('drizzle-orm/sql');

    await db.update(shortUrls).set(updateData).where(eq(shortUrls.shortCode, shortCode));

    // Log activity
    await logLinkActivity(
      currentLink.id,
      'updated',
      {
        title: currentLink.title,
        description: currentLink.description,
        tags: currentLink.tags,
        expiresAt: currentLink.expiresAt,
        isActive: currentLink.isActive,
      },
      updateData,
      metadata
    );

    // Invalidate cache
    await linkCache.invalidateLinkCaches(shortCode);

    // Return updated link
    return this.getLink(shortCode);
  }

  // Soft delete link by shortCode (for user-facing operations)
  static async deleteLinkByShortCode(
    shortCode: string,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ message: string; scheduledFor: Date; canRestore: boolean; restoreUntil: Date }> {
    const currentLink = await getLinkByShortCode(shortCode);
    if (!currentLink) {
      throw new Error('Link not found');
    }

    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { eq } = await import('drizzle-orm/sql');

    const scheduledFor = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

    await db
      .update(shortUrls)
      .set({
        deletedAt: new Date(),
        deleteScheduledAt: scheduledFor,
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.shortCode, shortCode));

    // Log activity
    await logLinkActivity(
      currentLink.id,
      'deleted',
      { isActive: currentLink.isActive, deletedAt: null },
      { isActive: false, deletedAt: new Date(), deleteScheduledAt: scheduledFor },
      metadata
    );

    // Invalidate cache
    await linkCache.invalidateLinkCaches(shortCode);

    // Also invalidate redirect cache to prevent access to deleted links
    await cacheService.invalidateUrl(shortCode);

    return {
      message: 'Link scheduled for deletion',
      scheduledFor,
      canRestore: true,
      restoreUntil: scheduledFor,
    };
  }

  // Restore deleted link
  static async restoreLink(
    shortCode: string,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<LinkDetail | null> {
    // Check if link can be restored
    const link = await db
      .select()
      .from(shortUrls)
      .where(
        and(
          eq(shortUrls.shortCode, shortCode),
          isNotNull(shortUrls.deletedAt),
          gt(shortUrls.deleteScheduledAt, new Date())
        )
      )
      .limit(1);

    if (link.length === 0) {
      throw new Error('Link not found or grace period expired');
    }

    // Restore the link
    await db
      .update(shortUrls)
      .set({
        deletedAt: null,
        deleteScheduledAt: null,
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.shortCode, shortCode));

    // Log activity
    await logLinkActivity(
      link[0].id,
      'restored',
      { deletedAt: link[0].deletedAt, isActive: false },
      { deletedAt: null, isActive: true },
      metadata
    );

    // Invalidate cache
    await linkCache.invalidateLinkCaches(shortCode);

    return this.getLink(shortCode);
  }

  // Toggle link active status
  static async toggleLink(
    shortCode: string,
    isActive: boolean,
    metadata?: { ipAddress?: string; userAgent?: string }
  ): Promise<LinkDetail | null> {
    const currentLink = await getLinkByShortCode(shortCode);
    if (!currentLink) {
      return null;
    }

    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { eq } = await import('drizzle-orm/sql');

    await db
      .update(shortUrls)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.shortCode, shortCode));

    // Log activity
    await logLinkActivity(
      currentLink.id,
      isActive ? 'activated' : 'deactivated',
      { isActive: currentLink.isActive },
      { isActive },
      metadata
    );

    // Invalidate cache FIRST before getting updated data
    await linkCache.invalidateLinkCaches(shortCode);

    // Also invalidate redirect cache to prevent access to deactivated links
    const { cacheService } = await import('./cache-service');
    await cacheService.invalidateUrl(shortCode);

    // Get fresh data from database (bypassing cache)
    return await getLinkByShortCode(shortCode);
  }

  // Get link statistics
  static async getLinkStats(shortCode: string) {
    const link = await getLinkByShortCode(shortCode);
    if (!link) {
      return null;
    }

    return {
      totalClicks: link.totalClicks,
      uniqueClicks: link.uniqueClicks,
      lastClickedAt: link.lastClickedAt,
      activityStatus: link.activityStatus,
      createdAt: link.createdAt,
      isActive: link.isActive,
    };
  }

  // Refresh materialized view
  static async refreshLinkSummary(): Promise<void> {
    const { db } = await import('@/lib/db');
    const { sql } = await import('drizzle-orm/sql');
    await db.execute(sql`REFRESH MATERIALIZED VIEW CONCURRENTLY link_summary`);

    // Invalidate all list caches
    await linkCache.invalidatePattern('links:list:*');
    await linkCache.invalidatePattern('list:*');
    await linkCache.invalidatePattern('search:*');
  }

  // Update link status by ID
  static async updateLinkStatus(linkId: string, isActive: boolean): Promise<void> {
    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { eq } = await import('drizzle-orm/sql');

    // Get shortCode before updating for cache invalidation
    const linkToUpdate = await db
      .select({ shortCode: shortUrls.shortCode })
      .from(shortUrls)
      .where(eq(shortUrls.id, linkId))
      .limit(1);

    await db
      .update(shortUrls)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.id, linkId));

    // Invalidate relevant caches including link detail cache
    await linkCache.invalidatePattern('links:list:*');
    await linkCache.invalidatePattern('list:*'); // Add this pattern
    await linkCache.invalidatePattern('link:*');

    // Invalidate specific link cache if we have the shortCode
    if (linkToUpdate.length > 0) {
      await linkCache.del(`link:${linkToUpdate[0].shortCode}`);
    }
  }

  // Delete link by ID (for admin/internal operations)
  static async deleteLink(linkId: string): Promise<void> {
    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { eq } = await import('drizzle-orm/sql');

    // Get shortCode before updating for cache invalidation
    const linkToDelete = await db
      .select({ shortCode: shortUrls.shortCode })
      .from(shortUrls)
      .where(eq(shortUrls.id, linkId))
      .limit(1);

    // Soft delete by setting isActive to false and deletedAt
    await db
      .update(shortUrls)
      .set({
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.id, linkId));

    // Invalidate relevant caches including link detail cache
    await linkCache.invalidatePattern('links:list:*');
    await linkCache.invalidatePattern('list:*'); // Add this pattern
    await linkCache.invalidatePattern('link:*');

    // Invalidate specific link cache if we have the shortCode
    if (linkToDelete.length > 0) {
      await linkCache.del(`link:${linkToDelete[0].shortCode}`);
      // Also invalidate redirect cache
      const { cacheService } = await import('./cache-service');
      await cacheService.invalidateUrl(linkToDelete[0].shortCode);
    }
  }

  // Update link tags
  static async updateLinkTags(linkId: string, tags: string): Promise<void> {
    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { eq } = await import('drizzle-orm/sql');

    // Get shortCode before updating for cache invalidation
    const linkToUpdate = await db
      .select({ shortCode: shortUrls.shortCode })
      .from(shortUrls)
      .where(eq(shortUrls.id, linkId))
      .limit(1);

    await db
      .update(shortUrls)
      .set({
        tags: tags || null,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.id, linkId));

    // Invalidate relevant caches including link detail cache
    await linkCache.invalidatePattern('links:list:*');
    await linkCache.invalidatePattern('list:*'); // Add this pattern
    await linkCache.invalidatePattern('link:*');

    // Invalidate specific link cache if we have the shortCode
    if (linkToUpdate.length > 0) {
      await linkCache.del(`link:${linkToUpdate[0].shortCode}`);
    }
  }

  // Bulk operations
  static async bulkUpdateStatus(linkIds: string[], isActive: boolean): Promise<void> {
    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { inArray } = await import('drizzle-orm/sql');

    // Get shortCodes before updating for cache invalidation
    const linksToUpdate = await db
      .select({ shortCode: shortUrls.shortCode })
      .from(shortUrls)
      .where(inArray(shortUrls.id, linkIds));

    await db
      .update(shortUrls)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(inArray(shortUrls.id, linkIds));

    // Invalidate relevant caches including link detail cache
    await linkCache.invalidatePattern('links:list:*');
    await linkCache.invalidatePattern('list:*'); // Add this pattern
    await linkCache.invalidatePattern('link:*');

    // Invalidate specific link caches
    for (const link of linksToUpdate) {
      await linkCache.del(`link:${link.shortCode}`);
    }
  }

  static async bulkDelete(linkIds: string[]): Promise<void> {
    const { db } = await import('@/lib/db');
    const { shortUrls } = await import('@/drizzle/schema');
    const { inArray } = await import('drizzle-orm/sql');

    // Get shortCodes before updating for cache invalidation
    const linksToDelete = await db
      .select({ shortCode: shortUrls.shortCode })
      .from(shortUrls)
      .where(inArray(shortUrls.id, linkIds));

    await db
      .update(shortUrls)
      .set({
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(inArray(shortUrls.id, linkIds));

    // Invalidate relevant caches including link detail cache
    await linkCache.invalidatePattern('links:list:*');
    await linkCache.invalidatePattern('list:*'); // Add this pattern
    await linkCache.invalidatePattern('link:*');

    // Invalidate specific link caches
    for (const link of linksToDelete) {
      await linkCache.del(`link:${link.shortCode}`);
      // Also invalidate redirect cache
      const { cacheService } = await import('./cache-service');
      await cacheService.invalidateUrl(link.shortCode);
    }
  }
}
