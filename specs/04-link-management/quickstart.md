# Quick Start Guide: Link Management

**Feature**: 04-link-management  
**Version**: 1.0.0  
**Date**: 2026-01-03

## Overview

The Link Management feature provides a comprehensive dashboard for managing all your shortened URLs. View, search, sort, and organize your links with detailed analytics and bulk operations support.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 15+ with full-text search enabled
- Redis server for caching
- Features 01, 02, and 03 implemented

## How It Works

### Management Architecture

1. **Link Storage**: All links stored with metadata and analytics cache
2. **Search Engine**: PostgreSQL full-text search for fast lookups
3. **Pagination**: Cursor-based pagination for large datasets
4. **Real-time Updates**: Server-sent events for live statistics
5. **Soft Delete**: Grace period for accidental deletions

### Performance Features

- **<1s Load Times**: Optimized queries with proper indexing
- **Efficient Search**: Full-text search with relevance ranking
- **Smart Caching**: Redis cache for frequently accessed data
- **Mobile Optimized**: Responsive design for all devices

## Accessing Link Management

### Main Dashboard

```
https://your-domain.com/manage
```

### Link Details

```
https://your-domain.com/manage/{shortCode}
```

No authentication required - all management features are publicly accessible in MVP.

## API Endpoints

### List All Links

```http
GET /api/links
```

**Query Parameters**:
- `limit` (optional): Number of links (1-100, default: 20)
- `cursor` (optional): Pagination cursor
- `sort` (optional): createdAt|totalClicks|lastClickedAt|title
- `order` (optional): asc|desc
- `active` (optional): Filter by active status

**Example Request**:
```bash
curl "https://your-domain.com/api/links?limit=20&sort=totalClicks&order=desc"
```

**Response**:
```json
{
  "links": [
    {
      "id": 1,
      "shortCode": "abc123",
      "originalUrl": "https://example.com/long-url",
      "title": "My Link",
      "isActive": true,
      "createdAt": "2026-01-03T10:00:00Z",
      "totalClicks": 542,
      "uniqueClicks": 389,
      "lastClickedAt": "2026-01-03T15:30:00Z",
      "activityStatus": "active"
    }
  ],
  "nextCursor": "eyJpZCI6MjB9",
  "hasMore": true,
  "total": 150
}
```

### Search Links

```http
GET /api/links/search?q=example
```

**Response**: Same structure as list endpoint with filtered results.

### Get Link Details

```http
GET /api/links/{shortCode}
```

**Response**:
```json
{
  "id": 1,
  "shortCode": "abc123",
  "originalUrl": "https://example.com/long-url",
  "title": "My Link",
  "description": "A description",
  "tags": ["marketing", "campaign"],
  "isActive": true,
  "createdAt": "2026-01-03T10:00:00Z",
  "updatedAt": "2026-01-03T12:00:00Z",
  "totalClicks": 542,
  "uniqueClicks": 389,
  "lastClickedAt": "2026-01-03T15:30:00Z",
  "qrCode": "https://your-domain.com/qr/abc123.png",
  "analytics": {
    "summary": {
      "totalClicks": 542,
      "uniqueClicks": 389,
      "averageClicksPerDay": 27.1,
      "peakDay": "2026-01-01"
    },
    "timeSeries": [
      {
        "date": "2026-01-01",
        "clicks": 120
      }
    ],
    "deviceBreakdown": {
      "mobile": 325,
      "desktop": 189,
      "tablet": 28
    }
  }
}
```

### Update Link

```http
PUT /api/links/{shortCode}
```

**Request Body**:
```json
{
  "title": "Updated Title",
  "description": "New description",
  "tags": ["updated", "tag"],
  "expiresAt": "2026-12-31T23:59:59Z"
}
```

### Delete Link

```http
DELETE /api/links/{shortCode}
```

**Response**:
```json
{
  "message": "Link scheduled for deletion",
  "scheduledFor": "2026-01-04T15:30:00Z",
  "canRestore": true,
  "restoreUntil": "2026-01-04T15:30:00Z"
}
```

## Implementation Guide

### 1. Set Up Management Dashboard

Create `src/app/manage/page.tsx`:

