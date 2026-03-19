from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class PlacementDriveStatusEnum(str, Enum):
    planned = "planned"
    confirmed = "confirmed"
    completed = "completed"
    cancelled = "cancelled"


class PlacementDriveBase(BaseModel):
    title: str
    description: str | None = None
    drive_date: datetime | None = None


class PlacementDriveCreate(PlacementDriveBase):
    college_id: int
    job_id: int | None = None


class PlacementDriveOut(PlacementDriveBase):
    id: int
    company_id: int
    college_id: int
    job_id: int | None = None
    status: PlacementDriveStatusEnum

    class Config:
        from_attributes = True

