// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

/**
 * Architecture boundaries (docs/04-bonnes-pratiques.md §2).
 *
 * Each layer may only depend on the layers below it. Breaking a boundary fails
 * `pnpm lint`, and therefore `pnpm verify`, so the separation of concerns
 * cannot erode silently over time.
 */
const DATABASE = ['drizzle-orm', 'drizzle-orm/*']

export default withNuxt(
  {
    // Pure business rules: no framework, no server, no database.
    files: ['shared/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['vue', 'vue/*', 'nuxt', 'nuxt/*', '#app', '#imports', '~/**', '**/app/**'],
            message: 'shared/ must stay framework-free: no imports from the app or from Nuxt.',
          },
          {
            group: ['h3', 'nitropack', 'nitropack/*', '**/server/**', ...DATABASE],
            message: 'shared/ must not depend on the server or the database.',
          },
        ],
      }],
    },
  },
  {
    // The interface talks to the server through its HTTP API only.
    files: ['app/**/*.ts', 'app/**/*.vue'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['**/server/**', ...DATABASE],
            message: 'app/ must call the server through its HTTP API, never import server code.',
          },
        ],
      }],
    },
  },
  {
    // Routes stay thin: they call services, and only repositories touch the database.
    files: ['server/api/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['**/repositories/**', ...DATABASE],
            message: 'API routes call services; only server/repositories may access the database.',
          },
        ],
      }],
    },
  },
)
