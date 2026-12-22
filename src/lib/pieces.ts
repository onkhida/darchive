import { getCollection, type CollectionEntry } from 'astro:content'

export type Writing = CollectionEntry<'writing'>
export type Shelved = CollectionEntry<'shelf'>
/** A book or film on the shelf. Playlists have their own kind of page. */
export type Reading = Shelved & { data: Extract<Shelved['data'], { type: 'book' | 'film' }> }
export type Piece = Writing | Reading

/** How sure Daniel is shows in the title. Always derived from status. */
export const titleWeight = { spark: 250, working: 375, settled: 725 } as const

export const pieceUrl = (p: Piece) => `/${p.collection}/${p.data.slug}/`

export const newestFirst = (a: Piece, b: Piece) =>
  b.data.date.getTime() - a.data.date.getTime() || a.data.title.localeCompare(b.data.title)

export const isReading = (e: Shelved): e is Reading => e.data.type !== 'playlist'
export const allReadings = async () => (await getCollection('shelf')).filter(isReading)

export async function allPieces(): Promise<Piece[]> {
  return [...(await getCollection('writing')), ...(await allReadings())].sort(newestFirst)
}

// Front matter dates are midnight UTC, so format them in UTC too.
export const monthYear = (d: Date) =>
  d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const shortMonth = (d: Date) =>
  d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }).replace('Sept', 'Sep')

/** Words in the piece itself: no footnotes, imports or markup. */
export const wordCount = (p: Piece) =>
  (p.body ?? '')
    .replace(/^(import .*|\[\^\d+\]:.*)$/gm, '')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length
