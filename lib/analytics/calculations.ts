import { ClickLog } from '@/drizzle/schema'

// Click calculations
export interface ClickMetrics {
  totalClicks: number
  uniqueClicks: number
  bounceRate: number
  averageTimeBetweenClicks: number
  peakHour: string
  peakDay: string
}

export interface DeviceMetrics {
  mobile: number
  desktop: number
  tablet: number
  bot: number
  unknown: number
}

export interface GeographicMetrics {
  topCountries: Array<{ country: string; count: number; percentage: number }>
  totalCountries: number
  topCities: Array<{ city: string; count: number; percentage: number }>
}

export interface BrowserMetrics {
  topBrowsers: Array<{ browser: string; version: string; count: number; percentage: number }>
  topOperatingSystems: Array<{ os: string; count: number; percentage: number }>
}

// Core calculation functions
export function calculateTotalClicks(clicks: ClickLog[]): number {
  return clicks.length
}

export function calculateUniqueClicks(clicks: ClickLog[]): number {
  const uniqueIPs = new Set(clicks.map(click => click.ipAddress).filter(Boolean))
  return uniqueIPs.size
}

export function calculateBounceRate(clicks: ClickLog[]): number {
  // Bounce rate: percentage of single-page sessions
  // For short links, we consider a "bounce" as someone who clicks and doesn't return
  const ipGroups = groupClicksByIP(clicks)
  let singleVisitCount = 0
  
  Object.values(ipGroups).forEach(ipClicks => {
    if (ipClicks.length === 1) {
      singleVisitCount++
    }
  })
  
  return Object.keys(ipGroups).length > 0 ? (singleVisitCount / Object.keys(ipGroups).length) * 100 : 0
}

export function calculateAverageTimeBetweenClicks(clicks: ClickLog[]): number {
  if (clicks.length < 2) return 0
  
  const sortedClicks = clicks
    .map(click => new Date(click.clickedAt).getTime())
    .sort((a, b) => a - b)
  
  let totalTime = 0
  for (let i = 1; i < sortedClicks.length; i++) {
    totalTime += sortedClicks[i] - sortedClicks[i - 1]
  }
  
  return totalTime / (sortedClicks.length - 1) // milliseconds
}

export function calculatePeakHour(clicks: ClickLog[]): string {
  const hourCounts = new Map<string, number>()
  
  clicks.forEach(click => {
    const hour = new Date(click.clickedAt).getHours().toString().padStart(2, '0')
    hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1)
  })
  
  let maxHour = '00'
  let maxCount = 0
  
  hourCounts.forEach((count, hour) => {
    if (count > maxCount) {
      maxCount = count
      maxHour = hour
    }
  })
  
  return `${maxHour}:00`
}

export function calculatePeakDay(clicks: ClickLog[]): string {
  const dayCounts = new Map<string, number>()
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  
  clicks.forEach(click => {
    const dayName = dayNames[new Date(click.clickedAt).getDay()]
    dayCounts.set(dayName, (dayCounts.get(dayName) || 0) + 1)
  })
  
  let maxDay = 'Mon'
  let maxCount = 0
  
  dayCounts.forEach((count, day) => {
    if (count > maxCount) {
      maxCount = count
      maxDay = day
    }
  })
  
  return maxDay
}

export function calculateDeviceBreakdown(clicks: ClickLog[]): DeviceMetrics {
  const devices: DeviceMetrics = {
    mobile: 0,
    desktop: 0,
    tablet: 0,
    bot: 0,
    unknown: 0
  }
  
  clicks.forEach(click => {
    const deviceType = click.deviceType?.toLowerCase()
    switch (deviceType) {
      case 'mobile':
        devices.mobile++
        break
      case 'desktop':
        devices.desktop++
        break
      case 'tablet':
        devices.tablet++
        break
      case 'bot':
        devices.bot++
        break
      default:
        devices.unknown++
    }
  })
  
  return devices
}

export function calculateGeographicBreakdown(clicks: ClickLog[]): GeographicMetrics {
  const countryCounts = new Map<string, number>()
  const cityCounts = new Map<string, number>()
  
  clicks.forEach(click => {
    if (click.country) {
      countryCounts.set(click.country, (countryCounts.get(click.country) || 0) + 1)
    }
    if (click.city) {
      cityCounts.set(click.city, (cityCounts.get(click.city) || 0) + 1)
    }
  })
  
  // Sort and get top countries
  const topCountries = Array.from(countryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([country, count]) => ({
      country,
      count,
      percentage: (count / clicks.length) * 100
    }))
  
  // Sort and get top cities
  const topCities = Array.from(cityCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([city, count]) => ({
      city,
      count,
      percentage: (count / clicks.length) * 100
    }))
  
  return {
    topCountries,
    totalCountries: countryCounts.size,
    topCities
  }
}

