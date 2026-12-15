# Development Checklist

Statuses: **Not Started** · **In Progress** · **Blocked** · **Completed**. A task is Completed only once its
acceptance criteria are met and verified, not when its code exists.

## Phase 0: Backend API discovery

| ID   | Feature       | Description                                                              | Priority | Status    | Depends on | Acceptance criteria                                                            |
| ---- | ------------- | ------------------------------------------------------------------------ | -------- | --------- | ---------- | ------------------------------------------------------------------------------ |
| P0.1 | API discovery | Read OpenAPI document and backend source: endpoints, DTOs, rules, errors | High     | Completed | –          | Every endpoint and DTO documented; checked against the live `/openapi/v1.json` |
| P0.2 | Gap analysis  | Compare the brief's requirements with backend capabilities               | High     | Completed | P0.1       | Each unsupported requirement listed with a frontend decision                   |

## Phase 1: Frontend foundation

| ID    | Feature            | Description                                                                    | Priority | Status    | Depends on | Acceptance criteria                                                                   |
| ----- | ------------------ | ------------------------------------------------------------------------------ | -------- | --------- | ---------- | ------------------------------------------------------------------------------------- |
| P1.1  | Project scaffold   | Vite + React + TS project, current compatible dependencies                     | High     | Completed | P0.1       | `npm install` clean, 0 vulnerabilities; `npm run dev` serves the app                  |
| P1.2  | TypeScript         | Strict mode, `noUncheckedIndexedAccess`, `@/` path alias                       | High     | Completed | P1.1       | `npm run typecheck` passes                                                            |
| P1.3  | Lint and format    | ESLint (typescript-eslint strict, type-checked, React hooks), Prettier         | High     | Completed | P1.2       | `npm run lint` and `npm run format:check` pass                                        |
| P1.4  | Environment        | Validated `VITE_API_BASE_URL`; `.env.example`; proxy target kept out of bundle | High     | Completed | P1.1       | Invalid URL fails at startup (unit tested); `.env*` git-ignored except the example    |
| P1.5  | Dev proxy          | `/api` and `/health` proxied to the backend; 502 problem body when it's down   | High     | Completed | P1.4       | E2E: `/api/auth/me` returns the backend's 401; a dead target returns 502 problem+json |
| P1.6  | API types          | `openapi-typescript` generation and readable aliases                           | High     | Completed | P0.1       | `npm run gen:api` generates `schema.d.ts`; aliases type-check                         |
| P1.7  | API layer          | RTK Query `baseApi`, tag types, repeated-key query serializer, `toApiError`    | High     | Completed | P1.6       | Unit tests: serializer, all error kinds, Retry-After, ProblemDetails field errors     |
| P1.8  | Store              | Redux store factory with typed hooks and RTK Query listeners                   | High     | Completed | P1.7       | Used by app and tests; each test gets an isolated store                               |
| P1.9  | Theme              | MUI CSS-variables theme, light and dark schemes, design tokens                 | High     | Completed | P1.1       | Follows system setting by default; choice persisted; builds cleanly                   |
| P1.10 | Router & providers | React Router, error boundary page, 404 page, all providers                     | High     | Completed | P1.8, P1.9 | Unit + E2E: index renders, unknown route shows 404 with working link home             |
| P1.11 | Test tooling       | Vitest + RTL setup, render helpers, Playwright config (desktop + mobile)       | High     | Completed | P1.10      | 36 unit tests and 6 E2E tests pass                                                    |
| P1.12 | Production build   | Build with source maps (vendor grouping removed in P2.4)                       | Medium   | Completed | P1.11      | `npm run build` succeeds                                                              |

## Phase 2: Layout and design system

