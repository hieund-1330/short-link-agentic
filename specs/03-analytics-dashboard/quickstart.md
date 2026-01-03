# Quick Start Guide: Analytics Dashboard

**Feature**: 03-analytics-dashboard  
**Version**: 1.0.0  
**Date**: 2026-01-03

## Overview

The Analytics Dashboard provides comprehensive, real-time analytics for short URLs without requiring authentication. Users can view click statistics, device breakdowns, geographic distribution, and export data for analysis.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 15+ with materialized views support
- Redis server for caching and real-time updates
- Features 01 (URL Shortening) and 02 (URL Redirect) implemented

## How It Works

### Dashboard Architecture

1. **Data Collection**: Each redirect logs click data to PostgreSQL
2. **Aggregation**: Background jobs aggregate data into materialized views
3. **Caching**: Redis stores pre-computed dashboard data
4. **Real-time Updates**: WebSocket pushes updates every 30 seconds
5. **Visualization**: React components render charts using Recharts

### Performance Features

- **Materialized Views**: Pre-aggregated data for fast queries
- **Multi-level Caching**: Redis cache with 5-minute TTL
- **Lazy Loading**: Charts load data on-demand
- **Responsive Design**: Optimized for all devices

## Accessing Analytics

### Direct URL Access

```
https://your-domain.com/analytics/{shortCode}
```

Example:
```
https://your-domain.com/analytics/abc123
```

No authentication required - analytics are publicly accessible.

## API Endpoints

### Main Analytics Endpoint

```http
GET /api/analytics/{shortCode}
```

**Query Parameters**:
- `startDate` (optional): Start date (YYYY-MM-DD)
- `endDate` (optional): End date (YYYY-MM-DD)
- `granularity` (optional): hour|day|week|month (default: day)

**Example Request**:
```bash
curl "https://your-domain.com/api/analytics/abc123?startDate=2026-01-01&endDate=2026-01-31&granularity=day"
```

**Response**:
```json
{
  "shortCode": "abc123",
  "originalUrl": "https://example.com/long-url",
  "summary": {
    "totalClicks": 5420,
    "uniqueClicks": 3891,
    "averageClicksPerDay": 174.8,
    "peakDay": "2026-01-15",
    "peakDayClicks": 342
  },
  "timeSeries": [
    {
      "timestamp": "2026-01-01T00:00:00Z",
      "clicks": 120,
      "uniqueClicks": 98
    }
  ],
  "deviceBreakdown": {
    "mobile": 3252,
    "desktop": 1894,
    "tablet": 274
  },
  "lastUpdated": "2026-01-03T15:30:00Z"
}
```

### Real-time Analytics

```http
GET /api/analytics/{shortCode}/realtime
```

**Response**:
```json
{
  "shortCode": "abc123",
  "activeUsers": 12,
  "recentClicks": [
    {
      "timestamp": "2026-01-03T15:29:45Z",
      "device": "mobile",
      "country": "VN"
    }
  ],
  "clicksLastHour": 45,
  "clicksToday": 287,
  "updatedAt": "2026-01-03T15:30:00Z"
}
```

### Export Data

```http
GET /api/analytics/{shortCode}/export?startDate=2026-01-01&endDate=2026-01-31&format=csv
```

**Response**: CSV file download with headers:
```
Timestamp,IP,Device,Browser,Country,City
2026-01-01T10:30:00Z,192.168.1.1,mobile,Chrome,VN,Ho Chi Minh City
```

## Implementation Guide

### 1. Set Up Analytics Page

Create `src/app/analytics/[shortCode]/page.tsx`:

```typescript
'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { AnalyticsDashboard } from '@/components/analytics/Dashboard'
import { getAnalytics } from '@/lib/api/analytics'
import { useRealtimeAnalytics } from '@/hooks/useRealtimeAnalytics'

export default function AnalyticsPage() {
  const params = useParams()
  const shortCode = params.shortCode as string
  const [data, setData] = useState(null)
  const realtimeData = useRealtimeAnalytics(shortCode)
  
  useEffect(() => {
    getAnalytics(shortCode).then(setData)
  }, [shortCode])
  
  return (
    <AnalyticsDashboard 
      data={data} 
      realtimeData={realtimeData}
      shortCode={shortCode}
    />
  )
}
```

