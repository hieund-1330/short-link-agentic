import { shortUrls } from '@/drizzle/schema'
import { db } from '@/lib/db'
import { ConflictError, createErrorResponse, handleUnknownError, ValidationError } from '@/lib/errors'
import { createRequestLogger } from '@/lib/logger'
import { rateLimiters } from '@/lib/rate-limit'
import { cacheKeys, cacheTTL, connectRedis, redis } from '@/lib/redis'
import { generateUniqueShortCode } from '@/lib/url-generator'
import { createUrlSchema } from '@/lib/validators'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

export async function POST(request: NextRequest) {
  const logger = createRequestLogger(request)
  
  try {
    // Apply rate limiting
    await rateLimiters.urlCreation(request)
    
    // Parse and validate request body
    const body = await request.json()
    const validatedData = createUrlSchema.parse(body)
    
    logger.info('Creating short URL', { 
      originalUrl: validatedData.originalUrl,
      hasCustomAlias: !!validatedData.customAlias 
    })
    
    // Generate unique short code
    const shortCode = await generateUniqueShortCode(validatedData.customAlias)
    
    // Save to database
    const newUrl = await db.insert(shortUrls).values({
      shortCode,
      originalUrl: validatedData.originalUrl,
      customAlias: validatedData.customAlias || null,
    } as any).returning()
    
    // Cache the URL
    await connectRedis()
    await redis.setEx(
      cacheKeys.url(shortCode), 
      cacheTTL.url, 
      validatedData.originalUrl
    )
    
    // Cache alias if provided
    if (validatedData.customAlias) {
      await redis.setEx(
        cacheKeys.alias(validatedData.customAlias),
        cacheTTL.alias,
        shortCode
      )
    }
    
    // Invalidate link list cache to show new links
    const { linkCache } = await import('@/lib/cache/link-cache')
    await linkCache.invalidatePattern('links:list:*')
    await linkCache.invalidatePattern('search:*')
    
    const domainName = process.env.DOMAIN_NAME || 'localhost:3000'
    const shortUrl = `https://${domainName}/${shortCode}`
    
    logger.info('Short URL created successfully', { 
      shortCode,
      shortUrl 
    })
    
    const response = NextResponse.json({
      id: newUrl[0].id,
      shortCode,
      shortUrl,
      originalUrl: validatedData.originalUrl,
      customAlias: validatedData.customAlias,
      createdAt: newUrl[0].createdAt,
    }, { status: 201 })
    
    // Set additional security headers for this response
    response.headers.set('X-Content-Type-Options', 'nosniff')
    
    return response
    
  } catch (error) {
    logger.error('Failed to create short URL', { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    })
    
    if (error instanceof z.ZodError) {
      return createErrorResponse(new ValidationError('Invalid input: ' + error.errors.map((e: any) => e.message).join(', ')))
    }
    
    if (error instanceof ConflictError) {
      return createErrorResponse(error)
    }
    
    return createErrorResponse(handleUnknownError(error))
  }
}

export async function GET(request: NextRequest) {
  const logger = createRequestLogger(request)
  
  try {
    // Apply rate limiting
    await rateLimiters.globalAPI(request)
    
    // TODO: Implement URL listing logic
    logger.info('Listing URLs - not implemented yet')
    
    return NextResponse.json({ 
      message: 'URL listing endpoint - TODO' 
    }, { status: 200 })
  } catch (error) {
    logger.error('Failed to fetch URLs', { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    })
    return createErrorResponse(handleUnknownError(error))
  }
}
