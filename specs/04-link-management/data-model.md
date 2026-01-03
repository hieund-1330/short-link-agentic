# Data Model: Link Management

**Date**: 2026-01-03  
**Feature**: 04-link-management  
**Database**: PostgreSQL 15+ with Drizzle ORM

## Entity: ShortUrls (Extended)

Extended from Feature 01 to support management features.

```typescript
// src/models/links.ts
import { pgTable, serial, timestamp, varchar, text, boolean, index, tsvector } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const shortUrls = pgTable('short_urls', {
  id: serial('id').primaryKey(),
  shortCode: varchar('short_code', { length: 10 }).notNull().unique(),
  originalUrl: text('original_url').notNull(),
  
  // Metadata
  title: varchar('title', { length: 200 }),
  description: text('description'),
  tags: varchar('tags', { length: 500 }), // Comma-separated tags
  
  // Status
  isActive: boolean('is_active').default(true).notNull(),
  
  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  
  // Management fields
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  deleteScheduledAt: timestamp('delete_scheduled_at', { withTimezone: true }),
  
  // Creator (future use)
  createdBy: varchar('created_by', { length: 100 }),
  
  // Analytics cache
  totalClicks: integer('total_clicks').default(0).notNull(),
  lastClickedAt: timestamp('last_clicked_at', { withTimezone: true }),
  
  // Full-text search
  searchVector: tsvector('search_vector'),
}, (table) => ({
  // Primary indexes
  shortCodeIdx: index('idx_short_urls_code').on(table.shortCode),
  createdAtIdx: index('idx_short_urls_created').on(table.createdAt),
  deletedAtIdx: index('idx_short_urls_deleted').on(table.deletedAt),
  
  // Search index
  searchIdx: index('idx_short_urls_search').using('gin', table.searchVector),
  
  // Composite indexes for common queries
  activeCreatedIdx: index('idx_short_urls_active_created').on(table.isActive, table.createdAt),
  clicksIdx: index('idx_short_urls_clicks').on(table.totalClicks.desc()),
  lastClickedIdx: index('idx_short_urls_last_clicked').on(table.lastClickedAt.desc()),
}))

// Relations
export const shortUrlsRelations = relations(shortUrls, ({ many }) => ({
  clickLogs: many(clickLog),
  redirectStats: many(redirectStats),
}))
```

## Entity: LinkCollection

Virtual entity for managing collections of links (future feature).

```typescript
export const linkCollections = pgTable('link_collections', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  
  // Metadata
  color: varchar('color', { length: 7 }), // Hex color code
  icon: varchar('icon', { length: 50 }),
  
  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  
  // Owner (future use)
  ownerId: varchar('owner_id', { length: 100 }),
}, (table) => ({
  nameIdx: index('idx_collections_name').on(table.name),
  ownerIdx: index('idx_collections_owner').on(table.ownerId),
}))

// Junction table for many-to-many relationship
export const linkCollectionJunction = pgTable('link_collection_junction', {
  linkId: integer('link_id').notNull().references(() => shortUrls.id),
  collectionId: integer('collection_id').notNull().references(() => linkCollections.id),
  addedAt: timestamp('added_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.linkId, table.collectionId] }),
  linkIdx: index('idx_junction_link').on(table.linkId),
  collectionIdx: index('idx_junction_collection').on(table.collectionId),
}))
```

## Entity: LinkActivity

Track management activities for audit trail.

```typescript
export const linkActivity = pgTable('link_activity', {
  id: serial('id').primaryKey(),
  linkId: integer('link_id').notNull().references(() => shortUrls.id),
  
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
```

## Entity: ImportedLinks

Track bulk import operations.

```typescript
export const importedLinks = pgTable('imported_links', {
  id: serial('id').primaryKey(),
  batchId: varchar('batch_id', { length: 50 }).notNull().unique(),
  
  // Import details
  originalUrl: text('original_url').notNull(),
  shortCode: varchar('short_code', { length: 10 }),
  title: varchar('title', { length: 200 }),
  
  // Status
  status: varchar('status', { length: 20 }).default('pending'), // pending, success, failed
  errorMessage: text('error_message'),
  
  // Timestamps
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }),
}, (table) => ({
  batchIdx: index('idx_imported_batch').on(table.batchId),
  statusIdx: index('idx_imported_status').on(table.status),
}))
```

