import Redis from 'ioredis'

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

export interface CacheOptions {
  ttl?: number // Time to live in seconds
  key: string
}

export class LinkCache {
  private static instance: LinkCache
  private redis: Redis

  constructor() {
    this.redis = redis
  }

  static getInstance(): LinkCache {
    if (!LinkCache.instance) {
      LinkCache.instance = new LinkCache()
    }
    return LinkCache.instance
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const cached = await this.redis.get(key)
      return cached ? JSON.parse(cached) : null
    } catch (error) {
      console.error('Cache get error:', error)
      return null
    }
  }

  async set<T>(key: string, value: T, ttl: number = 300): Promise<void> {
    try {
      await this.redis.setex(key, ttl, JSON.stringify(value))
    } catch (error) {
      console.error('Cache set error:', error)
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.redis.del(key)
    } catch (error) {
      console.error('Cache delete error:', error)
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.redis.keys(pattern)
      if (keys.length > 0) {
        await this.redis.del(...keys)
      }
    } catch (error) {
      console.error('Cache invalidate pattern error:', error)
    }
  }

  // Cache keys for link management
  static keys = {
    linkList: (cursor?: string) => `links:list:${cursor || 'first'}`,
    linkStats: (shortCode: string) => `links:stats:${shortCode}`,
    searchResults: (query: string) => `search:${Buffer.from(query).toString('base64')}`,
    userLinks: (ip: string) => `user:${ip}:links`
  }

  // Invalidate all link-related caches
  async invalidateLinkCaches(shortCode?: string): Promise<void> {
    const patterns = [
      'links:list:*',
      'list:*', // Add this pattern to match LinkService cache keys
      'search:*'
    ]

    if (shortCode) {
      patterns.push(`links:stats:${shortCode}`)
      patterns.push(`link:${shortCode}`) // Also invalidate specific link cache
    } else {
      patterns.push('links:stats:*')
    }

    for (const pattern of patterns) {
      await this.invalidatePattern(pattern)
    }
  }

  // Debug method to check cache status
  async getCacheInfo(shortCode: string): Promise<{
    linkDetail: string | null;
    linkStats: string | null;
    relatedKeys: string[];
  }> {
    const linkDetailKey = `link:${shortCode}`
    const linkStatsKey = `links:stats:${shortCode}`
    
    const [linkDetail, linkStats, relatedKeys] = await Promise.all([
      this.redis.get(linkDetailKey),
      this.redis.get(linkStatsKey),
      this.redis.keys(`*${shortCode}*`)
    ])

    return {
      linkDetail,
      linkStats,
      relatedKeys
    }
  }
}

export const linkCache = LinkCache.getInstance()
