from enum import Enum

from pydantic import BaseModel, EmailStr


class UserRoleEnum(str, Enum):
    admin = "admin"
    company = "company"
    college = "college"
    student = "student"


class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: UserRoleEnum


class UserCreate(UserBase):
    password: str


class UserOut(UserBase):
    id: int
    is_active: bool

    class Config:
        from_attributes = True

