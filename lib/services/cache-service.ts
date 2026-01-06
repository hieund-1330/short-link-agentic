import { logger } from '@/lib/logger'
import { cacheKeys, cacheTTL, connectRedis, redis } from '@/lib/redis'

export interface CacheStats {
  hits: number
  misses: number
  hitRate: number
}

export class CacheService {
  private static stats = {
    hits: 0,
    misses: 0,
  }

  /**
   * Cache a URL with its short code
   */
  static async cacheUrl(shortCode: string, originalUrl: string): Promise<void> {
    try {
      await connectRedis()
      await redis.setEx(cacheKeys.url(shortCode), cacheTTL.url, originalUrl)
      logger.debug('URL cached', { shortCode })
    } catch (error) {
      logger.warn('Failed to cache URL', { shortCode, error })
    }
  }

  /**
   * Get cached URL by short code
   */
  static async getCachedUrl(shortCode: string): Promise<string | null> {
    try {
      await connectRedis()
      const result = await redis.get(cacheKeys.url(shortCode))
      
      if (result) {
        this.stats.hits++
        logger.debug('Cache hit for URL', { shortCode })
        return result
      } else {
        this.stats.misses++
        logger.debug('Cache miss for URL', { shortCode })
        return null
      }
    } catch (error) {
      logger.warn('Failed to get cached URL', { shortCode, error })
      this.stats.misses++
      return null
    }
  }

  /**
   * Cache a custom alias with its short code
   */
  static async cacheAlias(alias: string, shortCode: string): Promise<void> {
    try {
      await connectRedis()
      await redis.setEx(cacheKeys.alias(alias), cacheTTL.alias, shortCode)
      logger.debug('Alias cached', { alias, shortCode })
    } catch (error) {
      logger.warn('Failed to cache alias', { alias, error })
    }
  }

  /**
   * Get cached short code by alias
   */
  static async getCachedAlias(alias: string): Promise<string | null> {
    try {
      await connectRedis()
      const result = await redis.get(cacheKeys.alias(alias))
      
      if (result) {
        this.stats.hits++
        logger.debug('Cache hit for alias', { alias })
        return result
      } else {
        this.stats.misses++
        logger.debug('Cache miss for alias', { alias })
        return null
      }
    } catch (error) {
      logger.warn('Failed to get cached alias', { alias, error })
      this.stats.misses++
      return null
    }
  }

  /**
   * Cache URL statistics
   */
  static async cacheStats(shortCode: string, stats: { clickCount: number }): Promise<void> {
    try {
      await connectRedis()
      await redis.setEx(
        cacheKeys.stats(shortCode), 
        cacheTTL.stats, 
        JSON.stringify(stats)
      )
      logger.debug('Stats cached', { shortCode })
    } catch (error) {
      logger.warn('Failed to cache stats', { shortCode, error })
    }
  }

  /**
   * Get cached statistics
   */
  static async getCachedStats(shortCode: string): Promise<{ clickCount: number } | null> {
    try {
      await connectRedis()
      const result = await redis.get(cacheKeys.stats(shortCode))
      
      if (result) {
        this.stats.hits++
        logger.debug('Cache hit for stats', { shortCode })
        return JSON.parse(result)
      } else {
        this.stats.misses++
        logger.debug('Cache miss for stats', { shortCode })
        return null
      }
    } catch (error) {
      logger.warn('Failed to get cached stats', { shortCode, error })
      this.stats.misses++
      return null
    }
  }

  /**
   * Set rate limit for a key
   */
  static async setRateLimit(
    key: string, 
    windowMs: number, 
    maxRequests: number
  ): Promise<{ success: boolean; remaining: number; resetTime: number }> {
    try {
      await connectRedis()
      const now = Date.now()
      const windowStart = now - windowMs
      const rateLimitKey = cacheKeys.rateLimit(key)
      
      // Remove expired entries
      await redis.zRemRangeByScore(rateLimitKey, 0, windowStart)
      
      // Count current requests
      const currentRequests = await redis.zCard(rateLimitKey)
      
      if (currentRequests >= maxRequests) {
        // Get oldest request to calculate retry after
        const oldest = await redis.zRange(rateLimitKey, 0, 0)
        const retryAfter = oldest.length > 0 
          ? Math.ceil((parseInt(oldest[0]) + windowMs - now) / 1000)
          : Math.ceil(windowMs / 1000)
        
        return {
          success: false,
          remaining: 0,
          resetTime: now + windowMs,
        }
      }
      
      // Add current request
      await redis.zAdd(rateLimitKey, { score: now, value: `${now}-${Math.random()}` })
      await redis.expire(rateLimitKey, Math.ceil(windowMs / 1000))
      
      return {
        success: true,
        remaining: maxRequests - currentRequests - 1,
        resetTime: now + windowMs,
      }
    } catch (error) {
      logger.warn('Rate limit check failed', { key, error })
      // Fail open - allow request if Redis is down
      return {
        success: true,
        remaining: maxRequests,
        resetTime: Date.now() + windowMs,
      }
    }
  }

