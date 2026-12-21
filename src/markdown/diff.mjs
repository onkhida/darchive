/** Compares two rendered versions word by word and returns HTML with <ins> and <del>. */
import { diffArrays } from 'diff'
import { fromHtml } from 'hast-util-from-html'
import { toHtml } from 'hast-util-to-html'

const h = (tagName, children, properties = {}) => ({ type: 'element', tagName, properties, children })
const t = (value) => ({ type: 'text', value })
// Page labels, margin copies of footnotes and rendered maths aren't words Daniel wrote.
const SKIP = ['cite-label', 'footnote', 'katex']
const skipped = (n) => n.properties?.className?.some?.((c) => SKIP.includes(c)) || (n.properties && ('dataFootnoteBackref' in n.properties || 'dataFootnoteRef' in n.properties)) || n.properties?.id === 'footnote-label'

function textNodes(node, out = []) {
  if (node.type === 'text') out.push(node)
  else if (!skipped(node)) node.children?.forEach((c) => textNodes(c, out))
  return out
}
const tokens = (s) => s.match(/\s*\S+\s*|\s+/g) ?? []
const words = (list) => list.filter((w) => /[\p{L}\p{N}]/u.test(w)).length
const textOf = (n) => textNodes(n).map((x) => x.value).join('')
const blocks = (html) => fromHtml(html, { fragment: true }).children
  .flatMap((n) => (n.tagName === 'section' ? n.children : [n]))
  .filter((n) => n.type === 'element')

export const countWords = (html) => blocks(html).reduce((sum, b) => sum + words(tokens(textOf(b))), 0)

export function diffHtml(before, after) {
  const stats = { added: 0, removed: 0 }
  const a = blocks(before).map((node) => ({ node, key: node.tagName + textOf(node) }))
  const b = blocks(after).map((node) => ({ node, key: node.tagName + textOf(node) }))
  const parts = diffArrays(a, b, { comparator: (x, y) => x.key === y.key })
  const out = []
  let cut = []
  for (const part of parts) {
    if (part.removed) { cut.push(...part.value); continue }
    if (!part.added) {
      out.push(...cut.map((x) => whole(x.node, 'del', stats)), ...part.value.map((x) => x.node))
      cut = []
      continue
    }
    for (const x of part.value) {
      const match = cut.findIndex((c) => c.node.tagName === x.node.tagName && similar(textOf(c.node), textOf(x.node)))
      if (match < 0) { out.push(whole(x.node, 'ins', stats)); continue }
      out.push(...cut.splice(0, match).map((c) => whole(c.node, 'del', stats)))
      out.push(within(cut.shift().node, x.node, stats))
    }
    // Anything still cut goes after what replaced it.
    out.push(...cut.map((c) => whole(c.node, 'del', stats)))
    cut = []
  }
  out.push(...cut.map((c) => whole(c.node, 'del', stats)))
  return { html: toHtml({ type: 'root', children: out }), ...stats }
}

function similar(x, y) {
  const a = new Set(tokens(x).map((w) => w.trim()))
  const b = new Set(tokens(y).map((w) => w.trim()))
  const both = [...a].filter((w) => b.has(w)).length
  return both / Math.min(a.size, b.size || 1) > 0.4
}

function whole(node, tag, stats) {
  stats[tag === 'ins' ? 'added' : 'removed'] += words(tokens(textOf(node)))
  for (const n of textNodes(node)) if (n.value.trim()) replace(node, n, [h(tag, [t(n.value)])])
  if (tag === 'del') node.properties = { ...node.properties, className: [...(node.properties.className ?? []), 'cut'] }
  return node
}

function within(before, after, stats) {
  const leaves = textNodes(after)
  const next = leaves.flatMap((leaf) => tokens(leaf.value).map((value) => ({ value, leaf })))
  const prev = tokens(textOf(before)).map((value) => ({ value }))
  const made = new Map(leaves.map((l) => [l, []]))
  const push = (leaf, tag, value) => {
    const list = made.get(leaf)
    const last = list.at(-1)
    if (last?.tag === tag) last.value += value
    else list.push({ tag, value })
  }
  let at = leaves[0]
  for (const part of diffArrays(prev, next, { comparator: (x, y) => x.value.trim() === y.value.trim() })) {
    if (part.removed) {
      stats.removed += words(part.value.map((x) => x.value))
      if (at) push(at, 'del', part.value.map((x) => x.value).join(''))
      continue
    }
    if (part.added) stats.added += words(part.value.map((x) => x.value))
    for (const x of part.value) { at = x.leaf; push(at, part.added ? 'ins' : '', x.value) }
  }
  for (const [leaf, list] of made) replace(after, leaf, list.map((x) => (x.tag ? h(x.tag, [t(x.value)]) : t(x.value))))
  return after
}

function replace(root, target, nodes) {
  const i = root.children?.indexOf(target) ?? -1
  if (i >= 0) return void root.children.splice(i, 1, ...nodes)
  root.children?.forEach((c) => replace(c, target, nodes))
}