```typescript
import { LinkManagementDashboard } from '@/components/manage/LinkManagementDashboard'
import { getLinks } from '@/lib/api/links'

interface PageProps {
  searchParams: {
    limit?: string
    cursor?: string
    sort?: string
    order?: string
  }
}

export default async function ManagePage({ searchParams }: PageProps) {
  const links = await getLinks(searchParams)
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Link Management</h1>
          <p className="mt-2 text-gray-600">Manage and track your shortened URLs</p>
        </div>
        
        <LinkManagementDashboard initialData={links} />
      </div>
    </div>
  )
}
```

### 2. Create Link List Component

```typescript
// src/components/manage/LinkList.tsx
'use client'

import { useState } from 'react'
import { LinkCard } from './LinkCard'
import { Pagination } from './Pagination'
import { SearchBar } from './SearchBar'
import { SortOptions } from './SortOptions'
import { useLinks } from '@/hooks/useLinks'

export function LinkList({ initialData }: { initialData: any }) {
  const [links, setLinks] = useState(initialData.links)
  const [searchQuery, setSearchQuery] = useState('')
  const { loadMore, isLoading, hasMore } = useLinks(initialData)
  
  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    const results = await searchLinks(query)
    setLinks(results.links)
  }
  
  return (
    <div className="space-y-6">
      {/* Search and Sort */}
      <div className="flex flex-col sm:flex-row gap-4">
        <SearchBar onSearch={handleSearch} />
        <SortOptions onSort={handleSort} />
      </div>
      
      {/* Links Grid */}
      <div className="grid gap-4">
        {links.map(link => (
          <LinkCard 
            key={link.id} 
            link={link}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        ))}
      </div>
      
      {/* Empty State */}
      {links.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No links found</p>
        </div>
      )}
      
      {/* Load More */}
      {hasMore && (
        <button
          onClick={loadMore}
          disabled={isLoading}
          className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isLoading ? 'Loading...' : 'Load More'}
        </button>
      )}
    </div>
  )
}
```

### 3. Create Link Card Component

```typescript
// src/components/manage/LinkCard.tsx
import { useState } from 'react'
import { 
  Eye, 
  Edit, 
  Trash2, 
  ExternalLink, 
  Copy,
  MoreVertical 
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface LinkCardProps {
  link: LinkSummary
  onUpdate: (link: LinkSummary) => void
  onDelete: (shortCode: string) => void
}

export function LinkCard({ link, onUpdate, onDelete }: LinkCardProps) {
  const [showActions, setShowActions] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const handleCopy = async () => {
    const fullUrl = `${window.location.origin}/${link.shortCode}`
    await navigator.clipboard.writeText(fullUrl)
    // Show toast notification
  }
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-medium text-gray-900 truncate">
            {link.title || link.shortCode}
          </h3>
          <p className="mt-1 text-sm text-gray-500 truncate">
            {link.originalUrl}
          </p>
        </div>
        
        {/* Actions Menu */}
        <div className="relative ml-4">
          <button
            onClick={() => setShowActions(!showActions)}
            className="p-2 text-gray-400 hover:text-gray-600"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
          
          {showActions && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
              <button
                onClick={() => window.open(`/manage/${link.shortCode}`)}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </button>
              <button
                onClick={() => window.open(`/${link.shortCode}`, '_blank')}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Visit Link
              </button>
              <button
                onClick={handleCopy}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Link
              </button>
              <hr className="my-1" />
              <button
                onClick={() => onDelete(link.shortCode)}
                className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Stats */}
      <div className="mt-4 flex items-center space-x-6 text-sm text-gray-500">
        <div className="flex items-center">
          <span className="font-medium">{link.totalClicks}</span>
          <span className="ml-1">clicks</span>
        </div>
        <div className="flex items-center">
          <span className="font-medium">{link.uniqueClicks}</span>
          <span className="ml-1">unique</span>
        </div>
        <div>
          Created {formatDistanceToNow(new Date(link.createdAt), { addSuffix: true })}
        </div>
      </div>
      
      {/* Status Badge */}
      <div className="mt-4">
        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
          link.isActive 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {link.isActive ? 'Active' : 'Inactive'}
        </span>
      </div>
    </div>
  )
}
```

