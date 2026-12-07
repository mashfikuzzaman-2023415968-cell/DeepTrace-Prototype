// Runs the project's Python (the API venv first, then the system Python) with the given arguments.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const venv = process.platform === 'win32'
  ? join(root, 'apps/api/.venv/Scripts/python.exe')
  : join(root, 'apps/api/.venv/bin/python');
const candidates = existsSync(venv) ? [venv] : ['python3', 'python', 'py'];
for (const py of candidates) {
  const r = spawnSync(py, process.argv.slice(2), { stdio: 'inherit', cwd: root });
  if (!r.error) process.exit(r.status ?? 1);
}
console.error('No Python found. Install Python 3.11+ and create apps/api/.venv (see Appendix D).');
process.exit(1);
