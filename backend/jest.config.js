/**
 * Two projects keep the feedback loop fast:
 *  - unit:        pure domain + use cases with in-memory adapters (no I/O, runs in ms)
 *  - integration: the real Nest app over HTTP against PostgreSQL (needs DATABASE_URL).
 *    Files share one database, so the suite runs in band (see package.json scripts).
 */
const base = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: { '^.+\\.ts$': ['ts-jest', { isolatedModules: true }] },
  testEnvironment: 'node',
};

/** @type {import('jest').Config} */
module.exports = {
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
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text-summary', 'text', 'lcov', 'json-summary'],
};
