import {
  clickLog,
  dailyAnalytics,
  hourlyAnalytics,
  redirectStats
} from '@/drizzle/schema'
import { db } from '@/lib/db'
import { startOfDay, subDays, subHours } from 'date-fns'
import { and, count, desc, eq, gte, lte, sql } from 'drizzle-orm'

// Analytics data types
export interface AnalyticsData {
  totalClicks: number
  uniqueClicks: number
  todayClicks: number
  weeklyClicks: number
  monthlyClicks: number
  averageClicksPerDay: number
  topDevices: Array<{ type: string; count: number; percentage: number }>
  topCountries: Array<{ country: string; count: number; percentage: number }>
  topBrowsers: Array<{ browser: string; count: number; percentage: number }>
  hourlyData: Array<{ hour: string; clicks: number }>
  dailyData: Array<{ date: string; clicks: number; uniqueClicks: number }>
}

export interface TimeSeriesData {
  date: string
  clicks: number
  uniqueClicks: number
}

export interface AnalyticsFilters {
  startDate?: Date
  endDate?: Date
  granularity?: 'hour' | 'day' | 'week' | 'month'
}

// Core analytics queries
export async function getAnalyticsData(
  shortCode: string, 
  filters: AnalyticsFilters = {}
): Promise<AnalyticsData> {
  const now = new Date()
  const today = startOfDay(now)
  const weekAgo = subDays(today, 7)
  const monthAgo = subDays(today, 30)
  
  // Get basic stats from redirect_stats (fastest)
  const stats = await db.select()
    .from(redirectStats)
    .where(eq(redirectStats.shortCode, shortCode))
    .limit(1)

  const baseStats = stats[0] || {
    totalClicks: 0,
    uniqueClicks: 0,
    todayClicks: 0,
    weekClicks: 0,
    monthClicks: 0
  }

  // Get device breakdown
  const deviceData = await getDeviceBreakdown(shortCode, filters)
  
  // Get geographic breakdown
  const countryData = await getCountryBreakdown(shortCode, filters)
  
  // Get browser breakdown
  const browserData = await getBrowserBreakdown(shortCode, filters)
  
  // Get time series data
  const hourlyData = await getHourlyDistribution(shortCode, filters)
  const dailyData = await getDailyTimeSeries(shortCode, filters)

  // Calculate averages
  const daysSinceCreation = await getDaysSinceCreation(shortCode)
  const averageClicksPerDay = daysSinceCreation > 0 
    ? Math.round(baseStats.totalClicks / daysSinceCreation)
    : 0

  return {
    totalClicks: baseStats.totalClicks,
    uniqueClicks: baseStats.uniqueClicks,
    todayClicks: baseStats.todayClicks,
    weeklyClicks: baseStats.weekClicks,
    monthlyClicks: baseStats.monthClicks,
    averageClicksPerDay,
    topDevices: deviceData,
    topCountries: countryData,
    topBrowsers: browserData,
    hourlyData,
    dailyData
  }
}

export async function getTimeSeriesData(
  shortCode: string,
  filters: AnalyticsFilters
): Promise<TimeSeriesData[]> {
  const { startDate, endDate, granularity = 'day' } = filters
  
  if (granularity === 'hour') {
    return getHourlyTimeSeries(shortCode, startDate, endDate)
  } else {
    return getDailyTimeSeries(shortCode, filters)
  }
}

// Helper functions
async function getDeviceBreakdown(
  shortCode: string, 
  filters: AnalyticsFilters
): Promise<Array<{ type: string; count: number; percentage: number }>> {
  const whereConditions = [eq(clickLog.shortCode, shortCode)]
  
  if (filters.startDate && filters.endDate) {
    whereConditions.push(
      gte(clickLog.clickedAt, filters.startDate),
      lte(clickLog.clickedAt, filters.endDate)
    )
  }

  const query = db.select({
    deviceType: clickLog.deviceType,
    count: count(clickLog.id)
  })
  .from(clickLog)
  .where(and(...whereConditions))
  .groupBy(clickLog.deviceType)

  const devices = await query
  
  const total = devices.reduce((sum: number, device: any) => sum + device.count, 0)
  
  return devices
    .filter((device: any) => device.deviceType) // Remove null/undefined
    .map((device: any) => ({
      type: device.deviceType!,
      count: device.count,
      percentage: total > 0 ? Math.round((device.count / total) * 100) : 0
    }))
    .sort((a: any, b: any) => b.count - a.count)
}

