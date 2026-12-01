// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { countGpus, ensureSeeded, loadSeed, openDatabase, seedDatabase } from './db.ts';

const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('SQLite lifecycle', () => {
  it('seeds an empty database', () => {
    const seed = loadSeed();
    const db = openDatabase();

    ensureSeeded(db, seed);

    expect(countGpus(db)).toBe(seed.length);
    db.close();
  });

  it('keeps stored data across restarts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gpu-compare-'));
    dirs.push(dir);
    const file = join(dir, 'gpus.db');
    const seed = loadSeed();

    const first = openDatabase(file);
    seedDatabase(first, seed);
    first.prepare('UPDATE gpus SET name = ? WHERE id = ?').run('Edited GPU', 'rtx-5090');
    first.close();

    const second = openDatabase(file);
    ensureSeeded(second, seed);

    const row = second.prepare('SELECT name FROM gpus WHERE id = ?').get('rtx-5090') as {
      name: string;
    };
    expect(row.name).toBe('Edited GPU');
    expect(countGpus(second)).toBe(seed.length);
    second.close();
  });
});
