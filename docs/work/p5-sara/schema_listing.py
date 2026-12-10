"""Lists every table and column of the API's SQLite database, with how many stored values are BLOBs (p5-sara).

The one definition of "no picture on the server": the last test of apps/web/e2e/zero-image.spec.ts runs this file
with `--json`, and img/sqlite-schema.png is its plain output for a person.
Run from the repository root: node scripts/py.mjs docs/work/p5-sara/schema_listing.py [--json] [path to the database]
"""
import json
import sqlite3
import sys


def listing(path: str) -> dict[str, list[tuple[str, str, int, bool]]]:
    """Per table: (column, declared type, number of BLOB values, whether the column could hold BLOBs)."""
    conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)  # read-only: a wrong path fails instead of creating an empty db
    out = {}
    for (table,) in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"):
        out[table] = [
            (name, declared,
             conn.execute(f"SELECT count(*) FROM \"{table}\" WHERE typeof(\"{name}\") = 'blob'").fetchone()[0],
             "BLOB" in declared.upper() or declared == "")  # an untyped column has BLOB affinity, so it could too
            for _, name, declared, *_ in conn.execute(f'PRAGMA table_info("{table}")')
        ]
    return out


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--json"]
    path = args[0] if args else "apps/api/deeptrace.db"
    tables = listing(path)
    if "--json" in sys.argv:
        print(json.dumps(tables))
        sys.exit(0)
    lines = [f"Tables and columns of {path}", "(Python sqlite3: PRAGMA table_info; values counted with typeof() = 'blob')", ""]
    for table, cols in tables.items():
        lines.append(table)
        lines += [f"  {name:<14} {declared:<8} blob values: {blobs}" for name, declared, blobs, _ in cols]
        lines.append("")
    cols = [c for cs in tables.values() for c in cs]
    lines.append(f"BLOB or untyped columns: {sum(c[3] for c in cols)}    BLOB values: {sum(c[2] for c in cols)}")
    print("\n".join(lines))
