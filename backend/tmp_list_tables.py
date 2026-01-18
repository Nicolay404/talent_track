import sqlite3
from pprint import pprint

conn = sqlite3.connect('db.sqlite3')
cur = conn.cursor()

print('--- Tables ---')
for row in cur.execute("SELECT name, type FROM sqlite_master WHERE type IN ('table','index') ORDER BY name"):
    pprint(row)

conn.close()
