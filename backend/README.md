# Placement Analytics Backend

This directory contains the project's FastAPI backend. It exposes read-only
placement-record and analytics endpoints backed by a MySQL table named
`placement`.

The backend does not read the project CSV files, run the notebooks, execute the
SQL scripts, connect to Power BI, or create/update/delete database records.
Every record in the configured MySQL table is in the API's data scope.

## Backend files

| File | Responsibility |
|---|---|
| [`main.py`](main.py) | FastAPI application, SQL queries, filtering, deduplication, and analytics calculations. |
| [`schemas.py`](schemas.py) | Pydantic response models, field constraints, computed fields, and response validation. |
| [`database.py`](database.py) | Loads database settings, creates the SQLAlchemy MySQL engine, and provides a connection-test helper. |
| [`../requirements.txt`](../requirements.txt) | Shared notebook and backend Python dependencies. |

## Technology and dependencies

- FastAPI `>=0.115,<1.0`
- Pydantic `>=2.7,<3.0`
- Uvicorn `>=0.30,<1.0`
- SQLAlchemy `>=2.0,<3.0`
- PyMySQL `>=1.1,<2.0`
- `python-dotenv` `>=1.0,<2.0`
- HTTPX `>=0.27,<1.0` for API/client testing support

The database driver is SQLAlchemy's `mysql+pymysql` dialect. The application
does not use an ORM model or migration framework; it executes parameterized
SQL text queries against the existing `placement` table.

## Backend environment setup on Windows PowerShell

The backend can run in the project's existing `.venv` or in a separate
`.venv-backend`. A separate environment keeps backend packages isolated from
the notebook environment and is the recommended setup.

### Recommended: create a dedicated backend environment

Run these commands from the project root (`Edtech`):

```powershell
py -m venv .venv-backend
.\.venv-backend\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

After activation, PowerShell should show `(.venv-backend)` in the prompt.

### Use an existing project environment

If `(.venv)` is already active, do not run `npm start` for the backend. Install
the Python backend dependencies into that activated environment:

```powershell
python -m pip install -r requirements.txt
```

If the environment is not active, activate it from the project root:

```powershell
.\.venv\Scripts\Activate.ps1
```

### Configure the local `.env` file

Create or update `.env` in the project root. Use your own MySQL credentials;
the following is a template and must not be committed with real secrets:

```dotenv
DATABASE_URL=mysql+pymysql://your_mysql_username:your_mysql_password@localhost:3306/placement_career_analytics
```

`database.py` calls `load_dotenv()`, so these values are loaded when the API
starts. The MySQL service must be running, and the database and `placement`
table must already exist.

You can also set values for the current PowerShell session instead of using a
`.env` file:

```powershell
$env:DATABASE_URL = "mysql+pymysql://your_mysql_username:your_mysql_password@localhost:3306/placement_career_analytics"
```

Close the terminal or remove the session variables when finished if they are
not intended to persist.

### Database environment variable

`database.py` calls `load_dotenv()`, so the project-root `.env` file may provide
these values. Environment variables take precedence according to
`python-dotenv`'s normal loading behavior.

The backend uses one required variable, `DATABASE_URL`, containing the complete
SQLAlchemy database URL (for example,
`mysql+pymysql://username:password@localhost:3306/placement_career_analytics`).

| Variable | Required | Default | Meaning |
|---|---:|---|---|
| `DB_USER` | Yes | — | MySQL username. |
| `DB_PASSWORD` | Yes | — | MySQL password. Keep it out of source control. |
| `DB_NAME` | Yes | — | MySQL database name. |
| `DB_HOST` | No | `localhost` | MySQL host. |
| `DB_PORT` | No | `3306` | MySQL port; it is converted to an integer. |

The target database must already exist and contain a compatible `placement`
table. The backend does not create the database, create the table, run
migrations, seed data, or validate connectivity during application import.

Do not copy real credentials into this README. Keep local credentials in an
ignored `.env` file or configure them in the shell/environment manager.

## Commands to run the backend

### Start from the project root

With either `.venv` or `.venv-backend` activated:

```powershell
python -m uvicorn main:app --app-dir backend --reload
```

### Start from inside `backend/`

If the terminal's current directory is `Edtech\backend`:

```powershell
python -m uvicorn main:app --reload
```

The `--reload` option automatically restarts the development server after
Python source changes. Stop it with `Ctrl+C`. For a non-reloading process,
omit `--reload`.

Do not use `npm start` in `backend/`: this backend is Python/FastAPI and has no
`package.json`.

The development server is normally available at:

