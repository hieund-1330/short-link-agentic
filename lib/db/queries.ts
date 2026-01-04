import type { ShortURL } from '@/drizzle/schema'
import { shortUrls } from '@/drizzle/schema'
import { db } from '@/lib/db'
import { and, desc, eq, sql } from 'drizzle-orm'

export interface CreateUrlData {
  shortCode: string
  originalUrl: string
  customAlias?: string | null
}

export interface UpdateUrlData {
  originalUrl?: string
  customAlias?: string | null
  isActive?: boolean
}

export interface UrlListOptions {
  page?: number
  limit?: number
  search?: string
  sortBy?: 'createdAt' | 'clickCount'
  sortOrder?: 'asc' | 'desc'
}

export interface UrlListResult {
  urls: ShortURL[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export class UrlQueries {
  /**
   * Create a new short URL
   */
  static async createUrl(data: CreateUrlData): Promise<ShortURL> {
    const result = await db.insert(shortUrls).values({
      shortCode: data.shortCode,
      originalUrl: data.originalUrl,
      customAlias: data.customAlias,
    }).returning()
    
    return result[0]
  }

  /**
   * Get URL by short code
   */
  static async getUrlByShortCode(shortCode: string): Promise<ShortURL | null> {
    const result = await db
      .select()
      .from(shortUrls)
      .where(and(
        eq(shortUrls.shortCode, shortCode),
        eq(shortUrls.isActive, true)
      ))
      .limit(1)
    
    return result.length > 0 ? result[0] : null
  }

  /**
   * Get URL by custom alias
   */
  static async getUrlByAlias(alias: string): Promise<ShortURL | null> {
    const result = await db
      .select()
      .from(shortUrls)
      .where(and(
        eq(shortUrls.customAlias, alias),
        eq(shortUrls.isActive, true)
      ))
      .limit(1)
    
    return result.length > 0 ? result[0] : null
  }

  /**
   * Get URL by ID
   */
  static async getUrlById(id: string): Promise<ShortURL | null> {
    const result = await db
      .select()
      .from(shortUrls)
      .where(eq(shortUrls.id, id))
      .limit(1)
    
    return result.length > 0 ? result[0] : null
  }

  /**
   * Check if short code exists
   */
  static async shortCodeExists(shortCode: string): Promise<boolean> {
    const result = await db
      .select({ id: shortUrls.id })
      .from(shortUrls)
      .where(eq(shortUrls.shortCode, shortCode))
      .limit(1)
    
    return result.length > 0
  }

  /**
   * Check if custom alias exists
   */
  static async aliasExists(alias: string): Promise<boolean> {
    const result = await db
      .select({ id: shortUrls.id })
      .from(shortUrls)
      .where(eq(shortUrls.customAlias, alias))
      .limit(1)
    
    return result.length > 0
  }

  /**
   * Update URL by ID
   */
  static async updateUrl(id: string, data: UpdateUrlData): Promise<ShortURL | null> {
    const result = await db
      .update(shortUrls)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.id, id))
      .returning()
    
    return result.length > 0 ? result[0] : null
  }

  /**
   * Update URL by short code
   */
  static async updateUrlByShortCode(shortCode: string, data: UpdateUrlData): Promise<ShortURL | null> {
    const result = await db
      .update(shortUrls)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(shortUrls.shortCode, shortCode))
      .returning()
    
