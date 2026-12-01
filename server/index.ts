import { join } from 'node:path';
import { buildApp } from './app.ts';
import { projectRoot } from './db.ts';

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '127.0.0.1';
const dbFile = process.env.DB_FILE ?? join(projectRoot, 'server', 'data.db');

const app = await buildApp({ dbFile, serveStatic: true });

const shutdown = async (signal: string) => {
  console.log(`${signal} received, shutting down`);
  await app.close();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await app.listen({ port, host });
  console.log(`GPU Compare listening on http://${host}:${port}`);
  console.log(`Database: ${dbFile}`);
} catch (error) {
  console.error(error);
  process.exit(1);
}
