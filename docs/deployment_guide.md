# Deployment Guide

This guide describes how to deploy Engineering Placement Analytics using the
following services:

| Project part | Service | What it does |
|---|---|---|
| Source code, CSV files, notebooks, SQL, and documentation | GitHub | Stores the project and triggers deployments from Git commits. |
| React frontend | Render Static Site | Builds and serves the browser application. |
| FastAPI backend | Render Web Service | Runs the Python API publicly over HTTPS. |
| Database | TiDB Cloud | Stores the `placement` table and provides a MySQL-compatible database connection. |
| Power BI report | Power BI Service | Publishes and shares the `.pbix` report. |

No Amazon S3 bucket, custom domain, or DNS configuration is required.

## 1. Understand the deployed architecture

After deployment, the browser will communicate with the application like this:

```text
User browser
    |
    | HTTPS
    v
Render Static Site: React frontend
    |
    | HTTPS API requests
    v
Render Web Service: FastAPI backend
    |
    | TiDB Cloud connection over TLS
    v
TiDB Cloud: placement database
```

GitHub is the source repository for all project files. The CSV files and
notebooks remain versioned in GitHub; they are not uploaded to a separate file
storage service. Power BI is a separate reporting output and is published to
Power BI Service from Power BI Desktop.

## 2. Important project facts before deployment

The current backend reads the database table named `placement`. It does not
read the CSV files automatically, create tables, run migrations, or load data.
The database must therefore be prepared before the API is started.

The current frontend and backend are separate applications. In local
development, Webpack proxies requests to `http://127.0.0.1:8000`. In the cloud,
the frontend must use the public Render backend URL through the build-time
`API_BASE_URL` variable.

The current FastAPI application does not yet include CORS middleware. Since the
Render frontend and backend use different `onrender.com` origins, add exact
CORS configuration before the first production deployment. Do not use a global
wildcard origin for a student-data application.

## 3. Accounts and software required

Create or confirm access to:

1. A GitHub account and a repository for this project.
2. A Render account connected to the GitHub account.
3. A TiDB Cloud account.
4. A Power BI account with permission to publish to a workspace.
5. Python, Node.js, npm, and Power BI Desktop on the development computer.

Render and TiDB Cloud provide hosted services. You do not need to install a
Linux server, configure Nginx, create a virtual machine, or manage database
software yourself.

## 4. Prepare the repository

### 4.1 Check secrets before pushing

Do not commit the root `.env` file, database passwords, TiDB certificates, or
Power BI credentials. The repository already ignores `.env`; verify that the
file is not tracked:

```powershell
git status
git ls-files .env
```

If `.env` appears in the second command, remove it from Git tracking without
deleting the local file, then rotate any credentials that were exposed.

### 4.2 Confirm the production build locally

From the project root, start the backend against a test database and run the
backend checks. From `frontend/`, install dependencies, run linting and tests,
and create the production bundle:

```powershell
cd frontend
npm ci
npm run lint
npm run test:unit
npm run build
```

The build output should be created in `frontend/dist`. Render will generate
this directory during deployment; do not commit it unless the repository's
policy explicitly requires generated files.

### 4.3 Add production CORS configuration

Add FastAPI CORS middleware in `backend/main.py` with a value read from an
environment variable such as `FRONTEND_ORIGIN`. Set `allow_origins` to the
exact Render frontend URL after the static site has been created. Keep
credentials disabled unless the application later adds cookie-based login.

The required policy is conceptually:

```text
FRONTEND_ORIGIN=https://<your-frontend-name>.onrender.com
```

The exact implementation should be tested locally with the local frontend
origin and in Render with the final frontend origin.

## 5. Create and prepare the TiDB Cloud database

TiDB Cloud is the database service. It speaks the MySQL protocol, so the
project's SQLAlchemy `mysql+pymysql` driver can be used. TiDB is highly
compatible with MySQL 5.7 and 8.0 syntax, but database-specific features should
still be checked before migration.

### 5.1 Create a TiDB cluster

1. Sign in to TiDB Cloud.
2. Create a cluster in a region reasonably close to the Render services.
3. Choose a development or entry-level plan for initial testing.
4. Wait until the cluster status is ready.
5. Open the cluster's connection page and create a database user.
6. Save the generated host, port, username, password, database name, and TLS
   connection details in a secure password manager.

