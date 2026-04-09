/**
 * ESLint root configuration.
 * Applies React + TypeScript rules to src/ and tests/unit/.
 * infra/ (CDK) and tests/integration/ (Playwright) are excluded.
 */
module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: [
    // Build outputs
    'dist',
    'cdk.out',
    'coverage',
    // Infrastructure (CDK TypeScript — linted via its own tsconfig, not React rules)
    'infra/',
    // E2E tests (Playwright — not React, run separately)
    'tests/integration/',
    // Config files handled by their own tooling
    'playwright.config.ts',
    'postcss.config.js',
    'tailwind.config.ts',
  ],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
    // Allow 'any' as a warning (not error) — used in test mocks and CDK interop types
    '@typescript-eslint/no-explicit-any': 'warn',
    // Allow unused vars prefixed with _ (common pattern in stubs and placeholders)
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
};
