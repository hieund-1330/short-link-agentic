# Installation Guide

## Prerequisites

Before installing, make sure you have the following installed:

1. **Node.js** (version 18.17.0 or higher)
   - Download from: https://nodejs.org/
   - Or use version manager: nvm, fnm, etc.

2. **pnpm** (recommended) or npm
   - Install pnpm: `npm install -g pnpm`
   - Or use npm (comes with Node.js)

3. **Docker** and **Docker Compose**
   - Download from: https://www.docker.com/products/docker-desktop
   - Required for PostgreSQL and Redis

## Installation Steps

### 1. Clone or Extract the Project

```bash
# If cloned from git
cd short-link-agentic
```

### 2. Install Dependencies

```bash
# Using pnpm (recommended)
pnpm install

# Or using npm
npm install
```

### 3. Environment Setup

Copy the environment file:

```bash
cp .env.example .env.local
```

Edit `.env.local` if needed (default values work for development):
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/short_links
REDIS_URL=redis://localhost:6379
NEXT_PUBLIC_APP_URL=http://localhost:3000
DOMAIN_NAME=localhost:3000
NODE_ENV=development
```

### 4. Start Services

```bash
# Start PostgreSQL and Redis using Docker
make docker-up

# Or manually:
docker-compose up -d postgres redis
```

### 5. Database Setup

```bash
# Generate and run migrations
make db-migrate

# Or manually:
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

### 6. Start Development Server

```bash
make dev

# Or manually:
pnpm dev
```

### 7. Verify Installation

Open your browser and navigate to:
- http://localhost:3000 - Main application
- http://localhost:3000/api/health - Health check (if implemented)

## Troubleshooting

### "npm: command not found" or "pnpm: command not found"

1. Install Node.js from https://nodejs.org/
2. Restart your terminal/command prompt
3. Verify installation: `node --version` and `npm --version`
4. For pnpm: `npm install -g pnpm`

### Port Already in Use

If port 3000 is already in use:
```bash
# Kill process on port 3000 (macOS/Linux)
lsof -ti:3000 | xargs kill -9

# Or use a different port
PORT=3001 pnpm dev
```

### Docker Issues

1. Make sure Docker Desktop is running
2. Check Docker status: `docker --version`
3. Restart Docker if needed

### Database Connection Errors

1. Ensure PostgreSQL is running: `docker-compose ps`
2. Check logs: `docker-compose logs postgres`
3. Verify DATABASE_URL in `.env.local`

### Redis Connection Errors

1. Ensure Redis is running: `docker-compose ps`
2. Check logs: `docker-compose logs redis`
3. Verify REDIS_URL in `.env.local`

### TypeScript Errors

After installing dependencies, run:
```bash
pnpm type-check
```

If there are still errors:
1. Delete node_modules and reinstall: `rm -rf node_modules && pnpm install`
2. Clear Next.js cache: `rm -rf .next`

## Development Commands

```bash
# Development
pnpm dev              # Start dev server
pnpm build            # Build for production
pnpm start            # Start production server

# Database
pnpm db:generate      # Generate migrations
pnpm db:migrate       # Run migrations
pnpm db:studio        # Open Drizzle Studio

# Code Quality
pnpm lint             # Run ESLint
pnpm format           # Format code
pnpm type-check       # Check TypeScript types

# Testing
pnpm test             # Run unit tests
pnpm test:e2e         # Run E2E tests

# Docker
make docker-up        # Start all services
make docker-down      # Stop all services
make docker-logs      # View logs
```

## Project Structure

```
short-link-agentic/
├── app/               # Next.js app directory
├── components/        # React components
├── lib/              # Utilities and services
├── drizzle/          # Database schema and migrations
├── docker/           # Docker configuration
├── types/            # TypeScript type definitions
├── public/           # Static assets
└── tests/            # Test files
```

## Getting Help

If you encounter issues:

1. Check the console output for error messages
2. Review the logs: `make docker-logs`
3. Ensure all prerequisites are installed
4. Try reinstalling dependencies: `rm -rf node_modules && pnpm install`

## Next Steps

Once installed, you can:

1. Visit http://localhost:3000 to use the app
2. Create your first short URL
3. View the API documentation in the README
4. Start developing new features
