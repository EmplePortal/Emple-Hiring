
import sqlite3

conn = sqlite3.connect("recruitment_dev.db")
cursor = conn.cursor()

# Update application 1 to point to an existing assessment
existing_assessment_id = "87f3b5b71da34b4087b71fa93a64b984"
cursor.execute("UPDATE applications SET assessment_id = ? WHERE id = 1", (existing_assessment_id,))

conn.commit()
print(f"Updated application 1 to point to assessment {existing_assessment_id}")
conn.close()
