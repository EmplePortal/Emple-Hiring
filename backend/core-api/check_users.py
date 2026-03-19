import sqlite3
conn = sqlite3.connect('recruitment_dev.db')
cursor = conn.cursor()
cursor.execute("SELECT email, role FROM users")
rows = cursor.fetchall()
for row in rows:
    print(row)
conn.close()
