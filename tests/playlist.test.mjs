import assert from 'node:assert/strict'
import test from 'node:test'
import { curl, parsePlaylist, visibleRows } from '../src/lib/playlist.ts'

const FILE = 'src/content/shelf/2026-11.md'
const HEAD = '---\ntitle: X\n---\n' // three lines, so the body starts on line 4
const parse = (body) => parsePlaylist(HEAD + body, FILE)
const track = (body) => parse('## Song — Artist\n' + body).tracks[0] // the body starts on line 5
const lines = (rows) => rows.map((r) => ({ section: `[${r.text}]`, line: r.note ? `=${r.text}` : r.text, moment: `@${r.note}`, break: '', more: `(${r.count})` })[r.kind])
const fails = (body, line, message) =>
  assert.throws(() => parse(body), (e) => {
    assert.ok(e.message.startsWith(`${FILE}:${line}: `), e.message)
    assert.match(e.message, message)
    return true
  })

/* ---- The example in ROUND-4.md ---- */

const EXAMPLE = `---
title: Now-vember
type: playlist
month: 2026-11
status: settled            # working while the month is still going
---

The month the cats on campus finally found the warm walls.

## Shenandoah — Traditional
length: 3:42

[Verse 1]
==Oh Shenandoah, I long to see you== @0:09
> It opens by naming what it misses.

==Away, you rolling river==
> The answer comes from everyone else.

Oh Shenandoah, I long to see you
Away, I'm bound away

## Gymnopédie No. 1 — Erik Satie
length: 3:24

@0:03
> Two chords rocking before the tune arrives.

@1:58
> The melody comes back slightly changed.

## In My Mind — BNXN fka Buju
`

test('the example from ROUND-4.md', () => {
  const { intro, tracks } = parsePlaylist(EXAMPLE, FILE)
  assert.equal(intro, 'The month the cats on campus finally found the warm walls.')
  assert.deepEqual(tracks.map((t) => [t.n, t.title, t.artist, t.length, t.view, t.notes.length]), [
    [1, 'Shenandoah', 'Traditional', 222, 'sheet', 2],
    [2, 'Gymnopédie No. 1', 'Erik Satie', 204, 'timeline', 2],
    [3, 'In My Mind', 'BNXN fka Buju', undefined, 'none', 0],
  ])
  assert.deepEqual(tracks[0].notes, [
    { n: 1, at: 9, markdown: 'It opens by naming what it misses.' },
    { n: 2, at: undefined, markdown: 'The answer comes from everyone else.' },
  ])
  assert.deepEqual(lines(tracks[0].rows), ['[Verse 1]', '=Oh Shenandoah, I long to see you', '=Away, you rolling river', 'Oh Shenandoah, I long to see you', "Away, I'm bound away"])
  assert.deepEqual(tracks[1].notes.map((n) => n.at), [3, 118])
})

/* ---- The opening note and tracks ---- */

test('everything before the first ## is the opening note, kept as markdown', () => {
  assert.equal(parse('One *two*.\n\n> a quote\n\n### small\n\n## A — B').intro, 'One *two*.\n\n> a quote\n\n### small')
  assert.equal(parse('## A — B').intro, '')
  assert.deepEqual(parse('Only an opening.').tracks, [])
})
test('comments are private and keep line numbers right', () => {
  const p = parse('<!-- Draft\nopening -->\nHello.\n## A — B\n<!-- fix later -->\n%% me %%\nA line')
  assert.equal(p.intro, 'Hello.')
  assert.deepEqual(lines(p.tracks[0].rows), ['A line'])
  fails('<!-- a\nb -->\n## A — B\n[x]\n> note', 8, /nothing above it/)
  fails('Hi\n<!-- never closed\n## A — B', 5, /comment is never closed/)
  fails('Hi\n## A — B\n%% never closed', 6, /comment is never closed/)
})
test('error: a comment that would swallow what follows it', () => {
  fails('## A — B\n<!-- open\nA line\n<!-- closed -->', 5, /comment is never closed/)
  fails('## A — B\n100%% sure\n\nA line\n\n%% me %%', 5, /comment is never closed/)
  // Hiding a whole song on purpose still works.
  assert.deepEqual(parse('## A — B\n<!--\n## C — D\n\nA line\n-->\n## E — F').tracks.map((t) => t.title), ['A', 'E'])
})
test('all three separators, and dashes inside a title', () => {
  const names = (h) => { const [t] = parse(`## ${h}`).tracks; return [t.title, t.artist] }
  assert.deepEqual(names('Flume — Bon Iver'), ['Flume', 'Bon Iver'])
  assert.deepEqual(names('Flume - Bon Iver'), ['Flume', 'Bon Iver'])
  assert.deepEqual(names('Flume | Bon Iver'), ['Flume', 'Bon Iver'])
  assert.deepEqual(names('Flume - Live — Bon Iver'), ['Flume - Live', 'Bon Iver'])
  assert.deepEqual(names('Flume - Live - Bon Iver'), ['Flume - Live', 'Bon Iver'])
  assert.deepEqual(names('complex (demo) — Katie Gregson-MacLeod'), ['complex (demo)', 'Katie Gregson-MacLeod'])
})
test('songs keep their order, and repeated titles stay separate', () => {
  const { tracks } = parse('## Older — Sasha Alex Sloan\n## Older — Lizzy McAlpine\n@0:10\n> Hers.\n## Older — Ben Platt')
  assert.deepEqual(tracks.map((t) => [t.n, t.artist, t.notes.length]), [[1, 'Sasha Alex Sloan', 0], [2, 'Lizzy McAlpine', 1], [3, 'Ben Platt', 0]])
})
test('length and genius under a heading, in either order', () => {
  const t = track('genius: https://genius.com/x\nlength: 1:02:03\n\nA line')
  assert.deepEqual([t.length, t.genius, lines(t.rows)], [3723, 'https://genius.com/x', ['A line']])
})
test('a song with nothing under it', () => {
  assert.deepEqual([track('').view, track('length: 3:00\n').view], ['none', 'none'])
})

