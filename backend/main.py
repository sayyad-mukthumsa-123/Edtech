import os
from statistics import median
from typing import Literal

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from database import engine
from schemas import (
    AcademicStatusSummary,
    AcademicSummary,
    AnalyticsPlacementSummary,
    CategoryBreakdown,
    CategoryPlacementCount,
    GroupBreakdown,
    GroupPlacementSummary,
    InternshipGap,
    PlacementRecord,
    PackageSummary,
    StatusCount,
    StatusCountsResponse,
)

app = FastAPI()

# The frontend is hosted separately from FastAPI in the deployment architecture.
# Keep local development working while requiring each deployment environment
# to supply its exact frontend origin through FRONTEND_ORIGIN.
frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://127.0.0.1:3000")
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in frontend_origin.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["Accept", "Content-Type"],
)

GROUP_COLUMNS = {
    "internship": "Internship",
    "cgpa": "CGPA",
    "active_backlogs": "Active_Backlogs",
    "projects": "Projects",
    "certifications": "Certifications",
    "branch": "Branch",
    "graduation_year": "Graduation_Year",
}
NUMERIC_GROUPS = {"CGPA"}
INTEGER_GROUPS = {
    "Active_Backlogs",
    "Projects",
    "Certifications",
    "Graduation_Year",
}
PLACED_STATUS = "Placed"
NOT_PLACED_STATUS = "Not Placed"

# Basic API endpoints
@app.get("/")
def home():
    return {"message": "API is running"}


@app.get("/health")
def health():
    return {"status": "ok"}


# This route returns multiple placement records, so the response is a list.
@app.get("/placements", response_model=list[PlacementRecord])
def list_placements():
    query = text("SELECT * FROM placement ORDER BY Student_ID")
    with engine.connect() as connection:
        # Return every query result as a column-name mapping (like a dictionary).
        rows = connection.execute(query).mappings().all()

    placements = []
    for row in rows:
        # Validate each database row and shape it for the API response.
        placement = PlacementRecord.model_validate(row)
        placements.append(placement)

    return placements


@app.get("/placements/{Student_ID}", response_model=PlacementRecord)
def get_placement(Student_ID: str):
    query = text("SELECT * FROM placement WHERE Student_ID = :Student_ID")
    with engine.connect() as connection:
        row = connection.execute(
            query, {"Student_ID": Student_ID}
        ).mappings().one_or_none()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Placement record not found",
        )
    # model_validate checks all fields and runs field validators, even without a model_validator.
    return PlacementRecord.model_validate(row)


# Shared functions used by the analytics endpoints
def _placement_summary(rows):
    total = len(rows)
    placed = 0
    not_placed = 0

    for row in rows:
        if row.get("Placement_Status") == PLACED_STATUS:
            placed += 1
        elif row.get("Placement_Status") == NOT_PLACED_STATUS:
            not_placed += 1

    return {
        "total_students": total,
        "placed_count": placed,
        "not_placed_count": not_placed,
    }


def _load_placement_rows():
    query = text("SELECT * FROM placement")
    with engine.connect() as connection:
        rows = connection.execute(query).mappings().all()

    placement_rows = []
    for row in rows:
        # Convert each SQLAlchemy row mapping to a regular dictionary for analytics.
        placement_rows.append(dict(row))

    return placement_rows


# Convert database values to integers; keep empty values as None.
def _as_int(value):
    if value is None or value == "":
        return None
    return int(value)


# Convert database values to decimals for numeric calculations; keep empty values as None.
def _as_float(value):
    if value is None or value == "":
        return None
    return float(value)


# Load records, apply the requested filters, and keep only one record per student and year.
def _filtered_rows(
    graduation_year: int | None,
    branch: str | None,
):
    rows = _load_placement_rows()
    selected = []
    seen = set()

    for row in rows:
        student_id = row.get("Student_ID")
        if student_id is None or str(student_id).strip() == "":
            raise ValueError("Placement source contains a missing Student_ID")
        row_year = _as_int(row.get("Graduation_Year"))
        if graduation_year is not None and row_year != graduation_year:
            continue
        if branch is not None and row.get("Branch") != branch:
            continue

        cohort_key = (str(student_id), row_year)
        if cohort_key in seen:
            continue
        seen.add(cohort_key)
        selected.append(row)

    return selected


def _status_counts(rows):
    counts = {}
    for row in rows:
        placement_status = row.get("Placement_Status")
        if placement_status in counts:
            counts[placement_status] += 1
        else:
            counts[placement_status] = 1

    statuses = list(counts.keys())
    statuses.sort(key=lambda value: (value is not None, value or ""))

    results = []
    for placement_status in statuses:
        results.append(
            StatusCount(
                status=placement_status,
                student_count=counts[placement_status],
            )
        )
    return results


