import sqlite3
import os

db_path = "recruitment_dev.db"

if not os.path.exists(db_path):
    print(f"Database {db_path} not found.")
    exit(1)

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get existing columns
cursor.execute("PRAGMA table_info(students);")
existing_columns = [row[1] for row in cursor.fetchall()]

missing_columns = [
    ("phone", "TEXT"),
    ("address", "TEXT"),
    ("dob", "TEXT"),
    ("gender", "TEXT"),
    ("linkedin_url", "TEXT"),
    ("github_url", "TEXT"),
    ("portfolio_url", "TEXT"),
    ("profile_photo", "TEXT"),
    ("profile_data", "JSON"),
    ("guardian_name", "TEXT"),
    ("guardian_phone", "TEXT"),
    ("guardian_relation", "TEXT"),
]

for col_name, col_type in missing_columns:
    if col_name not in existing_columns:
        try:
            print(f"Adding column {col_name} to table students...")
            cursor.execute(f"ALTER TABLE students ADD COLUMN {col_name} {col_type};")
        except sqlite3.OperationalError as e:
            print(f"Error adding {col_name}: {e}")

conn.commit()
conn.close()
print("Migration complete.")
