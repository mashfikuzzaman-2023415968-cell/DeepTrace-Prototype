"""Ownership guard: turns "no merge conflicts" into a mechanical check.

  python scripts/ownership_check.py            # slice taken from the branch name pN/<person>
  python scripts/ownership_check.py p2-sara    # or name the slice
  python scripts/ownership_check.py --lint     # check ownership.yaml itself
Exit code 0 = OK, 1 = violation. Needs PyYAML (installed with apps/api/requirements.txt).
"""
import fnmatch
import re
import subprocess
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
CFG = yaml.safe_load((ROOT / "ownership.yaml").read_text(encoding="utf-8"))
SLICES = CFG["slices"]


def seg_match(pat: str, text: str) -> bool:
    return fnmatch.fnmatchcase(text, pat)


def glob_match(glob: str, path: str) -> bool:
    """Does a repo glob (** = any depth, * = one segment) match a concrete path?"""
    g, p = glob.split("/"), path.split("/")

    def rec(i: int, j: int) -> bool:
        if i == len(g):
            return j == len(p)
        if g[i] == "**":
            return any(rec(i + 1, k) for k in range(j, len(p) + 1))
        return j < len(p) and seg_match(g[i], p[j]) and rec(i + 1, j + 1)

    return rec(0, 0)


def seg_overlap(a: str, b: str) -> bool:
    """Can two single-segment patterns match a common string? Exact when one is literal, else assume yes."""
    wa, wb = any(c in a for c in "*?["), any(c in b for c in "*?[")
    if not wa and not wb:
        return a == b
    if not wa:
        return seg_match(b, a)
    if not wb:
        return seg_match(a, b)
    return True  # both have wildcards: be conservative


def globs_overlap(a: str, b: str) -> bool:
    """Conservative test: True if some path could match both globs (never misses a real overlap)."""
    x, y = a.split("/"), b.split("/")
    seen: set = set()

    def rec(i: int, j: int) -> bool:
        if (i, j) in seen:
            return False
        seen.add((i, j))
        if i == len(x) and j == len(y):
            return True
        if i < len(x) and x[i] == "**":
            return rec(i + 1, j) or (j < len(y) and rec(i, j + 1))
        if j < len(y) and y[j] == "**":
            return rec(i, j + 1) or (i < len(x) and rec(i + 1, j))
        if i < len(x) and j < len(y) and seg_overlap(x[i], y[j]):
            return rec(i + 1, j + 1)
        return False

    return rec(0, 0)


def slice_paths(sid: str) -> list[str]:
    s = SLICES[sid]
    paths = list(s["paths"])
    for other in SLICES.values():
        if other["person"] != s["person"] or other is s:
            continue
        if s.get("extends") == "person_modules" and other["phase"] in (1, 2, 3):
            # phases 4-5: the person's modules and API modules, but no old specs (new scenario specs are their own)
            paths += [p for p in other["paths"] if not p.startswith(("docs/work/", "apps/web/e2e/"))]
        elif s["phase"] in (2, 3) and 1 <= other["phase"] < s["phase"]:
            # carry-over: unfinished work and bug fixes in the person's own earlier modules, their specs included
            paths += [p for p in other["paths"] if not p.startswith("docs/work/")]
    return paths


