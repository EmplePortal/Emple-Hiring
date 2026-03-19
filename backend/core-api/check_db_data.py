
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

print("Assessments:")
for row in fetch_all("assessments"):
    print(f"ID: {row.get('id')}, Title: {row.get('title')}, Blueprint ID: {row.get('blueprint_id')}")

print("\nTest Blueprints:")
for row in fetch_all("test_blueprints"):
    print(f"ID: {row.get('id')}, Name: {row.get('name')}")

print("\nBlueprint Sections:")
for row in fetch_all("blueprint_sections"):
    print(f"ID: {row.get('id')}, Name: {row.get('section_name')}, Blueprint ID: {row.get('blueprint_id')}, Type: {row.get('section_type')}, Count: {row.get('question_count')}")

conn.close()