test('a note straight under the heading is about the whole song', () => {
  const t = track('length: 3:00\n\n> Slow and *heavy*,\n> all of it.\n>\n> Twice.\n\n@0:10\n> n')
  assert.equal(t.about, 'Slow and *heavy*,\nall of it.\n\nTwice.')
  assert.deepEqual(t.notes, [{ n: 1, at: 10, markdown: 'n' }])
  const only = track('> Just this.')
  assert.deepEqual([only.about, only.view, only.notes], ['Just this.', 'none', []])
  assert.deepEqual([track('> About.\nA line').view, track('A line').about], ['sheet', undefined])
  // Each song has its own.
  assert.deepEqual(parse('## A — B\n> one\n## C — D').tracks.map((x) => x.about), ['one', undefined])
})

/* ---- Lyrics ---- */

test('section labels', () => {
  assert.deepEqual(lines(track('[Verse 1]\nOne\n[Chorus]\nTwo').rows), ['[Verse 1]', 'One', '', '[Chorus]', 'Two'])
})
test('an empty line between lyrics is a gap, but one after a note is not', () => {
  assert.deepEqual(lines(track('One\n\n\nTwo\n\n==Three==\n> n\n\nFour\n').rows), ['One', '', 'Two', '', '=Three', 'Four'])
})
test('one note can cover several lines', () => {
  const t = track('==One== @0:05\n==Two==\n> Both.\n==Three==\n> Alone.')
  assert.deepEqual(t.rows.map((r) => [r.text, r.note]), [['One', 1], ['Two', 1], ['Three', 2]])
  assert.deepEqual(t.notes.map((n) => [n.at, n.markdown]), [[5, 'Both.'], [undefined, 'Alone.']])
})
test('a note can run to several paragraphs, with links and italics', () => {
  const [n] = track('==One==\n\n> First, *softly*.\n> Same paragraph.\n>\n> Second [link](/x).\n\n> Third.').notes
  assert.equal(n.markdown, 'First, *softly*.\nSame paragraph.\n\nSecond [link](/x).\n\nThird.')
})
test('an @ in the words themselves is left alone', () => {
  assert.deepEqual(lines(track('Meet me @ the corner\nText me @home').rows), ['Meet me @ the corner', 'Text me @home'])
})
test('Windows line endings', () => {
  assert.deepEqual(parsePlaylist(EXAMPLE.replaceAll('\n', '\r\n'), FILE), parsePlaylist(EXAMPLE, FILE))
})

/* ---- Which view ---- */

test('only @ notes makes a timeline; any lyric makes a sheet', () => {
  assert.equal(track('@0:10\n> n').view, 'timeline')
  const both = track('A line\n@0:10\n> n\nB line')
  assert.equal(both.view, 'sheet')
  assert.deepEqual(lines(both.rows), ['A line', '@1', 'B line'])
})

/* ---- LYRICS_MODE ---- */

const SONG = track(`[Verse 1]
one
two
==three==
> n
four
five
[Verse 2]
six
seven
[Chorus]
eight
==nine==
==ten==
> n
eleven
twelve`)

