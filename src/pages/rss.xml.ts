import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { allPieces, pieceUrl } from '../lib/pieces'

export async function GET(context: APIContext) {
  return rss({
    title: "Daniel's Dossier",
    description: 'An archive. Daniel Eta.',
    site: context.site!,
    items: (await allPieces()).map((p) => ({
      title: p.data.title,
      link: pieceUrl(p),
      pubDate: p.data.date,
      description: p.data.summary,
    })),
  })
}
