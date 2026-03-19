from pydantic import BaseModel
from typing import List, Optional, Dict, Any


class StudentBase(BaseModel):
    # Basic Information
    phone: Optional[str] = None
    nationality: Optional[str] = None
    pan_card: Optional[str] = None
    aadhar_card: Optional[str] = None
    address: Optional[str] = None
    dob: Optional[str] = None
    gender: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    profile_photo: Optional[str] = None
    
    # Academic Details
    college_id: Optional[int] = None
    enrollment_number: Optional[str] = None
    current_year: Optional[str] = None
    degree: Optional[str] = None
    branch: Optional[str] = None
    cgpa: Optional[float] = None
    
    # Complex Profile Data
    profile_data: Optional[Dict[str, Any]] = {}
    
    # Guardian Information
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None
    guardian_relation: Optional[str] = None

    skills: Optional[str] = None
    resume_url: Optional[str] = None
    placement_status: Optional[str] = None


class StudentUpdate(StudentBase):
    full_name: Optional[str] = None


class StudentOut(StudentBase):
    id: int
    user_id: int
    is_verified_by_college: bool
    full_name: Optional[str] = None
    email: Optional[str] = None

    class Config:
        from_attributes = True

