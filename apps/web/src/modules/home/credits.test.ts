// T-CREDITS (spec 7.1): every photo in public/home has a credit with an accepted licence and an https source,
// every credit's file exists, and no file is over 250 KB. Passes with zero photos (SVG only today).
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import credits from './credits.json';
import type { Credit } from './components/SiteFooter';

const DIR = join(process.cwd(), 'public/home'); // vitest runs from apps/web
const LICENCE = /^(CC0|Public domain|CC BY(-SA)? [\d.]+)$/;
const list = credits as Credit[];
const photos = readdirSync(DIR).filter((f) => !f.startsWith('.'));

describe('T-CREDITS', () => {
  it('every photo has a credit and every credit has its photo', () => {
    expect(photos.sort()).toEqual(list.map((c) => c.file).sort());
  });

  it.each(list.map((c) => [c.file, c]))('%s: licence, source and size', (_f, c) => {
    expect(c.licence).toMatch(LICENCE);
    expect(c.source_url.startsWith('https://')).toBe(true);
    expect(c.title && c.author).toBeTruthy();
    expect(statSync(join(DIR, c.file)).size).toBeLessThanOrEqual(250 * 1024);
  });
});