## Views for Management

### Link Summary View

```sql
-- Materialized view for link list with stats
CREATE MATERIALIZED VIEW link_summary AS
SELECT 
  su.id,
  su.short_code,
  su.original_url,
  su.title,
  su.created_at,
  su.is_active,
  su.total_clicks,
  su.last_clicked_at,
  COALESCE(rs.unique_clicks, 0) as unique_clicks,
  CASE 
    WHEN su.last_clicked_at > NOW() - INTERVAL '24 hours' THEN 'active'
    WHEN su.last_clicked_at > NOW() - INTERVAL '7 days' THEN 'recent'
    ELSE 'inactive'
  END as activity_status
FROM short_urls su
LEFT JOIN redirect_stats rs ON su.short_code = rs.short_code
WHERE su.deleted_at IS NULL;

-- Index for the view
CREATE UNIQUE INDEX idx_link_summary_id ON link_summary (id);
CREATE INDEX idx_link_summary_activity ON link_summary (activity_status);
```

### Search Results View

```sql
-- View for search results with relevance
CREATE VIEW link_search_results AS
SELECT 
  su.*,
  ts_rank(su.search_vector, plainto_tsquery('english', $1)) as relevance_score
FROM short_urls su
WHERE su.deleted_at IS NULL
  AND su.search_vector @@ plainto_tsquery('english', $1)
ORDER BY relevance_score DESC, su.created_at DESC;
```

## Validation Rules

### Link Management Validation
```typescript
export const linkManagementValidation = {
  // Search
  searchQuery: {
    minLength: 1,
    maxLength: 100,
    allowedChars: /^[a-zA-Z0-9\s\-._~:/?#[\]@!$&'()*+,;=%]+$/
  },
  
  // Pagination
  pagination: {
    defaultLimit: 20,
    maxLimit: 100,
    minLimit: 1
  },
  
  // Sorting
  sortFields: ['createdAt', 'totalClicks', 'lastClickedAt', 'title'],
  sortOrders: ['asc', 'desc'],
  
  // Tags
  tags: {
    maxTags: 10,
    maxTagLength: 30,
    pattern: /^[a-zA-Z0-9\-_\s]+$/
  },
  
  // Title/Description
  title: {
    maxLength: 200,
    minLength: 0
  },
  description: {
    maxLength: 500,
    minLength: 0
  }
}
```

### Delete Validation
```typescript
export const deleteValidation = {
  // Can delete if:
  // - Link is older than 1 hour (prevent accidental deletion of new links)
  // - Not more than 100 deletions per hour per IP
  // - Link has no active campaigns (future feature)
  
  gracePeriod: 24 * 60 * 60 * 1000, // 24 hours in ms
  maxDeletionsPerHour: 100,
  minLinkAge: 60 * 60 * 1000 // 1 hour in ms
}
```

## State Transitions

### Link Lifecycle
```
Created → Active → [Deactivated] → [Deleted]
    ↓         ↓           ↓            ↓
  Analytics  Updates   No Redirect   Soft Delete
    ↓         ↓           ↓            ↓
  Stats     Reactivate  Reactivate  Permanent Delete
```

### Delete Flow
```
Request → Soft Delete → [Grace Period] → Permanent Delete
    ↓           ↓              ↓              ↓
  Archive   Scheduled     Can Recover   Cleanup Job
```

## Performance Considerations

### Query Patterns
```typescript
// Efficient list with pagination
async function getLinkList(options: ListOptions) {
  const { limit = 20, cursor, sortBy = 'createdAt', sortOrder = 'desc' } = options
  
  let query = db
    .select()
    .from(linkSummary)
    .orderBy(
      sortOrder === 'desc' 
        ? desc(linkSummary[sortBy])
        : asc(linkSummary[sortBy])
    )
    .limit(limit + 1)
  
  if (cursor) {
    query = query.where(
      sortOrder === 'desc'
        ? lt(linkSummary.id, cursor)
        : gt(linkSummary.id, cursor)
    )
  }
  
  const results = await query
  const hasMore = results.length > limit
  
  return {
    links: hasMore ? results.slice(0, -1) : results,
    nextCursor: hasMore ? results[results.length - 1].id : undefined,
    hasMore
  }
}

// Full-text search
async function searchLinks(query: string, options: SearchOptions) {
  return db
    .execute(
      sql`SELECT * FROM link_search_results($1) LIMIT ${options.limit}`
    )
}
```

