"""
Migration script to add interview management tables
Run this script to add interview tables to the database
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine, text
from app.config import settings

def run_migration():
    engine = create_engine(settings.database_url)
    
    with engine.connect() as conn:
        # Create interview_rounds table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS interview_rounds (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                job_id INTEGER NOT NULL,
                round_name VARCHAR NOT NULL,
                round_type VARCHAR NOT NULL,
                round_order INTEGER NOT NULL,
                description TEXT,
                duration_minutes INTEGER NOT NULL DEFAULT 60,
                is_active BOOLEAN DEFAULT 1,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (job_id) REFERENCES jobs(id)
            )
        """))
        
        # Create interviews table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS interviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                application_id INTEGER NOT NULL,
                round_id INTEGER NOT NULL,
                scheduled_at TIMESTAMP NOT NULL,
                duration_minutes INTEGER NOT NULL DEFAULT 60,
                mode VARCHAR NOT NULL,
                meeting_link VARCHAR,
                meeting_id VARCHAR,
                meeting_password VARCHAR,
                location VARCHAR,
                status VARCHAR NOT NULL DEFAULT 'scheduled',
                notes TEXT,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (application_id) REFERENCES applications(id),
                FOREIGN KEY (round_id) REFERENCES interview_rounds(id)
            )
        """))
        
        # Create interview_assignments table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS interview_assignments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                interview_id INTEGER NOT NULL,
                interviewer_user_id INTEGER NOT NULL,
                interviewer_name VARCHAR NOT NULL,
                interviewer_designation VARCHAR,
                interviewer_email VARCHAR NOT NULL,
                is_primary BOOLEAN DEFAULT 0,
                assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (interview_id) REFERENCES interviews(id),
                FOREIGN KEY (interviewer_user_id) REFERENCES users(id)
            )
        """))
        
        # Create interview_evaluations table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS interview_evaluations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                interview_id INTEGER NOT NULL,
                interviewer_user_id INTEGER NOT NULL,
                technical_skills REAL,
                communication REAL,
                problem_solving REAL,
                cultural_fit REAL,
                overall_rating REAL NOT NULL,
                strengths TEXT,
                weaknesses TEXT,
                comments TEXT,
                decision VARCHAR NOT NULL,
                evaluated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (interview_id) REFERENCES interviews(id),
                FOREIGN KEY (interviewer_user_id) REFERENCES users(id)
            )
        """))
        
        # Create interview_recordings table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS interview_recordings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                interview_id INTEGER NOT NULL,
                recording_url VARCHAR NOT NULL,
                recording_duration_seconds INTEGER,
                file_size_bytes INTEGER,
                storage_provider VARCHAR,
                meta_data TEXT,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (interview_id) REFERENCES interviews(id)
            )
        """))
        
        # Create interview_notifications table
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS interview_notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                interview_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                notification_type VARCHAR NOT NULL,
                scheduled_at TIMESTAMP NOT NULL,
                sent_at TIMESTAMP,
                is_sent BOOLEAN DEFAULT 0,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (interview_id) REFERENCES interviews(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """))
        
        conn.commit()
        print("✅ Interview tables created successfully!")

if __name__ == "__main__":
    run_migration()