| ID   | Feature              | Description                                                                              | Priority | Status    | Depends on | Acceptance criteria                                                                                                   |
| ---- | -------------------- | ---------------------------------------------------------------------------------------- | -------- | --------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| P2.1 | App shell            | Collapsible sidebar (remembered), mobile drawer, top bar, page header, skip link         | High     | Completed | P1.10      | Unit + E2E at desktop and mobile widths; active nav state (`aria-current`); skip link focuses `<main>`; no Notes item |
| P2.2 | Theme toggle         | Light / Dark / System menu in the top bar and a selector on Settings                     | High     | Completed | P2.1       | E2E: dark mode persists across reload; `noSsr` theme reads the stored choice before first paint                       |
| P2.3 | Shared components    | StatusChip, StatCard, EmptyState, ErrorState, LoadingSkeleton, ConfirmDialog, PageHeader | High     | Completed | P2.1       | 52 new unit tests; ErrorState consumes `toApiError`; ConfirmDialog focuses Cancel for destructive actions             |
| P2.4 | Route code-splitting | Lazy-load feature pages; no catch-all vendor chunks                                      | Medium   | Completed | P2.1       | Each page builds as its own chunk; Zod moved out of the startup bundle (257 → 235 kB gzip)                            |
| P2.5 | Visual review        | Screenshots at 1440, 820 and 390 px in both schemes                                      | Medium   | Completed | P2.1–P2.3  | Dark-mode drawer overlay found in review and fixed                                                                    |

## Phase 3: Authentication

| ID   | Feature            | Description                                                                                                                                            | Priority | Status    | Depends on | Acceptance criteria                                                                                  |
| ---- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | --------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| P3.1 | Session state      | Auth slice: in-memory access token, user, `expiresAtUtc`; restored at startup via `POST /api/auth/refresh` (nothing in browser storage)                | High     | Completed | P1.8       | Unit: startup refresh 200 → signed in, 401 → signed out; logout clears state and the RTK Query cache |
| P3.2 | Authorized API     | `Authorization: Bearer` header; on 401 one shared refresh then retry; failed refresh ends the session with `returnTo`; proactive refresh before expiry | High     | Completed | P3.1       | Unit: header sent; concurrent 401s trigger one refresh; failed refresh → signed out, with `returnTo` |
| P3.3 | Login & register   | Guest-only pages, React Hook Form + Zod, server field errors, 409 and 429 handling                                                                     | High     | Completed | P3.2       | Unit + E2E against the real backend                                                                  |
| P3.4 | Route guards       | Protected shell, guest-only auth routes, return to the requested page                                                                                  | High     | Completed | P3.3       | Unit + E2E: anonymous visit redirects to login, then back after sign-in                              |
| P3.5 | User menu & logout | Top-bar avatar menu with email and Sign out (`POST /api/auth/logout`)                                                                                  | High     | Completed | P3.4       | E2E: signing out clears the session and cached data; reload stays signed out                         |
| P3.6 | Profile page       | Email from `GET /api/auth/me` (read-only: no update endpoint)                                                                                          | Medium   | Completed | P3.4       | Loading, error and data states tested                                                                |

## Phase 4: Applications and companies

Decisions: no next-interview column in the applications list (not in the list data, and an approximation would be wrong
past 100 upcoming interviews); interviews show on the application details page. Interview scheduling and the note log
come in Phase 5.

