---

description: "Task list for Link Management feature implementation"
---

# Tasks: Quản Lý và Thống Kê Link

**Input**: Design documents from `/specs/04-link-management/`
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
- **Management**: `components/manage/` for management UI components

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create management route structure in app/manage/ directory
- [ ] T002 [P] Install Lucide React icons for management UI
- [ ] T003 [P] Setup search infrastructure with PostgreSQL full-text search
- [ ] T004 [P] Configure pagination utilities for large datasets
- [ ] T005 [P] Initialize cache strategy for link management data

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T006 Extend ShortUrls table with management fields in drizzle/schema.ts
- [ ] T007 [P] Create LinkActivity table schema in drizzle/schema.ts
- [ ] T008 [P] Create link_summary materialized view in drizzle/migrations/
- [ ] T009 [P] Generate and run database migrations for management tables
- [ ] T010 Setup full-text search trigger in lib/db/search-triggers.ts
- [ ] T011 Create link management queries in lib/db/links-queries.ts
- [ ] T012 [P] Setup pagination utilities in lib/utils/pagination.ts
- [ ] T013 [P] Create search utilities in lib/utils/search.ts
- [ ] T014 [P] Setup cache service for link data in lib/cache/link-cache.ts
- [ ] T015 Configure database indexes for optimal management queries

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Xem danh sách các link đã tạo (Priority: P1) 🎯 MVP

**Goal**: Users can view a paginated list of all their created short URLs

**Independent Test**: Create multiple URLs and verify they appear in the management list with proper pagination

### Implementation for User Story 1

- [ ] T016 [P] [US1] Create links list API endpoint in app/api/links/route.ts
- [ ] T017 [US1] Implement cursor-based pagination in lib/services/link-service.ts
- [ ] T018 [US1] Add link summary aggregation in lib/services/link-service.ts
- [ ] T019 [US1] Create management dashboard page in app/manage/page.tsx
- [ ] T020 [P] [US1] Create LinkList component in components/manage/LinkList.tsx
- [ ] T021 [P] [US1] Create LinkCard component for individual links in components/manage/LinkCard.tsx
- [ ] T022 [US1] Create management layout in app/manage/layout.tsx
- [ ] T023 [US1] Add "no links" empty state display
- [ ] T024 [US1] Implement responsive design for mobile list view
- [ ] T025 [US1] Test list performance with 10,000 links
- [ ] T026 [US1] Verify pagination works correctly with 20 links per page

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Xem thông tin chi tiết của một link (Priority: P1)

**Goal**: Users can view detailed information and basic analytics for each link

**Independent Test**: Click on a link in the list and verify detailed view shows all information

### Implementation for User Story 2

- [ ] T027 [P] [US2] Create link detail API endpoint in app/api/links/[shortCode]/route.ts
- [ ] T028 [US2] Implement analytics summary calculation in lib/services/analytics-summary.ts
- [ ] T029 [US2] Create link detail page in app/manage/[shortCode]/page.tsx
- [ ] T030 [P] [US2] Create LinkDetail component in components/manage/LinkDetail.tsx
- [ ] T031 [P] [US2] Create basic analytics chart in components/manage/AnalyticsChart.tsx
- [ ] T032 [US2] Add click statistics display
- [ ] T033 [US2] Implement time-based click distribution
- [ ] T034 [US2] Add link metadata display (title, description, tags)
- [ ] T035 [US2] Test detail view with links having zero clicks
- [ ] T036 [US2] Verify analytics data accuracy
- [ ] T037 [US2] Add back navigation to list view

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Tìm kiếm và lọc links (Priority: P2)

**Goal**: Users can search links by short code, original URL, or title

**Independent Test**: Enter search terms and verify filtered results match the query

### Implementation for User Story 3

- [ ] T038 [P] [US3] Create search API endpoint in app/api/links/search/route.ts
- [ ] T039 [US3] Implement full-text search logic in lib/services/search-service.ts
- [ ] T040 [US3] Add search result ranking in lib/services/search-service.ts
- [ ] T041 [P] [US3] Create SearchBar component in components/manage/SearchBar.tsx
- [ ] T042 [P] [US3] Create SearchResults component in components/manage/SearchResults.tsx
- [ ] T043 [US3] Integrate search into dashboard page
- [ ] T044 [US3] Add search result highlighting
- [ ] T045 [US3] Implement search debouncing for performance
- [ ] T046 [US3] Add search history suggestions
- [ ] T047 [US3] Test search performance with large datasets
- [ ] T048 [US3] Verify search accuracy for different query types

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: User Story 4 - Sắp xếp links theo các tiêu chí (Priority: P2)

