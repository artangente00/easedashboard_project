"""Run initial schema migration against RDS."""
import os
import psycopg2

DB_URL = os.environ.get("DATABASE_URL", "")
if not DB_URL:
    raise RuntimeError("DATABASE_URL environment variable is required.")

# Parse the URL
from urllib.parse import urlparse
parsed = urlparse(DB_URL.replace("postgresql+asyncpg://", "postgresql://"))

conn = psycopg2.connect(
    host=parsed.hostname,
    port=parsed.port or 5432,
    dbname=parsed.path.lstrip("/"),
    user=parsed.username,
    password=parsed.password,
    connect_timeout=30
)
conn.autocommit = True
cur = conn.cursor()

# Read and execute the SQL
with open("migrations/versions/001_initial_schema.sql") as f:
    sql = f.read()

# Split by semicolons and execute each statement
statements = [s.strip() for s in sql.split(";") if s.strip() and not s.strip().startswith("--")]
print(f"Executing {len(statements)} statements...")

success = 0
errors = 0
for i, stmt in enumerate(statements):
    if not stmt or stmt.startswith("--"):
        continue
    try:
        cur.execute(stmt)
        success += 1
    except Exception as e:
        errors += 1
        if "already exists" not in str(e):
            print(f"  Error on statement {i}: {e}")

print(f"\nDone: {success} succeeded, {errors} errors")

# Verify
cur.execute("SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'")
print(f"Tables in public schema: {cur.fetchone()[0]}")

cur.close()
conn.close()
