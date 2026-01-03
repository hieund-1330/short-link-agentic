# Implementation Plan: Tạo Link Rút Gọn

**Branch**: `01-url-shortening` | **Date**: 2025-12-31 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/01-url-shortening/spec.md`

## Summary

Xây dựng chức năng cốt lõi tạo URL rút gọn với khả năng tùy chỉnh alias. Chức năng này là nền tảng cho toàn bộ hệ thống URL shortener, cần đảm bảo performance, scalability và reliability theo yêu cầu constitution.

## Technical Context

**Language/Version**: TypeScript 5.3+ (via Next.js 14+)  
**Primary Dependencies**: Next.js 14+ with App Router, Server Actions, Drizzle ORM, Tailwind CSS 3.4.4  
**Storage**: PostgreSQL 15+ for persistent data, Redis for caching  
**Target Platform**: Docker containers with Compose  
**Project Type**: full-stack web (Next.js)  
**Performance Goals**: <5s for URL creation, 100 req/s throughput, <200ms redirect (future)  
**Constraints**: No authentication (MVP), 6-character short codes, 3-20 char alias, no expiration  
**Scale/Scope**: 10k concurrent users, billions of URLs

*Note: Architecture decisions apply to entire system, not just this feature*

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

✅ **Performance-First**: Cần caching layer cho URL lookup, database indexing cho fast queries  
✅ **Simplicity & Extensibility**: MVP không cần auth, design modular cho future features  
✅ **Modern UI/UX**: Cần frontend framework với color #0F4C81, responsive design  
⚠️ **Analytics Without Barriers**: Chưa có analytics tracking trong feature này  
✅ **Cloud-Ready Architecture**: Cần container deployment, stateless design  

## Project Structure

### Documentation (this feature)

```text
specs/01-url-shortening/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── api.yaml         # OpenAPI spec
└── tasks.md             # Will be created by /speckit.tasks
```

### Source Code (repository root)

```text
app/                          # Next.js 14+ App Router
├── (dashboard)/              # Route group for dashboard pages
│   └── page.tsx             # Dashboard home
├── api/                      # API routes
│   └── urls/
│       ├── route.ts         # POST /api/urls (create URL)
│       └── [shortCode]/
│           └── route.ts     # GET /api/urls/[shortCode] (check exists)
├── globals.css
├── layout.tsx               # Root layout with #0F4C81 theme
├── page.tsx                 # Home/URL creation page
└── short/
    └── [shortCode]/
        └── page.tsx         # Preview/analytics page
lib/                          # Shared utilities
├── db.ts                    # Database connection
├── redis.ts                 # Redis client
├── url-generator.ts         # Short code generation
└── validators.ts            # URL validation
components/                   # React components
├── ui/                      # Reusable UI components
│   ├── button.tsx
│   ├── input.tsx
│   └── toast.tsx
└── url-form.tsx             # URL creation form
prisma/
├── schema.prisma            # Database schema
└── migrations/              # Generated migrations
tests/
├── unit/
├── integration/
└── e2e/
docker/
├── Dockerfile
├── docker-compose.yml
└── init.sql
```

## Phase 0: Research Tasks

### Technology Stack Research
- [ ] Research Next.js 14+ App Router best practices for API routes
- [ ] Evaluate Server Actions vs API Routes for URL creation
- [ ] Study Prisma ORM performance with PostgreSQL at scale
- [ ] Investigate Redis caching patterns for URL lookup

### Architecture Patterns
- [ ] Research URL shortener patterns with Next.js full-stack
- [ ] Study database sharding strategies for billions of URLs
- [ ] Investigate CDN integration with Next.js (Vercel/Cloudflare)
- [ ] Explore Docker optimization for Next.js apps

### Performance Optimization
- [ ] Research PostgreSQL indexing strategies for URL lookups
- [ ] Study Redis caching layers (L1: memory, L2: Redis)
- [ ] Investigate Next.js ISR/SSG for static pages
- [ ] Research monitoring solutions (Prometheus + Grafana)

### UI/UX Considerations
- [ ] Research React component libraries with #0F4C81 support
- [ ] Study responsive design patterns for URL shortener
- [ ] Investigate animation libraries for micro-interactions
- [ ] Research accessibility standards compliance

## Phase 1: Design Decisions

### Architecture Decisions (System-Wide)
✅ **Framework**: Next.js 14+ with App Router for full-stack development  
✅ **API Pattern**: Server Actions for creation, API Routes for external access  
✅ **Database**: PostgreSQL + Redis for caching layer  
✅ **ORM**: Drizzle ORM for type-safe database operations  
✅ **Styling**: Tailwind CSS 3.4.4 with #0F4C81 primary color  

### Data Model
✅ Single table design optimized for lookups  
✅ 6-character Base62 short codes (56.8B combinations)  
✅ Optional custom aliases (3-20 characters)  
✅ Comprehensive indexing strategy  
✅ Multi-layer caching (memory + Redis)  

### API Design
✅ RESTful endpoints with OpenAPI specification  
✅ Zod validation for all inputs  
✅ Rate limiting (10 req/min per IP)  
✅ Comprehensive error handling  
✅ Future-ready for authentication  

### Performance Strategy
✅ Sub-5ms URL lookup with caching  
✅ Database connection pooling  
✅ Optimized indexes for scale  
✅ Async click counting  
✅ Ready for horizontal scaling  

## Constitution Check (Post-Design)

✅ **Performance-First**: <200ms redirect ready, caching implemented  
✅ **Simplicity & Extensibility**: MVP no auth, modular design  
✅ **Modern UI/UX**: Tailwind + #0F4C81, responsive design  
✅ **Analytics Without Barriers**: Foundation ready, no tracking in this feature  
✅ **Cloud-Ready Architecture**: Docker deployment, stateless design  

## Generated Artifacts

✅ **research.md** - Technology decisions and architecture patterns  
✅ **data-model.md** - Complete database schema and access patterns  
✅ **contracts/api.yaml** - OpenAPI specification for all endpoints  
✅ **quickstart.md** - Development setup and usage guide  

## Next Steps

1. Run `/speckit.tasks` to generate implementation tasks
2. Set up development environment with Docker
3. Implement Prisma schema and migrations
4. Build URL creation service with tests
5. Create Next.js pages and components
6. Add comprehensive error handling
7. Set up monitoring and logging
8. Deploy to staging environment
