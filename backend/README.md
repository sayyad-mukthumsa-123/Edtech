# Placement Analytics API

A beginner-friendly FastAPI backend for placement records and analytics. It
uses one MySQL table named `placement`; it does not read placement data from CSV
files or split records into named datasets.

## What the backend does

- Reads placement records from MySQL.
- Validates individual placement records with Pydantic.
- Calculates descriptive placement summaries from the records in the table.
- Supports optional graduation-year and branch filters on analytics endpoints.

The backend is organized into three main files:

| File | Purpose |
|---|---|
| `main.py` | Defines the FastAPI application, endpoints, database queries, and analytics calculations. |
| `schemas.py` | Defines Pydantic response models, validation rules, and computed fields. |
| `database.py` | Reads database settings from environment variables and creates the SQLAlchemy MySQL connection. |

## Requirements and setup

The backend uses FastAPI, Pydantic 2, SQLAlchemy, PyMySQL, `python-dotenv`, and
Uvicorn. Install the dependencies from the project root:

```powershell
py -m venv .venv-backend
.venv-backend\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
```

Configure these environment variables for the MySQL connection:

| Variable | Purpose |
|---|---|
| `DB_USER` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `DB_HOST` | MySQL host; defaults to `localhost` |
| `DB_PORT` | MySQL port; defaults to `3306` |
| `DB_NAME` | MySQL database name |

`database.py` loads variables from the environment and calls `load_dotenv()` to
read a local `.env` file when present. Keep database credentials out of source
control. The MySQL database must contain a `placement` table with the columns
used by the API, including `Student_ID` and the placement fields listed in
[`schemas.py`](schemas.py).

Start the API from the project root:

```powershell
python -m uvicorn main:app --app-dir backend --reload
```

The API is available at <http://127.0.0.1:8000>. Interactive API documentation
is at <http://127.0.0.1:8000/docs>, and the generated OpenAPI schema is at
<http://127.0.0.1:8000/openapi.json>.

## API endpoints

All paths below are relative to the API base URL. Analytics endpoints accept
the optional query parameters `graduation_year` and `branch`:

- No filters: analyze all rows, with analytics counting each student once per
  graduation year.
- Only `graduation_year`: analyze that year across branches.
- Only `branch`: analyze that branch across years.
- Both: include rows matching both values.

Example: `/api/v1/placement/summary?graduation_year=2025&branch=Computer%20Science`

| Method and path | Function | What it returns |
|---|---|---|
| `GET /` | `home` | A small message confirming the API is running. |
| `GET /health` | `health` | A small health response. This checks that the API process responds; it does not test the MySQL connection. |
| `GET /placements` | `list_placements` | All rows from `placement`, ordered by `Student_ID`, as a list of validated `PlacementRecord` objects. |
| `GET /placements/{Student_ID}` | `get_placement` | One matching placement record. Returns `404 Not Found` when there is no match. |
| `GET /api/v1/placement/summary` | `analytics_placement_summary` | Total, placed, and not-placed counts; computed known/unknown status counts and placement rate. |
| `GET /api/v1/placement/status-counts` | `placement_status_counts` | Counts for every status value, including missing or unrecognized values. |
| `GET /api/v1/placement/by-branch` | `placement_by_branch` | Student counts and placement rates grouped by branch, plus the number with no branch value. |
| `GET /api/v1/placement/by-graduation-year` | `placement_by_graduation_year` | Student counts and placement rates grouped by graduation year, plus the number with no year. |
| `GET /api/v1/placement/by-group/{dimension}` | `placement_by_group` | Student counts and rates for the requested supported dimension. |
| `GET /api/v1/placement/academic-summary` | `placement_academic_summary` | Class 10, Class 12, and CGPA averages and available-value counts, grouped by placement status. |
| `GET /api/v1/placement/packages` | `placement_packages` | Valid package count, average, median, and highest package. |
| `GET /api/v1/placement/companies` | `placement_companies` | Placed-student counts grouped by company, including a count of missing company values. |
| `GET /api/v1/placement/job-roles` | `placement_job_roles` | Placed-student counts by job role and package statistics for valid packages. |
| `GET /api/v1/placement/locations` | `placement_locations` | Placed-student counts grouped by location, including a count of missing location values. |
| `GET /api/v1/placement/internship-gap` | `placement_internship_gap` | Placement rates for `Yes` and `No` internship values, their percentage-point difference, and the number of excluded values. |

