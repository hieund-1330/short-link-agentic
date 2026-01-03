# Research Findings: Link Management

**Date**: 2026-01-03  
**Feature**: 04-link-management  
**Purpose**: Research decisions for link management implementation

## Data Management Strategy

### Decision: Server-side Pagination with Cursor-based Navigation
**Rationale**: To achieve <1 second load times with 10,000+ links, traditional offset pagination becomes slow at high page numbers. Cursor-based pagination maintains consistent performance regardless of dataset size.

**Implementation**:
```typescript
// Cursor-based pagination using ID or timestamp
interface PaginatedLinks {
  links: Link[]
  nextCursor?: string
  prevCursor?: string
  hasMore: boolean
  hasLess: boolean
}

// API endpoint
export async function GET(req: Request) {
  const { cursor, limit = 20 } = parseQuery(req.url)
  
  const query = db
    .select()
    .from(shortUrls)
    .where(cursor ? gt(shortUrls.id, cursor) : undefined)
    .orderBy(desc(shortUrls.id))
    .limit(limit + 1) // +1 to check if there's more
  
  const results = await query
  const hasMore = results.length > limit
  const links = hasMore ? results.slice(0, -1) : results
  
  return {
    links,
    nextCursor: hasMore ? links[links.length - 1].id : undefined,
    hasMore
  }
}
```

**Alternatives considered**:
- Offset pagination: Performance degrades at high offsets
- Infinite scroll: Poor SEO, difficult to share specific pages
- Virtual scrolling: Complex implementation, not necessary for 20 items per page

## Search Implementation

### Decision: Full-text Search with PostgreSQL Built-in Features
**Rationale**: PostgreSQL's built-in full-text search is sufficient for our needs without adding external dependencies like Elasticsearch. It provides good performance for searching URLs and short codes.

**Implementation**:
```sql
-- Add full-text search column
ALTER TABLE short_urls ADD COLUMN search_vector tsvector;

-- Create trigger to update search vector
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

CREATE TRIGGER update_short_urls_search_vector
  BEFORE INSERT OR UPDATE ON short_urls
  FOR EACH ROW EXECUTE FUNCTION update_search_vector();

-- Create GIN index for fast search
CREATE INDEX idx_short_urls_search ON short_urls USING GIN(search_vector);
```

**Search Query**:
```typescript
async function searchLinks(query: string, limit = 20) {
  const searchQuery = db
    .select()
    .from(shortUrls)
    .where(
      sql`search_vector @@ plainto_tsquery('english', ${query})`
    )
    .orderBy(desc(ts_rank(search_vector, plainto_tsquery('english', query))))
    .limit(limit)
  
  return await searchQuery
}
```

**Alternatives considered**:
- Elasticsearch: Overkill for MVP, adds infrastructure complexity
- Client-side filtering: Not feasible with large datasets
- Simple LIKE queries: Poor performance, no relevance ranking

## Sorting Strategy

### Decision: Database-level Sorting with Indexed Columns
**Rationale**: Sorting at the database level with proper indexes ensures consistent performance. We'll support sorting by creation date, click count, and last activity.

**Implementation**:
```typescript
type SortField = 'createdAt' | 'clicks' | 'lastClickedAt'
type SortOrder = 'asc' | 'desc'

async function getSortedLinks(
  sortBy: SortField = 'createdAt',
  order: SortOrder = 'desc'
) {
  const orderByColumn = {
    createdAt: shortUrls.createdAt,
    clicks: redirectStats.totalClicks,
    lastClickedAt: redirectStats.lastClickedAt
  }[sortBy]
  
  return db
    .select({
      ...getTableColumns(shortUrls),
      totalClicks: redirectStats.totalClicks
    })
    .from(shortUrls)
    .leftJoin(redirectStats, eq(shortUrls.shortCode, redirectStats.shortCode))
    .orderBy(order === 'desc' ? desc(orderByColumn) : asc(orderByColumn))
}
```

