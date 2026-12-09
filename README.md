# Engineering Placement Analytics

Engineering Placement Analytics is a descriptive analytics project for reviewing recorded engineering placement outcomes. It combines data analysis notebooks, manual SQL analysis, a MySQL-backed FastAPI service, a React analytics application, and a Power BI report file.

The project helps placement teams and academic leaders understand cohort, branch, academic, readiness, employer, role, location, and compensation patterns. It is an analytical reporting system, not an individual placement prediction system and not a student record-management system.

## Business problem

Placement teams often need to answer questions across multiple graduating cohorts and branches, but the answers are difficult to compare when data preparation, SQL queries, dashboards, and application views use different definitions.

This project provides a common workflow for:

- Reviewing the number of records by placement status.
- Comparing recorded outcomes by branch and graduation year.
- Exploring relationships between outcomes and internships, CGPA, backlogs, projects, and certifications.
- Comparing academic averages by placement status.
- Reviewing placed students by company, job role, and location.
- Reviewing valid compensation values in LPA.
- Comparing recorded placement rates for students with and without internships.
- Serving the results through an API and a browser-based analytics interface.

All results are descriptive associations. They must not be interpreted as causal findings, official eligibility rates, or predictions of an individual student's employability.

## Project scope

### Included

- CSV-based cleaning and exploratory analysis in Python notebooks.
- Manual MySQL analysis scripts.
- A read-only FastAPI backend connected to a MySQL `placement` table.
- A responsive React frontend with dashboards and student-record views.
- A Power BI `.pbix` file for reporting.
- Shared documentation for business definitions, KPIs, project flow, API behavior, and data handling.

### Not currently included

- Automatic CSV-to-MySQL loading.
- Automatic synchronization between notebooks, MySQL, FastAPI, and Power BI.
- Create, update, or delete student records.
- Authentication, authorization, or role-based access control.
- Individual placement prediction or machine-learning scoring.
- A verified production deployment configuration.
- A persistent automated backend test suite.

## Technology stack

| Area | Technology | Purpose |
|---|---|---|
| Data analysis | Python, pandas, matplotlib, seaborn, Jupyter notebooks | Data cleaning and exploratory analysis |
| Database | MySQL | Stores the `placement` table used by the API |
| SQL access | SQLAlchemy, PyMySQL | Creates the backend MySQL connection and executes SQL |
| Backend | FastAPI, Pydantic, Uvicorn | Read-only API, validation, and analytics calculations |
| Frontend | React 18, React Router, JavaScript/JSX | Browser-based analytics application |
| Frontend build | Webpack, Babel, Webpack Dev Server | Development server and production build |
| UI | Tailwind CSS, Material UI, Font Awesome | Layout, controls, icons, and responsive interface |
| Charts | Chart.js, react-chartjs-2 | Dashboard and comparison visualizations |
| Testing | ESLint, Node test runner, Playwright | Linting, unit tests, and browser tests |
| BI | Microsoft Power BI | Separate report artifact in `powerbi/Placements.pbix` |

## Repository structure

```text
Edtech/
├── backend/
│   ├── database.py             # MySQL engine configuration
│   ├── main.py                 # FastAPI routes and analytics logic
│   ├── schemas.py              # Pydantic response models and validation
│   └── README.md               # Backend-specific documentation
├── data/
│   ├── raw/                    # Source CSV files
│   └── README.md               # Data inventory and handling rules
├── docs/                       # Business, KPI, flow, API, and frontend docs
├── frontend/
│   ├── src/                    # React application
│   ├── tests/                  # Playwright browser tests
│   ├── unit-tests/             # Node unit tests
│   ├── package.json
│   └── README.md               # Frontend-specific documentation
├── powerbi/
│   └── Placements.pbix         # Power BI report artifact
├── python/
│   ├── 01_data_cleaning.ipynb
│   └── 02_exploratory_analysis.ipynb
├── sql/
│   ├── placement_analysis.sql
│   └── Insert_2026_data.sql
├── scripts/
│   ├── create_tidb_tables.py
│   └── import_tidb_data.py
├── .env.example                # Example server-side database variables
├── requirements.txt             # Shared Python dependencies
└── .gitignore
```

