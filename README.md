# DeepTrace-Prototype

## Setup (Windows, macOS, Linux)

1. Install Node 20.18+ (LTS), Python 3.11+, git, and Claude Code with the plugins in spec section 0.4.
2. `git clone https://github.com/mashfikuzzaman-2023415968-cell/DeepTrace-Prototype.git && cd DeepTrace-Prototype && npm ci`
3. `python -m venv apps/api/.venv`, then `apps/api/.venv/bin/pip install -r apps/api/requirements.txt` (Windows: `apps\api\.venv\Scripts\pip ...`)
4. `cd apps/web && npx playwright install chromium && cd ../..`
5. Read `CLAUDE.md` and `DEEPTRACE_BUILD_SPEC.md`. Branch from the latest tag: `git switch -c pN/<you> <tag>`.

