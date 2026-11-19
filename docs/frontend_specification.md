# Placement Analytics Frontend Specification

## 1. Purpose

This document defines the proposed React frontend for the Engineering
Placement Analytics project: its pages, routes, page components, shared
components, data behavior, visual conventions, technology choices, and
deployment expectations.

The frontend is an analytics and record-review interface for placement teams
and academic/program leaders. It presents recorded aggregate outcomes and
supports reviewing individual placement records. Group comparisons are
descriptive; they do not establish causes or predict an individual student's
outcome.

## 2. Current system and integration boundary

The repository currently has a FastAPI backend in `backend/main.py`, Pydantic
response schemas in `backend/schemas.py`, and database connection
configuration in `backend/database.py`. The API reads from the configured
MySQL `placement` table.

The project also has two CSV files under `data/raw/`, analysis notebooks under
`python/`, separate manual SQL scripts under `sql/`, and a Power BI file under
`powerbi/`. These are not automatically synchronized with the API. In
particular:

- The API does not read the CSV files or select a data source.
- The 2026 CSV is synthetic and must not be presented as observed institutional
  outcomes.
- The database's actual schema, contents, constraints, and provenance must be
  checked in the target environment.
- The Power BI connection, measures, pages, and refresh process have not been
  verified.

**Frontend source of truth:** use the FastAPI API as the frontend's data
source. Do not fetch local CSV files from the browser or imply that notebook
or Power BI results are live API data. Label the source and selected filters
where appropriate.

## 3. Technology stack

| Concern | Selected technology | Use |
|---|---|---|
| Application | React | Build the user interface from reusable components. |
| Development/build setup | Webpack 5 and Babel | Bundle the app, transform JSX and modern JavaScript, and produce frontend build assets. |
| Language | JavaScript | Implement components, routing, API calls, and state. |
| Routing | React Router | Map browser URLs to frontend pages. |
| Styling | Tailwind CSS | Provide responsive layout and utility styling. |
| Common components | Material UI (MUI) | Provide consistent interactive controls such as buttons, inputs, alerts, and dialogs where useful. |
| Charts | Chart.js | Render analytics charts. |
| HTTP requests | Browser `fetch` only | Make all API calls through a shared frontend API module. Do not add or use Axios. |
| API data and caching | Manual React state | Manage request, loading, error, and result state with React state and effects. No query/cache library is planned. |
| Forms and validation | React Hook Form and Zod | Manage and validate record-entry forms before submission. |
| Tables | Basic HTML tables | Display placement records and tabular breakdowns. |
| Icons | Font Awesome | Supply navigation and action icons with accessible labels. |
| End-to-end testing | Playwright | Test critical user flows in a browser. |
| Code quality | ESLint | Enforce JavaScript and React code-quality rules. |
| Package manager | npm | Install dependencies and run project scripts. |
| Hosting | Self-hostable | Serve the built frontend assets from infrastructure controlled by the project, separately or alongside FastAPI. |

### Technology usage rules

- Use Tailwind for page layout, spacing, responsive behavior, and application
  styling. Use MUI for interactive components when they materially help. Keep
  the two visual systems coordinated; avoid competing default colors,
  typography, or spacing.
- Use Chart.js for charts and HTML tables for tabular data. A chart should not
  be the only way to access the underlying values.
- Use `fetch` consistently. A shared API helper should own URL construction,
  JSON parsing, and non-success response handling.
- Manage server data explicitly with React state. Components must clean up or
  ignore stale requests when filters change or a page unmounts.
- Keep server secrets, database credentials, and `.env` values used by FastAPI
  out of frontend build variables. Frontend configuration may contain a
  publicly visible API base URL only.

## 4. Information architecture and routes

Use an application shell with a shared sidebar or responsive navigation,
header, page title, and optional analytics filters.

