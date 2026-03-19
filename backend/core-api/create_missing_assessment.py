
import sqlite3
from datetime import datetime, timedelta

conn = sqlite3.connect("recruitment_dev.db")
cursor = conn.cursor()

# Specific ID requested by the frontend
target_id = "4e734580967746189ac0839a96f6cb89"

# Check if it exists
cursor.execute("SELECT id FROM assessments WHERE id = ?", (target_id,))
if cursor.fetchone():
    print(f"Assessment {target_id} already exists.")
else:
    # Get a blueprint to link to
    cursor.execute("SELECT id FROM test_blueprints LIMIT 1")
    bp = cursor.fetchone()
    if not bp:
        print("No blueprints found. Cannot create assessment.")
    else:
        bp_id = bp[0]
        now = datetime.now()
        end = now + timedelta(days=7)
        
        # Insert the assessment with the EXACT ID the frontend wants
        cursor.execute("""
            INSERT INTO assessments (
                id, blueprint_id, title, description, start_time, end_time, 
                max_attempts, instructions, is_active, is_public, created_by,
                total_marks, passing_marks
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            target_id, bp_id, "Assessment for Test", "Auto-generated to fix 404",
            now.isoformat(), end.isoformat(), 3, "Please complete all sections.",
            1, 0, 1, 100.0, 40.0
        ))
        conn.commit()
        print(f"Successfully created assessment with ID: {target_id}")

conn.close()
