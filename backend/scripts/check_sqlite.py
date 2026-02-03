import os
import sqlite3


def main() -> None:
    db_path = os.path.abspath("db.sqlite3")
    print(f"DB path: {db_path}")

    if not os.path.exists(db_path):
        print("La base de datos SQLite no existe.")
        return

    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT name FROM sqlite_master WHERE type='table' "
            "AND name NOT LIKE 'sqlite_%';"
        )
        tables = [row[0] for row in cur.fetchall()]
        if not tables:
            print("No hay tablas de usuario en SQLite.")
            return

        print("Tablas de usuario en SQLite:")
        for table in tables:
            cur.execute(f"SELECT COUNT(*) FROM {table}")
            count = cur.fetchone()[0]
            print(f"  - {table}: {count} filas")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
