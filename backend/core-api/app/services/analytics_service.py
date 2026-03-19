from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
from sqlalchemy import func, and_, desc
from sqlalchemy.orm import Session
from app.db.models.assessment import Assessment, AssessmentAttempt, AssessmentResult
from app.db.models.user import User

class AnalyticsService:
    """Analytics service for assessment performance insights."""

    @staticmethod
    def get_company_overview(db: Session, company_user_id: int) -> Dict[str, Any]:
        """Get overview statistics for a company."""
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)

        # Assessments created by this company
        company_assessments = db.query(Assessment).filter(Assessment.created_by == company_user_id).all()
        assessment_ids = [a.id for a in company_assessments]

        if not assessment_ids:
            return {
                "total_assessments": 0,
                "total_attempts": 0,
                "completed_attempts": 0,
                "avg_score": 0,
                "recent_activity": []
            }

        total_attempts = db.query(func.count(AssessmentAttempt.id)).filter(
            AssessmentAttempt.assessment_id.in_(assessment_ids)
        ).scalar() or 0

        completed_attempts = db.query(func.count(AssessmentAttempt.id)).filter(
            AssessmentAttempt.assessment_id.in_(assessment_ids),
            AssessmentAttempt.status == 'completed'
        ).scalar() or 0

        avg_score = db.query(func.avg(AssessmentResult.percentage)).join(
            AssessmentAttempt, AssessmentResult.attempt_id == AssessmentAttempt.id
        ).filter(
            AssessmentAttempt.assessment_id.in_(assessment_ids)
        ).scalar() or 0.0

        return {
            "total_assessments": len(company_assessments),
            "total_attempts": total_attempts,
            "completed_attempts": completed_attempts,
            "avg_score": round(float(avg_score), 2),
            "completion_rate": round((completed_attempts / total_attempts * 100), 2) if total_attempts > 0 else 0
        }
