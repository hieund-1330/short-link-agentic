# Quick Start Guide: URL Redirect Feature

**Feature**: 02-url-redirect  
**Version**: 1.0.0  
**Date**: 2026-01-03

## Overview

The URL Redirect feature enables fast redirection from shortened URLs to their original destinations while capturing analytics data. This guide helps you understand and work with the redirect functionality.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 15+ running
- Redis server running
- Feature 01 (URL Shortening) implemented

## How It Works

### Redirect Flow

1. User accesses short URL: `https://domain.com/abc123`
2. Next.js route handler receives request
3. System checks cache for the URL
4. If not cached, queries database
5. Logs analytics asynchronously
6. Redirects user to original URL within 200ms

### Performance Features

- **Multi-level caching**: Memory → Redis → Database
- **Async analytics**: Logging doesn't block redirect
- **Optimized queries**: Indexed database lookups
- **CDN ready**: Stateless design

## API Endpoints

### Primary Redirect Endpoint

```http
GET /{shortCode}
```

**Response Codes**:
- `301` - Successful redirect (Location header contains original URL)
- `404` - Short URL not found
- `410` - URL disabled or expired

**Example Request**:
```bash
curl -I https://your-domain.com/abc123
```

**Example Response**:
```http
HTTP/2 301
location: https://example.com/very/long/url
x-redirect-time: 45
```

### Statistics Endpoint (Internal)

```http
GET /api/redirect/stats/{shortCode}
Authorization: Bearer {token}
```

**Response**:
```json
{
  "shortCode": "abc123",
  "originalUrl": "https://example.com/long-url",
  "totalClicks": 1500,
  "uniqueClicks": 1200,
  "todayClicks": 25,
  "weekClicks": 180,
  "monthClicks": 750,
  "lastClickedAt": "2026-01-03T15:30:00Z",
  "createdAt": "2025-12-01T10:00:00Z"
}
```

## Implementation Guide

### 1. Set Up the Route

Create `src/app/[shortCode]/page.tsx`:

```typescript
import { redirect, notFound } from 'next/navigation'
import { getOriginalUrl } from '@/lib/utils/redirect'
import { logClick } from '@/lib/utils/analytics'

export default async function RedirectPage({ 
  params 
}: { 
  params: { shortCode: string } 
}) {
  const url = await getOriginalUrl(params.shortCode)
  
  if (!url) {
    notFound()
  }
  
  // Log analytics asynchronously
  logClick(params.shortCode).catch(console.error)
  
  redirect(url.originalUrl)
}
```

### 2. Configure Caching

Set up Redis in `src/lib/redis.ts`:

```typescript
import { Redis } from '@upstash/redis' // or ioredis

const redis = new Redis({
  url: process.env.REDIS_URL!,
  token: process.env.REDIS_TOKEN!,
})

export async function getCachedUrl(shortCode: string) {
  return await redis.get(`url:${shortCode}`)
}

export async function setCachedUrl(shortCode: string, url: string, ttl = 3600) {
  return await redis.setex(`url:${shortCode}`, ttl, url)
}
```

### 3. Analytics Logging

Create `src/lib/utils/analytics.ts`:

```typescript
import { db } from '@/lib/db'
import { clickLog } from '@/models/analytics'
import { extractMetadata } from '@/lib/utils/helpers'

export async function logClick(shortCode: string, request?: Request) {
  const metadata = request ? await extractMetadata(request) : {}
  
  // Non-blocking insert
  return db.insert(clickLog).values({
    shortCode,
    ...metadata,
    clickedAt: new Date(),
  }).catch(console.error)
}
```

### Performance Tests

Use artillery or k6 to test redirect performance:

```yaml
# artillery-config.yml
config:
  target: 'https://your-domain.com'
  phases:
    - duration: 60
      arrivalRate: 100
scenarios:
  - flow:
      - get:
          url: '/test123'
```

## Monitoring

### Key Metrics to Track

1. **Redirect Latency**
   - p50, p95, p99 response times
   - Target: <200ms p95

2. **Cache Hit Rate**
   - Percentage of requests served from cache
   - Target: >90%

3. **Error Rate**
   - 404s for invalid URLs
   - 500s for system errors

4. **Analytics Lag**
   - Delay between click and logging
   - Should be <1 second

### Sample Monitoring Code

```typescript
// Middleware for tracking
export function withMetrics(handler: Function) {
  return async (req: Request) => {
    const start = Date.now()
    const response = await handler(req)
    const duration = Date.now() - start
    
    // Track metrics
    metrics.histogram('redirect_duration', duration)
    metrics.counter('redirect_requests_total').inc()
    
    return response
  }
}
```

## Troubleshooting

### Common Issues

1. **Slow Redirects**
   - Check Redis connection
   - Verify database indexes
   - Monitor analytics queue

2. **Missing Analytics**
   - Check async error handling
   - Verify database connectivity
   - Review queue processing

3. **High Memory Usage**
   - Implement cache TTL
   - Monitor cache size
   - Consider cache eviction policies

### Debug Mode

Enable debug logging:

```bash
DEBUG=redirect:* npm run dev
```

## Deployment Notes

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://...
REDIS_URL=redis://...

# Performance
CACHE_TTL=3600
MAX_REDIRECT_TIME=200

# Analytics
ANALYTICS_ENABLED=true
BATCH_SIZE=100
```

### Docker Configuration

```dockerfile
# Multi-stage build for optimal image size
FROM node:18-alpine AS builder
# ... build steps ...

FROM node:18-alpine AS runner
# ... production configuration ...
```

## Security Considerations

1. **Validate URLs**
   - Whitelist allowed protocols
   - Block internal IP redirects
   - Limit URL length

2. **Rate Limiting**
   - Implement per-IP limits
   - Use Redis for rate counters
   - Consider CAPTCHA for abuse

3. **Privacy**
   - Hash IP addresses
   - Provide opt-out options
   - Follow GDPR guidelines

## Next Steps

1. Implement basic redirect functionality
2. Add caching layer
3. Integrate analytics logging
4. Set up monitoring
5. Performance testing
6. Deploy to production

## Related Documentation

- [Feature 01: URL Shortening](../01-url-shortening/)
- [Data Model](./data-model.md)
- [API Contracts](./contracts/redirect-api.yaml)
- [Research Findings](./research.md)
