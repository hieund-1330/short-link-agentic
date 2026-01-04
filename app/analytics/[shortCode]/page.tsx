'use client'

import { AnalyticsMetrics, NoDataState } from '@/components/analytics/MetricsCard'
import { AnalyticsData } from '@/lib/analytics/queries'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'

interface AnalyticsResponse {
  success: boolean
  data: AnalyticsData
  cached: boolean
  filters: any
  error?: string
}

export default function AnalyticsDashboard() {
  const params = useParams()
  const shortCode = params.shortCode as string

  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!shortCode) return

    const fetchAnalytics = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/analytics/${shortCode}`)
        const result: AnalyticsResponse = await response.json()

        if (result.success) {
          setAnalyticsData(result.data)
        } else {
          setError(result.error || 'Failed to load analytics data')
        }
      } catch (err) {
        console.error('Error fetching analytics:', err)
        setError('Network error. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchAnalytics()

    // Set up real-time updates (optional for MVP)
    const interval = setInterval(fetchAnalytics, 30000) // Refresh every 30 seconds

    return () => clearInterval(interval)
  }, [shortCode])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Analytics for <code className="bg-gray-100 px-2 py-1 rounded">{shortCode}</code>
            </h2>
            <p className="text-gray-600 mt-1">Loading analytics data...</p>
          </div>
        </div>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                  <div className="h-4 w-4 bg-gray-200 rounded"></div>
                </div>
                <div className="h-8 bg-gray-200 rounded w-16 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-24"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Analytics for <code className="bg-gray-100 px-2 py-1 rounded">{shortCode}</code>
            </h2>
            <p className="text-red-600 mt-1">Error loading analytics data</p>
          </div>
        </div>
        
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Unable to load analytics
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => window.location.reload()}
                  className="bg-red-100 text-red-800 px-3 py-2 rounded-md text-sm font-medium hover:bg-red-200 transition-colors"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!analyticsData || analyticsData.totalClicks === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Analytics for <code className="bg-gray-100 px-2 py-1 rounded">{shortCode}</code>
            </h2>
            <p className="text-gray-600 mt-1">
              {analyticsData ? 'No clicks recorded yet' : 'Analytics data not available'}
            </p>
          </div>
        </div>
        
        <NoDataState shortCode={shortCode} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Analytics for <code className="bg-gray-100 px-2 py-1 rounded">{shortCode}</code>
          </h2>
          <p className="text-gray-600 mt-1">
            Performance metrics and visitor insights
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => window.location.reload()}
            className="bg-white text-gray-700 px-4 py-2 rounded-md border border-gray-300 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Metrics</h3>
        <AnalyticsMetrics
          totalClicks={analyticsData.totalClicks}
          uniqueClicks={analyticsData.uniqueClicks}
          todayClicks={analyticsData.todayClicks}
          weeklyClicks={analyticsData.weeklyClicks}
          monthlyClicks={analyticsData.monthlyClicks}
          averageClicksPerDay={analyticsData.averageClicksPerDay}
          loading={loading}
          error={!!error}
        />
      </div>

      {/* Device Breakdown */}
      {analyticsData.topDevices.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Device Breakdown</h3>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {analyticsData.topDevices.map((device, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {device.count.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600 capitalize">{device.type}</div>
                  <div className="text-xs text-gray-500">{device.percentage}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Geographic Breakdown */}
      {analyticsData.topCountries.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Countries</h3>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {analyticsData.topCountries.slice(0, 5).map((country, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {country.count.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">{country.country}</div>
                  <div className="text-xs text-gray-500">{country.percentage}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Browser Breakdown */}
      {analyticsData.topBrowsers.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Browsers</h3>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {analyticsData.topBrowsers.slice(0, 5).map((browser, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {browser.count.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">{browser.browser}</div>
                  <div className="text-xs text-gray-500">{browser.percentage}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hourly Distribution */}
      {analyticsData.hourlyData.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Last 24 Hours</h3>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="grid grid-cols-12 gap-2">
              {analyticsData.hourlyData.map((hour, index) => (
                <div key={index} className="text-center">
                  <div className="text-xs text-gray-600 mb-1">{hour.hour}</div>
                  <div className="text-lg font-bold text-gray-900">{hour.clicks}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
