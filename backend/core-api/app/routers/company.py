from datetime import datetime
from typing import List
import pandas as pd
import io
import uuid
from fastapi.responses import StreamingResponse
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.models.company import Company
from app.db.models.job import HiringTypeEnum, Job
from app.db.models.application import Application, ApplicationStatusEnum
from app.db.models.interview import Interview, InterviewRound
from app.db.models.assessment import AssessmentAttempt
from app.db.models.placement_drive import PlacementDrive, PlacementDriveStatusEnum
from app.db.models.user import UserRoleEnum, User
from app.db.models.notification import Notification
from app.db.session import get_db
from app.dependencies import require_role, get_current_user
from app.schemas.company import CompanyOut, CompanyUpdate
from app.schemas.job import JobCreate, JobOut
from app.schemas.placement_drive import PlacementDriveCreate, PlacementDriveOut
from app.utils.redis_client import publish_notification


router = APIRouter()


def get_company_for_user(db: Session, user: User) -> Company:
    company = db.query(Company).filter(Company.user_id == user.id).first()
    if not company:
        company = Company(
            user_id=user.id,
            name=user.full_name or user.email,
            description=None,
            industry=None,
            location=None,
            website=None,
        )
        db.add(company)
        db.commit()
        db.refresh(company)
    return company


