import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# If a managed database is provided via DATABASE_URL (eg. a DigitalOcean Managed DB),
# use that. Otherwise fall back to a local SQLite file for simple deployments.
DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    SQLALCHEMY_DATABASE_URL = DATABASE_URL
    # For managed DBs (Postgres, etc.) no SQLite-specific connect_args are needed
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
else:
    SQLALCHEMY_DATABASE_URL = "sqlite:///./musicsite.db"
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