### 4. Set Up Search with Full-text Search

```typescript
// src/lib/utils/search.ts
import { db } from '@/lib/db'
import { shortUrls } from '@/models/links'
import { sql, like, or, ilike } from 'drizzle-orm'

export async function searchLinks(query: string, options: SearchOptions = {}) {
  const { limit = 20, cursor } = options
  
  // Use full-text search for better results
  let searchQuery = db
    .select({
      id: shortUrls.id,
      shortCode: shortUrls.shortCode,
      originalUrl: shortUrls.originalUrl,
      title: shortUrls.title,
      createdAt: shortUrls.createdAt,
      totalClicks: shortUrls.totalClicks,
      relevance: sql<number>`ts_rank(search_vector, plainto_tsquery('english', ${query}))`
    })
    .from(shortUrls)
    .where(
      sql`search_vector @@ plainto_tsquery('english', ${query})`
    )
    .orderBy(
      sql`ts_rank(search_vector, plainto_tsquery('english', ${query})) DESC`,
      desc(shortUrls.createdAt)
    )
    .limit(limit + 1)
  
  if (cursor) {
    searchQuery = searchQuery.where(
      lt(shortUrls.id, parseInt(cursor))
    )
  }
  
  const results = await searchQuery
  const hasMore = results.length > limit
  const links = hasMore ? results.slice(0, -1) : results
  
  return {
    links,
    nextCursor: hasMore ? links[links.length - 1].id.toString() : undefined,
    hasMore
  }
}
```

### 5. Implement Soft Delete

```typescript
// src/lib/api/links.ts
export async function deleteLink(shortCode: string) {
  // Soft delete with 24-hour grace period
  const result = await db
    .update(shortUrls)
    .set({
      deletedAt: new Date(),
      deleteScheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      isActive: false
    })
    .where(eq(shortUrls.shortCode, shortCode))
    .returning()
  
  if (result.length === 0) {
    throw new Error('Link not found')
  }
  
  // Log activity
  await logLinkActivity(result[0].id, 'deleted')
  
  // Clear cache
  await redis.del(`links:stats:${shortCode}`)
  
  return {
    message: 'Link scheduled for deletion',
    scheduledFor: result[0].deleteScheduledAt,
    canRestore: true,
    restoreUntil: result[0].deleteScheduledAt
  }
}

export async function restoreLink(shortCode: string) {
  const link = await db
    .select()
    .from(shortUrls)
    .where(eq(shortUrls.shortCode, shortCode))
    .limit(1)
  
  if (!link[0] || !link[0].deletedAt) {
    throw new Error('Link not found or not deleted')
  }
  
  if (link[0].deleteScheduledAt && link[0].deleteScheduledAt < new Date()) {
    throw new Error('Grace period expired')
  }
  
  const result = await db
    .update(shortUrls)
    .set({
      deletedAt: null,
      deleteScheduledAt: null,
      isActive: true
    })
    .where(eq(shortUrls.shortCode, shortCode))
    .returning()
  
  await logLinkActivity(result[0].id, 'restored')
  
  return result[0]
}
```

### 6. Add Database Indexes

```sql
-- Enable full-text search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Add search vector column
ALTER TABLE short_urls ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create update trigger
CREATE OR REPLACE FUNCTION update_search_vector()
RETURNS trigger AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('english', COALESCE(NEW.short_code, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.original_url, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger
CREATE TRIGGER update_short_urls_search_vector
  BEFORE INSERT OR UPDATE ON short_urls
  FOR EACH ROW EXECUTE FUNCTION update_search_vector();

-- Create indexes
CREATE INDEX CONCURRENTLY idx_short_urls_search 
ON short_urls USING GIN(search_vector);

CREATE INDEX CONCURRENTLY idx_short_urls_deleted 
ON short_urls (deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX CONCURRENTLY idx_short_urls_clicks 
ON short_urls (total_clicks DESC);

-- Update existing records
UPDATE short_urls 
SET search_vector = 
  setweight(to_tsvector('english', short_code), 'A') ||
  setweight(to_tsvector('english', original_url), 'B') ||
  setweight(to_tsvector('english', COALESCE(title, '')), 'C')
WHERE search_vector IS NULL;
```

