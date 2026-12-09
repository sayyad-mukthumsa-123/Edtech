import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL must be set in the environment")

engine = create_engine(
    DATABASE_URL,
    # Optional SQL logging: False shows only the rows printed below; True also logs
    # the SQL statements sent to the database, which is useful when debugging.
    echo=False,
    pool_pre_ping=True,
)


def test_connection():
    with engine.connect() as connection:
        return connection.execute(text("SELECT 1")).scalar_one()
