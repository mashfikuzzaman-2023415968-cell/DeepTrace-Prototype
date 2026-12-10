"""Lists every table and column of the API's SQLite database, with how many stored values are BLOBs (p5-sara).

The same check as the last test of apps/web/e2e/zero-image.spec.ts, printed for a person (img/sqlite-schema.png).
Run from the repository root: node scripts/py.mjs docs/work/p5-sara/schema_listing.py [path to the database]
"""
import sqlite3
import sys

path = sys.argv[1] if len(sys.argv) > 1 else "apps/api/deeptrace.db"
conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)  # read-only: a wrong path fails instead of creating an empty db
lines = [f"Tables and columns of {path}", "(Python sqlite3: PRAGMA table_info; values counted with typeof() = 'blob')", ""]
blob_columns = blob_values = 0
for (table,) in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"):
    lines.append(table)
    for _, name, declared, *_ in conn.execute(f'PRAGMA table_info("{table}")'):
        blobs = conn.execute(f"SELECT count(*) FROM \"{table}\" WHERE typeof(\"{name}\") = 'blob'").fetchone()[0]
        blob_columns += "BLOB" in declared.upper() or declared == ""  # an untyped column would accept BLOBs too
        blob_values += blobs
        lines.append(f"  {name:<14} {declared:<8} blob values: {blobs}")
    lines.append("")
lines.append(f"BLOB or untyped columns: {blob_columns}    BLOB values: {blob_values}")
print("\n".join(lines))
