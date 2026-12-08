# Engineering Placement Analytics: Business Requirements

## Purpose

Provide the placement team and academic leadership with descriptive summaries
of recorded engineering placement outcomes. The project supports reviewing
cohorts, branches, academic/readiness groups, companies, roles, locations, and
package values. Group comparisons can identify patterns for further review;
they do not prove causes or predict an individual student's outcome.

## Audience and intended use

- Placement teams monitor recorded outcomes and explore areas for further
  investigation or support.
- Academic and program leaders review aggregate cohort and branch patterns.
- Analysts compare calculations across Python notebooks, SQL, the FastAPI
  service, and Power BI when those data sources and measures have been
  validated.

## Current project data paths

The project has separate file-based analysis and database-backed application
workflows:

1. The Python notebooks read
   `data/raw/Engineering_Placement_Final.csv` and perform cleaning and analysis
   in memory.
2. `data/raw/Engineering_Placement_2026_Synthetic.csv` is a separate synthetic
   file. It is not read by the current notebooks or FastAPI endpoints.
3. The FastAPI backend reads from one MySQL table named `placement`. It does
   not read CSV files, select an observed/synthetic dataset, or load CSV data
   into MySQL. Manual SQL scripts remain separate from the API.
4. SQL scripts are separate manual database scripts. The current SQL files
   include analysis queries and a staging-to-table 2026 import workflow; they
   are not automatically run by the API or notebooks.
5. `powerbi/Placements.pbix` exists, but its connection configuration,
   measures, and refresh behavior have not been verified.
6. The implemented React frontend under `frontend/` reads from FastAPI. It
   provides dashboard, cohort, readiness, employer, compensation, student-list,
   and student-detail views; it does not create or edit records.

The MySQL table's actual schema, contents, and constraints must be checked in
the target environment. The API's database name and credentials are configured
with environment variables; the API does not create the database or table.

## Business questions

1. How many records have each placement status?
2. Among records with a known status, what percentage are recorded as placed?
3. How do counts and known-status placement rates compare by branch and
   graduation year?
4. How do outcomes compare across internship, CGPA, backlog, project, and
   certification groups?
5. How do Class 10, Class 12, and CGPA averages vary by placement status?
6. Which companies, job roles, and locations have the most recorded placements?
7. What are the average, median, and highest valid package values, and how many
   package records support the calculations?
8. How do the recorded placement rates compare for students with and without
   internships?

## Shared business definitions

- A placement outcome is known only when `Placement_Status` is exactly
  `Placed` or `Not Placed`. Missing or other values are unknown.
- The project has no documented eligibility or opt-out field. The available
  rate is a **known-status placement rate**, not an official placement rate
  among eligible students.
- Compensation calculations include only placed records with a positive,
  non-missing `Package_LPA`. Package units are LPA.
- Missing group or category values are not imputed. Show their coverage or
  excluded counts where the reporting surface provides them.
- Interpret group comparisons as descriptive associations. They are not
  evidence of causation, student potential, or individual employability.
- Do not treat synthetic records as observed institutional outcomes.

The exact formulas and the differences among Python, SQL, and API behavior are
documented in the [KPI dictionary](placement_kpi_dictionary.md).

## Data observations

The primary CSV currently contains 1,000 records and 18 columns. Its recorded
statuses are 625 `Placed` and 375 `Not Placed`. It contains graduation years
2021 through 2025. The separate synthetic CSV currently contains 1,000 records
for 2026, with 622 `Placed` and 378 `Not Placed` records. These are file
observations, not a guarantee about the live MySQL table or future data.

The source has no eligibility field. Company, role, placement type, season,
and location can be missing for unplaced records. Zero package values on
unplaced records are placeholders, not salaries. The cleaning notebook
converts these zero placeholders to missing in its in-memory working data.
Do not impose a CGPA range or bands without an authoritative scale definition.

## Decisions supported

- Identify cohorts or aggregate groups whose recorded outcomes merit closer
  review.
- Decide where further investigation or placement support may be useful.
- Understand employer, role, and location distributions.
- Review compensation levels together with their valid-record counts.
- Determine whether year-to-year comparisons are supported by comparable
  non-synthetic data.

## Out of scope

- Predicting placement outcomes for individual students.
- Claiming that an observed attribute caused an outcome.
- Calling the known-status rate an official eligible-student rate.
- Combining the synthetic 2026 file with observed outcomes as though they
  were real.
- Assuming that changes in a CSV automatically update MySQL or refresh Power
  BI.
