from datetime import datetime
from typing import Optional, Any

from pydantic import BaseModel


class NotificationBase(BaseModel):
    type: str
    title: str
    message: str
    data: Optional[dict[str, Any]] = None


class NotificationOut(NotificationBase):
    id: int
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

