# Job Application Tracker: Frontend

A React + TypeScript single-page app for managing a job search: applications, companies, interviews, notes and
progress statistics. It is the client for the
JobTracker API, an ASP.NET Core (.NET 9) Clean Architecture backend, and lives in its own repository.

> **Status:** Phases 1–5 (foundation, app shell and design system, authentication, applications and companies, interviews and note log) are complete. See [`docs/checklist.md`](docs/checklist.md) for progress and
> [`docs/api-integration-spec.md`](docs/api-integration-spec.md) for the backend contract this app is built against.

## Tech stack

| Area          | Choice                                                                  |
| ------------- | ----------------------------------------------------------------------- |
| Core          | React 19, TypeScript 6 (strict), Vite 8                                 |
| UI            | Material UI 9 (+ Data Grid, Date Pickers), Emotion, Inter, Lucide icons |
| State & data  | Redux Toolkit, RTK Query                                                |
| Routing       | React Router 8                                                          |
| Forms         | React Hook Form, Zod, @hookform/resolvers                               |
| Charts, dates | Recharts, date-fns                                                      |
| Feedback      | Notistack                                                               |
| Testing       | Vitest, React Testing Library, Playwright                               |
| Quality       | ESLint (typescript-eslint strict, type-checked), Prettier               |
| API types     | Generated from the backend's OpenAPI document with `openapi-typescript` |

TypeScript is pinned to 6.0 rather than 7.x because typescript-eslint (needed for type-aware linting) supports
TypeScript below 6.1 only.

## Getting started

Prerequisites: Node.js 22+, and the backend running locally.

```bash
# 1. Start the backend (in the JobTracker repository, branch feature/httponly-cookie-auth or later);
#    serves http://localhost:5037
dotnet run --project src/JobTracker.API

# 2. In this repository
npm install
cp .env.example .env.local   # optional: defaults already work for local development
npm run dev                  # http://localhost:5173
```

Open the app, create an account, and you land on the dashboard. Settings shows whether the app can reach the API.

## Configuration

| Variable            | Used by          | Default                 | Purpose                                                                |
| ------------------- | ---------------- | ----------------------- | ---------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | the browser app  | _(empty: same origin)_  | API origin. Leave empty in development and for same-origin deployments |
| `API_PROXY_TARGET`  | Vite dev/preview | `http://localhost:5037` | Where the dev server forwards `/api` and `/health`                     |

Every `VITE_*` value is compiled into the JavaScript bundle and is public. Never put secrets in it.

### Why a proxy (CORS)

The backend has no CORS policy, so a page on `http://localhost:5173` can't call `http://localhost:5037` directly:
the browser blocks it. In development the Vite server proxies `/api` and `/health` to the backend, so the browser
only ever talks to one origin. If the backend is down, the proxy answers `502` with a problem body, and the app shows
"Service unavailable" rather than a generic error.

For production, choose one of these:

1. **Same origin (recommended; needed for the refresh cookie):** serve `dist/` and the API from the same domain, for example by adding the
   static site to the backend's Caddy configuration and routing `/api/*` and `/health/*` to the API. Leave
   `VITE_API_BASE_URL` empty.
2. **Separate origins:** add a CORS policy to the backend that allows the frontend's origin, with `UseCors()`
   placed before authentication so preflight requests aren't rejected with 401. Then build with
   `VITE_API_BASE_URL=https://api.your-domain.com`. The refresh cookie is `SameSite=Strict`, so this only works
   when both are on the same site (e.g. `app.example.com` and `api.example.com`) and the API allows credentials.

### Deploying to Vercel

[`vercel.json`](vercel.json) uses option 1 on Vercel: it builds with Vite and rewrites `/api/*` and `/health/*` to the
API on Render (`https://jobtracker-api-87yd.onrender.com`), so the browser sees one origin. Every other path serves
`index.html` for client-side routing. Import the repository in Vercel and leave `VITE_API_BASE_URL` unset. If the
Render service has a different host name, change both rewrite destinations. The backend README's "Free hosting"
section covers the Render and Neon side.

The free Render instance sleeps after 15 minutes idle, so the first request after a pause can take about a minute.

## Scripts

| Script                                      | What it does                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                               | Dev server with hot reload and the API proxy                           |
| `npm run build`                             | Type-check and build to `dist/`                                        |
| `npm run preview`                           | Serve the production build locally (with the same proxy)               |
| `npm run typecheck`                         | TypeScript project check                                               |
| `npm run lint` / `lint:fix`                 | ESLint                                                                 |
| `npm run format` / `format:check`           | Prettier                                                               |
| `npm test` / `test:watch` / `test:coverage` | Unit and component tests (Vitest)                                      |
| `npm run test:e2e`                          | End-to-end tests (Playwright) against the running backend              |
| `npm run gen:api` / `gen:api:live`          | Regenerate API types from `docs/openapi.v1.json`, or from the live API |

## Project structure

