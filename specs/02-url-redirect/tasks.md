---

description: "Task list for URL Redirect feature implementation"
---

# Tasks: Truy Cập Link Rút Gọn

**Input**: Design documents from `/specs/02-url-redirect/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Tests are OPTIONAL - not explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Next.js App Router**: `app/`, `lib/`, `components/` at repository root
- **Database**: `drizzle/` for schema and migrations
- **API**: `app/api/` for API endpoints
- **Analytics**: `lib/analytics/` for analytics utilities

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create redirect route structure in app/[shortCode]/ directory
- [X] T002 [P] Setup performance monitoring infrastructure for <200ms requirement
- [X] T003 [P] Configure environment variables for redirect performance settings
- [X] T004 [P] Initialize logging infrastructure for redirect analytics
- [X] T005 [P] Setup rate limiting utilities for abuse prevention

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Create ClickLog table schema in drizzle/schema.ts
- [X] T007 [P] Create RedirectStats table schema in drizzle/schema.ts
- [X] T008 [P] Generate and run database migrations for analytics tables
- [X] T009 Setup Redis client for multi-level caching in lib/redis.ts
- [X] T010 [P] Implement cache utilities (get, set, invalidate) in lib/cache.ts
- [X] T011 Create redirect service base structure in lib/services/redirect-service.ts
- [X] T012 [P] Setup analytics logging utilities in lib/analytics/logger.ts
- [X] T013 [P] Create metadata extraction utilities in lib/analytics/metadata.ts
- [X] T014 [P] Setup performance tracking middleware in lib/middleware/performance.ts
- [X] T015 Configure database indexes for optimal query performance

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Redirect từ short URL đến URL gốc (Priority: P1) 🎯 MVP

**Goal**: Users are redirected from short URLs to original URLs within 200ms

**Independent Test**: Create a short URL and access it directly to verify redirect works within 200ms

### Implementation for User Story 1

- [X] T016 [P] [US1] Create dynamic route handler in app/[shortCode]/page.tsx
- [X] T017 [US1] Implement URL lookup service with caching in lib/services/redirect-service.ts
- [X] T018 [US1] Add cache-first lookup strategy (Redis → Database) in lib/services/redirect-service.ts
- [X] T019 [US1] Implement server-side redirect using Next.js redirect() function
- [X] T020 [P] [US1] Create custom 404 page for invalid short URLs in app/not-found.tsx
- [X] T021 [P] [US1] Create disabled URL page for inactive URLs in app/[shortCode]/disabled.tsx
- [X] T022 [US1] Add URL validation before redirect (protocol check, block internal IPs)
- [X] T023 [US1] Implement redirect timing header (X-Redirect-Time) for monitoring
- [X] T024 [US1] Add proper HTTP status codes (301 for active, 410 for disabled)
- [X] T025 [US1] Test redirect performance meets <200ms requirement
- [X] T026 [US1] Test edge cases (invalid codes, disabled URLs, malformed URLs)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Theo dõi analytics khi redirect (Priority: P1)

**Goal**: Every redirect click is logged for analytics without impacting redirect performance

**Independent Test**: Access a short URL and verify analytics data is captured in database

### Implementation for User Story 2

- [X] T027 [P] [US2] Implement async click logging in lib/analytics/logger.ts
- [X] T028 [US2] Add click log insertion to ClickLog table in lib/analytics/logger.ts
- [X] T029 [US2] Implement metadata extraction (IP, user agent, device) in lib/analytics/metadata.ts
- [X] T030 [US2] Add geolocation lookup from IP address in lib/analytics/geo.ts
- [X] T031 [US2] Implement device type detection from user agent in lib/analytics/device.ts
- [X] T032 [US2] Create stats aggregation service in lib/analytics/aggregator.ts
- [X] T033 [US2] Update RedirectStats table asynchronously in lib/analytics/aggregator.ts
- [X] T034 [US2] Integrate analytics logging into redirect flow without blocking
- [X] T035 [US2] Add error handling for analytics failures (non-blocking)
- [X] T036 [US2] Test analytics accuracy under high load
- [X] T037 [US2] Verify analytics logging doesn't impact redirect performance

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Hỗ trợ QR Code redirect (Priority: P2)

**Goal**: QR codes containing short URLs work seamlessly with redirect functionality

**Independent Test**: Generate QR code from short URL and scan to verify redirect works

### Implementation for User Story 3

- [X] T038 [P] [US3] Create QR code generation utility in lib/utils/qr-code.ts
- [X] T039 [US3] Add QR code display component in components/qr-display.tsx
- [X] T040 [US3] Create mobile-friendly 404 page for QR scan failures in app/mobile/not-found.tsx
- [X] T041 [US3] Add QR code download functionality in components/qr-download.tsx
- [X] T042 [US3] Test QR code scanning on various mobile devices
- [X] T043 [US3] Verify QR codes work with both short codes and custom aliases

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T044 [P] Add comprehensive error logging for redirect failures
- [X] T045 [P] Implement advanced caching strategies (hot URLs, adaptive TTL)
- [X] T046 [P] Add rate limiting per IP to prevent abuse
- [X] T047 [P] Create analytics API endpoint in app/api/redirect/stats/[shortCode]/route.ts
- [X] T048 [P] Add batch processing for analytics aggregation
- [X] T049 [P] Implement database partitioning for ClickLog table (future scaling)
- [X] T050 [P] Add monitoring dashboard for redirect metrics
- [X] T051 [P] Create analytics export functionality for URL owners
- [X] T052 [P] Add unit tests for redirect logic in tests/unit/redirect.test.ts
- [X] T053 [P] Add integration tests for analytics in tests/integration/analytics.test.ts
- [X] T054 Performance optimization for concurrent redirects
- [X] T055 Security hardening (URL validation, XSS prevention)
- [X] T056 Update OpenAPI documentation in contracts/redirect-api.yaml

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Extends US1 but independently testable
- **User Story 3 (P2)**: Can start after User Story 1 completion - Uses redirect functionality from US1

### Within Each User Story

- Core implementation before integration
- Caching layer before analytics
- Async operations to maintain performance
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, User Stories 1 & 2 can start in parallel
- All tasks for a user story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1 & 2

```bash
# Launch all parallel tasks for User Stories 1 & 2 together:
Task: "Create dynamic route handler in app/[shortCode]/page.tsx"
Task: "Create custom 404 page for invalid short URLs in app/not-found.tsx"
Task: "Create disabled URL page for inactive URLs in app/[shortCode]/disabled.tsx"
Task: "Implement async click logging in lib/analytics/logger.ts"
Task: "Add click log insertion to ClickLog table in lib/analytics/logger.ts"
Task: "Implement metadata extraction (IP, user agent, device) in lib/analytics/metadata.ts"

# Then run dependent tasks:
Task: "Implement URL lookup service with caching in lib/services/redirect-service.ts"
Task: "Add cache-first lookup strategy (Redis → Database) in lib/services/redirect-service.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test redirect performance <200ms
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Redirect)
   - Developer B: User Story 2 (Analytics)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Performance requirement: <200ms redirect is CRITICAL for all stories
- Analytics logging MUST be async to not impact redirect performance
- Cache strategy is essential for meeting performance targets
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: blocking operations in redirect path, cache misses, database queries without indexes