Do not put these values in GitHub, the frontend environment, or a committed
Markdown file.

### 5.2 Create the required tables in the existing database

Use the TiDB Cloud SQL editor or a MySQL-compatible client to create the target
database and the `placement` table. Review the SQL scripts in `sql/` first.
Run the relevant table-creation and data-loading statements in a controlled
order.

The database is already created in TiDB Cloud. Confirm that the database name
in `DATABASE_URL` is correct, then run
[`scripts/create_tidb_tables.py`](../scripts/create_tidb_tables.py). The script
connects directly to that existing database and creates or verifies the
production `placement` table and separate `placement_staging` table. It does
not create a database or load either CSV file.

After the tables exist, use
[`scripts/import_tidb_data.py`](../scripts/import_tidb_data.py) to validate and
import a CSV file. The script defaults to the observed primary dataset and the
`placement` table. Use `placement_staging` only when a year dataset needs
temporary review before promotion.

From the project root, the normal commands are:

```powershell
.venv/Scripts/python.exe scripts/create_tidb_tables.py
.venv/Scripts/python.exe scripts/import_tidb_data.py `
  --file data/raw/Engineering_Placement_Final.csv `
  --table placement `
  --replace
.venv/Scripts/python.exe scripts/import_tidb_data.py `
  --file data/raw/Engineering_Placement_2026.csv `
  --table placement
```

Use `--replace` only when intentionally rebuilding a destination table. In the
example above, it is used for the initial primary-data load because the table
is being initialized; the 2026 data is appended without `--replace`. The
import script rejects duplicate `Student_ID` values, validates the CSV header,
and converts blank values to `NULL`.

The table must expose these columns with compatible types:

```text
Student_ID, Gender, Branch, Graduation_Year,
Class_10_Percentage, Class_12_Percentage, CGPA,
Active_Backlogs, Internship, Projects, Certifications,
Placement_Status, Company, Job_Role, Package_LPA,
Placement_Type, Placement_Season, Location
```

Load only the intended dataset. The 2026 file is a normal next-year dataset.
It may be loaded into `placement` after its schema and data quality are
validated. Future files such as a 2027 dataset should be handled the same way,
with the graduation year preserved in the data and filename.

### 5.3 Test the TiDB connection locally

Create a local `.env` containing the TiDB SQLAlchemy URL supplied by TiDB Cloud.
The URL normally uses the MySQL dialect and TiDB's secure connection port. Use
the exact host, port, database, username, password, and TLS parameters from the
TiDB Cloud connection instructions.

Then run:

```powershell
python -m uvicorn main:app --app-dir backend
```

Check:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/placements
Invoke-RestMethod http://127.0.0.1:8000/api/v1/placement/summary
```

The process health endpoint only confirms that FastAPI is running. The
`/placements` and summary requests are the checks that verify the database
connection and table data.

## 6. Push the project to GitHub

1. Create a private GitHub repository unless the data has been approved for
   public release.
2. Add the repository as the Git remote.
3. Commit the source files, documentation, SQL, notebooks, and approved CSV
   files.
4. Push the main branch.
5. Confirm the GitHub repository does not contain `.env`, passwords, or private
   database certificates.

Render deploys from this repository and can automatically redeploy when new
   commits are pushed.

## 7. Deploy the FastAPI backend to Render

Create a Render Web Service for the Python backend.

1. In Render, choose **New > Web Service**.
2. Connect the GitHub repository.
3. Select the project branch to deploy.
4. Use the repository root as the service root directory. This is important
   because `requirements.txt` is at the project root while the application is
   in `backend/`.
5. Choose a Python runtime.
6. Set the build command to:

   ```text
   pip install -r requirements.txt
   ```

7. Set the start command to:

   ```text
   uvicorn main:app --app-dir backend --host 0.0.0.0 --port $PORT
   ```

8. Add the environment variable `DATABASE_URL` containing the TiDB Cloud
   SQLAlchemy/PyMySQL connection URL.
9. Add `FRONTEND_ORIGIN` temporarily after the frontend URL is known, or update
   it after the frontend deployment.
