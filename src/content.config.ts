import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import { z } from 'astro/zod'

const status = z.enum(['spark', 'working', 'settled'])

const base = {
  title: z.string(),
  // The URL. Kept in the front matter so renaming a file never breaks a link.
  slug: z.string().regex(/^[a-z0-9-]+$/),
  status,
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

// A book or film with something written about it.
const written = {
  ...base,
  author: z.string(),
  year: z.number(),
  authorImage: z.string().optional(),
}

const files = (folder: string) =>
  glob({ base: `./src/content/${folder}`, pattern: '**/*.{md,mdx}' })

export const collections = {
  writing: defineCollection({
    loader: files('writing'),
    schema: z.strictObject({
      ...base,
      // An interactive piece gets an antenna on its building.
      kind: z.enum(['commentary', 'interactive']),
      birthday: z.boolean().default(false),
      coverImage: z.string().optional(),
    }),
  }),
  shelf: defineCollection({
    loader: files('shelf'),
    schema: ({ image }) => z.discriminatedUnion('type', [
      z.strictObject({ type: z.literal('book'), ...written }),
      // Timestamps after quotes link to `link`.
      z.strictObject({ type: z.literal('film'), ...written, link: z.url().optional() }),
      // One a month. Its address is the month, so naming it later never breaks a link.
      z.strictObject({
        type: z.literal('playlist'),
        title: z.string(),
        month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must look like 2026-11'),
        status: z.enum(['working', 'settled']),
        cover: image().optional(),
        // What the picture shows, for people who can't see it.
        coverAlt: z.string().optional(),
        spotify: z.url().nullish(),
      }),
    ]),
  }),
  // Books and films that are only logged, with no page of their own.
  logged: defineCollection({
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
