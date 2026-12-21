# onkhida.me

My site: commentary, technical pieces and readings. Built with [Astro](https://astro.build) and hosted on Netlify, which publishes whatever is pushed to `main`.

## Setup

Needs Node 24.

```
npm install
npm run dev
```

## Publish or edit a piece

1. Run `npm run dev` for a live preview.
2. Add or edit a file in `src/content/commentary`, `src/content/technical` or `src/content/reading`.
3. If the change is worth recording, [save a version](#versions).
4. Run `npm run build`. If something is wrong, it stops and says what.
5. Publish:

   ```
   git add -A
   git commit -m "New piece"
   git push
   ```

If a build fails on Netlify, the current site stays up.

**Everything pushed from those folders is public**, including sparks and pieces with a future date. Private drafts stay in Obsidian.

### Front matter

```yaml
---
title: "Twenty-two"
slug: twenty-two
type: commentary
status: spark
date: 2026-12-22
summary: "One line."
---
```

| Field | Notes |
|---|---|
| `slug` | The address. Don't change it once published, or old links break. |
| `type` | `commentary`, `technical` or `reading`, matching the folder. |
| `status` | `spark`, `working` or `settled`. The title gets bolder as it moves up. |
| `summary` | One line, shown on the site. |
| `description` | Optional. Longer text for search results and link previews. |
| `birthday: true` | Optional, commentary only. |
| `author`, `year` | Required for readings. |
| `kind: film` | For films. Readings are books otherwise. |
| `link` | Optional, for films. Timestamps after quotes link to it. |

### Writing

| Write | Get |
|---|---|
| `"a quote" (pg. 193)` | A quote that shows its page number |
| `"a line" (1:42:10)` | A quote that shows its time in a film |
| `==text==` | A highlight |
| `> [!note] text` | A note to self, in the margin |
| `text [^1]`, then `[^1]: note` on its own line | A footnote |
| `![[image.png]]` | An image from `public/assets/images` |
| `$x$` or `$$x$$` | Maths |
| `%%text%%` | A comment that isn't shown on the site, but is public on GitHub |

## Versions

A version is a saved copy of a piece. The History panel shows what changed between them, and appears once a piece has two.

```
npm run version <slug> "What changed"
npm run version <slug> "What changed" -- --thanks "Ada"
```

### Editing etiquette

- **Edit first, then save the version, then publish.** The command saves the text as it is at that moment.
- **Before the first edit to an existing piece, save a "First version"**, so there is something to compare against.
- **Save a version when the thinking changes**: a new argument, a cut section, a changed mind.
- **Skip it for typos.** Just edit and push.
- **Write the note for a reader**: "Changed my mind about work", not "edits".
- **Credit people** with `--thanks` when they suggested the change.
- **Update `status` before saving**, because each version remembers how sure I was.
- **Leave `changelog` and `versions/` alone.** The command writes both, and the build fails if they don't match.

## The shelf

The Readings page shows books and films as spines, oldest on the left.

| Spine | Meaning |
|---|---|
| Solid teal | A finished piece. Opens it. |
| Dashed | An unfinished piece. Opens it. |
| Plain outline | Finished, but not written about. No link. |

Pieces in `src/content/reading` join by themselves. To log something without writing about it, add it to `src/content/shelf.yaml`:

```yaml
- id: arrival
  kind: film
  title: Arrival
  by: Denis Villeneuve
  year: 2016
  finished: 2026-05-02
```

Delete the `[]` on the last line of that file when adding the first entry, or the build fails.

## Lately

The home page picks up new and updated pieces by itself. For papers, notebooks and demos on the subdomains, add an entry to `src/content/elsewhere.yaml`.

## Share images

Made during the build. A new technical piece gets words only, unless it has a drawing in `src/og/figures.ts`.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Live preview |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Shows the built site |
| `npm run version` | Saves a version of a piece |
| `npm test` | Tests the writing features above |
| `npm run check` | Checks the code for type errors |
