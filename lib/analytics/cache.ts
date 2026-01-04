import Redis from 'ioredis'
import { AnalyticsData, TimeSeriesData } from './queries'

// Redis client initialization
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')

// Cache configuration
const CACHE_TTL = parseInt(process.env.ANALYTICS_CACHE_TTL || '300') // 5 minutes default
const REALTIME_CACHE_TTL = 60 // 1 minute for real-time data

// Cache key generators
const CACHE_KEYS = {
  dashboard: (shortCode: string) => `analytics:dashboard:${shortCode}`,
  realtime: (shortCode: string) => `analytics:realtime:${shortCode}`,
  timeseries: (shortCode: string, filters: string) => `analytics:timeseries:${shortCode}:${filters}`,
  export: (shortCode: string, hash: string) => `export:${shortCode}:${hash}`,
}

// Cache interface
interface CacheEntry<T> {
  data: T
  lastUpdated: string
  ttl: number
}

// Dashboard cache
export async function getCachedDashboardData(shortCode: string): Promise<AnalyticsData | null> {
  try {
    const cached = await redis.get(CACHE_KEYS.dashboard(shortCode))
    if (!cached) return null

    const entry: CacheEntry<AnalyticsData> = JSON.parse(cached)
    
    // Check if cache is still valid
    const age = Date.now() - new Date(entry.lastUpdated).getTime()
    if (age > entry.ttl * 1000) {
      await redis.del(CACHE_KEYS.dashboard(shortCode))
      return null
    }

    return entry.data
  } catch (error) {
    console.error('Cache read error:', error)
    return null
  }
}

export async function setCachedDashboardData(
  shortCode: string, 
  data: AnalyticsData, 
  ttl: number = CACHE_TTL
): Promise<void> {
  try {
    const entry: CacheEntry<AnalyticsData> = {
      data,
      lastUpdated: new Date().toISOString(),
      ttl
    }
    
    await redis.setex(
      CACHE_KEYS.dashboard(shortCode), 
      ttl, 
      JSON.stringify(entry)
    )
  } catch (error) {
    console.error('Cache write error:', error)
  }
}

// Real-time cache
export async function getCachedRealtimeData(shortCode: string): Promise<AnalyticsData | null> {
  try {
    const cached = await redis.get(CACHE_KEYS.realtime(shortCode))
    if (!cached) return null

    const entry: CacheEntry<AnalyticsData> = JSON.parse(cached)
    
    // Real-time cache expires quickly
    const age = Date.now() - new Date(entry.lastUpdated).getTime()
    if (age > REALTIME_CACHE_TTL * 1000) {
      await redis.del(CACHE_KEYS.realtime(shortCode))
      return null
    }

    return entry.data
  } catch (error) {
    console.error('Real-time cache read error:', error)
    return null
  }
}

export async function setCachedRealtimeData(
  shortCode: string, 
  data: AnalyticsData
): Promise<void> {
  try {
    const entry: CacheEntry<AnalyticsData> = {
      data,
      lastUpdated: new Date().toISOString(),
      ttl: REALTIME_CACHE_TTL
    }
    
    await redis.setex(
      CACHE_KEYS.realtime(shortCode), 
      REALTIME_CACHE_TTL, 
      JSON.stringify(entry)
    )
  } catch (error) {
    console.error('Real-time cache write error:', error)
  }
}

// Time series cache
export async function getCachedTimeSeriesData(
  shortCode: string, 
  filters: string
): Promise<TimeSeriesData[] | null> {
  try {
    const cached = await redis.get(CACHE_KEYS.timeseries(shortCode, filters))
    if (!cached) return null

    const entry: CacheEntry<TimeSeriesData[]> = JSON.parse(cached)
    
    // Check if cache is still valid
    const age = Date.now() - new Date(entry.lastUpdated).getTime()
    if (age > entry.ttl * 1000) {
      await redis.del(CACHE_KEYS.timeseries(shortCode, filters))
      return null
    }

    return entry.data
  } catch (error) {
    console.error('Time series cache read error:', error)
    return null
  }
}

