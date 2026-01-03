# Research Findings: Analytics Dashboard

**Date**: 2026-01-03  
**Feature**: 03-analytics-dashboard  
**Purpose**: Research decisions for analytics implementation

## Chart Library Selection

### Decision: Recharts over Chart.js
**Rationale**: Recharts is React-native with TypeScript support, better SSR compatibility with Next.js, and simpler API for our use cases. It also has better performance for large datasets and built-in responsive design.

**Implementation**:
```typescript
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

// Time series chart
<ResponsiveContainer width="100%" height={300}>
  <LineChart data={timeSeriesData}>
    <Line type="monotone" dataKey="clicks" stroke="#0F4C81" strokeWidth={2} />
    <XAxis dataKey="date" />
    <YAxis />
    <Tooltip />
  </LineChart>
</ResponsiveContainer>
```

**Alternatives considered**:
- Chart.js: Requires react-chartjs-2 wrapper, SSR issues
- D3.js: Too complex for our needs, steep learning curve
- Custom SVG: Too much development effort

## Real-time Updates Strategy

### Decision: WebSocket with Selective Updates
**Rationale**: To meet <30 second update requirement without constant polling. WebSocket pushes updates only when new data is available, reducing server load.

**Implementation Strategy**:
```typescript
// Server-side (Next.js API route)
import { Server as NetServer } from 'http'
import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'

export default async function SocketHandler(req: NextApiRequest, res: NextApiResponse) {
  if (res.socket.server.io) {
    res.end()
    return
  }

  const httpServer: NetServer = res.socket.server as any
  const io = new ServerIO(httpServer, {
    path: '/api/socket/io',
  })

  io.on('connection', (socket) => {
    socket.on('join-analytics', (shortCode: string) => {
      socket.join(`analytics-${shortCode}`)
    })
  })

  res.socket.server.io = io
  res.end()
}

// Client-side hook
function useRealtimeAnalytics(shortCode: string) {
  const [data, setData] = useState(initialData)
  
  useEffect(() => {
    const socket = io('/api/socket/io')
    socket.emit('join-analytics', shortCode)
    socket.on('analytics-update', (newData) => {
      setData(prev => mergeAnalyticsData(prev, newData))
    })
    return () => socket.disconnect()
  }, [shortCode])
  
  return data
}
```

**Update Frequency**: 
- Push updates every 30 seconds or after 100 new clicks
- Batch updates to prevent overwhelming clients
- Use Redis pub/sub for multi-instance support

## Data Aggregation Strategy

### Decision: Multi-level Aggregation with Materialized Views
**Rationale**: To achieve <2 second load times with millions of clicks, we need pre-aggregated data at different time granularities.

**Aggregation Levels**:
1. **Raw clicks**: Individual click records (for detailed exports)
2. **Hourly aggregates**: For last 7 days views
3. **Daily aggregates**: For last 30 days views
4. **Weekly aggregates**: For historical data

**Implementation**:
```sql
-- Materialized view for daily aggregates
CREATE MATERIALIZED VIEW daily_analytics AS
SELECT 
  short_code,
  DATE(clicked_at) as date,
  COUNT(*) as total_clicks,
  COUNT(DISTINCT ip_address) as unique_clicks,
  COUNT(DISTINCT device_type) as device_types
FROM click_log
GROUP BY short_code, DATE(clicked_at);

-- Refresh every hour
CREATE OR REPLACE FUNCTION refresh_daily_analytics()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY daily_analytics;
END;
$$ LANGUAGE plpgsql;
```

**Cache Strategy**:
- Redis cache for dashboard data (5-minute TTL)
- Incremental updates for real-time stats
- Background job to refresh aggregates

## Performance Optimization

### Decision: Database Partitioning + Indexing
**Rationale**: For permanent data retention with good performance, we need proper database organization.

**Partitioning Strategy**:
```sql
-- Partition click_log by month
CREATE TABLE click_log (
  id SERIAL,
  short_code VARCHAR(10),
  clicked_at TIMESTAMP WITH TIME ZONE,
  -- other fields
) PARTITION BY RANGE (clicked_at);

-- Create monthly partitions
CREATE TABLE click_log_2026_01 PARTITION OF click_log
  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
```

