# Engineering Placement Analytics: Project Flow

## Project goal

Analyze engineering placement records and present descriptive findings to
placement and academic teams. The project includes CSV-based Python notebooks,
manual MySQL scripts, a MySQL-backed FastAPI application, and a Power BI report
file. These components do not currently share one automatic import/refresh
pipeline.

## Current project structure

```text
data/
  README.md
  raw/
    Engineering_Placement_Final.csv
    Engineering_Placement_2026_Synthetic.csv
python/
  01_data_cleaning.ipynb
  02_exploratory_analysis.ipynb
sql/
  placement_analysis.sql
  Insert_2026_data.sql
powerbi/
  Placements.pbix
frontend/
  src/
  tests/
  unit-tests/
  package.json
backend/
  main.py
  schemas.py
  database.py
docs/
  placement_business_requirements.md
  placement_kpi_dictionary.md
  placement_project_flow.md
  fastapi_pydantic_api_plan.md
  frontend_specification.md
  mlr_package_notebook.md
requirements.txt
.gitignore
```

The root `requirements.txt` contains both the notebook dependencies
(`ipykernel`, pandas, matplotlib, and seaborn) and the FastAPI/Pydantic,
Uvicorn, SQLAlchemy, MySQL driver, HTTPX, and dotenv backend dependencies. The
`.gitignore` excludes local virtual environments, caches, notebook checkpoints,
and `.env` files.

The `frontend/` directory contains the implemented React application. It is
built with Webpack and served during development on port 3000. Its API calls
use the FastAPI service through the development proxy by default. The frontend
does not create or update placement records.

## Data sources and verified file profile

- `Engineering_Placement_Final.csv` is the primary file read by both
  notebooks. It currently has 1,000 records, 18 columns, 1,000 unique student
  IDs, 625 `Placed`, and 375 `Not Placed` records across graduation years
  2021–2025.
- `Engineering_Placement_2026_Synthetic.csv` currently has 1,000 records for
  graduation year 2026, with 622 `Placed` and 378 `Not Placed` records. It is
  explicitly synthetic, and neither current notebook reads it.
- The source fields are student ID, gender, branch, graduation year, Class 10
  and Class 12 percentages, CGPA, active backlogs, internship, projects,
  certifications, placement status, company, job role, package in LPA,
  placement type, placement season, and location.
- These CSV profiles are not claims about the MySQL table.

Preserve the source files. Notebook cleaning is performed on in-memory
DataFrames and does not update the source CSVs or write a cleaned CSV.

## Component data flows

### Python notebooks

`python/01_data_cleaning.ipynb` reads the primary CSV, profiles it, checks
quality, and creates a cleaned working DataFrame in memory. It treats zero
package values on `Not Placed` rows as missing for salary analysis.

`python/02_exploratory_analysis.ipynb` reads the same primary CSV and explores
placement status, group outcomes, academics, and compensation. Its exploratory
boolean-mean rates treat any status other than `Placed` as false. This is
consistent with the current CSV, which has only known statuses, but not with
the known-status denominator when future data contains missing or unrecognized
statuses. Use the KPI dictionary's formula for shared reporting.

### MySQL and SQL scripts

The SQL scripts are manually run and are separate from the notebooks and API:

- `sql/placement_analysis.sql` creates/selects
  `placement_career_analytics` and runs aggregate queries against `placement`.
- `sql/Insert_2026_data.sql` selects the same database, attempts to create
  `placement_staging` from `placement`, runs preflight checks, and inserts
  staging rows into `placement`. It does not itself document a CSV-to-staging
  import step or a transaction-controlled promotion process.

The SQL scripts assume database/table names and columns. Their live schema
compatibility has not been verified. Several analysis queries do not yet match
the known-status denominator or positive-package rules in the
[KPI dictionary](placement_kpi_dictionary.md). Review and test them against
the target database before execution. The import script can modify data; check
the target database, staging contents, duplicate IDs, and backups before
running it. Its duplicate checks use `Student_ID` alone, and its insert is not
protected against repeated execution by a transaction-controlled promotion or
an explicit duplicate-safe insert.

### FastAPI backend

The backend is a separate application. `backend/database.py` creates a
SQLAlchemy engine for `mysql+pymysql` using `DB_USER`, `DB_PASSWORD`,
`DB_HOST`, `DB_PORT`, and `DB_NAME`. It loads environment values with
`python-dotenv`. The engine does not create the database or table.

`backend/main.py` reads from the single MySQL table `placement`:

- `GET /placements` returns all rows ordered by student ID.
- `GET /placements/{Student_ID}` returns one row or `404`.
- Analytics endpoints query all rows from the table, then apply optional
  `graduation_year` and `branch` filters in Python.

