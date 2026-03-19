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
    Float,
)
from sqlalchemy.orm import relationship

from app.db.session import Base


class InterviewModeEnum(str, Enum):
    google_meet = "google_meet"
    zoom = "zoom"
    built_in = "built_in"
    in_person = "in_person"


class InterviewStatusEnum(str, Enum):
    scheduled = "scheduled"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"
    rescheduled = "rescheduled"
    no_show = "no_show"


class InterviewRoundTypeEnum(str, Enum):
    technical = "technical"
    managerial = "managerial"
    hr = "hr"
    behavioral = "behavioral"
    case_study = "case_study"


class InterviewDecisionEnum(str, Enum):
    selected = "selected"
    rejected = "rejected"
    on_hold = "on_hold"
    move_to_next_round = "move_to_next_round"


class InterviewRound(Base):
    __tablename__ = "interview_rounds"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    round_name = Column(String, nullable=False)
    round_type = Column(SAEnum(InterviewRoundTypeEnum), nullable=False)
    round_order = Column(Integer, nullable=False)
    description = Column(Text, nullable=True)
    duration_minutes = Column(Integer, nullable=False, default=60)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    job = relationship("Job", backref="interview_rounds")


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False)
    round_id = Column(Integer, ForeignKey("interview_rounds.id"), nullable=False)
    scheduled_at = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, nullable=False, default=60)
    mode = Column(SAEnum(InterviewModeEnum), nullable=False)
    meeting_link = Column(String, nullable=True)
    meeting_id = Column(String, nullable=True)
    meeting_password = Column(String, nullable=True)
    location = Column(String, nullable=True)
    status = Column(SAEnum(InterviewStatusEnum), default=InterviewStatusEnum.scheduled)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    application = relationship("Application", backref="interviews")
    round = relationship("InterviewRound", backref="interviews")


class InterviewAssignment(Base):
    __tablename__ = "interview_assignments"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id"), nullable=False)
    interviewer_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    interviewer_name = Column(String, nullable=False)
    interviewer_designation = Column(String, nullable=True)
    interviewer_email = Column(String, nullable=False)
    is_primary = Column(Boolean, default=False)
    assigned_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    interview = relationship("Interview", backref="assignments")
    interviewer = relationship("User", backref="interview_assignments")


class InterviewEvaluation(Base):
    __tablename__ = "interview_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id"), nullable=False)
    interviewer_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    technical_skills = Column(Float, nullable=True)
    communication = Column(Float, nullable=True)
    problem_solving = Column(Float, nullable=True)
    cultural_fit = Column(Float, nullable=True)
    overall_rating = Column(Float, nullable=False)
    strengths = Column(Text, nullable=True)
    weaknesses = Column(Text, nullable=True)
    comments = Column(Text, nullable=True)
    decision = Column(SAEnum(InterviewDecisionEnum), nullable=False)
    evaluated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    interview = relationship("Interview", backref="evaluations")
    interviewer = relationship("User", backref="interview_evaluations")


class InterviewRecording(Base):
    __tablename__ = "interview_recordings"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id"), nullable=False)
    recording_url = Column(String, nullable=False)
    recording_duration_seconds = Column(Integer, nullable=True)
    file_size_bytes = Column(Integer, nullable=True)
    storage_provider = Column(String, nullable=True)
    meta_data = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    interview = relationship("Interview", backref="recordings")


class InterviewNotification(Base):
    __tablename__ = "interview_notifications"

    id = Column(Integer, primary_key=True, index=True)
    interview_id = Column(Integer, ForeignKey("interviews.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    notification_type = Column(String, nullable=False)
    scheduled_at = Column(DateTime, nullable=False)
    sent_at = Column(DateTime, nullable=True)
    is_sent = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    interview = relationship("Interview", backref="notifications")
    user = relationship("User", backref="interview_notifications")
