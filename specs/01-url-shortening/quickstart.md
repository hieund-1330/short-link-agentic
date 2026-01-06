# Quick Start Guide - Tạo Link Rút Gọn

**Feature**: 01-url-shortening  
**Date**: 2024-01-04

## Prerequisites

- Node.js 18+ 
- Docker & Docker Compose
- npm or yarn

## Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd short-link-agentic
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
# Edit .env.local with your values
```

Required environment variables:
```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/shortlink"
REDIS_URL="redis://localhost:6379"

# Application
NEXT_PUBLIC_APP_URL="http://localhost:3000"
DOMAIN_NAME="localhost:3000"
```

### 3. Start Services

```bash
# Start PostgreSQL and Redis
make docker-up

# Run database migrations
make db-migrate

# Start development server
make dev
```

### 4. Verify Installation

Open http://localhost:3000 - you should see the URL creation form.

## API Usage Examples

### Create Short URL

```bash
curl -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -d '{
    "originalUrl": "https://www.example.com/very/long/path"
  }'
```

Response:
```json
{
  "id": "clp1234567890",
  "shortCode": "abc123",
  "shortUrl": "https://localhost:3000/abc123",
  "originalUrl": "https://www.example.com/very/long/path",
  "customAlias": null,
  "createdAt": "2024-01-04T10:00:00Z"
}
```

### Create with Custom Alias

```bash
curl -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -d '{
    "originalUrl": "https://www.example.com",
    "customAlias": "my-link"
  }'
```

### Check if Alias Available

```bash
curl http://localhost:3000/api/urls/my-link/exists
```

### Health Check

```bash
curl http://localhost:3000/api/health
```

## Development Workflow

### Project Structure

```
├── app/                 # Next.js App Router
│   ├── api/urls/       # API endpoints
│   ├── api/health/     # Health check endpoint
│   ├── page.tsx        # Home page
│   ├── not-found.tsx   # 404 page
│   └── error.tsx       # 500 error page
├── lib/                # Utilities
│   ├── db/            # Database connection
│   ├── services/      # Business logic
│   ├── validators.ts  # Input validation
│   └── analytics.ts   # Analytics foundation
├── components/         # React components
├── drizzle/            # Database schema and migrations
│   ├── schema.ts       # Table definitions
│   └── migrations/     # Generated migrations
└── docs/api/           # API documentation
```

### Creating a New Feature

1. Update Drizzle schema:
```typescript
// drizzle/schema.ts
import { pgTable, text, integer } from 'drizzle-orm/pg-core'

export const newFeature = pgTable('new_feature', {
  id: text('id').primaryKey(),
  // Add fields
})
```

2. Generate migration:
```bash
make db-generate
```

3. Run migration:
```bash
make db-migrate
```

4. Create API route:
```typescript
// app/api/new-feature/route.ts
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  // Implementation
}
```

### Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# E2E tests
npm run test:e2e
```

### Database Operations

```bash
# Reset database
make db-drop

# View database in Drizzle Studio
npm run db:studio

# Generate types from schema
make db-generate
```

## Common Tasks

### Adding a New Validation Rule

1. Update schema in `lib/validators.ts`:
```typescript
import { z } from 'zod'

export const createUrlSchema = z.object({
  originalUrl: z.string().url().max(2048),
  customAlias: z.string()
    .regex(/^[a-zA-Z0-9_-]{3,20}$/)
    .optional(),
})
```

2. Add test in `tests/validators.test.ts`.

### Adding a New API Endpoint

1. Create route file: `app/api/new-endpoint/route.ts`
2. Add OpenAPI spec: `specs/01-url-shortening/contracts/api.yaml`
3. Add tests: `tests/api/new-endpoint.test.ts`
4. Update documentation: `docs/api/README.md`

### Performance Monitoring

```bash
# View Redis stats
docker compose exec redis redis-cli info stats

# Health check
curl http://localhost:3000/api/health
```

## Troubleshooting

### Common Issues

1. **Database connection failed**
   - Check PostgreSQL is running: `docker ps`
   - Verify DATABASE_URL format
   - Check network: `docker compose logs`

2. **Redis not working**
   - Verify Redis: `docker compose exec redis redis-cli ping`
   - Check REDIS_URL
   - Clear cache: `docker compose exec redis redis-cli flushall`

3. **Build errors**
   - Clear node_modules: `rm -rf .next node_modules`
   - Reinstall: `npm install`
   - Check Node.js version: `node --version`

### Debug Mode

Enable debug logging:
```bash
DEBUG=* npm run dev
```

### Performance Tips

1. Redis caching is enabled by default
2. Database indexes are configured on shortCode and customAlias
3. Rate limiting is implemented (10 requests/minute)
4. Monitor with `/api/health` endpoint

## Production Deployment

### Docker Build

```bash
docker build -f docker/Dockerfile -t short-link .
docker run -p 3000:3000 short-link
```

### Environment Variables

Production requires:
- `DATABASE_URL` (PostgreSQL)
- `REDIS_URL` (Redis)
- `DOMAIN_NAME` (your domain)
- `ALLOWED_ORIGINS` (comma-separated list of allowed origins)

### Security Features

- CORS configuration
- Security headers (CSP, XSS Protection, etc.)
- Input sanitization and validation
- Rate limiting
- HTTPS enforcement in production

### Monitoring

- Health check: `/api/health`
- Logs: Structured logging with winston
- Error tracking: Custom error pages

## Next Steps

1. Implement analytics dashboard (feature 03)
2. Add authentication (future)
3. Set up CI/CD pipeline
4. Configure monitoring dashboard
5. Add custom domains support

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Drizzle ORM Docs](https://orm.drizzle.team)
- [Redis Guide](https://redis.io/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [OpenAPI Spec](./contracts/api.yaml)
