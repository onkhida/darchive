import type { APIContext, GetStaticPaths } from 'astro'
import { allPieces, type Piece } from '../../lib/pieces'
import { hasOwnImage, imageSlug } from '../../lib/share'
import { homeImage, pieceImage } from '../../og/render'

export const getStaticPaths = (async () => {
  const pieces = await allPieces()
  const commentary = pieces.filter((p) => p.collection === 'commentary')
  return [
    { params: { slug: 'home' }, props: {} },
    ...pieces.filter(hasOwnImage).map((piece) => ({ params: { slug: imageSlug(piece) }, props: { piece, commentary } })),
  ]
}) satisfies GetStaticPaths

export async function GET({ props }: APIContext<{ piece?: Piece; commentary?: Piece[] }>) {
  const image = props.piece ? await pieceImage(props.piece, props.commentary!) : await homeImage()
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png' } })
}
