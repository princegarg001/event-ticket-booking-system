// Runs the frontend's own ESLint (and its flat config) on the staged files lint-staged passes in.
// Calls the local ESLint entry point with node directly: no npx resolution, no shell.
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const appDir = path.resolve(__dirname, '..', 'frontend');
const eslintBin = path.join(appDir, 'node_modules', 'eslint', 'bin', 'eslint.js');
const files = process.argv.slice(2).map((f) => path.relative(appDir, f));
if (files.length === 0 || !fs.existsSync(eslintBin)) process.exit(0);

execFileSync(process.execPath, [eslintBin, '--fix', ...files], { cwd: appDir, stdio: 'inherit' });
