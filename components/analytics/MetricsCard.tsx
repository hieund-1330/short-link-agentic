'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Calendar, Minus, MousePointer, TrendingDown, TrendingUp, Users } from 'lucide-react'

interface MetricsCardProps {
  title: string
  value: number | string
  description?: string
  trend?: {
    value: number
    direction: 'up' | 'down' | 'neutral'
  }
  icon?: React.ReactNode
  loading?: boolean
  error?: boolean
}

export function MetricsCard({ 
  title, 
  value, 
  description, 
  trend, 
  icon, 
  loading = false, 
  error = false 
}: MetricsCardProps) {
  const getTrendIcon = () => {
    switch (trend?.direction) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />
      case 'neutral':
        return <Minus className="h-4 w-4 text-gray-500" />
      default:
        return null
    }
  }

  const getTrendColor = () => {
    switch (trend?.direction) {
      case 'up':
        return 'text-green-600'
      case 'down':
        return 'text-red-600'
      case 'neutral':
        return 'text-gray-600'
      default:
        return 'text-gray-900'
    }
  }

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div className="h-4 bg-gray-200 rounded w-20"></div>
          <div className="h-4 w-4 bg-gray-200 rounded"></div>
        </CardHeader>
        <CardContent>
          <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-24"></div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-red-700">{title}</CardTitle>
          {icon}
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-700">Error</div>
          {description && (
            <p className="text-xs text-red-600 mt-1">{description}</p>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold">{value}</div>
          {trend && (
            <div className="flex items-center space-x-1">
              {getTrendIcon()}
              <span className={`text-xs font-medium ${getTrendColor()}`}>
                {Math.abs(trend.value)}%
              </span>
            </div>
          )}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  )
}

// Specific metric cards for analytics
interface AnalyticsMetricsProps {
  totalClicks: number
  uniqueClicks: number
  todayClicks: number
  weeklyClicks: number
  monthlyClicks: number
  averageClicksPerDay: number
  loading?: boolean
  error?: boolean
}

export function AnalyticsMetrics({
  totalClicks,
  uniqueClicks,
  todayClicks,
  weeklyClicks,
  monthlyClicks,
  averageClicksPerDay,
  loading = false,
  error = false
}: AnalyticsMetricsProps) {
  // Calculate trends (mock data for now, would come from comparison with previous period)
  const calculateTrend = (current: number, previous: number): { value: number; direction: 'up' | 'down' | 'neutral' } => {
    if (previous === 0) return { value: 0, direction: 'neutral' }
    const change = ((current - previous) / previous) * 100
    return {
      value: Math.abs(Math.round(change * 10) / 10),
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <MetricsCard
        title="Total Clicks"
        value={totalClicks.toLocaleString()}
        description="All-time clicks"
        trend={calculateTrend(todayClicks, Math.max(0, todayClicks - 10))} // Mock trend
        icon={<MousePointer className="h-4 w-4 text-muted-foreground" />}
        loading={loading}
        error={error}
      />
      
      <MetricsCard
        title="Unique Visitors"
        value={uniqueClicks.toLocaleString()}
        description="Distinct IP addresses"
        trend={calculateTrend(uniqueClicks, Math.max(0, uniqueClicks - 5))} // Mock trend
        icon={<Users className="h-4 w-4 text-muted-foreground" />}
        loading={loading}
        error={error}
      />
      
      <MetricsCard
        title="Today's Clicks"
        value={todayClicks.toLocaleString()}
        description="Clicks today"
        trend={calculateTrend(todayClicks, Math.max(0, todayClicks - 2))} // Mock trend
        icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
        loading={loading}
        error={error}
      />
      
      <MetricsCard
        title="Weekly Clicks"
        value={weeklyClicks.toLocaleString()}
        description="Last 7 days"
        trend={calculateTrend(weeklyClicks, Math.max(0, weeklyClicks - 20))} // Mock trend
        icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
        loading={loading}
        error={error}
      />
      
      <MetricsCard
        title="Monthly Clicks"
        value={monthlyClicks.toLocaleString()}
        description="Last 30 days"
        trend={calculateTrend(monthlyClicks, Math.max(0, monthlyClicks - 50))} // Mock trend
        icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
        loading={loading}
        error={error}
      />
      
      <MetricsCard
        title="Daily Average"
        value={averageClicksPerDay.toLocaleString()}
        description="Clicks per day"
        trend={calculateTrend(averageClicksPerDay, Math.max(0, averageClicksPerDay - 1))} // Mock trend
        icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />}
        loading={loading}
        error={error}
      />
    </div>
  )
}

// No data state component
export function NoDataState({ shortCode }: { shortCode: string }) {
  return (
    <Card className="border-dashed border-gray-300 bg-gray-50">
      <CardContent className="flex flex-col items-center justify-center py-12">
        <div className="rounded-full bg-gray-200 p-3 mb-4">
          <MousePointer className="h-6 w-6 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No analytics data yet
        </h3>
        <p className="text-gray-600 text-center max-w-md mb-4">
          The short code <code className="bg-gray-200 px-2 py-1 rounded text-sm">{shortCode}</code> hasn't received any clicks yet.
          Share your link and start tracking!
        </p>
        <div className="text-sm text-gray-500">
          Analytics will appear here once someone clicks on your short link.
        </div>
      </CardContent>
    </Card>
  )
}
