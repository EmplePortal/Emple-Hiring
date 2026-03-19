"""
MCQ module: Multi-format question import and auto-grading.
"""

from __future__ import annotations

import io
import json
import uuid
from typing import Any, Dict, List, Optional, Tuple, Union
from uuid import UUID

import pandas as pd
from fastapi import HTTPException, status, UploadFile
from sqlalchemy.orm import Session

from app.db.models.assessment import AssessmentAttempt, AttemptAnswer, Question, BlueprintSection, QuestionBank
from app.schemas.assessment import McqEvaluateResult, McqUploadResponse

# Constants for MCQ Excel columns
MCQ_EXCEL_COLUMNS = [
    "question_text", "option_a", "option_b", "option_c", "option_d",
    "correct_option", "difficulty", "section_name"
]

def _normalize_cols(df: pd.DataFrame) -> pd.DataFrame:
    """Normalize column names: strip, lower, replace spaces with underscores."""
    df = df.copy()
    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    return df

def _validate_dataframe(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[Dict[str, Any]]]:
    """Validate and normalize DataFrame columns and data."""
    errors: List[Dict[str, Any]] = []
    df = _normalize_cols(df)
    
    missing = [c for c in MCQ_EXCEL_COLUMNS if c not in df.columns]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Missing columns: {missing}. Expected: {MCQ_EXCEL_COLUMNS}",
        )
    
    df = df[MCQ_EXCEL_COLUMNS].dropna(how="all")
    
    for i, row in df.iterrows():
        try:
            correct = str(row["correct_option"]).strip().upper()
            if correct not in ("A", "B", "C", "D"):
                errors.append({"row": int(i) + 2, "error": "correct_option must be A, B, C or D"})
                continue
            diff = str(row["difficulty"]).strip().lower()
            if diff not in ("easy", "medium", "hard"):
                errors.append({"row": int(i) + 2, "error": "difficulty must be easy, medium or hard"})
                continue
        except Exception as e:
            errors.append({"row": int(i) + 2, "error": str(e)})
    
    return df, errors

def parse_json_file(file: UploadFile) -> Tuple[pd.DataFrame, List[Dict[str, Any]]]:
    """Parse JSON file and return (df, errors)."""
    try:
        content = file.file.read()
        file.file.seek(0)
        data = json.loads(content.decode('utf-8'))
        
        if isinstance(data, list):
            questions = data
        elif isinstance(data, dict) and 'questions' in data:
            questions = data['questions']
        else:
            raise ValueError("JSON must be an array of questions or object with 'questions' key")
        
        df = pd.DataFrame(questions)
        return _validate_dataframe(df)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error parsing JSON: {str(e)}")

def parse_csv_file(file: UploadFile) -> Tuple[pd.DataFrame, List[Dict[str, Any]]]:
    """Parse CSV file and return (df, errors)."""
    try:
        content = file.file.read()
        file.file.seek(0)
        df = pd.read_csv(io.BytesIO(content))
        return _validate_dataframe(df)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error parsing CSV: {str(e)}")

