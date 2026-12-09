"""Create the TiDB tables used by the placement application.

The database named in DATABASE_URL must already exist.
"""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url


ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL must be set in the project .env file or environment")

DATABASE_NAME = make_url(DATABASE_URL).database
if not DATABASE_NAME:
    raise RuntimeError("DATABASE_URL must include a database name")


TABLE_DDL = """
CREATE TABLE IF NOT EXISTS placement (
    Student_ID VARCHAR(32) NOT NULL,
    Gender VARCHAR(32) NULL,
    Branch VARCHAR(150) NULL,
    Graduation_Year INT NULL,
    Class_10_Percentage DECIMAL(5, 2) NULL,
    Class_12_Percentage DECIMAL(5, 2) NULL,
    CGPA DECIMAL(4, 2) NULL,
    Active_Backlogs INT NULL,
    Internship VARCHAR(16) NULL,
    Projects INT NULL,
    Certifications INT NULL,
    Placement_Status VARCHAR(32) NULL,
    Company VARCHAR(150) NULL,
    Job_Role VARCHAR(150) NULL,
    Package_LPA DECIMAL(10, 2) NULL,
    Placement_Type VARCHAR(32) NULL,
    Placement_Season VARCHAR(32) NULL,
    Location VARCHAR(100) NULL,
    PRIMARY KEY (Student_ID)
)
"""


def main() -> None:
    database_engine = create_engine(DATABASE_URL, pool_pre_ping=True)
    with database_engine.begin() as connection:
        connection.execute(text(TABLE_DDL))
        connection.execute(
            text("CREATE TABLE IF NOT EXISTS placement_staging LIKE placement")
        )
    database_engine.dispose()

    print(f"Connected to existing database: {DATABASE_NAME}")
    print("Created or verified tables: placement, placement_staging")


if __name__ == "__main__":
    main()