**Indexes for Sorting**:
```sql
-- Composite indexes for common sort operations
CREATE INDEX idx_short_urls_created_desc ON short_urls (created_at DESC);
CREATE INDEX idx_redirect_stats_clicks_desc ON redirect_stats (total_clicks DESC);
CREATE INDEX idx_short_urls_code_stats ON short_urls (short_code) INCLUDE (created_at);
```

## State Management

### Decision: Server Components with Minimal Client State
**Rationale**: Next.js 14 Server Components provide optimal performance for the initial page load. We'll use client components only for interactive elements like search, sorting, and pagination.

**Implementation Pattern**:
```typescript
// Server Component for initial load
async function LinkManagementPage({ searchParams }: Props) {
  const links = await getLinks(searchParams)
  
  return (
    <div>
      <LinkListProvider initialData={links}>
        <SearchBar />
        <SortOptions />
        <LinkList />
        <Pagination />
      </LinkListProvider>
    </div>
  )
}

// Client Component for interactivity
'use client'
function LinkList() {
  const { links, updateLinks } = useLinkList()
  
  return (
    <div>
      {links.map(link => <LinkCard key={link.id} link={link} />)}
    </div>
  )
}
```

**Alternatives considered**:
- Full client-side state: Slower initial load, unnecessary complexity
- Redux/Zustand: Overkill for simple state management needs
- URL-based state: Good for shareability but complex implementation

## Delete Strategy

### Decision: Soft Delete with Grace Period
**Rationale**: To prevent accidental data loss and allow recovery, we'll implement soft delete with a 24-hour grace period for permanent deletion.

**Implementation**:
```typescript
// Add deletedAt column to track soft deletes
export const shortUrls = pgTable('short_urls', {
  // ... existing columns
  deletedAt: timestamp('deleted_at'),
  deleteScheduledAt: timestamp('delete_scheduled_at')
})

// Soft delete function
async function softDeleteLink(shortCode: string) {
  return db
    .update(shortUrls)
    .set({ 
      deletedAt: new Date(),
      deleteScheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    })
    .where(eq(shortUrls.shortCode, shortCode))
}

// Permanent delete (cleanup job)
async function permanentDeleteOldLinks() {
  return db
    .delete(shortUrls)
    .where(
      and(
        isNotNull(shortUrls.deleteScheduledAt),
        lt(shortUrls.deleteScheduledAt, new Date())
      )
    )
}
```

**Analytics Preservation**:
- Analytics data remains even after link deletion
- Foreign key constraints with ON DELETE SET NULL
- Option to export analytics before permanent deletion

## Mobile Responsiveness

### Decision: Adaptive Layout with Progressive Enhancement
**Rationale**: The management dashboard must work seamlessly on mobile devices. We'll use a responsive design that adapts the layout based on screen size.

**Mobile Strategy**:
```typescript
// Responsive components
function LinkCard({ link }: { link: Link }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      {/* Mobile: Stack layout */}
      <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-gray-900 truncate">
            {link.shortCode}
          </h3>
          <p className="text-sm text-gray-500 truncate">
            {link.originalUrl}
          </p>
        </div>
        
        {/* Actions */}
        <div className="flex space-x-2">
          <button className="p-2 text-gray-400 hover:text-gray-600">
            <Eye className="h-4 w-4" />
          </button>
          <button className="p-2 text-gray-400 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      
      {/* Stats */}
      <div className="mt-3 flex space-x-4 text-xs text-gray-500">
        <span>{link.totalClicks} clicks</span>
        <span>Created {formatDate(link.createdAt)}</span>
      </div>
    </div>
  )
}
```

**Mobile Optimizations**:
- Touch-friendly buttons (minimum 44px)
- Swipe actions for delete (future enhancement)
- Collapsible details on mobile
- Bottom sheet for actions on iOS

## Performance Optimizations

