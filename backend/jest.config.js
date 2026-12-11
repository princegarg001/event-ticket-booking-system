/**
 * Two projects keep the feedback loop fast:
 *  - unit:        pure domain + use cases with in-memory adapters (no I/O, runs in ms)
 *  - integration: the real Nest app over HTTP against PostgreSQL (needs DATABASE_URL).
 *    Files share one database, so they always run one at a time (maxWorkers below).
 */
const base = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: { '^.+\\.ts$': ['ts-jest', { transpilation: true }] },
  testEnvironment: 'node',
};

/** @type {import('jest').Config} */
module.exports = {
  // Integration files share one database, so a bare `jest` must never run them in parallel.
  // The unit-only script opts back into parallel workers.
  maxWorkers: 1,
  projects: [
    { ...base, displayName: 'unit', rootDir: 'src', testRegex: '.*\\.spec\\.ts$' },
    {
      ...base,
      displayName: 'integration',
      rootDir: 'test',
      testRegex: '.*\\.e2e-spec\\.ts$',
      setupFiles: ['<rootDir>/support/setup-env.ts'],
      globalSetup: '<rootDir>/support/global-setup.ts',
    },
  ],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/main.ts',
    '!src/**/*.module.ts',
    '!src/**/*.spec.ts',
    '!src/**/index.ts',
    '!src/**/testing/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text-summary', 'text', 'lcov', 'json-summary'],
};
