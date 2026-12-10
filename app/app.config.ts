/**
 * Runtime configuration of the interface modules.
 *
 * Colours come from the charte's tokens (app/assets/css/main.css maps them to
 * Nuxt UI): the palettes named here only feed the few shades Nuxt UI derives
 * itself, so they are the closest Tailwind palettes to the charte.
 */
export default defineAppConfig({
  ui: {
    colors: {
      // The charte's brand colour, a deep teal.
      primary: 'teal',
      neutral: 'slate',
    },
  },
  icon: {
    // The charte draws Lucide icons with a 1.75 px stroke instead of 2.
    customize: (content: string) => content.replaceAll('stroke-width="2"', 'stroke-width="1.75"'),
  },
})
