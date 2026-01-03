# Short Link Agentic Constitution
<!-- URL Shortener with Analytics Project -->

## Core Principles

### I. Performance-First
Redirect performance is critical: All redirects must complete in <200ms; Analytics tracking must not impact redirect speed; Database queries optimized for fast lookups; Caching strategy mandatory for high-traffic URLs.

### II. Simplicity & Extensibility
Start simple, extend as needed: MVP requires no authentication; Design for future features without over-engineering; Clear separation between core redirect and analytics features; Modular architecture allows independent feature development.

### III. Modern /UX
User experience matters: Clean, modern, attractive interface using primary color #0F4C81; Responsive design works across all devices; Intuitive URL creation and analytics visualization; Accessibility compliance for inclusive usage.

### IV. Analytics Without Barriers
Insights should be accessible: No login required for basic analytics (MVP); Clear, visual representation of click statistics; Time-based filtering (daily/weekly views); Privacy-focused tracking without personal data collection.

### V. Cloud-Ready Architecture
Designed for deployment: Container-friendly deployment; Stateless design for horizontal scaling; Environment configuration externalized; Monitoring and observability built-in from day one.

## Development Standards

### Technology Stack
- **Framework**: Next.js 14+ with App Router (full-stack)
- **Language**: TypeScript 5.3+ 
- **Database**: PostgreSQL 15+ for persistent data
- **Cache**: Redis for high-performance caching
- **ORM**: Drizzle ORM for type-safe database operations
- **Styling**: Tailwind CSS 3.4.4 with #0F4C81 primary color
- **Deployment**: Docker containers with Compose
- **Architecture**: Server Actions + API Routes pattern

### Quality Requirements
- Performance benchmarks for redirect latency
- Security audit for URL validation and redirection
- Code review for all features
- Documentation for all APIs

### Performance Targets
- Redirect p95 latency <200ms
- Analytics UI load time <2s
- Support 10k concurrent users
- 99.9% uptime for redirect service

### Language & Documentation Standards
- Documentation: Use Vietnamese for descriptions, explanations, and user-facing content
- Technical Terms: Keep English terms for technology concepts (e.g., redirect, analytics, API, endpoint)
- Code Standards: All model names, field names, variable names, and function names in English
- Comments: Code comments in English for international collaboration
- User Stories: Write in Vietnamese for local team understanding, technical terms in English

## Governance

### Amendment Process
- All changes must be documented with version bump
- Major principle changes require team review
- Template updates must maintain backward compatibility
- Constitution version follows semantic versioning

### Compliance Review
- Every PR must verify constitution alignment
- Performance gates must be met before merge
- UI/UX review required for frontend changes
- Security review for any URL handling changes

## Development Workflow Guidelines

### Session Management
- No automatic branch creation during work sessions
- No automatic commits or pushes by agents
- All version control operations (branch, commit, push) performed manually by user
- Work sessions focus on specification, planning, and implementation tasks only
- Documentation created in appropriate directories without git operations

### Agent Responsibilities
- Generate and update specification documents
- Create implementation plans and task lists
- Provide code solutions and implementations
- User handles all git workflow decisions and executions

**Version**: 1.0.2 | **Ratified**: 2025-12-31 | **Last Amended**: 2025-12-31

<!--
Sync Impact Report:
- Version change: 1.0.1 → 1.0.2 (minor addition - workflow guidelines)
- Modified principles: N/A
- Added sections: Development Workflow Guidelines (Session Management, Agent Responsibilities)
- Templates requiring updates:
  ✅ plan-template.md - Constitution Check section aligned
  ✅ spec-template.md - Performance and UI requirements incorporated
  ✅ tasks-template.md - Updated with performance and UI tasks
  ✅ agent-file-template.md - Added constitution principles reference
- Follow-up TODOs: Apply workflow guidelines in all agent interactions
-->
