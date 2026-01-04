import { shortUrls } from '@/drizzle/schema'
import { analyticsLogger } from '@/lib/analytics/logger'
import { db } from '@/lib/db'
import { eq } from 'drizzle-orm'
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
  
  try {
    // Validate short code format
    if (!shortCode || !/^[a-zA-Z0-9]{4,10}$/.test(shortCode)) {
      return NextResponse.json(
        { error: 'Invalid short code format' },
        { status: 400 }
      )
    }
    
    // Check if short URL exists
    const urlExists = await db
      .select({ originalUrl: shortUrls.originalUrl })
      .from(shortUrls)
      .where(eq(shortUrls.shortCode, shortCode))
      .limit(1)
    
    if (urlExists.length === 0) {
      return NextResponse.json(
        { error: 'Short URL not found' },
        { status: 404 }
      )
    }
    
    // Get aggregated stats
    const stats = await analyticsLogger.getStats(shortCode)
    
    if (!stats) {
      // Return default stats if no clicks yet
      return NextResponse.json({
        shortCode,
        originalUrl: urlExists[0].originalUrl,
        totalClicks: 0,
        uniqueClicks: 0,
        todayClicks: 0,
        weekClicks: 0,
        monthClicks: 0,
        lastClickedAt: null,
        createdAt: new Date().toISOString(),
      })
    }
    
    return NextResponse.json({
      shortCode,
      originalUrl: urlExists[0].originalUrl,
      totalClicks: stats.totalClicks,
      uniqueClicks: stats.uniqueClicks,
      todayClicks: stats.todayClicks,
      weekClicks: stats.weekClicks,
      monthClicks: stats.monthClicks,
      lastClickedAt: stats.lastClickedAt?.toISOString() || null,
      createdAt: new Date().toISOString(), // Use current time since stats table doesn't have createdAt
    })
    
  } catch (error) {
    console.error('Error fetching redirect stats:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