**Goal**: Users can sort links by creation date, click count, or last clicked time

**Independent Test**: Click column headers and verify sorting order changes correctly

### Implementation for User Story 4

- [ ] T049 [P] [US4] Add sorting parameters to list API in app/api/links/route.ts
- [ ] T050 [US4] Implement multi-field sorting in lib/services/sort-service.ts
- [ ] T051 [P] [US4] Create SortOptions component in components/manage/SortOptions.tsx
- [ ] T052 [US4] Add sortable column headers to LinkList component
- [ ] T053 [US4] Implement sort direction toggle (asc/desc)
- [ ] T054 [US4] Add visual indicators for current sort
- [ ] T055 [US4] Test sorting with large datasets
- [ ] T056 [US4] Verify sort performance meets requirements
- [ ] T057 [US4] Add sorting persistence across page navigation

**Checkpoint**: All user stories including sorting should be complete

---

## Phase 7: User Story 5 - Xóa/vô hiệu hóa link (Priority: P3)

**Goal**: Users can delete or deactivate links with confirmation and grace period

**Independent Test**: Delete a link and verify it's removed with option to restore within 24 hours

### Implementation for User Story 5

- [ ] T058 [P] [US5] Create delete API endpoint in app/api/links/[shortCode]/route.ts
- [ ] T059 [US5] Implement soft delete logic in lib/services/delete-service.ts
- [ ] T060 [US5] Add grace period handling in lib/services/delete-service.ts
- [ ] T061 [P] [US5] Create DeleteModal component in components/manage/DeleteModal.tsx
- [ ] T062 [P] [US5] Create DeactivateButton component in components/manage/DeactivateButton.tsx
- [ ] T063 [US5] Add delete confirmation flow
- [ ] T064 [US5] Implement restore functionality within grace period
- [ ] T065 [US5] Add delete activity logging
- [ ] T066 [US5] Test delete and restore workflow
- [ ] T067 [US5] Verify deleted links return 404 on redirect
- [ ] T068 [US5] Add bulk delete operations

**Checkpoint**: All user stories including delete functionality should be complete

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T069 [P] Add bulk operations for multiple links in components/manage/BulkActions.tsx
- [ ] T070 [P] Implement link tagging system in components/manage/TagManager.tsx
- [ ] T071 [P] Add export functionality for link lists in lib/utils/export.ts
- [ ] T072 [P] Create advanced search filters in components/manage/AdvancedFilters.tsx
- [ ] T073 [P] Add real-time updates with Server-Sent Events in lib/realtime/updates.ts
- [ ] T074 [P] Implement link collections/folders in components/manage/Collections.tsx
- [ ] T075 [P] Add analytics integration for each link
- [ ] T076 [P] Create link QR code generation in components/manage/QRCode.tsx
- [ ] T077 [P] Add unit tests for link management in tests/unit/links.test.ts
- [ ] T078 [P] Add integration tests for API endpoints in tests/integration/links-api.test.ts
- [ ] T079 Performance optimization for 10k+ links
- [ ] T080 Accessibility compliance for management interface
- [ ] T081 Add monitoring and analytics for management features
- [ ] T082 Update OpenAPI documentation in contracts/link-management-api.yaml

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3 → P4 → P5)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Extends US1 but independently testable
- **User Story 3 (P2)**: Can start after User Story 1 completion - Needs list to search
- **User Story 4 (P2)**: Can start after User Story 1 completion - Needs list to sort
- **User Story 5 (P3)**: Can start after User Story 1 completion - Needs list to delete from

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
Task: "Create links list API endpoint in app/api/links/route.ts"
Task: "Create LinkList component in components/manage/LinkList.tsx"
Task: "Create LinkCard component for individual links in components/manage/LinkCard.tsx"
Task: "Create link detail API endpoint in app/api/links/[shortCode]/route.ts"
Task: "Create LinkDetail component in components/manage/LinkDetail.tsx"
Task: "Create basic analytics chart in components/manage/AnalyticsChart.tsx"

# Then run dependent tasks:
Task: "Implement cursor-based pagination in lib/services/link-service.ts"
Task: "Implement analytics summary calculation in lib/services/analytics-summary.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test list load <1s requirement
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Add User Story 5 → Test independently → Deploy/Demo
7. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Link List)
   - Developer B: User Story 2 (Link Details)
   - Developer C: User Story 3 (Search)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Performance requirement: <1s list load is CRITICAL for all stories
- Full-text search is essential for handling large link collections
- Cursor-based pagination required for scalability
- No authentication required for any management features (MVP)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: N+1 queries, missing indexes, cache misses
