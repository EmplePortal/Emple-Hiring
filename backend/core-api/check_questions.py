
import sqlite3

conn = sqlite3.connect("recruitment_dev.db")
cursor = conn.cursor()

cursor.execute("SELECT section_type, COUNT(*) FROM questions GROUP BY section_type")
rows = cursor.fetchall()

print("Questions by Section Type:")
for row in rows:
    print(f"Type: {row[0]}, Count: {row[1]}")

conn.close()
