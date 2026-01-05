import { shortUrls } from '@/drizzle/schema'
import { analyticsLogger, ClickEventData } from '@/lib/analytics/logger'
import { metadataExtractor } from '@/lib/analytics/metadata'
import { db } from '@/lib/db'
import { logger } from '@/lib/logger'
import { eq } from 'drizzle-orm/sql'
import { cacheService } from './cache-service'

export interface RedirectRequest {
  ipAddress: string
  userAgent: string
  referer: string | null
}

export interface RedirectResult {
  found: boolean
  originalUrl?: string
  isActive: boolean
  redirectTime?: number
}

export class RedirectService {
  /**
   * Resolve a short URL to its original URL
   * Implements cache-first strategy for optimal performance
   */
  static async resolveUrl(
    shortCode: string, 
    request: RedirectRequest
  ): Promise<RedirectResult> {
    const startTime = Date.now()
    
    try {
      console.log('hieu1', shortCode);
      // Step 1: Check cache first
      const cachedUrl = await cacheService.getCachedUrl(shortCode)
      
      if (cachedUrl) {
        // Cache hit - log analytics asynchronously and return
        this.logClickAsync(shortCode, cachedUrl, request, Date.now() - startTime)
          .catch(error => logger.warn('Failed to log analytics', { error }))
        
        return {
          found: true,
          originalUrl: cachedUrl,
          isActive: true,
          redirectTime: Date.now() - startTime
        }
      }
      
      // Step 2: Cache miss - query database
      const result = await db
        .select({
          originalUrl: shortUrls.originalUrl,
          isActive: shortUrls.isActive,
          deletedAt: shortUrls.deletedAt
        })
        .from(shortUrls)
        .where(eq(shortUrls.shortCode, shortCode))
        .limit(1)
      
      if (result.length === 0) {
        return {
          found: false,
          isActive: false,
          redirectTime: Date.now() - startTime
        }
      }
      
      const { originalUrl, isActive, deletedAt } = result[0]
      const redirectTime = Date.now() - startTime
      
      // Check if link is deleted
      if (deletedAt) {
        return {
          found: false,
          isActive: false,
          redirectTime
        }
      }
      
      // Step 3: Cache the result for future requests
      if (isActive) {
        await cacheService.cacheUrl(shortCode, originalUrl)
      }
      
      // Step 4: Log analytics asynchronously
      this.logClickAsync(shortCode, originalUrl, request, redirectTime)
        .catch(error => logger.warn('Failed to log analytics', { error }))
      
      return {
        found: true,
        originalUrl,
        isActive,
        redirectTime
      }
      
    } catch (error) {
      logger.error('Error resolving URL', { shortCode, error })
      return {
        found: false,
        isActive: false,
        redirectTime: Date.now() - startTime
      }
    }
  }
  
  /**
   * Validate URL before redirect
   */
  static validateUrl(url: string): { valid: boolean; error?: string } {
    try {
      const parsedUrl = new URL(url)
      
      // Check protocol
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return { valid: false, error: 'Invalid protocol' }
      }
      
      // Block internal IPs and localhost
      const hostname = parsedUrl.hostname.toLowerCase()
      if (hostname === 'localhost' || 
          hostname.startsWith('127.') || 
          hostname.startsWith('192.168.') ||
          hostname.startsWith('10.') ||
          hostname.startsWith('172.')) {
        return { valid: false, error: 'Internal IP not allowed' }
      }
      
      return { valid: true }
    } catch (error) {
      return { valid: false, error: 'Invalid URL format' }
    }
  }
  
  /**
   * Log click asynchronously to avoid blocking redirect
   */
  private static async logClickAsync(
    shortCode: string,
    originalUrl: string,
    request: RedirectRequest,
    redirectTime: number
  ): Promise<void> {
    try {
      // Extract metadata from request
      const metadata = metadataExtractor.extractMetadata(
        request.ipAddress,
        request.userAgent,
        request.referer
      )
      
      // Prepare click event data
      const clickData: ClickEventData = {
        shortCode,
        originalUrl,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        referer: metadata.referer,
        redirectTime,
        country: metadata.country,
        city: metadata.city,
        deviceType: metadata.deviceType,
        browser: metadata.browser,
        os: metadata.os,
      }
      
      // Log the click event
      await analyticsLogger.logClick(clickData)
    } catch (error) {
      logger.warn('Failed to log analytics', { shortCode, error })
      // Don't throw - analytics failures shouldn't break redirects
    }
  }
  
  /**
   * Invalidate cache for a specific short code
   */
  static async invalidateCache(shortCode: string): Promise<void> {
    await cacheService.invalidateUrl(shortCode)
    logger.info('Cache invalidated', { shortCode })
  }
  
  /**
   * Warm up cache with multiple URLs
   */
  static async warmUpCache(shortCodes: string[]): Promise<void> {
    try {
      const urls = await db
        .select({
          shortCode: shortUrls.shortCode,
          originalUrl: shortUrls.originalUrl
        })
        .from(shortUrls)
        .where(eq(shortUrls.isActive, true))
      
      await cacheService.warmUpCache(urls)
      logger.info('Cache warm up completed', { count: urls.length })
    } catch (error) {
      logger.error('Failed to warm up cache', { error })
    }
  }
}

// Export singleton instance
export const redirectService = RedirectService