The supported `dimension` values for
`GET /api/v1/placement/by-group/{dimension}` are:
`internship`, `cgpa`, `active_backlogs`, `projects`, and `certifications`.
Unsupported values are rejected by FastAPI validation with `422 Unprocessable
Entity`.

### Placement calculation rules

- Placement rates use only exact `Placed` and `Not Placed` statuses. Other or
  missing status values are counted as unknown and are not included in the
  placement-rate denominator. A zero denominator produces a `null` rate.
- Package calculations include only `Placed` records with a positive,
  non-missing `Package_LPA`. Zero and non-placed packages are excluded.
- Category breakdowns for companies, roles, and locations include placed
  records only.
- The internship comparison includes only exact `Yes` and `No` values; other
  and missing values are reported in `excluded_internship_count`.
- Analytics use `_filtered_rows`, which rejects missing student IDs and
  deduplicates by `(Student_ID, Graduation_Year)`. The record-list endpoint
  returns database rows without this analytics deduplication.

## Pydantic models and schemas

Pydantic models are defined in `schemas.py`. The `response_model` on each
endpoint documents its response in OpenAPI and validates the data returned by
the endpoint.

### PlacementRecord response model

`PlacementRecord` validates a student placement row returned by the list and
detail endpoints. It contains these database fields:

`Student_ID`, `Gender`, `Branch`, `Graduation_Year`, `Class_10_Percentage`,
`Class_12_Percentage`, `CGPA`, `Active_Backlogs`, `Internship`, `Projects`,
`Certifications`, `Placement_Status`, `Company`, `Job_Role`, `Package_LPA`,
`Placement_Type`, `Placement_Season`, and `Location`.

`Student_ID` is required. Other fields are optional to allow missing source
values. Pydantic field constraints and validators enforce:

- Student IDs cannot be empty or whitespace-only.
- Class 10 and Class 12 percentages must be between 0 and 100 when supplied.
- Backlog, project, and certification counts cannot be negative.
- Missing values for optional fields are represented as `None`.

### Response models

| Model | Purpose |
|---|---|
| `AnalyticsContext` | Shared optional `graduation_year` and `branch` fields returned by analytics responses. |
| `AnalyticsPlacementSummary` | Overall student and status counts, with computed known-status count, unknown-status count, and placement rate. |
| `StatusCount` / `StatusCountsResponse` | A status value and its student count, returned as a list with filter context. |
| `GroupPlacementSummary` | Counts and computed placement rate for one group value. |
| `GroupBreakdown` | A list of group summaries and a count of records missing the group value. |
| `AcademicStatusSummary` / `AcademicSummary` | Academic averages and the number of available values for each measure, grouped by placement status. |
| `PackageSummary` | Valid package count and package average, median, and maximum. |
| `CategoryPlacementCount` / `CategoryBreakdown` | Placed-student counts by a category, optionally including package information, plus a missing-category count. |
| `InternshipGap` | Internship group summaries, their placement-rate difference, and excluded internship count. |

The schemas use reusable `Annotated` aliases (`StudentId`, `Percentage`,
`NonNegativeInt`, `PlacementRate`, and `PositivePackage`) to apply constraints
consistently. Field validators check a single field; model validators check
related fields together, such as a count not exceeding its total.

`AnalyticsPlacementSummary` and `GroupPlacementSummary` use Pydantic computed
fields for `known_status_count`, `unknown_status_count`, and `placement_rate`.
These values are calculated from the regular model fields rather than supplied
when constructing the model. Pydantic includes computed fields in serialized
responses.

## Database behavior and errors

The SQLAlchemy engine in `database.py` connects using the `mysql+pymysql`
driver, loads local environment values with `python-dotenv`, and enables
connection pre-ping. `main.py` reads from the single `placement` table. No CSV
data is loaded by the API, and the API does not provide record creation,
update, or deletion routes.

The API assumes the MySQL table column names and data types match the fields
and SQL in `main.py`. Verify the live table schema before running against a
database.

## Testing

When backend test files are present, run them from the project root with:

```powershell
python -m unittest discover -s backend -p "test_*.py"
```

API checks using mocked database responses do not verify the live MySQL
connection. Use the `GET /health` endpoint to check the API process and run a
database connection check separately when needed.
