# onkhida.me

My site: writing, and a shelf of books, films and monthly playlists. Built with [Astro](https://astro.build) and hosted on Netlify, which publishes whatever is pushed to `main`.

**[docs/WORKFLOW.md](docs/WORKFLOW.md)** explains how to write, edit and publish.

## Setup

Needs Node 24.

```
npm install
npm run dev
```

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Live preview |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Shows the built site |
| `npm run month` | Starts this month's playlist |
| `npm run version` | Saves a version of a piece |
| `npm test` | Tests the writing features, playlists and `npm run month` |
| `npm run check` | Checks the code for type errors |

## Where things are

| Folder | Holds |
|---|---|
| `src/content` | Everything written |
| `src/pages`, `src/layouts`, `src/components` | The pages |
| `src/markdown`, `src/lib` | How the writing is read |
| `src/og` | Share images |
| `versions` | Saved versions, written by `npm run version` |
| `public/_redirects` | Where old addresses go |
