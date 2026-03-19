from pydantic import BaseModel


class CompanyBase(BaseModel):
    name: str
    description: str | None = None
    industry: str | None = None
    location: str | None = None
    website: str | None = None


class CompanyUpdate(CompanyBase):
    pass


class CompanyOut(CompanyBase):
    id: int
    is_verified: bool

    class Config:
        from_attributes = True