- API root: <http://127.0.0.1:8000/>
- Swagger UI: <http://127.0.0.1:8000/docs>
- ReDoc: <http://127.0.0.1:8000/redoc>
- OpenAPI schema: <http://127.0.0.1:8000/openapi.json>
- Process health: <http://127.0.0.1:8000/health>

`/health` returns `{"status": "ok"}` when the FastAPI process responds. It
does not test the MySQL connection or the `placement` table.

## Data access and analytics behavior

### Record endpoints versus analytics endpoints

`GET /placements` and `GET /placements/{Student_ID}` return database rows and
do not apply analytics deduplication. The list endpoint returns every row,
ordered by `Student_ID`; it has no pagination, server-side search, or sorting
query parameters.

Analytics endpoints first load all rows from `placement`, reject a row with a
missing or blank `Student_ID`, apply the optional filters, and keep one row for
each `(Student_ID, Graduation_Year)` pair. If the same student/year appears
more than once, the first row encountered from the database query is retained.
The analytics implementation therefore performs an in-memory full-table scan
for every request.

All analytics endpoints accept these optional query parameters:

```text
graduation_year: integer
branch: string
```

When omitted, a filter includes all values. When both are supplied, a row must
match both. Example:

```text
/api/v1/placement/summary?graduation_year=2025&branch=Computer%20Science
```

Known placement statuses are exactly `Placed` and `Not Placed`. Missing or
other status values remain unknown: they count toward totals and status
breakdowns but not the known-status placement-rate denominator.

Package statistics include only rows with status `Placed` and a positive,
non-missing `Package_LPA`. Zero, negative, missing, and unplaced package values
are excluded. Averages, medians, maximums, rates, and percentage-point gaps
are rounded to two decimals where the implementation rounds them.

## HTTP endpoints

| Method and path | Purpose |
|---|---|
| `GET /` | Returns `{"message": "API is running"}`. |
| `GET /health` | Returns process health only: `{"status": "ok"}`. |
| `GET /placements` | Returns all validated placement rows ordered by `Student_ID`. |
| `GET /placements/{Student_ID}` | Returns one validated row or `404` with `Placement record not found`. |
| `GET /api/v1/placement/summary` | Returns total, placed, not-placed, known-status, unknown-status, and known-status rate values. |
| `GET /api/v1/placement/status-counts` | Counts every status value, including `null` and unrecognized values. |
| `GET /api/v1/placement/by-branch` | Groups counts and known-status rates by branch and reports missing branches. |
| `GET /api/v1/placement/by-graduation-year` | Groups counts and known-status rates by graduation year and reports missing years. |
| `GET /api/v1/placement/by-group/{dimension}` | Groups outcomes by a supported readiness dimension. |
| `GET /api/v1/placement/academic-summary` | Reports Class 10, Class 12, and CGPA averages and available-value counts by recorded placement status. |
| `GET /api/v1/placement/packages` | Reports valid package count, average, median, and highest package in LPA. |
| `GET /api/v1/placement/companies` | Counts placed records by non-empty company and reports missing company coverage. |
| `GET /api/v1/placement/job-roles` | Counts placed records by job role and includes valid-package statistics per role. |
| `GET /api/v1/placement/locations` | Counts placed records by non-empty location and reports missing location coverage. |
| `GET /api/v1/placement/internship-gap` | Compares exact `Yes` and `No` internship groups and reports the percentage-point gap and excluded values. |

### Supported group dimensions

The `dimension` path parameter is restricted by FastAPI to:

```text
internship
cgpa
active_backlogs
projects
certifications
```

An unsupported dimension produces FastAPI validation response `422
Unprocessable Entity`.

### Endpoint-specific rules

- Branch, graduation-year, and readiness group summaries include unknown
  statuses in `total_students`, while `placement_rate` uses only the known
  statuses in that group.
- Missing group values are excluded from `groups` and counted in
  `missing_group_count`.
- Academic summaries group by every recorded `Placement_Status`, including
  missing and unrecognized values. Each average includes a separate count of
  non-missing numeric values.
- Company, job-role, and location groups contain placed records only. Missing
  category counts also refer to placed records only.
- Job-role package metrics include `valid_package_count`, average package, and
  median package for each role. Company and location groups do not include
  package metrics.
- Internship comparison includes only exact `Internship == "Yes"` and
  `Internship == "No"` groups. Other and missing internship values are counted
  in `excluded_internship_count`.

## Response schemas

All endpoint response models are defined in [`schemas.py`](schemas.py) and are
used as FastAPI `response_model` declarations.

### `PlacementRecord`

