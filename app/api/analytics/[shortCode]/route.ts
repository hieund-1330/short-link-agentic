import {
    getCachedDashboardData,
    setCachedDashboardData
} from '@/lib/analytics/cache'
import { getAnalyticsData, validateDateRange, validateShortCode } from '@/lib/analytics/queries'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params

    // Validate short code format
    if (!validateShortCode(shortCode)) {
      return NextResponse.json(
        { error: 'Invalid short code format' },
        { status: 400 }
      )
    }

    // Parse query parameters for filtering
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    let filters = {}
    if (startDate && endDate) {
      const start = new Date(startDate)
      const end = new Date(endDate)
      
      if (!validateDateRange(start, end)) {
        return NextResponse.json(
          { error: 'Invalid date range. Maximum range is 365 days.' },
          { status: 400 }
        )
      }
      
      filters = { startDate: start, endDate: end }
    }

    // Try to get from cache first
    const cacheKey = `${shortCode}-${JSON.stringify(filters)}`
    let analyticsData = await getCachedDashboardData(shortCode)

    if (!analyticsData) {
      // Get fresh data from database
      analyticsData = await getAnalyticsData(shortCode, filters)
      
      // Cache the result
      await setCachedDashboardData(shortCode, analyticsData)
    }

    return NextResponse.json({
      success: true,
      data: analyticsData,
      cached: !!analyticsData,
      filters
    })

  } catch (error) {
    console.error('Analytics API error:', error)
    
    // Return a safe fallback for public access
    return NextResponse.json({
      success: false,
      error: 'Failed to load analytics data',
      data: {
        totalClicks: 0,
        uniqueClicks: 0,
        todayClicks: 0,
        weeklyClicks: 0,
        monthlyClicks: 0,
        averageClicksPerDay: 0,
        topDevices: [],
        topCountries: [],
        topBrowsers: [],
        hourlyData: [],
        dailyData: []
      }
    }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { shortCode: string } }
) {
  try {
    const { shortCode } = params

    // Validate short code format
    if (!validateShortCode(shortCode)) {
      return NextResponse.json(
        { error: 'Invalid short code format' },
        { status: 400 }
      )
    }

    // This endpoint could be used to force refresh analytics data
    const { invalidateCache = false } = await request.json().catch(() => ({}))

    if (invalidateCache) {
      const { invalidateAnalyticsCache } = await import('@/lib/analytics/cache')
      await invalidateAnalyticsCache(shortCode)
    }

    // Get fresh data
    const analyticsData = await getAnalyticsData(shortCode)
    
    // Update cache
    await setCachedDashboardData(shortCode, analyticsData)

    return NextResponse.json({
      success: true,
      data: analyticsData,
      message: 'Analytics data refreshed successfully'
    })

  } catch (error) {
    console.error('Analytics refresh error:', error)
    return NextResponse.json(
      { error: 'Failed to refresh analytics data' },
      { status: 500 }
    )
  }
}
