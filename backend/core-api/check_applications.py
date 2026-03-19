
import sqlite3

conn = sqlite3.connect("recruitment_dev.db")
cursor = conn.cursor()

def fetch_all(table_name):
    try:
        cursor.execute(f"SELECT * FROM {table_name}")
        columns = [description[0] for description in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]
    except sqlite3.OperationalError as e:
        print(f"Error fetching from {table_name}: {e}")
        return []

print("Applications:")
for row in fetch_all("applications"):
    print(f"ID: {row.get('id')}, Student ID: {row.get('student_id')}, Job ID: {row.get('job_id')}, Assessment ID: {row.get('assessment_id')}")

conn.close()
