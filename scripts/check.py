"""npm run check: everything a slice must pass before its PR (spec 9.3). npm run check:all: the whole repo.

Order: ownership -> ESLint on owned web files -> tsc -> Vitest for owned tests (P0 slices: all core tests)
-> pytest when the slice owns API files -> Playwright for the slice's own specs. Stops at the first failure.
"""
import os
import subprocess
import sys
from pathlib import Path

from ownership_check import ROOT, glob_match, slice_from_branch, slice_paths

WEB = ROOT / "apps/web"
API = ROOT / "apps/api"
NPX = "npx.cmd" if os.name == "nt" else "npx"
SKIP = {"node_modules", ".venv", "__pycache__", "dist", "test-results"}


def run(name: str, cmd: list[str], cwd: Path) -> None:
    print(f"\n== {name}: {' '.join(cmd[:6])}{' ...' if len(cmd) > 6 else ''}", flush=True)
    if subprocess.run(cmd, cwd=cwd).returncode:
        sys.exit(f"\nFAILED: {name}")


def files(*dirs: Path) -> list[str]:
    """Repo-relative paths of every file under dirs (posix slashes, build output skipped)."""
    out = []
    for d in dirs:
        for p in d.rglob("*") if d.exists() else []:
            if p.is_file() and not SKIP & set(p.relative_to(ROOT).parts):
                out.append(p.relative_to(ROOT).as_posix())
    return out


def web_rel(paths: list[str]) -> list[str]:
    return [p.removeprefix("apps/web/") for p in paths]


def main() -> int:
    everything = "--all" in sys.argv
    tree = files(WEB / "src", WEB / "e2e", API / "app", API / "tests")
    if everything:
        owned, sid = tree, "all"
    else:
        sid = slice_from_branch()
        run("ownership", [sys.executable, "scripts/ownership_check.py", sid], ROOT)
        mine = slice_paths(sid)
        owned = [f for f in tree if any(glob_match(g, f) for g in mine)]

    lintable = [f for f in owned if f.startswith("apps/web/src/") and f.endswith((".ts", ".tsx"))]
    if lintable:
        # --all lints the folder: every file as an argument is over cmd.exe's 8191-character limit on Windows (#39)
        run("eslint", [NPX, "eslint", "src"] if everything else [NPX, "eslint", *web_rel(lintable)], WEB)
    run("tsc", [NPX, "tsc", "-b"], WEB)

    tests = [f for f in owned if f.startswith("apps/web/src/") and ".test." in f]
    if sid.startswith("p0-") or everything:
        tests = ["src/core"] + web_rel(tests)  # P0 slices also run the shared core tests
    else:
        tests = web_rel(tests)
    if tests:
        run("vitest", [NPX, "vitest", "run", "--passWithNoTests", *tests], WEB)

    if any(f.startswith("apps/api/") for f in owned) and (API / "tests").exists():
        run("pytest", [sys.executable, "-m", "pytest", "-q", "apps/api/tests"], ROOT)

    specs = [f for f in owned if f.startswith("apps/web/e2e/") and f.endswith(".spec.ts")]
    if specs:
        run("playwright", [NPX, "playwright", "test", *web_rel(specs)], WEB)

    print(f"\ncheck OK for {sid}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
