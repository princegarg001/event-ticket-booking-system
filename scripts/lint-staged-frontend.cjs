// Runs the frontend's own ESLint (and its flat config) on the staged files lint-staged passes in.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const appDir = path.resolve(__dirname, '..', 'frontend');
const files = process.argv.slice(2).map((f) => path.relative(appDir, f));
if (files.length === 0 || !fs.existsSync(path.join(appDir, 'node_modules'))) process.exit(0);
execFileSync('npx', ['--no', '--', 'eslint', '--fix', ...files], {
  cwd: appDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
