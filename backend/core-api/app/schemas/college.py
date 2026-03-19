from pydantic import BaseModel, EmailStr


class CollegeBase(BaseModel):
    name: str
    address: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    contact_email: EmailStr | None = None


class CollegeUpdate(CollegeBase):
    pass


class CollegeOut(CollegeBase):
    id: int
    is_verified: bool

    class Config:
        from_attributes = True