## Overall architecture

The project uses a layered analytics architecture. The analytical tools share
the same business subject and source-column concepts, but they are not joined
by an automatic refresh pipeline.

```text
                         ┌──────────────────────────┐
                         │ Raw CSV datasets          │
                         │ data/raw/                 │
                         └────────────┬─────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    │                                   │
                    ▼                                   ▼
          ┌────────────────────┐              ┌────────────────────┐
          │ Python notebooks   │              │ Manual SQL scripts  │
          │ Cleaning + EDA     │              │ MySQL analysis and  │
          │ In-memory results  │              │ optional staging     │
          └────────────────────┘              └──────────┬─────────┘
                                                         │
                                                         ▼
                                             ┌────────────────────┐
                                             │ MySQL database      │
                                             │ placement table     │
                                             └──────────┬─────────┘
                                                        │
                                                        ▼
                                             ┌────────────────────┐
                                             │ FastAPI backend     │
                                             │ SQLAlchemy +        │
                                             │ Pydantic analytics  │
                                             └──────────┬─────────┘
                                                        │ JSON API
                                                        ▼
                                             ┌────────────────────┐
                                             │ React frontend      │
                                             │ Webpack + charts +  │
                                             │ dashboards          │
                                             └────────────────────┘

          MySQL / approved reporting source ───────────► Power BI report
```

### Architecture responsibilities

- **Data layer:** Raw CSV files are preserved under `data/raw/`. The primary
  notebooks currently use the original 2021–2025 file; the 2026 file is the
  next-year dataset and can be loaded separately or combined after validation.
- **Analysis layer:** The Python notebooks clean and explore the primary CSV
  in memory. They do not update MySQL or the application.
- **Database layer:** MySQL stores the `placement` table used by the API. The
  API assumes that the database and table already exist.
- **Service layer:** FastAPI reads the MySQL table, validates responses with
  Pydantic, applies filters, and calculates analytics.
- **Presentation layer:** React calls FastAPI and displays dashboards,
  comparisons, compensation views, and student records. It does not read CSV
  files or connect directly to MySQL.
- **BI layer:** Power BI is a separate report artifact. Its source, measures,
  and refresh configuration must be validated independently.

There is currently no automatic path from a changed CSV to MySQL, FastAPI,
the React application, or Power BI. Data loading, database changes, and Power
BI refreshes are deliberate operational steps.

## Data sources

The raw datasets are stored in [`data/raw`](data/raw). Both current CSV files contain 18 columns:

```text
Student_ID, Gender, Branch, Graduation_Year,
Class_10_Percentage, Class_12_Percentage, CGPA, Active_Backlogs,
Internship, Projects, Certifications, Placement_Status, Company,
Job_Role, Package_LPA, Placement_Type, Placement_Season, Location
```

| Dataset | Current profile | Role |
|---|---|---|
| [`Engineering_Placement_Final.csv`](data/raw/Engineering_Placement_Final.csv) | 1,000 rows; 2021–2025; 625 `Placed`, 375 `Not Placed` | Primary dataset read by both current notebooks |
| [`Engineering_Placement_2026.csv`](data/raw/Engineering_Placement_2026.csv) | 1,000 rows; 2026; 622 `Placed`, 378 `Not Placed` | Next-year dataset; not automatically read by the notebooks or API |

The FastAPI backend does not read either CSV. It reads the MySQL table named `placement`. The SQL scripts are also manual and are not automatically triggered when a CSV changes. The frontend reads only from FastAPI.

Keep the 2026 file identified by its graduation year. Do not combine it with
other years until the source, schema, and data quality have been validated.

