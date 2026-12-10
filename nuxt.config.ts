// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/eslint'],

  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'Frigid\'air',
    },
  },

  compatibilityDate: '2026-12-03',

  typescript: {
    strict: true,
    // Type checking runs as its own step (`pnpm typecheck`, part of
    // `pnpm verify`) rather than slowing down every dev-server reload.
    typeCheck: false,
    // Nuxt only type-checks app/, server/, shared/ and its own config: add the
    // tests and the Vitest config, which run in Node like the Nuxt config.
    // Paths are relative to the generated .nuxt/ folder.
    nodeTsConfig: {
      include: ['../tests/**/*', '../vitest.config.ts'],
    },
  },

  eslint: {
    config: {
      // Formatting rules are part of ESLint: one tool, no style debates.
      stylistic: true,
    },
  },
})