    return result.length > 0 ? result[0] : null
  }

  /**
   * Increment click count for a short URL
   */
  static async incrementClickCount(shortCode: string): Promise<void> {
    await db
      .update(shortUrls)
      .set({ 
        clickCount: sql`${shortUrls.clickCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(shortUrls.shortCode, shortCode))
  }

  /**
   * Deactivate URL by short code
   */
  static async deactivateUrl(shortCode: string): Promise<boolean> {
    const result = await db
      .update(shortUrls)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(shortUrls.shortCode, shortCode))
      .returning({ id: shortUrls.id })
    
    return result.length > 0
  }

  /**
   * Activate URL by short code
   */
  static async activateUrl(shortCode: string): Promise<boolean> {
    const result = await db
      .update(shortUrls)
      .set({ 
        isActive: true,
        updatedAt: new Date()
      })
      .where(eq(shortUrls.shortCode, shortCode))
      .returning({ id: shortUrls.id })
    
    return result.length > 0
  }

  /**
   * Delete URL by short code (soft delete by deactivating)
   */
  static async deleteUrl(shortCode: string): Promise<boolean> {
    return this.deactivateUrl(shortCode)
  }

  /**
   * Get list of URLs with pagination and filtering
   */
  static async getUrlList(options: UrlListOptions = {}): Promise<UrlListResult> {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options

    const offset = (page - 1) * limit

    // Build where conditions
    const whereConditions = []

    // Add search condition if provided
    if (search) {
      whereConditions.push(
        sql`(${shortUrls.originalUrl} ILIKE ${'%' + search + '%'} OR ${shortUrls.shortCode} ILIKE ${'%' + search + '%'} OR ${shortUrls.customAlias} ILIKE ${'%' + search + '%'})`
      )
    }

    // Build order by condition
    const orderByColumn = sortBy === 'clickCount' ? shortUrls.clickCount : shortUrls.createdAt
    const orderByDirection = sortOrder === 'asc' ? orderByColumn : desc(orderByColumn)

    // Get total count
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(shortUrls)
    
    if (whereConditions.length > 0) {
      countQuery.where(sql`${whereConditions.join(' AND ')}`)
    }

    const [{ count }] = await countQuery

    // Get URLs
    const urlsQuery = db
      .select()
      .from(shortUrls)
      .orderBy(orderByDirection)
      .limit(limit)
      .offset(offset)
    
    if (whereConditions.length > 0) {
      urlsQuery.where(sql`${whereConditions.join(' AND ')}`)
    }

    const urls = await urlsQuery

    return {
      urls,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    }
  }

  /**
   * Get URLs by creation date range
   */
  static async getUrlsByDateRange(
    startDate: Date,
    endDate: Date,
    options: UrlListOptions = {}
  ): Promise<UrlListResult> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options

    const offset = (page - 1) * limit

    const whereCondition = sql`${shortUrls.createdAt} >= ${startDate} AND ${shortUrls.createdAt} <= ${endDate}`

    // Get total count
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(shortUrls)
      .where(whereCondition)

    // Get URLs
    const orderByColumn = sortBy === 'clickCount' ? shortUrls.clickCount : shortUrls.createdAt
    const orderByDirection = sortOrder === 'asc' ? orderByColumn : desc(orderByColumn)

    const urls = await db
      .select()
      .from(shortUrls)
      .where(whereCondition)
      .orderBy(orderByDirection)
      .limit(limit)
      .offset(offset)

    return {
      urls,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    }
  }

  /**
   * Get popular URLs by click count
   */
  static async getPopularUrls(limit: number = 10): Promise<ShortURL[]> {
    return await db
      .select()
      .from(shortUrls)
      .where(eq(shortUrls.isActive, true))
      .orderBy(desc(shortUrls.clickCount))
      .limit(limit)
  }

  /**
   * Get URL statistics
   */
  static async getUrlStatistics(): Promise<{
    totalUrls: number
    activeUrls: number
    totalClicks: number
    averageClicksPerUrl: number
  }> {
    // Get total URLs
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(shortUrls)

    // Get active URLs
    const [{ active }] = await db
      .select({ active: sql<number>`count(*)` })
      .from(shortUrls)
      .where(eq(shortUrls.isActive, true))

    // Get total clicks
    const [{ clicks }] = await db
      .select({ clicks: sql<number>`sum(${shortUrls.clickCount})` })
      .from(shortUrls)
      .where(eq(shortUrls.isActive, true))

    return {
      totalUrls: total,
      activeUrls: active,
      totalClicks: clicks || 0,
      averageClicksPerUrl: active > 0 ? Math.round((clicks || 0) / active) : 0,
    }
  }

  /**
   * Bulk insert URLs (for migration or testing)
   */
  static async bulkInsertUrls(urls: CreateUrlData[]): Promise<ShortURL[]> {
    return await db.insert(shortUrls).values(urls).returning()
  }

  /**
   * Clean up inactive URLs older than specified date
   */
  static async cleanupInactiveUrls(olderThan: Date): Promise<number> {
    const result = await db
      .delete(shortUrls)
      .where(sql`${shortUrls.isActive} = false AND ${shortUrls.updatedAt} < ${olderThan}`)
      .returning({ id: shortUrls.id })
    
    return result.length
  }
}
