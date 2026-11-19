# Placement Analytics Frontend

The frontend is being implemented one page at a time. The current version
contains the shared application shell, Dashboard at `/`, Cohort Comparison at
`/cohorts`, Employers & Opportunities at `/employers`, and Student Readiness
at `/readiness`, Compensation at `/compensation`, Student Records at
`/students`, and Student Record Detail at `/students/:studentId`.

## Technology

- React, Webpack 5, Babel, and JavaScript
- React Router
- Tailwind CSS and Material UI
- Chart.js
- Browser `fetch` for API requests
- Manual React state for loading, errors, filters, and response data
- Basic HTML tables
- Font Awesome
- Playwright and ESLint
- npm

Axios is not used. All frontend HTTP requests should use the shared API module
in `src/api/placementApi.js`.

## Setup

Install Node.js 22.15 or newer and npm if they are not already available.
From this folder, install dependencies and start the Webpack development
server:

```powershell
npm install
npm run dev
```

In another terminal, start FastAPI from the project root after configuring a
valid MySQL database and `placement` table:

```powershell
python -m uvicorn main:app --app-dir backend --reload
```

The Webpack development server proxies `/api`, `/placements`, and `/health`
to `http://127.0.0.1:8000` by default. Optionally copy `.env.example` to `.env`
and set `DEV_API_TARGET` to use another backend address. Set `API_BASE_URL`
only when the frontend needs to call an API hosted at a separate public
origin. Webpack reads this value at build time and embeds it in browser assets;
it must not contain secrets.

## Checks

```powershell
npm run lint
npm run build
npm run test:unit
npm run test:e2e
```

Playwright may require browser binaries the first time it is run. Install
those with `npx playwright install` when prompted.

## Dashboard data

The Dashboard reads its data from these FastAPI endpoints:

- `/api/v1/placement/summary`
- `/api/v1/placement/status-counts`
- `/api/v1/placement/by-graduation-year`
- `/api/v1/placement/packages`
- `/api/v1/placement/companies`
- `/api/v1/placement/by-branch` (to populate the branch filter)

The Cohort Comparison page reads:

- `/api/v1/placement/summary`
- `/api/v1/placement/by-graduation-year`
- `/api/v1/placement/by-branch`

It also requests unfiltered year and branch breakdowns to populate its filter
options because the API does not provide a separate filter-options endpoint.

The Employers & Opportunities page reads:

- `/api/v1/placement/companies`
- `/api/v1/placement/job-roles`
- `/api/v1/placement/locations`

It also requests unfiltered year and branch breakdowns for filter options.
These category endpoints count placed records only and return missing
category counts. The job-role endpoint also provides package metrics.

The Student Readiness page reads the selected `/api/v1/placement/by-group/{dimension}`
breakdown, `/api/v1/placement/internship-gap`, and
`/api/v1/placement/academic-summary`. It also requests unfiltered year and
branch breakdowns for filter options. Group and internship placement rates
use known placement statuses only; missing attributes, unknown statuses, and
academic available-value counts remain visible.
The CGPA comparison groups API values into the five bands shown on the page;
values above 10.0 are reported separately instead of being assigned to a band.

The Compensation page reads `/api/v1/placement/packages` and
`/api/v1/placement/job-roles`, and requests unfiltered year and branch
breakdowns for filter options. Compensation summaries include positive,
non-missing package values from placed records only. Valid package counts are
shown with the overall metrics and for each job role.

The Student Records page reads `GET /placements`, filters records by Student ID
in the browser, and displays 30 matches per page. The endpoint still returns
all rows; search and pagination are client-side, not server-side.
The Student Record Detail page reads `GET /placements/{Student_ID}` and
displays the returned fields grouped by cohort, readiness, and placement.

The API reads MySQL, not the project CSV files. Its `/health` route checks the
API process and does not prove that the database is available. The placement
rate is calculated from known statuses only; unknown statuses are shown
separately. Package metrics include only placed records with a positive
package value.

If the frontend reports an HTTP gateway error, start FastAPI in another
terminal and confirm `http://127.0.0.1:8000/health` responds. The frontend
development proxy targets that address by default.

## Self-hosting

Build static assets with `npm run build`. Webpack writes the production files
to `dist`; serve that folder from the chosen web server. Configure the reverse
proxy to route API requests to FastAPI and to return `index.html` for frontend
routes so browser refreshes continue to work. Keep MySQL private to the
backend and use HTTPS in deployment.
