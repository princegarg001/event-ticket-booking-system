// Enforces Conventional Commits so the red-green-refactor rhythm stays legible.
// Wired through Husky: .husky/commit-msg runs `commitlint --edit`.
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      ['test', 'feat', 'refactor', 'fix', 'chore', 'docs', 'ci', 'perf', 'style', 'build', 'revert'],
    ],
    'subject-case': [2, 'never', ['sentence-case', 'start-case', 'pascal-case', 'upper-case']],
    'header-max-length': [2, 'always', 72],
    'body-max-line-length': [1, 'always', 100],
  },
};