  /**
   * Invalidate URL cache
   */
  static async invalidateUrl(shortCode: string): Promise<{ deleted: number; success: boolean }> {
    try {
      await connectRedis()
      const urlKey = cacheKeys.url(shortCode)
      const statsKey = cacheKeys.stats(shortCode)
      
      // Delete both keys and get count
      const deletedCount = await redis.del([urlKey, statsKey])
      
      logger.debug('URL cache invalidated', { shortCode, deletedCount })
      
      return {
        deleted: deletedCount,
        success: true
      }
    } catch (error) {
      logger.warn('Failed to invalidate URL cache', { shortCode, error })
      return {
        deleted: 0,
        success: false
      }
    }
  }

  /**
   * Invalidate alias cache
   */
  static async invalidateAlias(alias: string): Promise<void> {
    try {
      await connectRedis()
      await redis.del(cacheKeys.alias(alias))
      logger.debug('Alias cache invalidated', { alias })
    } catch (error) {
      logger.warn('Failed to invalidate alias cache', { alias, error })
    }
  }

  /**
   * Clear all cache (for testing or emergency)
   */
  static async clearAll(): Promise<void> {
    try {
      await connectRedis()
      await redis.flushDb()
      logger.info('All cache cleared')
    } catch (error) {
      logger.error('Failed to clear cache', { error })
    }
  }

  /**
   * Get cache statistics
   */
  static getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: total > 0 ? Math.round((this.stats.hits / total) * 100) / 100 : 0,
    }
  }

  /**
   * Reset cache statistics
   */
  static resetStats(): void {
    this.stats.hits = 0
    this.stats.misses = 0
  }

  /**
   * Cache multiple URLs in batch
   */
  static async cacheUrlsBatch(urls: Array<{ shortCode: string; originalUrl: string }>): Promise<void> {
    try {
      await connectRedis()
      const pipeline = redis.multi()
      
      for (const url of urls) {
        pipeline.setEx(cacheKeys.url(url.shortCode), cacheTTL.url, url.originalUrl)
      }
      
      await pipeline.exec()
      logger.debug('Batch cached URLs', { count: urls.length })
    } catch (error) {
      logger.warn('Failed to batch cache URLs', { count: urls.length, error })
    }
  }

  /**
   * Get multiple cached URLs in batch
   */
  static async getCachedUrlsBatch(shortCodes: string[]): Promise<Map<string, string | null>> {
    const results = new Map<string, string | null>()
    
    try {
      await connectRedis()
      const keys = shortCodes.map(code => cacheKeys.url(code))
      const values = await redis.mGet(keys)
      
      shortCodes.forEach((code, index) => {
        const value = values[index]
        if (value) {
          this.stats.hits++
          results.set(code, value)
        } else {
          this.stats.misses++
          results.set(code, null)
        }
      })
      
      logger.debug('Batch get cached URLs', { count: shortCodes.length })
    } catch (error) {
      logger.warn('Failed to batch get cached URLs', { count: shortCodes.length, error })
      // Return null for all on error
      shortCodes.forEach(code => {
        this.stats.misses++
        results.set(code, null)
      })
    }
    
    return results
  }

  /**
   * Warm up cache with popular URLs
   */
  static async warmUpCache(popularUrls: Array<{ shortCode: string; originalUrl: string }>): Promise<void> {
    logger.info('Warming up cache', { count: popularUrls.length })
    await this.cacheUrlsBatch(popularUrls)
    logger.info('Cache warm up completed')
  }

  /**
   * Get cache size (number of keys)
   */
  static async getCacheSize(): Promise<number> {
    try {
      await connectRedis()
      return await redis.dbSize()
    } catch (error) {
      logger.warn('Failed to get cache size', { error })
      return 0
    }
  }

  /**
   * Check cache health
   */
  static async checkHealth(): Promise<{ status: 'healthy' | 'unhealthy'; latency?: number }> {
    const start = Date.now()
    
    try {
      await connectRedis()
      await redis.ping()
      const latency = Date.now() - start
      
      return {
        status: latency < 100 ? 'healthy' : 'unhealthy',
        latency,
      }
    } catch (error) {
      logger.warn('Cache health check failed', { error })
      return { status: 'unhealthy' }
    }
  }
}

// Export singleton instance
export const cacheService = CacheService
