/**
 * Reads a playlist file. The writing rules are in docs/WORKFLOW.md and in
 * tests/playlist.test.mjs. Anything unclear stops the build with the file and line number,
 * so a mistake never shows up quietly on the page.
 */
import type { LyricsMode } from '../config.ts'

export interface Note {
  /** Its place within the song, from 1. */
  n: number
  /** Seconds into the song. */
  at?: number
  markdown: string
}
export type Row =
  | { kind: 'section'; text: string }
  | { kind: 'line'; text: string; note?: number }
  /** A timed note written among the lyrics, with no line of its own. */
  | { kind: 'moment'; note: number }
  | { kind: 'break' }
  /** Lines left out of the file itself, written "(6 more lines)". */
  | { kind: 'more'; count: number }

export interface Track {
  /** Its place on the playlist, from 1. Titles can repeat, so nothing else identifies a song. */
  n: number
  title: string
  artist: string
  length?: number
  genius?: string
  /** Markdown about the whole song, written straight under its heading. */
  about?: string
  rows: Row[]
  notes: Note[]
  view: 'sheet' | 'timeline' | 'none'
}
export interface Playlist { intro: string; tracks: Track[] }

const SEPARATORS = [' — ', ' | ', ' - ']
const isBlank = (s: string) => !s.trim()

/** Seconds, from m:ss or h:mm:ss. */
function seconds(s: string) {
  const m = /^(?:(\d+):([0-5]\d)|(\d+)):([0-5]\d)$/.exec(s)
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? m[3]) * 60 + Number(m[4]) : undefined
}

export function parsePlaylist(source: string, file: string): Playlist {
  const fail = (line: number, message: string): never => { throw new Error(`${file}:${line}: ${message}`) }

  let text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  // Front matter and private comments become empty lines, so line numbers still match the file.
  const blank = (s: string) => s.replace(/[^\n]/g, '')
  text = text.replace(/^---\n[\s\S]*?\n---(?=\n|$)/, blank)
  // One that runs into another comment, or a %% that runs past its paragraph, was left open.
  text = text.replace(/<!--(?:(?!<!--)[\s\S])*?-->|%%(?:(?!\n[ \t]*\n)[\s\S])*?%%/g, blank)
  const lines = text.split('\n')
  const unclosed = lines.findIndex((l) => /<!--|%%/.test(l))
  if (unclosed >= 0) fail(unclosed + 1, 'This comment is never closed, so it would be published.')

  let first = lines.findIndex((l) => l.startsWith('##') && !l.startsWith('###'))
  if (first < 0) first = lines.length
  const tracks: Track[] = []
  let track: Track | undefined
  /** Marked lines, or a time on its own, still waiting for their note. */
  let waiting: { line: number; rows: { note?: number }[]; at?: number; kind: 'words' | 'time' } | undefined
  let note: Note | undefined
  let noteGap = false
  let gap = false

  const noteMissing = () => {
    if (waiting) fail(waiting.line, waiting.kind === 'words'
      ? 'This ==marked line== has no note after it. Add one on the next line, starting with ">".'
      : 'This time has no note after it. Add one on the next line, starting with ">".')
  }
  const time = (s: string, line: number) => {
    const at = s.startsWith('@') ? seconds(s.slice(1)) : undefined
    if (at === undefined) return fail(line, `"${s}" isn't a time. Write it like @2:15, with nothing after it.`)
    if (track!.length && at > track!.length) fail(line, `${s} is after the song ends.`)
    return at
  }
  const addRow = (row: Row) => {
    const rows = track!.rows
    if (rows.length && (gap || row.kind === 'section')) rows.push({ kind: 'break' })
    gap = false
    note = undefined
    rows.push(row)
    return row
  }

  for (let i = first; i < lines.length; i++) {
    const line = i + 1
    const s = lines[i]!.trim()

    if (/^#+(\s|$)|^##/.test(s)) {
      noteMissing()
      if (!s.startsWith('## ') && s !== '##') fail(line, s.startsWith('###') || s.startsWith('# ')
        ? 'Only songs get a heading here, written "## Title — Artist". For a part of a song, write [Verse 1].'
        : 'Leave a space after ##.')
      const heading = s.slice(2)
      const sep = SEPARATORS.find((x) => heading.includes(x)) ?? fail(line, 'Write songs as "## Title — Artist".')
      const cut = heading.lastIndexOf(sep)
      const [title, artist] = [heading.slice(0, cut).trim(), heading.slice(cut + sep.length).trim()]
      if (!title || !artist) fail(line, 'Write songs as "## Title — Artist".')
      track = { n: tracks.length + 1, title, artist, rows: [], notes: [], view: 'none' }
      tracks.push(track)
      note = undefined
      gap = false
      continue
    }

    if (!s) {
      // An empty line around a note is only spacing. Between lyrics it is a gap in the song.
      if (note) noteGap = true
      else if (!waiting && (track!.rows.length || track!.about)) gap = true
      continue
    }

    if (s.startsWith('>')) {
      const words = s.slice(1).trim()
      if (waiting) {
        if (!words) continue
        note = { n: track!.notes.length + 1, at: waiting.at, markdown: words }
        track!.notes.push(note)
        for (const row of waiting.rows) row.note = note.n
        waiting = undefined
      } else if (note) {
        note.markdown += (noteGap ? '\n\n' : '\n') + words
      } else if (!track!.rows.length) {
        if (words || track!.about) track!.about = track!.about ? track!.about + (noteGap || gap ? '\n\n' : '\n') + words : words
        gap = false
      } else {
        fail(line, 'This note has nothing above it to belong to. Put it under a ==marked line== or a time like @2:15, or straight under the song\'s title.')
      }
      noteGap = false
      continue
    }

    const meta = /^(length|genius):\s*(.*)$/i.exec(s)
    if (meta && (!track!.rows.length && !waiting || /^(\d[\d:.]*|https?:.*)$/.test(meta[2]!))) {
      const key = meta[1]!.toLowerCase() as 'length' | 'genius'
      const value = meta[2]!
      if (track!.rows.length || waiting) fail(line, `Put "${key}:" straight under the song's heading.`)
      if (track![key] !== undefined) fail(line, `"${key}:" is here twice.`)
      if (key === 'length') track!.length = seconds(value) || fail(line, 'Write the length like "length: 3:42".')
      else track!.genius = /^https?:\/\/\S+$/.test(value) ? value : fail(line, 'Write "genius:" with a full address, starting https://.')
      continue
    }

    if (s.includes('==')) {
      const m = /^==((?:(?!==).)+)==\s*(.*)$/.exec(s)
      if (!m || isBlank(m[1]!) || (m[2] && !m[2].startsWith('@'))) {
        return fail(line, 'Put == around the whole line, like ==these words==. A time can go after it, like @2:15.')
      }
      const words = m[1]!.trim()
      if (/@\s*\d[\d:.]*$/.test(words)) fail(line, 'Put the time after the closing ==.')
      const at = m[2] ? time(m[2], line) : undefined
      // Lines marked one after another share a note.
      const joins = waiting?.kind === 'words' && lines[i - 1]!.trim() !== ''
      if (!joins) noteMissing()
      const row = addRow({ kind: 'line', text: words }) as { note?: number }
      if (!joins) waiting = { line, rows: [], kind: 'words' }
      if (at !== undefined && waiting!.at !== undefined) fail(line, 'These lines share a note, so it can\'t have two times.')
      waiting!.at ??= at
      waiting!.rows.push(row)
      continue
    }

    noteMissing()

    if (s === '@' || /^@\s*\d/.test(s)) {
      const at = time(s, line)
      const row = addRow({ kind: 'moment', note: 0 })
      waiting = { line, rows: [row as { note: number }], at, kind: 'time' }
      continue
    }

    const label = /^\[([^\]]+)\]$/.exec(s)
    if (label) { addRow({ kind: 'section', text: label[1]!.trim() }); continue }

    const more = /^\(\s*(\d+)\s+more\s+lines?\s*\)$/i.exec(s)
    if (more) {
      const count = Number(more[1]) || fail(line, 'Say how many lines are left out, like "(6 more lines)".')
      addRow({ kind: 'more', count })
      continue
    }

    const end = /\s(@\s*\d[\d:.]*)$/.exec(s)
    if (end) {
      time(end[1]!, line)
      fail(line, 'A time only works on a line with a note. Put == around the words, and a note under them.')
    }
    addRow({ kind: 'line', text: s })
  }
  noteMissing()

  for (const t of tracks) {
    // Spacing at the end of a song, or labels around a timeline, mean nothing.
    if (t.rows.some((r) => r.kind === 'line' || r.kind === 'more')) t.view = 'sheet'
    else if (t.notes.length) t.view = 'timeline'
  }
  return { intro: lines.slice(0, first).join('\n').trim(), tracks }
}