| Route | Page | Purpose |
|---|---|---|
| `/` | Dashboard | At-a-glance placement and package summary. |
| `/cohorts` | Cohort Comparison | Compare outcomes by graduation year and branch. |
| `/readiness` | Student Readiness | Explore outcomes across internship and academic/readiness attributes. |
| `/employers` | Employers & Opportunities | Explore placement counts by company, job role, and location. |
| `/compensation` | Compensation | Review valid package summaries and package distribution. |
| `/students` | Student Records | Browse existing placement records and open a student's record. |
| `/students/:studentId` | Student Record Detail | Display one record identified by student ID. |
| `*` | Not Found | Explain that a route does not exist and link back to the dashboard. |

The student detail route is a page/view within the records area. The API
supports record retrieval only; record creation, updates, and deletion are not
available through the frontend or API.

## 5. Shared application shell and components

### Application shell

- **Sidebar/navigation:** links to Dashboard, Cohort Comparison, Student
  Readiness, Employers & Opportunities, Compensation, and Student Records.
  Highlight the active route and provide a mobile-friendly collapsed mode.
- **Header:** application name, current page context, and optional source
  label. Do not display a user profile or sign-out control until
  authentication exists.
- **Main content region:** page title, short explanatory text, optional
  filters, and page-specific content.
- **Footer/status area:** optional API connectivity or data-source context.
  Do not treat `/health` as proof that the MySQL database is reachable; the
  endpoint checks the API process only.

### Reusable components

- **PageHeader:** page title and a concise description.
- **AnalyticsFilters:** graduation-year and branch filters plus a reset
  action. Keep selected values visible. Changing a filter reloads the
  affected analytics.
- **MetricCard:** label, formatted value, optional comparison/context, and
  definition tooltip or supporting count.
- **ChartPanel:** title, chart, loading/error/empty states, and a short
  accessible description.
- **DataTable:** semantic HTML table with column headers, responsive overflow,
  and clear empty state. Add client-side sorting only where it is useful and
  accurate.
- **StatusBadge:** distinguish `Placed`, `Not Placed`, unknown, and other
  values without relying on color alone.
- **LoadingState:** indicate that data is being requested.
- **ErrorState:** explain that the request failed and provide a retry action.
- **EmptyState:** explain when the successful response contains no values.
- **FormField:** label, input, help text, and field-level validation message.
- **ConfirmDialog/Alert:** use for consequential actions or clear request
  feedback; no destructive record action is currently planned.
- **IconButton:** pair Font Awesome icons with accessible names and tooltips.

All shared components should support keyboard navigation, visible focus,
semantic labels, and readable contrast.

### Responsive behavior

- Use Tailwind's mobile-first breakpoints and let content determine when
  columns, filters, and cards stack or become multi-column. The desktop
  navigation begins at the existing `md` breakpoint (768px); align any MUI
  media queries used for this transition to the same width.
- Below 768px, provide a labeled menu button that opens a temporary MUI
  navigation drawer. The drawer must support keyboard dismissal, close after
  navigation, and retain visible focus and sufficiently large navigation
  targets.
- Keep dense data tables as semantic HTML tables inside horizontally
  scrollable, keyboard-focusable regions. On narrow screens, show a visible
  cue explaining that the table can be scrolled; do not make the entire page
  scroll horizontally to reveal table columns.
- Allow filter controls and page actions to wrap or stack without clipping.
  Flexible grid and flex children should be able to shrink within their
  containers.
- Keep Chart.js charts responsive to their parent containers, with an
  accessible description and a table or equivalent text representation of
  the underlying values.
- Verify every route at 320px, 390px, 768px, 1024px, and 1280px. At 320px and
  wider, essential controls and content must remain available without
  unintended page-level horizontal overflow.

## 6. Page specifications

### 6.1 Dashboard — `/`

**Goal:** provide a concise overview of the currently selected records.

**Components and content:**

1. Page header with the dashboard title and a note that the displayed rate is
   a known-status placement rate.
2. Shared analytics filters for graduation year and branch.
3. Metric cards:
   - Total records (`total_students`).
   - Placed records (`placed_count`).
   - Not-placed records (`not_placed_count`).
   - Known-status placement rate (`placement_rate`).
   - Unknown-status records (`unknown_status_count`).
   - Valid package count and average package, if space permits.
