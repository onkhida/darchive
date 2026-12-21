import { allPieces, type Piece } from './pieces'

/** Commentary, technical pieces and anything unfinished get their own image. Finished readings use Home's. */
export const hasOwnImage = (p: Piece) => p.collection !== 'reading' || p.data.status !== 'settled'

export const imageSlug = (p: Piece) => `${p.collection}/${p.data.slug}`

const updated = (p: Piece) => p.data.updated ?? p.data.date
const newest = Math.max(...(await allPieces()).map((p) => updated(p).getTime()))

/** The date changes the address when a piece does, so social sites fetch the new image. */
export function shareImage(piece?: Piece) {
  const when = piece ? updated(piece) : new Date(newest)
  const slug = piece && hasOwnImage(piece) ? imageSlug(piece) : 'home'
  return `/og/${slug}.png?v=${when.toISOString().slice(0, 10)}`
}
