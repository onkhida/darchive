# Workflow

How to write, edit and publish on onkhida.me.

- [Publish or edit](#publish-or-edit)
- [A piece of writing](#a-piece-of-writing)
- [Writing features](#writing-features)
- [Versions](#versions)
- [A monthly playlist](#a-monthly-playlist)
- [Books and films](#books-and-films)
- [Lately and share images](#lately-and-share-images)

## Publish or edit

1. Run `npm run dev` for a live preview. It updates when you save.
2. Add or edit a file:

   | What | Where |
   |---|---|
   | Commentary and interactive pieces | `src/content/writing` |
   | Books and films you wrote about | `src/content/shelf` |
   | Monthly playlists | `src/content/shelf` |
   | Books and films you only want to log | `src/content/shelf.yaml` |

3. If the thinking changed, [save a version](#versions).
4. Run `npm run build`. If something is wrong, it stops and says what.
5. Publish:

   ```
   git add -A
   git commit -m "New piece"
   git push
   ```

Netlify publishes whatever is pushed to `main`. If a build fails there, the current site stays up.

**Everything in those folders is public once pushed**, including sparks, unfinished months and future dates. Comments hidden from the page can still be read on GitHub. Private drafts stay in Obsidian.

## A piece of writing

```yaml
---
title: "Twenty-two"
slug: twenty-two
kind: commentary
status: spark
date: 2026-12-22
summary: "One line."
---
```

| Field | Notes |
|---|---|
| `slug` | The address: `/writing/twenty-two/`. Don't change it once published, or old links break. |
| `kind` | `commentary` or `interactive`. Interactive pieces get an antenna. |
| `status` | `spark`, `working` or `settled`. The title gets bolder as it moves up. |
| `summary` | One line, shown on the site. |
| `description` | Optional. Longer text for search results and link previews. |
| `birthday: true` | Optional. Lights a window. |

A book or film you wrote about goes in `src/content/shelf`. It uses `type: book` or `type: film` instead of `kind`, and also needs `author` and `year`. A film can have a `link`, and then the times after its quotes link to it. Its address is `/shelf/<slug>/`.

## Writing features

These work in pieces, and in the opening and notes of a playlist.

| Write | Get |
|---|---|
| `"a quote" (pg. 193)` | A quote that shows its page number |
| `"a line" (1:42:10)` | A quote that shows its time in a film |
| `==text==` | A highlight |
| `text [^1]`, then `[^1]: note` on its own line | A footnote |
| `$x$` or `$$x$$` | Maths |
| `%%text%%` | A comment that stays off the page |

Only in pieces:

| Write | Get |
|---|---|
| `> [!note] text` | A note to self, in the margin |
| `![[image.png]]` | An image from anywhere in `public/assets/images` |
| `![What it shows](/assets/images/commentary/image.png)` | The same, by its address |
| `_A caption_` on the line under an image | A caption |

## Versions

A version is a saved copy of a piece. The History panel shows what changed between them, and appears once a piece has two. Playlists don't have versions.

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
- **Update `status` before saving**, because each version remembers how sure you were.
- **Leave `changelog` and `versions/` alone.** The command writes both, and the build fails if they don't match.

## A monthly playlist

### Through the month

1. **On the first**, run `npm run month`. A dashed sleeve appears on the Shelf.
2. **When you add a song on Spotify**, add `## Title — Artist` to the file, in the same order.
3. **When a line or moment hits you**, write it under the song:
   - For a lyric, paste just that part, wrap the line in `==…==`, and write the note on the next line starting with `>`. Add `@1:10` after the line if you want the time.
   - For a moment with no words, write `@2:15` and the note.
   - For the whole song, write the note straight under the title. It needs no time.
4. **At the end**, name it, write the opening and add the cover and `spotify:`. Then set `status: settled` and publish.

The page is at `/shelf/2026-12/`. The address is the month, so naming it or renaming the file never breaks a link.

### The file

```md
---
title: Now-vember
type: playlist
month: 2026-11
status: working
cover: ./covers/2026-11.jpg
coverAlt: A cat on a stone wall
spotify: https://open.spotify.com/playlist/...
---

The opening, in normal markdown.

## Promise — Ben Howard
length: 6:24

> Something about the whole song.

@2:15
> A note on a moment.

## Shenandoah — Traditional
length: 3:42
genius: https://genius.com/...

[Verse 1]
==Oh Shenandoah, I long to see you== @0:09
> A note on this line.

Away, you rolling river
(6 more lines)
```

| Part | Notes |
|---|---|
| `cover` | Optional. Put the picture in `src/content/shelf/covers`. Without one, the sleeve shows a drawn record. |
| `coverAlt` | Optional. What the picture shows, for people who can't see it. |
| `length` | Optional. Places notes along the song's timeline. |
| `genius` | Optional. Links to the full lyrics. |
| `[Verse 1]` | A label for part of the song. |
| `(6 more lines)` | Lyrics you left out. Shows as that count with a dashed line after it. |
| Several `==…==` lines in a row | Share the one note under them. |
| `>` straight under the title | About the whole song. Shows as text before the lyrics or timeline. |
| `>` under a time or a marked line | The note for it. Any note can run to several lines and paragraphs. |

A song with nothing under it says "No notes on this one. Just listen." If something is mistyped, the page and the build show the line number and how to fix it.

### Lyrics

`LYRICS_MODE` in `src/config.ts` is set to `excerpt`. The page carries only the lines with a note and one line either side. The rest are counted ("6 more lines") and never reach the page.

- **Paste only the part you are writing about.** The whole file goes to GitHub, hidden lines included. Write `(6 more lines)` in place of the rest.
- **Go easy on notes in one song.** One on every second or third line would show all of its lyrics.

## Books and films

The Shelf runs from oldest to newest.

| On the Shelf | Meaning |
|---|---|
| Solid spine | Finished, with something written |
| Dashed spine or sleeve | Still going |
| Outlined spine | Finished, but nothing written |
| Square sleeve | A month's playlist |

To log something without writing about it, add it to `src/content/shelf.yaml`:

```yaml
- id: arrival
  kind: film
  title: Arrival
  by: Denis Villeneuve
  year: 2016
  finished: 2026-05-02
```

To write about it later, delete its entry there and make a file in `src/content/shelf`, such as `2026-05-02-arrival.md`. Its `date` is the day you finished it, which keeps its place on the Shelf:

```yaml
---
title: Arrival
type: film
slug: arrival
author: Denis Villeneuve
year: 2016
status: spark
date: 2026-05-02
summary: "One line."
---
```

If that leaves `shelf.yaml` with no entries, put `[]` on its last line, or the build fails.

## Lately and share images

**Lately**, on the home page, picks up new and updated pieces and playlists by itself. For papers, notebooks and demos on the subdomains, add an entry to `src/content/elsewhere.yaml`.

**Share images** are made during the build. An interactive piece gets the skyline, unless it has a drawing in `src/og/figures.ts`.
