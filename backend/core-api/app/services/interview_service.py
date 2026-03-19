from datetime import datetime, timedelta
from typing import List, Optional
import requests

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.db.models.interview import (
    Interview,
    InterviewAssignment,
    InterviewEvaluation,
    InterviewNotification,
    InterviewRecording,
    InterviewRound,
    InterviewStatusEnum,
)
from app.db.models.application import Application, ApplicationStatusEnum
from app.db.models.notification import Notification
from app.utils.redis_client import publish_notification


class InterviewService:
    @staticmethod
    def generate_google_meet_link(interview_id: int) -> dict:
        """Generate Google Meet link using Google Calendar API"""
        # This requires Google Calendar API setup
        # For now, return a placeholder
        return {
            "meeting_link": f"https://meet.google.com/placeholder-{interview_id}",
            "meeting_id": f"placeholder-{interview_id}",
        }

    @staticmethod
    def generate_zoom_link(interview_id: int, scheduled_at: datetime, duration: int) -> dict:
        """Generate Zoom meeting link using Zoom API"""
        # This requires Zoom API setup
        # For now, return a placeholder
        return {
            "meeting_link": f"https://zoom.us/j/placeholder{interview_id}",
            "meeting_id": f"placeholder{interview_id}",
            "meeting_password": "interview123",
        }

    @staticmethod
    def schedule_interview_notifications(
        db: Session, interview: Interview, user_ids: List[int]
    ):
        """Schedule reminder notifications for interview"""
        reminder_times = [
            (interview.scheduled_at - timedelta(hours=24), "24_hour_reminder"),
            (interview.scheduled_at - timedelta(hours=1), "1_hour_reminder"),
            (interview.scheduled_at - timedelta(minutes=10), "10_minute_reminder"),
        ]

        for user_id in user_ids:
            for scheduled_at, notification_type in reminder_times:
                if scheduled_at > datetime.utcnow():
                    notification = InterviewNotification(
                        interview_id=interview.id,
                        user_id=user_id,
                        notification_type=notification_type,
                        scheduled_at=scheduled_at,
                    )
                    db.add(notification)

    @staticmethod
    def send_interview_notification(
        db: Session, user_id: int, title: str, message: str, data: dict
    ):
        """Send immediate notification to user"""
        notification = Notification(
            user_id=user_id,
            type="interview",
            title=title,
            message=message,
            data=data,
        )
        db.add(notification)
        db.commit()

        try:
            publish_notification(user_id, {"type": "interview", "title": title, "message": message, **data})
        except Exception:
            pass

    @staticmethod
    def get_interview_analytics(db: Session, company_id: int) -> dict:
        """Get interview analytics for company"""
        interviews = (
            db.query(Interview)
            .join(Application)
            .join(Application.job)
            .filter(Application.job.has(company_id=company_id))
            .all()
        )

        total_interviews = len(interviews)
        if total_interviews == 0:
            return {
                "total_interviews": 0,
                "completed_interviews": 0,
                "scheduled_interviews": 0,
                "cancelled_interviews": 0,
                "selection_rate": 0,
                "round_stats": {},
            }

        completed = len([i for i in interviews if i.status == InterviewStatusEnum.completed])
        scheduled = len([i for i in interviews if i.status == InterviewStatusEnum.scheduled])
        cancelled = len([i for i in interviews if i.status == InterviewStatusEnum.cancelled])

        # Selection rate from evaluations
        selections = db.query(InterviewEvaluation).join(Interview).filter(
            Interview.application_id.in_([i.application_id for i in interviews]),
            InterviewEvaluation.decision == "selected"
        ).count()
        
        selection_rate = (selections / total_interviews * 100) if total_interviews > 0 else 0

        # Round wise stats
        round_stats = {}
        for i in interviews:
            r_name = i.round.round_name
            if r_name not in round_stats:
                round_stats[r_name] = {"total": 0, "completed": 0}
            round_stats[r_name]["total"] += 1
            if i.status == InterviewStatusEnum.completed:
                round_stats[r_name]["completed"] += 1

        return {
            "total_interviews": total_interviews,
            "completed_interviews": completed,
            "scheduled_interviews": scheduled,
            "cancelled_interviews": cancelled,
            "selection_rate": round(selection_rate, 2),
            "round_stats": round_stats,
        }

    @staticmethod
    def delegate_interview(
        db: Session, 
        interview_id: int, 
        current_user_id: int,
        new_interviewer_id: int,
        new_interviewer_name: str,
        new_interviewer_email: str,
        new_interviewer_designation: Optional[str] = None,
        transfer_notes: Optional[str] = None,
        remove_current: bool = True
    ) -> Interview:
        """Delegate/Reassign interview to another person"""
        interview = db.query(Interview).filter(Interview.id == interview_id).first()
        if not interview:
            raise ValueError("Interview not found")

        # Add transfer notes if provided
        if transfer_notes:
            existing_notes = interview.notes or ""
            timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M")
            interview.notes = f"{existing_notes}\n\n[Transfer Notes {timestamp}]: {transfer_notes}"

        # Create new assignment
        new_assignment = InterviewAssignment(
            interview_id=interview_id,
            interviewer_user_id=new_interviewer_id,
            interviewer_name=new_interviewer_name,
            interviewer_email=new_interviewer_email,
            interviewer_designation=new_interviewer_designation,
            is_primary=True
        )
        db.add(new_assignment)

        # Remove or demote current interviewer
        if remove_current:
            db.query(InterviewAssignment).filter(
                InterviewAssignment.interview_id == interview_id,
                InterviewAssignment.interviewer_user_id == current_user_id
            ).delete()
        else:
            current_assignment = db.query(InterviewAssignment).filter(
                InterviewAssignment.interview_id == interview_id,
                InterviewAssignment.interviewer_user_id == current_user_id
            ).first()
            if current_assignment:
                current_assignment.is_primary = False

        db.commit()
        db.refresh(interview)

        # Notify new interviewer
        InterviewService.send_interview_notification(
            db,
            new_interviewer_id,
            "Interview Delegated to You",
            f"You have been assigned to conduct an interview for {interview.application.student.user.full_name}.",
            {"interview_id": interview_id, "action": "delegated"}
        )

        return interview

    @staticmethod
    def update_application_status_after_evaluation(
        db: Session, interview: Interview, decision: str
    ):
        """Update application status based on interview decision"""
        application = interview.application

        if decision == "selected":
            # Check if there are more rounds
            next_round = (
                db.query(InterviewRound)
                .filter(
                    InterviewRound.job_id == application.job_id,
                    InterviewRound.round_order > interview.round.round_order,
                    InterviewRound.is_active == True,
                )
                .order_by(InterviewRound.round_order)
                .first()
            )

            if not next_round:
                # Final round - mark as offered
                application.status = ApplicationStatusEnum.offered
            # else: keep status as shortlisted for next round

        elif decision == "rejected":
            application.status = ApplicationStatusEnum.rejected

        db.commit()