/** Titles and lyrics are plain text, so their quotes are curled here, as markdown does for the rest. */
export const curl = (s: string) =>
  s.replace(/(^|[\s([{—-])"/g, '$1“').replaceAll('"', '”').replaceAll("'", '’')

/** The rows that may go on the page. In excerpt mode, hidden lines are counted and dropped. */
export function visibleRows(track: Track, mode: LyricsMode): Row[] {
  if (mode === 'full') return track.rows
  const lyrics = track.rows.filter((r) => r.kind === 'line' || r.kind === 'more')
  const keep = new Set<Row>()
  lyrics.forEach((r, i) => {
    if (r.kind === 'line' && r.note) for (const near of [lyrics[i - 1], r, lyrics[i + 1]]) if (near?.kind === 'line') keep.add(near)
  })

  const out: Row[] = []
  let hidden = 0
  const flush = () => { if (hidden) out.push({ kind: 'more', count: hidden }); hidden = 0 }
  track.rows.forEach((r, i) => {
    if (r.kind === 'line' && !keep.has(r)) { hidden++; return }
    if (r.kind === 'more') { hidden += r.count; return }
    if (r.kind === 'section' || r.kind === 'break') {
      // Only worth showing when something under it shows, before the next label or gap.
      const from = r.kind === 'break' && track.rows[i + 1]?.kind === 'section' ? i + 2 : i + 1
      const next = track.rows.slice(from)
      const stop = next.findIndex((x) => x.kind === 'section' || (r.kind === 'break' && x.kind === 'break'))
      const under = stop < 0 ? next : next.slice(0, stop)
      if (!under.some((x) => x.kind === 'moment' || keep.has(x))) return
      if (r.kind === 'break' && !out.length && !hidden) return
      // A gap with hidden lines after it is part of the same "more lines" row.
      const after = track.rows[i + 1]
      if (r.kind === 'break' && (after?.kind === 'more' || after?.kind === 'line' && !keep.has(after))) return
    }
    flush()
    out.push(r)
  })
  flush()
  return out
}