The API has no CSV loader, dataset selector, synthetic/observed distinction,
automatic staging workflow, automatic import from notebooks, or record
creation/update/deletion routes. Analytics deduplicate by
`(Student_ID, Graduation_Year)`; record retrieval does not.

See the [FastAPI implementation guide](fastapi_pydantic_api_plan.md) and
[backend README](../backend/README.md) for all paths, request/response
schemas, and setup details.

### Power BI

`powerbi/Placements.pbix` is present. Its data connection, model, DAX measures,
report pages, and refresh mode have not been verified. Do not assume that it
connects to the current MySQL table or that it uses the KPI definitions in
this repository. If it uses Import mode, refresh is required to retrieve later
database changes unless a separate refresh process is configured.

### React frontend

The frontend is implemented under `frontend/src/` with routes for the
dashboard, cohort comparison, readiness, employers, compensation, student
records, and student-record detail. It reads analytics and records from
FastAPI only. Student ID search and 30-record table pagination are client-side
because `GET /placements` currently returns all rows. There is no add, edit, or
delete UI.

## Recommended analysis workflow

1. **Agree on questions and measures.** Use
   [business requirements](placement_business_requirements.md) and the
   [KPI dictionary](placement_kpi_dictionary.md).
2. **Inspect source data.** Run the cleaning notebook and review its input,
   missing values, duplicates, types, and quality checks. Keep the synthetic
   file separate from observed outcomes.
3. **Explore the primary cohort.** Run the EDA notebook and interpret results
   with group sizes and known-status denominators.
4. **Validate MySQL before use.** Confirm environment settings, database name,
   table schema, column types, keys, and current contents. The backend assumes
   a `placement` table with the fields in `backend/schemas.py`.
5. **Use SQL cautiously.** Review the analysis formulas and staging import
   before executing them. Back up the database before data changes.
6. **Run the API.** Install the root `requirements.txt`, configure environment
   variables, and start Uvicorn from the project root.
7. **Validate report consistency.** Compare results only when source, data
   grain, filters, status denominator, and package rules match across tools.
8. **Refresh Power BI deliberately.** A database insert does not by itself
   refresh an imported Power BI model.

## Setup commands (Windows PowerShell)

Create the notebook environment from the project root:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Create and install a separate backend environment:

```powershell
py -m venv .venv-backend
.\.venv-backend\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Configure MySQL environment variables before starting the API:

```text
DB_USER
DB_PASSWORD
DB_HOST (optional; defaults to localhost)
DB_PORT (optional; defaults to 3306)
DB_NAME
```

Start the backend from the project root:

```powershell
python -m uvicorn main:app --app-dir backend --reload
```

Start the frontend in a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend is available at `http://127.0.0.1:3000`. Run its checks from
`frontend/` with `npm run lint`, `npm run build`, `npm run test:unit`, and
`npm run test:e2e`.

Use `/docs` for interactive API documentation and `/health` to check that the
API process responds. `/health` does not check MySQL connectivity.

## Current status and limitations

| Area | Current evidence | Limitation/status |
|---|---|---|
| Raw data | Two CSV files exist under `data/raw/`. | Only the primary CSV is read by the current notebooks; synthetic file is separate. |
| Python analysis | Cleaning and EDA notebooks exist. | Results are in notebook state; rerun the notebooks to refresh them. The proposed MLR notebook is not present. |
| KPI definitions | Business and KPI documents exist. | SQL and Power BI implementations need alignment/verification. |
| MySQL | Backend and SQL scripts target a `placement` table. | Actual live database schema, keys, constraints, and population are not verified by these files. |
| FastAPI | Routes, Pydantic schemas, and environment-based DB setup exist. | API runtime still depends on a valid MySQL configuration and matching table. |
| SQL import | A staging-to-placement script exists. | CSV import step and safe, repeatable transaction workflow are not established in the script. |
| Power BI | `Placements.pbix` exists. | Its source, measures, pages, and refresh configuration are unverified. |
| React frontend | Implemented pages, API module, unit tests, and Playwright tests exist under `frontend/`. | Production hosting, API routing/CORS, and live-database validation remain deployment work. |
| Automated backend tests | No persistent backend test module is currently present. | Frontend tests do not replace live-database validation. |

## Interpretation limits

There is no eligibility field, so the project cannot calculate an official
eligible-student rate. Zero package values are not salaries. Unknown status
values must not be treated as not placed. Synthetic 2026 data must not be
presented as observed results. Aggregate correlations do not establish cause
or individual employability.
