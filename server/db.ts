import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Gpu } from '../src/types.ts';

export const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
export const seedPath = join(projectRoot, 'src', 'data', 'gpus.json');

export const SCHEMA_VERSION = 7;

const schema = `
  CREATE TABLE IF NOT EXISTS gpus (
    id TEXT PRIMARY KEY,
    brand TEXT NOT NULL,
    category TEXT NOT NULL,
    series TEXT NOT NULL,
    name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    year INTEGER NOT NULL,
    architecture TEXT NOT NULL,
    process TEXT NOT NULL,
    cores TEXT NOT NULL,
    base_clock INTEGER NOT NULL,
    boost_clock INTEGER NOT NULL,
    vram INTEGER NOT NULL,
    memory_type TEXT NOT NULL,
    memory_bus INTEGER NOT NULL,
    bandwidth INTEGER NOT NULL,
    cache TEXT NOT NULL,
    fp32 REAL NOT NULL,
    tdp INTEGER,
    pcie TEXT NOT NULL,
    release_date TEXT NOT NULL,
    psu INTEGER,
    tensor_cores INTEGER,
    technologies TEXT NOT NULL
  );
`;

export function loadSeed(): Gpu[] {
  return JSON.parse(readFileSync(seedPath, 'utf8')) as Gpu[];
}

export function openDatabase(file = ':memory:'): DatabaseSync {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  migrate(db);
  return db;
}

function migrate(db: DatabaseSync): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined;
  const current = Number(row?.user_version ?? 0);
  if (current === SCHEMA_VERSION) return;

  db.exec('DROP TABLE IF EXISTS gpus');
  db.exec(schema);
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

export function countGpus(db: DatabaseSync): number {
  const row = db.prepare('SELECT COUNT(*) AS count FROM gpus').get() as { count: number };
  return Number(row.count);
}

export function ensureSeeded(db: DatabaseSync, gpus: Gpu[]): void {
  if (countGpus(db) === 0) seedDatabase(db, gpus);
}

export function seedDatabase(db: DatabaseSync, gpus: Gpu[]): void {
  db.exec('DELETE FROM gpus');

  const insert = db.prepare(`
    INSERT INTO gpus (
      id, brand, category, series, name, full_name, year,
      architecture, process, cores,
      base_clock, boost_clock, vram,
      memory_type, memory_bus, bandwidth, cache,
      fp32, tdp, pcie, release_date, psu, tensor_cores, technologies
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN');
  try {
    for (const gpu of gpus) {
      const { specs } = gpu;
      insert.run(
        gpu.id,
        gpu.brand,
        gpu.category,
        gpu.series,
        gpu.name,
        gpu.fullName,
        gpu.year,
        specs.architecture,
        specs.process,
        specs.cores,
        specs.baseClock,
        specs.boostClock,
        specs.vram,
        specs.memoryType,
        specs.memoryBus,
        specs.bandwidth,
        specs.cache,
        specs.fp32,
        specs.tdp,
        specs.pcie,
        specs.releaseDate,
        specs.psu,
        specs.tensorCores,
        JSON.stringify(specs.technologies),
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function rowToGpu(row: Record<string, SQLOutputValue>): Gpu {
  return {
    id: String(row.id),
    brand: row.brand as Gpu['brand'],
    category: row.category as Gpu['category'],
    series: String(row.series),
    name: String(row.name),
    fullName: String(row.full_name),
    year: Number(row.year),
    specs: {
      architecture: String(row.architecture),
      process: String(row.process),
      cores: String(row.cores),
      baseClock: Number(row.base_clock),
      boostClock: Number(row.boost_clock),
      vram: Number(row.vram),
      memoryType: String(row.memory_type),
      memoryBus: Number(row.memory_bus),
      bandwidth: Number(row.bandwidth),
      cache: String(row.cache),
      fp32: Number(row.fp32),
      tdp: row.tdp === null ? null : Number(row.tdp),
      pcie: String(row.pcie),
      releaseDate: String(row.release_date),
      psu: row.psu === null ? null : Number(row.psu),
      tensorCores: row.tensor_cores === null ? null : Number(row.tensor_cores),
      technologies:
        typeof row.technologies === 'string'
          ? (JSON.parse(row.technologies) as Gpu['specs']['technologies'])
          : [],
    },
  };
}