async function getCountryBreakdown(
  shortCode: string,
  filters: AnalyticsFilters
): Promise<Array<{ country: string; count: number; percentage: number }>> {
  const whereConditions = [eq(clickLog.shortCode, shortCode)]
  
  if (filters.startDate && filters.endDate) {
    whereConditions.push(
      gte(clickLog.clickedAt, filters.startDate),
      lte(clickLog.clickedAt, filters.endDate)
    )
  }

  const query = db.select({
    country: clickLog.country,
    count: count(clickLog.id)
  })
  .from(clickLog)
  .where(and(...whereConditions))
  .groupBy(clickLog.country)
  .orderBy(desc(count(clickLog.id)))
  .limit(10)

  const countries = await query
  
  const total = countries.reduce((sum: number, country: any) => sum + country.count, 0)
  
  return countries
    .filter((country: any) => country.country) // Remove null/undefined
    .map((country: any) => ({
      country: country.country!,
      count: country.count,
      percentage: total > 0 ? Math.round((country.count / total) * 100) : 0
    }))
}

async function getBrowserBreakdown(
  shortCode: string,
  filters: AnalyticsFilters
): Promise<Array<{ browser: string; count: number; percentage: number }>> {
  const whereConditions = [eq(clickLog.shortCode, shortCode)]
  
  if (filters.startDate && filters.endDate) {
    whereConditions.push(
      gte(clickLog.clickedAt, filters.startDate),
      lte(clickLog.clickedAt, filters.endDate)
    )
  }

  const query = db.select({
    browser: clickLog.browser,
    count: count(clickLog.id)
  })
  .from(clickLog)
  .where(and(...whereConditions))
  .groupBy(clickLog.browser)
  .orderBy(desc(count(clickLog.id)))
  .limit(5)

  const browsers = await query
  
  const total = browsers.reduce((sum: number, browser: any) => sum + browser.count, 0)
  
  return browsers
    .filter((browser: any) => browser.browser) // Remove null/undefined
    .map((browser: any) => ({
      browser: browser.browser!,
      count: browser.count,
      percentage: total > 0 ? Math.round((browser.count / total) * 100) : 0
    }))
}

async function getHourlyDistribution(
  shortCode: string,
  filters: AnalyticsFilters
): Promise<Array<{ hour: string; clicks: number }>> {
  // Get current hour in local timezone for display
  const now = new Date()
  const currentHour = now.getHours() // Local hour (0-23)
  
  // Query last 24 hours of data
  const last24Hours = subHours(now, 24)
  
  const hourlyData = await db.select({
    hour: sql`EXTRACT(HOUR FROM ${clickLog.clickedAt})`.mapWith(Number),
    clicks: count(clickLog.id)
  })
  .from(clickLog)
  .where(and(
    eq(clickLog.shortCode, shortCode),
    gte(clickLog.clickedAt, last24Hours)
  ))
  .groupBy(sql`EXTRACT(HOUR FROM ${clickLog.clickedAt})`)

  // Map UTC hours to local display hours
  const hourlyMap = new Map<string, number>()
  
  // Initialize all 24 hours with 0 clicks (in local time)
  for (let i = 0; i < 24; i++) {
    const hour = ((currentHour - i + 24) % 24).toString().padStart(2, '0')
    hourlyMap.set(`${hour}:00`, 0)
  }

  // Map UTC data to local hours
  hourlyData.forEach((item: any) => {
    // Convert UTC hour to local hour
    const utcHour = item.hour
    const localHour = ((utcHour + 7) % 24) // UTC+7 for Vietnam
    const key = `${localHour.toString().padStart(2, '0')}:00`
    hourlyMap.set(key, (hourlyMap.get(key) || 0) + item.clicks)
  })

  return Array.from(hourlyMap.entries())
    .map(([hour, clicks]) => ({ hour, clicks }))
    .sort((a, b) => parseInt(a.hour) - parseInt(b.hour))
}

