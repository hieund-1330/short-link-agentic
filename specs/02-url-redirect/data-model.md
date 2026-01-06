# Data Model: URL Redirect Feature

**Date**: 2026-01-03  
**Feature**: 02-url-redirect  
**Database**: PostgreSQL 15+ with Drizzle ORM

## Entity: ClickLog

Stores individual click events for analytics tracking.

```typescript
// src/models/analytics.ts
import { pgTable, serial, timestamp, varchar, text, integer, index } from 'drizzle-orm/pg-core'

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
  
  // Device information (extracted from user agent)
  deviceType: varchar('device_type', { length: 20 }), // mobile, desktop, tablet
  browser: varchar('browser', { length: 50 }),
  os: varchar('os', { length: 50 }),
  
  // Performance metrics
  redirectTime: integer('redirect_time'), // Time in milliseconds
}, (table) => ({
  // Indexes for performance
  shortCodeIdx: index('idx_click_log_short_code').on(table.shortCode),
  clickedAtIdx: index('idx_click_log_clicked_at').on(table.clickedAt),
  shortCodeDateIdx: index('idx_click_log_code_date').on(table.shortCode, table.clickedAt),
}))
```

## Entity: RedirectStats

Aggregated statistics for quick analytics queries.

```typescript
export const redirectStats = pgTable('redirect_stats', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull().unique(),
  
  // Total counters
  totalClicks: integer('total_clicks').default(0).notNull(),
  uniqueClicks: integer('unique_clicks').default(0).notNull(),
  
  // Time-based counters
  todayClicks: integer('today_clicks').default(0).notNull(),
  weekClicks: integer('week_clicks').default(0).notNull(),
  monthClicks: integer('month_clicks').default(0).notNull(),
  
  // Last updated
  lastClickedAt: timestamp('last_clicked_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  shortCodeIdx: index('idx_redirect_stats_short_code').on(table.shortCode),
}))
```

## Entity: ShortUrl (Reference from Feature 01)

```typescript
export const shortUrl = pgTable('short_urls', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull().unique(),
  originalUrl: text('original_url').notNull(),
  
  // Status
  isActive: boolean('is_active').default(true).notNull(),
  
  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  
  // Optional metadata
  title: varchar('title', { length: 200 }),
  description: text('description'),
  
  // Creator (future feature)
  createdBy: varchar('created_by', { length: 100 }),
}, (table) => ({
  shortCodeIdx: index('idx_short_urls_code').on(table.shortCode),
  isActiveIdx: index('idx_short_urls_active').on(table.isActive),
}))
```

## Validation Rules

### ShortCode Validation
```typescript
export const shortCodeValidation = {
  length: { min: 4, max: 10 },
  pattern: /^[a-zA-Z0-9]+$/,
  reserved: ['api', 'admin', 'www', 'mail', 'ftp', 'localhost'],
}
```

### URL Validation
```typescript
export const urlValidation = {
  protocols: ['http:', 'https:'],
  maxLength: 2048,
  blockInternalIPs: true,
  blockLocalhost: true,
}
```

## State Transitions

### Short URL Lifecycle
```
Created → Active → [Optional: Expired/Deactivated]
    ↓
    ↳ Click Logging (continuous)
```

### Click Processing Flow
```
Request → Validation → Cache Check → DB Lookup → Redirect
    ↓
    ↳ Async: Log Click → Update Stats
```

## Performance Considerations

### Database Indexing Strategy
1. **Primary queries**: `shortCode` lookups - indexed on all tables
2. **Time-based queries**: `clickedAt` indexed with date partitioning
3. **Analytics queries**: Composite indexes on `(shortCode, clickedAt)`

### Partitioning Strategy (Future)
- Partition `clickLog` by month for better performance
- Consider TimescaleDB for time-series optimization

### Caching Layer
```typescript
// Redis cache structure
interface CacheEntry {
  shortCode: string
  originalUrl: string
  isActive: boolean
  expiresAt?: string
}

// Cache keys
const CACHE_KEYS = {
  url: (code: string) => `url:${code}`,
  stats: (code: string) => `stats:${code}`,
  hotUrls: 'hot_urls' // Sorted set for frequently accessed URLs
}
```

## Data Retention Policy

### Click Logs
- Keep raw logs for 90 days
- Aggregate to daily stats after 90 days
- Delete raw logs older than 1 year

### Statistics
- Keep aggregated stats indefinitely
- Archive yearly summaries
- Option to export data before deletion

## Privacy & Compliance

### Data Collection
- IP addresses: Store but consider hashing for privacy
- User agents: Store full string for analytics
- Geolocation: Country level only (no precise location)

### GDPR Considerations
- No personal data collected
- Clear data retention policy
- Option to delete specific URLs on request
