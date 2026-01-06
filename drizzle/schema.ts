import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar
} from 'drizzle-orm/pg-core'

export const shortUrls = pgTable(
  'short_urls',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    shortCode: text('short_code').notNull().unique(),
    originalUrl: text('original_url').notNull(),
    customAlias: text('custom_alias').unique(),
    title: varchar('title', { length: 200 }),
    description: text('description'),
    tags: text('tags'),
    isActive: boolean('is_active').default(true).notNull(),
    totalClicks: integer('total_clicks').default(0).notNull(),
    uniqueClicks: integer('unique_clicks').default(0).notNull(),
    lastClickedAt: timestamp('last_clicked_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    deleteScheduledAt: timestamp('delete_scheduled_at', { withTimezone: true }),
    createdBy: varchar('created_by', { length: 100 }),
    
    // Full-text search (will be added via raw SQL)
    // searchVector: tsvector('search_vector'),
  },
  (table) => ({
    // Primary indexes
    shortCodeIdx: index('idx_short_urls_code').on(table.shortCode),
    createdAtIdx: index('idx_short_urls_created').on(table.createdAt),
    deletedAtIdx: index('idx_short_urls_deleted').on(table.deletedAt),
    
    // Search index (will be added via raw SQL)
    // searchIdx: index('idx_short_urls_search').using('gin', table.searchVector),
    
    // Composite indexes for common queries
    activeCreatedIdx: index('idx_short_urls_active_created').on(table.isActive, table.createdAt),
    clicksIdx: index('idx_short_urls_clicks').on(table.totalClicks.desc()),
    lastClickedIdx: index('idx_short_urls_last_clicked').on(table.lastClickedAt.desc()),
    
    // Legacy indexes for backward compatibility
    createdAtIndex: index('idx_created_at').on(table.createdAt),
    activeIndex: index('idx_is_active').on(table.isActive),
    shortCodeActiveIndex: index('idx_short_code_active').on(table.shortCode, table.isActive),
    customAliasActiveIndex: index('idx_custom_alias_active').on(table.customAlias, table.isActive),
  })
)

// TypeScript types inferred from schema
export type ShortURL = typeof shortUrls.$inferSelect
export type NewShortURL = typeof shortUrls.$inferInsert

// ClickLog table for analytics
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

// RedirectStats table for aggregated statistics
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

// TypeScript types for analytics tables
export type ClickLog = typeof clickLog.$inferSelect
export type NewClickLog = typeof clickLog.$inferInsert
export type RedirectStats = typeof redirectStats.$inferSelect
export type NewRedirectStats = typeof redirectStats.$inferInsert

// DailyAnalytics materialized view for fast daily statistics
export const dailyAnalytics = pgTable('daily_analytics', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull(),
  date: timestamp('date', { mode: 'date' }).notNull(),
  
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

// HourlyAnalytics materialized view for real-time statistics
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

// ExportJob table for tracking large export requests
export const exportJob = pgTable('export_job', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull(),
  
  // Export parameters
  startDate: timestamp('start_date', { mode: 'date' }).notNull(),
  endDate: timestamp('end_date', { mode: 'date' }).notNull(),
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

// TypeScript types for new analytics tables
export type DailyAnalytics = typeof dailyAnalytics.$inferSelect
export type NewDailyAnalytics = typeof dailyAnalytics.$inferInsert
export type HourlyAnalytics = typeof hourlyAnalytics.$inferSelect
export type NewHourlyAnalytics = typeof hourlyAnalytics.$inferInsert
export type ExportJob = typeof exportJob.$inferSelect
export type NewExportJob = typeof exportJob.$inferInsert

// LinkActivity table for audit trail
export const linkActivity = pgTable('link_activity', {
  id: serial('id').primaryKey(),
  linkId: text('link_id').notNull().references(() => shortUrls.id),
  
  // Activity details
  action: varchar('action', { length: 50 }).notNull(), // created, updated, deleted, activated, deactivated
  oldValues: jsonb('old_values'), // Previous state
  newValues: jsonb('new_values'), // New state
  
  // Metadata
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  
  // Timestamp
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  
  // Actor (future use)
  actorId: varchar('actor_id', { length: 100 }),
}, (table) => ({
  linkIdx: index('idx_activity_link').on(table.linkId),
  actionIdx: index('idx_activity_action').on(table.action),
  createdAtIdx: index('idx_activity_created').on(table.createdAt),
}))

// TypeScript types for link activity
export type LinkActivity = typeof linkActivity.$inferSelect
export type NewLinkActivity = typeof linkActivity.$inferInsert
