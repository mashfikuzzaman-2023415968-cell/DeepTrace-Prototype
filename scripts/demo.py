"""npm run demo: build the web app, then serve it and the API together on http://localhost:8000 (works offline)."""
import os
import subprocess
import sys

from ownership_check import ROOT

NPM = "npm.cmd" if os.name == "nt" else "npm"
if subprocess.run([NPM, "-w", "apps/web", "run", "build"], cwd=ROOT).returncode:
    sys.exit("web build failed")
print("Serving on http://localhost:8000  (Ctrl+C to stop)")
env = {**os.environ, "DEEPTRACE_SERVE_WEB": "1"}
sys.exit(subprocess.run([sys.executable, "-m", "uvicorn", "app.main:app", "--app-dir", "apps/api", "--port", "8000", "--no-access-log"],
                        cwd=ROOT, env=env).returncode)
