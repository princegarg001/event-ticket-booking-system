import { execSync } from 'node:child_process';
import path from 'node:path';
import { loadTestEnv } from './load-test-env';

export default function globalSetup(): void {
  loadTestEnv();
  try {
    execSync('npx prisma migrate deploy', {
      cwd: path.resolve(__dirname, '../..'),
      env: process.env,
      stdio: 'pipe',
    });
  } catch (error) {
    const output = (error as { stderr?: Buffer }).stderr?.toString() ?? String(error);
    throw new Error(
      `Could not migrate the test database (${process.env.DATABASE_URL}).\n` +
        `Is PostgreSQL running? Try "docker compose up -d".\n\n${output}`,
    );
  }
}