### 2. Create Chart Components

```typescript
// src/components/analytics/TimeSeriesChart.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface TimeSeriesChartProps {
  data: Array<{ timestamp: string; clicks: number }>
  height?: number
}

export function TimeSeriesChart({ data, height = 400 }: TimeSeriesChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis 
          dataKey="timestamp" 
          tickFormatter={(value) => new Date(value).toLocaleDateString()}
          stroke="#666"
        />
        <YAxis stroke="#666" />
        <Tooltip 
          labelFormatter={(value) => new Date(value).toLocaleDateString()}
          contentStyle={{ 
            backgroundColor: '#fff',
            border: '1px solid #e0e0e0',
            borderRadius: '8px'
          }}
        />
        <Line 
          type="monotone" 
          dataKey="clicks" 
          stroke="#0F4C81" 
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
```

### 3. Set Up WebSocket for Real-time

```typescript
// src/hooks/useRealtimeAnalytics.ts
import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

interface RealtimeData {
  activeUsers: number
  recentClicks: Array<{ timestamp: string; device: string; country: string }>
  clicksLastHour: number
  clicksToday: number
}

export function useRealtimeAnalytics(shortCode: string) {
  const [data, setData] = useState<RealtimeData | null>(null)
  const [socket, setSocket] = useState<Socket | null>(null)
  
  useEffect(() => {
    const newSocket = io('/api/socket/io')
    setSocket(newSocket)
    
    newSocket.emit('join-analytics', shortCode)
    
    newSocket.on('analytics-update', (update) => {
      setData(prev => ({ ...prev, ...update }))
    })
    
    // Initial data fetch
    fetch(`/api/analytics/${shortCode}/realtime`)
      .then(res => res.json())
      .then(setData)
    
    return () => {
      newSocket.close()
    }
  }, [shortCode])
  
  return data
}
```

### 4. Create Materialized Views

```sql
-- Create daily analytics view
CREATE MATERIALIZED VIEW daily_analytics AS
SELECT 
  short_code,
  DATE(clicked_at) as date,
  COUNT(*) as total_clicks,
  COUNT(DISTINCT ip_address) as unique_clicks,
  jsonb_build_object(
    'mobile', COUNT(*) FILTER (WHERE device_type = 'mobile'),
    'desktop', COUNT(*) FILTER (WHERE device_type = 'desktop'),
    'tablet', COUNT(*) FILTER (WHERE device_type = 'tablet')
  ) as device_breakdown
FROM click_log
GROUP BY short_code, DATE(clicked_at);

-- Create unique index for concurrent refresh
CREATE UNIQUE INDEX idx_daily_analytics_unique 
ON daily_analytics (short_code, date);

-- Refresh function
CREATE OR REPLACE FUNCTION refresh_daily_analytics()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY daily_analytics;
END;
$$ LANGUAGE plpgsql;
```

### 5. Set Up Background Jobs

```typescript
// src/lib/jobs/analytics-refresh.ts
import cron from 'node-cron'

// Refresh hourly analytics every 10 minutes
cron.schedule('*/10 * * * *', async () => {
  await refreshHourlyAnalytics()
})

// Refresh daily analytics every hour
cron.schedule('0 * * * *', async () => {
  await refreshDailyAnalytics()
})

// Clean up old export files daily
cron.schedule('0 2 * * *', async () => {
  await cleanupExportFiles()
})
```

## Testing

### Unit Tests

```bash
npm test -- analytics.test.ts
```

### E2E Tests

```bash
npm run test:e2e -- analytics-dashboard.spec.ts
```

### Performance Testing

Test dashboard load with large datasets:

```javascript
// load-test-analytics.js
import http from 'k6/http'
import { check } from 'k6'

export let options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 200 }, // Ramp up to 200 users
    { duration: '5m', target: 200 }, // Stay at 200 users
  ],
}

export default function() {
  const response = http.get('http://localhost:3000/api/analytics/test123')
  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 2000ms': (r) => r.timings.duration < 2000,
  })
}
```

