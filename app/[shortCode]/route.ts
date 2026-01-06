import { metadataExtractor } from '@/lib/analytics/metadata'
import { logger } from '@/lib/logger'
import { cacheService } from '@/lib/services/cache-service'
import { redirectService } from '@/lib/services/redirect-service'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

interface RouteParams {
  params: {
    shortCode: string
  }
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  const { shortCode } = params
  
  // Validate short code format
  if (!shortCode || !/^[a-zA-Z0-9]{4,10}$/.test(shortCode)) {
    return new NextResponse('Not Found', { status: 404 })
  }
  
  const startTime = Date.now()
  
  try {
    // Extract IP for rate limiting
    const userAgent = request.headers.get('user-agent') || 'unknown'
    let ipAddress = metadataExtractor.extractIpAddress({
      'x-forwarded-for': request.headers.get('x-forwarded-for') || undefined,
      'x-real-ip': request.headers.get('x-real-ip') || undefined,
      'cf-connecting-ip': request.headers.get('cf-connecting-ip') || undefined,
      'x-client-ip': request.headers.get('x-client-ip') || undefined,
    })
    
    // For localhost development, use session ID instead of IP for better tracking
    if (ipAddress === '127.0.0.1' || ipAddress === '::1') {
      ipAddress = metadataExtractor.generateSessionId(userAgent)
    }
    
    // Apply rate limiting (100 requests per minute per IP)
    const rateLimitResult = await cacheService.setRateLimit(
      `redirect:${ipAddress}`,
      60 * 1000, // 1 minute window
      100 // max 100 requests
    )
    
    if (!rateLimitResult.success) {
      logger.warn('Rate limit exceeded', { 
        ipAddress, 
        shortCode,
        remaining: rateLimitResult.remaining 
      })
      return new NextResponse('Too Many Requests', { 
        status: 429,
        headers: {
          'Retry-After': '60',
          'X-RateLimit-Limit': '100',
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString(),
        }
      })
    }
    
    const referer = request.headers.get('referer')
    
    // Resolve the URL
    const result = await redirectService.resolveUrl(shortCode, {
      ipAddress,
      userAgent,
      referer,
    })
    
    if (!result.found) {
      // Return custom 404 page
      const notFoundHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Link Not Found | Short Link</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { font-family: system-ui, -apple-system, sans-serif; 
                     display: flex; align-items: center; justify-content: center; 
                     min-height: 100vh; margin: 0; background: #f3f4f6; }
              .container { max-width: 400px; padding: 2rem; 
                          background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); 
                          text-align: center; }
              h1 { color: #1f2937; margin-bottom: 1rem; }
              p { color: #6b7280; margin-bottom: 1.5rem; }
              a { color: #3b82f6; text-decoration: none; }
              a:hover { text-decoration: underline; }
              .code { font-family: monospace; background: #f3f4f6; padding: 0.25rem 0.5rem; border-radius: 4px; }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Link not found</h1>
              <p>The short URL <span class="code">${shortCode}</span> does not exist.</p>
              <a href="/">Create a new short link</a>
            </div>
          </body>
        </html>
      `
      return new NextResponse(notFoundHtml, { 
        status: 404,
        headers: { 'Content-Type': 'text/html' }
      })
    }
    
    if (!result.isActive) {
      // Return 410 Gone for disabled URLs
      const disabledHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Link Disabled | Short Link</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { font-family: system-ui, -apple-system, sans-serif; 
                     display: flex; align-items: center; justify-content: center; 
                     min-height: 100vh; margin: 0; background: #f3f4f6; }
              .container { max-width: 400px; padding: 2rem; 
                          background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); 
                          text-align: center; }
              h1 { color: #1f2937; margin-bottom: 1rem; }
              p { color: #6b7280; margin-bottom: 1.5rem; }
              a { color: #3b82f6; text-decoration: none; }
              a:hover { text-decoration: underline; }
              .code { font-family: monospace; background: #f3f4f6; padding: 0.25rem 0.5rem; border-radius: 4px; }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>Link no longer available</h1>
              <p>The short URL <span class="code">${shortCode}</span> has been disabled or has expired.</p>
              <a href="/">Create a new short link</a>
            </div>
          </body>
        </html>
      `
      return new NextResponse(disabledHtml, { 
        status: 410,
        headers: { 'Content-Type': 'text/html' }
      })
    }
    
    // Validate the original URL before redirecting
    const validation = redirectService.validateUrl(result.originalUrl!)
    if (!validation.valid) {
      logger.error('Invalid URL detected', { 
        shortCode, 
        originalUrl: result.originalUrl,
        error: validation.error 
      })
      return new NextResponse('Bad Request', { status: 400 })
    }
    // Perform the redirect with 302 status (temporary redirect) to avoid browser cache
    const response = NextResponse.redirect(result.originalUrl!, 302)
    
    // Add cache control headers to prevent caching
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
    response.headers.set('Pragma', 'no-cache')
    response.headers.set('Expires', '0')
    
    // Add performance headers
    const totalRedirectTime = Date.now() - startTime
    response.headers.set('X-Redirect-Time', `${totalRedirectTime}ms`)
    response.headers.set('X-Cache-Hit', result.redirectTime! < 50 ? 'true' : 'false')
    
    logger.debug('Redirect completed', {
      shortCode,
      originalUrl: result.originalUrl,
      redirectTime: totalRedirectTime,
      cacheHit: result.redirectTime! < 50
    })
    
    return response
    
  } catch (error) {
    logger.error('Redirect error', { shortCode, error })
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}