```
src/
  app/            store, typed hooks, router, providers
  components/     shared UI by role: layout/ (app shell), common/, feedback/ (states, dialogs), data-display/
  config/         app constants and validated environment configuration
  features/       one folder per feature (dashboard, applications, companies, …), each with
                  api/, components/, pages/, schemas/, types/ as it needs them
  hooks/          reusable hooks
  routes/         route paths and app-level pages (not found, error boundary)
  services/api/   RTK Query base API, error normalization, query serialization, generated types
  services/auth/  session state, shared token refresh, startup restore, cross-tab sync
  test/           test setup, render helpers, viewport-aware matchMedia
  theme/          design tokens, status tones, the MUI theme (light and dark)
  utils/          formatting, enum labels, accessibility helpers
e2e/              Playwright tests
docs/             API integration spec, OpenAPI snapshot, development checklist
```

Feature folders are created when a feature is built, not as empty placeholders. Until then, a navigation
destination shows a page that says which phase builds it, with no inert buttons.

## Design system

- **Theme** (`src/theme/`): one indigo accent, neutral surfaces, 6–8 px radii, Inter. Light and dark schemes as CSS
  variables, following the system setting until the user chooses. The choice is stored in `localStorage` and
  switching it re-renders nothing.
- **Status tones** (`src/theme/tones.ts`): seven semantic tones for chips (and later charts), with text that passes
  WCAG AA in both schemes. Every chip also shows a text label, so colour is never the only signal.
- **Enum labels** (`src/utils/enumLabels.ts`): complete maps over the generated enum types, so a new backend value
  is a compile error until it has a label and tone.
- **Layout**: permanent, collapsible sidebar from 900 px, a drawer below that; a skip link, `aria-current` on the
  active link, and a page title that follows the route. There is no Notes item: notes live on each application,
  because the backend has no endpoint that lists them all.
- **States**: `LoadingSkeleton`, `EmptyState` and `ErrorState` (which takes any API error), so no request leaves a
  blank screen; `ConfirmDialog` for destructive actions.

## Architecture notes

- **Authentication: access token in memory, refresh token in an HttpOnly cookie.** Sign-in returns a 15-minute
  access token, which lives only in Redux state (never in `localStorage` or `sessionStorage`), and the API sets a
  refresh cookie that JavaScript can't read. On load, `POST /api/auth/refresh` restores the session from the cookie.
  Requests send `Authorization: Bearer`; a 401 triggers one shared refresh and a retry, and the token is also renewed
  a minute before it expires. When the session can't be renewed, the cache is cleared and protected pages redirect to
  `/login?returnTo=…` (same-app paths only). Sign-out revokes the session on the server, and other tabs follow via
  `BroadcastChannel`. Residual risk, plainly: script injected into the page (XSS) could act as the user while the page
  is open, but can't take the refresh token away to use later.

- **Server state lives in RTK Query, not slices.** One `baseApi` (`src/services/api/baseApi.ts`). Each feature
  injects its endpoints from its own `api/` folder. Cache tags (`Application`, `Company`, `Interview`, `Note`,
  `Dashboard`, …) let mutations refresh every affected list, detail view and the dashboard.
- **Types come from the backend.** `schema.d.ts` is generated from the OpenAPI document, and `apiTypes.ts` gives the
  DTOs readable names. After a backend change, `npm run gen:api:live` turns contract drift into type errors.
- **One error shape.** `toApiError()` turns any RTK Query error (ASP.NET Core `ProblemDetails`, validation errors,
  network failures, 429 `Retry-After`) into one `ApiError` with a `kind`, a user-facing message and field errors
  that forms can attach to inputs.
- **List state lives in the URL.** Paging, sorting, search and filters on the applications, companies and interviews lists are
  read from and written to the query string (`useListParams` with typed codecs in `src/utils/listParams.ts`), so a
  filtered list can be bookmarked, shared, reloaded and navigated with back/forward. Invalid values fall back to the
  defaults; any change other than paging returns to page 1.
- **Forms mirror the API's rules.** Zod schemas repeat the backend validators (lengths, URLs, salary range and
  precision, no future applied date) for instant feedback; server validation errors still land on the matching
  fields, including nested keys such as `salary.min`. Forms with unsaved changes ask before you navigate away.
- **Query strings follow ASP.NET Core binding.** Arrays are sent as repeated keys (`status=A&status=B`), and empty
  values are left out so backend defaults apply.
- **Code splitting.** Every page is a lazy route, and there are no catch-all vendor chunks, so page-only libraries
  (charts, data grid) download only with their pages. The startup bundle (~260 kB gzip) is the React, MUI, Router
  and Redux baseline. Form libraries (React Hook Form, Zod) load with the first form. The build warns past 900 kB, which would mean a page-only library leaked into it.

## Testing

- **Unit and component tests** (`npm test`): Vitest + Testing Library in jsdom, rendered through the real app
  providers. API calls are tested by stubbing `fetch`, so the real RTK Query and error-handling code runs.
- **End-to-end tests** (`npm run test:e2e`): Playwright, desktop Chromium plus a mobile viewport, against the
  real backend through the dev proxy. Run them against a disposable test database. Each test registers its own user, so
  start the backend with `RateLimiting__AuthRequestsPerMinute=0`: register and login are otherwise limited to 10
  requests a minute per IP. First run: `npx playwright install chromium`.