def parse_file_by_extension(file: UploadFile) -> Tuple[pd.DataFrame, List[Dict[str, Any]]]:
    """Parse file based on its extension."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    ext = file.filename.lower().split('.')[-1]
    
    if ext in ['xlsx', 'xls']:
        raw = file.file.read()
        file.file.seek(0)
        try:
            df = pd.read_excel(io.BytesIO(raw), engine="openpyxl")
            return _validate_dataframe(df)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error parsing Excel: {str(e)}")
    elif ext == 'csv':
        return parse_csv_file(file)
    elif ext == 'json':
        return parse_json_file(file)
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {ext}")

def _map_section_name_to_type(section_name: str) -> str:
    """Map Excel section_name to Question.section_type."""
    m = {
        "aptitude": "aptitude",
        "quantitative": "quantitative",
        "technical": "technical_mcq",
        "technical_mcq": "technical_mcq",
        "mcq": "technical_mcq",
        "coding": "coding",
    }
    k = str(section_name).strip().lower().replace(" ", "_").replace("-", "_")
    return m.get(k, "technical_mcq")

class McqService:
    @staticmethod
    def validate_and_create_from_file(
        file: UploadFile,
        db: Session,
        *,
        blueprint_id: Optional[UUID] = None,
        blueprint_section_id: Optional[UUID] = None,
        question_bank_id: Optional[UUID] = None,
        created_by: Optional[int] = None,
    ) -> McqUploadResponse:
        df, parse_errors = parse_file_by_extension(file)
        
        # Check required columns
        missing = [c for c in MCQ_EXCEL_COLUMNS if c not in df.columns]
        if missing:
            raise HTTPException(status_code=400, detail=f"Missing columns: {missing}")
            
        valid_questions = []
        failed = 0
        errors = list(parse_errors)
        
        # Check if question bank exists if provided
        bank = None
        if question_bank_id:
            bank = db.query(QuestionBank).filter(QuestionBank.id == question_bank_id).first()
            if not bank:
                raise HTTPException(status_code=404, detail="Question bank not found")

        for i, row in df.iterrows():
            try:
                correct = str(row["correct_option"]).strip().upper()
                if correct not in ("A", "B", "C", "D"):
                    errors.append({"row": int(i) + 2, "error": "Invalid correct_option"})
                    failed += 1
                    continue
                
                section_name = str(row["section_name"]).strip() or "General"
                q = Question(
                    blueprint_section_id=blueprint_section_id,
                    section_type=_map_section_name_to_type(section_name),
                    question_text=str(row["question_text"]).strip(),
                    options={
                        "A": str(row["option_a"]).strip(),
                        "B": str(row["option_b"]).strip(),
                        "C": str(row["option_c"]).strip(),
                        "D": str(row["option_d"]).strip(),
                    },
                    correct_answer={"answer": correct},
                    difficulty=str(row["difficulty"]).strip().lower(),
                    section_name=section_name,
                    created_by=created_by,
                    is_active=True
                )
                valid_questions.append(q)
                
                if bank:
                    bank.questions.append(q)
                    
            except Exception as e:
                errors.append({"row": int(i) + 2, "error": str(e)})
                failed += 1
                
        try:
            for q in valid_questions:
                db.add(q)
            db.commit()
            return McqUploadResponse(
                total_rows=len(df),
                created=len(valid_questions),
                failed=failed,
                errors=errors,
                question_ids=[str(q.id) for q in valid_questions]
            )
        except Exception as e:
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

    @staticmethod
    def evaluate_mcq(attempt_id: UUID, student_id: int, db: Session) -> McqEvaluateResult:
        """Evaluate an MCQ attempt and return the results using ScoringService."""
        from app.services.scoring_service import ScoringService
        
        attempt = db.query(AssessmentAttempt).filter(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.student_id == student_id
        ).first()
        
        if not attempt:
            raise HTTPException(status_code=404, detail="Attempt not found")
            
        score_data = ScoringService.calculate_attempt_score(attempt)
        
        section_results = []
        for name, data in score_data['section_scores'].items():
            section_results.append({
                "section_name": name,
                "score": data['earned_score'],
                "max_score": data['max_score'],
                "percentage": data['percentage'],
                "passed": data.get('passed', True)
            })
            
        # Logic to determine if it's reviewed:
        # In this system, results are hidden until company reviews.
        # We'll use attempt.total_score as a marker (if it's not None, it might be reviewed)
        # Or check if an AssessmentResult record exists
        is_reviewed = attempt.total_score is not None or attempt.result is not None

        return McqEvaluateResult(
            attempt_id=attempt_id,
            student_id=student_id,
            raw_score=score_data.get('total_earned_score', 0.0) if is_reviewed else 0.0,
            section_wise_score=score_data['section_scores'],
            final_percentage=score_data['final_percentage'] if is_reviewed else 0.0,
            total_correct=sum(d['correct_count'] for d in score_data['section_scores'].values()) if is_reviewed else 0,
            total_wrong=(score_data['total_questions'] - sum(d['correct_count'] for d in score_data['section_scores'].values())) if is_reviewed else 0,
            total_attempted=len([a for a in attempt.answers if a.answer_data and a.answer_data.get('answer')]),
            total_questions=score_data['total_questions'],
            negative_marking_applied=0.0,
            is_reviewed=is_reviewed
        )

    @staticmethod
    def submit_mcq_responses(
        attempt_id: UUID,
        student_id: int,
        responses: Dict[str, str],
        db: Session,
    ) -> Dict[str, Any]:
        """Store MCQ responses as AttemptAnswer rows."""
        attempt = db.query(AssessmentAttempt).filter(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.student_id == student_id,
        ).first()
        
        if not attempt:
            raise HTTPException(status_code=404, detail="Attempt not found")
        if attempt.is_submitted:
            raise HTTPException(status_code=400, detail="Attempt already submitted")

        sections_by_type: Dict[str, BlueprintSection] = {}
        sections_by_name: Dict[str, BlueprintSection] = {}
        if attempt.assessment and attempt.assessment.blueprint:
            for s in attempt.assessment.blueprint.sections:
                sections_by_type[s.section_type] = s
                sections_by_name[s.section_name] = s

        existing = {str(a.question_id): a for a in attempt.answers}
        created = 0
        updated = 0
        
        # Optimize: Fetch all questions in one query
        qid_uuids = []
        for qid in responses.keys():
            try:
                qid_uuids.append(UUID(qid))
            except Exception:
                continue
        
        questions = db.query(Question).filter(Question.id.in_(qid_uuids)).all()
        q_map = {str(q.id): q for q in questions}

        for qid, opt in responses.items():
            # Support both MCQ option letters (A, B, C, D) and generic string answers (e.g. for coding/text)
            opt_clean = str(opt).strip()
            
            q = q_map.get(qid)
            if not q:
                continue
            
            # If it's an MCQ question, validate the option letter
            if q.section_type in ("aptitude", "quantitative", "technical_mcq"):
                opt_upper = opt_clean.upper()
                if opt_upper not in ("A", "B", "C", "D"):
                    continue
                answer_data = {"answer": opt_upper}
            else:
                # For non-MCQ (like coding), store the raw response
                answer_data = {"answer": opt_clean}
            
            section = None
            if q.blueprint_section_id:
                section = q.blueprint_section
            if not section and q.section_name:
                section = sections_by_name.get(q.section_name)
            if not section:
                section = sections_by_type.get(q.section_type)
            if not section:
                continue
            
            if qid in existing:
                a = existing[qid]
                a.answer_data = answer_data
                updated += 1
            else:
                a = AttemptAnswer(
                    attempt_id=attempt_id,
                    question_id=q.id,
                    section_id=section.id,
                    answer_data=answer_data,
                )
                db.add(a)
                created += 1
        
        try:
            db.commit()
            return {"created": created, "updated": updated, "attempt_id": str(attempt_id)}
        except Exception as e:
            db.rollback()
            raise HTTPException(status_code=500, detail=f"Failed to save responses: {e}")
