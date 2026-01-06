# Data Model: Analytics Dashboard

**Date**: 2026-01-03  
**Feature**: 03-analytics-dashboard  
**Database**: PostgreSQL 15+ with Drizzle ORM

## Entity: ClickLog (Extended from Feature 02)

Extended to support richer analytics and device detection.

```typescript
// src/models/analytics.ts
import { pgTable, serial, timestamp, varchar, text, integer, index, jsonb } from 'drizzle-orm/pg-core'

export const clickLog = pgTable('click_log', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull(),
  originalUrl: text('original_url').notNull(),
  
  // Timestamp information
  clickedAt: timestamp('clicked_at', { withTimezone: true }).defaultNow().notNull(),
  
  // Request metadata
  ipAddress: varchar('ip_address', { length: 45 }), // IPv6 compatible
  userAgent: text('user_agent'),
  referer: text('referer'),
  country: varchar('country', { length: 2 }), // ISO 3166-1 alpha-2
  city: varchar('city', { length: 100 }),
  
  // Device information (parsed from user agent)
  deviceType: varchar('device_type', { length: 20 }), // mobile, desktop, tablet, bot
  browser: varchar('browser', { length: 50 }),
  browserVersion: varchar('browser_version', { length: 20 }),
  os: varchar('os', { length: 50 }),
  osVersion: varchar('os_version', { length: 20 }),
  
  // Additional analytics data
  screenResolution: varchar('screen_resolution', { length: 20 }),
  language: varchar('language', { length: 10 }), // e.g., en, vi, fr
  
  // Performance metrics
  redirectTime: integer('redirect_time'), // Time in milliseconds
  
  // Geolocation precision (for future use)
  latitude: numeric('latitude', { precision: 10, scale: 7 }),
  longitude: numeric('longitude', { precision: 10, scale: 7 }),
  
  // Raw user agent for future parsing
  rawUserAgent: text('raw_user_agent'),
}, (table) => ({
  // Indexes for performance
  shortCodeIdx: index('idx_click_log_short_code').on(table.shortCode),
  clickedAtIdx: index('idx_click_log_clicked_at').on(table.clickedAt),
  shortCodeDateIdx: index('idx_click_log_code_date').on(table.shortCode, table.clickedAt),
  deviceTypeIdx: index('idx_click_log_device').on(table.deviceType),
  countryIdx: index('idx_click_log_country').on(table.country),
  // Composite indexes for common queries
  codeDeviceDateIdx: index('idx_click_log_code_device_date').on(table.shortCode, table.deviceType, table.clickedAt),
}))
```

## Entity: DailyAnalytics (Materialized View)

Pre-aggregated daily statistics for fast queries.

```typescript
// Daily aggregated view
export const dailyAnalytics = pgTable('daily_analytics', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull(),
  date: date('date').notNull(),
  
  // Click metrics
  totalClicks: integer('total_clicks').default(0).notNull(),
  uniqueClicks: integer('unique_clicks').default(0).notNull(),
  
  // Device breakdown (stored as JSON)
  deviceBreakdown: jsonb('device_breakdown').$type<{
    mobile: number;
    desktop: number;
    tablet: number;
    bot: number;
  }>(),
  
  // Browser breakdown (top 5)
  browserBreakdown: jsonb('browser_breakdown').$type<Record<string, number>>(),
  
  // Geographic breakdown (top 10 countries)
  countryBreakdown: jsonb('country_breakdown').$type<Record<string, number>>(),
  
  // Hourly distribution (24 hours)
  hourlyDistribution: jsonb('hourly_distribution').$type<number[]>(),
  
  // Referrer breakdown
  referrerBreakdown: jsonb('referrer_breakdown').$type<Record<string, number>>(),
  
  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  shortCodeDateIdx: index('idx_daily_code_date').on(table.shortCode, table.date),
  dateIdx: index('idx_daily_date').on(table.date),
}))
```

## Entity: HourlyAnalytics (Materialized View)

Real-time hourly statistics for recent data.

