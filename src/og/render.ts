import fs from 'node:fs'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import { nameLetters } from '../lib/name'
import { monthYear, newestFirst, wordCount, type Piece } from '../lib/pieces'
import { danfo, packedDoodles } from './drawings'
import { figures } from './figures'

type Style = Record<string, string | number>
type Node = { type: string; props: Record<string, unknown> }
export const el = (type: string, style: Style, children?: unknown, props = {}): Node =>
  ({ type, props: { ...props, style: { boxSizing: 'border-box', ...style }, children } })
const img = (src: string, width: number, height: number, style: Style) =>
  el('img', { position: 'absolute', width, height, ...style }, undefined, { src, width, height })

// Each weight is its own family, because satori only picks between weights in whole hundreds.
const font = (name: string, file: string) =>
  ({ name, weight: 400 as const, style: 'normal' as const, data: fs.readFileSync(path.resolve('src/og/fonts', file)) })
const fonts = [
  font('Instrument Sans', 'instrument-sans-400.ttf'),
  ...[200, 375, 700, 750].map((w) => font(`Hepta ${w}`, `hepta-slab-${w}.ttf`)),
  ...nameLetters.map(({ weight }) => font(`Name ${weight}`, `hepta-slab-name-${weight}.ttf`)),
]

const frame = (children: unknown[]) =>
  el('div', {
    display: 'flex', position: 'relative', width: 1200, height: 630, overflow: 'hidden',
    background: '#fff', color: '#1b1f1e', fontFamily: 'Instrument Sans',
  }, children)
const site = el('div', { position: 'absolute', right: 72, bottom: 28, fontSize: 24, color: '#5a6664' }, 'onkhida.me')

async function png(tree: Node) {
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts })
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng()
}

/* ---- Home and everything else ---- */

export const homeImage = () =>
  png(frame([
    el('div', { display: 'flex', position: 'absolute', left: 72, top: 92, fontSize: 156, lineHeight: 1, letterSpacing: '-0.025em', whiteSpace: 'pre' },
      nameLetters.map((l) => el('span', { fontFamily: `Name ${l.weight}`, whiteSpace: 'pre' }, l.letter))),
    el('div', { position: 'absolute', left: 78, top: 282, fontSize: 30, lineHeight: 1.35, color: '#3c4645' },
      'Commentary, technical pieces and readings, some still unfinished.'),
    img(packedDoodles, 1200, 106, { left: 0, bottom: 84 }),
    site,
  ]))

/* ---- One piece ---- */

const kicker = (p: Piece) => {
  if (p.data.status === 'spark') return 'A spark, still changing'
  if (p.data.status === 'working') return 'A working draft, still changing'
  const kind = { commentary: 'Commentary', reading: 'Reading', technical: p.filePath?.endsWith('.mdx') ? 'Interactive article' : 'Article' }
  return `${kind[p.collection]}, ${monthYear(p.data.date)}`
}

export async function pieceImage(piece: Piece, commentary: Piece[]) {
  const draft = piece.data.status !== 'settled'
  const weight = { spark: 200, working: 375, settled: 750 }[piece.data.status]
  const gap = draft ? 24.56 : 31.84 // from the design: the summary sits this far below a two-line title
  // The design's size, stepped down only for titles too long to clear the danfo.
  for (let size = draft ? 84 : 76; ; size -= 4) {
    let bottom = 0
    const words = el('div', { display: 'flex', flexDirection: 'column', position: 'absolute', left: 72, top: 104, width: 600 }, [
      el('div', { width: 600, fontFamily: `Hepta ${weight}`, fontSize: size, lineHeight: 1.08, letterSpacing: '-0.02em' }, piece.data.title),
      el('div', { width: 600, marginTop: gap, fontSize: 28, lineHeight: 1.35, color: '#3c4645' }, piece.data.summary, { key: 'summary' }),
    ])
    const tree = frame([
      el('div', { position: 'absolute', left: 72, top: 56, fontSize: 26, color: '#5a6664' }, kicker(piece)),
      words,
      ...(piece.collection === 'technical' ? (figures[piece.data.slug]?.() ?? []) : [skyline(piece, commentary)]),
      el('div', { position: 'absolute', left: 0, bottom: 84, width: 1200, height: 2, background: '#6b7775' }),
      img(danfo, 87, 51, { left: 72, bottom: 84 }),
      el('div', { position: 'absolute', left: 72, bottom: 26, fontFamily: 'Hepta 700', fontSize: 26 }, 'Daniel Eta'),
      site,
    ])
    await satori(tree as never, {
      width: 1200, height: 630, fonts,
      onNodeDetected: (n) => { if (n.key === 'summary') bottom = n.top + n.height },
    })
    if (bottom <= 485 || size <= 40) return png(tree)
  }
}

/** Fourteen buildings, with this piece lit. The latest fourteen, or the stretch around an older piece. */
function skyline(piece: Piece, commentary: Piece[]) {
  const all = [...new Set([...commentary, piece])].sort(newestFirst).reverse()
  const at = all.indexOf(piece)
  const last = Math.max(0, all.length - 14)
  const start = at >= last ? last : Math.max(0, at - 7)
  const tallest = Math.max(...all.map(wordCount))
  const height = (p: Piece) => Math.round(Math.max(60, wordCount(p) * Math.min(0.2, 420 / tallest)) * 0.95)
  return el('div', { display: 'flex', position: 'absolute', right: 72, bottom: 86, alignItems: 'flex-end' },
    all.slice(start, start + 14).map((p, i) => {
      const on = p === piece
      const draft = p.data.status !== 'settled'
      const line = draft ? (on ? '2px dashed #0c4a50' : '2px dashed #b9c6c4') : `2px solid ${on ? '#0c4a50' : '#dfe5e4'}`
      const lit = p.collection === 'commentary' && p.data.birthday && !draft
      return el('div', {
        display: 'flex', justifyContent: 'center', width: 22, height: height(p), marginLeft: i ? 6 : 0,
        background: on ? '#0c4a50' : draft ? '#fff' : '#dfe5e4', borderTop: line, borderLeft: line, borderRight: line,
      }, lit ? [el('div', { width: 10, height: 10, marginTop: 8, background: '#f5b81a' })] : [])
    }))
}
