# DeepTrace-Prototype

## Setup (Windows, macOS, Linux)

1. Install Node 20.18+ (LTS), Python 3.11+, git, and Claude Code with the plugins in spec section 0.4.
2. `git clone https://github.com/mashfikuzzaman-2023415968-cell/DeepTrace-Prototype.git && cd DeepTrace-Prototype && npm ci`
3. `python -m venv apps/api/.venv`, then `apps/api/.venv/bin/pip install -r apps/api/requirements.txt` (Windows: `apps\api\.venv\Scripts\pip ...`)
4. `cd apps/web && npx playwright install chromium && cd ../..`
5. Branch from the latest tag (`git switch -c pN/<you> <tag>`), run `npm run setup:check`, then `npm run dev` and open http://localhost:5173.

Commands: `npm run check` (your slice, before a PR), `npm run own` (ownership), `npm run check:all` (everything),
`npm run demo` (build and serve offline on :8000). Rules: `CLAUDE.md`. Plan: `DEEPTRACE_BUILD_SPEC.md`.
Exposure intelligence (where copies were seen, the exposure map, monitoring): [`docs/unified-tracing-exposure-intelligence.md`](docs/unified-tracing-exposure-intelligence.md).