def lint() -> int:
    bad: list[str] = []
    # 1. four slices per phase, one per person (phases 0-5; phase 6 is one slice, CP-14)
    for ph in range(6):
        people = sorted(s["person"] for s in SLICES.values() if s["phase"] == ph)
        if people != sorted(CFG["people"]):
            bad.append(f"phase {ph}: slices belong to {people}, expected one per person")
    # 2. no overlap between slices of the same phase
    ids = list(SLICES)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if SLICES[a]["phase"] != SLICES[b]["phase"]:
                continue
            for ga in slice_paths(a):
                for gb in slice_paths(b):
                    if globs_overlap(ga, gb):
                        bad.append(f"OVERLAP phase {SLICES[a]['phase']}: {a} {ga}  <->  {b} {gb}")
    # 3. each required FR in exactly one slice of phases 0-3; nothing else
    count: dict = {}
    for sid, s in SLICES.items():
        for fr in s.get("frs", []):
            count.setdefault(fr, []).append(sid)
            if s["phase"] in (4, 5):  # phase 6 (CP-14) adds the selected concept
                bad.append(f"{sid} lists {fr}: phases 4-5 add no features")
    for fr in CFG["required_frs"]:
        if len(count.get(fr, [])) != 1:
            bad.append(f"{fr} assigned to {count.get(fr, [])}")
    for fr in count:
        if fr not in CFG["required_frs"]:
            bad.append(f"{fr} is not a required FR")
    # 4. each route and each module has exactly one building slice
    declared_routes = {r for s in SLICES.values() for r in s.get("routes", [])}
    if declared_routes != set(CFG["required_routes"]):
        bad.append(f"routes differ from required_routes: {sorted(declared_routes ^ set(CFG['required_routes']))}")
    for key in ("routes", "web_modules", "api_modules"):
        owners: dict = {}
        for sid, s in SLICES.items():
            for r in s.get(key, []):
                owners.setdefault(r, []).append(sid)
        for r, o in owners.items():
            if len(o) != 1:
                bad.append(f"{key[:-1]} {r} owned by {o}")
    # 5. module folders are inside the owner's paths
    for sid, s in SLICES.items():
        for m in s.get("web_modules", []):
            if f"apps/web/src/modules/{m}/**" not in s["paths"]:
                bad.append(f"{sid}: module {m} not in paths")
        for m in s.get("api_modules", []):
            if f"apps/api/app/modules/{m}/**" not in s["paths"]:
                bad.append(f"{sid}: api module {m} not in paths")
    # 6. routes.ts (once it exists) must list exactly the routes declared here
    rts = ROOT / "apps/web/src/core/routes.ts"
    if rts.exists():
        in_code = set(re.findall(r"'(/[A-Za-z0-9_/:?.\-]*)'", rts.read_text(encoding="utf-8")))
        if in_code != set(CFG["required_routes"]):
            bad.append(f"routes.ts differs from required_routes: {sorted(in_code ^ set(CFG['required_routes']))}")
    print("\n".join(bad) if bad else "lint OK")
    return 1 if bad else 0


def git(*args: str) -> list[str]:
    out = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [f for f in out.split("\0") if f]


def changed_files() -> list[str]:
    base = subprocess.run(["git", "merge-base", "HEAD", "origin/main"], cwd=ROOT, capture_output=True,
                          text=True, check=True).stdout.strip()
    files = set(git("diff", "--name-only", "--no-renames", "-z", base, "HEAD"))
    files |= set(git("diff", "--name-only", "--no-renames", "-z"))
    files |= set(git("diff", "--name-only", "--no-renames", "-z", "--cached"))
    files |= set(git("ls-files", "--others", "--exclude-standard", "-z"))
    return sorted(files)


def slice_from_branch() -> str:
    br = subprocess.run(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=ROOT, capture_output=True,
                        text=True, check=True).stdout.strip()
    m = re.fullmatch(r"p(\d)/([a-z]+)", br)
    if not m:
        sys.exit(f"Branch '{br}' is not pN/<person>. Rename it or pass the slice id (for example p2-sara).")
    return f"p{m.group(1)}-{m.group(2)}"


def main() -> int:
    args = sys.argv[1:]
    if args[:1] == ["--lint"]:
        return lint()
    sid = args[0] if args else slice_from_branch()
    if sid not in SLICES:
        sys.exit(f"Unknown slice '{sid}'. Known: {', '.join(SLICES)}")
    mine = slice_paths(sid)
    outside = [f for f in changed_files() if not any(glob_match(g, f) for g in mine)]
    if outside:
        print(f"Slice {sid} touched files it does not own:")
        for f in outside:
            frozen = any(glob_match(g, f) for g in CFG["frozen"])
            print(f"  - {f}" + ("   (FROZEN: needs a contract patch)" if frozen else ""))
        print("Revert them, or ask Taeen (contract patch) or the owning person (an issue). See spec section 3.")
        return 1
    print(f"ownership OK for {sid}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