## KPI and interpretation rules

- A known placement status is exactly `Placed` or `Not Placed`.
- The API's placement rate is the placed count divided by the known-status count. Missing or unrecognized statuses are excluded from that denominator.
- Package metrics include only placed records with a positive, non-missing `Package_LPA`.
- Package values are expressed in LPA.
- Missing group and category values are not imputed; the API reports missing or excluded counts where applicable.
- Zero package values on unplaced rows are placeholders and are treated as missing for package analysis in the cleaning workflow.
- There is no eligibility field, so the project cannot calculate an official eligible-student placement rate.
- Group comparisons describe recorded associations and do not establish causation.

See [`docs/placement_business_requirements.md`](docs/placement_business_requirements.md) and [`docs/placement_kpi_dictionary.md`](docs/placement_kpi_dictionary.md) for the detailed business definitions.

## Requirements

Install the following before running the complete project locally:

- Git.
- Python compatible with the current virtual environment and `pip`.
- Node.js `22.15.0` or newer and npm.
- MySQL Server, with a database and compatible `placement` table.
- Microsoft Power BI Desktop only if you need to open or refresh the `.pbix` report.

Python packages are listed in [`requirements.txt`](requirements.txt). Frontend packages are declared in [`frontend/package.json`](frontend/package.json) and installed with npm.

## Clone the repository

Replace the placeholder URL with the actual Git remote:

```powershell
git clone <YOUR_GIT_REPOSITORY_URL>
cd Edtech
```

If the repository has a different name after cloning, change into that folder instead.

## Environment setup

### Python environment

From the project root in PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks activation, use an approved shell policy or activate the environment through the Python/VS Code interpreter selection. A separate `.venv-backend` may be used, but it should also install the root [`requirements.txt`](requirements.txt).

### Database environment

Create the local environment file by copying [`.env.example`](.env.example) to `.env`:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with the credentials for the MySQL database that contains the `placement` table:

```dotenv
DATABASE_URL=mysql+pymysql://your_mysql_username:your_mysql_password@localhost:3306/placement_career_analytics
```

`DATABASE_URL` must identify a usable MySQL database. Never commit real credentials. The root `.gitignore` ignores `.env` while allowing `.env.example`.

The backend does not create the database, create the table, run migrations, import CSV files, or seed data. Set up the database separately using the SQL scripts after reviewing them for the target environment.

### Frontend environment

No frontend `.env` file is required for normal local development. Webpack proxies `/api`, `/placements`, and `/health` to `http://127.0.0.1:8000`.

Optional frontend build variables can be supplied in a local frontend `.env` if needed:

```dotenv
DEV_API_TARGET=http://127.0.0.1:8000
API_BASE_URL=
```

`DEV_API_TARGET` changes the development proxy target. `API_BASE_URL` embeds a public API origin into the browser bundle for a separately hosted deployment. Do not put database credentials in frontend variables.

## Run the backend

The backend is Python/FastAPI; do not run `npm start` from `backend/` because that folder has no `package.json`.

From the project root, with the Python environment activated:

```powershell
python -m uvicorn main:app --app-dir backend --reload
```

Alternatively, from inside `backend/`:

```powershell
cd backend
python -m uvicorn main:app --reload
```

The backend normally runs at:

- API root: http://127.0.0.1:8000/
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
- OpenAPI JSON: http://127.0.0.1:8000/openapi.json
- Process health: http://127.0.0.1:8000/health

