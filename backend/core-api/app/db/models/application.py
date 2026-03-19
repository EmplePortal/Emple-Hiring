from datetime import datetime
from enum import Enum

from sqlalchemy import Column, DateTime, Enum as SAEnum, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID

from app.db.session import Base


class ApplicationStatusEnum(str, Enum):
    applied = "applied"
    under_review = "under_review"
    shortlisted = "shortlisted"
    assessment_pending = "assessment_pending"
    assessment_completed = "assessment_completed"
    interview_scheduled = "interview_scheduled"
    rejected = "rejected"
    offered = "offered"
    accepted = "accepted"
    declined = "declined"


class ApplicationSourceEnum(str, Enum):
    on_campus = "on_campus"
    off_campus = "off_campus"
    direct = "direct"


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True)
    assessment_id = Column(UUID(as_uuid=True), ForeignKey("assessments.id"), nullable=True)
    status = Column(SAEnum(ApplicationStatusEnum, name="application_status_enum"), default=ApplicationStatusEnum.applied)
    source = Column(SAEnum(ApplicationSourceEnum, name="application_source_enum"), default=ApplicationSourceEnum.direct)
    applied_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    job = relationship("Job", backref="applications")
    student = relationship("Student", backref="applications")
    college = relationship("College", backref="applications")
    assessment = relationship("Assessment", backref="applications")

