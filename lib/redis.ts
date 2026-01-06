import { createClient } from 'redis'

// Create Redis client
const redisUrl = process.env.REDIS_URL
if (!redisUrl) {
  throw new Error('REDIS_URL is not set')
}

export const redis = createClient({
  url: redisUrl,
  socket: {
    connectTimeout: 5000,
  },
  // Disable retry in serverless environments
  disableOfflineQueue: false,
})

// Redis connection helper
export async function connectRedis() {
  if (!redis.isOpen) {
    try {
      await redis.connect()
      console.log('Connected to Redis')
    } catch (error) {
      console.error('Failed to connect to Redis:', error)
      throw error
    }
  }
  return redis
}

// Graceful shutdown
export async function disconnectRedis() {
  if (redis.isOpen) {
    try {
      await redis.quit()
      console.log('Disconnected from Redis')
    } catch (error) {
      console.error('Error disconnecting from Redis:', error)
      throw error
    }
  }
}

// Cache key helpers
export const cacheKeys = {
  url: (shortCode: string) => `link:${shortCode}`,
  alias: (customAlias: string) => `alias:${customAlias}`,
  stats: (shortCode: string) => `stats:${shortCode}`,
  rateLimit: (ip: string) => `rate_limit:${ip}`,
}

// TTL constants (in seconds)
export const cacheTTL = {
  url: 3600, // 1 hour
  alias: 3600, // 1 hour
  stats: 300, // 5 minutes
  rateLimit: 60, // 1 minute
}
