# Research Findings - Tạo Link Rút Gọn

**Date**: 2025-12-31  
**Feature**: 01-url-shortening  
*Note: Architecture decisions apply to entire system*

## Technology Stack Decisions

### Next.js 14+ with App Router
**Decision**: Sử dụng Next.js 14+ với App Router cho full-stack development

**Rationale**:
- App Router provides better performance and caching
- Server Actions simplify API development
- Built-in optimizations for production
- TypeScript support out of the box
- Good SEO capabilities for future needs

**Alternatives considered**:
- Express.js + React: More complex setup, separate FE/BE
- FastAPI + React: Python ecosystem, slower for FE
- Go + React: Maximum performance but slower development

### Server Actions vs API Routes
**Decision**: Sử dụng Server Actions cho URL creation, API Routes cho external integrations

**Rationale**:
- Server Actions reduce client-server round trips
- Progressive enhancement friendly
- Better type safety with TypeScript
- Can be called from both client and server components

### PostgreSQL + Redis
**Decision**: PostgreSQL cho primary storage, Redis cho caching layer

**Rationale**:
- PostgreSQL provides ACID compliance for URL mapping
- Redis sub-millisecond response for hot URLs
- Both have excellent TypeScript support
- Proven scalability patterns

### Drizzle ORM
**Decision**: Sử dụng Drizzle ORM cho database operations

**Rationale**:
- SQL-like syntax with TypeScript
- Zero dependencies, lightweight
- Excellent performance with prepared statements
- Flexible schema migrations
- Better control over SQL queries

**Alternatives considered**:
- Prisma: More features but heavier
- TypeORM: Complex configuration
- Sequelize: JavaScript-based, less type-safe

### Tailwind CSS 3.4.4
**Decision**: Sử dụng Tailwind CSS 3.4.4 cho styling toàn hệ thống

**Rationale**:
- Latest stable version (Dec 2023)
- Native CSS cascade support
- Custom design system with #0F4C81
- Excellent responsive utilities
- Small bundle size with JIT compiler

## Architecture Patterns

### URL Generation Strategy
**Decision**: Base62 encoding với nanoid for collision avoidance

**Rationale**:
- Base62 provides URL-safe characters (a-z, A-Z, 0-9)
- 6 characters = 56.8 billion combinations
- nanoid provides cryptographically secure generation
- Minimal collision probability

### Caching Strategy
**Decision**: Multi-layer caching (L1: application memory, L2: Redis)

**Rationale**:
- L1 cache for frequently accessed URLs (< 1ms)
- L2 Redis for distributed caching (< 5ms)
- Database fallback for cold starts
- Cache invalidation on URL updates

### Database Schema Design
**Decision**: Single table with optimized indexes

**Rationale**:
- Simplicity for MVP
- Index on short_code for O(1) lookups
- Index on created_at for analytics queries
- Partitioning strategy for scale

## Performance Optimizations

### Database Indexing
- Primary key on short_code (unique)
- B-tree index on original_url hash
- Composite index on (created_at, click_count)
- Partial index for active URLs only

### Redis Caching
- TTL: 1 hour for hot URLs
- LRU eviction policy
- Pipeline批量操作
- Read-through/write-through pattern

### Next.js Optimizations
- ISR for static pages
- Edge runtime for API routes
- Image optimization for QR codes
- Bundle splitting for dashboard

## UI/UX Decisions

### Component Library
**Decision**: Tailwind CSS + Headless UI

**Rationale**:
- Customizable with #0F4C81 primary color
- Excellent responsive design utilities
- Accessibility-first components
- Small bundle size

### Design System
- Primary: #0F4C81 (constitution requirement)
- Secondary: #F0F4F8 (light gray)
- Accent: #10B981 (green for success)
- Error: #EF4444 (red)

### Responsive Breakpoints
- Mobile: 320px - 768px
- Tablet: 768px - 1024px
- Desktop: 1024px+

## Security Considerations

### URL Validation
- Zod schema validation
- XSS protection for custom aliases
- Rate limiting: 10 requests/minute per IP
- Block malicious domains via spamhaus

### Data Privacy
- No personal data collection (MVP)
- Optional analytics opt-in
- GDPR compliant design
- Data retention: permanent (per clarification)

## Deployment Architecture

### Docker Configuration
- Multi-stage build for optimization
- Node.js Alpine base image
- Non-root user execution
- Health checks on /api/health

### Environment Variables
- DATABASE_URL (PostgreSQL)
- REDIS_URL
- NEXTAUTH_SECRET (future)
- DOMAIN_NAME
- CORS_ORIGINS

## Monitoring Strategy

### Application Metrics
- Request latency (p50, p95, p99)
- Error rates by endpoint
- Database connection pool usage
- Redis hit/miss ratios

### Business Metrics
- URLs created per hour
- Click-through rates
- Popular domains
- Geographic distribution

## Next Steps

1. Implement Prisma schema with migrations
2. Set up Redis connection and caching layer
3. Create URL generation service with tests
4. Build Next.js pages with Server Actions
5. Add comprehensive error handling
6. Implement rate limiting and validation
7. Set up Docker deployment configuration
8. Add monitoring and logging
