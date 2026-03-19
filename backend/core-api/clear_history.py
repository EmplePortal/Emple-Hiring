from app.db.session import SessionLocal
from app.db.models.assessment import AssessmentAttempt, AttemptAnswer, AssessmentResult
from app.db.models.application import Application, ApplicationStatusEnum

def clear_student_history():
    db = SessionLocal()
    try:
        print("Clearing Assessment History...")
        
        # 1. Delete all Results
        results_deleted = db.query(AssessmentResult).delete()
        print(f"Deleted {results_deleted} Assessment Results")
        
        # 2. Delete all Answers
        answers_deleted = db.query(AttemptAnswer).delete()
        print(f"Deleted {answers_deleted} Attempt Answers")
        
        # 3. Delete all Attempts
        attempts_deleted = db.query(AssessmentAttempt).delete()
        print(f"Deleted {attempts_deleted} Assessment Attempts")
        
        # 4. Reset all application statuses to pending (so they can be re-assigned)
        apps_reset = db.query(Application).filter(
            Application.status != ApplicationStatusEnum.applied
        ).update({"status": ApplicationStatusEnum.applied, "assessment_id": None})
        print(f"Reset {apps_reset} Application statuses")
        
        db.commit()
        print("History cleared successfully! You can now start fresh.")
    except Exception as e:
        db.rollback()
        print(f"Error during cleanup: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    clear_student_history()