@router.get("/profile/", response_model=CompanyOut)
def get_profile(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    if not company:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company profile not found")
    return company


@router.put("/profile/", response_model=CompanyOut)
def update_profile(
    payload: CompanyUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    if not company:
        company = Company(user_id=current_user.id)
        db.add(company)

    company.name = payload.name
    company.description = payload.description
    company.industry = payload.industry
    company.location = payload.location
    company.website = payload.website

    db.commit()
    db.refresh(company)
    return company


@router.get("/jobs/", response_model=List[dict])
def list_company_jobs(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    jobs = db.query(Job).filter(Job.company_id == company.id).all()
    result = []
    for job in jobs:
        result.append({
            "id": job.id,
            "title": job.title,
            "description": job.description,
            "requirements": job.requirements,
            "min_qualification": job.min_qualification,
            "hiring_type": job.hiring_type.value,
            "type": job.hiring_type.value, # For frontend compatibility
            "application_start_date": job.application_start_date.isoformat() if job.application_start_date else None,
            "application_end_date": job.application_end_date.isoformat() if job.application_end_date else None,
            "deadline": job.application_end_date.isoformat() if job.application_end_date else None, # For frontend compatibility
            "is_active": job.is_active,
            "status": "open" if job.is_active else "closed", # For frontend compatibility
            "applicants_count": len(job.applications),
        })
    return result


@router.post("/jobs/", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_company_job(
    payload: JobCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    if not company.is_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Company is not verified")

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


@router.put("/jobs/{job_id}/", response_model=JobOut)
def update_company_job(
    job_id: int,
    payload: JobCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == company.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    job.title = payload.title
    job.assessment_id = payload.assessment_id
    job.description = payload.description
    job.location = payload.location
    job.salary_range = payload.salary_range
    job.requirements = payload.requirements
    job.min_qualification = payload.min_qualification
    job.preferred_qualification = payload.preferred_qualification
    job.eligibility_criteria = payload.eligibility_criteria
    job.hiring_type = HiringTypeEnum(payload.hiring_type)
    job.application_start_date = payload.application_start_date
    job.application_end_date = payload.application_end_date

    db.commit()
    db.refresh(job)
    return job


@router.get("/jobs/{job_id}/", response_model=JobOut)
def get_company_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == company.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return job


@router.get("/applicants/", response_model=List[dict])
def list_all_applicants(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    
    # Query all applications for jobs belonging to this company
    applications = (
        db.query(Application)
        .join(Job)
        .filter(Job.company_id == company.id)
        .all()
    )
    
    result = []
    for app_obj in applications:
        # Get latest interview round if any
        latest_interview = (
            db.query(Interview)
            .filter(Interview.application_id == app_obj.id)
            .order_by(Interview.created_at.desc())
            .first()
        )
        
        # Get latest assessment result for the currently assigned assessment
        assessment_result = None
        if app_obj.assessment_id:
            latest_attempt = (
                db.query(AssessmentAttempt)
                .filter(
                    AssessmentAttempt.application_id == app_obj.id,
                    AssessmentAttempt.assessment_id == app_obj.assessment_id
                )
                .order_by(AssessmentAttempt.created_at.desc())
                .first()
            )
            if latest_attempt and latest_attempt.result:
                assessment_result = {
                    "score": float(latest_attempt.result.total_score),
                    "percentage": float(latest_attempt.result.percentage),
                    "status": latest_attempt.status
                }
            elif latest_attempt:
                assessment_result = {
                    "score": None,
                    "percentage": None,
                    "status": latest_attempt.status
                }

        result.append({
            "id": app_obj.id,
            "job_id": app_obj.job_id,
            "full_name": app_obj.student.user.full_name,
            "email": app_obj.student.user.email,
            "phone": app_obj.student.phone or "",
            "college_name": app_obj.student.college.name if app_obj.student.college else "N/A",
            "job_title": app_obj.job.title,
            "status": app_obj.status.value if hasattr(app_obj.status, 'value') else app_obj.status,
            "applied_at": app_obj.applied_at.isoformat(),
            "resume_url": app_obj.student.resume_url or "",
            "current_round": latest_interview.round.round_name if latest_interview and latest_interview.round else None,
            "assessment_result": assessment_result,
            "active_assessment_id": str(app_obj.assessment_id) if app_obj.assessment_id else None,
        })
    return result


@router.post("/applications/{application_id}/status/")
def update_application_status(
    application_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    status_val = payload.get("status")
    if not status_val:
        raise HTTPException(status_code=400, detail="Status is required")
        
    application = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .join(Company, Job.company_id == Company.id)
        .filter(Application.id == application_id, Company.user_id == current_user.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    
    try:
        application.status = ApplicationStatusEnum(status_val)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")
        
    db.commit()
    return {"status": "ok"}


@router.post("/applications/{application_id}/assign-assessment/")
def assign_assessment(
    application_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    assessment_id = payload.get("assessment_id")
    if not assessment_id:
        raise HTTPException(status_code=400, detail="Assessment ID is required")
        
    application = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .join(Company, Job.company_id == Company.id)
        .filter(Application.id == application_id, Company.user_id == current_user.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    
    # Ensure assessment_id is a valid UUID object
    try:
        if isinstance(assessment_id, str):
            assessment_uuid = uuid.UUID(assessment_id)
        else:
            assessment_uuid = assessment_id
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invalid Assessment ID format")

    application.assessment_id = assessment_uuid
    application.status = ApplicationStatusEnum.assessment_pending
    application.updated_at = datetime.now() # Force update timestamp
    
    # NEW: Terminate any existing 'in_progress' attempts for this application
    # This prevents "Test in Progress" from blocking the new assignment
    from app.db.models.assessment import AssessmentAttempt
    db.query(AssessmentAttempt).filter(
        AssessmentAttempt.application_id == application.id,
        AssessmentAttempt.status == "in_progress"
    ).update({"status": "terminated", "is_submitted": True})
    
    db.commit()
    
    # Notify student
    try:
        notification = Notification(
            user_id=application.student.user_id,
            type="assessment_scheduled",
            title="Assessment Scheduled",
            message=f"An assessment has been scheduled for your application to {application.job.title}",
            data={"application_id": application.id, "assessment_id": str(assessment_uuid)},
        )
        db.add(notification)
        db.commit()
        
        publish_notification(
            application.student.user_id,
            {
                "type": "assessment_scheduled",
                "title": "Assessment Scheduled",
                "message": f"An assessment has been scheduled for your application to {application.job.title}",
                "application_id": application.id,
                "assessment_id": str(assessment_uuid),
            },
        )
    except Exception as e:
        print(f"Notification error: {e}")
        pass
        
    return {"status": "ok"}


@router.get("/jobs/{job_id}/applications/", response_model=List[dict])
def list_job_applications(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == company.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    applications = db.query(Application).filter(Application.job_id == job.id).all()
    result = []
    for app_obj in applications:
        result.append(
            {
                "id": app_obj.id,
                "student_id": app_obj.student_id,
                "full_name": app_obj.student.user.full_name,
                "email": app_obj.student.user.email,
                "college_name": app_obj.student.college.name if app_obj.student.college else "N/A",
                "status": app_obj.status.value if hasattr(app_obj.status, 'value') else app_obj.status,
                "applied_at": app_obj.applied_at.isoformat(),
            }
        )
    return result


@router.get("/jobs/{job_id}/export-applicants/")
def export_job_applicants(
    job_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    job = db.query(Job).filter(Job.id == job_id, Job.company_id == company.id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    applications = db.query(Application).filter(Application.job_id == job.id).all()
    
    data = []
    for app_obj in applications:
        student = app_obj.student
        data.append({
            "Applicant Name": student.user.full_name,
            "Email": student.user.email,
            "College": student.college.name if student.college else "N/A",
            "Degree": student.degree or "N/A",
            "Branch": student.branch or "N/A",
            "CGPA": student.cgpa or "N/A",
            "Status": app_obj.status.value if hasattr(app_obj.status, 'value') else app_obj.status,
            "Applied Date": app_obj.applied_at.strftime("%Y-%m-%d %H:%M:%S"),
        })

    if not data:
        raise HTTPException(status_code=400, detail="No applicants found to export")

    df = pd.DataFrame(data)
    
    # Create Excel file in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Applicants')
    
    output.seek(0)
    
    headers = {
        'Content-Disposition': f'attachment; filename="applicants_{job.title.replace(" ", "_")}.xlsx"'
    }
    
    return StreamingResponse(
        output,
        headers=headers,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )


@router.get("/applicants/export/")
def export_all_applicants(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    
    # Query all applications for jobs belonging to this company
    applications = (
        db.query(Application)
        .join(Job)
        .filter(Job.company_id == company.id)
        .all()
    )
    
    data = []
    for app_obj in applications:
        student = app_obj.student
        data.append({
            "Applicant Name": student.user.full_name,
            "Email": student.user.email,
            "Job Applied": app_obj.job.title,
            "College": student.college.name if student.college else "N/A",
            "Degree": student.degree or "N/A",
            "Branch": student.branch or "N/A",
            "CGPA": student.cgpa or "N/A",
            "Status": app_obj.status.value if hasattr(app_obj.status, 'value') else app_obj.status,
            "Applied Date": app_obj.applied_at.strftime("%Y-%m-%d %H:%M:%S"),
        })

    if not data:
        raise HTTPException(status_code=400, detail="No applicants found to export")

    df = pd.DataFrame(data)
    
    # Create Excel file in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='All Applicants')
    
    output.seek(0)
    
    headers = {
        'Content-Disposition': f'attachment; filename="all_applicants_{company.name.replace(" ", "_")}.xlsx"'
    }
    
    return StreamingResponse(
        output,
        headers=headers,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )


@router.post("/applications/{application_id}/shortlist/", status_code=status.HTTP_200_OK)
def shortlist_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    application = (
        db.query(Application)
        .join(Job)
        .join(Company)
        .filter(Application.id == application_id, Company.user_id == current_user.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    application.status = ApplicationStatusEnum.shortlisted
    db.commit()
    notification = Notification(
        user_id=application.student.user_id,
        type="application_status",
        title="Application shortlisted",
        message="Your application has been shortlisted",
        data={"application_id": application.id, "status": application.status.value},
    )
    db.add(notification)
    db.commit()
    try:
        publish_notification(
            application.student.user_id,
            {
                "type": "application_status",
                "title": "Application shortlisted",
                "message": "Your application has been shortlisted",
                "application_id": application.id,
                "status": application.status.value,
            },
        )
    except Exception:
        pass
    return {"status": "ok"}


@router.post("/applications/{application_id}/reject/", status_code=status.HTTP_200_OK)
def reject_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    application = (
        db.query(Application)
        .join(Job)
        .join(Company)
        .filter(Application.id == application_id, Company.user_id == current_user.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    application.status = ApplicationStatusEnum.rejected
    db.commit()
    notification = Notification(
        user_id=application.student.user_id,
        type="application_status",
        title="Application rejected",
        message="Your application has been rejected",
        data={"application_id": application.id, "status": application.status.value},
    )
    db.add(notification)
    db.commit()
    try:
        publish_notification(
            application.student.user_id,
            {
                "type": "application_status",
                "title": "Application rejected",
                "message": "Your application has been rejected",
                "application_id": application.id,
                "status": application.status.value,
            },
        )
    except Exception:
        pass
    return {"status": "ok"}


@router.post("/applications/{application_id}/offer/", status_code=status.HTTP_200_OK)
def offer_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    application = (
        db.query(Application)
        .join(Job)
        .join(Company)
        .filter(Application.id == application_id, Company.user_id == current_user.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    application.status = ApplicationStatusEnum.offered
    db.commit()
    notification = Notification(
        user_id=application.student.user_id,
        type="application_status",
        title="Offer received",
        message="You have received an offer",
        data={"application_id": application.id, "status": application.status.value},
    )
    db.add(notification)
    db.commit()
    try:
        publish_notification(
            application.student.user_id,
            {
                "type": "application_status",
                "title": "Offer received",
                "message": "You have received an offer",
                "application_id": application.id,
                "status": application.status.value,
            },
        )
    except Exception:
        pass
    return {"status": "ok"}


@router.post("/drives/", response_model=PlacementDriveOut, status_code=status.HTTP_201_CREATED)
def create_drive(
    payload: PlacementDriveCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    drive = PlacementDrive(
        company_id=company.id,
        college_id=payload.college_id,
        job_id=payload.job_id,
        title=payload.title,
        description=payload.description,
        drive_date=payload.drive_date,
        status=PlacementDriveStatusEnum.planned,
    )
    db.add(drive)
    db.commit()
    db.refresh(drive)
    notification = Notification(
        user_id=drive.college.user_id,
        type="drive_created",
        title="New placement drive proposed",
        message=drive.title,
        data={"drive_id": drive.id},
    )
    db.add(notification)
    db.commit()
    try:
        publish_notification(
            drive.college.user_id,
            {
                "type": "drive_created",
                "title": "New placement drive proposed",
                "message": drive.title,
                "drive_id": drive.id,
            },
        )
    except Exception:
        pass
    return drive


@router.get("/drives/", response_model=List[PlacementDriveOut])
def list_company_drives(
    db: Session = Depends(get_db),
    current_user=Depends(require_role(UserRoleEnum.company)),
):
    company = get_company_for_user(db, current_user)
    drives = db.query(PlacementDrive).filter(PlacementDrive.company_id == company.id).all()
    return drives