4. Placement status chart using `/api/v1/placement/status-counts`. Include
   missing and unrecognized statuses as categories, not as not-placed.
5. Graduation-year placement chart using
   `/api/v1/placement/by-graduation-year`.
6. Small top-company or top-role panel using the matching category endpoint.
7. Links to the detailed Cohort, Employers, and Compensation pages.

**API requests:** summary, status-counts,
by-graduation-year, packages, and optionally companies or job-roles. Apply the
selected year and branch to each applicable analytics request.

**States:** show loading and failure states per panel so one failed request
does not make unrelated dashboard panels look successful or disappear
silently. Show an empty-state message when a successful response has no
records.

### 6.2 Cohort Comparison — `/cohorts`

**Goal:** compare aggregate placement outcomes by graduation year and branch.

**Components and content:**

1. Page header explaining that this view compares recorded outcomes.
2. Shared year and branch filters.
3. KPI cards for total, placed, not placed, and known-status placement rate
   for the selected filters.
4. Graduation-year comparison chart from
   `/api/v1/placement/by-graduation-year`.
5. Branch comparison chart and HTML table from
   `/api/v1/placement/by-branch`.
6. Table columns: group value, total records, placed, not placed, known-status
   count, unknown-status count, and known-status placement rate.
7. A visible missing-group count for each breakdown.

**Important behavior:** when a filter is applied, explain which comparison
dimension remains meaningful. For example, filtering to one year yields
branch comparisons within that year. If filtering by a dimension reduces a
chart to one group, present the result as a filtered summary rather than
implying a multi-group comparison.

### 6.3 Student Readiness — `/readiness`

**Goal:** inspect descriptive relationships between recorded readiness
attributes and placement outcomes, without predicting individual outcomes.

**Components and content:**

1. Page header with a descriptive-association disclaimer.
2. Shared year and branch filters.
3. Dimension selector or separate sections for:
   - Internship (`/api/v1/placement/by-group/internship`).
   - CGPA (`/api/v1/placement/by-group/cgpa`).
   - Active backlogs (`/api/v1/placement/by-group/active_backlogs`).
   - Projects (`/api/v1/placement/by-group/projects`).
   - Certifications (`/api/v1/placement/by-group/certifications`).
4. Per-dimension chart and HTML table showing group value, total, placed,
   not placed, known-status count, unknown-status count, and placement rate.
5. Missing group count for the selected dimension.
6. Internship comparison section from `/api/v1/placement/internship-gap`,
   showing Yes/No group rates, percentage-point gap, and excluded internship
   count.
7. Academic summary from `/api/v1/placement/academic-summary`, grouped by
   placement status. Show Class 10, Class 12, and CGPA averages together with
   each measure's available-value count.

**Interpretation constraints:** do not predict a student's likelihood of
placement, label an attribute as a cause, or invent CGPA ranges/bands. Do not
hide small group sizes or missing values.

### 6.4 Employers & Opportunities — `/employers`

**Goal:** show where placed records are distributed by company, job role, and
location.

**Components and content:**

1. Page header explaining that counts represent placed records, not
necessarily distinct employers.
2. Shared year and branch filters.
3. Tabs or section navigation for Company, Job Role, and Location.
4. For each category, a ranked chart and HTML table:
   - Company: category and placed record count.
   - Job role: category and placed record count, with package count/average/
     median when supplied.
   - Location: category and placed record count.
5. Missing-category count displayed alongside each section.
6. Empty states for no matching placed records.

**API requests:** `/api/v1/placement/companies`,
`/api/v1/placement/job-roles`, and `/api/v1/placement/locations`, with the
selected filters.

### 6.5 Compensation — `/compensation`

**Goal:** summarize valid package values and compare compensation across
available role categories.

**Components and content:**

1. Page header clarifying that values are in LPA and summarize placed records
   with positive, non-missing package values.
