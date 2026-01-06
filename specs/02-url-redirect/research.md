# Research Findings: URL Redirect Feature

**Date**: 2026-01-03  
**Feature**: 02-url-redirect  
**Purpose**: Research decisions for implementation plan

## Redirect Implementation Strategy

### Decision: Next.js Dynamic Routes with Server-Side Redirect
**Rationale**: Next.js 14 App Router provides optimal performance for redirects through dynamic routes `[shortCode]`. Server-side redirects (using `redirect()` from `next/navigation`) are faster than client-side as they happen before any JavaScript is sent to the browser.

**Implementation**:
```typescript
// src/app/[shortCode]/page.tsx
import { redirect } from 'next/navigation'
import { getOriginalUrl } from '@/lib/utils/redirect'
import { logClick } from '@/lib/utils/analytics'

export default async function RedirectPage({ params }: { params: { shortCode: string } }) {
  const url = await getOriginalUrl(params.shortCode)
  
  if (!url) {
    notFound()
  }
  
  // Log analytics asynchronously
  logClick(params.shortCode).catch(console.error)
  
  redirect(url.originalUrl)
}
```

**Alternatives considered**:
- Middleware redirect: Would add overhead to all routes
- API endpoint route: Additional network request vs direct redirect
- Edge functions: Overkill for MVP, adds complexity

## Caching Strategy

### Decision: Redis with Multi-Level Caching
**Rationale**: To meet <200ms redirect requirement, we need aggressive caching. Redis provides sub-millisecond lookups for frequently accessed URLs.

**Cache Hierarchy**:
1. **L1 - Memory (Node.js)**: Hot URLs within same process
2. **L2 - Redis**: Distributed cache across instances
3. **L3 - Database**: Source of truth

**Implementation**:
```typescript
// Cache TTL strategy
const CACHE_TTL = {
  HOT_URLS: 60 * 5,      // 5 minutes for high-traffic URLs
  NORMAL_URLS: 60 * 60,  // 1 hour for regular URLs
  INACTIVE_URLS: 60 * 10 // 10 minutes for low-traffic URLs
}
```

**Alternatives considered**:
- Database only: Too slow for high traffic
- CDN cache: Not suitable for dynamic redirects
- In-memory only: Doesn't work with multiple instances

## Analytics Logging

### Decision: Async Queue with Batch Processing
**Rationale**: To ensure analytics logging doesn't impact redirect performance, we'll use asynchronous logging with a queue system.

**Implementation Strategy**:
- Immediate: Simple async database insert
- Scale-up: Redis queue + background worker
- Production: Consider message queue (RabbitMQ/Redis Streams)

**Data Points Collected**:
- Short code (foreign key)
- Timestamp (UTC)
- IP address (hashed for privacy)
- User agent string
- Referer (if available)
- Country/Region (from IP)

**Performance Consideration**:
```typescript
// Non-blocking analytics logging
async function logClick(shortCode: string, request: Request) {
  // Use Promise without await to not block redirect
  Promise.all([
    insertClickLog(shortCode, extractMetadata(request)),
    updateRedirectStats(shortCode)
  ]).catch(console.error)
}
```

## Error Handling & Edge Cases

### Decision: Custom 404 Page with Helpful Information
**Rationale**: Provide better UX than default 404 while maintaining performance.

**Implementation**:
- Custom `not-found.tsx` for missing URLs
- Separate page for disabled/expired URLs
- Fast 404 response without database lookup when possible

### Edge Case Solutions:
1. **Original URL returns 404**: Still redirect, let destination handle
2. **HTTP vs HTTPS**: Preserve original scheme, default to HTTPS
3. **Concurrent requests**: Use atomic operations for analytics counting
4. **Rate limiting**: Implement per-IP limits to prevent abuse

## Performance Optimization

### Decision: Database Optimization for Analytics
**Rationale**: High-volume analytics writes can become bottleneck.

**Strategy**:
- Use TimescaleDB for time-series data (future enhancement)
- Partition ClickLog table by date
- Batch inserts for analytics
- Materialized views for quick stats

### Monitoring & Observability:
- Track redirect latency p95/p99
- Monitor cache hit rates
- Alert on failed redirects
- Track analytics queue depth

## Security Considerations

### Decision: Validate and Sanitize All Redirects
**Rationale**: Prevent redirect attacks and ensure security.

**Implementations**:
- Whitelist allowed protocols (http, https)
- Block redirects to internal IPs
- Validate URL format before storing
- Rate limit per IP/user agent

## Technology Stack Justification

### Next.js 14+ Server Components
- Automatic SSR for SEO
- Built-in optimization
- Easy deployment options
- TypeScript support

### Drizzle ORM
- Type-safe queries
- Better performance than Prisma
- SQL-like syntax
- Migration support

### Redis
- Sub-millisecond operations
- Built-in TTL support
- Cluster support for scaling
- Rich data structures

## Conclusion

All technical decisions align with the constitution requirements:
- Performance-first: <200ms redirects achievable with caching strategy
- Simplicity: MVP implementation without over-engineering
- Modern UX: Clean 404 pages and smooth redirects
- Analytics: Non-intrusive tracking with privacy focus
- Cloud-ready: Stateless design with external configuration

The proposed architecture can handle the required 10k concurrent users while maintaining sub-200ms redirect times.
