import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { createMarkdownProcessor, parseFrontmatter } from '@astrojs/markdown-remark'
import { getCollection } from 'astro:content'
import { markdownOptions } from '../markdown/options.mjs'
import { monthYear, shortMonth, type Shelved } from './pieces'
import { parsePlaylist, type Note, type Track } from './playlist'

export type PlaylistEntry = Shelved & { data: Extract<Shelved['data'], { type: 'playlist' }> }

const isPlaylist = (e: Shelved): e is PlaylistEntry => e.data.type === 'playlist'

/** Oldest first. */
export async function allPlaylists() {
  const all = (await getCollection('shelf')).filter(isPlaylist).sort((a, b) => a.data.month.localeCompare(b.data.month))
  all.forEach((p, i) => {
    if (p.data.month === all[i - 1]?.data.month) throw new Error(`${p.filePath} and ${all[i - 1]!.filePath} are both for ${p.data.month}.`)
  })
  return all
}

export const playlistUrl = (p: PlaylistEntry) => `/shelf/${p.data.month}/`
export const playlistMonth = (p: PlaylistEntry) => monthYear(new Date(`${p.data.month}-01T00:00:00Z`))
/** Its last day, which is when a month's playlist is finished. */
export const playlistEnd = (p: PlaylistEntry) => {
  const [year, month] = p.data.month.split('-').map(Number)
  return new Date(Date.UTC(year!, month!, 0))
}
/** "Nov ’26", for a sleeve. */
export const sleeveMonth = (p: PlaylistEntry) => shortMonth(playlistEnd(p)).replace(/ 20(?=\d\d$)/, ' ’')
/** A month that has no name yet goes by its month. */
export const playlistName = (p: PlaylistEntry) => (p.data.title === 'Untitled' ? playlistMonth(p) : p.data.title)

const processor = await createMarkdownProcessor({ ...markdownOptions, syntaxHighlight: false } as never)
const source = (p: PlaylistEntry) => fs.readFileSync(p.filePath!, 'utf8')

/** Titles and lyrics are plain text, so their apostrophes are curled here, as markdown does for the rest. */
export const curl = (s: string) => s.replaceAll("'", '’')

export type RenderedNote = Note & { html: string }
export type RenderedTrack = Omit<Track, 'notes'> & { aboutHtml?: string; notes: RenderedNote[] }

export async function readPlaylist(p: PlaylistEntry) {
  const { intro, tracks } = parsePlaylist(source(p), p.filePath!)
  const render = async (markdown: string, id: string, where: string) => {
    try {
      const { code } = await processor.render(markdown, { frontmatter: { status: 'settled' } } as never)
      // Every note can have its own footnote 1, so their addresses need to differ.
      return code.replaceAll('user-content-', `${id}-`).replaceAll('footnote-label', `${id}-footnotes`)
    } catch (e) {
      throw new Error(`${p.filePath}: ${where}: ${e instanceof Error ? e.message : e}`)
    }
  }
  return {
    intro: await render(intro, 'intro', 'the opening note'),
    introText: intro,
    tracks: await Promise.all(tracks.map(async (t): Promise<RenderedTrack> => ({
      ...t,
      aboutHtml: t.about && await render(t.about, `t${t.n}`, t.title),
      notes: await Promise.all(t.notes.map(async (n) => ({ ...n, html: await render(n.markdown, `t${t.n}-n${n.n}`, `${t.title}, note ${n.n}`) }))),
    }))),
  }
}

/** The opening note as one plain line, for search results and the share image. */
export function plainIntro(p: PlaylistEntry, most: number) {
  const text = parsePlaylist(source(p), p.filePath!).intro
    .replace(/!\[[^\]]*\]\([^)]*\)|!\[\[[^\]]*\]\]|\[\^[^\]]+\](?::.*)?/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/==|\*|^[>#]+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= most) return curl(text)
  // Stop at the end of a sentence if there is a good one, or else between words.
  const cut = text.slice(0, most + 1)
  const sentence = /^.*[.!?](?=\s)/.exec(cut)?.[0] ?? ''
  return curl(sentence.length > most * 0.4 ? sentence : `${cut.replace(/[\s,.;:]+\S*$/, '')}…`)
}

export function coverPath(p: PlaylistEntry) {
  const cover = parseFrontmatter(source(p)).frontmatter.cover
  return cover ? path.resolve(path.dirname(p.filePath!), cover) : undefined
}

/** Changes whenever the file or its cover does, so social sites fetch the new share image. */
export function playlistVersion(p: PlaylistEntry) {
  const cover = coverPath(p)
  return createHash('sha256').update(source(p)).update(cover ? fs.readFileSync(cover) : '').digest('hex').slice(0, 10)
}

export const time = (s: number) => {
  const [h, m, r] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, String(s % 60).padStart(2, '0')]
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** Where each timeline marker goes, in pixels. Moments close together are nudged apart so both can be pressed. */
export function timeline(track: RenderedTrack) {
  const apart = 38
  const { notes } = track
  const height = Math.max(340, notes.length * apart + 40)
  // With no length to go by, or a note with no time, space them evenly.
  const even = !track.length || notes.some((n) => n.at === undefined)
  const marks = notes
    .map((n, i) => ({ n: n.n, at: n.at, top: even ? ((i + 1) / (notes.length + 1)) * height : (n.at! / track.length!) * height }))
  const order = even ? marks : marks.toSorted((a, b) => a.top - b.top)
  order.forEach((m, i) => { m.top = Math.max(m.top, i ? order[i - 1]!.top + apart : 0) })
  order.toReversed().forEach((m, i, all) => { m.top = Math.min(m.top, i ? all[i - 1]!.top - apart : height) })
  return { height, marks: marks.map((m) => ({ ...m, top: Math.round(m.top) })) }
}
