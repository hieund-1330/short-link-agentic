import { linkActivity, redirectStats, shortUrls } from '@/drizzle/schema';
import { db } from '@/lib/db';
import type { PaginationOptions, PaginationResult } from '@/lib/utils/pagination';
import { asc, count, desc, eq, gt, isNull, lt, sql } from 'drizzle-orm/sql';

// Link summary interface for the materialized view
export interface LinkSummary {
  id: string;
  shortCode: string;
  originalUrl: string;
  title: string | null;
  description: string | null;
  tags: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  totalClicks: number;
  uniqueClicks: number;
  lastClickedAt: Date | null;
  activityStatus: 'active' | 'recent' | 'inactive';
  expiresAt: Date | null;
}

// Link detail interface
export interface LinkDetail extends LinkSummary {
  qrCode?: string;
  analytics?: {
    summary: {
      totalClicks: number;
      uniqueClicks: number;
      averageClicksPerDay: number;
      peakDay: string;
    };
    timeSeries: Array<{
      date: string;
      clicks: number;
    }>;
    deviceBreakdown: {
      mobile: number;
      desktop: number;
      tablet: number;
    };
  };
}

// Get paginated list of links
export async function getLinkList(
  options: PaginationOptions = {}
): Promise<PaginationResult<LinkSummary>> {
  const { limit = 20, cursor, sort = 'createdAt', order = 'desc' } = options;

  // Build the base query
  let query = db
    .select({
      id: shortUrls.id,
      shortCode: shortUrls.shortCode,
      originalUrl: shortUrls.originalUrl,
      title: shortUrls.title,
      description: shortUrls.description,
      tags: shortUrls.tags,
      isActive: shortUrls.isActive,
      createdAt: shortUrls.createdAt,
      updatedAt: shortUrls.updatedAt,
      totalClicks: shortUrls.totalClicks,
      lastClickedAt: shortUrls.lastClickedAt,
      expiresAt: shortUrls.expiresAt,
      uniqueClicks: sql<number>`COALESCE(${redirectStats.uniqueClicks}, 0)`.as('uniqueClicks'),
      activityStatus: sql<string>`
        CASE 
          WHEN ${shortUrls.lastClickedAt} > NOW() - INTERVAL '24 hours' THEN 'active'
          WHEN ${shortUrls.lastClickedAt} > NOW() - INTERVAL '7 days' THEN 'recent'
          ELSE 'inactive'
        END
      `.as('activityStatus'),
    })
    .from(shortUrls)
    .leftJoin(redirectStats, eq(shortUrls.shortCode, redirectStats.shortCode))
    .where(isNull(shortUrls.deletedAt));

  // Apply sorting
  const sortColumn = getSortColumn(sort);
  if (order === 'desc') {
    query = query.orderBy(desc(sortColumn));
  } else {
    query = query.orderBy(asc(sortColumn));
  }

  // Apply cursor pagination
  if (cursor) {
    const cursorInfo = JSON.parse(Buffer.from(cursor, 'base64').toString('utf-8'));
    if (order === 'desc') {
      query = query.where(lt(sortColumn, cursorInfo.value));
    } else {
      query = query.where(gt(sortColumn, cursorInfo.value));
    }
  }

  // Execute query with one extra record to check if there are more
  const results = await query.limit(limit + 1);

  const hasMore = results.length > limit;
  const items = hasMore ? results.slice(0, -1) : results;

  // Generate next cursor
  let nextCursor: string | undefined;
  if (hasMore && items.length > 0) {
    const lastItem = items[items.length - 1];
    const sortValue = getSortValue(lastItem, sort);
    nextCursor = Buffer.from(
      JSON.stringify({
        id: lastItem.id,
        value: sortValue,
      })
    ).toString('base64');
  }

  // Get total count (approximate for performance)
  const totalCount = await getTotalCount();

  return {
    items,
    nextCursor,
    prevCursor: undefined, // Can be implemented for backward pagination
    hasMore,
    hasPrevious: false,
    total: totalCount,
  };
}