## Testing

### Unit Tests

```bash
npm test -- link-management.test.ts
```

### E2E Tests

```bash
npm run test:e2e -- link-management.spec.ts
```

### Search Testing

```javascript
// test-search-performance.js
import { performance } from 'perf_hooks'

async function testSearchPerformance() {
  const queries = ['example', 'test', 'marketing', 'campaign']
  
  for (const query of queries) {
    const start = performance.now()
    const results = await searchLinks(query)
    const duration = performance.now() - start
    
    console.log(`Query "${query}": ${results.links.length} results in ${duration.toFixed(2)}ms`)
    
    if (duration > 100) {
      console.warn(`⚠️ Slow query detected: ${query}`)
    }
  }
}
```

## Monitoring

### Key Metrics

1. **List Load Time**
   - Target: <1 second for 10k links
   - Monitor: API response times

2. **Search Performance**
   - Target: <100ms for search queries
   - Monitor: Query execution time

3. **Delete Operations**
   - Track soft deletes and restorations
   - Monitor cleanup job performance

4. **User Engagement**
   - Track dashboard usage patterns
   - Monitor feature adoption

### Performance Monitoring

```typescript
// Track link management metrics
import { collectMetrics } from '@/lib/monitoring'

export async function getLinksWithMetrics(options: ListOptions) {
  const start = Date.now()
  const result = await getLinks(options)
  const duration = Date.now() - start
  
  collectMetrics('link_management', {
    action: 'list',
    duration,
    resultCount: result.links.length,
    hasSearch: !!options.search
  })
  
  return result
}
```

## Troubleshooting

### Common Issues

1. **Slow Search Results**
   - Check search vector is populated
   - Verify GIN index exists
   - Monitor query execution plan

2. **Pagination Issues**
   - Ensure cursor is properly encoded
   - Check sort order consistency
   - Verify limit parameters

3. **Delete Not Working**
   - Check soft delete triggers
   - Verify cleanup job is running
   - Review activity logs

### Debug Mode

```bash
DEBUG=link-management:* npm run dev
```

## Security Considerations

1. **Input Validation**
   ```typescript
   const searchSchema = z.object({
     q: z.string().min(1).max(100).transform(sanitize),
     limit: z.coerce.number().min(1).max(100)
   })
   ```

2. **Rate Limiting**
   ```typescript
   const rateLimits = {
     search: { requests: 30, window: 60000 },
     delete: { requests: 10, window: 60000 },
     update: { requests: 50, window: 60000 }
   }
   ```

3. **Access Control**
   - MVP: All operations public
   - Future: Add authentication checks
   - Audit all management actions

## Deployment Notes

### Environment Variables

```bash
# Link management settings
LINKS_PER_PAGE=20
MAX_SEARCH_RESULTS=50
DELETE_GRACE_PERIOD=86400

# Search settings
SEARCH_MIN_LENGTH=1
SEARCH_MAX_LENGTH=100

# Performance
ENABLE_LINK_CACHE=true
CACHE_TTL=300
```

### Database Optimization

```sql
-- Vacuum and analyze for performance
VACUUM ANALYZE short_urls;

-- Monitor index usage
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes
WHERE tablename = 'short_urls';
```

## Performance Tips

1. **Use Cursor Pagination**
   - Consistent performance at any scale
   - No duplicate or missing records

2. **Optimize Search**
   - Pre-compute search vectors
   - Use appropriate ranking
   - Cache common searches

3. **Efficient Updates**
   - Batch operations where possible
   - Use transactions for consistency
   - Invalidate cache strategically

## Next Steps

1. Implement basic list view with pagination
2. Add search functionality
3. Create detail view with analytics
4. Implement soft delete with restore
5. Add bulk operations (import/export)
6. Set up monitoring and alerts
7. Add advanced filtering

## Related Documentation

- [Feature 01: URL Shortening](../01-url-shortening/)
- [Feature 02: URL Redirect](../02-url-redirect/)
- [Feature 03: Analytics Dashboard](../03-analytics-dashboard/)
- [Data Model](./data-model.md)
- [API Contracts](./contracts/link-management-api.yaml)
- [Research Findings](./research.md)
