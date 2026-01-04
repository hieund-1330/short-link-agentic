import { metadataExtractor } from '@/lib/analytics/metadata'
import { redirectService } from '@/lib/services/redirect-service'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

interface RedirectPageProps {
  params: {
    shortCode: string
  }
}

// Disable static generation for this dynamic route
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function RedirectPage({ params }: RedirectPageProps) {
  const { shortCode } = params
  
  // Validate short code format
  if (!shortCode || !/^[a-zA-Z0-9]{4,10}$/.test(shortCode)) {
    notFound()
  }
  
  try {
    // Extract request metadata
    const requestHeaders = headers()
    const ipAddress = metadataExtractor.extractIpAddress({
      'x-forwarded-for': requestHeaders.get('x-forwarded-for') || undefined,
      'x-real-ip': requestHeaders.get('x-real-ip') || undefined,
      'cf-connecting-ip': requestHeaders.get('cf-connecting-ip') || undefined,
      'x-client-ip': requestHeaders.get('x-client-ip') || undefined,
    })
    
    const userAgent = requestHeaders.get('user-agent') || 'unknown'
    const referer = requestHeaders.get('referer')
    
    // Resolve the URL
    const result = await redirectService.resolveUrl(shortCode, {
      ipAddress,
      userAgent,
      referer,
    })
    
    if (!result.found) {
      // Short URL not found - return 404
      notFound()
    }
    
    if (!result.isActive) {
      // URL is disabled - redirect to disabled page
      redirect(`/disabled/${shortCode}`)
    }
    
    // Validate the original URL before redirecting
    const validation = redirectService.validateUrl(result.originalUrl!)
    if (!validation.valid) {
      console.error('Invalid URL detected', { 
        shortCode, 
        originalUrl: result.originalUrl,
        error: validation.error 
      })
      notFound()
    }
    
    // Perform the redirect with 301 status (permanent redirect)
    // Note: Next.js redirect() doesn't allow setting headers, use route.ts for that
    redirect(result.originalUrl!)
    
  } catch (error) {
    console.error('Redirect error:', error)
    notFound()
  }
}
