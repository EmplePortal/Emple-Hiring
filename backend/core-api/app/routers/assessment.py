from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File, Form
from fastapi.responses import StreamingResponse, JSONResponse
import pandas as pd
import io
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.dependencies import get_current_user, require_role
from app.db.models.user import UserRoleEnum, User
from app.db.models.application import Application, ApplicationStatusEnum
from app.db.models.assessment import (
    Assessment, Question, CodingTestCase, QuestionBank, TestBlueprint, 
    BlueprintSection, AssessmentAttempt, AssessmentResult,
    question_bank_questions, assessment_questions
)
from app.schemas.assessment import (
    AssessmentCreate, AssessmentUpdate, AssessmentListItem, CreateAttemptResponse, AttemptListItem,
    GeneratedTest, TestGenerationRequest, TestBlueprintCreate, TestBlueprintOut,
    McqUploadResponse, McqSubmitResponsesRequest, McqEvaluateResult,
    SessionStatusResponse, IntegrityLogRequest, QuestionCreate, QuestionResponse, QuestionUpdate,
    QuestionInAssessmentResponse, QuestionInAssessmentCreate,
    QuestionBankCreate, QuestionBankResponse, QuestionBankListResponse, QuestionBankStats,
    QuestionBankUpdate, QuestionInBankCreate, QuestionInBankResponse, QuestionBankQuestionsResponse,
    QuestionBankUploadResponse, CodeExecutionRequest, CodeTestRunRequest, 
    CodeExecutionResponse, CodeTestRunResponse
)
from app.services.question_service import QuestionService
from app.services.mcq_service import McqService
from app.services.question_bank_service import QuestionBankService
from app.services.code_execution_service import CodeExecutionService
from app.services import test_session_service

router = APIRouter()

# --- Question Banks ---

