# Short Link Agentic

A modern URL shortening application built with Next.js 14+, TypeScript, PostgreSQL, and Redis.

## Features

- ⚡ Fast URL shortening with custom aliases
- 🎨 Beautiful UI with Tailwind CSS
- 📊 Click tracking and analytics
- 🚀 High-performance caching with Redis
- 🛡️ Rate limiting and security
- 📱 Responsive design

## Tech Stack

- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript 5.3+
- **Database**: PostgreSQL 15+
- **Cache**: Redis
- **ORM**: Drizzle ORM
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Deployment**: Docker

## Getting Started

### Prerequisites

- Node.js 18.17.0 or higher
- Docker and Docker Compose
- pnpm (recommended) or npm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd short-link-agentic
```

2. Install dependencies:
```bash
pnpm install
# or
npm install
```

3. Copy environment variables:
```bash
cp .env.example .env.local
```

4. Start the development environment:
```bash
# Using Docker (recommended)
make docker-up

# Or start services manually
docker-compose up -d postgres redis
```

5. Run database migrations:
```bash
make db-migrate
# or
pnpm drizzle-kit migrate
```

6. Start the development server:
```bash
make dev
# or
pnpm dev
```

7. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm type-check` - Run TypeScript type checking
- `pnpm format` - Format code with Prettier

### Database Commands

- `pnpm db:generate` - Generate database migrations
- `pnpm db:migrate` - Run database migrations
- `pnpm db:studio` - Open Drizzle Studio (database GUI)
- `pnpm db:seed` - Seed database with sample data

### Docker Commands

- `make docker-up` - Start all services with Docker
- `make docker-down` - Stop all services
- `make docker-logs` - View logs

## API Endpoints

### Create Short URL
```http
POST /api/urls
Content-Type: application/json

{
  "originalUrl": "https://example.com/very/long/url",
  "customAlias": "my-link" // optional
}
```

### Get URL Details
```http
GET /api/urls/{shortCode}
```

### Check if Alias Exists
```http
GET /api/urls/{shortCode}/exists
```

## Testing

1. **Unit Tests**:
```bash
pnpm test
```

2. **Integration Tests**:
```bash
pnpm test:integration
```

3. **E2E Tests**:
```bash
pnpm test:e2e
```

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/short_links

# Redis
REDIS_URL=redis://localhost:6379

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
DOMAIN_NAME=localhost:3000

# Optional: Custom domain for production
# DOMAIN_NAME=yourdomain.com
```

## Project Structure

```
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Home page
├── components/            # React components
│   ├── ui/               # Base UI components
│   └── url-form.tsx      # URL creation form
├── lib/                   # Utilities and services
│   ├── db.ts            # Database connection
│   ├── redis.ts         # Redis client
│   ├── errors.ts        # Error handling
│   ├── validators.ts    # Input validation
│   ├── logger.ts        # Logging
│   └── services/        # Business logic
├── drizzle/              # Database schema and migrations
│   ├── schema.ts        # Database schema
│   └── migrations/      # Migration files
├── docker/               # Docker configuration
├── public/              # Static assets
└── tests/               # Test files
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Performance

- URL creation: < 5 seconds
- URL redirect: < 200ms
- Supports 10k+ concurrent users
- Handles billions of URLs

## Security

- Input validation with Zod
- Rate limiting per IP
- SQL injection prevention
- XSS protection
- HTTPS enforcement in production
