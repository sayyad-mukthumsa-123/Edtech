from typing import Annotated

from pydantic import (
    BaseModel,
    Field,
    computed_field,
    field_validator,
    model_validator,
)


StudentId = Annotated[str, Field(min_length=1)]
Percentage = Annotated[float, Field(ge=0, le=100)]
NonNegativeInt = Annotated[int, Field(ge=0)]
PlacementRate = Annotated[float, Field(ge=0, le=100)]
PositivePackage = Annotated[float, Field(gt=0)]


class PlacementRecord(BaseModel):
    Student_ID: StudentId
    Gender: str | None = None
    Branch: str | None = None
    Graduation_Year: int | None = None
    Class_10_Percentage: Percentage | None = None
    Class_12_Percentage: Percentage | None = None
    CGPA: float | None = None
    Active_Backlogs: NonNegativeInt | None = None
    Internship: str | None = None
    Projects: NonNegativeInt | None = None
    Certifications: NonNegativeInt | None = None
    Placement_Status: str | None = None
    Company: str | None = None
    Job_Role: str | None = None
    Package_LPA: float | None = None
    Placement_Type: str | None = None
    Placement_Season: str | None = None
    Location: str | None = None

    @field_validator("Student_ID")
    @classmethod
    def student_id_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Student_ID must not be blank")
        return value


GroupValue = str | int | float | None


class AnalyticsContext(BaseModel):
    graduation_year: int | None = None
    branch: str | None = None


class AnalyticsPlacementSummary(AnalyticsContext):
    total_students: NonNegativeInt
    placed_count: NonNegativeInt
    not_placed_count: NonNegativeInt

    @model_validator(mode="after")
    def counts_must_fit_total(self):
        if self.placed_count + self.not_placed_count > self.total_students:
            raise ValueError("Placed and not-placed counts cannot exceed total")
        return self

    @computed_field
    @property
    def known_status_count(self) -> int:
        return self.placed_count + self.not_placed_count

    @computed_field
    @property
    def unknown_status_count(self) -> int:
        return self.total_students - self.known_status_count

    @computed_field
    @property
    def placement_rate(self) -> PlacementRate | None:
        if self.known_status_count == 0:
            return None
        return round(self.placed_count / self.known_status_count * 100, 2)


class StatusCount(BaseModel):
    status: str | None = None
    student_count: NonNegativeInt


class StatusCountsResponse(AnalyticsContext):
    counts: list[StatusCount]


class GroupPlacementSummary(BaseModel):
    group: str
    value: GroupValue
    total_students: NonNegativeInt
    placed_count: NonNegativeInt
    not_placed_count: NonNegativeInt

    @model_validator(mode="after")
    def counts_must_fit_total(self):
        if self.placed_count + self.not_placed_count > self.total_students:
            raise ValueError("Placed and not-placed counts cannot exceed total")
        return self

    @computed_field
    @property
    def known_status_count(self) -> int:
        return self.placed_count + self.not_placed_count

    @computed_field
    @property
    def unknown_status_count(self) -> int:
        return self.total_students - self.known_status_count

    @computed_field
    @property
    def placement_rate(self) -> PlacementRate | None:
        if self.known_status_count == 0:
            return None
        return round(self.placed_count / self.known_status_count * 100, 2)


class GroupBreakdown(AnalyticsContext):
    groups: list[GroupPlacementSummary]
    missing_group_count: NonNegativeInt


class AcademicStatusSummary(BaseModel):
    placement_status: str | None = None
    student_count: NonNegativeInt
    average_class_10_percentage: Percentage | None = None
    class_10_count: NonNegativeInt
    average_class_12_percentage: Percentage | None = None
    class_12_count: NonNegativeInt
    average_cgpa: float | None = None
    cgpa_count: NonNegativeInt

    @model_validator(mode="after")
    def measure_counts_must_match_averages(self):
        if self.class_10_count > self.student_count:
            raise ValueError("class_10_count cannot exceed student_count")
        if self.class_12_count > self.student_count:
            raise ValueError("class_12_count cannot exceed student_count")
        if self.cgpa_count > self.student_count:
            raise ValueError("cgpa_count cannot exceed student_count")
        if (self.class_10_count == 0) != (self.average_class_10_percentage is None):
            raise ValueError("Class 10 average must match its available-value count")
        if (self.class_12_count == 0) != (self.average_class_12_percentage is None):
            raise ValueError("Class 12 average must match its available-value count")
        if (self.cgpa_count == 0) != (self.average_cgpa is None):
            raise ValueError("CGPA average must match its available-value count")
        return self


class AcademicSummary(AnalyticsContext):
    groups: list[AcademicStatusSummary]


class PackageSummary(AnalyticsContext):
    valid_package_count: NonNegativeInt
    average_package_lpa: PositivePackage | None = None
    median_package_lpa: PositivePackage | None = None
    highest_package_lpa: PositivePackage | None = None

    @model_validator(mode="after")
    def package_values_must_match_count(self):
        values = (
            self.average_package_lpa,
            self.median_package_lpa,
            self.highest_package_lpa,
        )
        if self.valid_package_count == 0 and any(value is not None for value in values):
            raise ValueError("Package values must be empty when there are no packages")
        if self.valid_package_count > 0 and any(value is None for value in values):
            raise ValueError("Package values are required when packages are counted")
        if self.highest_package_lpa is not None:
            if self.average_package_lpa > self.highest_package_lpa:
                raise ValueError("Average package cannot exceed highest package")
            if self.median_package_lpa > self.highest_package_lpa:
                raise ValueError("Median package cannot exceed highest package")
        return self


class CategoryPlacementCount(BaseModel):
    category: str
    placed_student_count: NonNegativeInt
    valid_package_count: NonNegativeInt | None = None
    average_package_lpa: PositivePackage | None = None
    median_package_lpa: PositivePackage | None = None


class CategoryBreakdown(AnalyticsContext):
    groups: list[CategoryPlacementCount]
    missing_category_count: NonNegativeInt


class InternshipGap(AnalyticsContext):
    internship_groups: list[GroupPlacementSummary]
    placement_rate_gap_percentage_points: Annotated[float, Field(ge=-100, le=100)] | None = None
    excluded_internship_count: NonNegativeInt
