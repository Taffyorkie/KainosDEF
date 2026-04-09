import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      /**
       * Coverage is measured against unit-testable source files only.
       * Pages, contexts, layouts and entry points are integration/E2E territory.
       * E2E tests run via `npm run test:e2e` against the live dev server.
       */
      exclude: [
        // Tooling + config
        'node_modules/',
        'dist/',
        'cdk.out/',
        'infra/',
        '**/*.d.ts',
        '.eslintrc.cjs',
        'vite.config.ts',
        'vitest.config.ts',
        'tailwind.config.ts',
        'postcss.config.js',
        'playwright.config.ts',
        // App entry points — tested by E2E boot-strap
        'src/main.tsx',
        'src/App.tsx',
        'src/App.css',
        'src/index.css',
        'src/vite-env.d.ts',
        // Static reference data — pure constants, no unit-testable logic
        'src/data/demoUsers.ts',
        // AI panel — deeply wired to AIContext + AuthContext; requires full app
        // wiring, covered by E2E flows
        'src/components/ui/AIPanel.tsx',
        // Page components — covered by Playwright E2E tests
        'src/pages/**',
        // Context providers — require full app wiring; covered by E2E
        'src/context/**',
        // Layout shell — covered by E2E login + nav tests
        'src/components/layout/**',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});
