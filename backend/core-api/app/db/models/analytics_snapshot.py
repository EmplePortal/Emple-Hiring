from datetime import date

from sqlalchemy import Column, Date, Integer

from app.db.session import Base


class AnalyticsDailySnapshot(Base):
    __tablename__ = "analytics_daily_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False, unique=True)
    total_users = Column(Integer, default=0)
    total_jobs = Column(Integer, default=0)
    applications_count = Column(Integer, default=0)
    shortlisted_count = Column(Integer, default=0)
    offers_count = Column(Integer, default=0)
    placed_students_count = Column(Integer, default=0)