### Query Optimization
```typescript
// Efficient list query with joins
async function getLinksWithStats(options: ListOptions) {
  return db
    .select({
      id: shortUrls.id,
      shortCode: shortUrls.shortCode,
      originalUrl: shortUrls.originalUrl,
      title: shortUrls.title,
      createdAt: shortUrls.createdAt,
      isActive: shortUrls.isActive,
      totalClicks: sql<number>`COALESCE(${redirectStats.totalClicks}, 0)`,
      uniqueClicks: sql<number>`COALESCE(${redirectStats.uniqueClicks}, 0)`,
      lastClickedAt: redirectStats.lastClickedAt
    })
    .from(shortUrls)
    .leftJoin(redirectStats, eq(shortUrls.shortCode, redirectStats.shortCode))
    .where(isNull(shortUrls.deletedAt))
    .orderBy(desc(shortUrls.createdAt))
    .limit(options.limit)
}

// Cached analytics summary
async function getLinkAnalyticsSummary(shortCode: string) {
  const cacheKey = `analytics:summary:${shortCode}`
  const cached = await redis.get(cacheKey)
  
  if (cached) return JSON.parse(cached)
  
  const summary = await computeAnalyticsSummary(shortCode)
  await redis.setex(cacheKey, 300, JSON.stringify(summary)) // 5 minutes
  
  return summary
}
```

### Caching Strategy
- Redis cache for link lists (5-minute TTL)
- Edge caching for static assets
- Browser caching for unchanged data
- Optimistic updates for better UX

## Real-time Updates

### Decision: Server-Sent Events for Live Updates
**Rationale**: For real-time click count updates without the complexity of WebSockets, Server-Sent Events provide a simpler solution that works well for one-way data flow.

```typescript
// SSE endpoint
export async function GET(req: Request) {
  const shortCode = req.url.split('/').pop()
  
  const stream = new ReadableStream({
    start(controller) {
      const interval = setInterval(async () => {
        const stats = await getLinkStats(shortCode)
        controller.enqueue(`data: ${JSON.stringify(stats)}\n\n`)
      }, 5000) // Update every 5 seconds
      
      req.signal.onabort = () => clearInterval(interval)
    }
  })
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache'
    }
  })
}
```

## Accessibility Considerations

### Keyboard Navigation
- All interactive elements keyboard accessible
- Skip links for main content
- Focus management in modals
- ARIA labels and descriptions

### Screen Reader Support
- Semantic HTML structure
- Proper heading hierarchy
- Announcements for dynamic content
- Alt text for icons

## Security Considerations

### Input Validation
```typescript
// Validate search queries
const searchSchema = z.object({
  q: z.string().min(1).max(100).transform(sanitize),
  limit: z.coerce.number().min(1).max(100),
  cursor: z.string().optional()
})

// XSS prevention
function sanitize(input: string): string {
  return input.replace(/[<>]/g, '')
}
```

### Rate Limiting
- Search API: 30 requests per minute per IP
- Delete operations: 10 per minute per IP
- General API: 100 requests per minute per IP

## Technology Stack Summary

### Core Technologies
- **Next.js 14**: Server Components and API routes
- **PostgreSQL**: Full-text search and indexing
- **Tailwind CSS**: Responsive design system
- **Lucide React**: Icon components
- **React Hook Form**: Form management

### Performance Technologies
- **Redis**: Caching and session storage
- **PostgreSQL GIN**: Full-text search indexes
- **Server Components**: Optimized rendering
- **Edge Runtime**: For static endpoints

## Conclusion

All technical decisions align with the constitution:
- Performance: <1s list load achievable with cursor pagination
- Simplicity: No auth, clean server/client component split
- Modern UX: Responsive design with #0F4C81 theme
- Analytics: Integrated basic stats with detailed views
- Cloud-ready: Stateless design with external cache

The proposed architecture provides an efficient, scalable link management system that can handle thousands of links while maintaining excellent performance.
