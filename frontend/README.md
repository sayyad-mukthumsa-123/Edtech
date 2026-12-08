# Placement Analytics Frontend

This directory contains the implemented React frontend for the Engineering
Placement Analytics project. It is a read-only analytics and placement-record
review application. It obtains all data from the FastAPI backend; it does not
read the project CSV files or connect directly to MySQL.

The interface presents recorded outcomes descriptively. It does not predict an
individual student's placement result and does not provide record creation,
editing, or deletion.

## Technology stack

- React 18 and React DOM
- React Router 7 for client-side routing
- Webpack 5 and Webpack Dev Server
- Babel with JSX and modern JavaScript transforms
- Tailwind CSS with PostCSS and Autoprefixer
- Material UI for controls, alerts, buttons, selects, drawer navigation, and
  pagination
- Chart.js with `react-chartjs-2` for charts
- Font Awesome for icons
- Browser `fetch` for HTTP requests
- Manual React state and effects for data loading, filters, retries, and errors
- Basic semantic HTML tables for tabular data
- ESLint for code quality
- Node's built-in test runner for unit tests
- Playwright for browser/end-to-end tests

Axios, React Query, React Hook Form, and Zod are not used by the current
frontend.

## Project structure

| Path | Purpose |
|---|---|
| [`src/main.jsx`](src/main.jsx) | React entry point, `StrictMode`, `BrowserRouter`, and global CSS import. |
| [`src/App.jsx`](src/App.jsx) | Application shell, responsive navigation, route definitions, and not-found view. |
| [`src/api/placementApi.js`](src/api/placementApi.js) | Shared `fetch` client, URL construction, API error parsing, and page-level request helpers. |
| `src/pages/` | Dashboard, cohort, readiness, employer, compensation, and student-record pages. |
| `src/components/` | Shared filters, panels, metric cards, charts/tables, status badges, pagination, and responsive table regions. |
| [`src/utils/cgpaBands.js`](src/utils/cgpaBands.js) | Client-side CGPA band grouping. |
| `public/index.html` | HTML template used by HtmlWebpackPlugin. |
| [`webpack.config.cjs`](webpack.config.cjs) | Webpack build, environment injection, development server, and backend proxy. |
| [`playwright.config.js`](playwright.config.js) | Playwright test directory, base URL, and development-server lifecycle. |
| `tests/` | Playwright browser tests and table-layout helper. |
| `unit-tests/` | Node unit tests for API request behavior and CGPA grouping. |
| `dist/` | Generated production build output; do not edit manually. |

## Requirements and installation

Install Node.js `22.15.0` or newer and npm. The required Node version is
declared in `package.json`.

From this directory:

```powershell
npm install
```

The frontend requires the FastAPI backend for live data. Start it in a second
terminal from the project root after configuring MySQL:

```powershell
python -m uvicorn main:app --app-dir backend --reload
```

The frontend itself does not require a frontend `.env` file for local
development. By default, Webpack proxies backend requests to
`http://127.0.0.1:8000`.

## Development server

From `frontend/`:

```powershell
npm run dev
```

The development server listens on `127.0.0.1:3000`, enables hot reload, and
uses history fallback so client-side routes work on browser refresh.

The proxy forwards these paths to FastAPI:

```text
/api
/placements
/health
```

If the page displays an HTTP 502/504 or cannot load data, start FastAPI and
check <http://127.0.0.1:8000/health>. The health endpoint confirms only that
the API process responds; it does not confirm that MySQL is available.

## Optional environment configuration

Webpack loads an optional local `.env` file if one exists. Do not put secrets
in it because frontend configuration can be visible in browser assets.

| Variable | Use | Default |
|---|---|---|
| `DEV_API_TARGET` | Development proxy target for FastAPI. | `http://127.0.0.1:8000` |
| `API_BASE_URL` | Public API origin embedded into the production/browser bundle. Leave empty when a same-origin reverse proxy is used. | Empty string |

Example for a custom local backend:

```dotenv
DEV_API_TARGET=http://127.0.0.1:8001
```

Example for a separately hosted API at build time:

```powershell
$env:API_BASE_URL = "https://api.example.com"
npm run build
```

Never put database usernames, passwords, or other server-only credentials in
these variables.

## Application routes

| Route | Page | Behavior |
|---|---|---|
| `/` | Dashboard | Filtered overview with KPI cards, status distribution, graduation-year comparison, and company breakdown. |
| `/cohorts` | Cohort Comparison | Compares outcomes by graduation year and branch with optional filters. |
| `/readiness` | Student Readiness | Compares internship, CGPA, backlog, project, and certification groups, plus academic summaries and internship gap. |
| `/employers` | Employers & Opportunities | Shows placed-record counts by company, job role, and location. |
| `/compensation` | Compensation | Shows valid package summaries and job-role compensation metrics. |
| `/students` | Student Records | Loads all records, performs Student ID search in the browser, and paginates 30 records per page. |
| `/students/:studentId` | Student Record Detail | Loads and displays one record grouped into cohort, academic/readiness, and placement sections. |
| `/students/new` | Not Found | Explicitly unavailable because the backend has no record-creation endpoint. |
| Any other route | Not Found | Displays a route-not-found message and a link to the dashboard. |

The desktop sidebar starts at 768px. Below 768px, navigation opens in a
Material UI drawer. The layout uses responsive Tailwind classes, horizontally
scrollable table regions, accessible labels, and visible loading/error/empty
states.

## Page data and API requests

