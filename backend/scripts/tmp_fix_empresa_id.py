import sqlite3

conn = sqlite3.connect('db.sqlite3')
cur = conn.cursor()

print('Before:')
for row in cur.execute("SELECT id, empresa_id, typeof(empresa_id) FROM usuario WHERE typeof(empresa_id) != 'text' LIMIT 10"):
    print(row)

# Set to NULL where empresa_id is not text or doesn't match empresa.id
cur.execute("UPDATE usuario SET empresa_id = NULL WHERE typeof(empresa_id) != 'text' OR empresa_id NOT IN (SELECT id FROM empresa);")
conn.commit()

print('\nAfter:')
for row in cur.execute("SELECT id, empresa_id, typeof(empresa_id) FROM usuario WHERE id IN ('93fef040378449b6bbdebe451af66094','58a7e483166d4340853611c98b0dc984') LIMIT 10"):
    print(row)

conn.close()
