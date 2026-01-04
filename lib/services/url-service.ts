import type { ShortURL } from '@/drizzle/schema'
import { shortUrls } from '@/drizzle/schema'
import { db } from '@/lib/db'
import { NotFoundError, ValidationError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { cacheKeys, cacheTTL, connectRedis, redis } from '@/lib/redis'
import { generateUniqueShortCode, isValidCustomAlias, isValidShortCode } from '@/lib/url-generator'
import { sanitizeAlias, sanitizeUrl, validateUrl } from '@/lib/validators'
import { and, eq, sql } from 'drizzle-orm'

export interface CreateUrlInput {
  originalUrl: string
  customAlias?: string
}

export interface CreateUrlResult {
  id: string
  shortCode: string
  shortUrl: string
  originalUrl: string
  customAlias?: string
  createdAt: Date
}

export interface GetUrlResult {
  id: string
  shortCode: string
  originalUrl: string
  customAlias?: string
  createdAt: Date
  updatedAt: Date
  clickCount: number
  isActive: boolean
}

export class UrlService {
  private domainName: string

  constructor() {
    this.domainName = process.env.DOMAIN_NAME || 'localhost:3000'
  }

  /**
   * Create a new short URL
   */
  async createShortUrl(input: CreateUrlInput): Promise<CreateUrlResult> {
    logger.info('Creating short URL service', { 
      originalUrl: input.originalUrl,
      hasCustomAlias: !!input.customAlias 
    })

    // Validate and sanitize URL
    if (!validateUrl(input.originalUrl)) {
      throw new ValidationError('Invalid URL format')
    }
    const sanitizedUrl = sanitizeUrl(input.originalUrl)

    // Validate custom alias if provided
    if (input.customAlias) {
      if (!isValidCustomAlias(input.customAlias)) {
        throw new ValidationError('Custom alias must be 3-20 characters, alphanumeric, hyphen, or underscore')
      }
      input.customAlias = sanitizeAlias(input.customAlias)
    }

    // Generate unique short code
    const shortCode = await generateUniqueShortCode(input.customAlias)

    // Save to database
    const newUrl = await db.insert(shortUrls).values({
      shortCode,
      originalUrl: sanitizedUrl,
      customAlias: input.customAlias || null,
    }).returning()

    // Cache the URL
    await this.cacheUrl(shortCode, sanitizedUrl)

    // Cache alias if provided
    if (input.customAlias) {
      await this.cacheAlias(input.customAlias, shortCode)
    }

    const result: CreateUrlResult = {
      id: newUrl[0].id,
      shortCode,
      shortUrl: `https://${this.domainName}/${shortCode}`,
      originalUrl: sanitizedUrl,
      customAlias: input.customAlias,
      createdAt: newUrl[0].createdAt,
    }

    logger.info('Short URL created successfully', { 
      shortCode,
      shortUrl: result.shortUrl 
    })

    return result
  }

  /**
   * Get URL by short code
   */
  async getUrlByShortCode(shortCode: string): Promise<GetUrlResult> {
    if (!isValidShortCode(shortCode)) {
      throw new ValidationError('Invalid short code format')
    }

    // Try cache first
    const cachedUrl = await this.getCachedUrl(shortCode)
    if (cachedUrl) {
      // We need to get full details from database
      const urlRecord = await this.getUrlFromDatabase(shortCode)
      if (urlRecord) {
        return urlRecord
      }
    }

    // Get from database
    const urlRecord = await this.getUrlFromDatabase(shortCode)
    if (!urlRecord) {
      throw new NotFoundError('Short URL not found')
    }

    // Cache for future requests
    await this.cacheUrl(shortCode, urlRecord.originalUrl)

    return urlRecord
  }

  /**
   * Get URL by custom alias
   */
  async getUrlByAlias(alias: string): Promise<GetUrlResult> {
    if (!isValidCustomAlias(alias)) {
      throw new ValidationError('Invalid alias format')
    }

    // Try cache first
    const cachedShortCode = await this.getCachedAlias(alias)
    if (cachedShortCode) {
      return this.getUrlByShortCode(cachedShortCode)
    }

    // Get from database
    const urlRecord = await db
      .select()
      .from(shortUrls)
      .where(and(eq(shortUrls.customAlias, alias), eq(shortUrls.isActive, true)))
      .limit(1)

    if (!urlRecord.length) {
      throw new NotFoundError('Alias not found')
    }

    // Cache for future requests
    await this.cacheAlias(alias, urlRecord[0].shortCode)
    await this.cacheUrl(urlRecord[0].shortCode, urlRecord[0].originalUrl)

    return this.formatUrlResult(urlRecord[0])
  }

  /**
   * Check if short code exists
   */
  async shortCodeExists(shortCode: string): Promise<boolean> {
    if (!isValidShortCode(shortCode) && !isValidCustomAlias(shortCode)) {
      return false
    }

    // Check cache first
    const cached = await this.getCachedUrl(shortCode)
    if (cached !== null) {
      return true
    }

    // Check database - check both shortCode and customAlias fields
    const result = await db
      .select({ id: shortUrls.id })
      .from(shortUrls)
      .where(
        // Check if it matches either shortCode or customAlias
        sql`(${shortUrls.shortCode} = ${shortCode} OR ${shortUrls.customAlias} = ${shortCode})`
      )
      .limit(1)

    return result.length > 0
  }

  /**
   * Check if custom alias exists
   */
  async aliasExists(alias: string): Promise<boolean> {
    if (!isValidCustomAlias(alias)) {
      return false
    }

    // Check cache first
    const cached = await this.getCachedAlias(alias)
    if (cached !== null) {
      return true
    }

    // Check database
    const result = await db
      .select({ id: shortUrls.id })
      .from(shortUrls)
      .where(eq(shortUrls.customAlias, alias))
      .limit(1)

    return result.length > 0
  }

  /**
   * Increment click count for a short URL
   */
  async incrementClickCount(shortCode: string): Promise<void> {
    await db
      .update(shortUrls)
      .set({ 
        clickCount: sql`${shortUrls.clickCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(shortUrls.shortCode, shortCode))

    // Invalidate cache to force refresh on next request
    await this.invalidateUrlCache(shortCode)
  }

  /**
   * Deactivate a short URL
   */
  async deactivateUrl(shortCode: string): Promise<void> {
    await db
      .update(shortUrls)
      .set({ 
        isActive: false,
        updatedAt: new Date()
      })
      .where(eq(shortUrls.shortCode, shortCode))

    await this.invalidateUrlCache(shortCode)
  }

  // Private helper methods

  private async getUrlFromDatabase(shortCode: string): Promise<GetUrlResult | null> {
    const urlRecord = await db
      .select()
      .from(shortUrls)
      .where(and(eq(shortUrls.shortCode, shortCode), eq(shortUrls.isActive, true)))
      .limit(1)

    return urlRecord.length ? this.formatUrlResult(urlRecord[0]) : null
  }

  private formatUrlResult(record: ShortURL): GetUrlResult {
    return {
      id: record.id,
      shortCode: record.shortCode,
      originalUrl: record.originalUrl,
      customAlias: record.customAlias || undefined,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      clickCount: record.clickCount,
      isActive: record.isActive,
    }
  }

  private async cacheUrl(shortCode: string, originalUrl: string): Promise<void> {
    try {
      await connectRedis()
      await redis.setEx(cacheKeys.url(shortCode), cacheTTL.url, originalUrl)
    } catch (error) {
      logger.warn('Failed to cache URL', { shortCode, error })
    }
  }

  private async getCachedUrl(shortCode: string): Promise<string | null> {
    try {
      await connectRedis()
      return await redis.get(cacheKeys.url(shortCode))
    } catch (error) {
      logger.warn('Failed to get cached URL', { shortCode, error })
      return null
    }
  }

  private async cacheAlias(alias: string, shortCode: string): Promise<void> {
    try {
      await connectRedis()
      await redis.setEx(cacheKeys.alias(alias), cacheTTL.alias, shortCode)
    } catch (error) {
      logger.warn('Failed to cache alias', { alias, error })
    }
  }

  private async getCachedAlias(alias: string): Promise<string | null> {
    try {
      await connectRedis()
      return await redis.get(cacheKeys.alias(alias))
    } catch (error) {
      logger.warn('Failed to get cached alias', { alias, error })
      return null
    }
  }

  private async invalidateUrlCache(shortCode: string): Promise<void> {
    try {
      await connectRedis()
      await redis.del(cacheKeys.url(shortCode))
    } catch (error) {
      logger.warn('Failed to invalidate URL cache', { shortCode, error })
    }
  }
}

// Export singleton instance
export const urlService = new UrlService()