### Index Strategy
1. **Primary queries**: ID-based cursor pagination
2. **Search**: GIN index on tsvector
3. **Sorting**: Individual indexes on sortable columns
4. **Soft delete**: Filtered index on deleted_at IS NULL

## Cache Strategy

### Redis Cache Schema
```typescript
interface LinkListCache {
  cursor: string
  data: LinkSummary[]
  total: number
  cachedAt: string
}

interface LinkStatsCache {
  shortCode: string
  totalClicks: number
  uniqueClicks: number
  lastClickedAt: string
  lastUpdated: string
}

// Cache keys
const CACHE_KEYS = {
  linkList: (cursor: string) => `links:list:${cursor}`,
  linkStats: (code: string) => `links:stats:${code}`,
  searchResults: (query: string) => `search:${hash(query)}`,
  userActivity: (ip: string) => `activity:${ip}`
}
```

## Data Migration Scripts

### Add Management Fields
```sql
-- Add new columns to existing table
ALTER TABLE short_urls 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS delete_scheduled_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS total_clicks INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_clicked_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS search_vector TSVECTOR;

-- Create search vector trigger
CREATE OR REPLACE FUNCTION update_search_vector()
RETURNS trigger AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('english', COALESCE(NEW.short_code, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.original_url, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger
CREATE TRIGGER update_short_urls_search_vector
  BEFORE INSERT OR UPDATE ON short_urls
  FOR EACH ROW EXECUTE FUNCTION update_search_vector();

-- Update existing records
UPDATE short_urls 
SET search_vector = 
  setweight(to_tsvector('english', short_code), 'A') ||
  setweight(to_tsvector('english', original_url), 'B') ||
  setweight(to_tsvector('english', COALESCE(title, '')), 'C')
WHERE search_vector IS NULL;

-- Create indexes
CREATE INDEX CONCURRENTLY idx_short_urls_deleted 
ON short_urls (deleted_at) WHERE deleted_at IS NOT NULL;

CREATE INDEX CONCURRENTLY idx_short_urls_search 
ON short_urls USING GIN(search_vector);
```

### Populate Click Counts
```sql
-- Backfill total clicks from analytics
UPDATE short_urls su
SET total_clicks = COALESCE(stats.total, 0),
    last_clicked_at = stats.last_click
FROM (
  SELECT 
    short_code,
    COUNT(*) as total,
    MAX(clicked_at) as last_click
  FROM click_log
  GROUP BY short_code
) stats
WHERE su.short_code = stats.short_code;
```

## Privacy & Security

### Data Access Patterns
```typescript
// Public access (no auth)
function canAccessLink(link: ShortUrl, action: string): boolean {
  // MVP: All links are publicly viewable
  if (action === 'view') return true
  
  // Management actions require future auth
  if (['edit', 'delete'].includes(action)) {
    // TODO: Add authentication check
    return false
  }
  
  return false
}

// Rate limiting
const rateLimits = {
  search: { requests: 30, window: 60000 }, // 30 per minute
  delete: { requests: 10, window: 60000 }, // 10 per minute
  list: { requests: 100, window: 60000 } // 100 per minute
}
```

### Audit Trail
```typescript
// Log all management actions
async function logLinkActivity(
  linkId: number,
  action: string,
  oldValues?: any,
  newValues?: any,
  request?: Request
) {
  return db.insert(linkActivity).values({
    linkId,
    action,
    oldValues,
    newValues,
    ipAddress: request ? getClientIP(request) : undefined,
    userAgent: request?.headers.get('user-agent'),
    createdAt: new Date()
  })
}
```

This data model supports all link management requirements while maintaining performance and scalability.