```typescript
export const hourlyAnalytics = pgTable('hourly_analytics', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull(),
  hour: timestamp('hour', { withTimezone: true }).notNull(),
  
  // Click metrics
  totalClicks: integer('total_clicks').default(0).notNull(),
  uniqueClicks: integer('unique_clicks').default(0).notNull(),
  
  // Real-time counters
  activeUsers: integer('active_users').default(0).notNull(), // Users in last 5 minutes
  
  // Performance metrics
  avgRedirectTime: integer('avg_redirect_time'), // Average in ms
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  shortCodeHourIdx: index('idx_hourly_code_hour').on(table.shortCode, table.hour),
  hourIdx: index('idx_hourly_hour').on(table.hour),
}))
```

## Entity: AnalyticsCache

Redis cache structure for dashboard data.

```typescript
// Redis cache schema (not a table, but structure documentation)
interface AnalyticsCacheEntry {
  shortCode: string
  data: {
    totalClicks: number
    uniqueClicks: number
    todayClicks: number
    weeklyClicks: number
    monthlyClicks: number
    topDevices: Array<{ type: string; count: number }>
    topCountries: Array<{ country: string; count: number }>
    hourlyData: Array<{ hour: string; clicks: number }>
    dailyData: Array<{ date: string; clicks: number }>
  }
  lastUpdated: string
  ttl: number
}

// Cache keys
const CACHE_KEYS = {
  dashboard: (code: string) => `analytics:dashboard:${code}`,
  realtime: (code: string) => `analytics:realtime:${code}`,
  export: (code: string, hash: string) => `export:${code}:${hash}`,
}
```

## Entity: ExportJob

Track large export requests.

```typescript
export const exportJob = pgTable('export_job', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull(),
  
  // Export parameters
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  format: varchar('format', { length: 10 }).default('csv'),
  
  // Job status
  status: varchar('status', { length: 20 }).default('pending'), // pending, processing, completed, failed
  progress: integer('progress').default(0), // Percentage
  
  // Results
  fileUrl: text('file_url'),
  recordCount: integer('record_count').default(0),
  
  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
  expiresAt: timestamp('expires_at'), // File expiration
}, (table) => ({
  shortCodeIdx: index('idx_export_short_code').on(table.shortCode),
  statusIdx: index('idx_export_status').on(table.status),
  createdAtIdx: index('idx_export_created').on(table.createdAt),
}))
```

## Validation Rules

### Analytics Query Validation
```typescript
export const analyticsQueryValidation = {
  dateRange: {
    maxRange: 365, // Maximum 1 year
    minDate: new Date('2025-01-01'), // Project start
  },
  pagination: {
    defaultLimit: 100,
    maxLimit: 10000,
  },
  aggregation: {
    allowedLevels: ['hour', 'day', 'week', 'month'],
    defaultLevel: 'day',
  }
}
```

### Export Validation
```typescript
export const exportValidation = {
  maxRecords: 5000000, // 5 million records per export
  maxFileSize: '500MB', // Compressed CSV
  rateLimit: {
    perIP: '3 per hour',
    perShortCode: '10 per day',
  },
  retention: '7 days' // Export files retained for 7 days
}
```

## State Transitions

### Analytics Data Flow
```
Click Event → Raw ClickLog →
  ↳ Hourly Aggregation (every hour)
  ↳ Daily Aggregation (every night)
  ↳ Cache Update (every 5 minutes)
```

### Export Job Flow
```
Request → Pending → Processing → [Completed/Failed]
    ↓
    ↳ File Generation → Upload → Notify → [Auto-delete after 7 days]
```

## Performance Considerations

### Database Optimization
1. **Partitioning**: Monthly partitions for ClickLog table
2. **Materialized Views**: Refresh strategy
   - Hourly view: Every 10 minutes
   - Daily view: Every hour
3. **Indexes**: Composite indexes for common query patterns

