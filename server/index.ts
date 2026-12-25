import path from 'node:path';
import { createApp } from './app.js';
import { LoopStore } from './store.js';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';
const DATA_FILE =
  process.env.DATA_FILE ?? path.resolve(process.cwd(), 'data', 'loops.json');
const SEED_DATA = process.env.SEED_DATA !== 'false';
const STATIC_DIR = path.resolve(process.cwd(), 'dist', 'client');

async function start(): Promise<void> {
  const store = new LoopStore({
    filePath: DATA_FILE,
    seedIfMissing: SEED_DATA,
  });
  await store.init();

  const app = createApp({
    store,
    staticDir: STATIC_DIR,
  });

  const server = app.listen(PORT, HOST, () => {
    console.log(`Looping server listening on http://${HOST}:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start Looping server:', err);
  process.exit(1);
});
