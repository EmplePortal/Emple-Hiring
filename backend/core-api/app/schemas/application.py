from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class ApplicationStatusEnum(str, Enum):
    applied = "applied"
    under_review = "under_review"
    shortlisted = "shortlisted"
    rejected = "rejected"
    offered = "offered"
    accepted = "accepted"
    declined = "declined"


class ApplicationBase(BaseModel):
    status: ApplicationStatusEnum


class ApplicationCreate(BaseModel):
    job_id: int


class ApplicationOut(BaseModel):
    id: int
    job_id: int
    student_id: int
    status: ApplicationStatusEnum
    applied_at: datetime

    class Config:
        from_attributes = True

