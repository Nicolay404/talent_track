import sqlite3
from pprint import pprint

conn = sqlite3.connect('db.sqlite3')
cur = conn.cursor()

print('--- Users table info ---')
for row in cur.execute("PRAGMA table_info('users_user')"):
    pprint(row)

print('\n--- First 20 users (id, username, email) ---')
for row in cur.execute("SELECT id, username, email FROM users_user LIMIT 20"):
    pprint(row)

conn.close()