export function calculateBrowserBreakdown(clicks: ClickLog[]): BrowserMetrics {
  const browserCounts = new Map<string, { count: number; versions: Set<string> }>()
  const osCounts = new Map<string, number>()
  
  clicks.forEach(click => {
    // Count browsers
    if (click.browser) {
      const browser = click.browser.toLowerCase()
      if (!browserCounts.has(browser)) {
        browserCounts.set(browser, { count: 0, versions: new Set() })
      }
      const browserData = browserCounts.get(browser)!
      browserData.count++
    }
    
    // Count operating systems
    if (click.os) {
      const os = click.os.toLowerCase()
      osCounts.set(os, (osCounts.get(os) || 0) + 1)
    }
  })
  
  // Sort and get top browsers
  const topBrowsers = Array.from(browserCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 5)
    .map(([browser, data]) => ({
      browser,
      version: Array.from(data.versions).join(', '),
      count: data.count,
      percentage: (data.count / clicks.length) * 100
    }))
  
  // Sort and get top operating systems
  const topOperatingSystems = Array.from(osCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([os, count]) => ({
      os,
      count,
      percentage: (count / clicks.length) * 100
    }))
  
  return {
    topBrowsers,
    topOperatingSystems
  }
}

// Helper functions
function groupClicksByIP(clicks: ClickLog[]): Record<string, ClickLog[]> {
  return clicks.reduce((groups, click) => {
    const ip = click.ipAddress || 'unknown'
    if (!groups[ip]) {
      groups[ip] = []
    }
    groups[ip].push(click)
    return groups
  }, {} as Record<string, ClickLog[]>)
}

// Time-based calculations
export function calculateHourlyDistribution(clicks: ClickLog[]): Array<{ hour: string; clicks: number }> {
  const hourlyCounts = new Array(24).fill(0).map((_, i) => ({
    hour: i.toString().padStart(2, '0') + ':00',
    clicks: 0
  }))
  
  clicks.forEach(click => {
    const hour = new Date(click.clickedAt).getHours()
    hourlyCounts[hour].clicks++
  })
  
  return hourlyCounts
}

export function calculateDailyDistribution(
  clicks: ClickLog[], 
  days: number = 30
): Array<{ date: string; clicks: number; uniqueClicks: number }> {
  const dailyData = new Map<string, { clicks: Set<string> }>()
  const now = new Date()
  
  // Initialize all days
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const dateKey = date.toISOString().split('T')[0]
    dailyData.set(dateKey, { clicks: new Set() })
  }
  
  // Count clicks per day
  clicks.forEach(click => {
    const dateKey = new Date(click.clickedAt).toISOString().split('T')[0]
    if (dailyData.has(dateKey)) {
      const dayData = dailyData.get(dateKey)!
      dayData.clicks.add(click.ipAddress || 'unknown')
    }
  })
  
  return Array.from(dailyData.entries())
    .map(([date, data]) => ({
      date,
      clicks: data.clicks.size,
      uniqueClicks: data.clicks.size
    }))
    .reverse()
}

// Performance calculations
export function calculateRedirectPerformance(clicks: ClickLog[]): {
  averageRedirectTime: number
  slowestRedirect: number
  fastestRedirect: number
  totalSlowRedirects: number // > 1 second
} {
  const redirectTimes = clicks
    .map(click => click.redirectTime)
    .filter((time): time is number => time !== null && time !== undefined)
  
  if (redirectTimes.length === 0) {
    return {
      averageRedirectTime: 0,
      slowestRedirect: 0,
      fastestRedirect: 0,
      totalSlowRedirects: 0
    }
  }
  
  const average = redirectTimes.reduce((sum, time) => sum + time, 0) / redirectTimes.length
  const slowest = Math.max(...redirectTimes)
  const fastest = Math.min(...redirectTimes)
  const slowRedirects = redirectTimes.filter(time => time > 1000).length // > 1 second
  
  return {
    averageRedirectTime: Math.round(average),
    slowestRedirect: slowest,
    fastestRedirect: fastest,
    totalSlowRedirects: slowRedirects
  }
}

// Growth calculations
export function calculateGrowthRate(
  currentPeriod: ClickLog[], 
  previousPeriod: ClickLog[]
): {
  clicksGrowth: number
  uniqueClicksGrowth: number
  isGrowing: boolean
} {
  const currentClicks = currentPeriod.length
  const previousClicks = previousPeriod.length
  const currentUnique = calculateUniqueClicks(currentPeriod)
  const previousUnique = calculateUniqueClicks(previousPeriod)
  
  const clicksGrowth = previousClicks > 0 
    ? ((currentClicks - previousClicks) / previousClicks) * 100 
    : 0
  
  const uniqueClicksGrowth = previousUnique > 0 
    ? ((currentUnique - previousUnique) / previousUnique) * 100 
    : 0
  
  return {
    clicksGrowth: Math.round(clicksGrowth * 100) / 100,
    uniqueClicksGrowth: Math.round(uniqueClicksGrowth * 100) / 100,
    isGrowing: clicksGrowth > 0
  }
}

// Data quality metrics
export function calculateDataQuality(clicks: ClickLog[]): {
  completeRecords: number
  completenessPercentage: number
  missingIPs: number
  missingUserAgents: number
  missingDeviceData: number
} {
  const total = clicks.length
  const completeRecords = clicks.filter(click => 
    click.ipAddress && 
    click.userAgent && 
    click.deviceType
  ).length
  
  const missingIPs = clicks.filter(click => !click.ipAddress).length
  const missingUserAgents = clicks.filter(click => !click.userAgent).length
  const missingDeviceData = clicks.filter(click => !click.deviceType).length
  
  return {
    completeRecords,
    completenessPercentage: total > 0 ? (completeRecords / total) * 100 : 0,
    missingIPs,
    missingUserAgents,
    missingDeviceData
  }
}
