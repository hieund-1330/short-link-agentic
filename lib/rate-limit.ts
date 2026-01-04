import { NextRequest, NextResponse } from 'next/server'
import { RateLimitError } from './errors'
import { connectRedis, redis } from './redis'

// Rate limit configurations
export const RATE_LIMITS = {
  // URL creation: 10 per minute per IP
  URL_CREATION: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 10,
    keyPrefix: 'url_creation',
  },
  // URL lookup: 100 per minute per IP
  URL_LOOKUP: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100,
    keyPrefix: 'url_lookup',
  },
  // Alias check: 20 per minute per IP
  ALIAS_CHECK: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 20,
    keyPrefix: 'alias_check',
  },
  // Global API: 200 per minute per IP
  GLOBAL_API: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 200,
    keyPrefix: 'global_api',
  },
} as const

// Rate limit result interface
interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  resetTime: number
  retryAfter?: number
}

// Get client IP from request
export function getClientIP(request: NextRequest): string {
  // Try various headers for the real IP
  const forwarded = request.headers.get('x-forwarded-for')
  const realIP = request.headers.get('x-real-ip')
  const clientIP = request.ip
  
  if (forwarded) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return forwarded.split(',')[0].trim()
  }
  
  if (realIP) {
    return realIP
  }
  
  return clientIP || 'unknown'
}

// Check rate limit using Redis sliding window
export async function checkRateLimit(
  identifier: string,
  config: typeof RATE_LIMITS[keyof typeof RATE_LIMITS]
): Promise<RateLimitResult> {
  try {
    await connectRedis()
    
    const key = `${config.keyPrefix}:${identifier}`
    const now = Date.now()
    const windowStart = now - config.windowMs
    
    // Remove expired entries
    await redis.zRemRangeByScore(key, 0, windowStart)
    
    // Count current requests in window
    const currentRequests = await redis.zCard(key)
    
    // Check if over limit
    if (currentRequests >= config.maxRequests) {
      // Get oldest request to calculate retry after
      const oldest = await redis.zRange(key, 0, 0)
      const retryAfter = oldest.length > 0 
        ? Math.ceil((parseInt(oldest[0]) + config.windowMs - now) / 1000)
        : Math.ceil(config.windowMs / 1000)
      
      return {
        success: false,
        limit: config.maxRequests,
        remaining: 0,
        resetTime: now + config.windowMs,
        retryAfter,
      }
    }
    
    // Add current request
    await redis.zAdd(key, { score: now, value: `${now}-${Math.random()}` })
    await redis.expire(key, Math.ceil(config.windowMs / 1000))
    
    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - currentRequests - 1,
      resetTime: now + config.windowMs,
    }
  } catch (error) {
    console.error('Rate limit check failed:', error)
    // Fail open - allow request if Redis is down
    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests,
      resetTime: Date.now() + config.windowMs,
    }
  }
}

// Rate limit middleware for API routes
export function createRateLimitMiddleware(
  config: typeof RATE_LIMITS[keyof typeof RATE_LIMITS]
) {
  return async (request: NextRequest): Promise<void> => {
    const ip = getClientIP(request)
    
    const result = await checkRateLimit(ip, config)
    
    if (!result.success) {
      throw new RateLimitError(
        `Rate limit exceeded. Try again in ${result.retryAfter} seconds.`
      )
    }
  }
}

// Specific rate limiters for different endpoints
export const rateLimiters = {
  urlCreation: createRateLimitMiddleware(RATE_LIMITS.URL_CREATION),
  urlLookup: createRateLimitMiddleware(RATE_LIMITS.URL_LOOKUP),
  aliasCheck: createRateLimitMiddleware(RATE_LIMITS.ALIAS_CHECK),
  globalAPI: createRateLimitMiddleware(RATE_LIMITS.GLOBAL_API),
}

// Rate limit headers helper
export function setRateLimitHeaders(
  response: NextResponse,
  result: RateLimitResult
): NextResponse {
  response.headers.set('X-RateLimit-Limit', result.limit.toString())
  response.headers.set('X-RateLimit-Remaining', result.remaining.toString())
  response.headers.set('X-RateLimit-Reset', new Date(result.resetTime).toISOString())
  
  if (result.retryAfter) {
    response.headers.set('Retry-After', result.retryAfter.toString())
  }
  
  return response
}

// In-memory rate limiter for fallback (when Redis is unavailable)
class InMemoryRateLimiter {
  private requests = new Map<string, number[]>()
  
  async check(
    identifier: string,
    config: typeof RATE_LIMITS[keyof typeof RATE_LIMITS]
  ): Promise<RateLimitResult> {
    const now = Date.now()
    const windowStart = now - config.windowMs
    const key = `${config.keyPrefix}:${identifier}`
    
    // Get existing requests
    let timestamps = this.requests.get(key) || []
    
    // Filter out old requests
    timestamps = timestamps.filter(t => t > windowStart)
    
    // Check limit
    if (timestamps.length >= config.maxRequests) {
      const oldest = timestamps[0]
      const retryAfter = Math.ceil((oldest + config.windowMs - now) / 1000)
      
      return {
        success: false,
        limit: config.maxRequests,
        remaining: 0,
        resetTime: now + config.windowMs,
        retryAfter,
      }
    }
    
    // Add current request
    timestamps.push(now)
    this.requests.set(key, timestamps)
    
    // Cleanup old entries periodically
    if (Math.random() < 0.01) { // 1% chance to cleanup
      this.cleanup()
    }
    
    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests - timestamps.length,
      resetTime: now + config.windowMs,
    }
  }
  
  private cleanup(): void {
    const now = Date.now()
    const cutoff = now - 5 * 60 * 1000 // 5 minutes
    
    for (const [key, timestamps] of Array.from(this.requests.entries())) {
      const filtered = timestamps.filter(t => t > cutoff)
      if (filtered.length === 0) {
        this.requests.delete(key)
      } else {
        this.requests.set(key, filtered)
      }
    }
  }
}

// Fallback in-memory rate limiter
export const fallbackRateLimiter = new InMemoryRateLimiter()

// Get rate limit status for a user (for UI display)
export async function getRateLimitStatus(
  request: NextRequest,
  config: typeof RATE_LIMITS[keyof typeof RATE_LIMITS]
): Promise<RateLimitResult> {
  const ip = getClientIP(request)
  
  try {
    return await checkRateLimit(ip, config)
  } catch (error) {
    console.error('Failed to get rate limit status:', error)
    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests,
      resetTime: Date.now() + config.windowMs,
    }
  }
}
