---

description: "Task list for Analytics Dashboard feature implementation"
---

# Tasks: Theo Dõi Lượt Truy Cập

**Input**: Design documents from `/specs/03-analytics-dashboard/`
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

- [ ] T001 Create analytics route structure in app/analytics/[shortCode]/ directory
- [ ] T002 [P] Install chart library dependencies (Recharts/Chart.js) for data visualization
- [ ] T003 [P] Setup WebSocket infrastructure for real-time updates
- [ ] T004 [P] Configure environment variables for analytics performance settings
- [ ] T005 [P] Initialize background job scheduler for data aggregation

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Create DailyAnalytics materialized view schema in drizzle/schema.ts
- [ ] T007 [P] Create HourlyAnalytics materialized view schema in drizzle/schema.ts
- [ ] T008 [P] Create ExportJob table schema in drizzle/schema.ts
- [ ] T009 [P] Generate and run database migrations for analytics tables
- [ ] T010 Setup Redis cache structure for dashboard data in lib/cache/analytics-cache.ts
- [ ] T011 Create analytics query utilities in lib/analytics/queries.ts
- [ ] T012 [P] Setup data aggregation service in lib/services/aggregation-service.ts
- [ ] T013 [P] Create background job functions for view refresh in lib/jobs/analytics-jobs.ts
- [ ] T014 [P] Setup WebSocket server for real-time updates in lib/websocket/analytics-server.ts
- [ ] T015 Configure database indexes for optimal analytics query performance

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Xem thống kê tổng quan (Priority: P1) 🎯 MVP

**Goal**: Users can view total click counts and basic statistics for their short URLs

**Independent Test**: Create a short URL, access it multiple times, then view analytics to see correct total

### Implementation for User Story 1

- [ ] T016 [P] [US1] Create analytics API endpoint in app/api/analytics/[shortCode]/route.ts
- [ ] T017 [US1] Implement total clicks calculation in lib/analytics/calculations.ts
- [ ] T018 [US1] Add unique clicks counting logic in lib/analytics/calculations.ts
- [ ] T019 [US1] Create analytics dashboard page in app/analytics/[shortCode]/page.tsx
- [ ] T020 [P] [US1] Create MetricsCard component for displaying totals in components/analytics/MetricsCard.tsx
- [ ] T021 [P] [US1] Create analytics layout component in app/analytics/layout.tsx
- [ ] T022 [US1] Add "no data" state display for URLs with zero clicks
- [ ] T023 [US1] Implement caching strategy for dashboard summary data
- [ ] T024 [US1] Add error handling for invalid short codes
- [ ] T025 [US1] Test accuracy of click counting with multiple accesses
- [ ] T026 [US1] Verify dashboard loads within 2 seconds with existing data

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Xem thống kê theo thời gian (Priority: P1)

**Goal**: Users can view click trends over time with daily/weekly charts

**Independent Test**: Generate traffic over different days and verify time-series chart displays correctly

### Implementation for User Story 2

- [ ] T027 [P] [US2] Create time-series data query in lib/analytics/time-series.ts
- [ ] T028 [US2] Implement date range filtering in lib/analytics/filters.ts
- [ ] T029 [US2] Add granularity selection (hour/day/week) in lib/analytics/granularity.ts
- [ ] T030 [P] [US2] Create TimeSeriesChart component in components/analytics/TimeSeriesChart.tsx
- [ ] T031 [P] [US2] Create TimeFilter component for date selection in components/analytics/TimeFilter.tsx
- [ ] T032 [US2] Integrate time-series chart into dashboard page
- [ ] T033 [US2] Add custom date range picker functionality
- [ ] T034 [US2] Implement data aggregation for different time granularities
- [ ] T035 [US2] Add responsive design for charts on mobile devices
- [ ] T036 [US2] Test chart performance with large datasets
- [ ] T037 [US2] Verify chart updates correctly with filtered date ranges

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Xem analytics mà không cần login (Priority: P1)

**Goal**: Analytics pages are publicly accessible without authentication

**Independent Test**: Access analytics page directly in incognito mode to verify no authentication required

### Implementation for User Story 3