export async function setCachedTimeSeriesData(
  shortCode: string, 
  filters: string,
  data: TimeSeriesData[], 
  ttl: number = CACHE_TTL
): Promise<void> {
  try {
    const entry: CacheEntry<TimeSeriesData[]> = {
      data,
      lastUpdated: new Date().toISOString(),
      ttl
    }
    
    await redis.setex(
      CACHE_KEYS.timeseries(shortCode, filters), 
      ttl, 
      JSON.stringify(entry)
    )
  } catch (error) {
    console.error('Time series cache write error:', error)
  }
}

// Export cache
export async function getCachedExportData(
  shortCode: string, 
  hash: string
): Promise<string | null> {
  try {
    return await redis.get(CACHE_KEYS.export(shortCode, hash))
  } catch (error) {
    console.error('Export cache read error:', error)
    return null
  }
}

export async function setCachedExportData(
  shortCode: string, 
  hash: string,
  data: string,
  ttl: number = 7 * 24 * 60 * 60 // 7 days
): Promise<void> {
  try {
    await redis.setex(CACHE_KEYS.export(shortCode, hash), ttl, data)
  } catch (error) {
    console.error('Export cache write error:', error)
  }
}

// Cache invalidation
export async function invalidateAnalyticsCache(shortCode: string): Promise<void> {
  try {
    const keys = await redis.keys(`analytics:*:${shortCode}*`)
    if (keys.length > 0) {
      await redis.del(...keys)
    }
  } catch (error) {
    console.error('Cache invalidation error:', error)
  }
}

// Cache warming for popular URLs
export async function warmAnalyticsCache(shortCode: string): Promise<void> {
  try {
    // This would be called by a background job
    // to pre-populate cache for frequently accessed URLs
    const { getAnalyticsData } = await import('./queries')
    const data = await getAnalyticsData(shortCode)
    await setCachedDashboardData(shortCode, data)
  } catch (error) {
    console.error('Cache warming error:', error)
  }
}

// Cache statistics
export async function getCacheStats(): Promise<{
  totalKeys: number
  analyticsKeys: number
  memoryUsage: string
}> {
  try {
    const totalKeys = await redis.dbsize()
    const analyticsKeys = await redis.keys('analytics:*')
    const info = await redis.info('memory')
    
    // Parse memory usage from Redis info
    const memoryMatch = info.match(/used_memory_human:(.+)/)
    const memoryUsage = memoryMatch ? memoryMatch[1].trim() : 'unknown'
    
    return {
      totalKeys,
      analyticsKeys: analyticsKeys.length,
      memoryUsage
    }
  } catch (error) {
    console.error('Cache stats error:', error)
    return {
      totalKeys: 0,
      analyticsKeys: 0,
      memoryUsage: 'unknown'
    }
  }
}

// Cache cleanup for expired data
export async function cleanupExpiredCache(): Promise<void> {
  try {
    // Redis automatically handles expired keys, but we can 
    // manually clean up export files older than 7 days
    const exportKeys = await redis.keys('export:*')
    
    for (const key of exportKeys) {
      const ttl = await redis.ttl(key)
      if (ttl === -1) { // No expiry set, clean up old exports
        const parts = key.split(':')
        if (parts.length >= 3) {
          const [, shortCode, hash] = parts
          // Check if export is older than 7 days by checking metadata
          const data = await redis.get(key)
          if (data) {
            try {
              const parsed = JSON.parse(data)
              if (parsed.createdAt) {
                const age = Date.now() - new Date(parsed.createdAt).getTime()
                if (age > 7 * 24 * 60 * 60 * 1000) { // 7 days
                  await redis.del(key)
                }
              }
            } catch {
              // Not JSON, delete it
              await redis.del(key)
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Cache cleanup error:', error)
  }
}

export default redis
