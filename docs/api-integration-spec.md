# API Integration Specification — Job Application Tracker

Phase 0 deliverable. Written from two sources that agree with each other:

1. The live OpenAPI document, `GET http://localhost:5037/openapi/v1.json` (OpenAPI 3.0.1), saved as
   [`openapi.v1.json`](./openapi.v1.json).
2. The backend source in `D:\Personal Projects\JobTracker` (controllers, DTOs, FluentValidation validators,
   domain rules, `GlobalExceptionHandler`).

> The backend targets **.NET 9** (`net9.0`), not .NET 8, and uses `Microsoft.AspNetCore.OpenApi`, so the document
> is served at `/openapi/v1.json` and Swagger UI at `/swagger`. The Swashbuckle path
> `/swagger/v1/swagger.json` does not exist.
>
> `D:\Personal Projects\JobTracker API` is a separate, older template project and is not the backend.

---

## 1. Conventions

| Topic                                             | Contract                                                                                                         |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Base path                                         | `/api/...` on `http://localhost:5037`                                                                            |
| JSON casing                                       | camelCase properties                                                                                             |
| Enums                                             | Sent and returned as **strings** (`JsonStringEnumConverter`)                                                     |
| IDs                                               | GUID strings                                                                                                     |
| `DateTime` fields (`*Utc`)                        | ISO-8601 UTC, e.g. `2026-12-14T01:24:26.123Z`. Inputs without an offset are treated as UTC                       |
| `DateOnly` fields (`appliedOn`, `appliedFrom/To`) | `yyyy-MM-dd`                                                                                                     |
| Query binding                                     | Case-insensitive names. **Arrays are repeated params**: `?status=Applied&status=Interviewing` (not comma-joined) |
| Paging                                            | `page` (≥1, default 1), `pageSize` (1–100, default 20)                                                           |
| Paged response                                    | `{ items, page, pageSize, totalCount, totalPages, hasNextPage, hasPreviousPage }`                                |
| Errors                                            | RFC 7807 `application/problem+json` (see §7)                                                                     |
| Data scope                                        | Every query is scoped to the token's user. Another user's resource returns **404**, never 403                    |

---

## 2. Authentication

Backend branch `feature/httponly-cookie-auth` (JobTracker repo) adds refresh tokens. Everything below assumes it.

| Method | Path                 | Auth                                | Body              | Success                                         |
| ------ | -------------------- | ----------------------------------- | ----------------- | ----------------------------------------------- |
| POST   | `/api/auth/register` | anonymous, rate-limited             | `RegisterRequest` | **201** `AuthResponse` + refresh cookie         |
| POST   | `/api/auth/login`    | anonymous, rate-limited             | `LoginRequest`    | **200** `AuthResponse` + refresh cookie         |
| POST   | `/api/auth/refresh`  | refresh cookie + `X-Requested-With` | –                 | **200** `AuthResponse` + rotated refresh cookie |
| POST   | `/api/auth/logout`   | anonymous (uses the cookie if sent) | –                 | **204**, cookie cleared                         |
| GET    | `/api/auth/me`       | bearer                              | –                 | **200** `UserDto`                               |

```ts
RegisterRequest = { email: string; password: string }
LoginRequest    = { email: string; password: string }
AuthResponse    = { accessToken: string; tokenType: string; expiresAtUtc: string; user: UserDto }
UserDto         = { id: string; email: string }
```

**Behaviour confirmed from source and tests**

- Access token: JWT HS256, lifetime **15 minutes** (`Jwt:AccessTokenLifetimeMinutes`), 30 s clock skew. Claims:
  `sub` (user id), `email`, `jti`. Sent as `Authorization: Bearer <accessToken>`. The data API **only** accepts
  the bearer header; it never reads a cookie.
- Refresh token: cookie `jobtracker_refresh`, HttpOnly, SameSite=Strict, `Path=/api/auth`, Secure (not in
  Development over http), 14 days. Stored server-side as a SHA-256 hash in PostgreSQL.