test('excerpt keeps noted lines and one line either side, and counts the rest', () => {
  assert.deepEqual(lines(visibleRows(SONG, 'excerpt')),
    ['[Verse 1]', '(1)', 'two', '=three', 'four', '(3)', '', '[Chorus]', 'eight', '=nine', '=ten', 'eleven', '(1)'])
})
test('excerpt never hands over a hidden line', () => {
  const out = JSON.stringify(visibleRows(SONG, 'excerpt'))
  for (const hidden of ['one', 'five', 'six', 'seven', 'twelve']) assert.ok(!out.includes(`"${hidden}"`), hidden)
})
test('excerpt counts hidden lines either side of a gap together', () => {
  const t = track('a\nb\n\nc\nd\n==e==\n> n\nf\ng\n\nh\ni\n==j==\n> n\n\n\nk\n\nl')
  assert.deepEqual(lines(visibleRows(t, 'excerpt')), ['(3)', 'd', '=e', 'f', '(2)', 'i', '=j', 'k', '(1)'])
})
test('(6 more lines) stands in for lyrics left out of the file', () => {
  const pasted = track('a\nb\n\nc\nd\n==e==\n> n\nf\ng\n\nh')
  const written = track('(3 more lines)\nd\n==e==\n> n\nf\n(2 more lines)')
  assert.deepEqual(visibleRows(written, 'excerpt'), visibleRows(pasted, 'excerpt'))
  assert.deepEqual(lines(visibleRows(written, 'full')), ['(3)', 'd', '=e', 'f', '(2)'])
})
test('(6 more lines) adds up with hidden lines, and never joins lines across it', () => {
  assert.deepEqual(lines(visibleRows(track('(1 more line)\n\na\n(2 more lines)\n==b==\n> n\n\n( 4 More Lines )\nc'), 'excerpt')), ['(4)', '=b', '(5)'])
  assert.equal(track('(12 more lines)').view, 'sheet')
  assert.equal(track('(so many more lines)').rows[0].kind, 'line')
})
test('error: (0 more lines)', () => {
  fails('## A — B\n(0 more lines)', 5, /how many lines/)
  fails('## A — B\n==x==\n(2 more lines)', 5, /no note/)
})
test('quotes and apostrophes are curled', () => {
  assert.equal(curl(`"Musil" in my brain ("Musil" isn't)`), '“Musil” in my brain (“Musil” isn’t)')
})
test('excerpt with no notes shows no lyrics at all', () => {
  assert.deepEqual(visibleRows(track('[Verse]\nOne\n\nTwo'), 'excerpt'), [{ kind: 'more', count: 2 }])
})
test('full keeps every line', () => {
  assert.deepEqual(visibleRows(SONG, 'full'), SONG.rows)
})

/* ---- Build errors named in ROUND-4.md ---- */

test('error: a note with nothing above it', () => {
  fails('## A — B\nplain\n> note', 6, /nothing above it/)
  fails('## A — B\n[Verse]\n> note', 6, /nothing above it/)
  fails('## A — B\n==x==\n> note\n## C — D\nplain\n> note', 9, /nothing above it/)
})
test('error: a marked line with no note after it', () => {
  fails('## A — B\n==x==', 5, /no note/)
  fails('## A — B\n==x==\nplain', 5, /no note/)
  fails('## A — B\n==x==\n\n==y==\n> n', 5, /no note/)
  fails('## A — B\n==x==\n==y==\n## C — D', 5, /no note/)
  fails('## A — B\n==x==\n>\n', 5, /no note/)
})
test('error: a malformed time', () => {
  for (const bad of ['@9', '@0:9', '@0:75', '@1.30', '@ 0:09', '@', '@0:09s', '@1:2:3', '@1:75:00']) {
    fails(`## A — B\n\n${bad}\n> n`, 6, /isn't a time/)
    fails(`## A — B\n\n==x== ${bad}\n> n`, 6, /isn't a time/)
  }
  fails('## A — B\n@2:15 the drop\n> n', 5, /isn't a time/)
  fails('## A — B\nplain @0:9', 5, /isn't a time/)
})

/* ---- Build errors added so nothing goes wrong quietly ---- */

test('error: a time with no note', () => {
  fails('## A — B\n@0:09', 5, /no note/)
  fails('## A — B\n@0:09\n@0:20\n> n', 5, /no note/)
  fails('## A — B\nplain @0:09\n', 5, /only works on a line/)
})
test('error: a time past the end of the song', () => {
  fails('## A — B\nlength: 3:00\n@3:01\n> n', 6, /after the song ends/)
  assert.equal(track('length: 3:00\n@3:00\n> n').notes[0].at, 180)
})
test('error: == around part of a line, or the time inside it', () => {
  fails('## A — B\nsome ==words== here', 5, /whole line/)
  fails('## A — B\n==words== here\n> n', 5, /whole line/)
  fails('## A — B\n==never closed\n> n', 5, /whole line/)
  fails('## A — B\n==== \n> n', 5, /whole line/)
  fails('## A — B\n==words @0:09==\n> n', 5, /after the closing ==/)
})
test('error: two times for one note', () => {
  fails('## A — B\n==x== @0:01\n==y== @0:05\n> n', 6, /two times/)
})
test('error: headings', () => {
  fails('## Flume', 4, /Title — Artist/)
  fails('##  — Bon Iver', 4, /Title — Artist/)
  fails('## Flume-Bon Iver', 4, /Title — Artist/)
  fails('Hi\n##Flume — Bon Iver', 5, /space after ##/)
  fails('## A — B\n### Verse', 5, /\[Verse 1\]/)
})
test('error: length and genius', () => {
  for (const bad of ['', '3.42', '3:4', '0:00', 'long']) fails(`## A — B\nlength: ${bad}`, 5, /length/)
  for (const bad of ['', 'genius.com/x', 'javascript:alert(1)']) fails(`## A — B\ngenius: ${bad}`, 5, /genius/)
  fails('## A — B\nlength: 3:00\nlength: 3:01', 6, /twice/)
  fails('## A — B\nA line\nlength: 3:00', 6, /straight under/)
})
