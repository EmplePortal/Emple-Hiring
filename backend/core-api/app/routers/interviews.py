from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session, joinedload

from app.db.models.application import Application
from app.db.models.company import Company
from app.db.models.interview import (
    Interview,
    InterviewAssignment,
    InterviewEvaluation,
    InterviewRecording,
    InterviewRound,
    InterviewStatusEnum,
)
from app.db.models.job import Job
from app.db.models.student import Student
from app.db.models.user import User, UserRoleEnum
from app.db.session import get_db
from app.dependencies import get_current_user, require_role
from app.routers.student import get_student_for_user
from app.schemas.interview import (
    CandidateInterviewInfo,
    InterviewAnalytics,
    InterviewCreate,
    InterviewDashboardStats,
    InterviewEvaluationCreate,
    InterviewEvaluationOut,
    InterviewOut,
    InterviewRecordingCreate,
    InterviewRecordingOut,
    InterviewRoundCreate,
    InterviewRoundOut,
    InterviewRoundUpdate,
    InterviewUpdate,
    InterviewDelegateRequest,
)
from app.services.interview_service import InterviewService


router = APIRouter()


# Interview Rounds
@router.post("/rounds/", response_model=InterviewRoundOut, status_code=status.HTTP_201_CREATED)
def create_interview_round(
    payload: InterviewRoundCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Create interview round for a job"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company profile not found")

    job = db.query(Job).filter(Job.id == payload.job_id, Job.company_id == company.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    round = InterviewRound(**payload.model_dump())
    db.add(round)
    db.commit()
    db.refresh(round)
    return round


@router.get("/rounds/job/{job_id}/", response_model=List[InterviewRoundOut])
def list_interview_rounds(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all interview rounds for a job"""
    rounds = (
        db.query(InterviewRound)
        .filter(InterviewRound.job_id == job_id, InterviewRound.is_active == True)
        .order_by(InterviewRound.round_order)
        .all()
    )
    return rounds


@router.put("/rounds/{round_id}/", response_model=InterviewRoundOut)
def update_interview_round(
    round_id: int,
    payload: InterviewRoundUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Update interview round"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    round = (
        db.query(InterviewRound)
        .join(Job)
        .filter(InterviewRound.id == round_id, Job.company_id == company.id)
        .first()
    )
    if not round:
        raise HTTPException(status_code=404, detail="Interview round not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(round, key, value)

    round.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(round)
    return round


@router.delete("/rounds/{round_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_interview_round(
    round_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Soft delete interview round"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    round = (
        db.query(InterviewRound)
        .join(Job)
        .filter(InterviewRound.id == round_id, Job.company_id == company.id)
        .first()
    )
    if not round:
        raise HTTPException(status_code=404, detail="Interview round not found")

    round.is_active = False
    round.updated_at = datetime.utcnow()
    db.commit()
    return None


# Interviews
@router.post("/", response_model=InterviewOut, status_code=status.HTTP_201_CREATED)
def schedule_interview(
    payload: InterviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Schedule an interview for a candidate"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company profile not found")

    application = (
        db.query(Application)
        .join(Job)
        .filter(Application.id == payload.application_id, Job.company_id == company.id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    round = db.query(InterviewRound).filter(InterviewRound.id == payload.round_id).first()
    if not round:
        raise HTTPException(status_code=404, detail="Interview round not found")

    interview_data = payload.model_dump(exclude={"interviewers"})
    interview = Interview(**interview_data)

    # Generate meeting link based on mode
    if payload.mode.value == "google_meet":
        meeting_info = InterviewService.generate_google_meet_link(0)
        interview.meeting_link = meeting_info["meeting_link"]
        interview.meeting_id = meeting_info["meeting_id"]
    elif payload.mode.value == "zoom":
        meeting_info = InterviewService.generate_zoom_link(
            0, payload.scheduled_at, payload.duration_minutes
        )
        interview.meeting_link = meeting_info["meeting_link"]
        interview.meeting_id = meeting_info["meeting_id"]
        interview.meeting_password = meeting_info.get("meeting_password")

    db.add(interview)
    db.flush()

    # Assign interviewers
    for interviewer_data in payload.interviewers:
        assignment = InterviewAssignment(
            interview_id=interview.id, **interviewer_data.model_dump()
        )
        db.add(assignment)

    db.commit()
    db.refresh(interview)

    # Send notifications
    student = application.student
    InterviewService.send_interview_notification(
        db,
        student.user_id,
        "Interview Scheduled",
        f"Your interview for {application.job.title} is scheduled",
        {"interview_id": interview.id, "scheduled_at": interview.scheduled_at.isoformat()},
    )

    # Schedule reminders
    user_ids = [student.user_id] + [a.interviewer_user_id for a in payload.interviewers]
    InterviewService.schedule_interview_notifications(db, interview, user_ids)

    return interview


@router.get("/", response_model=List[InterviewOut])
def list_interviews(
    status: InterviewStatusEnum = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List interviews based on user role"""
    query = db.query(Interview).options(
        joinedload(Interview.assignments),
        joinedload(Interview.application).joinedload(Application.student).joinedload(Student.user),
        joinedload(Interview.application).joinedload(Application.student).joinedload(Student.college),
        joinedload(Interview.application).joinedload(Application.job).joinedload(Job.company),
        joinedload(Interview.round)
    )

    if current_user.role == UserRoleEnum.company:
        company = db.query(Company).filter(Company.user_id == current_user.id).first()
        query = query.join(Application).join(Job).filter(Job.company_id == company.id)
    elif current_user.role == UserRoleEnum.student:
        student = get_student_for_user(db, current_user)
        query = query.join(Application).filter(Application.student_id == student.id)
    elif current_user.role == UserRoleEnum.college:
        # College can see interviews for their students
        query = (
            query.join(Application)
            .join(Student)
            .filter(Student.college_id == current_user.college.id)
        )

    if status:
        query = query.filter(Interview.status == status)

    interviews = query.order_by(Interview.scheduled_at.desc()).all()
    return interviews


@router.get("/{interview_id}/", response_model=InterviewOut)
def get_interview(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get interview details"""
    interview = (
        db.query(Interview)
        .options(
            joinedload(Interview.assignments),
            joinedload(Interview.application).joinedload(Application.student).joinedload(Student.user),
            joinedload(Interview.application).joinedload(Application.job),
            joinedload(Interview.round)
        )
        .filter(Interview.id == interview_id)
        .first()
    )
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    return interview


@router.put("/{interview_id}/", response_model=InterviewOut)
def update_interview(
    interview_id: int,
    payload: InterviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Update interview details"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    interview = (
        db.query(Interview)
        .join(Application)
        .join(Job)
        .filter(Interview.id == interview_id, Job.company_id == company.id)
        .first()
    )
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(interview, key, value)

    interview.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(interview)
    return interview

@router.post("/{interview_id}/delegate/", response_model=InterviewOut)
def delegate_interview(
    interview_id: int,
    payload: InterviewDelegateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Delegate/Reassign interview to another person"""
    try:
        return InterviewService.delegate_interview(
            db=db,
            interview_id=interview_id,
            current_user_id=current_user.id,
            new_interviewer_id=payload.new_interviewer_user_id,
            new_interviewer_name=payload.new_interviewer_name,
            new_interviewer_email=payload.new_interviewer_email,
            new_interviewer_designation=payload.new_interviewer_designation,
            transfer_notes=payload.transfer_notes,
            remove_current=payload.remove_current_interviewer
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delegate interview: {str(e)}")


# Interview Evaluations
@router.post("/evaluations/", response_model=InterviewEvaluationOut, status_code=status.HTTP_201_CREATED)
def submit_evaluation(
    payload: InterviewEvaluationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit interview evaluation"""
    interview = db.query(Interview).filter(Interview.id == payload.interview_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    # Check if user is assigned as interviewer
    assignment = (
        db.query(InterviewAssignment)
        .filter(
            InterviewAssignment.interview_id == payload.interview_id,
            InterviewAssignment.interviewer_user_id == current_user.id,
        )
        .first()
    )
    if not assignment and current_user.role != UserRoleEnum.company:
        raise HTTPException(status_code=403, detail="Not authorized to evaluate this interview")

    evaluation = InterviewEvaluation(
        interviewer_user_id=current_user.id, **payload.model_dump()
    )
    db.add(evaluation)

    # Update interview status
    interview.status = InterviewStatusEnum.completed
    interview.updated_at = datetime.utcnow()

    # Update application status based on decision
    InterviewService.update_application_status_after_evaluation(
        db, interview, payload.decision.value
    )

    db.commit()
    db.refresh(evaluation)

    # Prepare response with interviewer name
    out = InterviewEvaluationOut.from_orm(evaluation)
    out.interviewer_name = current_user.full_name

    # Notify student
    student = interview.application.student
    InterviewService.send_interview_notification(
        db,
        student.user_id,
        "Interview Evaluation Complete",
        f"Your interview for {interview.application.job.title} has been evaluated",
        {"interview_id": interview.id, "decision": payload.decision.value},
    )

    return out


@router.get("/evaluations/{interview_id}/", response_model=List[InterviewEvaluationOut])
def get_interview_evaluations(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get evaluations for an interview"""
    results = (
        db.query(InterviewEvaluation)
        .options(joinedload(InterviewEvaluation.interviewer))
        .filter(InterviewEvaluation.interview_id == interview_id)
        .all()
    )
    
    # Map interviewer full_name to interviewer_name field in schema
    out = []
    for r in results:
        data = InterviewEvaluationOut.from_orm(r)
        data.interviewer_name = r.interviewer.full_name
        out.append(data)
        
    return out


# Interview Recordings
@router.post("/recordings/", response_model=InterviewRecordingOut, status_code=status.HTTP_201_CREATED)
def upload_recording(
    payload: InterviewRecordingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Upload interview recording"""
    recording = InterviewRecording(**payload.model_dump())
    db.add(recording)
    db.commit()
    db.refresh(recording)
    return recording


@router.get("/recordings/{interview_id}/", response_model=List[InterviewRecordingOut])
def get_interview_recordings(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Get recordings for an interview"""
    recordings = (
        db.query(InterviewRecording)
        .filter(InterviewRecording.interview_id == interview_id)
        .all()
    )
    return recordings


# Dashboard & Analytics
@router.get("/dashboard/stats/")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Get interview dashboard statistics"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()

    upcoming = (
        db.query(Interview)
        .join(Application)
        .join(Job)
        .filter(
            Job.company_id == company.id,
            Interview.status == InterviewStatusEnum.scheduled,
            Interview.scheduled_at > datetime.utcnow(),
        )
        .count()
    )

    completed = (
        db.query(Interview)
        .join(Application)
        .join(Job)
        .filter(Job.company_id == company.id, Interview.status == InterviewStatusEnum.completed)
        .count()
    )

    pending_evaluations = (
        db.query(Interview)
        .join(Application)
        .join(Job)
        .outerjoin(InterviewEvaluation)
        .filter(
            Job.company_id == company.id,
            Interview.status == InterviewStatusEnum.completed,
            InterviewEvaluation.id == None,
        )
        .count()
    )

    total_candidates = (
        db.query(Application.student_id)
        .join(Job)
        .join(Interview)
        .filter(Job.company_id == company.id)
        .distinct()
        .count()
    )

    return InterviewDashboardStats(
        upcoming_interviews=upcoming,
        completed_interviews=completed,
        pending_evaluations=pending_evaluations,
        total_candidates=total_candidates,
    )


@router.get("/dashboard/candidates/")
def get_candidates_interview_info(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Get candidate interview information"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()

    interviews = (
        db.query(Interview)
        .join(Application, Interview.application_id == Application.id)
        .join(Job, Application.job_id == Job.id)
        .join(Student, Application.student_id == Student.id)
        .join(User, Student.user_id == User.id)
        .join(InterviewRound, Interview.round_id == InterviewRound.id)
        .outerjoin(InterviewEvaluation, Interview.id == InterviewEvaluation.interview_id)
        .filter(Job.company_id == company.id)
        .order_by(Interview.scheduled_at.desc())
        .all()
    )

    result = []
    for interview in interviews:
        student = interview.application.student
        evaluation = interview.evaluations[0] if interview.evaluations else None

        result.append(
            CandidateInterviewInfo(
                interview_id=interview.id,
                student_id=student.id,
                student_name=student.user.full_name,
                student_email=student.user.email,
                job_title=interview.application.job.title,
                current_round=interview.round.round_name,
                interview_status=interview.status,
                scheduled_at=interview.scheduled_at,
                overall_rating=evaluation.overall_rating if evaluation else None,
            )
        )

    return result


@router.get("/analytics/")
def get_interview_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company)),
):
    """Get interview analytics"""
    company = db.query(Company).filter(Company.user_id == current_user.id).first()
    analytics = InterviewService.get_interview_analytics(db, company.id)
    return InterviewAnalytics(**analytics)
