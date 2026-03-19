from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, JSON
from sqlalchemy.orm import relationship, backref

from app.db.session import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True)
    
    # Basic Information
    phone = Column(String, nullable=True)
    nationality = Column(String, nullable=True)
    pan_card = Column(String, nullable=True)
    aadhar_card = Column(String, nullable=True)
    address = Column(String, nullable=True)
    dob = Column(String, nullable=True)
    gender = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)
    profile_photo = Column(String, nullable=True)
    
    # Academic Details
    enrollment_number = Column(String, nullable=True)
    current_year = Column(String, nullable=True)
    degree = Column(String, nullable=True)
    branch = Column(String, nullable=True)
    cgpa = Column(Float, nullable=True)
    
    # Complex Profile Data (Education history, Experience, Projects, etc.)
    # Structure: {
    #   education: [{school, board, year, score, specialization}, ...],
    #   internships: [{company, role, duration, responsibilities, technologies, outcomes}, ...],
    #   work_experience: [{company, role, duration, responsibilities, achievements}, ...],
    #   projects: [{title, description, technologies, github_link, demo_link, outcomes}, ...],
    #   positions_of_responsibility: [{role, organization, description}, ...],
    #   technical_skills: {languages: [], tools: [], subjects: []},
    #   accomplishments: {certificates: [], awards: [], patents: [], publications: [], scholarships: []},
    #   extra_curriculars: [],
    #   volunteer_work: [],
    #   documents: [{title, url}, ...]
    # }
    profile_data = Column(JSON, nullable=True, default={})
    
    # Guardian Information
    guardian_name = Column(String, nullable=True)
    guardian_phone = Column(String, nullable=True)
    guardian_relation = Column(String, nullable=True)

    skills = Column(Text, nullable=True)
    resume_url = Column(String, nullable=True)
    is_verified_by_college = Column(Boolean, default=False)
    placement_status = Column(String, default="not_placed")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False, onupdate=datetime.utcnow)

    user = relationship("User", backref=backref("student", uselist=False))
    college = relationship("College", backref="students")

