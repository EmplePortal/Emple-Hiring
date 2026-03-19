from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.models.application import Application, ApplicationSourceEnum, ApplicationStatusEnum
from app.db.models.job import Job
from app.db.models.student import Student
from app.db.models.user import UserRoleEnum
from app.db.session import get_db
from app.dependencies import require_role
from app.schemas.application import ApplicationCreate, ApplicationOut
from app.db.models.notification import Notification
from app.utils.redis_client import publish_notification
from app.routers.student import get_student_for_user


router = APIRouter()


@router.post("/", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def apply_to_job(
    payload: ApplicationCreate,
    db: Session = Depends(get_db),
    current_student_user=Depends(require_role(UserRoleEnum.student)),
):
    job = db.query(Job).filter(Job.id == payload.job_id, Job.is_active.is_(True)).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    student = get_student_for_user(db, current_student_user)

    existing = (
        db.query(Application)
        .filter(Application.job_id == job.id, Application.student_id == student.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already applied to this job")

    application = Application(
        job_id=job.id,
        student_id=student.id,
        college_id=student.college_id,
        status=ApplicationStatusEnum.applied,
        source=ApplicationSourceEnum.direct,
    )
    db.add(application)
    notification = Notification(
        user_id=student.user_id,
        type="application_created",
        title="Application submitted",
        message=f"You applied to {job.title}",
        data={"job_id": job.id, "application_id": application.id},
    )
    db.add(notification)
    db.commit()
    db.refresh(application)
    try:
        publish_notification(
            student.user_id,
            {
                "type": "application_created",
                "title": "Application submitted",
                "message": f"You applied to {job.title}",
                "job_id": job.id,
                "application_id": application.id,
            },
        )
    except Exception:
        pass
    return application


@router.get("/", response_model=List[ApplicationOut])
def list_my_applications(
    db: Session = Depends(get_db),
    current_student_user=Depends(require_role(UserRoleEnum.student)),
):
    student = get_student_for_user(db, current_student_user)

    applications = db.query(Application).filter(Application.student_id == student.id).all()
    return applications