### Query Patterns
```typescript
// Efficient time-series query
async function getTimeSeriesData(shortCode: string, startDate: Date, endDate: Date) {
  // Use materialized view for recent data
  if (daysBetween(startDate, endDate) <= 7) {
    return db.select()
      .from(hourlyAnalytics)
      .where(and(
        eq(hourlyAnalytics.shortCode, shortCode),
        gte(hourlyAnalytics.hour, startDate),
        lte(hourlyAnalytics.hour, endDate)
      ))
  }
  
  // Use daily view for historical data
  return db.select()
    .from(dailyAnalytics)
    .where(and(
      eq(dailyAnalytics.shortCode, shortCode),
      gte(dailyAnalytics.date, startDate),
      lte(dailyAnalytics.date, endDate)
    ))
}
```

## Data Retention & Archival

### Retention Policy
- **Raw ClickLog**: Keep forever (permanent storage)
- **Hourly Analytics**: 90 days, then aggregate to daily
- **Daily Analytics**: Keep forever
- **Export Files**: 7 days auto-delete

### Archival Strategy
```sql
-- Archive old raw logs to cheaper storage
CREATE TABLE click_log_archive (LIKE click_log INCLUDING ALL)

-- Archive function
CREATE OR REPLACE FUNCTION archive_click_logs(older_than_days INT)
RETURNS void AS $$
BEGIN
  -- Move old data to archive
  INSERT INTO click_log_archive
  SELECT * FROM click_log
  WHERE clicked_at < NOW() - INTERVAL '1 day' * older_than_days;
  
  -- Delete from main table
  DELETE FROM click_log
  WHERE clicked_at < NOW() - INTERVAL '1 day' * older_than_days;
END;
$$ LANGUAGE plpgsql;
```

## Privacy & Compliance

### Data Anonymization
```typescript
// Hash IP addresses for privacy
function hashIP(ip: string): string {
  return createHash('sha256')
    .update(ip + process.env.IP_SALT!)
    .digest('hex')
    .substring(0, 16)
}

// Aggregate data for public view
function sanitizeForPublic(data: ClickData[]) {
  return {
    totalClicks: data.length,
    uniqueClicks: new Set(data.map(d => d.hashedIP)).size,
    deviceBreakdown: aggregateByDevice(data),
    countryBreakdown: aggregateByCountry(data),
    // No individual IP or precise location
  }
}
```

### GDPR Compliance
- No personal data collected
- IP addresses hashed
- Data retention clearly defined
- Export includes only aggregated data

## Real-time Updates

### WebSocket Event Schema
```typescript
interface AnalyticsUpdateEvent {
  shortCode: string
  type: 'click' | 'batch'
  data: {
    totalClicks: number
    lastClickTime: string
    deviceType?: string
    country?: string
  }
  timestamp: string
}

// Batch update for efficiency
interface BatchAnalyticsUpdate {
  shortCode: string
  period: 'hour' | 'day'
  metrics: {
    clicks: number
    uniqueClicks: number
    deviceBreakdown: Record<string, number>
  }
}
```

## Migration Scripts

### Create Materialized Views
```sql
-- Daily analytics view
CREATE MATERIALIZED VIEW daily_analytics AS
SELECT 
  short_code,
  DATE(clicked_at) as date,
  COUNT(*) as total_clicks,
  COUNT(DISTINCT ip_address) as unique_clicks,
  jsonb_build_object(
    'mobile', COUNT(*) FILTER (WHERE device_type = 'mobile'),
    'desktop', COUNT(*) FILTER (WHERE device_type = 'desktop'),
    'tablet', COUNT(*) FILTER (WHERE device_type = 'tablet'),
    'bot', COUNT(*) FILTER (WHERE device_type = 'bot')
  ) as device_breakdown
FROM click_log
GROUP BY short_code, DATE(clicked_at);

-- Create unique index for concurrent refresh
CREATE UNIQUE INDEX idx_daily_analytics_unique 
ON daily_analytics (short_code, date);
```

This data model supports all analytics requirements while maintaining performance for large datasets.