# Create a summary of student placement counts for one group.
def _group_summary(group, value, rows):
    summary = _placement_summary(rows)
    return GroupPlacementSummary(
        group=group,
        value=value,
        total_students=summary["total_students"],
        placed_count=summary["placed_count"],
        not_placed_count=summary["not_placed_count"],
    )


# Get a row's group value and convert it to the correct number type when needed.
def _group_value(dimension, row):
    column = GROUP_COLUMNS[dimension]
    value = row.get(column)
    if value is None or value == "":
        return None
    if dimension in NUMERIC_GROUPS:
        return _as_float(value)
    if dimension in INTEGER_GROUPS:
        return _as_int(value)
    return value


# Put rows into groups and count rows with no value for the selected dimension.
def _group_rows(dimension, rows):
    grouped = {}
    missing_count = 0

    for row in rows:
        value = _group_value(dimension, row)
        if value is None:
            missing_count += 1
        else:
            if value not in grouped:
                grouped[value] = []
            grouped[value].append(row)

    groups = []
    for value in sorted(grouped):
        groups.append(_group_summary(dimension, value, grouped[value]))

    return groups, missing_count


def _valid_packages(rows):
    packages = []
    for row in rows:
        if row.get("Placement_Status") != PLACED_STATUS:
            continue
        package = _as_float(row.get("Package_LPA"))
        if package is not None and package > 0:
            packages.append(package)
    return packages


def _rounded(value):
    return round(value, 2) if value is not None else None


# Count placed students by category and optionally calculate package statistics.
def _category_breakdown(rows, field, include_packages=False):
    grouped = {}
    missing_count = 0

    for row in rows:
        if row.get("Placement_Status") != PLACED_STATUS:
            continue
        category = row.get(field)
        if category is None or category == "":
            missing_count += 1
        else:
            category = str(category)
            if category not in grouped:
                grouped[category] = []
            grouped[category].append(row)

    groups = []
    categories = sorted(grouped, key=lambda name: (-len(grouped[name]), name.casefold()))
    for category in categories:
        members = grouped[category]
        packages = _valid_packages(members) if include_packages else []
        average_package = None
        median_package = None
        package_count = None

        if include_packages:
            package_count = len(packages)
            average_package = _average(packages)
            if packages:
                median_package = _rounded(median(packages))

        groups.append(
            CategoryPlacementCount(
                category=category,
                placed_student_count=len(members),
                valid_package_count=package_count,
                average_package_lpa=average_package,
                median_package_lpa=median_package,
            )
        )
    return groups, missing_count


# Collect non-empty numeric values from a database column for calculations.
def _numeric_values(rows, column):
    values = []

    for row in rows:
        value = _as_float(row.get(column))
        if value is not None:
            values.append(value)

    return values


def _average(values):
    if not values:
        return None

    return _rounded(sum(values) / len(values))


# Analytics API endpoints
# Return placement summary - counts and rate for the selected students/overall if filters(parameters) are blank.
@app.get(
    "/api/v1/placement/summary",
    response_model=AnalyticsPlacementSummary,
)
def analytics_placement_summary(
    # Optional integer URL filter; None means include every graduation year.
    graduation_year: int | None = None,
    # Optional text URL filter; None means include every branch.
    branch: str | None = None,
):
    # Load records that match the filters; when neither is given, use all records.
    rows = _filtered_rows(graduation_year, branch)

    # Count the students and their placement outcomes in the filtered records.
    summary = _placement_summary(rows)

    # Build the validated response, including the filters and calculated counts.
    return AnalyticsPlacementSummary(
        # Echo the selected graduation-year filter in the response.
        graduation_year=graduation_year,
        # Echo the selected branch filter in the response.
        branch=branch,
        # Return the number of records included in the summary.
        total_students=summary["total_students"],
        # Return the number of records marked as placed.
        placed_count=summary["placed_count"],
        # Return the number of records marked as not placed.
        not_placed_count=summary["not_placed_count"],
    )


# Count every placement-status value, including missing or unrecognized values.
@app.get(
    "/api/v1/placement/status-counts",
    response_model=StatusCountsResponse,
)
def placement_status_counts(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)

    return StatusCountsResponse(
        graduation_year=graduation_year,
        branch=branch,
        counts=_status_counts(rows),
    )


