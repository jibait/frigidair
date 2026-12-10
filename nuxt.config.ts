// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Nuxt UI also installs and configures @nuxt/fonts, @nuxt/icon and
  // @nuxtjs/color-mode: their options are set below.
  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxtjs/i18n'],

  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'Frigid\'air',
    },
  },

  // Tailwind, Nuxt UI and the charte's tokens (docs/04-bonnes-pratiques.md §3).
  css: ['~/assets/css/main.css'],

  // The charte follows the phone's light or dark setting. The `dark` class on
  // <html> switches the charte's tokens (app/assets/css/tokens.css).
  colorMode: {
    preference: 'system',
    fallback: 'light',
  },

  compatibilityDate: '2026-12-03',

  typescript: {
    strict: true,
    // Type checking runs as its own step (`pnpm typecheck`, part of
    // `pnpm verify`) rather than slowing down every dev-server reload.
    typeCheck: false,
    // Nuxt only type-checks app/, server/, shared/ and its own config: add the
    // tests, the scripts and the Vitest config, which run in Node like the
    // Nuxt config. Paths are relative to the generated .nuxt/ folder.
    nodeTsConfig: {
      compilerOptions: { types: ['node'] },
      include: ['../tests/**/*', '../scripts/**/*', '../vitest.config.ts'],
    },
  },

  eslint: {
    config: {
      // Formatting rules are part of ESLint: one tool, no style debates.
      stylistic: true,
    },
  },

  // Nunito is served by the app itself, never by Google: the specification
  // limits transfers of personal data (an IP address with each font request)
  // and the project avoids any dependency on Google (docs/03-choix-techniques.md).
  // The remote providers are switched off, so neither the build nor the browser
  // contacts a font service: the files come from the @fontsource/nunito
  // package, installed and pinned like any other dependency.
  fonts: {
    providers: {
      adobe: false,
      bunny: false,
      fontshare: false,
      fontsource: false,
      google: false,
      googleicons: false,
    },
    families: [
      // The charte's weights. Each file covers one alphabet (latin, cyrillic...)
      // and the browser only downloads those the page needs.
      { name: 'Nunito', provider: 'npm', weights: [400, 700, 800], styles: ['normal'] },
    ],
  },

  i18n: {
    // A single language, but the texts still live in i18n/locales/fr.json
    // (docs/04-bonnes-pratiques.md §3), never in the templates.
    defaultLocale: 'fr',
    locales: [{ code: 'fr', language: 'fr-FR', file: 'fr.json' }],
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
  },

  // Lucide, the charte's icon family, comes from @iconify-json/lucide: icons
  // are bundled with the app and never fetched from the Iconify API.
  icon: {
    serverBundle: { collections: ['lucide'] },
    clientBundle: { scan: true },
    fallbackToApi: false,
  },
})