- `refresh` needs the cookie **and** an `X-Requested-With` header (any value). Without the header: 401 and the cookie
  is kept. With a rejected token (unknown, expired, revoked, reused): 401 `ProblemDetails` ("Your session has
  expired. Please sign in again.") and the cookie is cleared. Not rate-limited.
- Rotation: each refresh token works once. Reusing a rotated token within 10 s just fails (concurrent tabs); later
  reuse revokes the whole sign-in session. Of concurrent refreshes with one token, exactly one gets 200.
- `logout` revokes the session and clears the cookie; 204 even without a cookie. The access token stays valid until
  it expires (≤ 15 min), so the client must drop it.
- Every endpoint except register, login, refresh, logout, health checks and the OpenAPI document requires a token.
- Password: 8–128 chars, at least one digit, one lowercase and one uppercase letter; symbols not required. Email max 256. Identity errors come back under the `password` (or `email`) key of a 400 validation problem.
- Duplicate email on register → **409**.
- Lockout: 5 failed logins in a row → account locked for 5 minutes (login returns 401).
- Rate limit: register + login share **10 requests/minute per IP** → **429** with `Retry-After` header. Set
  `RateLimiting__AuthRequestsPerMinute=0` on a test backend so E2E runs aren't throttled.

**Frontend session strategy (decided)**

- The access token lives **in memory only** (Redux state), never in `localStorage` or `sessionStorage`. The refresh
  token is never visible to JavaScript.
- Startup: call `POST /api/auth/refresh`. 200 → signed in; 401 → signed out. A reload or a new tab restores the
  session this way.
- Requests send `Authorization: Bearer`. On a 401 from a protected endpoint, refresh once (a single shared refresh
  for all requests in flight, so tokens are not reused), then retry; if the refresh fails, clear the session and
  redirect to `/login?returnTo=…`. Also refresh shortly before `expiresAtUtc`.
- Logout: `POST /api/auth/logout`, then clear the in-memory session and the RTK Query cache.
- All auth requests use same-origin URLs (the Vite proxy in development, one Caddy host in production) so the cookie
  is first-party; `fetch` sends it by default for same-origin requests (`credentials: 'same-origin'`).
- Residual risk, stated plainly: XSS can still call the API as the user while the page is open, but cannot steal the
  refresh token and keep using it later. Mitigations: no `dangerouslySetInnerHTML`, a strict CSP in production.
  Passwords are never stored.

------ | -------------------- | ----------------------- | ----------------- | ---------------------- |
| POST | `/api/auth/register` | anonymous, rate-limited | `RegisterRequest` | **201** `AuthResponse` |
| POST | `/api/auth/login` | anonymous, rate-limited | `LoginRequest` | **200** `AuthResponse` |
| GET | `/api/auth/me` | bearer | – | **200** `UserDto` |

```ts
RegisterRequest = { email: string; password: string }
LoginRequest    = { email: string; password: string }
AuthResponse    = { accessToken: string; tokenType: string; expiresAtUtc: string; user: UserDto }
UserDto         = { id: string; email: string }
```

**Behaviour confirmed from source**

- JWT HS256, lifetime **60 minutes** (`Jwt:AccessTokenLifetimeMinutes`), 30 s clock skew. Claims: `sub` (user id),
  `email`, `jti`.
- Sent as `Authorization: Bearer <accessToken>`. **No cookies are issued.** Identity cookie auth is not registered.
- **No refresh token, no logout endpoint, no revocation.** Logging out happens only on the client. A token stays valid
  until `expiresAtUtc` (README: "log in again when a token expires").
- Every endpoint except register, login, health checks and the OpenAPI document requires a token (fallback policy).
- Password: 8–128 chars, at least one digit, one lowercase and one uppercase letter; symbols not required. Email max 256. Identity errors come back under the `password` (or `email`) key of a 400 validation problem.
- Duplicate email on register → **409**.
- Lockout: 5 failed logins in a row → account locked for 5 minutes (login returns 401).
- Rate limit: register + login share **10 requests/minute per IP** → **429** with `Retry-After` header. Set
  `RateLimiting__AuthRequestsPerMinute=0` on a test backend so E2E runs aren't throttled.

**Frontend token strategy (proposed)**

The backend supports bearer tokens only, so an HttpOnly cookie strategy is impossible without backend changes. The
plan:

- Keep the token in Redux state, mirrored to **`sessionStorage`** so a page reload within the tab keeps the session.
  A new tab or a closed browser requires signing in again.
- On startup, restore the token only if `expiresAtUtc` is in the future, then confirm it with `GET /api/auth/me`.
- Schedule an automatic sign-out at `expiresAtUtc`. Any 401 from a protected endpoint clears the session and
  redirects to `/login?returnTo=…`.
- Trade-off, stated plainly: any script running on the page (XSS) can read `sessionStorage`, just as it can read
  `localStorage`. Neither is secure against XSS. `sessionStorage` only narrows the exposure window (per tab, cleared
  on close). Mitigations: no `dangerouslySetInnerHTML`, a strict CSP in production, and the short 60-minute token
  lifetime. Passwords are never stored.

---

## 3. Companies

| Method | Path                  | Query / Body                                                                                                          | Success                       | Errors                                       |
| ------ | --------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------- |
| GET    | `/api/companies`      | `search`, `industry`, `sort` (`Name`\|`ApplicationCount`\|`Recent`), `descending` (default false), `page`, `pageSize` | 200 `PagedResult<CompanyDto>` | 400                                          |
| GET    | `/api/companies/{id}` | –                                                                                                                     | 200 `CompanyDto`              | 404                                          |
| POST   | `/api/companies`      | `CreateCompanyRequest`                                                                                                | 201 `CompanyDto`              | 400, 409 duplicate name                      |
| PUT    | `/api/companies/{id}` | `UpdateCompanyRequest`                                                                                                | 200 `CompanyDto`              | 400, 404, 409                                |
| DELETE | `/api/companies/{id}` | –                                                                                                                     | 204                           | 404, **409 while it still has applications** |

```ts
CompanyDto = {
  id: string; name: string; website: string | null; industry: string | null; location: string | null;
  notes: string | null; applicationCount: number; createdAtUtc: string; updatedAtUtc: string | null;
}
CreateCompanyRequest = UpdateCompanyRequest = {
  name: string; website?: string | null; industry?: string | null; location?: string | null; notes?: string | null;
}
```

Validation: `name` required, ≤200, unique per user (case-insensitive). `website` ≤2048 and an absolute http/https
URL. `industry` ≤100. `location` ≤200. `notes` ≤4000. `search` matches the name only, case-insensitively.

Related applications for a company: `GET /api/applications?companyId={id}`.

---

## 4. Job applications

| Method | Path                                    | Success                                                        | Errors                                                 |
| ------ | --------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------ |
| GET    | `/api/applications`                     | 200 `PagedResult<JobApplicationSummaryDto>`                    | 400                                                    |
| GET    | `/api/applications/{id}`                | 200 `JobApplicationDto` (includes interviews + status history) | 404                                                    |
| POST   | `/api/applications`                     | 201 `JobApplicationDto`                                        | 400 (unknown company → 400 under `companyId`)          |
| PUT    | `/api/applications/{id}`                | 200 `JobApplicationDto`                                        | 400, 404, **409 if closed**, 422                       |
| PUT    | `/api/applications/{id}/notes`          | 200 `JobApplicationDto` (allowed on closed apps)               | 400, 404                                               |
| POST   | `/api/applications/{id}/status`         | 200 `JobApplicationDto`                                        | 400, 404, **409 transition not allowed / concurrency** |
| GET    | `/api/applications/{id}/status-history` | 200 `StatusChangeDto[]` (oldest first)                         | 404                                                    |
| DELETE | `/api/applications/{id}`                | 204 (cascades interviews, history, notes)                      | 404                                                    |

**List query**

| Param                      | Type                                                                        | Notes                                                                 |
| -------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `status`                   | `ApplicationStatus[]`                                                       | repeat for several                                                    |
| `companyId`                | uuid                                                                        |                                                                       |
| `workMode`                 | `WorkMode`                                                                  |                                                                       |
| `employmentType`           | `EmploymentType`                                                            |                                                                       |
| `appliedFrom`, `appliedTo` | `yyyy-MM-dd`                                                                | inclusive. Setting either **excludes never-applied (Wishlist) items** |
| `search`                   | string ≤200                                                                 | contains-match on job title **or** company name                       |
| `openOnly`                 | bool, default false                                                         |                                                                       |
| `sort`                     | `Recent` (default) \| `AppliedOn` \| `Company` \| `JobTitle` \| `CreatedAt` | no sort by status or location                                         |
| `descending`               | bool, **default true**                                                      |                                                                       |
| `page`, `pageSize`         |                                                                             |                                                                       |

```ts
JobApplicationSummaryDto = {
  id: string; company: CompanyRefDto; jobTitle: string; location: string | null;
  workMode: WorkMode; employmentType: EmploymentType; status: ApplicationStatus;
  appliedOn: string | null; closedAtUtc: string | null; createdAtUtc: string; updatedAtUtc: string | null;
}
JobApplicationDto = Omit<JobApplicationSummaryDto, never> & {
  jobUrl: string | null; salary: SalaryDto | null; notes: string | null; isClosed: boolean;
  allowedNextStatuses: ApplicationStatus[]; interviews: InterviewDto[]; statusHistory: StatusChangeDto[];
}
CompanyRefDto   = { id: string; name: string }
SalaryDto       = { min: number | null; max: number | null; currency?: string /* default "AUD" */ }
StatusChangeDto = { id: string; fromStatus: ApplicationStatus | null; toStatus: ApplicationStatus; changedAtUtc: string; note: string | null }

CreateJobApplicationRequest = {
  companyId: string; jobTitle: string; jobUrl?: string | null; location?: string | null;
  workMode?: WorkMode; employmentType?: EmploymentType; salary?: SalaryDto | null; notes?: string | null;
  appliedOn?: string | null;   // set → created as Applied; omitted → Wishlist
}
UpdateJobApplicationRequest = Omit<CreateJobApplicationRequest, 'appliedOn'>   // full replace (PUT)
ChangeStatusRequest = { status: ApplicationStatus; note?: string | null; appliedOn?: string | null /* only for → Applied */ }
UpdateNotesRequest  = { notes: string | null }
```

Validation: `jobTitle` required, ≤200. `jobUrl` ≤2048, http/https. `location` ≤200. `notes` ≤4000. Salary needs `min`
or `max`, both ≥0, at most 12 digits with 2 decimals, `max ≥ min`, and `currency` matching `^[A-Za-z]{3}$`.
`appliedOn` can't be in the future (tomorrow UTC is tolerated for timezones).

**Status workflow (enforced by the server, which also returns `allowedNextStatuses`)**

```
Wishlist     → Applied, Withdrawn
Applied      → Interviewing, Offer, Rejected, Withdrawn
Interviewing → Offer, Rejected, Withdrawn
Offer        → Accepted, Declined, Rejected
Accepted | Declined | Rejected | Withdrawn → (closed, terminal)
```

- Moving to a terminal status sets `closedAtUtc` and cancels every pending interview.
- A closed application can't be edited (PUT returns 409). Only its notes field and note log stay editable.
- Scheduling the first interview on an `Applied` application moves it to `Interviewing` automatically.
- The UI builds the status menu from `allowedNextStatuses` and never hard-codes transitions.

---

## 5. Interviews

**Per application** (management)

| Method | Path                                                | Body                            | Success                               | Errors                                                                                                                          |
| ------ | --------------------------------------------------- | ------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/applications/{appId}/interviews`              | –                               | 200 `InterviewDto[]` (earliest first) | 404                                                                                                                             |
| GET    | `/api/applications/{appId}/interviews/{id}`         | –                               | 200 `InterviewDto`                    | 404                                                                                                                             |
| POST   | `/api/applications/{appId}/interviews`              | `ScheduleInterviewRequest`      | 201 `InterviewDto`                    | 400, 404, **409** (app not Applied/Interviewing, or another pending interview in the same minute), **422** (before `appliedOn`) |
| PUT    | `/api/applications/{appId}/interviews/{id}`         | `UpdateInterviewRequest`        | 200                                   | 400, 404, 409 (not pending / app closed / clash), 422                                                                           |
| POST   | `/api/applications/{appId}/interviews/{id}/outcome` | `RecordInterviewOutcomeRequest` | 200                                   | 400, 404, 409 (already recorded)                                                                                                |
| DELETE | `/api/applications/{appId}/interviews/{id}`         | –                               | 204                                   | 404, 409 (app closed)                                                                                                           |

**Across applications** (read-only schedule)

| Method | Path                       | Query                                                                                                                                                 | Success                                                         |
| ------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| GET    | `/api/interviews`          | `from` (incl.), `to` (excl.) as UTC date-times, `outcome[]`, `type[]`, `applicationId`, `companyId`, `descending` (default false), `page`, `pageSize` | 200 `PagedResult<InterviewListItemDto>`                         |
| GET    | `/api/interviews/upcoming` | `days` (1–365, default 14), `page`, `pageSize`                                                                                                        | 200 `PagedResult<InterviewListItemDto>`: pending only, from now |

```ts
InterviewDto = { id: string; type: InterviewType; scheduledAtUtc: string; location: string | null; notes: string | null; outcome: InterviewOutcome }
InterviewListItemDto = {
  id: string; applicationId: string; jobTitle: string; company: CompanyRefDto; applicationStatus: ApplicationStatus;
  type: InterviewType; scheduledAtUtc: string; location: string | null; outcome: InterviewOutcome;
}   // no `notes` here: fetch InterviewDto for the details drawer
ScheduleInterviewRequest = UpdateInterviewRequest = { type: InterviewType; scheduledAtUtc: string; location?: string | null; notes?: string | null }
RecordInterviewOutcomeRequest = { outcome: 'Passed' | 'Failed' | 'Cancelled'; notes?: string | null }  // notes null → keep existing
```

- "Cancel interview" means recording the outcome `Cancelled`. "Delete" is for entries made by mistake.
- An outcome can be set once. After that the interview is read-only.
- `location` ≤300 (holds a room address or a meeting link). `notes` ≤4000.
- Times: the form collects local date and time, and the frontend sends `toISOString()` (UTC with `Z`).

---

## 6. Notes (timestamped note log)

| Method | Path                                   | Body          | Success                                   |
| ------ | -------------------------------------- | ------------- | ----------------------------------------- |
| GET    | `/api/applications/{appId}/notes`      | –             | 200 `ApplicationNoteDto[]` (newest first) |
| GET    | `/api/applications/{appId}/notes/{id}` | –             | 200                                       |
| POST   | `/api/applications/{appId}/notes`      | `{ content }` | 201                                       |
| PUT    | `/api/applications/{appId}/notes/{id}` | `{ content }` | 200                                       |
| DELETE | `/api/applications/{appId}/notes/{id}` | –             | 204                                       |

```ts
ApplicationNoteDto = { id: string; content: string; createdAtUtc: string; updatedAtUtc: string | null }
```

`content` is required, ≤4000. Notes are allowed on closed applications too. This log is separate from the
application's single `notes` text field (`PUT /api/applications/{id}/notes`).

---

## 7. Dashboard

`GET /api/dashboard?months=6&nextInterviews=5` (`months` ≤24, `nextInterviews` ≤20) → `DashboardDto`

```ts
DashboardDto = {
  generatedAtUtc: string;
  totals: { total; open; closed; appliedLast7Days; appliedLast30Days };              // numbers
  byStatus: { status: ApplicationStatus; count: number }[];                          // every status, workflow order
  conversion: { applied; responded; reachedInterview; reachedOffer; accepted;
                responseRate: number | null; interviewRate: number | null; offerRate: number | null }; // 0–1
  interviews: { total; pending; passed; failed; cancelled; overdue; upcomingNext7Days };
  appliedByMonth: { year: number; month: number; count: number }[];                  // ends with current month
  nextInterviews: InterviewListItemDto[];                                            // pending, next 30 days
}
```

---

## 8. Error contract

| Status  | When                                                                                   | Body                                                                                                                              | Frontend handling                                                                               |
| ------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 400     | Validation (FluentValidation, Identity, model binding)                                 | `ValidationProblemDetails`: `errors: Record<string, string[]>`, keys camelCase paths such as `jobTitle`, `salary.min`, `password` | Map keys onto React Hook Form fields with `setError`. Show unmatched keys in a form-level alert |
| 401     | Missing, expired or invalid token; bad login                                           | `ProblemDetails` (`WWW-Authenticate: Bearer`)                                                                                     | On login: show "Invalid email or password". Elsewhere: clear the session and redirect to login  |
| 403     | Not emitted (no roles; ownership is enforced as 404)                                   | –                                                                                                                                 | Generic "not permitted" fallback only                                                           |
| 404     | Missing or not owned                                                                   | `ProblemDetails.detail`                                                                                                           | Not-found state on detail pages                                                                 |
| 409     | Duplicate, invalid status transition, closed application, interview clash, concurrency | `ProblemDetails.detail` (human-readable)                                                                                          | Toast with `detail`, then refetch                                                               |
| 422     | Domain rule (e.g. interview before applied date)                                       | `ProblemDetails.detail`                                                                                                           | Inline form error                                                                               |
| 429     | Auth rate limit                                                                        | `ProblemDetails`, `Retry-After`                                                                                                   | "Too many attempts, try again in N s"                                                           |
| 500     | Unhandled                                                                              | `ProblemDetails`                                                                                                                  | Generic error state with retry                                                                  |
| network | API down or CORS                                                                       | – (`FETCH_ERROR`)                                                                                                                 | "Can't reach the server" state with retry                                                       |

---

## 9. CORS and environments

**Finding:** the API registers **no CORS policy**. A preflight `OPTIONS` from `http://localhost:5173` returns
`401` without `Access-Control-Allow-*` headers, so a browser on a different origin can't call it.

**Plan, without changing the backend**

- **Development:** the Vite dev server proxies `/api` → `http://localhost:5037`. The browser sees one origin, so CORS
  doesn't apply. `VITE_API_BASE_URL` stays empty (relative `/api`) in dev, and the proxy target comes from
  `API_PROXY_TARGET=http://localhost:5037` (no `VITE_` prefix, so it is never bundled into client code).
- **Production, option A (no backend change):** serve the built frontend from the same origin as the API, e.g. a
  second route in the existing Caddyfile (`handle /api/* → api:8080`, everything else → static `dist/`).
- **Production, option B (backend change, needs your approval):** add a named CORS policy listing the frontend
  origin, with `app.UseCors()` placed **before** `UseAuthentication`, so preflight requests are answered before the
  fallback auth policy rejects them. Then set `VITE_API_BASE_URL=https://api.example.com`.

---

## 10. Requirements vs. backend capabilities (gap analysis)

| Requirement                                                                                      | Backend support                                                                                     | Frontend decision                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Statuses Wishlist, Applied, **Screening**, Interview, **Assessment**, Offer, Rejected, Withdrawn | Actual: Wishlist, Applied, **Interviewing**, Offer, **Accepted**, **Declined**, Rejected, Withdrawn | Use the backend's 8 values. No Screening or Assessment                                                                                                               |
| Job **description**                                                                              | ✗ No field. Only `notes` (free text, 4000)                                                          | Show and edit `notes` as "Notes / description"                                                                                                                       |
| Applications list: **next interview date**                                                       | ✗ Not in the summary DTO                                                                            | Option: one call to `/api/interviews/upcoming?days=365&pageSize=100`, merged by `applicationId` (approximate past 100). Otherwise omit the column                    |
| Application **history**                                                                          | ✓ `statusHistory`                                                                                   | Timeline                                                                                                                                                             |
| Company **description**                                                                          | ✗ Only `notes`                                                                                      | Label it "Notes"                                                                                                                                                     |
| Company related applications                                                                     | ✓ `?companyId=`                                                                                     | ✓                                                                                                                                                                    |
| Interview **meeting URL**                                                                        | ✗ Only `location` (≤300)                                                                            | One "Location or meeting link" field, auto-linked when it is a URL                                                                                                   |
| Interview **feedback / result**                                                                  | Partly: `outcome` (Pending/Passed/Failed/Cancelled) + `notes`                                       | Outcome dialog with notes                                                                                                                                            |
| Interview calendar view                                                                          | ✓ `/api/interviews?from&to`                                                                         | Month view built from range queries                                                                                                                                  |
| **Global Notes page** (all notes)                                                                | ✗ Notes exist only per application                                                                  | Notes managed on application details. A cross-application page would need N+1 requests: **recommend dropping the "Notes" nav item, or approving a backend endpoint** |
| **Profile**: edit personal info                                                                  | ✗ User has only `id` and `email`; no update endpoint                                                | Read-only profile (email, plus session expiry)                                                                                                                       |
| **Change password**                                                                              | ✗                                                                                                   | Not shown                                                                                                                                                            |
| User preferences                                                                                 | ✗                                                                                                   | Theme preference only, stored client-side                                                                                                                            |
| **Notifications**                                                                                | ✗                                                                                                   | No bell icon. The dashboard shows `overdue` interviews instead                                                                                                       |
| Global search                                                                                    | Partly: application search covers job title and company name                                        | Top-bar search navigates to `/applications?search=`                                                                                                                  |
| Dashboard summary cards                                                                          | ✓ total, applied, interviews, offers, rejected, upcoming                                            | ✓                                                                                                                                                                    |
| Charts: by status, monthly trend, interview/offer stats                                          | ✓                                                                                                   | ✓                                                                                                                                                                    |
| Chart: **Application Activity**                                                                  | Partly: `appliedLast7Days`/`appliedLast30Days` only; no daily series                                | Replace with a conversion-funnel chart (applied → responded → interview → offer → accepted)                                                                          |
| **Recent Activities** feed                                                                       | ✗ No cross-application activity endpoint                                                            | Use "Recently updated applications" (`sort=Recent`) instead, or approve a backend endpoint                                                                           |
| Data grid sort on status or location                                                             | ✗ Sort supports Recent, AppliedOn, Company, JobTitle, CreatedAt only                                | Only those columns are sortable                                                                                                                                      |
| Refresh tokens / server logout                                                                   | ✓ (backend branch `feature/httponly-cookie-auth`)                                                   | Silent refresh, server logout (§2)                                                                                                                                   |
| HttpOnly cookie auth                                                                             | ✓ refresh token only; the access token stays a bearer token                                         | Access token in memory (§2)                                                                                                                                          |
| CORS                                                                                             | ✗                                                                                                   | Vite proxy now. Production per §9                                                                                                                                    |

---

## 11. Type generation

Generate `src/services/api/schema.d.ts` from `/openapi/v1.json` with **openapi-typescript** (an `npm run gen:api`
script), and export readable aliases (`type CompanyDto = components['schemas']['CompanyDto']`). Known quirks to
handle in the aliases:

- `EmploymentType2`, `WorkMode2` and `SalaryDto2` are duplicate schemas produced by default parameter values; they
  are identical.
- `SalaryDto` lists `min` and `max` as required but nullable. Send `null`, not `undefined`.
- Query-parameter names appear PascalCase (`Status`, `PageSize`). Binding is case-insensitive, so the client sends
  camelCase.