**Critical Indexes**:
```sql
-- For time-based queries
CREATE INDEX CONCURRENTLY idx_click_log_code_time 
ON click_log (short_code, clicked_at DESC);

-- For analytics aggregations
CREATE INDEX CONCURRENTLY idx_click_log_code_date 
ON click_log (short_code, DATE(clicked_at));

-- For unique counts
CREATE INDEX CONCURRENTLY idx_click_log_code_ip 
ON click_log (short_code, ip_address) WHERE clicked_at > NOW() - INTERVAL '30 days';
```

## Export Functionality

### Decision: Server-side CSV Generation with Streaming
**Rationale**: To handle large datasets without memory issues and support file sizes up to several GB.

**Implementation**:
```typescript
// Streaming CSV export
export async function GET(req: Request) {
  const { shortCode, startDate, endDate } = parseParams(req.url)
  
  const stream = new ReadableStream({
    async start(controller) {
      // Write CSV header
      controller.write('Timestamp,IP,Device,Browser,Location\n')
      
      // Stream data in batches
      const batchSize = 1000
      let offset = 0
      
      while (true) {
        const rows = await getClickData(shortCode, startDate, endDate, batchSize, offset)
        if (rows.length === 0) break
        
        for (const row of rows) {
          controller.write(formatCSVRow(row))
        }
        
        offset += batchSize
      }
      
      controller.close()
    }
  })
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${shortCode}-analytics.csv"`
    }
  })
}
```

**Performance Considerations**:
- Use database cursors for large exports
- Implement progress tracking for long exports
- Cache generated files for repeat downloads

## Mobile Responsiveness

### Decision: Adaptive Chart Layout
**Rationale**: Analytics must be usable on mobile devices with different screen sizes.

**Implementation Strategy**:
```typescript
// Responsive chart configuration
const chartConfig = {
  desktop: {
    height: 400,
    margin: { top: 20, right: 30, left: 20, bottom: 20 }
  },
  tablet: {
    height: 300,
    margin: { top: 10, right: 10, left: 10, bottom: 10 }
  },
  mobile: {
    height: 250,
    margin: { top: 5, right: 5, left: 5, bottom: 5 }
  }
}

function ResponsiveAnalyticsChart({ data }) {
  const [device, setDevice] = useState('desktop')
  
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setDevice('mobile')
      else if (window.innerWidth < 1024) setDevice('tablet')
      else setDevice('desktop')
    }
    
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  
  return (
    <ResponsiveContainer width="100%" height={chartConfig[device].height}>
      <BarChart data={data} margin={chartConfig[device].margin}>
        {/* Chart components */}
      </BarChart>
    </ResponsiveContainer>
  )
}
```

## No-Authentication Security

### Decision: Rate Limiting + Data Privacy
**Rationale**: Since analytics are public, we need to prevent abuse while protecting user privacy.

**Security Measures**:
```typescript
// Rate limiting per IP
const rateLimit = new Map<string, number>()

export async function GET(req: Request) {
  const ip = getClientIP(req)
  const requests = rateLimit.get(ip) || 0
  
  if (requests > 100) { // 100 requests per hour
    return new Response('Too many requests', { status: 429 })
  }
  
  rateLimit.set(ip, requests + 1)
  setTimeout(() => rateLimit.delete(ip), 3600000) // 1 hour
  
  // Return aggregated data only
  return getAggregatedAnalytics(shortCode)
}

// Privacy protection
function sanitizeAnalyticsData(data: RawClickData[]) {
  return data.map(click => ({
    timestamp: click.timestamp,
    country: click.country, // Country level only
    device: click.deviceType,
    browser: parseBrowser(click.userAgent)
    // No IP or exact location
  }))
}
```

## Technology Stack Summary

### Core Technologies
- **Next.js 14**: Full-stack framework with API routes
- **Recharts**: React-native charting library
- **Socket.io**: WebSocket for real-time updates
- **PostgreSQL**: Database with materialized views
- **Redis**: Caching and real-time data
- **Drizzle ORM**: Type-safe database operations

### Performance Technologies
- **Database partitioning**: For large datasets
- **Materialized views**: For fast aggregations
- **Redis pub/sub**: For multi-instance real-time
- **Streaming responses**: For large exports

## Conclusion

All technical decisions align with the constitution:
- Performance: <2s load time achievable with aggregation
- Simplicity: No auth, clean React components
- Modern UX: Responsive charts with #0F4C81 theme
- Analytics: Visual, time-based, no barriers
- Cloud-ready: Stateless design with external cache

The proposed architecture can handle millions of clicks while providing real-time updates and maintaining performance standards.
