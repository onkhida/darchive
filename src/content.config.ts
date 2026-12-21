import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import { z } from 'astro/zod'

const base = {
  title: z.string(),
  // The URL. Kept in the front matter so renaming a file never breaks a link.
  slug: z.string().regex(/^[a-z0-9-]+$/),
  status: z.enum(['spark', 'working', 'settled']),
  threads: z.array(z.string()).default([]),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  // One line, shown on the site.
  summary: z.string(),
  // Longer text for search results and link previews. Falls back to summary.
  description: z.string().optional(),
  // Written by the version command, not by hand.
  changelog: z.array(z.strictObject({
    date: z.coerce.date(),
    note: z.string(),
    // Who suggested the change, if someone did.
    thanks: z.string().optional(),
  })).default([]),
}

const files = (folder: string) =>
  glob({ base: `./src/content/${folder}`, pattern: '**/*.{md,mdx}' })

export const collections = {
  commentary: defineCollection({
    loader: files('commentary'),
    schema: z.strictObject({
      ...base,
      type: z.literal('commentary'),
      birthday: z.boolean().default(false),
    }),
  }),
  technical: defineCollection({
    loader: files('technical'),
    schema: z.strictObject({
      ...base,
      type: z.literal('technical'),
      coverImage: z.string().optional(),
    }),
  }),
  reading: defineCollection({
    loader: files('reading'),
    schema: z.strictObject({
      ...base,
      type: z.literal('reading'),
      author: z.string(),
      year: z.number(),
      authorImage: z.string().optional(),
      kind: z.enum(['book', 'film']).default('book'),
      // For films and series: timestamps after quotes link here.
      link: z.url().optional(),
    }),
  }),
  // Books and films that are only logged, with no page of their own.
  shelf: defineCollection({
    loader: file('src/content/shelf.yaml'),
    schema: z.strictObject({
      id: z.string(),
      kind: z.enum(['book', 'film']),
      title: z.string(),
      by: z.string(),
      year: z.number(),
      finished: z.coerce.date(),
      rating: z.number().optional(),
    }),
  }),
  // Papers, notebooks and demos on the subdomains that should show under Lately.
  elsewhere: defineCollection({
    loader: file('src/content/elsewhere.yaml'),
    schema: z.strictObject({
      id: z.string(),
      title: z.string(),
      kind: z.enum(['paper', 'notebook', 'demo']),
      date: z.coerce.date(),
      url: z.url(),
    }),
  }),
}