// Search links using full-text search
export async function searchLinks(
  query: string,
  options: PaginationOptions = {}
): Promise<PaginationResult<LinkSummary>> {
  const { limit = 20, cursor } = options;

  // Sanitize search query
  const sanitizedQuery = query.trim().slice(0, 100);
  if (!sanitizedQuery) {
    return getLinkList(options);
  }

  // Build search query
  let searchQuery = db
    .select({
      id: shortUrls.id,
      shortCode: shortUrls.shortCode,
      originalUrl: shortUrls.originalUrl,
      title: shortUrls.title,
      description: shortUrls.description,
      tags: shortUrls.tags,
      isActive: shortUrls.isActive,
      createdAt: shortUrls.createdAt,
      updatedAt: shortUrls.updatedAt,
      totalClicks: shortUrls.totalClicks,
      lastClickedAt: shortUrls.lastClickedAt,
      expiresAt: shortUrls.expiresAt,
      uniqueClicks: sql<number>`COALESCE(${redirectStats.uniqueClicks}, 0)`.as('uniqueClicks'),
      activityStatus: sql<string>`
        CASE 
          WHEN ${shortUrls.lastClickedAt} > NOW() - INTERVAL '24 hours' THEN 'active'
          WHEN ${shortUrls.lastClickedAt} > NOW() - INTERVAL '7 days' THEN 'recent'
          ELSE 'inactive'
        END
      `.as('activityStatus'),
      relevanceScore: sql<number>`
        ts_rank(
          to_tsvector('english', 
            COALESCE(${shortUrls.shortCode}, '') || ' ' || 
            COALESCE(${shortUrls.originalUrl}, '') || ' ' || 
            COALESCE(${shortUrls.title}, '') || ' ' || 
            COALESCE(${shortUrls.description}, '')
          ), 
          plainto_tsquery('english', ${sanitizedQuery})
        )
      `.as('relevanceScore'),
    })
    .from(shortUrls)
    .leftJoin(redirectStats, eq(shortUrls.shortCode, redirectStats.shortCode))
    .where(
      sql`
        ${shortUrls.deletedAt} IS NULL AND 
        to_tsvector('english', 
          COALESCE(${shortUrls.shortCode}, '') || ' ' || 
          COALESCE(${shortUrls.originalUrl}, '') || ' ' || 
          COALESCE(${shortUrls.title}, '') || ' ' || 
          COALESCE(${shortUrls.description}, '')
        ) @@ plainto_tsquery('english', ${sanitizedQuery})
      `
    )
    .orderBy(sql`relevanceScore DESC`, desc(shortUrls.createdAt));

  // Apply cursor pagination for search
  if (cursor) {
    const cursorInfo = JSON.parse(Buffer.from(cursor, 'base64').toString('utf-8'));
    searchQuery = searchQuery.where(
      sql`(relevanceScore < ${cursorInfo.relevanceScore}) OR (relevanceScore = ${cursorInfo.relevanceScore} AND ${shortUrls.id} < ${cursorInfo.id})`
    );
  }

  const results = await searchQuery.limit(limit + 1);

  const hasMore = results.length > limit;
  const items = hasMore ? results.slice(0, -1) : results;

  // Generate next cursor
  let nextCursor: string | undefined;
  if (hasMore && items.length > 0) {
    const lastItem = items[items.length - 1];
    nextCursor = Buffer.from(
      JSON.stringify({
        id: lastItem.id,
        relevanceScore: (lastItem as any).relevanceScore,
      })
    ).toString('base64');
  }

  return {
    items,
    nextCursor,
    prevCursor: undefined,
    hasMore,
    hasPrevious: false,
  };
}

