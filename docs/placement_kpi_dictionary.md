# Engineering Placement Analytics: KPI Dictionary

## Purpose and source scope

This document defines the business meaning of placement measures and records
how the current project components implement them.

The project has two separate data paths:

- The Python notebooks read `data/raw/Engineering_Placement_Final.csv`.
- The FastAPI backend reads the MySQL `placement` table only. It does not read
  either CSV file or distinguish observed and synthetic records.

The separate `data/raw/Engineering_Placement_2026_Synthetic.csv` contains
synthetic 2026 records. The current notebooks use the primary CSV, and the API
does not load the synthetic file. Confirm and label data provenance before
importing any file into MySQL or including it in Power BI.

Current observed file profile: 1,000 rows, 18 columns, 1,000 unique student
IDs, 625 `Placed`, 375 `Not Placed`, and graduation years 2021–2025. The
  synthetic file currently has 1,000 rows for 2026, with 622 `Placed` and 378
  `Not Placed` records. These are current file profiles; they do not describe
  the live MySQL table.

## Shared terms and rules

### Student/cohort grain

- For one graduation-year cohort, count each `Student_ID` once.
- When multiple years are analyzed together and IDs can recur, use
  `(Student_ID, Graduation_Year)` as the cohort-record key unless the data
  owner supplies a different persistent student key.