2. Shared year and branch filters.
3. Metric cards for valid package count, average, median, and highest package
   from `/api/v1/placement/packages`.
4. Job-role package table and chart from `/api/v1/placement/job-roles`,
   showing placed count, valid package count, average package, and median
   package. The chart shows up to 10 roles; the table includes all roles with
   10-row pagination when needed.
5. Coverage note making the valid package count visible beside every
   compensation summary.
6. Empty state explaining when no valid packages exist for the selection.

Do not treat zero package values or unplaced records as compensation values.
Do not label the average as representative without showing its supporting
count.

### 6.6 Student Records — `/students`

**Goal:** browse records available from the API and navigate to individual
record details.

**Components and content:**

1. Page header and a search field for Student ID.
2. Basic HTML table with clickable rows that open the corresponding student
   record.
3. Suggested columns: linked Student ID, branch, graduation year, placement
   status, company, job role, and package (LPA).
4. Status badges that visibly distinguish missing or unrecognized statuses.
5. Loading, error, and empty states.

**API requests:** `GET /placements` for the list and
`GET /placements/{Student_ID}` for an individual record.

**Known backend limitation:** `GET /placements` returns all rows; it does not
provide pagination, sorting parameters, or server-side search. The frontend
filters Student IDs in the browser and paginates the returned matches at 30
records per page. Since all records are still fetched, add backend pagination
and search before relying on this page at larger scale. Do not imply that this
route is restricted to eligible students or that its list has analytics
deduplication; the record endpoint returns database rows.

### 6.7 Student Record Detail — `/students/:studentId`

**Goal:** show the fields of one record returned by the API.

**Components and content:**

1. Page header with Student ID and a back link to Student Records.
2. Record summary with placement status, branch, and graduation year.
3. Grouped details:
   - Student/cohort: Student ID, gender, branch, graduation year.
   - Academic/readiness: school percentages, CGPA, backlogs, internship,
     projects, certifications.
   - Placement: status, company, job role, package, placement type, season,
     location.
4. Clear labels for missing values; do not silently substitute zero or
   “Not Placed”.
5. Loading, not-found, and server-error states.

**API request:** `GET /placements/{Student_ID}`. The backend does not expose
record creation, update, or deletion endpoints; do not show unsupported
write controls.

### 6.8 Not Found — `*`

Display a short explanation, a link to the dashboard, and normal application
navigation. It must not be rendered as an API or database error.

## 7. API contract and frontend data behavior

### API base URL

Read the API base URL from a Webpack-injected public environment variable such
as `API_BASE_URL`; configure a local development value and a deployment
value. The browser-visible value is not a secret. Do not expose
`DB_PASSWORD`, database credentials, or other server-only settings.

Webpack reads `API_BASE_URL` at build time and embeds it in the browser bundle.
For local development, `DEV_API_TARGET` configures the Webpack development
server's proxy to FastAPI. Neither variable should contain a secret.

### Current endpoints used by the frontend

| Method | Path | Frontend use |
|---|---|---|
| `GET` | `/health` | Optional API-process availability indicator only. |
| `GET` | `/placements` | Student Records list. |
| `GET` | `/placements/{Student_ID}` | Student Record Detail. |
| `GET` | `/api/v1/placement/summary` | Dashboard and filtered KPI cards. |
| `GET` | `/api/v1/placement/status-counts` | Status distribution. |
| `GET` | `/api/v1/placement/by-branch` | Branch comparison. |
| `GET` | `/api/v1/placement/by-graduation-year` | Cohort comparison. |
| `GET` | `/api/v1/placement/by-group/{dimension}` | Readiness group comparisons. |
| `GET` | `/api/v1/placement/academic-summary` | Academic averages and coverage. |
| `GET` | `/api/v1/placement/packages` | Compensation KPI cards. |
| `GET` | `/api/v1/placement/companies` | Employer breakdown. |
| `GET` | `/api/v1/placement/job-roles` | Role counts and package metrics. |
| `GET` | `/api/v1/placement/locations` | Location breakdown. |
| `GET` | `/api/v1/placement/internship-gap` | Internship rate comparison. |

