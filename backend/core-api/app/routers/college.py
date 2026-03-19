from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.models.college import College
from app.db.models.student import Student
from app.db.models.job import Job
from app.db.models.placement_drive import PlacementDrive, PlacementDriveStatusEnum
from app.db.models.user import UserRoleEnum, User
from app.db.models.notification import Notification
from app.utils.redis_client import publish_notification
from app.db.session import get_db
from app.dependencies import require_role
from app.schemas.college import CollegeOut, CollegeUpdate
from app.schemas.student import StudentOut
from app.schemas.placement_drive import PlacementDriveCreate, PlacementDriveOut


router = APIRouter()


def get_college_for_user(db: Session, user: User) -> College:
    college = db.query(College).filter(College.user_id == user.id).first()
    if not college:
        college = College(
            user_id=user.id,
            name=user.full_name or user.email,
            address=None,
            city=None,
            state=None,
            country=None,
            contact_email=None,
        )
        db.add(college)
        db.commit()
        db.refresh(college)
    return college


@router.get("/profile/", response_model=CollegeOut)
def get_profile(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = db.query(College).filter(College.user_id == current_user.id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College profile not found")
    return college


@router.put("/profile/", response_model=CollegeOut)
def update_profile(
    payload: CollegeUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = db.query(College).filter(College.user_id == current_user.id).first()
    if not college:
        college = College(user_id=current_user.id)
        db.add(college)

    college.name = payload.name
    college.address = payload.address
    college.city = payload.city
    college.state = payload.state
    college.country = payload.country
    college.contact_email = payload.contact_email

    db.commit()
    db.refresh(college)
    return college


@router.get("/students/", response_model=List[dict])
def list_students(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = get_college_for_user(db, current_user)
    students = db.query(Student).filter(Student.college_id == college.id).all()
    result = []
    for s in students:
        result.append({
            "id": s.id,
            "full_name": s.user.full_name,
            "email": s.user.email,
            "placement_status": s.placement_status,
            "is_verified": s.is_verified_by_college,
        })
    return result


@router.patch("/students/{student_id}/verify", response_model=StudentOut)
def verify_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = get_college_for_user(db, current_user)
    student = db.query(Student).filter(Student.id == student_id, Student.college_id == college.id).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    student.is_verified_by_college = True
    db.commit()
    db.refresh(student)
    return student


@router.patch("/students/{student_id}/placement-status", response_model=StudentOut)
def update_student_placement_status(
    student_id: int,
    status_value: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = get_college_for_user(db, current_user)
    student = db.query(Student).filter(Student.id == student_id, Student.college_id == college.id).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    student.placement_status = status_value
    db.commit()
    db.refresh(student)
    return student


@router.get("/jobs/", response_model=List[dict])
def list_college_jobs(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    db.query(College).filter(College.user_id == current_user.id).first()
    jobs = db.query(Job).filter(Job.is_active.is_(True)).all()
    result = []
    for job in jobs:
        result.append(
            {
                "id": job.id,
                "title": job.title,
                "company_name": job.company.name,
                "hiring_type": job.hiring_type.value,
                "application_end_date": job.application_end_date.isoformat() if job.application_end_date else None,
                "is_active": job.is_active,
                "applicants_count": len(job.applications),
            }
        )
    return result


@router.get("/drives", response_model=List[dict])
def list_college_drives(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = get_college_for_user(db, current_user)
    drives = db.query(PlacementDrive).filter(PlacementDrive.college_id == college.id).all()
    result = []
    for drive in drives:
        result.append(
            {
                "id": drive.id,
                "title": drive.title,
                "status": drive.status.value,
                "drive_date": drive.drive_date,
            }
        )
    return result


@router.post("/drives/{drive_id}/confirm", response_model=dict)
def confirm_drive(
    drive_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = get_college_for_user(db, current_user)
    drive = (
        db.query(PlacementDrive)
        .filter(PlacementDrive.id == drive_id, PlacementDrive.college_id == college.id)
        .first()
    )
    if not drive:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Drive not found")
    drive.status = PlacementDriveStatusEnum.confirmed
    db.commit()
    notification = Notification(
        user_id=drive.company.user_id,
        type="drive_confirmed",
        title="Placement drive confirmed",
        message=drive.title,
        data={"drive_id": drive.id},
    )
    db.add(notification)
    db.commit()
    try:
        publish_notification(
            drive.company.user_id,
            {
                "type": "drive_confirmed",
                "title": "Placement drive confirmed",
                "message": drive.title,
                "drive_id": drive.id,
            },
        )
    except Exception:
        pass
    return {"status": "ok"}


@router.post("/drives", response_model=PlacementDriveOut)
def schedule_placement_drive(
    payload: PlacementDriveCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.college)),
):
    college = get_college_for_user(db, current_user)
    
    # Check if job exists and get company_id
    job = db.query(Job).filter(Job.id == payload.job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
        
    drive = PlacementDrive(
        company_id=job.company_id,
        college_id=college.id,
        job_id=job.id,
        title=payload.title,
        description=payload.description,
        drive_date=payload.drive_date,
        status=PlacementDriveStatusEnum.planned
    )
    
    db.add(drive)
    db.commit()
    db.refresh(drive)
    
    # Notify company
    notification = Notification(
        user_id=job.company.user_id,
        type="drive_requested",
        title="New placement drive request",
        message=f"{college.name} requested a drive for {job.title}",
        data={"drive_id": drive.id, "college_id": college.id},
    )
    db.add(notification)
    db.commit()
    
    try:
        publish_notification(
            job.company.user_id,
            {
                "type": "drive_requested",
                "title": "New placement drive request",
                "message": f"{college.name} requested a drive for {job.title}",
                "drive_id": drive.id,
            },
        )
    except Exception:
        pass
        
    return drive
