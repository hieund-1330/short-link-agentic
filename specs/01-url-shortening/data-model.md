# Data Model - Tạo Link Rút Gọn

**Date**: 2025-12-31  
**Feature**: 01-url-shortening

## Entity Overview

### ShortURL
Primary entity representing a shortened URL with all metadata.

**Fields**:
- `id`: UUID (Primary Key)
- `shortCode`: String (6 characters, unique)
- `originalUrl`: String (max 2048 characters)
- `customAlias`: String (optional, 3-20 characters, unique)
- `createdAt`: DateTime (ISO 8601)
- `updatedAt`: DateTime (ISO 8601)
- `clickCount`: Int (default: 0)
- `isActive`: Boolean (default: true)

**Indexes**:
- Unique index on `shortCode`
- Unique index on `customAlias` (where not null)
- Index on `createdAt`
- Index on `clickCount` (descending)

**Validation Rules**:
- `shortCode`: Base62 characters only, length = 6
- `originalUrl`: Valid URL format, max 2048 chars
- `customAlias`: Alphanumeric + hyphen/underscore, length 3-20

## Relationships

```
ShortURL (1) ──── (N) ClickEvent [in future feature]
```

For this feature, ShortURL is standalone. ClickEvent will be added in analytics feature.

## State Transitions

```
[Created] → [Active] → [Inactive/Deleted]
    ↓
   [Counted] (on each click)
```

## Database Schema (Drizzle)

```typescript
import { pgTable, text, integer, boolean, timestamp, index } from 'drizzle-orm/pg-core'

export const shortUrls = pgTable(
  'short_urls',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    shortCode: text('short_code').length(6).notNull().unique(),
    originalUrl: text('original_url').length(2048).notNull(),
    customAlias: text('custom_alias').length(20).unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    clickCount: integer('click_count').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
  },
  (table) => ({
    createdAtIndex: index('idx_created_at').on(table.createdAt),
    clickCountIndex: index('idx_click_count').on(table.clickCount),
    activeIndex: index('idx_is_active').on(table.isActive),
  })
)

// TypeScript types inferred from schema
export type ShortURL = typeof shortUrls.$inferSelect
export type NewShortURL = typeof shortUrls.$inferInsert
```

## Caching Strategy

### Redis Keys

```
url:{shortCode} -> originalUrl
alias:{customAlias} -> shortCode
stats:{shortCode} -> {clickCount, lastAccessed}
```

### TTL Policies

- URL mapping: 1 hour
- Stats: 5 minutes
- Alias lookup: 1 hour

## Data Access Patterns

### Create URL
```typescript
1. Validate input URL
2. Generate/check shortCode (6 chars, base62)
3. If customAlias provided, check availability
4. Save to database
5. Cache in Redis
6. Return full short URL
```

### Retrieve URL
```typescript
1. Check Redis cache first
2. If miss, query database by shortCode
3. If found, cache result
4. Return originalUrl
5. Increment clickCount (async)
```

## Performance Considerations

### Write Optimization
- Batch inserts for bulk operations
- Connection pooling (max 20)
- Write-through cache strategy

### Read Optimization
- Read-through cache with 95% hit rate target
- Prepared statements for queries
- Index-only scans for common lookups

### Scaling Strategy
- Database partitioning by created_at (monthly)
- Redis clustering for cache distribution
- Read replicas for analytics queries

## Security Considerations

### Input Validation
```typescript
const urlSchema = z.object({
  originalUrl: z.string().url().max(2048),
  customAlias: z.string()
    .regex(/^[a-zA-Z0-9_-]{3,20}$/)
    .optional(),
})
```

### Rate Limiting
- 10 URLs per minute per IP
- 100 requests per minute per shortCode
- Redis-based rate limiting

## Migration Strategy

### Initial Schema
```typescript
// drizzle/0001_initial.sql
CREATE TABLE IF NOT EXISTS short_urls (
  id TEXT PRIMARY KEY,
  short_code VARCHAR(6) UNIQUE NOT NULL,
  original_url VARCHAR(2048) NOT NULL,
  custom_alias VARCHAR(20) UNIQUE,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
  click_count INTEGER DEFAULT 0 NOT NULL,
  is_active BOOLEAN DEFAULT TRUE NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_short_urls_created_at ON short_urls(created_at);
CREATE INDEX IF NOT EXISTS idx_short_urls_click_count ON short_urls(click_count DESC);
CREATE INDEX IF NOT EXISTS idx_short_urls_is_active ON short_urls(is_active);
```

### Running Migrations
```bash
# Generate migration
pnpm drizzle-kit generate

# Run migration
pnpm drizzle-kit migrate

# View migrations
pnpm drizzle-kit studio
```

### Future Migrations
- Add `userId` field for authentication (future)
- Add `expiresAt` for temporary URLs (future)
- Add `domainId` for custom domains (future)

## Testing Strategy

### Unit Tests
- URL validation logic
- Short code generation
- Cache operations
- Database queries

### Integration Tests
- End-to-end URL creation
- Cache miss scenarios
- Concurrent request handling
- Error boundary conditions

### Performance Tests
- 1000 concurrent URL creations
- 10,000 concurrent lookups
- Cache performance under load
- Database query optimization
