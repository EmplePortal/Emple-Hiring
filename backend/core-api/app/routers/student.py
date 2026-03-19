from typing import List
import os
import shutil
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.db.models.job import Job, HiringTypeEnum
from app.db.models.student import Student
from app.db.models.user import UserRoleEnum, User
from app.db.models.assessment import AssessmentAttempt
from app.db.session import get_db
from app.dependencies import require_role
from app.schemas.student import StudentOut, StudentUpdate
from app.schemas.job import JobOut
from app.db.models.application import Application
from app.schemas.application import ApplicationOut


router = APIRouter()


def get_student_for_user(db: Session, user: User) -> Student:
    student = db.query(Student).filter(Student.user_id == user.id).first()
    if not student:
        student = Student(
            user_id=user.id,
            college_id=None,
            enrollment_number=None,
            current_year=None,
            degree=None,
            branch=None,
            cgpa=None,
            skills=None,
            resume_url=None,
        )
        db.add(student)
        db.commit()
        db.refresh(student)
    return student


@router.get("/profile/", response_model=StudentOut)
def get_profile(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    student = get_student_for_user(db, current_user)
    
    # Add user details to the response
    student.full_name = current_user.full_name
    student.email = current_user.email
    return student


@router.post("/photo/upload/")
async def upload_photo(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    # Allow JPG, PNG, WEBP
    allowed_extensions = {'.jpg', '.jpeg', '.png', '.webp'}
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"File type {ext} not allowed. Supported: {', '.join(allowed_extensions)}")

    # Create uploads directory
    upload_dir = "static/profile_photos"
    if not os.path.exists(upload_dir):
        os.makedirs(upload_dir)

    # Clean filename and prepend user ID
    safe_filename = "".join([c for c in file.filename if c.isalnum() or c in "._-"]).strip()
    file_path = f"{upload_dir}/{current_user.id}_{int(datetime.now().timestamp())}_{safe_filename}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Update student record
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        student = Student(user_id=current_user.id)
        db.add(student)
    
    student.profile_photo = f"/{file_path}"
    db.commit()

    return {"url": f"/{file_path}"}


@router.put("/profile/", response_model=StudentOut)
def update_profile(
    payload: StudentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    student = get_student_for_user(db, current_user)

    # Update User Information if provided
    if payload.full_name:
        current_user.full_name = payload.full_name
        db.add(current_user)

    # Basic Information
    student.phone = payload.phone
    student.address = payload.address
    student.dob = payload.dob
    student.gender = payload.gender
    student.linkedin_url = payload.linkedin_url
    student.github_url = payload.github_url
    student.portfolio_url = payload.portfolio_url
    if payload.profile_photo:
        student.profile_photo = payload.profile_photo

    # Academic Details
    student.college_id = payload.college_id
    student.enrollment_number = payload.enrollment_number
    student.current_year = payload.current_year
    student.degree = payload.degree
    student.branch = payload.branch
    student.cgpa = payload.cgpa
    
    # Complex Profile Data
    student.profile_data = payload.profile_data
    
    # Guardian Information
    student.guardian_name = payload.guardian_name
    student.guardian_phone = payload.guardian_phone
    student.guardian_relation = payload.guardian_relation

    student.skills = payload.skills
    student.resume_url = payload.resume_url
    student.placement_status = payload.placement_status or student.placement_status

    db.commit()
    db.refresh(student)
    db.refresh(current_user)
    
    # Add user details to the response
    student.full_name = current_user.full_name
    student.email = current_user.email
    return student


@router.post("/document/upload/")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    # Allow PDF, JPG, PNG, DOC, DOCX
    allowed_extensions = {'.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'}
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"File type {ext} not allowed. Supported: {', '.join(allowed_extensions)}")

    # Create uploads directory
    upload_dir = "static/documents"
    if not os.path.exists(upload_dir):
        os.makedirs(upload_dir)

    # Clean filename and prepend user ID
    safe_filename = "".join([c for c in file.filename if c.isalnum() or c in "._-"]).strip()
    file_path = f"{upload_dir}/{current_user.id}_{datetime.now().timestamp()}_{safe_filename}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {"url": f"/{file_path}", "filename": file.filename}


@router.get("/jobs/")
def list_jobs_for_student(
    hiring_type: HiringTypeEnum | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    db.query(Student).filter(Student.user_id == current_user.id).first()
    query = db.query(Job).filter(Job.is_active.is_(True))
    if hiring_type:
        query = query.filter(Job.hiring_type == hiring_type)
    jobs = query.all()
    return jobs


from app.db.models.company import Company


@router.get("/applications/", response_model=List[dict])
def list_student_applications(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    student = get_student_for_user(db, current_user)
    applications = (
        db.query(Application)
        .join(Job)
        .join(Company)
        .filter(Application.student_id == student.id)
        .all()
    )
    
    result = []
    for app in applications:
        assessment_info = None
        if app.assessment_id:
            # Check if there's a result for this assessment
            latest_attempt = (
                db.query(AssessmentAttempt)
                .filter(
                    AssessmentAttempt.application_id == app.id,
                    AssessmentAttempt.assessment_id == app.assessment_id
                )
                .order_by(AssessmentAttempt.created_at.desc())
                .first()
            )
            
            assessment_info = {
                "id": str(app.assessment_id),
                "title": app.assessment.title if app.assessment else "Assessment",
                "status": latest_attempt.status if latest_attempt else "not_started",
                "attempt_id": latest_attempt.id if latest_attempt else None,
            }

        result.append({
            "id": app.id,
            "job": {
                "id": app.job_id,
                "title": app.job.title,
                "company_name": app.job.company.name,
            },
            "status": app.status.value if hasattr(app.status, 'value') else app.status,
            "assessment": assessment_info,
            "applied_at": app.applied_at.isoformat(),
            "created_at": app.applied_at.isoformat(), # For frontend compatibility
        })
    return result


@router.post("/resume/upload/")
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    student = get_student_for_user(db, current_user)
    
    # Create uploads directory if it doesn't exist
    upload_dir = "static/resumes"
    if not os.path.exists(upload_dir):
        os.makedirs(upload_dir)

    file_path = f"{upload_dir}/{current_user.id}_{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Update student record - assuming relative path for simplicity
    student.resume_url = f"/{file_path}"
    db.commit()
    
    return {"resume_url": student.resume_url}


@router.delete("/resume/")
def delete_resume(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.student)),
):
    student = get_student_for_user(db, current_user)
    if student.resume_url:
        # Optionally delete physical file here
        student.resume_url = None
        db.commit()
    return {"status": "success"}
