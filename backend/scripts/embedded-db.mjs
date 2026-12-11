// Docker-free local PostgreSQL 16 for development and the integration suite.
//   npm run db:embedded         (Ctrl+C to stop; data persists in backend/.pgdata)
// Point DATABASE_URL / DATABASE_URL_TEST at port EMBEDDED_PG_PORT (default 5434).
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databaseDir = path.join(backendDir, '.pgdata');
const port = Number(process.env.EMBEDDED_PG_PORT ?? 5434);

const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'app',
  password: 'app',
  port,
  persistent: true,
  onLog: () => {},
});

const firstRun = !existsSync(databaseDir);
if (firstRun) await pg.initialise();
await pg.start();
if (firstRun) {
  await pg.createDatabase('event_booking');
  await pg.createDatabase('event_booking_test');
}
console.log(`PostgreSQL 16 listening on 127.0.0.1:${port} (databases: event_booking, event_booking_test)`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
