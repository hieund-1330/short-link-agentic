.PHONY: help dev build test clean docker-up docker-down db-migrate db-studio

# Default target
help:
	@echo "Available commands:"
	@echo "  dev         - Start development server"
	@echo "  build       - Build for production"
	@echo "  test        - Run tests"
	@echo "  clean       - Clean build artifacts"
	@echo "  docker-up   - Start Docker services"
	@echo "  docker-down - Stop Docker services"
	@echo "  db-migrate  - Run database migrations"
	@echo "  db-studio   - Open Drizzle Studio"
	@echo "  lint        - Run ESLint"
	@echo "  format      - Format code with Prettier"

# Development
dev:
	npm run dev

# Build
build:
	npm run build

# Testing
test:
	npm run test

test-watch:
	npm run test:watch

test-coverage:
	npm run test:coverage

# Code quality
lint:
	npm run lint

format:
	npm run format

# Cleanup
clean:
	rm -rf .next node_modules dist build coverage

# Docker commands
docker-up:
	USER=$$(id -u):$$(id -g) docker compose up -d

docker-down:
	USER=$$(id -u):$$(id -g) docker compose down

docker-logs:
	USER=$$(id -u):$$(id -g) docker compose logs -f

# Database commands
db-migrate:
	USER=$$(id -u):$$(id -g) docker compose exec app npm run db:migrate

db-generate:
	USER=$$(id -u):$$(id -g) docker compose exec app npm run db:generate

db-studio:
	USER=$$(id -u):$$(id -g) docker compose exec app npm run db:studio

db-seed:
	USER=$$(id -u):$$(id -g) docker compose exec app npm run db:seed

# Install dependencies
install:
	USER=$$(id -u):$$(id -g) docker compose exec app npm install

# Install with pnpm
install-pnpm:
	USER=$$(id -u):$$(id -g) docker compose exec app pnpm install

# Production deployment
deploy-build:
	docker build -f docker/Dockerfile -t short-link:latest .

deploy-run:
	docker run -p 3000:3000 short-link:latest
