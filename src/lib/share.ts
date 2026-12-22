import { allPieces, type Piece } from './pieces'
import { playlistVersion, type PlaylistEntry } from './playlists'

/** Writing and anything unfinished get their own image. Finished books and films use Home's. */
export const hasOwnImage = (p: Piece) => p.collection === 'writing' || p.data.status !== 'settled'

export const imageSlug = (p: Piece) => `${p.collection}/${p.data.slug}`

const updated = (p: Piece) => p.data.updated ?? p.data.date
const newest = Math.max(...(await allPieces()).map((p) => updated(p).getTime()))

/** The date changes the address when a piece does, so social sites fetch the new image. */
export function shareImage(piece?: Piece, playlist?: PlaylistEntry) {
  if (playlist) return `/og/shelf/${playlist.data.month}.png?v=${playlistVersion(playlist)}`
  const when = piece ? updated(piece) : new Date(newest)
  const slug = piece && hasOwnImage(piece) ? imageSlug(piece) : 'home'
  return `/og/${slug}.png?v=${when.toISOString().slice(0, 10)}`
}
