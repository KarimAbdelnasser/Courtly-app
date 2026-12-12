import http from 'node:http';
import { createHandler, findWebDir } from './app';
import { closeDb, getDb } from './db';

async function main(): Promise<void> {
  const db = await getDb();
  const port = Number(process.env.PORT) || 4000;
  const handler = createHandler(db);
  const server = http.createServer((req, res) => void handler(req, res));

  server.listen(port, () => {
    console.log(`[courtly] server on http://localhost:${port} (mode: ${db.mode})`);
    const webDir = findWebDir();
    console.log(webDir ? `[courtly] serving web app from ${webDir}` : '[courtly] no ../web app found; API only');
    if (db.mode === 'demo') {
      console.log('[courtly] demo accounts: admin@courtly.eg / Admin123! · player@courtly.eg / Player123!');
    }
  });

  const shutdown = (signal: string) => {
    console.log(`[courtly] ${signal} — shutting down`);
    server.close(() => void closeDb().then(() => process.exit(0)));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  console.error('[courtly] failed to start', err);
  process.exit(1);
});
