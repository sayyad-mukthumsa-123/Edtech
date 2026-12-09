---
name: MLR package notebook
overview: Add a notebook that predicts Package_LPA with ordinary multiple linear regression only. Branch and Graduation_Year use full one-hot dummies (no dropped level). Internship is 0/1. No scaling, no other algorithms, no API.
todos:
  - id: modeling-table
    content: "Create python/03_package_mlr.ipynb: load primary CSV, filter placed + positive Package_LPA, full one-hot Branch and Graduation_Year (no drop), Internship Yes=1/No=0, numeric fields unscaled"
    status: pending
  - id: fit-ols
    content: Fit statsmodels OLS on train split with full dummy columns and no intercept (avoids dummy-variable trap with all levels kept)
    status: pending
  - id: evaluate
    content: Report MAE/RMSE/R2, coefficient table, VIF on numeric predictors, residual plots, non-causal interpretation
    status: pending
isProject: false
---

# Multiple linear regression for Package_LPA (planned)

> Status: planning document only. `python/03_package_mlr.ipynb` does not
> currently exist in this repository. The implemented notebooks are
> `01_data_cleaning.ipynb` and `02_exploratory_analysis.ipynb`.

## Decisions locked in

- **Task:** predict salary only (`Package_LPA`). Do not classify placed vs not placed.
- **Model:** ordinary multiple linear regression only (`statsmodels.OLS`). No other learners.
- **Scaling:** none. Keep CGPA, backlogs, projects, certifications, and LPA in original units.
- **Planned deliverable:** `python/03_package_mlr.ipynb` only. No FastAPI, UI,
  or MySQL changes. This notebook has not yet been created.
- **Data:** [`data/raw/Engineering_Placement_Final.csv`](../data/raw/Engineering_Placement_Final.csv). Validate any 2026 file separately before combining years.

## Features and encoding (strict)

**Target:** `Package_LPA`

**Predictors and encoding:**

- `Branch` — one-hot **all levels**, no `drop_first`, no dropped dummy
- `Graduation_Year` — one-hot **all levels**, no `drop_first`, no dropped dummy
- `Internship` — binary only: `Yes = 1`, `No = 0` (not one-hot)
- `CGPA`, `Active_Backlogs`, `Projects`, `Certifications` — numeric, unscaled

**Do not use:** `Student_ID`, `Gender`, Class 10/12, `Placement_Status` (filter only), `Company`, `Job_Role`, `Location`, `Placement_Type`, `Placement_Season`.

**Sample:** `Placement_Status == "Placed"` and `Package_LPA > 0`. Drop rows missing any chosen predictor (no imputation). Follow the zero-package-as-missing rule from [`python/01_data_cleaning.ipynb`](../python/01_data_cleaning.ipynb).

Encoding sketch (`drop_first` must stay **False** / omitted):

```python
df["Internship"] = (df["Internship"] == "Yes").astype(int)
X = pd.get_dummies(
    df[["Branch", "Graduation_Year", "CGPA", "Active_Backlogs",
        "Internship", "Projects", "Certifications"]],
    columns=["Branch", "Graduation_Year"],
    drop_first=False,
)
```

Leave `Internship` out of `columns=` so it stays a single 0/1 field.

**OLS intercept:** do **not** add a constant. Keeping every dummy plus an intercept makes `X` singular (dummy-variable trap). Full one-hot without drop is the means-style design: each branch/year dummy is that group’s intercept shift. Branch dummies still sum to 1 and year dummies still sum to 1, so the design is rank-deficient; OLS still produces predictions via a generalized inverse. Interpret **numeric** slopes (CGPA, backlogs, projects, certifications, internship) as usual; do not treat individual branch/year dummy coefficients as unique “vs a reference” effects.

## Notebook flow

```mermaid
flowchart LR
  csv[Primary_CSV]
  filter[Placed_valid_LPA]
  encode[FullOneHot_Branch_Year_Binary_Internship]
  split[Train_test_split]
  ols[OLS_no_intercept]
  eval[MAE_RMSE_R2_coefficients]
  csv --> filter --> encode --> split --> ols --> eval
```

1. Load the primary CSV (`../data/raw/Engineering_Placement_Final.csv`).
2. Filter to placed students with positive `Package_LPA`; drop incomplete predictor rows.
3. Apply the encodings above. **Do not** call `add_constant`. **Do not** use `drop_first=True`.
4. Train/test split (80/20, fixed `random_state`). Fit **one** OLS model on train.
5. Report:
   - Coefficient table in LPA units
   - Train and test **MAE** (headline), RMSE, \(R^2\)
   - Residual vs fitted and residual histogram
   - VIF on the numeric columns (CGPA, backlogs, projects, certifications); dummy VIF will be high by construction
6. Short interpretation: associations only, not causation or individual placement decisions ([`docs/placement_business_requirements.md`](placement_business_requirements.md)).

No StandardScaler/MinMax. Default target is raw `Package_LPA`.

## Out of scope

- Personality / OCEAN
- Placement classification
- Any model other than OLS
- Feature scaling
- Dropping a dummy level for Branch or Graduation_Year
- Adding an intercept column
- API, UI, or database work
