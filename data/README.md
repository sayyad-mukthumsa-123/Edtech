# Placement Data

This directory contains the CSV inputs used by the project under [`raw/`](raw/).

## Available datasets

| File | Rows | Columns | Graduation years | Status counts | Use |
|---|---:|---:|---|---|---|
| [`raw/Engineering_Placement_Final.csv`](raw/Engineering_Placement_Final.csv) | 1,000 | 18 | 2021–2025 | 625 `Placed`, 375 `Not Placed` | Primary dataset read by both current Python notebooks. |
| [`raw/Engineering_Placement_2026_Synthetic.csv`](raw/Engineering_Placement_2026_Synthetic.csv) | 1,000 | 18 | 2026 | 622 `Placed`, 378 `Not Placed` | Separate synthetic dataset; not read automatically by the notebooks or API. |

Both CSVs contain 1,000 unique `Student_ID` values and share this 18-column
schema:

```text
Student_ID, Gender, Branch, Graduation_Year,
Class_10_Percentage, Class_12_Percentage, CGPA, Active_Backlogs,
Internship, Projects, Certifications, Placement_Status, Company,
Job_Role, Package_LPA, Placement_Type, Placement_Season, Location
```

The primary CSV has 159 records from 2021, 178 from 2022, 229 from 2023,
238 from 2024, and 196 from 2025. The synthetic file contains only 2026
records.

## Current data flow

1. `python/01_data_cleaning.ipynb` reads the primary CSV with pandas, profiles
   and validates it, and creates a cleaned working DataFrame in memory.
2. `python/02_exploratory_analysis.ipynb` reads the primary CSV independently
   and performs exploratory analysis.
3. The FastAPI backend reads the MySQL `placement` table, not either CSV.
4. The SQL files are manual database scripts and do not run automatically when
   a CSV changes.
5. The frontend receives data from FastAPI and never reads local CSV files.

Neither notebook modifies a source CSV or writes a cleaned CSV. The cleaning
notebook treats zero package values for `Not Placed` records as missing only in
its in-memory working copy. The 2026 file must remain clearly labeled as
synthetic and must not be presented as observed institutional data.

## Data handling rules

- Preserve the raw CSV files as source inputs.
- Do not combine the primary and synthetic files unless the analysis explicitly
  requires it and labels each record's provenance.
- Confirm the source schema and provenance before importing data into MySQL or
  connecting a reporting tool.
- A CSV change does not automatically update MySQL, FastAPI, or Power BI.
- The data has no eligibility field, so it cannot support an official
  eligible-student placement rate.
- Treat group comparisons as descriptive associations, not causal conclusions
  or individual predictions.

The `.ipynb_checkpoints` directory under `raw/` is an editor-generated
checkpoint and is not an additional project dataset.