async function getDailyTimeSeries(
  shortCode: string,
  filters: AnalyticsFilters
): Promise<Array<{ date: string; clicks: number; uniqueClicks: number }>> {
  const { startDate = subDays(new Date(), 30), endDate = new Date() } = filters
  
  // Try daily analytics first (faster for historical data)
  const dailyData = await db.select({
    date: dailyAnalytics.date,
    clicks: dailyAnalytics.totalClicks,
    uniqueClicks: dailyAnalytics.uniqueClicks
  })
  .from(dailyAnalytics)
  .where(and(
    eq(dailyAnalytics.shortCode, shortCode),
    gte(dailyAnalytics.date, startDate),
    lte(dailyAnalytics.date, endDate)
  ))
  .orderBy(dailyAnalytics.date)

  if (dailyData.length > 0) {
    return dailyData.map(item => ({
      date: item.date.toISOString().split('T')[0],
      clicks: item.clicks,
      uniqueClicks: item.uniqueClicks
    }))
  }

  // Fallback to raw click_log for recent data
  const rawData = await db.select({
    date: clickLog.clickedAt,
    clicks: count(clickLog.id),
    uniqueClicks: count(sql`distinct ${clickLog.ipAddress}`)
  })
  .from(clickLog)
  .where(and(
    eq(clickLog.shortCode, shortCode),
    gte(clickLog.clickedAt, startDate),
    lte(clickLog.clickedAt, endDate)
  ))
  .groupBy(clickLog.clickedAt)
  .orderBy(clickLog.clickedAt)

  return rawData.map(item => ({
    date: new Date(item.date).toISOString().split('T')[0],
    clicks: item.clicks,
    uniqueClicks: item.uniqueClicks
  }))
}

async function getHourlyTimeSeries(
  shortCode: string,
  startDate?: Date,
  endDate?: Date
): Promise<TimeSeriesData[]> {
  const end = endDate || new Date()
  const start = startDate || subHours(end, 24)

  const hourlyData = await db.select({
    hour: hourlyAnalytics.hour,
    clicks: hourlyAnalytics.totalClicks,
    uniqueClicks: hourlyAnalytics.uniqueClicks
  })
  .from(hourlyAnalytics)
  .where(and(
    eq(hourlyAnalytics.shortCode, shortCode),
    gte(hourlyAnalytics.hour, start),
    lte(hourlyAnalytics.hour, end)
  ))
  .orderBy(hourlyAnalytics.hour)

  return hourlyData.map(item => ({
    date: item.hour.toISOString(),
    clicks: item.clicks,
    uniqueClicks: item.uniqueClicks
  }))
}

async function getDaysSinceCreation(shortCode: string): Promise<number> {
  const urlData = await db.select({
    createdAt: clickLog.clickedAt
  })
  .from(clickLog)
  .where(eq(clickLog.shortCode, shortCode))
  .orderBy(clickLog.clickedAt)
  .limit(1)

  if (urlData.length === 0) return 0

  const firstClick = urlData[0].createdAt
  const now = new Date()
  const diffTime = Math.abs(now.getTime() - firstClick.getTime())
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

// Validation helpers
export function validateShortCode(shortCode: string): boolean {
  return /^[a-zA-Z0-9]{3,10}$/.test(shortCode)
}

export function validateDateRange(startDate: Date, endDate: Date): boolean {
  const maxRange = 365 // 1 year
  const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  
  return startDate <= endDate && diffDays <= maxRange
}
