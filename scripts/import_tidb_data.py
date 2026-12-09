"""Validate and import a placement CSV file into a TiDB table."""

from __future__ import annotations

import argparse
import csv
import os
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from sqlalchemy import create_engine, text


ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL must be set in the project .env file or environment")

EXPECTED_COLUMNS = [
    "Student_ID",
    "Gender",
    "Branch",
    "Graduation_Year",
    "Class_10_Percentage",
    "Class_12_Percentage",
    "CGPA",
    "Active_Backlogs",
    "Internship",
    "Projects",
    "Certifications",
    "Placement_Status",
    "Company",
    "Job_Role",
    "Package_LPA",
    "Placement_Type",
    "Placement_Season",
    "Location",
]

TABLES = {"placement", "placement_staging"}
INTEGER_COLUMNS = {
    "Graduation_Year",
    "Active_Backlogs",
    "Projects",
    "Certifications",
}
DECIMAL_COLUMNS = {
    "Class_10_Percentage",
    "Class_12_Percentage",
    "CGPA",
    "Package_LPA",
}


def parse_value(column: str, value: str) -> Any:
    value = value.strip()
    if not value:
        return None
    if column in INTEGER_COLUMNS:
        try:
            return int(value)
        except ValueError as error:
            raise ValueError(f"{column} must be an integer; received {value!r}") from error
    if column in DECIMAL_COLUMNS:
        try:
            return Decimal(value)
        except InvalidOperation as error:
            raise ValueError(f"{column} must be numeric; received {value!r}") from error
    return value


def read_rows(csv_path: Path) -> list[dict[str, Any]]:
    with csv_path.open("r", encoding="utf-8-sig", newline="") as csv_file:
        reader = csv.DictReader(csv_file)
        if reader.fieldnames != EXPECTED_COLUMNS:
            raise ValueError(
                "CSV columns do not match the expected placement schema. "
                f"Expected {EXPECTED_COLUMNS}; received {reader.fieldnames}"
            )

        rows = []
        seen_ids: set[str] = set()
        for line_number, raw_row in enumerate(reader, start=2):
            row = {column: parse_value(column, raw_row[column] or "") for column in EXPECTED_COLUMNS}
            student_id = row["Student_ID"]
            if not student_id:
                raise ValueError(f"Missing Student_ID on CSV line {line_number}")
            if student_id in seen_ids:
                raise ValueError(f"Duplicate Student_ID {student_id!r} on CSV line {line_number}")
            seen_ids.add(student_id)
            rows.append(row)
    return rows


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--file",
        type=Path,
        default=ROOT / "data" / "raw" / "Engineering_Placement_Final.csv",
        help="CSV file to import; defaults to the primary observed dataset",
    )
    parser.add_argument(
        "--table",
        choices=sorted(TABLES),
        default="placement",
        help="Destination table; use placement_staging for review data",
    )
    parser.add_argument(
        "--replace",
        action="store_true",
        help="Delete existing rows in the destination before importing",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    csv_path = args.file.resolve()
    if not csv_path.is_file():
        raise FileNotFoundError(f"CSV file not found: {csv_path}")

    rows = read_rows(csv_path)
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)
    column_list = ", ".join(f"`{column}`" for column in EXPECTED_COLUMNS)
    placeholders = ", ".join(f":{column}" for column in EXPECTED_COLUMNS)
    insert_statement = text(
        f"INSERT INTO `{args.table}` ({column_list}) VALUES ({placeholders})"
    )

    with engine.begin() as connection:
        if args.replace:
            connection.execute(text(f"DELETE FROM `{args.table}`"))
        connection.execute(insert_statement, rows)

    engine.dispose()
    print(f"Imported {len(rows)} rows from {csv_path.name} into {args.table}")


if __name__ == "__main__":
    main()
