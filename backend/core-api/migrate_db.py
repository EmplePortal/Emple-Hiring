import sqlite3
import os

db_path = "recruitment_dev.db"
if os.path.exists(db_path):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check if columns exist in jobs table
    cursor.execute("PRAGMA table_info(jobs)")
    columns = [col[1] for col in cursor.fetchall()]
    
    if "location" not in columns:
        print("Adding 'location' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN location VARCHAR")
    
    if "salary_range" not in columns:
        print("Adding 'salary_range' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN salary_range VARCHAR")
        
    if "assessment_id" not in columns:
        print("Adding 'assessment_id' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN assessment_id UUID")

    if "requirements" not in columns:
        print("Adding 'requirements' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN requirements TEXT")

    if "min_qualification" not in columns:
        print("Adding 'min_qualification' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN min_qualification VARCHAR")

    if "preferred_qualification" not in columns:
        print("Adding 'preferred_qualification' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN preferred_qualification VARCHAR")

    if "eligibility_criteria" not in columns:
        print("Adding 'eligibility_criteria' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN eligibility_criteria JSON")

    if "application_start_date" not in columns:
        print("Adding 'application_start_date' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN application_start_date DATETIME")

    if "application_end_date" not in columns:
        print("Adding 'application_end_date' column to 'jobs' table...")
        cursor.execute("ALTER TABLE jobs ADD COLUMN application_end_date DATETIME")
        
    # Questions table check
    cursor.execute("PRAGMA table_info(questions)")
    q_columns = [col[1] for col in cursor.fetchall()]
    
    if "code_templates" not in q_columns:
        print("Adding 'code_templates' column to 'questions' table...")
        cursor.execute("ALTER TABLE questions ADD COLUMN code_templates JSON")
        
    if "time_limit_seconds" not in q_columns:
        print("Adding 'time_limit_seconds' column to 'questions' table...")
        cursor.execute("ALTER TABLE questions ADD COLUMN time_limit_seconds INTEGER")

    if "memory_limit_mb" not in q_columns:
        print("Adding 'memory_limit_mb' column to 'questions' table...")
        cursor.execute("ALTER TABLE questions ADD COLUMN memory_limit_mb INTEGER")

    # Blueprint Section Migration
    cursor.execute("PRAGMA table_info(blueprint_sections)")
    bs_columns = [col[1] for col in cursor.fetchall()]
    if "question_bank_id" not in bs_columns:
        print("Adding 'question_bank_id' column to 'blueprint_sections' table...")
        cursor.execute("ALTER TABLE blueprint_sections ADD COLUMN question_bank_id UUID")

    # Assessment table updates (Mock Test integration)
    cursor.execute("PRAGMA table_info(assessments)")
    a_columns = [col[1] for col in cursor.fetchall()]
    mock_test_fields = [
        ("category", "VARCHAR(100)"),
        ("subject", "VARCHAR(100)"),
        ("exam_type", "VARCHAR(100)"),
        ("organization", "VARCHAR(255)"),
        ("total_marks", "DECIMAL(7, 2)"),
        ("passing_marks", "DECIMAL(7, 2)"),
        ("requires_approval", "BOOLEAN DEFAULT 0"),
        ("tags", "JSON DEFAULT '[]'"),
        ("negative_marking", "BOOLEAN DEFAULT 0"),
        ("negative_marking_ratio", "DECIMAL(5, 2) DEFAULT 0.0"),
        ("shuffle_questions", "BOOLEAN DEFAULT 1"),
        ("shuffle_options", "BOOLEAN DEFAULT 1"),
        ("show_result_immediately", "BOOLEAN DEFAULT 1"),
        ("allow_review", "BOOLEAN DEFAULT 1"),
        ("is_public", "BOOLEAN DEFAULT 0")
    ]
    for field, ftype in mock_test_fields:
        if field not in a_columns:
            print(f"Adding '{field}' column to 'assessments' table...")
            cursor.execute(f"ALTER TABLE assessments ADD COLUMN {field} {ftype}")

    # AttemptAnswer table updates (Mock Test integration)
    cursor.execute("PRAGMA table_info(attempt_answers)")
    aa_columns = [col[1] for col in cursor.fetchall()]
    if "is_marked_for_review" not in aa_columns:
        print("Adding 'is_marked_for_review' column to 'attempt_answers' table...")
        cursor.execute("ALTER TABLE attempt_answers ADD COLUMN is_marked_for_review BOOLEAN DEFAULT 0")
    if "is_visited" not in aa_columns:
        print("Adding 'is_visited' column to 'attempt_answers' table...")
        cursor.execute("ALTER TABLE attempt_answers ADD COLUMN is_visited BOOLEAN DEFAULT 0")

    # Question Bank Migration
    cursor.execute("CREATE TABLE IF NOT EXISTS question_banks (id UUID PRIMARY KEY, name VARCHAR(255) NOT NULL, description TEXT, category VARCHAR(100) NOT NULL, subject VARCHAR(100), difficulty_level VARCHAR(20), tags JSON, is_public BOOLEAN DEFAULT 0, is_active BOOLEAN DEFAULT 1, created_by INTEGER NOT NULL, created_at DATETIME, updated_at DATETIME, FOREIGN KEY(created_by) REFERENCES users(id))")
    cursor.execute("CREATE TABLE IF NOT EXISTS question_bank_questions (question_bank_id UUID, question_id UUID, added_at DATETIME, PRIMARY KEY(question_bank_id, question_id), FOREIGN KEY(question_bank_id) REFERENCES question_banks(id), FOREIGN KEY(question_id) REFERENCES questions(id))")

    conn.commit()
    conn.close()
    print("Database migration completed successfully.")
else:
    print("Database file not found, nothing to migrate.")
