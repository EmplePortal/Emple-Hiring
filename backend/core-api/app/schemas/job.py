from datetime import datetime
from enum import Enum
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


class HiringTypeEnum(str, Enum):
    on_campus = "on_campus"
    off_campus = "off_campus"


class JobBase(BaseModel):
    title: str
    description: str
    location: Optional[str] = None
    salary_range: Optional[str] = None
    requirements: Optional[str] = None
    min_qualification: Optional[str] = None
    preferred_qualification: Optional[str] = None
    eligibility_criteria: Optional[dict] = None
    hiring_type: Optional[HiringTypeEnum] = HiringTypeEnum.off_campus
    application_start_date: Optional[datetime] = None
    application_end_date: Optional[datetime] = None
    assessment_id: Optional[UUID] = None


class JobCreate(JobBase):
    pass


class JobOut(JobBase):
    id: int
    company_id: int
    is_active: bool

    class Config:
        from_attributes = True

