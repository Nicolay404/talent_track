import sqlite3
from pprint import pprint

conn = sqlite3.connect('db.sqlite3')
cur = conn.cursor()

print('--- usuario table info ---')
for row in cur.execute("PRAGMA table_info('usuario')"):
    pprint(row)

print('\n--- First 10 usuario rows ---')
for row in cur.execute("SELECT * FROM usuario LIMIT 10"):
    pprint(row)

conn.close()