## Monitoring

### Key Metrics

1. **Dashboard Load Time**
   - Target: <2 seconds for 1M clicks
   - Monitor: API response times

2. **Real-time Latency**
   - Target: <30 seconds update delay
   - Monitor: WebSocket message latency

3. **Cache Hit Rate**
   - Target: >90% cache hits
   - Monitor: Redis performance

4. **Concurrent Users**
   - Target: Support 100 concurrent viewers
   - Monitor: Active WebSocket connections

### Dashboard Metrics Example

```typescript
// Track analytics performance
import { collectMetrics } from '@/lib/monitoring'

export async function getAnalyticsWithMetrics(shortCode: string) {
  const start = Date.now()
  const result = await getAnalytics(shortCode)
  const duration = Date.now() - start
  
  collectMetrics('analytics_fetch', {
    shortCode,
    duration,
    recordCount: result.timeSeries.length,
    cacheHit: result.fromCache
  })
  
  return result
}
```

## Troubleshooting

### Common Issues

1. **Slow Dashboard Load**
   - Check materialized view refresh
   - Verify cache is working
   - Monitor query performance

2. **Real-time Updates Not Working**
   - Verify WebSocket connection
   - Check Redis pub/sub
   - Review client-side error logs

3. **Large Export Timeouts**
   - Use streaming responses
   - Implement background jobs
   - Consider file size limits

### Debug Mode

Enable analytics debugging:

```bash
DEBUG=analytics:* npm run dev
```

## Security Considerations

1. **Rate Limiting**
   ```typescript
   // Limit analytics API calls
   const rateLimit = new Map()
   
   export async function GET(req: Request) {
     const ip = getClientIP(req)
     const key = `analytics:${ip}`
     const requests = rateLimit.get(key) || 0
     
     if (requests > 100) {
       return new Response('Too many requests', { status: 429 })
     }
     
     rateLimit.set(key, requests + 1)
     setTimeout(() => rateLimit.delete(key), 3600000)
   }
   ```

2. **Data Privacy**
   - Hash IP addresses
   - Show only country-level location
   - No personal data in exports

3. **Access Control**
   - Public analytics (no auth)
   - Rate limit per IP
   - Monitor for abuse

## Deployment Notes

### Environment Variables

```bash
# Analytics settings
ANALYTICS_CACHE_TTL=300
REALTIME_UPDATE_INTERVAL=30000
MAX_EXPORT_RECORDS=5000000

# Background jobs
ENABLE_ANALYTICS_JOBS=true
JOB_CONCURRENCY=5

# WebSocket
WEBSOCKET_PATH=/api/socket/io
WEBSOCKET_CORS_ORIGIN=*
```

### Database Optimization

```sql
-- Partition click log by month
CREATE TABLE click_log_y2026m01 PARTITION OF click_log
FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

-- Create indexes for performance
CREATE INDEX CONCURRENTLY idx_click_log_analytics
ON click_log (short_code, DATE(clicked_at), device_type);

-- Analyze table statistics
ANALYZE click_log;
```

## Performance Optimization Tips

1. **Use Aggregated Data**
   - Query materialized views instead of raw data
   - Cache dashboard data in Redis
   - Pre-calculate complex metrics

2. **Optimize Charts**
   - Limit data points to 100 for visualization
   - Use sampling for large datasets
   - Implement lazy loading for tabs

3. **Database Optimization**
   - Partition by date
   - Use appropriate indexes
   - Schedule regular VACUUM

## Next Steps

1. Implement basic dashboard with total clicks
2. Add time-series charts
3. Integrate real-time updates
4. Add device and location breakdowns
5. Implement export functionality
6. Set up monitoring and alerts
7. Performance testing and optimization

## Related Documentation

- [Feature 01: URL Shortening](../01-url-shortening/)
- [Feature 02: URL Redirect](../02-url-redirect/)
- [Data Model](./data-model.md)
- [API Contracts](./contracts/analytics-api.yaml)
- [Research Findings](./research.md)
