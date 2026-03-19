from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, EmailStr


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


from app.schemas.user import UserOut


# Nested Schemas for Interview Details
class InterviewStudentUserOut(BaseModel):
    full_name: str
    email: str

    class Config:
        from_attributes = True


class InterviewCollegeOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class InterviewStudentOut(BaseModel):
    id: int
    user: InterviewStudentUserOut
    college: Optional[InterviewCollegeOut] = None

    class Config:
        from_attributes = True


class InterviewJobOut(BaseModel):
    id: int
    title: str

    class Config:
        from_attributes = True


class InterviewApplicationOut(BaseModel):
    id: int
    status: str
    student: InterviewStudentOut
    job: InterviewJobOut

    class Config:
        from_attributes = True


# Interview Round Schemas
class InterviewRoundCreate(BaseModel):
    job_id: int
    round_name: str
    round_type: InterviewRoundTypeEnum
    round_order: int
    description: Optional[str] = None
    duration_minutes: int = 60


class InterviewRoundUpdate(BaseModel):
    round_name: Optional[str] = None
    round_type: Optional[InterviewRoundTypeEnum] = None
    round_order: Optional[int] = None
    description: Optional[str] = None
    duration_minutes: Optional[int] = None
    is_active: Optional[bool] = None


class InterviewRoundOut(BaseModel):
    id: int
    job_id: int
    round_name: str
    round_type: InterviewRoundTypeEnum
    round_order: int
    description: Optional[str]
    duration_minutes: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# Interview Schemas
class InterviewerAssignment(BaseModel):
    interviewer_user_id: int
    interviewer_name: str
    interviewer_designation: Optional[str] = None
    interviewer_email: EmailStr
    is_primary: bool = False


class InterviewCreate(BaseModel):
    application_id: int
    round_id: int
    scheduled_at: datetime
    duration_minutes: int = 60
    mode: InterviewModeEnum
    location: Optional[str] = None
    notes: Optional[str] = None
    interviewers: List[InterviewerAssignment]


class InterviewUpdate(BaseModel):
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    mode: Optional[InterviewModeEnum] = None
    meeting_link: Optional[str] = None
    location: Optional[str] = None
    status: Optional[InterviewStatusEnum] = None
    notes: Optional[str] = None


class InterviewDelegateRequest(BaseModel):
    new_interviewer_user_id: int
    new_interviewer_name: str
    new_interviewer_email: EmailStr
    new_interviewer_designation: Optional[str] = None
    transfer_notes: Optional[str] = None
    remove_current_interviewer: bool = True


class InterviewAssignmentOut(BaseModel):
    id: int
    interviewer_user_id: int
    interviewer_name: str
    interviewer_designation: Optional[str]
    interviewer_email: str
    is_primary: bool
    assigned_at: datetime

    class Config:
        from_attributes = True


class InterviewOut(BaseModel):
    id: int
    application_id: int
    round_id: int
    scheduled_at: datetime
    duration_minutes: int
    mode: InterviewModeEnum
    meeting_link: Optional[str]
    meeting_id: Optional[str]
    location: Optional[str]
    status: InterviewStatusEnum
    notes: Optional[str]
    created_at: datetime
    assignments: List[InterviewAssignmentOut] = []
    application: Optional[InterviewApplicationOut] = None
    round: Optional[InterviewRoundOut] = None

    class Config:
        from_attributes = True


# Interview Evaluation Schemas
class InterviewEvaluationCreate(BaseModel):
    interview_id: int
    technical_skills: Optional[float] = None
    communication: Optional[float] = None
    problem_solving: Optional[float] = None
    cultural_fit: Optional[float] = None
    overall_rating: float
    strengths: Optional[str] = None
    weaknesses: Optional[str] = None
    comments: Optional[str] = None
    decision: InterviewDecisionEnum


class InterviewEvaluationOut(BaseModel):
    id: int
    interview_id: int
    interviewer_user_id: int
    interviewer_name: Optional[str] = None # Added field
    technical_skills: Optional[float]
    communication: Optional[float]
    problem_solving: Optional[float]
    cultural_fit: Optional[float]
    overall_rating: float
    strengths: Optional[str]
    weaknesses: Optional[str]
    comments: Optional[str]
    decision: InterviewDecisionEnum
    evaluated_at: datetime

    class Config:
        from_attributes = True


# Interview Recording Schemas
class InterviewRecordingCreate(BaseModel):
    interview_id: int
    recording_url: str
    recording_duration_seconds: Optional[int] = None
    file_size_bytes: Optional[int] = None
    storage_provider: Optional[str] = None
    meta_data: Optional[dict] = None


class InterviewRecordingOut(BaseModel):
    id: int
    interview_id: int
    recording_url: str
    recording_duration_seconds: Optional[int]
    file_size_bytes: Optional[int]
    storage_provider: Optional[str]
    meta_data: Optional[dict]
    created_at: datetime

    class Config:
        from_attributes = True


# Dashboard Schemas
class InterviewDashboardStats(BaseModel):
    upcoming_interviews: int
    completed_interviews: int
    pending_evaluations: int
    total_candidates: int


class CandidateInterviewInfo(BaseModel):
    interview_id: int
    student_id: int
    student_name: str
    student_email: str
    job_title: str
    current_round: str
    interview_status: InterviewStatusEnum
    scheduled_at: Optional[datetime]
    overall_rating: Optional[float]


class InterviewAnalytics(BaseModel):
    average_rating: float
    total_interviews: int
    selection_rate: float
    rejection_rate: float
    interviews_by_round: dict
    interviews_by_status: dict