Analytics routes accept optional `graduation_year` and `branch` query
parameters. Encode query parameters and Student IDs safely when building URLs.

### Shared `fetch` behavior

Centralize requests in a small API module rather than calling `fetch`
independently in many components. It should:

1. Join the configured base URL and route.
2. Set `Accept: application/json`; set `Content-Type: application/json` for
   JSON request bodies.
3. Parse successful JSON responses.
4. Detect non-2xx responses and surface the status and backend `detail` when
   available.
5. Distinguish network/connection errors from HTTP errors.
6. Avoid returning fabricated success objects or silently converting errors
   into empty data.
7. Support cancellation with `AbortController` where a request can become
   obsolete after a filter change or unmount.

Use manual React state for each page/panel's data, loading status, and error.
Do not call the same endpoint redundantly from multiple nested components
when the page can own and pass down the result.

### Request state conventions

For every remote panel, represent at least:

- Initial/loading state.
- Successful state with data.
- Successful empty state.
- Error state with a retry action.

When filters change, clear or mark stale values so the interface does not
present old-filter results as if they match the new selection. Keep the
selected filters in the URL query string if persistent/shareable filtered
views are desired.

### Filter choices

The current backend does not expose a dedicated endpoint for distinct
graduation years or branches. Do not invent options or assume the values in a
CSV match the live MySQL table. Options may be derived from a successful
records response for a small dataset, but this requires fetching all rows and
should not be treated as scalable. A dedicated filter-options endpoint is a
backend enhancement recommended before production use.

## 8. Analytics definitions and display rules

- A known placement outcome is exactly `Placed` or `Not Placed`.
- Known-status placement rate is `placed / (placed + not placed) * 100`.
- Unknown or missing statuses remain visible and are excluded from that
  denominator. If the denominator is zero, show “—” or “No known outcomes”,
  not 0%.
- Group summaries may have a total that includes unknown statuses; show the
  known-status count/denominator alongside the rate.
- Package summaries include placed rows only when `Package_LPA` is present
  and greater than zero. Always show the valid package count.
- Company, job-role, and location counts refer to placed records. Show
  missing-category counts where returned.
- Internship gap compares only exact `Yes` and `No` groups. Show excluded
  internship values and describe the result as a percentage-point difference.
- Missing values must not be imputed in the UI.
- Follow backend precision; do not imply more precision than the API returns.
- Use descriptive language such as “recorded rate” and “associated with”.
  Avoid causal claims, employability predictions, or the phrase “eligible
  placement rate”.
- Use clear units, especially LPA for package values and percentage points
  for rate differences.

## 9. Visual, responsive, and accessibility requirements

- Provide a consistent navigation and page hierarchy with clear page titles.
- Use responsive layouts: navigation should adapt for narrow screens; tables
  should scroll horizontally or provide a deliberately designed compact view.
- Keep filters discoverable and indicate when filters are active.
- Use charts with titles, legends/labels, tooltips, and readable axes. Provide
  an adjacent table or equivalent text summary for chart values.
- Do not encode placement status or meaning by color alone; include text or
  labels and use adequate contrast.
- Use semantic headings, landmarks, form labels, table headers, and buttons.
- Ensure keyboard-accessible navigation, filters, dialogs, and chart-adjacent
  controls, with visible focus indicators.
- Provide accessible names for Font Awesome icon-only controls.
- Announce meaningful loading, success, and error updates to assistive
  technology where appropriate.
- Use localized number formatting consistently, while preserving units and
  sensible decimal precision.

## 10. Error handling and user feedback

- On a network error, explain that the API could not be reached and offer a
  retry.
- If the development proxy returns a non-JSON HTTP error such as `502` or
  `504`, show the HTTP status and explain that FastAPI or the proxy may be
  unavailable; do not report this as malformed successful JSON.
