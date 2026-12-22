import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { allPieces, pieceUrl } from '../lib/pieces'
import { allPlaylists, plainIntro, playlistEnd, playlistMonth, playlistName, playlistUrl } from '../lib/playlists'

export async function GET(context: APIContext) {
  const pieces = (await allPieces()).map((p) => ({
    title: p.data.title,
    link: pieceUrl(p),
    pubDate: p.data.date,
    description: p.data.summary,
  }))
  const playlists = (await allPlaylists()).filter((p) => p.data.status === 'settled').map((p) => ({
    title: playlistName(p),
    link: playlistUrl(p),
    pubDate: playlistEnd(p),
    description: plainIntro(p, 200) || `Playlist, ${playlistMonth(p)}.`,
  }))
  return rss({
    title: "Daniel's Dossier",
    description: 'An archive. Daniel Eta.',
    site: context.site!,
    items: [...pieces, ...playlists].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime()),
  })
}
