"""npm run setup:check: is this laptop ready? Node 20.18+, Python 3.11+ in the API venv with FastAPI,
Playwright Chromium, a pN/<person> branch, and a clean ownership.yaml. Prints one line per check."""
import os
import re
import subprocess
import sys

from ownership_check import ROOT

ok = True


def check(name: str, passed: bool, fix: str) -> None:
    global ok
    ok &= passed
    print(f"{'OK  ' if passed else 'FAIL'} {name}" + ("" if passed else f"  -> {fix}"))


def out(*cmd: str, cwd=ROOT) -> str:
    try:
        return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, shell=os.name == "nt").stdout.strip()
    except OSError:
        return ""


node = re.match(r"v(\d+)\.(\d+)", out("node", "-v"))
check("Node 20.18 or newer", bool(node) and (int(node[1]), int(node[2])) >= (20, 18), "install Node 20 LTS or newer")
check("Python 3.11 or newer", sys.version_info >= (3, 11), "install Python 3.11+")
in_venv = ".venv" in sys.prefix
check("API venv in use", in_venv, "create apps/api/.venv (README setup)")
try:
    import fastapi  # noqa: F401
    has_api = True
except ImportError:
    has_api = False
check("FastAPI installed", has_api, "apps/api/.venv/bin/pip install -r apps/api/requirements.txt")
pw = out("node", "-e", "const {chromium}=require('@playwright/test');"
         "console.log(require('fs').existsSync(chromium.executablePath()))", cwd=ROOT / "apps/web")
check("Playwright Chromium", pw == "true", "cd apps/web && npx playwright install chromium")
branch = out("git", "rev-parse", "--abbrev-ref", "HEAD")
check(f"branch '{branch}' is pN/<person> or main", bool(re.fullmatch(r"p\d/[a-z]+|main", branch)),
      "git switch -c pN/<person> origin/main")
lint = subprocess.run([sys.executable, "scripts/ownership_check.py", "--lint"], cwd=ROOT, capture_output=True, text=True)
check("ownership.yaml lint", lint.returncode == 0, lint.stdout.strip()[:300])

print("\nsetup OK" if ok else "\nsetup has problems (see FAIL lines)")
sys.exit(0 if ok else 1)
