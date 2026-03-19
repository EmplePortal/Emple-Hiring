from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.models.company import Company
from app.db.models.job import HiringTypeEnum, Job
from app.db.models.user import UserRoleEnum
from app.db.session import get_db
from app.dependencies import require_role
from app.routers.company import get_company_for_user
from app.schemas.job import JobCreate, JobOut


router = APIRouter()


@router.post("/", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreate,
    db: Session = Depends(get_db),
    current_company_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_company_user)

    job = Job(
        company_id=company.id,
        assessment_id=payload.assessment_id,
        title=payload.title,
        description=payload.description,
        location=payload.location,
        salary_range=payload.salary_range,
        requirements=payload.requirements,
        min_qualification=payload.min_qualification,
        preferred_qualification=payload.preferred_qualification,
        eligibility_criteria=payload.eligibility_criteria,
        hiring_type=HiringTypeEnum(payload.hiring_type),
        application_start_date=payload.application_start_date,
        application_end_date=payload.application_end_date,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@router.get("/", response_model=List[dict])
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.query(Job).filter(Job.is_active.is_(True)).all()
    result = []
    for job in jobs:
        result.append({
            "id": job.id,
            "title": job.title,
            "company_name": job.company.name,
            "location": job.location or job.company.location,
            "type": job.hiring_type.value,
            "salary_range": job.salary_range or "Competitive",
            "deadline": job.application_end_date.isoformat() if job.application_end_date else None,
            "description": job.description,
            "status": "open" if job.is_active else "closed",
            "assessment_id": str(job.assessment_id) if job.assessment_id else None
        })
    return result


@router.get("/{job_id}/", response_model=dict)
def get_job_detail(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    
    return {
        "id": job.id,
        "title": job.title,
        "company_id": job.company_id,
        "company_name": job.company.name,
        "location": job.location or job.company.location,
        "type": job.hiring_type.value,
        "salary_range": job.salary_range or "Competitive",
        "deadline": job.application_end_date.isoformat() if job.application_end_date else None,
        "description": job.description,
        "status": "open" if job.is_active else "closed",
        "requirements": job.requirements.split("\n") if job.requirements else [],
        "qualifications": {
            "min_qualification": job.min_qualification,
            "preferred_qualification": job.preferred_qualification,
        },
        "assessment_id": str(job.assessment_id) if job.assessment_id else None
    }