# Compare placement counts and rates across branches.
@app.get("/api/v1/placement/by-branch", response_model=GroupBreakdown)
def placement_by_branch(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    groups, missing_count = _group_rows("branch", rows)

    return GroupBreakdown(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
        missing_group_count=missing_count,
    )


# Compare placement counts and rates across graduation years.
@app.get(
    "/api/v1/placement/by-graduation-year",
    response_model=GroupBreakdown,
)
def placement_by_graduation_year(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    groups, missing_count = _group_rows("graduation_year", rows)

    return GroupBreakdown(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
        missing_group_count=missing_count,
    )


GroupDimension = Literal[
    "internship", "cgpa", "active_backlogs", "projects", "certifications"
]


# Compare placement outcomes across a supported student attribute.
@app.get(
    "/api/v1/placement/by-group/{dimension}",
    response_model=GroupBreakdown,
)
def placement_by_group(
    dimension: GroupDimension,
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    groups, missing_count = _group_rows(dimension, rows)

    return GroupBreakdown(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
        missing_group_count=missing_count,
    )


# Compare academic averages and available-value counts by placement status.
@app.get(
    "/api/v1/placement/academic-summary",
    response_model=AcademicSummary,
)
def placement_academic_summary(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    grouped = {}

    for row in rows:
        placement_status = row.get("Placement_Status")
        if placement_status not in grouped:
            grouped[placement_status] = []
        grouped[placement_status].append(row)

    groups = []
    statuses = sorted(grouped, key=lambda value: (value is not None, value or ""))
    for placement_status in statuses:
        members = grouped[placement_status]
        class_10 = _numeric_values(members, "Class_10_Percentage")
        class_12 = _numeric_values(members, "Class_12_Percentage")
        cgpa = _numeric_values(members, "CGPA")
        groups.append(
            AcademicStatusSummary(
                placement_status=placement_status,
                student_count=len(members),
                average_class_10_percentage=_average(class_10),
                class_10_count=len(class_10),
                average_class_12_percentage=_average(class_12),
                class_12_count=len(class_12),
                average_cgpa=_average(cgpa),
                cgpa_count=len(cgpa),
            )
        )

    return AcademicSummary(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
    )


# Summarize positive package values for placed students to show compensation levels.
@app.get("/api/v1/placement/packages", response_model=PackageSummary)
def placement_packages(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    packages = _valid_packages(rows)

    return PackageSummary(
        graduation_year=graduation_year,
        branch=branch,
        valid_package_count=len(packages),
        average_package_lpa=_average(packages),
        median_package_lpa=_rounded(median(packages)) if packages else None,
        highest_package_lpa=_rounded(max(packages)) if packages else None,
    )


# Count placed students by company to show where they were hired.
@app.get(
    "/api/v1/placement/companies",
    response_model=CategoryBreakdown,
)
def placement_companies(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    groups, missing_count = _category_breakdown(rows, "Company")

    return CategoryBreakdown(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
        missing_category_count=missing_count,
    )


# Compare job-role counts and package values to show hiring and compensation patterns.
@app.get(
    "/api/v1/placement/job-roles",
    response_model=CategoryBreakdown,
)
def placement_job_roles(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    groups, missing_count = _category_breakdown(
        rows,
        "Job_Role",
        include_packages=True,
    )

    return CategoryBreakdown(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
        missing_category_count=missing_count,
    )


# Count placed students by location to show where they found jobs.
@app.get(
    "/api/v1/placement/locations",
    response_model=CategoryBreakdown,
)
def placement_locations(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    groups, missing_count = _category_breakdown(rows, "Location")

    return CategoryBreakdown(
        graduation_year=graduation_year,
        branch=branch,
        groups=groups,
        missing_category_count=missing_count,
    )


# Compare placement rates for students with and without internships.
@app.get("/api/v1/placement/internship-gap", response_model=InternshipGap)
def placement_internship_gap(
    graduation_year: int | None = None,
    branch: str | None = None,
):
    rows = _filtered_rows(graduation_year, branch)
    yes_rows = [row for row in rows if row.get("Internship") == "Yes"]
    no_rows = [row for row in rows if row.get("Internship") == "No"]
    yes_group = _group_summary("internship", "Yes", yes_rows)
    no_group = _group_summary("internship", "No", no_rows)
    gap = None
    if yes_group.placement_rate is not None and no_group.placement_rate is not None:
        gap = round(
            yes_group.placement_rate - no_group.placement_rate,
            2,
        )

    excluded_count = 0
    for row in rows:
        if row.get("Internship") not in ("Yes", "No"):
            excluded_count += 1

    return InternshipGap(
        graduation_year=graduation_year,
        branch=branch,
        internship_groups=[yes_group, no_group],
        placement_rate_gap_percentage_points=gap,
        excluded_internship_count=excluded_count,
    )