The list and detail endpoints return these fields:

| Field | Type and validation |
|---|---|
| `Student_ID` | Required non-empty string; whitespace-only values are rejected. |
| `Gender`, `Branch`, `Internship`, `Placement_Status`, `Company`, `Job_Role`, `Placement_Type`, `Placement_Season`, `Location` | Optional strings. |
| `Graduation_Year` | Optional integer. |
| `Class_10_Percentage`, `Class_12_Percentage` | Optional numbers from 0 to 100. |
| `CGPA`, `Package_LPA` | Optional numbers with no general upper/lower bound in `PlacementRecord`. Package analytics separately require a positive value. |
| `Active_Backlogs`, `Projects`, `Certifications` | Optional non-negative integers. |

### Analytics response models

| Model | Main fields |
|---|---|
| `AnalyticsPlacementSummary` | `total_students`, `placed_count`, `not_placed_count`, computed `known_status_count`, `unknown_status_count`, and `placement_rate`. |
| `StatusCountsResponse` | Filter context plus `counts` containing `status` and `student_count`. |
| `GroupBreakdown` | Filter context, `groups`, and `missing_group_count`. Each group includes counts and computed known-status rate fields. |
| `AcademicSummary` | Filter context plus academic status groups with averages and available-value counts. |
| `PackageSummary` | Filter context, `valid_package_count`, `average_package_lpa`, `median_package_lpa`, and `highest_package_lpa`. |
| `CategoryBreakdown` | Filter context, category groups, and `missing_category_count`; job-role groups also include package metrics. |
| `InternshipGap` | Two internship group summaries, `placement_rate_gap_percentage_points`, and `excluded_internship_count`. |

Pydantic model validators enforce non-negative counts, count/total
consistency, percentage bounds, matching average/count presence, and package
summary consistency. Computed fields are included in serialized responses.

## Database implementation

`database.py` builds a SQLAlchemy URL with:

```text
mysql+pymysql://DB_USER:DB_PASSWORD@DB_HOST:DB_PORT/DB_NAME
```

The engine uses `echo=False` and `pool_pre_ping=True`. `test_connection()`
executes `SELECT 1`, but no route currently calls this helper. Database
connections are opened with a context manager for each request.

The SQL assumes the table is named `placement` and that its column names match
the fields returned by [`PlacementRecord`](schemas.py), including:

```text
Student_ID, Gender, Branch, Graduation_Year,
Class_10_Percentage, Class_12_Percentage, CGPA,
Active_Backlogs, Internship, Projects, Certifications,
Placement_Status, Company, Job_Role, Package_LPA,
Placement_Type, Placement_Season, Location
```

The backend does not verify the live schema, primary keys, uniqueness
constraints, indexes, data provenance, or whether rows belong to the intended
graduation years. Verify those separately before deployment.

## Error and limitation behavior

- A missing student detail returns HTTP `404`.
- An unsupported analytics group dimension returns HTTP `422`.
- Invalid database rows can fail response validation or raise during analytics
  conversion.
- Database connection/query failures are not converted into a custom error
  format by the application.
- Missing `Student_ID` values in analytics input raise a `ValueError`.
- The API has no authentication, authorization, CORS middleware, rate limiting,
  pagination, server-side record search, or database readiness endpoint.
- `/health` is process health, not database health.
- There are no write endpoints or migrations.

The frontend's local Webpack development server proxies `/api`, `/placements`,
and `/health` to `http://127.0.0.1:8000`. A separately hosted frontend needs
an appropriate deployment proxy or explicit CORS configuration; this backend
currently does not configure CORS itself.

## Testing and verification

No persistent backend test module is currently committed in this directory.
The `httpx` dependency is available for API tests, but installing it does not
create tests automatically.

Useful manual checks after starting the server:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/openapi.json
```

For a real data check, confirm that the MySQL service is running, the
environment variables point to the intended database, and the `placement`
table exists before requesting `/placements` or analytics routes.

## Production checklist

Before publishing this API or its results:

1. Validate the live MySQL schema and data provenance.
2. Keep credentials outside source control and rotate any exposed local
   credentials.
3. Add database-aware readiness checks and structured database error handling.
4. Add authentication/authorization before exposing student-level records.
5. Add pagination and server-side search for large placement tables.
6. Configure exact CORS/reverse-proxy rules when frontend and backend use
   separate origins.
7. Add automated backend tests against a controlled test database or mocked
   database layer.
8. Confirm that SQL, notebooks, the API, and Power BI use the same source,
   grain, filters, status denominator, and package rules before comparing KPIs.