10. Set the health-check path to `/health`.
11. Create the service and wait for the first deployment to finish.
12. Open the generated Render backend URL and verify `/`, `/health`, `/docs`,
    `/placements`, and one analytics endpoint.

Do not use `--reload` on Render. Render supplies the public `PORT`; the
application must listen on `0.0.0.0`, not only on `127.0.0.1`.

## 8. Deploy the React frontend to Render

Create a Render Static Site for the frontend.

1. In Render, choose **New > Static Site**.
2. Select the same GitHub repository and branch.
3. Set the root directory to `frontend`.
4. Set the build command to:

   ```text
   npm ci && npm run build
   ```

5. Set the publish directory to:

   ```text
   dist
   ```

6. Add the environment variable `API_BASE_URL` with the public Render backend
   URL, for example:

   ```text
   https://<your-backend-name>.onrender.com
   ```

7. Enable SPA history fallback so routes such as `/dashboard`, `/students`,
   and `/compensation` return the frontend entry point when refreshed.
8. Create the static site and wait for the build to finish.
9. Open the generated frontend URL and test every main page, filters, student
   records, and representative API errors.

`API_BASE_URL` is embedded into the browser bundle at build time. It is not a
secret. Never place `DATABASE_URL` or any database credential in the frontend
service.

## 9. Connect the two Render services

After both services exist:

1. Copy the exact frontend URL from Render.
2. Set that URL as the backend's `FRONTEND_ORIGIN` environment variable.
3. Redeploy the backend.
4. Refresh the frontend and confirm that browser requests succeed without CORS
   errors.
5. Open browser developer tools and verify that requests go to the Render API
   URL rather than `127.0.0.1`.

If the frontend loads but shows API errors, check the frontend build variable,
the backend URL, the backend logs, the CORS origin, and the TiDB connection.

## 10. Publish the Power BI report

Power BI is separate from the React application.

1. Open `powerbi/Placements.pbix` in Power BI Desktop.
2. Confirm the report's data source points to the intended TiDB/database source
   or approved reporting source.
3. Refresh the report in Power BI Desktop.
4. Compare its totals with the FastAPI results using the same data scope,
   filters, deduplication rule, status denominator, and package-value rule.
5. Sign in to Power BI Service.
6. Choose a workspace approved for this project.
7. Publish the report from Power BI Desktop.
8. Configure credentials and scheduled refresh only if the workspace and data
   source support it.
9. Restrict report access because the dataset contains student-level records.

Publishing the `.pbix` file does not automatically synchronize it with the
React application or the CSV files. Treat Power BI refresh as a separate
operational step until an automated data pipeline is implemented.

## 11. Final deployment verification

Run this checklist after every initial deployment:

- The Render backend `/health` endpoint returns `{"status":"ok"}`.
- The backend can read the TiDB `placement` table.
- `/placements` returns the expected number of records.
- Summary totals match the validated source data.
- The frontend loads directly from its Render URL.
- Dashboard, cohorts, readiness, employers, compensation, and student pages
  load successfully.
- Browser refresh works on client-side routes.
- The browser console contains no CORS or mixed-content errors.
- No database secret appears in the frontend source or browser network data.
- Render logs contain no repeated database connection failures.
- Power BI totals have been reconciled with the API.
- Access to student-level records is limited to authorized users.

## 12. Operational limitations to address before sensitive production use

The current application is read-only but exposes student-level records without
authentication or authorization. Before using real institutional data, add
authentication, authorization, audit logging, stricter database permissions,
database-aware readiness checks, pagination, structured error handling,
backups, and a controlled data-loading/migration process.

The current `/health` endpoint checks only process availability. It does not
prove that TiDB is reachable. Use a separate readiness check or an authenticated
diagnostic procedure before treating the service as fully ready.

## Useful official documentation

- [Render Static Sites](https://render.com/docs/static-sites)
- [Render Web Services](https://render.com/docs/web-services)
- [Render service types](https://render.com/docs/service-types)
- [TiDB Cloud MySQL compatibility](https://docs.pingcap.com/tidbcloud/mysql-compatibility/)
- [TiDB connection guide](https://docs.pingcap.com/tidb/stable/dev-guide-connect-to-tidb/)