Quick checks:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/
Invoke-RestMethod http://127.0.0.1:8000/health
```

`/health` confirms only that the FastAPI process responds; it does not confirm MySQL connectivity.

## Run the frontend

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend normally runs at http://127.0.0.1:3000. Keep the backend running in the first terminal. The frontend development server uses the API proxy, so browser requests are routed to FastAPI without requiring a frontend environment file.

## Frontend application routes

| Route | Purpose |
|---|---|
| `/` | Dashboard with filtered KPIs, status distribution, graduation-year comparison, packages, and companies |
| `/cohorts` | Cohort and branch comparison |
| `/readiness` | Internship, academic, CGPA, backlog, project, and certification comparisons |
| `/employers` | Companies, job roles, locations, and opportunity views |
| `/compensation` | Package and job-role compensation analysis |
| `/students` | Client-side student record search and paginated table |
| `/students/:studentId` | Student record detail |

The frontend is read-only. `/students/new` intentionally shows a not-found view, and unknown routes also show the not-found view.

## Backend API

### Basic endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API status message |
| GET | `/health` | FastAPI process health |
| GET | `/placements` | All validated placement rows ordered by `Student_ID` |
| GET | `/placements/{Student_ID}` | One placement row or HTTP 404 |

### Analytics endpoints

All analytics endpoints accept optional `graduation_year` and `branch` query parameters. For example:

```text
/api/v1/placement/summary?graduation_year=2025&branch=Computer%20Science
```

| Endpoint | Purpose |
|---|---|
| `/api/v1/placement/summary` | Total, placed, not placed, known/unknown status, and known-status placement rate |
| `/api/v1/placement/status-counts` | Counts every status value, including missing or unrecognized values |
| `/api/v1/placement/by-branch` | Outcome groups and rates by branch |
| `/api/v1/placement/by-graduation-year` | Outcome groups and rates by graduation year |
| `/api/v1/placement/by-group/{dimension}` | Outcome groups for `internship`, `cgpa`, `active_backlogs`, `projects`, or `certifications` |
| `/api/v1/placement/academic-summary` | Class 10, Class 12, and CGPA averages by placement status |
| `/api/v1/placement/packages` | Valid package count, average, median, and highest package |
| `/api/v1/placement/companies` | Placed-student counts by company |
| `/api/v1/placement/job-roles` | Placed-student counts and valid package metrics by job role |
| `/api/v1/placement/locations` | Placed-student counts by location |
| `/api/v1/placement/internship-gap` | Internship Yes/No groups, rate gap, and excluded internship values |

Analytics requests load the database rows, apply the optional filters, and deduplicate by `(Student_ID, Graduation_Year)` before calculating results. Record endpoints do not apply this analytics deduplication. The backend has no authentication, pagination, write endpoints, CORS middleware, or custom database error format.

## Development commands

Run from `frontend/`:

```powershell
npm run dev       # Start Webpack development server
npm run build     # Create a production bundle in frontend/dist
npm run lint      # Run ESLint
npm run test:unit # Run Node unit tests
npm run test:e2e  # Run Playwright browser tests
```

The Playwright configuration starts the frontend development server for end-to-end tests. The browser tests use controlled API responses and should not be treated as a substitute for live MySQL validation.

## Notebook workflow

The notebooks are intended for interactive execution in Jupyter or VS Code:

1. Run [`01_data_cleaning.ipynb`](python/01_data_cleaning.ipynb) to profile and clean the primary CSV in memory.
2. Run [`02_exploratory_analysis.ipynb`](python/02_exploratory_analysis.ipynb) to explore outcomes, academics, readiness, and compensation.

The notebooks read [`Engineering_Placement_Final.csv`](data/raw/Engineering_Placement_Final.csv). They do not modify the raw file or automatically update MySQL, FastAPI, or Power BI. The proposed MLR notebook is not currently present in the repository.

## Database setup and import workflow

- [`scripts/create_tidb_tables.py`](scripts/create_tidb_tables.py) connects to the existing TiDB database and creates or verifies the `placement` and `placement_staging` tables.
- [`scripts/import_tidb_data.py`](scripts/import_tidb_data.py) validates and imports CSV data into an approved destination table.
- [`sql/placement_analysis.sql`](sql/placement_analysis.sql) contains manual analysis queries.
- [`sql/Insert_2026_data.sql`](sql/Insert_2026_data.sql) is retained as a legacy manual SQL workflow; use the Python import script for new imports.

Review the database name, table schema, duplicate checks, status definitions, package rules, backups, and transaction strategy before running the database scripts. They are not automatically executed by the backend or notebooks. The import script can modify the target database, especially when `--replace` is used.

## Power BI

[`powerbi/Placements.pbix`](powerbi/Placements.pbix) is included as the Power BI report artifact. Its live data source, model, DAX measures, report pages, and refresh mode have not been verified from the repository contents.

Before using it for current reporting:

1. Open it in Power BI Desktop.
2. Confirm the source database/table and credentials.
3. Validate the model against the KPI definitions in [`docs/placement_kpi_dictionary.md`](docs/placement_kpi_dictionary.md).
4. Confirm whether the report uses Import or DirectQuery mode.
5. Refresh deliberately after approved database changes.
6. Compare its totals with FastAPI and SQL using the same source, grain, filters, known-status denominator, and positive-package rule.

A database change does not automatically refresh an imported Power BI model unless a separate refresh process is configured.

## Recommended end-to-end workflow

1. Review the business requirements and KPI dictionary.
2. Inspect and clean the primary CSV with the notebooks.
3. Keep the 2026 dataset separately identifiable by graduation year until it
   has been validated for combined analysis.
4. Validate the MySQL schema and source data before using the API.
5. Review SQL scripts before any database-changing operation.
6. Start FastAPI and verify `/health` and `/docs`.
7. Start the React frontend and validate the pages against the API.
8. Run frontend lint, unit, build, and browser checks.
9. Validate Power BI source, measures, and refresh behavior.
10. Compare outputs across tools only after aligning definitions and data scope.

## Step-by-step project implementation process

The project was implemented as the following sequence:

### 1. Define the business questions and reporting scope

Identify the placement questions that the project must answer: overall status,
cohort and branch comparison, readiness factors, academics, employers, roles,
locations, compensation, and internship differences. Establish that the
output is descriptive reporting rather than individual prediction.

### 2. Inspect and profile the source data

Review the raw CSV schema, row counts, unique student IDs, graduation years,
missing values, placement statuses, and package values. Keep the primary
dataset and the 2026 dataset clearly separated until validation is complete,
and document their provenance.

### 3. Clean the primary dataset in Python

Run [`python/01_data_cleaning.ipynb`](python/01_data_cleaning.ipynb). The
notebook reads the primary CSV, checks data types and quality, and creates a
cleaned DataFrame in memory. It treats zero package values on unplaced rows as
missing for package analysis. It does not overwrite the raw CSV or load the
data into MySQL.

### 4. Perform exploratory analysis

Run [`python/02_exploratory_analysis.ipynb`](python/02_exploratory_analysis.ipynb)
to examine status distributions, cohort and branch outcomes, readiness
groups, academic measures, companies, job roles, locations, and packages.
Interpret the results using the shared KPI rules and group sizes.

### 5. Prepare and validate the MySQL data layer

Run [`scripts/create_tidb_tables.py`](scripts/create_tidb_tables.py) to create
the required TiDB tables in the existing database. Then use
[`scripts/import_tidb_data.py`](scripts/import_tidb_data.py) to validate and
import the intended CSV. Use `placement_staging` for temporary review data if
needed; the 2026 dataset is a normal year dataset. Review
[`sql/placement_analysis.sql`](sql/placement_analysis.sql) for manual analysis
queries.

### 6. Implement the FastAPI service

Configure the database variables in `.env`. The backend creates a SQLAlchemy
MySQL connection, reads the `placement` table, validates responses using
Pydantic schemas, and exposes record and analytics endpoints. Analytics apply
the optional graduation-year and branch filters and deduplicate by
`(Student_ID, Graduation_Year)` before calculations.

### 7. Implement the React frontend

Install the frontend dependencies and run the Webpack development server. The
frontend uses the FastAPI proxy, calls the analytics endpoints through
[`frontend/src/api/placementApi.js`](frontend/src/api/placementApi.js), and
renders the dashboard, cohorts, readiness, employers, compensation, and
student-record routes. Student records are read-only; search and table
pagination are client-side because the current list endpoint returns all
records.

### 8. Validate the application

Run frontend linting, unit tests, a production build, and Playwright browser
tests. Start FastAPI separately and manually verify `/health`, `/docs`,
`/placements`, and representative analytics endpoints against the intended
MySQL database. There is currently no persistent backend test module.

### 9. Build and validate the Power BI report

Open [`powerbi/Placements.pbix`](powerbi/Placements.pbix) in Power BI Desktop.
Confirm its source, data model, DAX measures, report pages, and refresh mode.
Compare its totals with the API and SQL only after using the same data scope,
status denominator, filters, deduplication grain, and positive-package rule.

### 10. Prepare for deployment and handoff

Remove local secrets from the working tree, configure production database
credentials through a secret manager, set up a reverse proxy or exact CORS
policy, add authentication for student-level data, define backups and
monitoring, and document the Power BI refresh process. Build the frontend with
`npm run build` and run the backend with a production process manager rather
than development reload mode.

## Development and deployment platforms

For local development, use Git for version control, a local Python virtual
environment for FastAPI and notebooks, Node.js/npm for the React frontend, and
either local MySQL or TiDB Cloud for the database. Run FastAPI on port 8000 and
the Webpack development server on port 3000; the frontend development proxy
forwards API requests to FastAPI.

For cloud deployment, use GitHub for the complete repository, Render Static
Site for the React frontend, Render Web Service for the FastAPI backend, TiDB
Cloud for the MySQL-compatible database, and Power BI Service for the
`powerbi/Placements.pbix` report. CSV files and notebooks remain in GitHub.
No Amazon S3, custom domain, or DNS setup is required.

See the complete step-by-step guide in
[`docs/deployment_guide.md`](docs/deployment_guide.md). The deployment requires
production CORS configuration, a TiDB `placement` table, a Render backend
`DATABASE_URL`, and a frontend `API_BASE_URL` pointing to the Render backend.

## Known limitations and production checklist

Before production use, consider adding:

- Authentication and authorization for student-level records.
- Database-aware readiness checks and structured database error handling.
- Pagination and server-side search for larger tables.
- Exact CORS or reverse-proxy configuration for separately hosted frontend/API deployments.
- Automated backend tests with a controlled database or mocked data layer.
- A versioned migration and repeatable CSV import process.
- Data provenance and graduation-year labeling in the database.
- Monitoring, logging, backups, secret management, and deployment configuration.
- A verified Power BI refresh process.

## Related documentation

- [`backend/README.md`](backend/README.md) — backend setup, schemas, endpoint details, and limitations.
- [`frontend/README.md`](frontend/README.md) — frontend architecture, routes, configuration, and tests.
- [`data/README.md`](data/README.md) — dataset inventory and handling rules.
- [`docs/placement_business_requirements.md`](docs/placement_business_requirements.md) — business purpose and scope.
- [`docs/placement_kpi_dictionary.md`](docs/placement_kpi_dictionary.md) — KPI definitions and formula notes.
- [`docs/placement_project_flow.md`](docs/placement_project_flow.md) — component flow and current status.
- [`docs/fastapi_pydantic_api_plan.md`](docs/fastapi_pydantic_api_plan.md) — API planning and validation details.
- [`docs/frontend_specification.md`](docs/frontend_specification.md) — implemented frontend specification.

## License and data governance

No license or data-sharing policy is currently defined in the repository. Add an appropriate license and document authorization, privacy, retention, and access rules before publishing or deploying data that contains student-level information.
