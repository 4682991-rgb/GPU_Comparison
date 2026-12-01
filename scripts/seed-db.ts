import { join } from 'node:path';
import { loadSeed, openDatabase, projectRoot, seedDatabase } from '../server/db.ts';

const dbFile = process.argv[2] ?? process.env.DB_FILE ?? join(projectRoot, 'server', 'data.db');
const gpus = loadSeed();
const db = openDatabase(dbFile);

try {
  seedDatabase(db, gpus);
  console.log(`Seeded ${gpus.length} GPUs into ${dbFile}`);
} finally {
  db.close();
}
