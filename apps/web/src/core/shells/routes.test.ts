// T-ROUTES (spec 9.1): every route of routes.ts is claimed by exactly one manifest; routes.ts equals required_routes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { claimRoutes } from '../router';
import { ROUTES } from '../routes';

describe('T-ROUTES', () => {
  it('routes.ts lists exactly the required routes of ownership.yaml', () => {
    const cfg = parse(readFileSync(join(__dirname, '../../../../../ownership.yaml'), 'utf8'));
    expect(ROUTES.map((r) => r.path).sort()).toEqual([...cfg.required_routes].sort());
  });
  it('each route is claimed once, by its module, with its shell', () => {
    expect(claimRoutes().size).toBe(ROUTES.length);
  });
});
