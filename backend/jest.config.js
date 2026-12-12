/**
 * Two projects keep the feedback loop fast:
 *  - unit:        pure domain + use cases with in-memory adapters (no I/O, runs in ms)
 *  - integration: the real Nest app over HTTP against PostgreSQL (needs DATABASE_URL).
 *    Files share one database, so they always run one at a time (maxWorkers below).
 *
 * Both projects keep the backend folder as rootDir (and narrow with `roots`) so coverage
 * globs resolve the same way for each and the two reports merge into one.
 */
const base = {
  rootDir: __dirname,
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: { '^.+\\.ts$': ['ts-jest', { transpilation: true }] },
  testEnvironment: 'node',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/main.ts',
    '!src/**/*.module.ts',
    '!src/**/*.spec.ts',
    '!src/**/index.ts',
    '!src/**/testing/**',
  ],
};

/** @type {import('jest').Config} */
module.exports = {
  // Integration files share one database, so a bare `jest` must never run them in parallel.
  // The unit-only script opts back into parallel workers.
  maxWorkers: 1,
  projects: [
    { ...base, displayName: 'unit', roots: ['<rootDir>/src'], testRegex: '\\.spec\\.ts$' },
    {
      ...base,
      displayName: 'integration',
      roots: ['<rootDir>/test'],
      testRegex: '\\.e2e-spec\\.ts$',
      setupFiles: ['<rootDir>/test/support/setup-env.ts'],
      setupFilesAfterEnv: ['<rootDir>/test/support/integration-timeouts.ts'],
      globalSetup: '<rootDir>/test/support/global-setup.ts',
    },
  ],
  // Just under current levels: a regression fails CI, normal churn does not.
  coverageThreshold: { global: { statements: 95, branches: 80, functions: 95, lines: 95 } },
  coverageDirectory: 'coverage',
  coverageReporters: ['text-summary', 'text', 'lcov', 'json-summary'],
};
