# Quick Start Guide - Tạo Link Rút Gọn

**Feature**: 01-url-shortening  
**Date**: 2023-12-31

## Prerequisites

- Node.js 18+ 
- Docker & Docker Compose
- pnpm (recommended) or npm

## Setup Instructions

### 1. Clone and Install

```bash
git clone <repository-url>
cd short-link-agentic
pnpm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
# Edit .env.local with your values
```

Required environment variables:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/shortlink"
REDIS_URL="redis://localhost:6379"

# Application
NEXT_PUBLIC_APP_URL="http://localhost:3000"
DOMAIN_NAME="localhost:3000"

# Optional (for production)
NEXTAUTH_SECRET="your-secret-key"
CORS_ORIGINS="http://localhost:3000"
```

### 3. Start Services

```bash
# Start PostgreSQL and Redis
docker-compose up -d

# Run database migrations
pnpm drizzle-kit migrate

# Seed database (optional)
pnpm drizzle-kit seed

# Start development server
pnpm dev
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
  "shortUrl": "http://localhost:3000/abc123",
  "originalUrl": "https://www.example.com/very/long/path",
  "customAlias": null,
  "createdAt": "2023-12-31T10:00:00Z"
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

## Development Workflow

### Project Structure

```
├── app/                 # Next.js App Router
│   ├── api/urls/       # API endpoints
│   ├── page.tsx        # Home page
│   └── short/[code]/   # URL preview page
├── lib/                # Utilities
├── components/         # React components
├── drizzle/            # Database schema and migrations
│   ├── schema.ts       # Table definitions
│   └── migrations/     # Generated migrations
└── tests/             # Test files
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
pnpm drizzle-kit generate
```

3. Run migration:
```bash
pnpm drizzle-kit migrate
```

3. Create API route:
```typescript
// app/api/new-feature/route.ts
import { createRouteHandler } from '@/lib/api'

export async function POST(request: Request) {
  // Implementation
}
```

4. Add tests:
```typescript
// tests/api/new-feature.test.ts
import { POST } from '@/app/api/new-feature/route'

test('creates new feature', async () => {
  // Test implementation
})
```

### Testing

```bash
# Run all tests
pnpm test

# Run with coverage
pnpm test --coverage

# E2E tests
pnpm test:e2e
```

### Database Operations

```bash
# Reset database
pnpm drizzle-kit drop

# View database in Drizzle Studio
pnpm drizzle-kit studio

# Generate types from schema
pnpm drizzle-kit generate
```

## Common Tasks

### Adding a New Validation Rule

1. Update schema in `lib/validators.ts`:
```typescript
import { z } from 'zod'

export constcreateUrlSchema = z.object({
  originalUrl: z.string().url().max(2048),
  customAlias: z.string()
    .regex(/^[a-zA-Z0-9_-]{3,20}$/)
    .optional(),
})
```

2. Add test in `tests/validators.test.ts`.

### Adding a New API Endpoint

1. Create route file: `app/api/new-endpoint/route.ts`
2. Add OpenAPI spec: `contracts/api.yaml`
3. Add tests: `tests/api/new-endpoint.test.ts`
4. Update documentation: `docs/api/new-endpoint.md`

### Performance Monitoring

```bash
# View Redis stats
redis-cli info stats

# Database queries
pnpm prisma db pull --print

# Application metrics
curl http://localhost:3000/api/metrics
```

## Troubleshooting

### Common Issues

1. **Database connection failed**
   - Check PostgreSQL is running: `docker ps`
   - Verify DATABASE_URL format
   - Check network: `docker-compose logs`

2. **Redis not working**
   - Verify Redis: `redis-cli ping`
   - Check REDIS_URL
   - Clear cache: `redis-cli flushall`

3. **Build errors**
   - Clear node_modules: `rm -rf .next node_modules`
   - Reinstall: `pnpm install`
   - Check Node.js version: `node --version`

### Debug Mode

Enable debug logging:
```bash
DEBUG=* pnpm dev
```

### Performance Tips

1. Enable Redis caching
2. Use database indexes
3. Implement rate limiting
4. Monitor with built-in metrics

## Production Deployment

### Docker Build

```bash
docker build -t short-link .
docker run -p 3000:3000 short-link
```

### Environment Variables

Production requires:
- `DATABASE_URL` (PostgreSQL)
- `REDIS_URL` (Redis)
- `NEXTAUTH_SECRET` (security)
- `DOMAIN_NAME` (your domain)

### Monitoring

- Health check: `/api/health`
- Metrics: `/api/metrics`
- Logs: Use structured logging

## Next Steps

1. Implement analytics tracking (feature 02)
2. Add authentication (future)
3. Set up CI/CD pipeline
4. Configure monitoring dashboard
5. Add custom domains support

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Redis Guide](https://redis.io/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [OpenAPI Spec](./contracts/api.yaml)
