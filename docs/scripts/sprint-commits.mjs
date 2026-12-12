// Regenerates the "Delivered" commit tables on the sprint pages from `git log`, so the
// documented history can never drift from the real one.
//   npm run sprints            (from docs/)
// Each sprint page holds a block: <!-- commits:S4 --> … <!-- /commits -->
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const delivery = path.resolve(here, '../delivery');

/** First commit of each sprint; a sprint runs until the next one starts. */
const SPRINT_STARTS = [
  'c308714', // S0 foundations
  'fab1d8b', // S1 authentication
  '417a28d', // S2 events and admin CRUD
  '1105201', // S3 search
  'dc3ff90', // S4 booking
  '322b451', // S5 cancellation and hardening
  '157f383', // S6 frontend
  'd2dc412', // S7 quality and ship
  '52718c1', // S8 verification and docs
];

const log = execFileSync(
  'git',
  ['log', '--reverse', '--date=format:%d %b %H:%M', '--format=%h%x1f%ad%x1f%s'],
  { cwd: here, encoding: 'utf8' },
)
  .trim()
  .split('\n')
  .map((line) => {
    const [hash, date, subject] = line.split('\x1f');
    return { hash, date, subject };
  });

const sprints = SPRINT_STARTS.map(() => []);
let current = -1;
for (const commit of log) {
  const start = SPRINT_STARTS.findIndex((hash) => commit.hash.startsWith(hash));
  if (start !== -1) current = start;
  if (current !== -1) sprints[current].push(commit);
}

/** TDD phase shown for each Conventional Commit type. */
const PHASE = { test: 'red', feat: 'green', refactor: 'refactor', fix: 'fix', perf: 'refactor' };
const escapeCell = (text) => text.replaceAll('|', '\\|').replaceAll('<', '&lt;');

function table(commits) {
  const rows = commits.map(({ hash, date, subject }) => {
    const type = subject.split(/[(:!]/)[0];
    const phase = PHASE[type] ?? 'chore';
    const tag = `<span class="phase phase--${phase}">${type}</span>`;
    return `| \`${hash}\` | ${date} | ${tag} | ${escapeCell(subject)} |`;
  });
  return ['| Commit | When | Type | Message |', '|---|---|---|---|', ...rows].join('\n');
}

const END = '<!-- /commits -->';
let changed = 0;
sprints.forEach((commits, index) => {
  const file = path.join(delivery, `sprint-${index}.md`);
  const page = readFileSync(file, 'utf8');
  const marker = `<!-- commits:S${index} -->`;
  const start = page.indexOf(marker);
  if (start === -1) throw new Error(`${file} has no ${marker} block`);
  const close = page.indexOf(END, start);
  // Replace the whole generated block if present, otherwise just the bare marker.
  const stop = close === -1 ? start + marker.length : close + END.length;
  const block = `${marker}\n\n${commits.length} commits.\n\n${table(commits)}\n\n${END}`;
  const next = page.slice(0, start) + block + page.slice(stop);
  if (next !== page) {
    writeFileSync(file, next);
    changed += 1;
  }
});
console.log(`Sprint commit tables: ${changed} page(s) updated, ${log.length} commits total.`);