- [ ] T038 [P] [US3] Remove authentication middleware from analytics routes
- [ ] T039 [US3] Add rate limiting for public analytics access in lib/middleware/rate-limit.ts
- [ ] T040 [US3] Implement IP-based rate limiting for API endpoints
- [ ] T041 [US3] Add concurrent user tracking without authentication
- [ ] T042 [US3] Optimize queries for public access (no user-specific filters)
- [ ] T043 [US3] Add cache strategy for public analytics data
- [ ] T044 [US3] Test concurrent access from multiple users
- [ ] T045 [US3] Verify rate limiting prevents abuse
- [ ] T046 [US3] Test analytics sharing via direct link

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: User Story 4 - Xuất dữ liệu analytics (Priority: P2)

**Goal**: Users can export analytics data as CSV for external analysis

**Independent Test**: Click export button and verify CSV file contains correct data

### Implementation for User Story 4

- [ ] T047 [P] [US4] Create export API endpoint in app/api/analytics/[shortCode]/export/route.ts
- [ ] T048 [US4] Implement CSV generation utility in lib/utils/csv-export.ts
- [ ] T049 [US4] Add export job tracking for large datasets in lib/services/export-service.ts
- [ ] T050 [P] [US4] Create ExportButton component in components/analytics/ExportButton.tsx
- [ ] T051 [US4] Add export progress indicator for large exports
- [ ] T052 [US4] Implement date range filtering for export
- [ ] T054 [US4] Add file expiration and cleanup for export jobs
- [ ] T055 [US4] Optimize export performance with streaming responses
- [ ] T056 [US4] Test export with various data sizes
- [ ] T057 [US4] Verify export completes within 10 seconds for standard datasets

**Checkpoint**: All user stories including export functionality should be complete

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T058 [P] Add device breakdown charts in components/analytics/DeviceChart.tsx
- [ ] T059 [P] Add geographic distribution charts in components/analytics/LocationChart.tsx
- [ ] T060 [P] Implement real-time WebSocket updates in hooks/useRealtimeAnalytics.ts
- [ ] T061 [P] Create referrer analytics display in components/analytics/ReferrerChart.tsx
- [ ] T062 [P] Add browser and OS breakdown analytics
- [ ] T063 [P] Implement advanced caching with adaptive TTL
- [ ] T064 [P] Add analytics for mobile vs desktop traffic
- [ ] T065 [P] Create dashboard performance monitoring
- [ ] T066 [P] Add unit tests for analytics calculations in tests/unit/analytics.test.ts
- [ ] T067 [P] Add integration tests for API endpoints in tests/integration/analytics-api.test.ts
- [ ] T068 Performance optimization for 1M+ click datasets
- [ ] T069 Accessibility compliance for charts (ARIA labels, keyboard navigation)
- [ ] T070 Add background job monitoring and alerting
- [ ] T071 Update OpenAPI documentation in contracts/analytics-api.yaml

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Extends US1 but independently testable
- **User Story 3 (P1)**: Can start after User Story 1 completion - Needs basic analytics to remove auth
- **User Story 4 (P2)**: Can start after User Story 1 completion - Uses analytics data from US1

### Within Each User Story

- Core implementation before integration
- Database queries before API endpoints
- API endpoints before UI components
- Caching layer for performance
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
Task: "Create analytics API endpoint in app/api/analytics/[shortCode]/route.ts"
Task: "Create MetricsCard component for displaying totals in components/analytics/MetricsCard.tsx"
Task: "Create analytics layout component in app/analytics/layout.tsx"
Task: "Create time-series data query in lib/analytics/time-series.ts"
Task: "Create TimeSeriesChart component in components/analytics/TimeSeriesChart.tsx"
Task: "Create TimeFilter component for date selection in components/analytics/TimeFilter.tsx"

# Then run dependent tasks:
Task: "Implement total clicks calculation in lib/analytics/calculations.ts"
Task: "Implement date range filtering in lib/analytics/filters.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test dashboard load <2s requirement
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Basic Analytics)
   - Developer B: User Story 2 (Time Series)
   - Developer C: User Story 3 (Public Access)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Performance requirement: <2s dashboard load is CRITICAL for all stories
- Real-time updates must use WebSocket to meet <30s requirement
- Materialized views are essential for handling large datasets
- No authentication required for any analytics features
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: blocking database queries, missing indexes, cache misses
