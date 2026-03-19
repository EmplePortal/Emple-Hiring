
import sqlite3

conn = sqlite3.connect("recruitment_dev.db")
cursor = conn.cursor()

cursor.execute("SELECT email FROM users WHERE id = (SELECT user_id FROM students WHERE id = 3)")
row = cursor.fetchone()
if row:
    print(f"Student ID 3 Email: {row[0]}")
else:
    print("Student not found")

conn.close()
