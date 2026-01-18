import sqlite3
from pprint import pprint

conn = sqlite3.connect('db.sqlite3')
cur = conn.cursor()

print('--- Sucursal table info ---')
for row in cur.execute("PRAGMA table_info('sucursal')"):
    pprint(row)

print('\n--- First 20 sucursal rows (id, empresa_id) ---')
for row in cur.execute("SELECT id, empresa_id FROM sucursal LIMIT 20"):
    pprint(row)

print('\n--- Empresa table info ---')
for row in cur.execute("PRAGMA table_info('empresa')"):
    pprint(row)

print('\n--- First 20 empresa rows (id) ---')
for row in cur.execute("SELECT id FROM empresa LIMIT 20"):
    pprint(row)

conn.close()