- Do not add year-level counts to claim a multi-year unique headcount.
- The current API's `_filtered_rows` removes repeated `(Student_ID,
  Graduation_Year)` keys before analytics. `GET /placements` returns all
  database rows without this analytics deduplication.
- The API does not include a data-source or synthetic/observed filter. All
  records in the configured MySQL `placement` table are in scope.

### Placement status and rate

- Known outcomes are exact `Placed` and `Not Placed` values.
- Missing and unrecognized values are unknown: include them in the total and
  report their count, but exclude them from the known-status rate numerator
  and denominator.
- **Known-status placement rate**:

  `placed count / (placed count + not-placed count) * 100`

- Return an undefined/null rate if the known-status denominator is zero.
- The source does not identify eligible students. Do not describe this
  measure as an official eligible-student placement rate.

### Package validity

- Include a package only when status is exactly `Placed` and
  `Package_LPA` is present and greater than zero.
- Exclude zero, negative, and missing package values from compensation
  measures.
- Report the number of valid package records with package summaries.
- The source uses zero as a placeholder for unplaced package values. The
  cleaning notebook changes those placeholders to missing in its in-memory
  cleaned DataFrame; it does not overwrite the source CSV.

### Missing data and interpretation

- Do not impute missing branch, internship, academic, employer, role,
  location, status, or package values for these summaries.
- Report missing coverage when the output supports it.
- Calculate from available unrounded values, then round displayed averages,
  rates, and package values to two decimals.
- Group differences are descriptive associations, not causes or predictions.
- The project has no approved CGPA scale or bands. Do not impose a CGPA bound
  or banding rule based only on observed values.

## KPI definitions

| KPI | Business definition | Reporting notes |
|---|---|---|
| Total cohort records | Distinct cohort records at the selected grain. | Includes unknown placement statuses. For multi-year data, distinguish cohort records from unique people. |
| Placed records | Cohort records with exact status `Placed`. | Count each cohort key once. |
| Not-placed records | Cohort records with exact status `Not Placed`. | Count each cohort key once. |
| Unknown-status records | Cohort records with missing or unrecognized status. | Do not treat unknown as not placed. |
| Known-status placement rate | Placed records divided by placed plus not-placed records, multiplied by 100. | Null/blank when no known outcomes; not an eligible-student rate. |
| Placement rate by branch/year | Apply the known-status formula within each branch or year. | Apply report filters before calculating both numerator and denominator. Report missing group values separately. |
| Placement rate by group | Apply the known-status formula within the selected internship, CGPA, backlog, project, or certification value. | Do not combine group values unless a defined grouping rule exists. |
| Academic averages | Mean of non-missing Class 10 percentage, Class 12 percentage, and CGPA for each placement-status group. | Report the non-missing value count for each measure. Do not infer a CGPA scale. |
| Average package | Mean of valid placed-record `Package_LPA` values. | Include the valid package count. |
| Median package | Median of valid placed-record `Package_LPA` values. | Include the valid package count. |
| Highest package | Maximum valid placed-record `Package_LPA`. | Review unusually high values against source records; do not remove without evidence. |
| Company breakdown | Number of placed records per non-missing company value. | This is a placement-record count, not a distinct recruiter count. Missing placed-record company values are reported separately by the API. |
| Job-role breakdown | Number of placed records per non-missing role, with valid package count, average, and median by role. | Missing role coverage is reported separately. |
| Location breakdown | Number of placed records per non-missing location. | Missing placed-record location values are reported separately by the API. |
| Internship placement-rate gap | `Yes` internship known-status rate minus `No` internship known-status rate, in percentage points. | Only exact `Yes` and `No` groups are compared; other/missing values are excluded and counted. |

## Current FastAPI implementation

Analytics routes support optional `graduation_year` and `branch` query
parameters. Both omitted means all records in MySQL; supplying both applies
both filters. Analytics first deduplicate by `(Student_ID, Graduation_Year)`.

| Endpoint | Current calculation/output |
|---|---|
| `GET /api/v1/placement/summary` | Total, placed, and not-placed counts; computed known/unknown counts and known-status rate. |
| `GET /api/v1/placement/status-counts` | Counts every status, including null and unrecognized statuses. |
| `GET /api/v1/placement/by-branch` | Known-status group counts/rates by branch, plus missing branch count. |
| `GET /api/v1/placement/by-graduation-year` | Known-status group counts/rates by year, plus missing-year count. |
| `GET /api/v1/placement/by-group/{dimension}` | Known-status group counts/rates for internship, CGPA, active backlogs, projects, or certifications; unsupported dimensions are rejected. |
| `GET /api/v1/placement/academic-summary` | Academic averages and non-missing counts by each recorded placement status. |
| `GET /api/v1/placement/packages` | Valid placed package count, average, median, and highest package. |
| `GET /api/v1/placement/companies` | Placed record count by company and missing-company count. |
| `GET /api/v1/placement/job-roles` | Placed record count, valid package count, average and median package by job role, and missing-role count. |
| `GET /api/v1/placement/locations` | Placed record count by location and missing-location count. |
| `GET /api/v1/placement/internship-gap` | Yes/No internship group summaries, rate difference, and excluded internship count. |

In the branch/year/group summaries, `total_students` includes unknown statuses;
the computed `known_status_count` is the rate denominator. Academic averages
are grouped by status, including unknown/null statuses. Company, role, and
location breakdowns count placed rows only.

## Current consistency notes and known differences

The business definitions above are the intended shared meaning. The current
implementations are not all aligned:

- `python/01_data_cleaning.ipynb` reads the primary CSV and performs checks and
  in-memory cleaning. `python/02_exploratory_analysis.ipynb` also reads the
  primary CSV; some EDA rates use the mean of a `Placed` boolean, which would
  treat an unknown status as not placed if one appears.
- The current primary CSV has only the two known status values, so that EDA
  behavior does not change its current rate. Use explicit known-status
  denominators when unknown statuses may be present.
- `sql/placement_analysis.sql` contains legacy aggregate queries. Some rates
  use all rows as the denominator, some formulas count every non-`Placed`
  status as not placed, and the package query does not consistently enforce a
  positive package. Do not treat its results as matching the definitions
  above until revised and checked against the live schema.
- `sql/Insert_2026_data.sql` attempts to create a staging table and inserts its
  rows into `placement`. Its duplicate checks use `Student_ID` alone, and its
  insert is not an explicitly duplicate-safe, transaction-controlled
  promotion. It is a manual SQL script, not part of FastAPI. Review its data
  provenance and target schema before running it.
- The Power BI file exists, but its source connection, DAX measures, filters,
  and refresh behavior have not been verified.

## Validation checklist

Before publishing a KPI, confirm:

1. The source and provenance (CSV, MySQL, and observed/synthetic status) are
   explicit.
2. The same cohort key and filters are used throughout the calculation.
3. Only exact `Placed` and `Not Placed` values enter the placement-rate
   denominator.
4. Unknown statuses and missing group values are visible rather than
   reclassified.
5. Package calculations require a placed record and positive non-missing
   package and include the supporting count.
6. Results from notebooks, SQL, the API, and Power BI are compared only after
   confirming they use the same source, grain, and filters.
7. Findings are presented descriptively, not as causal or individual
   predictions.