- On validation errors, identify the affected field when the server provides
  field details; otherwise show a useful form-level message.
- On `404` for a student detail, show a not-found state with a route back to
  records.
- On `409` during creation, explain that the Student ID already exists and
  preserve the form contents.
- On other non-success responses, show an explicit failure message. Do not
  present a success confirmation unless the API confirms success.
- Avoid exposing stack traces, SQL details, credentials, or sensitive server
  configuration in the browser.

## 11. Testing and code quality

Use Playwright for browser-level tests of the most important flows:

1. Application navigation opens each primary route.
2. Dashboard and analytics pages show loading, data, empty, and error states.
3. Year/branch filters are sent to analytics requests and update displayed
   results.
4. Student ID search filters the loaded records.
5. Opening a record displays the API response and handles a missing ID.
6. The add-record form validates required and constrained fields.
7. Successful creation displays confirmation; duplicate and failed requests
   display errors without discarding user input.
8. Mobile layout keeps navigation and page content usable.

Tests should use a controlled API/test environment or mocked responses; do not
depend on production student data. Configure ESLint for JavaScript and React,
and run linting and Playwright checks as part of the project's normal
development/CI workflow.

## 12. Self-hosting and runtime configuration

- Build the frontend with Webpack 5 and Babel and serve its static build
  output using the chosen self-hosted web server or container.
- Host FastAPI as a separate service or behind a reverse proxy. The frontend
  must be able to reach the configured API base URL from the user's browser.
- Configure FastAPI CORS to allow the exact frontend development and
  deployment origins when using separate origins. Do not use an unrestricted
  origin policy for a production deployment.
- Configure the web server/reverse proxy to return the frontend entry point
  for client-side routes such as `/cohorts` and `/students/:studentId`;
  otherwise direct navigation or page refresh on those routes can return
  404.
- Use HTTPS for deployed frontend/API traffic.
- Keep MySQL private to the backend; the browser must never connect directly
  to the database.
- Define environment-specific API URLs for local development and deployment.
  Since frontend environment variables are included in browser assets, they
  must contain no secrets.
- Add deployment health checks for the frontend and backend separately.
  `/health` currently checks only whether the FastAPI process responds, not
  database connectivity.

## 13. Backend enhancements recommended for production

The frontend can be built against the current API, but the following backend
work would improve reliability and scale:

1. Add pagination and server-side search to `GET /placements`.
2. Add a filter-options endpoint for valid graduation years and branches.
3. Add a database-aware readiness/health check distinct from process health.
4. Add authentication and authorization if student-level records are not
   public to all frontend users.
5. Add update/delete routes only if those workflows are explicitly approved,
   along with authorization, audit, and data-retention requirements.
6. Return consistent structured error bodies for validation and database
   failures.
7. Verify and enforce database uniqueness constraints for Student IDs.
8. Confirm the table's provenance and whether it contains observed,
   synthetic, or mixed records before publishing results.

These are recommendations, not assumptions that the current API already
supports the behavior.

## 14. Suggested implementation order

1. Create the React JavaScript application with Webpack 5 and Babel, and
   configure npm, Tailwind CSS, ESLint, and React Router.
2. Implement the application shell, shared loading/error/empty components,
   and shared `fetch` API helper.
3. Build the Dashboard and Cohort Comparison pages with analytics filters.
4. Build Employers & Opportunities, Student Readiness, and Compensation.
5. Build Student Records, record detail, and add-record form.
6. Add responsive/accessibility refinements and Playwright coverage.
7. Configure self-hosted static serving, API routing/CORS, HTTPS, and
   environment-specific public API URL.
8. Validate calculations and data provenance against the KPI definitions and
   the configured database before release.

## 15. Related project documentation

- [Business requirements](./placement_business_requirements.md)
- [KPI dictionary](./placement_kpi_dictionary.md)
- [Project flow](./placement_project_flow.md)
- [FastAPI backend plan](./fastapi_pydantic_api_plan.md)
- [Backend README](../backend/README.md)
