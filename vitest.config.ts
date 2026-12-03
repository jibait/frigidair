import { defineConfig } from 'vitest/config'

/**
 * Test configuration (docs/04-bonnes-pratiques.md §7).
 *
 * Only the `unit` project exists so far. Integration tests (real PostgreSQL),
 * component tests (Nuxt environment) and end-to-end tests (Playwright) are
 * added with the features that need them.
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
          environment: 'node',
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['shared/**/*.ts'],
      reporter: ['text', 'html'],
      thresholds: {
        // Business rules are fully covered: every branch is a rule of the specification.
        'shared/domain/**': {
          lines: 100,
          branches: 100,
          functions: 100,
          statements: 100,
        },
      },
    },
  },
})