// Get link details by short code
export async function getLinkByShortCode(shortCode: string): Promise<LinkDetail | null> {
  const result = await db
    .select({
      id: shortUrls.id,
      shortCode: shortUrls.shortCode,
      originalUrl: shortUrls.originalUrl,
      title: shortUrls.title,
      description: shortUrls.description,
      tags: shortUrls.tags,
      isActive: shortUrls.isActive,
      createdAt: shortUrls.createdAt,
      updatedAt: shortUrls.updatedAt,
      totalClicks: shortUrls.totalClicks,
      lastClickedAt: shortUrls.lastClickedAt,
      expiresAt: shortUrls.expiresAt,
      uniqueClicks: sql<number>`COALESCE(${redirectStats.uniqueClicks}, 0)`.as('uniqueClicks'),
    })
    .from(shortUrls)
    .leftJoin(redirectStats, eq(shortUrls.shortCode, redirectStats.shortCode))
    .where(eq(shortUrls.shortCode, shortCode))
    .limit(1);

  if (result.length === 0) {
    return null;
  }

  const link = result[0];

  // Get analytics data
  const analytics = await getLinkAnalytics(shortCode);

  return {
    ...link,
    activityStatus: link.lastClickedAt
      ? link.lastClickedAt > new Date(Date.now() - 24 * 60 * 60 * 1000)
        ? 'active'
        : link.lastClickedAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          ? 'recent'
          : 'inactive'
      : 'inactive',
    qrCode: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/qr/${shortCode}.png`,
    analytics,
  };
}

// Get link analytics
export async function getLinkAnalytics(shortCode: string) {
  // This would typically query the analytics tables
  // For now, return basic analytics
  const stats = await db
    .select({
      totalClicks: redirectStats.totalClicks,
      uniqueClicks: redirectStats.uniqueClicks,
      lastClickedAt: redirectStats.lastClickedAt,
    })
    .from(redirectStats)
    .where(eq(redirectStats.shortCode, shortCode))
    .limit(1);

  const statsData = stats[0] || { totalClicks: 0, uniqueClicks: 0, lastClickedAt: null };

  return {
    summary: {
      totalClicks: statsData.totalClicks,
      uniqueClicks: statsData.uniqueClicks,
      averageClicksPerDay: statsData.totalClicks > 0 ? Math.round(statsData.totalClicks / 30) : 0,
      peakDay: new Date().toISOString().split('T')[0], // Simplified
    },
    timeSeries: [], // Would be populated from daily_analytics table
    deviceBreakdown: {
      mobile: Math.round(statsData.totalClicks * 0.6),
      desktop: Math.round(statsData.totalClicks * 0.3),
      tablet: Math.round(statsData.totalClicks * 0.1),
    },
  };
}

// Log link activity
export async function logLinkActivity(
  linkId: string,
  action: string,
  oldValues?: any,
  newValues?: any,
  metadata?: { ipAddress?: string; userAgent?: string }
) {
  await db.insert(linkActivity).values({
    id: undefined, // Let database generate
    linkId,
    action,
    oldValues,
    newValues,
    ipAddress: metadata?.ipAddress,
    userAgent: metadata?.userAgent,
    createdAt: new Date(),
    actorId: null, // No authentication for MVP
  });
}

// Helper functions
function getSortColumn(sort: string): any {
  switch (sort) {
    case 'totalClicks':
      return shortUrls.totalClicks;
    case 'lastClickedAt':
      return shortUrls.lastClickedAt;
    case 'title':
      return shortUrls.title;
    case 'createdAt':
    default:
      return shortUrls.createdAt;
  }
}

function getSortValue(item: any, sort: string): any {
  switch (sort) {
    case 'totalClicks':
      return item.totalClicks;
    case 'lastClickedAt':
      return item.lastClickedAt;
    case 'title':
      return item.title || '';
    case 'createdAt':
    default:
      return item.createdAt;
  }
}

async function getTotalCount(): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(shortUrls)
    .where(isNull(shortUrls.deletedAt));

  return result[0]?.count || 0;
}
