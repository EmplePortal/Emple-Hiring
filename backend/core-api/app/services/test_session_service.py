"""
Test session & integrity tracking.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.db.models.assessment import AssessmentAttempt, Assessment, TestBlueprint


def start_session(attempt_id: UUID, student_id: int, db: Session) -> Dict[str, Any]:
    """Set start_time, status=in_progress."""
    attempt = _get_attempt(attempt_id, student_id, db)
    if attempt.status == "in_progress" and attempt.start_time:
        return {"attempt_id": str(attempt_id), "status": "in_progress", "started_at": attempt.start_time.isoformat()}
    if attempt.is_submitted:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Attempt already submitted")
    now = datetime.now(timezone.utc)
    attempt.start_time = now
    attempt.status = "in_progress"
    db.commit()
    return {"attempt_id": str(attempt_id), "status": "in_progress", "started_at": now.isoformat()}


def end_session(attempt_id: UUID, student_id: int, db: Session) -> Dict[str, Any]:
    """Set end_time, status=completed, is_submitted=True."""
    attempt = _get_attempt(attempt_id, student_id, db)
    if attempt.is_submitted:
        return {"attempt_id": str(attempt_id), "status": "completed", "submitted": True}
    now = datetime.now(timezone.utc)
    attempt.end_time = now
    attempt.status = "completed"
    attempt.is_submitted = True
    db.commit()
    return {"attempt_id": str(attempt_id), "status": "completed", "submitted": True, "ended_at": now.isoformat()}


def check_timeout_and_auto_submit(attempt_id: UUID, student_id: int, db: Session) -> Dict[str, Any]:
    """If now > start_time + duration, mark expired and auto-submit."""
    attempt = _get_attempt(attempt_id, student_id, db)
    if attempt.is_submitted:
        return {"attempt_id": str(attempt_id), "expired": False, "submitted": True}
    duration_seconds = 0
    if attempt.assessment and attempt.assessment.blueprint:
        duration_seconds = attempt.assessment.blueprint.total_duration_minutes * 60
    if not attempt.start_time or duration_seconds <= 0:
        return {"attempt_id": str(attempt_id), "expired": False}
    now = datetime.now(timezone.utc)
    elapsed = (now - attempt.start_time).total_seconds()
    if elapsed >= duration_seconds:
        attempt.end_time = now
        attempt.status = "expired"
        attempt.is_submitted = True
        db.commit()
        return {"attempt_id": str(attempt_id), "expired": True, "auto_submitted": True}
    return {"attempt_id": str(attempt_id), "expired": False, "remaining_seconds": int(duration_seconds - elapsed)}


def log_integrity_events(
    attempt_id: UUID,
    student_id: int,
    events: List[Dict[str, Any]],
    db: Session,
) -> Dict[str, Any]:
    """Append tab_switch, focus_loss, etc. to attempt.suspicious_activities."""
    attempt = _get_attempt(attempt_id, student_id, db)
    log = attempt.suspicious_activities or {"events": [], "tab_switches": 0, "focus_losses": 0}
    if not isinstance(log, dict):
        log = {"events": [], "tab_switches": 0, "focus_losses": 0}
    evts = log.get("events") or []
    for e in events:
        t = (e.get("type") or "").strip().lower()
        evts.append({
            "type": t,
            "timestamp": e.get("timestamp") or datetime.now(timezone.utc).isoformat(),
            "details": e.get("details") or {},
        })
        if t == "tab_switch":
            log["tab_switches"] = log.get("tab_switches", 0) + 1
        elif t == "focus_loss":
            log["focus_losses"] = log.get("focus_losses", 0) + 1
    log["events"] = evts
    attempt.suspicious_activities = log
    db.commit()
    return {"attempt_id": str(attempt_id), "logged": len(events)}


def get_session_status(attempt_id: UUID, student_id: int, db: Session) -> Dict[str, Any]:
    """Return session status; check timeout and optionally auto-submit."""
    # Using joinedload to fetch assessment and its blueprint in a single query
    attempt = (
         db.query(AssessmentAttempt)
         .options(joinedload(AssessmentAttempt.assessment).joinedload(Assessment.blueprint))
         .filter(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.student_id == student_id,
        )
        .first()
    )
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")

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
    return {
        "status": attempt.status,
        "is_submitted": attempt.is_submitted,
        "duration_minutes": duration_minutes,
        "remaining_seconds": remaining,
        "is_expired": expired,
        "start_time": attempt.start_time,
    }


def _get_attempt(attempt_id: UUID, student_id: int, db: Session) -> AssessmentAttempt:
    a = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.student_id == student_id,
        )
        .first()
    )
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attempt not found")
    return a
