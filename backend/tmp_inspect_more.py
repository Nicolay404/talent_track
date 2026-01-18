import sqlite3
from pprint import pprint

conn = sqlite3.connect('db.sqlite3')
cur = conn.cursor()

print('--- Empresas (first 20) ---')
for row in cur.execute("SELECT id, razon_social FROM empresa LIMIT 20"):
    pprint(row)

print('\n--- empresa_usuario (first 20) ---')
for row in cur.execute("SELECT id, empresa_id, usuario_id FROM empresa_usuario LIMIT 20"):
    pprint(row)

print('\n--- Distinct types of empresa_id in sucursal ---')
for row in cur.execute("SELECT typeof(empresa_id) FROM sucursal LIMIT 5"):
    pprint(row)

conn.close()
