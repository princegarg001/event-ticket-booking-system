import { PrismaClient } from '@prisma/client';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { loadTestEnv } from './load-test-env';

const backendDir = path.resolve(__dirname, '../..');

/**
 * Brings the test database schema up to date before any integration test runs. Spawning the
 * Prisma CLI costs tens of seconds on some machines, so it only runs when a migration is
 * actually pending.
 */
export default async function globalSetup(): Promise<void> {
  loadTestEnv();
  if (await hasPendingMigrations()) {
    migrate();
  }
}

async function hasPendingMigrations(): Promise<boolean> {
  const expected = readdirSync(path.join(backendDir, 'prisma/migrations'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const prisma = new PrismaClient();
  try {
    const applied = await prisma.$queryRaw<{ migration_name: string }[]>`
      SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL`;
    const names = new Set(applied.map((row) => row.migration_name));
    return expected.some((name) => !names.has(name));
  } catch {
    return true; // fresh database: no migrations table yet
  } finally {
    await prisma.$disconnect();
  }
}

function migrate(): void {
  try {
    execFileSync(
      process.execPath,
      [path.join(backendDir, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
      { cwd: backendDir, env: process.env, stdio: 'pipe' },
    );
  } catch (error) {
    const output = (error as { stderr?: Buffer }).stderr?.toString() ?? String(error);
    throw new Error(
      `Could not migrate the test database (${process.env.DATABASE_URL}).\n` +
        `Is PostgreSQL running? Try "docker compose up -d".\n\n${output}`,
    );
  }
}
