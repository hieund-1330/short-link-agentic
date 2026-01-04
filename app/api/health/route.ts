import { db } from '@/lib/db'
import { createErrorResponse } from '@/lib/errors'
import { createRequestLogger } from '@/lib/logger'
import { connectRedis, redis } from '@/lib/redis'
import { sql } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

const startTime = Date.now()

export async function GET(request: NextRequest) {
  const logger = createRequestLogger(request)
  
  try {
    const uptime = (Date.now() - startTime) / 1000
    const timestamp = new Date().toISOString()
    
    // Check database health
    let dbStatus: 'healthy' | 'unhealthy' = 'unhealthy'
    let dbResponseTime = 0
    
    try {
      const dbStart = Date.now()
      await db.execute(sql`SELECT 1`)
      dbResponseTime = Date.now() - dbStart
      dbStatus = 'healthy'
    } catch (error) {
      logger.error('Database health check failed', { error })
    }
    
    // Check Redis health
    let redisStatus: 'healthy' | 'unhealthy' = 'unhealthy'
    let redisResponseTime = 0
    
    try {
      const redisStart = Date.now()
      await connectRedis()
      await redis.ping()
      redisResponseTime = Date.now() - redisStart
      redisStatus = 'healthy'
    } catch (error) {
      logger.error('Redis health check failed', { error })
    }
    
    // Determine overall health
    const overallStatus = dbStatus === 'healthy' && redisStatus === 'healthy' 
      ? 'healthy' 
      : 'unhealthy'
    
    const healthData = {
      status: overallStatus,
      timestamp,
      uptime,
      version: '1.0.0',
      checks: {
        database: {
          status: dbStatus,
          responseTime: dbResponseTime
        },
        redis: {
          status: redisStatus,
          responseTime: redisResponseTime
        }
      }
    }
    
    logger.info('Health check completed', { 
      status: overallStatus,
      dbStatus,
      redisStatus
    })
    
    // Return appropriate status code based on health
    const statusCode = overallStatus === 'healthy' ? 200 : 503
    
    return NextResponse.json(healthData, { 
      status: statusCode,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })
    
  } catch (error) {
    logger.error('Health check failed', { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    })
    
    return createErrorResponse({
      code: 'SERVICE_UNAVAILABLE',
      message: 'Health check failed',
      statusCode: 503
    } as any)
  }
}