All requests are made through [`src/api/placementApi.js`](src/api/placementApi.js).
Analytics filters are sent as `graduation_year` and `branch` query parameters.
Pages use `AbortController` when requests can become obsolete after a filter
change or unmount, and related requests are settled independently so one
failed panel does not hide unrelated results.

### Dashboard

Requests:

- `/api/v1/placement/summary`
- `/api/v1/placement/status-counts`
- `/api/v1/placement/by-graduation-year`
- `/api/v1/placement/packages`
- `/api/v1/placement/companies`
- Unfiltered `/api/v1/placement/by-branch` for filter options

Displays total, placed, not-placed, known-status rate, unknown-status, and
package metrics, plus status, graduation-year, and company tables/charts.

### Cohort Comparison

Requests filtered summary, graduation-year, and branch breakdowns, plus
unfiltered graduation-year and branch breakdowns to populate filter options.
There is no dedicated backend filter-options endpoint.

### Student Readiness

Requests the selected `/api/v1/placement/by-group/{dimension}`, internship-gap,
and academic-summary data, plus unfiltered year and branch breakdowns for
filter options. The supported dimensions are internship, CGPA, active backlogs,
projects, and certifications.

CGPA values are grouped in the browser into these five bands:

- 9.0–10.0 (Outstanding)
- 8.0–8.9 (Excellent)
- 7.0–7.9 (Good / Distinction)
- 6.0–6.9 (Average / First Class)
- Below 6.0 (Below Average / Pass to Re-appear)

Values outside the bands, including values above 10.0, are reported separately
and are not placed into a band.

### Employers & Opportunities

Requests `/companies`, `/job-roles`, and `/locations`, plus unfiltered year and
branch breakdowns for filter options. These endpoints count placed records
only and expose missing-category counts. Job roles also include valid package
count, average package, and median package. Ranked charts show up to 10
categories; tables include the available categories with pagination where
implemented.

### Compensation

Requests `/packages` and `/job-roles`, plus unfiltered year and branch
breakdowns for filter options. Package values are displayed in LPA and include
only positive, non-missing package values from placed records. The page keeps
the valid package count visible beside compensation metrics.

### Student Records

Requests `GET /placements` once per load/retry. The backend returns all database
rows, so Student ID search and the 30-row pagination are client-side. This page
does not apply the backend analytics deduplication rule.

### Student Record Detail

Requests `GET /placements/{Student_ID}` with the ID URL-encoded. It handles
loading, successful data, a missing record, and API errors.

## API client behavior

The API client:

1. Builds paths with `URLSearchParams` for selected filters.
2. Uses browser `fetch` with an `Accept: application/json` header.
3. Parses JSON responses and exposes non-2xx responses as `ApiError` objects.
4. Includes backend `detail` text when it is a string.
5. Detects non-JSON gateway errors such as HTML 502/504 responses and reports
   that FastAPI or the proxy may be unavailable.
6. Supports `AbortSignal` cancellation.
7. Uses `Promise.allSettled` for page data that contains multiple independent
   panels.

The client does not fabricate successful responses or silently turn request
failures into empty data.

## Data interpretation rules in the UI

- Only exact `Placed` and `Not Placed` statuses are known outcomes.
- The displayed placement rate is `Placed / (Placed + Not Placed) * 100`.
- Unknown or missing statuses are shown separately and excluded from the rate
  denominator.
- Company, role, and location counts represent placed records, not distinct
  employers or job opportunities.
- Package metrics use positive, non-missing packages from placed records only.
- Internship comparison uses exact `Yes` and `No` values; other/missing values
  are excluded and counted.
- Missing values are displayed as missing; the frontend does not impute them.
- Results are descriptive associations, not causal findings or individual
  predictions.

## Build and production serving

Create a production bundle:

```powershell
npm run build
```

Webpack writes the generated static application to `frontend/dist/` and cleans
the previous build before writing content-hashed JavaScript assets. Serve that
directory from a web server or container.

Production hosting must:

1. Serve `dist/index.html` for the frontend routes, including direct refreshes
   of `/cohorts`, `/students`, and `/students/:studentId`.
2. Route `/api`, `/placements`, and `/health` to FastAPI, or build with a
   public `API_BASE_URL`.
3. Configure exact CORS rules if the browser calls FastAPI from another origin;
   the FastAPI backend does not currently provide CORS middleware.
4. Keep MySQL private to the backend and use HTTPS for deployed traffic.
5. Keep browser-visible environment variables free of secrets.

## Checks and tests

Run these commands from `frontend/`:

```powershell
npm run lint
npm run build
npm run test:unit
npm run test:e2e
```

The unit tests use Node's built-in test runner and cover API URL/error behavior
and CGPA grouping. The Playwright suite covers dashboard, cohorts,
compensation, employers, readiness, student records, student detail, and
responsive behavior. Browser tests use controlled/mock API responses and do
not require live student data.

`npm run test:e2e` starts `npm run dev` automatically through
`playwright.config.js` and targets `http://127.0.0.1:3000`. Playwright may
require browser binaries on first use:

```powershell
npx playwright install
```

## Current limitations

- The backend returns all placement records; the frontend does not have
  server-side pagination, sorting, or search.
- Filter choices are derived from unfiltered analytics responses because the
  backend has no filter-options endpoint.
- There is no authentication or authorization layer.
- There is no add/edit/delete record workflow.
- The frontend does not verify MySQL connectivity directly.
- Power BI is a separate report and is not synchronized automatically with the
  frontend.