| ID    | Feature               | Description                                                                                                                                                                                                            | Priority | Status    | Depends on | Acceptance criteria                                                  |
| ----- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- | ---------- | -------------------------------------------------------------------- |
| P4.1  | Companies API         | RTK Query endpoints for list/get/create/update/delete with cache tags (company changes refresh application lists)                                                                                                      | High     | Completed | P3.2       | Unit: queries, tag invalidation                                      |
| P4.2  | List-state in the URL | Shared hook keeping page, page size, sort, search and filters in the query string (shareable, back/forward works)                                                                                                      | High     | Completed | P1.6       | Unit: parse defaults, invalid values ignored, updates reset the page |
| P4.3  | Companies list        | Server-paged, sortable grid (name, applications, recent); debounced name search, industry filter; cards on phones; empty/loading/error states                                                                          | High     | Completed | P4.1, P4.2 | Unit + E2E                                                           |
| P4.4  | Company form          | Create/edit dialog, React Hook Form + Zod mirroring API rules; duplicate name (409) shown on the name field                                                                                                            | High     | Completed | P4.1       | Unit: validation, 409 mapping                                        |
| P4.5  | Company details       | Details, its applications (`?companyId=`), edit, delete with confirmation; 409 while it still has applications explained                                                                                               | High     | Completed | P4.3, P4.4 | Unit + E2E                                                           |
| P4.6  | Applications API      | Endpoints for list/get/create/update/status/notes/delete; invalidates applications, its company and the dashboard                                                                                                      | High     | Completed | P3.2       | Unit: tag invalidation                                               |
| P4.7  | Applications list     | Server-paged grid; sort by recent, applied date, company, job title, created; filters: status (multi), company, work mode, employment type, applied date range, open only, search; cards on phones                     | High     | Completed | P4.6, P4.2 | Unit + E2E                                                           |
| P4.8  | Application form      | Create/edit pages: company picker with inline "new company", salary range, applied date (create only); closed applications can't be edited (409 explained)                                                             | High     | Completed | P4.6, P4.4 | Unit: validation, payload shape, server errors                       |
| P4.9  | Application details   | Header with status and actions; status change from `allowedNextStatuses` (note, applied date); details, salary, notes editable even when closed; status history timeline; interviews (read-only until Phase 5); delete | High     | Completed | P4.6       | Unit + E2E: create → change status → delete                          |
| P4.10 | Top-bar search        | Searches job titles and company names; opens `/applications?search=`                                                                                                                                                   | Medium   | Completed | P4.7       | Unit                                                                 |

## Phase 5: Interviews and note log

Decisions: interviews are managed on the application details page (the API nests them under applications); the
Interviews page is a read-only schedule across applications that links back to each application. "Cancel interview"
records the `Cancelled` outcome; "Delete" is offered only for entries made by mistake. One "Location or meeting link"
field, shown as a link when it is a URL. No global Notes page (no backend endpoint): the note log lives on each
application, next to its single notes field, which is relabelled "Description" to tell them apart.

| ID   | Feature               | Description                                                                                                                                                                              | Priority | Status      | Depends on | Acceptance criteria                                                                                 |
| ---- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------- | ---------- | --------------------------------------------------------------------------------------------------- |
| P5.1 | Interviews API        | Per-application schedule/update/outcome/delete; cross-application list (`from`/`to`, outcome, type) and upcoming; invalidates the application, interview lists and the dashboard         | High     | Completed   | P4.6       | Unit: query parameters, tag invalidation                                                            |
| P5.2 | Interview form        | Schedule/edit dialog: type, local date and time (sent as UTC), location or link, notes; Zod mirrors API rules; 409 (clash, wrong status) and 422 (before applied date) on the date field | High     | Completed   | P5.1       | Unit: validation, UTC payload, server error mapping                                                 |
| P5.3 | Interviews on details | Schedule (Applied/Interviewing only, explained otherwise); edit, record outcome (Passed/Failed/Cancelled + notes), delete for pending interviews on open applications; links in location | High     | Completed   | P5.2       | Unit + E2E: schedule moves Applied → Interviewing; record outcome makes it read-only                |
| P5.4 | Interviews page       | Upcoming list (next 30 days, overdue pending ones flagged) and a month calendar from range queries; outcome and type filters; view, month and filters in the URL; links to applications  | High     | Completed   | P5.1, P4.2 | Unit + E2E: interview scheduled on details appears in list and calendar; empty/loading/error states |
| P5.5 | Note log              | Timestamped notes on application details: add, edit, delete with confirmation; newest first; allowed on closed applications                                                              | High     | Completed   | P4.6       | Unit + E2E: add → edit → delete                                                                     |
| P5.6 | Phase review          | Lint, typecheck, unit + E2E green; visual check at 1440 and 390 px in both schemes; README and status updated                                                                            | Medium   | In Progress | P5.1–P5.5  | All checks pass                                                                                     |

## Later phases

Phases 6–8 (dashboard, QA, production) are broken into tasks when each phase starts. Open decisions that block them
are listed in the API spec, §10.
