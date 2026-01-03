---

description: "Task list for URL Shortening feature implementation"
---

# Tasks: Tạo Link Rút Gọn

**Input**: Design documents from `/specs/01-url-shortening/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are OPTIONAL - not explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Next.js App Router**: `app/`, `lib/`, `components/` at repository root
- **Database**: `drizzle/` for schema and migrations
- **API**: `app/api/` for API routes

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create Next.js 14+ project structure with App Router per implementation plan
- [ ] T002 Initialize TypeScript project with required dependencies (Next.js 14+, Drizzle ORM, Tailwind CSS, Redis)
- [ ] T003 [P] Configure ESLint and Prettier for code formatting
- [ ] T004 [P] Setup Tailwind CSS with #0F4C81 primary color theme
- [ ] T005 [P] Configure TypeScript settings for strict type checking
- [ ] T006 [P] Initialize Docker configuration for development environment
- [ ] T007 Create Makefile with common development commands (docker, db migration, dev server) in Makefile
- [ ] T008 [P] Create environment configuration files (.env.example, .env.local)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T009 Setup PostgreSQL database connection in lib/db.ts
- [ ] T010 [P] Setup Redis client connection in lib/redis.ts
- [ ] T011 Create Drizzle schema for short_urls table in drizzle/schema.ts
- [ ] T012 [P] Generate and run initial database migration
- [ ] T013 [P] Setup API routing structure in app/api/urls/
- [ ] T014 [P] Create base error handling utilities in lib/errors.ts
- [ ] T015 [P] Setup input validation schemas with Zod in lib/validators.ts
- [ ] T016 [P] Create URL short code generation utility in lib/url-generator.ts
- [ ] T017 [P] Setup rate limiting middleware for API endpoints
- [ ] T018 Configure logging infrastructure for debugging and monitoring

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Tạo URL ngắn từ URL dài (Priority: P1) 🎯 MVP

**Goal**: Users can input a long URL and receive a shortened URL for easy sharing

**Independent Test**: Navigate to home page, enter a valid URL, submit form, and receive a working short URL

### Implementation for User Story 1

- [ ] T019 [P] [US1] Create URL creation API route in app/api/urls/route.ts
- [ ] T020 [US1] Implement URL creation service with short code generation in lib/services/url-service.ts
- [ ] T021 [US1] Add database operations for saving URL mappings in lib/db/queries.ts
- [ ] T022 [US1] Implement Redis caching for URL lookups in lib/services/cache-service.ts
- [ ] T023 [P] [US1] Create URL creation form component in components/url-form.tsx
- [ ] T024 [P] [US1] Create home page with URL form in app/page.tsx
- [ ] T025 [P] [US1] Create result display component showing created short URL
- [ ] T026 [US1] Add copy-to-clipboard functionality for short URLs
- [ ] T027 [US1] Implement URL validation before creation
- [ ] T028 [US1] Add error handling for invalid URLs and duplicate short codes
- [ ] T029 [US1] Add loading states and user feedback during URL creation
- [ ] T030 [US1] Test end-to-end URL creation flow

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Tùy chỉnh short URL (Priority: P2)

**Goal**: Users can specify custom aliases for their short URLs to make them more memorable

**Independent Test**: Enter a URL with a custom alias, verify the alias is used in the short URL

### Implementation for User Story 2

- [ ] T031 [P] [US2] Add custom alias validation in lib/validators.ts
- [ ] T032 [US2] Update URL creation service to handle custom aliases in lib/services/url-service.ts
- [ ] T033 [P] [US2] Create alias availability check API in app/api/urls/[shortCode]/exists/route.ts
- [ ] T034 [US2] Update URL form component to include custom alias input in components/url-form.tsx
- [ ] T035 [P] [US2] Add real-time alias availability checking in frontend
- [ ] T036 [US2] Update database queries to handle custom alias lookups in lib/db/queries.ts
- [ ] T037 [US2] Add error handling for taken aliases and invalid formats
- [ ] T038 [US2] Update cache service to store alias mappings in lib/services/cache-service.ts
- [ ] T039 [US2] Test custom alias creation and validation flow

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T040 [P] Add comprehensive error pages for 404 and 500 errors
- [ ] T041 [P] Implement responsive design for mobile devices
- [ ] T042 [P] Add accessibility features (ARIA labels, keyboard navigation)
- [ ] T043 [P] Add unit tests for utility functions in tests/unit/
- [ ] T044 [P] Add integration tests for API endpoints in tests/integration/
- [ ] T045 Performance optimization for URL creation (<5s requirement)
- [ ] T046 [P] Add analytics tracking foundation for future features
- [ ] T047 [P] Update OpenAPI documentation in contracts/api.yaml
- [ ] T048 [P] Create API documentation in docs/api/
- [ ] T049 Run quickstart.md validation and update if needed
- [ ] T050 [P] Add monitoring and health check endpoints
- [ ] T051 Security hardening (input sanitization, CORS setup)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Extends US1 functionality but independently testable

### Within Each User Story

- Core implementation before integration
- Services before endpoints
- Database operations before caching
- Story complete before moving to next priority

### Parallel Opportunities

- **51 total tasks** organized across 5 phases can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tasks for a user story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all parallel tasks for User Story 1 together:
Task: "Create URL creation API route in app/api/urls/route.ts"
Task: "Create URL creation form component in components/url-form.tsx"
Task: "Create home page with URL form in app/page.tsx"
Task: "Create result display component showing created short URL"

# Then run dependent tasks:
Task: "Implement URL creation service with short code generation in lib/services/url-service.ts"
Task: "Add database operations for saving URL mappings in lib/db/queries.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- Performance requirements: <5s for URL creation, <200ms redirect (future)
- Scale requirements: Support 10k concurrent users, billions of URLs
