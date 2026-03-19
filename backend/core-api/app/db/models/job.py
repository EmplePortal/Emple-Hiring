from datetime import datetime
from enum import Enum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    String,
    Text,
    JSON,
)
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID

from app.db.session import Base


class HiringTypeEnum(str, Enum):
    on_campus = "on_campus"
    off_campus = "off_campus"


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    assessment_id = Column(UUID(as_uuid=True), ForeignKey("assessments.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    location = Column(String, nullable=True)
    salary_range = Column(String, nullable=True)
    requirements = Column(Text, nullable=True)
    min_qualification = Column(String, nullable=True)
    preferred_qualification = Column(String, nullable=True)
    eligibility_criteria = Column(JSON, nullable=True)
    hiring_type = Column(SAEnum(HiringTypeEnum, name="hiring_type_enum"), nullable=False)
    is_active = Column(Boolean, default=True)
    application_start_date = Column(DateTime, nullable=True)
    application_end_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    company = relationship("Company", backref="jobs")
    assessment = relationship("Assessment", backref="linked_jobs")
