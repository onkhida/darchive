/** Tailwind styles the interactive figures only. Everything else is plain CSS. */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/components/**/*.vue'],
  important: '.figure',
  corePlugins: { preflight: false },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Instrument Sans Variable', 'sans-serif'],
        serif: ['Hepta Slab Variable', 'serif'],
      },
    },
  },
}
