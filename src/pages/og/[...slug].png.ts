import type { APIContext, GetStaticPaths } from 'astro'
import { allPieces, type Piece, type Writing } from '../../lib/pieces'
import { allPlaylists, type PlaylistEntry } from '../../lib/playlists'
import { hasOwnImage, imageSlug } from '../../lib/share'
import { homeImage, pieceImage, playlistImage } from '../../og/render'

export const getStaticPaths = (async () => {
  const pieces = await allPieces()
  const writing = pieces.filter((p) => p.collection === 'writing')
  return [
    { params: { slug: 'home' }, props: {} },
    ...pieces.filter(hasOwnImage).map((piece) => ({ params: { slug: imageSlug(piece) }, props: { piece, writing } })),
    ...(await allPlaylists()).map((playlist) => ({ params: { slug: `shelf/${playlist.data.month}` }, props: { playlist } })),
  ]
}) satisfies GetStaticPaths

export async function GET({ props }: APIContext<{ piece?: Piece; writing?: Writing[]; playlist?: PlaylistEntry }>) {
  const image = props.piece ? await pieceImage(props.piece, props.writing!)
    : props.playlist ? await playlistImage(props.playlist)
    : await homeImage()
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png' } })
}
