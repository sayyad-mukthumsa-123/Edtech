# FastAPI and Pydantic Backend

## Current implementation

The backend is a FastAPI application in `backend/main.py`. It uses
`backend/schemas.py` for Pydantic response models and
`backend/database.py` for the SQLAlchemy MySQL connection.

The API reads from one MySQL table, `placement`. It does not read
project CSV files, import notebook data, choose between observed/synthetic
datasets, create database tables, or execute the SQL scripts automatically.
All rows already in the configured MySQL table are in the API's data scope.

For full beginner setup, response examples, schema details, KPI rules, and
endpoint descriptions, see the [backend README](../backend/README.md).

## Endpoints

The following paths are registered by the current application:

| Method and path | Function | Behavior |
|---|---|---|
| `GET /` | `home` | Returns a short API-running message. |
| `GET /health` | `health` | Returns process health; it does not test the database connection. |
| `GET /placements` | `list_placements` | Reads all rows ordered by `Student_ID` and validates them as `PlacementRecord` models. |
| `GET /placements/{Student_ID}` | `get_placement` | Reads one row; returns `404 Not Found` if the ID is absent. |
| `GET /api/v1/placement/summary` | `analytics_placement_summary` | Returns total, placed, and not-placed counts and computed status counts/rate. |
| `GET /api/v1/placement/status-counts` | `placement_status_counts` | Returns counts for all status values, including null/unrecognized values. |
| `GET /api/v1/placement/by-branch` | `placement_by_branch` | Returns placement groups by branch, including missing group count. |
| `GET /api/v1/placement/by-graduation-year` | `placement_by_graduation_year` | Returns placement groups by graduation year, including missing group count. |
| `GET /api/v1/placement/by-group/{dimension}` | `placement_by_group` | Groups by internship, CGPA, active backlogs, projects, or certifications. |
| `GET /api/v1/placement/academic-summary` | `placement_academic_summary` | Returns academic averages and available-value counts by placement status. |
| `GET /api/v1/placement/packages` | `placement_packages` | Returns valid package count, average, median, and highest package. |
| `GET /api/v1/placement/companies` | `placement_companies` | Returns placed-record counts by company and missing-company count. |
| `GET /api/v1/placement/job-roles` | `placement_job_roles` | Returns placed-record counts and package statistics by role. |
| `GET /api/v1/placement/locations` | `placement_locations` | Returns placed-record counts by location and missing-location count. |
| `GET /api/v1/placement/internship-gap` | `placement_internship_gap` | Compares Yes/No internship group rates and reports excluded internship values. |

### Analytics filters and calculation scope

Each analytics endpoint accepts these optional query parameters:

```text
graduation_year: int | None = None
branch: str | None = None
```

FastAPI interprets these scalar parameters as optional query parameters. If
both are omitted, all database rows are considered. If both are supplied, a
row must match both. The shared `_filtered_rows` helper:

1. Loads all columns from `placement`.
2. Rejects a row with a missing/blank `Student_ID`.
3. Applies the supplied filters.
4. Keeps one row for each `(Student_ID, Graduation_Year)` pair.

The ordinary record endpoints do not use this analytics deduplication.

`dimension` is a path parameter restricted to `internship`, `cgpa`,
`active_backlogs`, `projects`, and `certifications`. FastAPI returns
`422 Unprocessable Entity` for an unsupported value.

### Analytics rules in code

- Placement rates use exact `Placed` and `Not Placed` values only. Unknown
  statuses remain in total counts but are excluded from the rate denominator.
  The rate is null if there are no known statuses.
- Packages include only records with status `Placed` and positive,
  non-missing `Package_LPA`.
- Company, job-role, and location category breakdowns include placed records
  only. Missing category counts refer to placed records with missing values.
- Internship gap compares exact `Yes` and `No` groups. Other/missing values
  are counted as excluded.
- These are descriptive statistics. The table has no eligibility field and
  the API does not calculate an official eligible-student rate.

## Pydantic schemas

`PlacementRecord` is the response schema for the record list and
individual-record endpoints. It has 18 database fields: `Student_ID`, `Gender`, `Branch`,
`Graduation_Year`, `Class_10_Percentage`, `Class_12_Percentage`, `CGPA`,
`Active_Backlogs`, `Internship`, `Projects`, `Certifications`,
`Placement_Status`, `Company`, `Job_Role`, `Package_LPA`, `Placement_Type`,
`Placement_Season`, and `Location`.

- `Student_ID` is required and cannot be blank or whitespace-only.
- Optional school percentages are constrained to 0–100.
- Optional backlog, project, and certification counts cannot be negative.
- CGPA and package values have no approved domain bound in this response
  schema. Analytics package calculations separately require a positive package
  and a placed status.

Reusable `Annotated` aliases in `schemas.py` are `StudentId`, `Percentage`,
`NonNegativeInt`, `PlacementRate`, and `PositivePackage`.

The principal response models are:

| Model | Use |
|---|---|
| `AnalyticsContext` | Carries the optional year and branch filters into analytics responses. |
| `AnalyticsPlacementSummary` | Overall counts and computed known-status count, unknown-status count, and placement rate. |
| `StatusCount`, `StatusCountsResponse` | Status counts and filter context. |
| `GroupPlacementSummary`, `GroupBreakdown` | A group value's counts/rate and a list of groups with missing-group coverage. |
| `AcademicStatusSummary`, `AcademicSummary` | Academic averages and available-value counts by status. |
| `PackageSummary` | Package count and average, median, and highest package. |
| `CategoryPlacementCount`, `CategoryBreakdown` | Category counts, optional role-package metrics, and missing-category coverage. |
| `InternshipGap` | Yes/No group summaries, percentage-point gap, and excluded count. |

Field validators check individual values. Model validators check related
fields, such as group counts not exceeding totals, average/count consistency,
and package values matching their count. Summary and group rate/count values
are Pydantic `computed_field`s and are included in API serialization.

## Database configuration and errors

`database.py` uses SQLAlchemy's `mysql+pymysql` driver and the environment
variables `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and optional `DB_HOST`
(`localhost` by default) and `DB_PORT` (`3306` by default). It loads a local
`.env` using `python-dotenv`. Do not commit credentials.

The target database and `placement` table must already exist and match the
queries and schemas. The API does not run migrations, create tables, or provide
record creation, update, or deletion routes.

## Running and checking the API

From the project root on Windows PowerShell:

```powershell
py -m venv .venv-backend
.\.venv-backend\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
python -m uvicorn main:app --app-dir backend --reload
```

Open `http://127.0.0.1:8000/docs` for Swagger UI,
`http://127.0.0.1:8000/openapi.json` for OpenAPI, and
`http://127.0.0.1:8000/health` to check that the application responds.

Mocked route checks do not prove that the configured MySQL service, table
schema, or live data are valid. No persistent backend test module is currently
present in the project; use a real database only in an explicitly configured
development environment.

## Project documentation references

- [Business requirements](placement_business_requirements.md)
- [KPI dictionary](placement_kpi_dictionary.md)
- [Project flow](placement_project_flow.md)
- [Backend README](../backend/README.md)
- [Backend dependency list](../backend/requirements.txt)
