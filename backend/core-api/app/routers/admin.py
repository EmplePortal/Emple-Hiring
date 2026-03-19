from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models.user import User, UserRoleEnum
from app.db.models.company import Company
from app.db.models.college import College
from app.db.models.student import Student
from app.db.models.job import Job
from app.db.models.application import Application, ApplicationStatusEnum
from app.db.session import get_db
from app.dependencies import require_role


router = APIRouter()


@router.get("/dashboard/")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_jobs = db.query(func.count(Job.id)).scalar() or 0
    total_colleges = db.query(func.count(College.id)).scalar() or 0
    total_companies = db.query(func.count(Company.id)).scalar() or 0
    total_applications = db.query(func.count(Application.id)).scalar() or 0
    shortlisted = (
        db.query(func.count(Application.id))
        .filter(Application.status == ApplicationStatusEnum.shortlisted)
        .scalar()
        or 0
    )
    offers = (
        db.query(func.count(Application.id))
        .filter(Application.status == ApplicationStatusEnum.offered)
        .scalar()
        or 0
    )
    return {
        "total_users": total_users,
        "total_jobs": total_jobs,
        "total_colleges": total_colleges,
        "total_companies": total_companies,
        "total_applications": total_applications,
        "shortlisted": shortlisted,
        "offers": offers,
    }


@router.get("/companies/pending", response_model=List[dict])
def pending_companies(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    companies = db.query(Company).filter(Company.is_verified.is_(False)).all()
    return [{"id": c.id, "name": c.name, "user_id": c.user_id} for c in companies]


@router.post("/companies/{company_id}/approve")
def approve_company(
    company_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        return {"status": "not_found"}
    company.is_verified = True
    db.commit()
    return {"status": "ok"}


@router.post("/companies/{company_id}/reject")
def reject_company(
    company_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        return {"status": "not_found"}
    company.is_verified = False
    db.commit()
    return {"status": "ok"}


@router.get("/colleges/pending", response_model=List[dict])
def pending_colleges(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    colleges = db.query(College).filter(College.is_verified.is_(False)).all()
    return [{"id": c.id, "name": c.name, "user_id": c.user_id} for c in colleges]


@router.post("/colleges/{college_id}/approve")
def approve_college(
    college_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        return {"status": "not_found"}
    college.is_verified = True
    db.commit()
    return {"status": "ok"}


@router.post("/colleges/{college_id}/reject")
def reject_college(
    college_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        return {"status": "not_found"}
    college.is_verified = False
    db.commit()
    return {"status": "ok"}


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    users = db.query(User).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.value,
            "is_active": u.is_active,
        }
        for u in users
    ]


@router.get("/companies", response_model=List[dict])
def list_companies(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    companies = db.query(Company).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "email": c.user.email,
            "location": c.location,
            "is_approved": c.is_verified,
            "industry": c.industry,
            "website": c.website,
        }
        for c in companies
    ]


@router.get("/colleges", response_model=List[dict])
def list_colleges(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    colleges = db.query(College).all()
    result = []
    for c in colleges:
        student_count = db.query(func.count(Student.id)).filter(Student.college_id == c.id).scalar() or 0
        result.append({
            "id": c.id,
            "name": c.name,
            "email": c.user.email,
            "location": f"{c.city}, {c.country}" if c.city and c.country else (c.city or c.country or "India"),
            "is_approved": c.is_verified,
            "website": "", # College model doesn't have website yet
            "student_count": student_count,
        })
    return result


@router.get("/jobs")
def list_all_jobs(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.admin)),
):
    jobs = db.query(Job).all()
    result = []
    for job in jobs:
        result.append(
            {
                "id": job.id,
                "title": job.title,
                "company_name": job.company.name,
                "hiring_type": job.hiring_type.value,
                "is_active": job.is_active,
                "applicants_count": len(job.applications),
                "created_at": job.created_at.isoformat(),
            }
        )
    return result