@router.post("/question-banks/", response_model=QuestionBankResponse)
def create_question_bank(
    payload: QuestionBankCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Create a new question bank (Company only)."""
    return QuestionBankService.create_question_bank(payload, current_user, db)

@router.get("/question-banks/", response_model=QuestionBankListResponse)
def list_question_banks(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List question banks."""
    return QuestionBankService.get_question_banks(current_user, db, page, per_page, category, search)

@router.get("/question-banks/stats/", response_model=QuestionBankStats)
def get_bank_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Get question bank stats."""
    return QuestionBankService.get_question_bank_stats(current_user, db)

@router.get("/question-banks/{bank_id}/", response_model=QuestionBankResponse)
def get_question_bank(
    bank_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific question bank."""
    return QuestionBankService.get_question_bank(str(bank_id), current_user, db)

@router.put("/question-banks/{bank_id}/", response_model=QuestionBankResponse)
def update_question_bank(
    bank_id: UUID,
    payload: QuestionBankUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Update a question bank."""
    return QuestionBankService.update_question_bank(str(bank_id), payload, current_user, db)

@router.delete("/question-banks/{bank_id}/")
def delete_question_bank(
    bank_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Delete a question bank."""
    return QuestionBankService.delete_question_bank(str(bank_id), current_user, db)

@router.get("/question-banks/{bank_id}/questions/", response_model=QuestionBankQuestionsResponse)
def get_bank_questions(
    bank_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    difficulty: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get questions in a bank."""
    return QuestionBankService.get_bank_questions(str(bank_id), current_user, db, page, per_page, difficulty, search)

@router.post("/question-banks/{bank_id}/questions/", response_model=QuestionInBankResponse)
def add_question_to_bank(
    bank_id: UUID,
    payload: QuestionInBankCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Add a question to a bank."""
    return QuestionBankService.add_question_to_bank(str(bank_id), payload, current_user, db)

@router.delete("/question-banks/{bank_id}/questions/{question_id}/")
def remove_question_from_bank(
    bank_id: UUID,
    question_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Remove a question from a bank."""
    return QuestionBankService.remove_question_from_bank(str(bank_id), str(question_id), current_user, db)

# --- Code Execution ---

@router.post("/code/execute/")
async def execute_code(
    payload: CodeExecutionRequest,
    current_user: User = Depends(get_current_user)
):
    """Execute code directly."""
    result = await CodeExecutionService.execute_code(
        payload.code, payload.language, payload.input_data
    )
    return CodeExecutionResponse(
        success=result.success,
        output=result.output,
        error=result.error,
        execution_time=result.execution_time,
        memory_used=result.memory_used,
        exit_code=result.exit_code
    )

@router.post("/code/run-tests/")
async def run_code_tests(
    payload: CodeTestRunRequest,
    current_user: User = Depends(get_current_user)
):
    """Run test cases against code."""
    results = await CodeExecutionService.run_test_cases(
        payload.code, payload.language, payload.test_cases
    )
    
    passed = sum(1 for r in results if r.passed)
    
    test_results = [
        {
            "passed": r.passed,
            "input": r.input_data,
            "expected": r.expected_output,
            "actual": r.actual_output,
            "execution_time": r.execution_result.execution_time,
            "memory_used": r.execution_result.memory_used
        }
        for r in results
    ]
    
    return CodeTestRunResponse(
        success=all(r.passed for r in results) if results else False,
        total_tests=len(results),
        passed_tests=passed,
        test_results=test_results
    )

@router.post("/question-banks/upload/")
async def upload_question_bank(
    file: UploadFile = File(...),
    bank_name: str = Form(...),
    description: str = Form(None),
    category: str = Form(...),
    subject: str = Form(None),
    difficulty_level: str = Form(None),
    tags: str = Form("[]"),  # JSON string of tags array
    is_public: bool = Form(False),
    overwrite_existing: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Upload a question bank from a file."""
    import json
    try:
        tags_list = json.loads(tags) if tags else []
    except json.JSONDecodeError:
        tags_list = []
    
    upload_data = QuestionBankUploadRequest(
        bank_name=bank_name,
        description=description,
        category=category,
        subject=subject,
        difficulty_level=difficulty_level,
        tags=tags_list,
        is_public=is_public,
        overwrite_existing=overwrite_existing
    )
    return QuestionBankService.upload_question_bank(file, upload_data, current_user, db)

@router.get("/{assessment_id}/results/export/")
def export_assessment_results(
    assessment_id: UUID,
    format: str = Query(
        "csv",
        pattern="^(csv|excel|xlsx|json|docx)$",
        description="Export format: csv, excel/xlsx, json or docx",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Export assessment results for a specific assessment."""
    # Ensure the assessment belongs to the company
    assessment = db.query(Assessment).filter(
        Assessment.id == assessment_id,
        Assessment.created_by == current_user.id
    ).first()
    
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
        
    # Get all submitted attempts with their results
    results_query = db.query(AssessmentAttempt, AssessmentResult).join(
        AssessmentResult, AssessmentResult.attempt_id == AssessmentAttempt.id
    ).filter(
        AssessmentAttempt.assessment_id == assessment_id,
        AssessmentAttempt.is_submitted == True
    )
    
    rows = results_query.all()
    data = []
    for attempt, result in rows:
        data.append({
            "candidate_id": str(attempt.student_id),
            "attempt_number": attempt.attempt_number,
            "total_score": float(result.total_score or 0),
            "percentage": float(result.percentage or 0),
            "percentile_rank": float(result.percentile_rank) if result.percentile_rank is not None else None,
            "status": attempt.status,
            "started_at": attempt.start_time.isoformat() if attempt.start_time else None,
            "submitted_at": attempt.end_time.isoformat() if attempt.end_time else None,
        })
        
    df = pd.DataFrame(data)

    # JSON export – return raw data list
    if format == "json":
        return JSONResponse(content=data)

    buf = io.BytesIO()

    # Excel export
    if format in ("excel", "xlsx"):
        df.to_excel(buf, index=False, engine="openpyxl")
        buf.seek(0)
        return StreamingResponse(
            buf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename=results_{assessment_id}.xlsx"
            },
        )

    # Word (DOCX) export
    if format == "docx":
        try:
            from docx import Document  # type: ignore
        except ImportError:
            raise HTTPException(
                status_code=500,
                detail="Word export requires python-docx. Please install it with 'pip install python-docx'.",
            )

        document = Document()
        document.add_heading(f"Assessment Results - {assessment.title}", level=1)

        if data:
            table = document.add_table(rows=1, cols=len(data[0]))
            hdr_cells = table.rows[0].cells
            for idx, key in enumerate(data[0].keys()):
                hdr_cells[idx].text = str(key).replace("_", " ").title()

            for row in data:
                row_cells = table.add_row().cells
                for idx, value in enumerate(row.values()):
                    row_cells[idx].text = "" if value is None else str(value)
        else:
            document.add_paragraph("No results available for this assessment.")

        doc_buf = io.BytesIO()
        document.save(doc_buf)
        doc_buf.seek(0)

        return StreamingResponse(
            doc_buf,
            media_type=(
                "application/"
                "vnd.openxmlformats-officedocument.wordprocessingml.document"
            ),
            headers={
                "Content-Disposition": f"attachment; filename=results_{assessment_id}.docx"
            },
        )

    # Default CSV export
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=results_{assessment_id}.csv"},
    )

# --- Question Bank ---

@router.post("/questions/")
def create_question(
    payload: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Create a question manually."""
    return QuestionService.create_question(payload, current_user.id, db)

@router.get("/questions/")
def list_questions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List questions in the pool."""
    return QuestionService.get_questions(db)

@router.get("/questions/{question_id}/")
def get_question(
    question_id: UUID,
    db: Session = Depends(get_db)
):
    """Get question details."""
    return QuestionService.get_question_by_id(question_id, db)

@router.get("/student/attempts/")
def list_student_attempts(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    """List all assessment attempts and assigned assessments for the current student, deduplicated by assignment."""
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    
    # 1. Get all applications with assessments
    apps = db.query(Application).filter(
        Application.student_id == student.id,
        Application.assessment_id.isnot(None)
    ).all()
    
    # 2. Get all attempts
    attempts = db.query(AssessmentAttempt).filter(
        AssessmentAttempt.student_id == student.id
    ).order_by(AssessmentAttempt.created_at.desc()).all()
    
    out = []
    processed_application_ids = set()
    processed_attempt_ids = set()

    # Priority 1: Current assignments from applications
    for app in apps:
        processed_application_ids.add(app.id)
        
        # Find latest attempt for this specific application
        app_attempt = db.query(AssessmentAttempt).filter(
            AssessmentAttempt.application_id == app.id
        ).order_by(AssessmentAttempt.created_at.desc()).first()
        
        # Determine if we should show the "Start Test" button
        # 1. If application is explicitly pending, we MUST show it
        # 2. UNLESS there is already an active 'in_progress' attempt for this assignment
        show_assigned = False
        if app.status == ApplicationStatusEnum.assessment_pending:
            if not app_attempt or app_attempt.status != "in_progress":
                show_assigned = True
            # If there's an attempt but it's older than the assignment, it's a re-assignment
            elif app_attempt and app.updated_at > app_attempt.created_at:
                show_assigned = True

        if not show_assigned and app_attempt:
            processed_attempt_ids.add(app_attempt.id)
            # Calculate score if submitted
            percentage = None
            if app_attempt.is_submitted:
                try:
                    res = McqService.evaluate_mcq(app_attempt.id, student.id, db)
                    percentage = res.final_percentage
                except Exception:
                    percentage = None
            
            out.append({
                "id": str(app_attempt.id),
                "application_id": app.id,
                "assessment_id": str(app.assessment_id),
                "assessment_title": f"{app.assessment.title} ({app.job.company.user.full_name})" if app.assessment and app.job and app.job.company else (app.assessment.title if app.assessment else "Unknown"),
                "status": app_attempt.status,
                "is_submitted": app_attempt.is_submitted,
                "created_at": app_attempt.created_at,
                "final_percentage": percentage
            })
        elif show_assigned:
            # Show the assigned placeholder (Start Test button)
            out.append({
                "id": f"assigned-{app.id}",
                "application_id": app.id,
                "assessment_id": str(app.assessment_id),
                "assessment_title": f"{app.assessment.title} ({app.job.company.user.full_name})" if app.assessment and app.job and app.job.company else (app.assessment.title if app.assessment else "Assigned Assessment"),
                "status": "assigned",
                "is_submitted": False,
                "created_at": app.updated_at,
                "final_percentage": None
            })
            # If there was an old attempt, mark it as processed so it doesn't show in standalone
            if app_attempt:
                processed_attempt_ids.add(app_attempt.id)

    # Priority 2: Standalone attempts or historical attempts not linked to current applications
    # Deduplicate by assessment_id to keep history clean
    latest_standalone = {}
    for a in attempts:
        if a.id in processed_attempt_ids:
            continue
            
        a_id_str = str(a.assessment_id)
        if a_id_str not in latest_standalone:
            latest_standalone[a_id_str] = a

    for a_id_str, a in latest_standalone.items():
        percentage = None
        if a.is_submitted:
            try:
                res = McqService.evaluate_mcq(a.id, student.id, db)
                percentage = res.final_percentage
            except Exception:
                percentage = None
        
        out.append({
            "id": str(a.id),
            "assessment_id": a_id_str,
            "assessment_title": a.assessment.title if a.assessment else "Unknown",
            "status": a.status,
            "is_submitted": a.is_submitted,
            "created_at": a.created_at,
            "final_percentage": percentage
        })
            
    # Sort all by created_at desc
    out.sort(key=lambda x: x["created_at"], reverse=True)
    return out

@router.get("/{assessment_id}/attempts/")
def list_assessment_attempts(
    assessment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """List all attempts for a specific assessment (Company only)."""
    assessment = db.query(Assessment).filter(
        Assessment.id == assessment_id,
        Assessment.created_by == current_user.id
    ).first()
    
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
        
    attempts = db.query(AssessmentAttempt).filter(
        AssessmentAttempt.assessment_id == assessment_id
    ).order_by(AssessmentAttempt.created_at.desc()).all()
    
    out = []
    for a in attempts:
        percentage = None
        if a.is_submitted:
            res = McqService.evaluate_mcq(a.id, a.student_id, db)
            percentage = res.final_percentage
            
        out.append({
            "id": str(a.id),
            "student_name": a.student.user.full_name if a.student and a.student.user else "Unknown",
            "student_email": a.student.user.email if a.student and a.student.user else "N/A",
            "status": a.status,
            "is_submitted": a.is_submitted,
            "created_at": a.created_at,
            "final_percentage": percentage,
            "integrity_score": 100 - (len(a.integrity_logs) * 5) # Rough heuristic
        })
    return out

@router.get("/attempts/{attempt_id}/integrity/")
def get_attempt_integrity(
    attempt_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Get integrity logs for an attempt (Company only)."""
    attempt = db.query(AssessmentAttempt).filter(AssessmentAttempt.id == attempt_id).first()
    if not attempt or attempt.assessment.created_by != current_user.id:
        raise HTTPException(status_code=404, detail="Attempt not found")
        
    return {
        "attempt_id": str(attempt_id),
        "student_name": attempt.student.user.full_name,
        "logs": [
            {
                "event_type": log.event_type,
                "timestamp": log.timestamp,
                "details": log.details
            }
            for log in attempt.integrity_logs
        ]
    }

# --- Blueprints ---

@router.post("/blueprints/")
def create_blueprint(
    payload: TestBlueprintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Create a test blueprint (Company only)."""
    bp = TestBlueprint(
        name=payload.name,
        role_name=payload.role_name,
        description=payload.description,
        total_duration_minutes=payload.total_duration_minutes,
        created_by=current_user.id
    )
    db.add(bp)
    db.flush()
    
    for sec_data in payload.sections:
        sec = BlueprintSection(
            blueprint_id=bp.id,
            question_bank_id=sec_data.question_bank_id,
            section_name=sec_data.section_name,
            section_type=sec_data.section_type,
            weightage=sec_data.weightage,
            duration_minutes=sec_data.duration_minutes,
            question_count=sec_data.question_count,
            cutoff_percentage=sec_data.cutoff_percentage,
            difficulty_distribution=sec_data.difficulty_distribution,
            skills_required=sec_data.skills_required
        )
        db.add(sec)
    
    db.commit()
    db.refresh(bp)
    return bp

@router.get("/blueprints/")
def list_blueprints(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all blueprints."""
    return db.query(TestBlueprint).options(joinedload(TestBlueprint.sections)).filter(TestBlueprint.is_active == True).all()

@router.get("/blueprints/{blueprint_id}/")
def get_blueprint(
    blueprint_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Get blueprint details (Company only)."""
    bp = db.query(TestBlueprint).options(joinedload(TestBlueprint.sections)).filter(TestBlueprint.id == blueprint_id).first()
    if not bp:
        raise HTTPException(status_code=404, detail="Blueprint not found")
    return bp

@router.put("/blueprints/{blueprint_id}/")
def update_blueprint(
    blueprint_id: UUID,
    payload: TestBlueprintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Update a test blueprint (Company only)."""
    bp = db.query(TestBlueprint).filter(TestBlueprint.id == blueprint_id).first()
    if not bp:
        raise HTTPException(status_code=404, detail="Blueprint not found")
    
    bp.name = payload.name
    bp.role_name = payload.role_name
    bp.description = payload.description
    bp.total_duration_minutes = payload.total_duration_minutes
    
    # Delete old sections and add new ones
    db.query(BlueprintSection).filter(BlueprintSection.blueprint_id == blueprint_id).delete()
    
    for sec_data in payload.sections:
        sec = BlueprintSection(
            blueprint_id=bp.id,
            question_bank_id=sec_data.question_bank_id,
            section_name=sec_data.section_name,
            section_type=sec_data.section_type,
            weightage=sec_data.weightage,
            duration_minutes=sec_data.duration_minutes,
            question_count=sec_data.question_count,
            cutoff_percentage=sec_data.cutoff_percentage,
            difficulty_distribution=sec_data.difficulty_distribution,
            skills_required=sec_data.skills_required
        )
        db.add(sec)
    
    db.commit()
    db.refresh(bp)
    return bp

# --- Assessments ---

@router.post("/")
def create_assessment(
    payload: AssessmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Create an assessment (either from a blueprint or manually)."""
    bp_name = "No Blueprint"
    bp_duration = 0
    q_count = 0
    
    if payload.blueprint_id:
        bp = db.query(TestBlueprint).filter(TestBlueprint.id == payload.blueprint_id).first()
        if not bp:
            raise HTTPException(status_code=404, detail="Blueprint not found")
        bp_name = bp.name
        bp_duration = bp.total_duration_minutes
        q_count = sum(s.question_count for s in bp.sections)
        
    a = Assessment(
        blueprint_id=payload.blueprint_id,
        title=payload.title,
        description=payload.description,
        start_time=payload.start_time,
        end_time=payload.end_time,
        max_attempts=payload.max_attempts,
        instructions=payload.instructions,
        config=payload.config,
        created_by=current_user.id,
        # New Mock Test fields
        category=payload.category,
        subject=payload.subject,
        exam_type=payload.exam_type,
        organization=payload.organization,
        total_marks=payload.total_marks,
        passing_marks=payload.passing_marks,
        negative_marking=payload.negative_marking,
        negative_marking_ratio=payload.negative_marking_ratio,
        shuffle_questions=payload.shuffle_questions,
        shuffle_options=payload.shuffle_options,
        show_result_immediately=payload.show_result_immediately,
        allow_review=payload.allow_review,
        requires_approval=payload.requires_approval,
        tags=payload.tags,
        is_public=payload.is_public
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    
    return AssessmentListItem(
        id=a.id,
        title=a.title,
        description=a.description,
        start_time=a.start_time,
        end_time=a.end_time,
        blueprint_name=bp_name,
        duration_minutes=bp_duration,
        is_active=a.is_active,
        category=a.category,
        question_count=q_count,
        total_attempts=0
    )

@router.get("/")
def list_assessments(
    active_only: bool = Query(True),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List assessments."""
    now = datetime.now(timezone.utc)
    query = db.query(Assessment)
    
    if active_only:
        query = query.filter(Assessment.is_active == True)
        
    assessments = query.all()
    
    out = []
    for a in assessments:
        try:
            bp_name = a.blueprint.name if a.blueprint else "No Blueprint"
            bp_duration = a.blueprint.total_duration_minutes if a.blueprint else 0
            q_count = sum(s.question_count for s in a.blueprint.sections) if a.blueprint else 0
            
            # Ensure dates are not None
            if not a.start_time or not a.end_time:
                continue

            out.append(AssessmentListItem(
                id=a.id,
                title=a.title,
                description=a.description,
                start_time=a.start_time,
                end_time=a.end_time,
                blueprint_name=bp_name,
                duration_minutes=bp_duration,
                is_active=a.is_active,
                category=a.category,
                question_count=q_count,
                total_attempts=len(a.attempts)
            ))
        except Exception as e:
            print(f"Error processing assessment {a.id}: {e}")
            continue
    return out

@router.get("/{assessment_id}/")
def get_assessment(
    assessment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get assessment details including blueprint and banks."""
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found")
        
    bp_name = a.blueprint.name if a.blueprint else "No Blueprint"
    bp_duration = a.blueprint.total_duration_minutes if a.blueprint else 0
    q_count = sum(s.question_count for s in a.blueprint.sections) if a.blueprint else 0
    
    # Get banks from blueprint
    banks = []
    if a.blueprint:
        for s in a.blueprint.sections:
            if s.question_bank:
                banks.append({
                    "id": str(s.question_bank.id),
                    "name": s.question_bank.name,
                    "category": s.question_bank.category
                })
    
    return {
        "id": str(a.id),
        "title": a.title,
        "description": a.description,
        "start_time": a.start_time,
        "end_time": a.end_time,
        "blueprint_name": bp_name,
        "duration_minutes": bp_duration,
        "is_active": a.is_active,
        "category": a.category,
        "subject": a.subject,
        "exam_type": a.exam_type,
        "organization": a.organization,
        "total_marks": float(a.total_marks) if a.total_marks else 0.0,
        "passing_marks": float(a.passing_marks) if a.passing_marks else 0.0,
        "negative_marking": a.negative_marking,
        "negative_marking_ratio": float(a.negative_marking_ratio) if a.negative_marking_ratio else 0.0,
        "shuffle_questions": a.shuffle_questions,
        "shuffle_options": a.shuffle_options,
        "show_result_immediately": a.show_result_immediately,
        "allow_review": a.allow_review,
        "requires_approval": a.requires_approval,
        "tags": a.tags,
        "question_count": q_count,
        "total_attempts": len(a.attempts),
        "banks": banks
    }

@router.put("/{assessment_id}/")
def update_assessment(
    assessment_id: UUID,
    payload: AssessmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Update an assessment (Company only)."""
    a = db.query(Assessment).filter(
        Assessment.id == assessment_id,
        Assessment.created_by == current_user.id
    ).first()
    
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found")
        
    update_data = payload.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(a, field, value)
        
    db.commit()
    db.refresh(a)
    
    bp_name = a.blueprint.name if a.blueprint else "No Blueprint"
    bp_duration = a.blueprint.total_duration_minutes if a.blueprint else 0
    q_count = sum(s.question_count for s in a.blueprint.sections) if a.blueprint else 0
    
    return AssessmentListItem(
        id=a.id,
        title=a.title,
        description=a.description,
        start_time=a.start_time,
        end_time=a.end_time,
        blueprint_name=bp_name,
        duration_minutes=bp_duration,
        is_active=a.is_active,
        category=a.category,
        question_count=q_count,
        total_attempts=len(a.attempts)
    )

@router.get("/{assessment_id}/questions/")
def get_assessment_questions(
    assessment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all questions for this assessment (from blueprint banks AND direct assignment)."""
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found")
        
    all_questions = []
    
    # 1. Get questions from blueprint banks
    if a.blueprint:
        bank_ids = [s.question_bank_id for s in a.blueprint.sections if s.question_bank_id]
        if bank_ids:
            from app.db.models.assessment import question_bank_questions
            bank_questions = db.query(Question).join(
                question_bank_questions
            ).filter(
                question_bank_questions.c.question_bank_id.in_(bank_ids),
                Question.is_active == True
            ).all()
            
            for q in bank_questions:
                # Mask correct answer for students
                correct_answer = q.correct_answer
                if current_user.role == UserRoleEnum.student:
                    correct_answer = {}

                all_questions.append(QuestionInAssessmentResponse(
                    id=q.id,
                    question_text=q.question_text,
                    options=q.options,
                    correct_answer=correct_answer,
                    explanation=q.explanation,
                    difficulty=q.difficulty,
                    section_type=q.section_type,
                    section_name=q.section_name,
                    skills=q.skills,
                    topics=q.topics,
                    time_limit_seconds=q.time_limit_seconds,
                    memory_limit_mb=q.memory_limit_mb,
                    created_at=q.created_at,
                    is_active=q.is_active,
                    question_order=0,
                    marks=1.0,
                    negative_marks=0.0
                ))
                
    # 2. Get questions directly assigned (Mock Test style)
    from app.db.models.assessment import assessment_questions
    direct_results = db.query(
        Question, 
        assessment_questions.c.question_order,
        assessment_questions.c.marks,
        assessment_questions.c.negative_marks
    ).join(
        assessment_questions, Question.id == assessment_questions.c.question_id
    ).filter(
        assessment_questions.c.assessment_id == assessment_id
    ).all()
    
    for q, order, marks, neg_marks in direct_results:
        # Mask correct answer for students
        correct_answer = q.correct_answer
        if current_user.role == UserRoleEnum.student:
            correct_answer = {}

        all_questions.append(QuestionInAssessmentResponse(
            id=q.id,
            question_text=q.question_text,
            options=q.options,
            correct_answer=correct_answer,
            explanation=q.explanation,
            difficulty=q.difficulty,
            section_type=q.section_type,
            section_name=q.section_name,
            skills=q.skills,
            topics=q.topics,
            time_limit_seconds=q.time_limit_seconds,
            memory_limit_mb=q.memory_limit_mb,
            created_at=q.created_at,
            is_active=q.is_active,
            question_order=order,
            marks=float(marks),
            negative_marks=float(neg_marks)
        ))
        
    return all_questions

@router.post("/{assessment_id}/direct-questions/")
def add_direct_question_to_assessment(
    assessment_id: UUID,
    payload: QuestionInAssessmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Assign a question directly to an assessment (Mock Test style)."""
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found")
        
    question_id = payload.question_id
    
    # If question data provided, create a new question first
    if payload.question_data:
        q = QuestionService.create_question(payload.question_data, current_user.id, db)
        question_id = q.id
    
    if not question_id:
        raise HTTPException(status_code=400, detail="Either question_id or question_data must be provided")
        
    # Associate with assessment
    from app.db.models.assessment import assessment_questions
    
    # Check if already associated
    existing = db.query(assessment_questions).filter_by(
        assessment_id=assessment_id, 
        question_id=question_id
    ).first()
    
    if not existing:
        ins = assessment_questions.insert().values(
            assessment_id=assessment_id,
            question_id=question_id,
            question_order=payload.question_order,
            marks=payload.marks,
            negative_marks=payload.negative_marks
        )
        db.execute(ins)
        db.commit()
        
    # Return the question details
    q = db.query(Question).filter(Question.id == question_id).first()
    return QuestionInAssessmentResponse(
        id=q.id,
        question_text=q.question_text,
        options=q.options,
        correct_answer=q.correct_answer,
        explanation=q.explanation,
        difficulty=q.difficulty,
        section_type=q.section_type,
        section_name=q.section_name,
        skills=q.skills,
        topics=q.topics,
        time_limit_seconds=q.time_limit_seconds,
        memory_limit_mb=q.memory_limit_mb,
        created_at=q.created_at,
        is_active=q.is_active,
        question_order=payload.question_order,
        marks=payload.marks,
        negative_marks=payload.negative_marks
    )

@router.delete("/{assessment_id}/direct-questions/{question_id}/")
def remove_direct_question_from_assessment(
    assessment_id: UUID,
    question_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Remove a directly assigned question from an assessment."""
    from app.db.models.assessment import assessment_questions
    delete_stmt = assessment_questions.delete().where(
        assessment_questions.c.assessment_id == assessment_id,
        assessment_questions.c.question_id == question_id
    )
    result = db.execute(delete_stmt)
    db.commit()
    
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Association not found")
        
    return {"status": "success"}

# --- MCQ Upload ---

@router.post("/mcq/upload/")
async def upload_mcq_file(
    file: UploadFile = File(...),
    blueprint_id: Optional[UUID] = Form(None),
    blueprint_section_id: Optional[UUID] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Upload MCQ questions via file."""
    return McqService.validate_and_create_from_file(
        file=file,
        db=db,
        blueprint_id=blueprint_id,
        blueprint_section_id=blueprint_section_id,
        created_by=current_user.id
    )

# --- Test Taking (Student) ---

@router.post("/{assessment_id}/attempts/")
def create_attempt(
    assessment_id: UUID,
    application_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    """Start or resume an assessment attempt."""
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    
    # Check if active
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a: raise HTTPException(status_code=404, detail="Assessment not found")
    
    # If application_id is provided, verify it belongs to the student
    if application_id:
        from app.db.models.application import Application
        app = db.query(Application).filter(Application.id == application_id, Application.student_id == student.id).first()
        if not app:
            raise HTTPException(status_code=403, detail="Invalid application ID")

    # Check for existing in-progress attempt
    # Only resume if it's the SAME assessment for the SAME application
    # AND there hasn't been a newer assignment since then
    existing_in_progress = db.query(AssessmentAttempt).filter(
        AssessmentAttempt.assessment_id == assessment_id,
        AssessmentAttempt.student_id == student.id,
        AssessmentAttempt.application_id == application_id,
        AssessmentAttempt.status == "in_progress"
    ).order_by(AssessmentAttempt.created_at.desc()).first()
    
    if existing_in_progress:
        # Check if the assignment was updated AFTER this attempt started
        # If so, we should probably allow a new attempt (if company re-assigned)
        if application_id:
            from app.db.models.application import Application
            app = db.query(Application).filter(Application.id == application_id).first()
            # 1. If the assigned assessment ID is different, it's a new assignment
            # 2. If it's the same assessment but it was updated AFTER the last attempt started
            if app and (str(app.assessment_id) != str(existing_in_progress.assessment_id) or app.updated_at > existing_in_progress.created_at):
                # Company re-assigned, so don't resume the old one
                existing_in_progress = None

    if existing_in_progress:
        return {
            "attempt_id": existing_in_progress.id, 
            "assessment_id": assessment_id, 
            "status": existing_in_progress.status,
            "start_time": existing_in_progress.start_time
        }

    # Logic to create or resume attempt...
    attempt = AssessmentAttempt(
        assessment_id=assessment_id,
        student_id=student.id,
        application_id=application_id,
        status="in_progress"
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return {
        "attempt_id": attempt.id, 
        "assessment_id": assessment_id, 
        "status": attempt.status,
        "start_time": attempt.start_time
    }

@router.get("/{assessment_id}/test/")
def get_assessment_test(
    assessment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    """Fetch randomized questions for the assessment."""
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a: raise HTTPException(status_code=404, detail="Assessment not found")
    
    req = TestGenerationRequest(
        blueprint_id=a.blueprint_id,
        candidate_id=current_user.id,
        assessment_id=assessment_id
    )
    return QuestionService.generate_test(req, db)

# --- Session Management ---

@router.post("/attempts/{attempt_id}/start/")
def start_session(
    attempt_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    return test_session_service.start_session(attempt_id, student.id, db)

@router.post("/attempts/{attempt_id}/end/")
def end_session(
    attempt_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    result = test_session_service.end_session(attempt_id, student.id, db)
    
    # Update application status if this attempt was linked to one
    attempt = db.query(AssessmentAttempt).filter(AssessmentAttempt.id == attempt_id).first()
    if attempt and attempt.application_id:
        from app.db.models.application import Application, ApplicationStatusEnum
        app = db.query(Application).filter(Application.id == attempt.application_id).first()
        if app:
            app.status = ApplicationStatusEnum.assessment_completed
            db.commit()
            
    return result

@router.get("/attempts/{attempt_id}/initialize/")
def initialize_attempt(
    attempt_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    """Fetch everything needed to start/resume the test in one go."""
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    
    # 1. Fetch attempt with all relationships in ONE optimized query
    # Using class-bound attributes for joinedload
    attempt = db.query(AssessmentAttempt).options(
        joinedload(AssessmentAttempt.assessment)
        .joinedload(Assessment.blueprint)
        .joinedload(TestBlueprint.sections)
    ).filter(
        AssessmentAttempt.id == attempt_id,
        AssessmentAttempt.student_id == student.id
    ).first()
    
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")

    # 2. Start session if not started (WRITE)
    if not attempt.start_time:
        attempt.start_time = datetime.now(timezone.utc)
        attempt.status = "in_progress"
        db.commit() # Single commit for starting session
    
    # 3. Get status data
    # Calculate time remaining
    duration_minutes = 0
    if attempt.assessment and attempt.assessment.blueprint:
        duration_minutes = attempt.assessment.blueprint.total_duration_minutes
    
    duration_seconds = duration_minutes * 60
    remaining = duration_seconds
    expired = False
    
    if attempt.start_time and not attempt.is_submitted and duration_seconds > 0:
        now = datetime.now(timezone.utc)
        start_time = attempt.start_time
        if start_time.tzinfo is None:
            start_time = start_time.replace(tzinfo=timezone.utc)
        elapsed = (now - start_time).total_seconds()
        if elapsed >= duration_seconds:
            expired = True
        else:
            remaining = int(duration_seconds - elapsed)
            
    status_data = {
        "status": attempt.status,
        "is_submitted": attempt.is_submitted,
        "duration_minutes": duration_minutes,
        "remaining_seconds": remaining,
        "is_expired": expired,
        "start_time": attempt.start_time
    }
    
    # 4. Get or generate test content
    test_content = QuestionService.get_or_generate_test(
        attempt_id=attempt_id,
        blueprint_id=attempt.assessment.blueprint_id,
        candidate_id=current_user.id,
        db=db,
        assessment_id=attempt.assessment_id,
        blueprint_obj=attempt.assessment.blueprint # Pass pre-loaded object
    )
    
    return {
        "status": status_data,
        "test": test_content
    }

@router.post("/attempts/{attempt_id}/integrity-log/")
def log_integrity(
    attempt_id: UUID,
    body: IntegrityLogRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    return test_session_service.log_integrity_events(attempt_id, student.id, body.events, db)

# --- Submission & Grading ---

@router.post("/attempts/{attempt_id}/submit-mcq/")
def submit_mcq(
    attempt_id: UUID,
    body: McqSubmitResponsesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    return McqService.submit_mcq_responses(attempt_id, student.id, body.responses, db)

@router.get("/attempts/{attempt_id}/evaluate/", response_model=McqEvaluateResult)
def evaluate_attempt(
    attempt_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.student))
):
    from app.routers.student import get_student_for_user
    student = get_student_for_user(db, current_user)
    return McqService.evaluate_mcq(attempt_id, student.id, db)

# --- Company Review Routes ---

@router.get("/attempts/{attempt_id}/review/")
def get_attempt_for_review(
    attempt_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Fetch student's answers for manual review by company."""
    attempt = db.query(AssessmentAttempt).options(
        joinedload(AssessmentAttempt.student).joinedload(Student.user),
        joinedload(AssessmentAttempt.answers).joinedload(AttemptAnswer.question)
    ).filter(AssessmentAttempt.id == attempt_id).first()
    
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
        
    # Format answers for review
    answers = []
    for ans in attempt.answers:
        q = ans.question
        answers.append({
            "question_id": str(q.id),
            "question_text": q.question_text,
            "section_type": q.section_type,
            "student_answer": ans.answer_data.get("answer"),
            "correct_answer": q.correct_answer.get("answer") if q.section_type != 'coding' else q.correct_answer.get("code"),
            "is_correct": ans.is_correct,
            "score": float(ans.score) if ans.score else 0.0,
            "options": q.options
        })
        
    return {
        "student_name": attempt.student.user.full_name,
        "assessment_title": attempt.assessment.title,
        "status": attempt.status,
        "total_score": float(attempt.total_score) if attempt.total_score else 0.0,
        "answers": answers
    }

@router.post("/attempts/{attempt_id}/assign-marks/")
def assign_marks(
    attempt_id: UUID,
    marks_data: Dict[str, float], # question_id -> marks
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRoleEnum.company))
):
    """Manually assign/update marks for student answers."""
    attempt = db.query(AssessmentAttempt).filter(AssessmentAttempt.id == attempt_id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
        
    total_score = 0.0
    for q_id, score in marks_data.items():
        ans = db.query(AttemptAnswer).filter(
            AttemptAnswer.attempt_id == attempt_id,
            AttemptAnswer.question_id == q_id
        ).first()
        if ans:
            ans.score = score
            ans.is_correct = score > 0 # Simple logic
            total_score += score
            
    attempt.total_score = total_score
    db.commit()
    return {"message": "Marks assigned successfully", "total_score": total_score}
