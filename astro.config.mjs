import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import vue from '@astrojs/vue'
import { markdownOptions } from './src/markdown/options.mjs'

export default defineConfig({
  site: 'https://onkhida.me',
  compressHTML: true,
  integrations: [mdx(), vue(), sitemap()],
  markdown: {
    // unified, not Astro's default processor, because the site relies on remark plugins.
    processor: unified(markdownOptions),
  },
})
