/**
 * Turns the way Daniel already writes in Obsidian into features on the site:
 *
 *   "a quote" (pg. 193)      a dotted-underline quote that shows its page
 *   "a line" (1:42:10)       the same, with the time in a film or series
 *   ==text==                 a highlight
 *   > [!note] text           a note to himself, set in the margin
 *   ![[image.png]]           an image from public/assets/images
 *   %%text%%                 a private comment, removed (as Obsidian does)
 *   $$x$$ on its own line    a centred equation, like Obsidian shows it
 */
import fs from 'node:fs'
import path from 'node:path'
import { visit } from 'unist-util-visit'

const IMAGES = path.resolve('public/assets/images')
const text = (value) => ({ type: 'text', value })
const el = (type, hName, hProperties, children) => ({ type, data: { hName, hProperties }, children })

export default function remarkHabits() {
  return (tree, file) => {
    displayMath(tree, String(file))
    visit(tree, 'paragraph', (p) => {
      stripComments(p)
      embedImages(p)
      highlight(p)
    })
    visit(tree, 'heading', (h) => { stripComments(h) })
    visit(tree, 'blockquote', marginNote)
    const link = file.data.astro?.frontmatter?.link
    visit(tree, 'paragraph', (p, _i, parent) => cite(p, parent?.type === 'blockquote', link))
  }
}

/* ---- one-line $$…$$ ---- */

function displayMath(tree, source) {
  visit(tree, 'paragraph', (p, index, parent) => {
    const isDisplay = (n) => n.type === 'inlineMath' && source.startsWith('$$', n.position?.start.offset ?? -1)
    if (!parent || !p.children.some(isDisplay)) return
    const out = []
    let run = []
    const flush = () => {
      if (run[0]?.type === 'text') run[0].value = run[0].value.trimStart()
      if (run.some((n) => n.type !== 'text' || n.value.trim())) out.push({ type: 'paragraph', children: run })
      run = []
    }
    for (const n of p.children) {
      if (!isDisplay(n)) { run.push(n); continue }
      flush()
      out.push({
        type: 'math',
        value: n.value,
        data: {
          hName: 'pre',
          hChildren: [{
            type: 'element', tagName: 'code',
            properties: { className: ['language-math', 'math-display'] },
            children: [text(n.value)],
          }],
        },
      })
    }
    flush()
    parent.children.splice(index, 1, ...out)
    return index + out.length
  })
}

/* ---- %%comments%% ---- */

function stripComments(node) {
  const all = leaves(node)
  const flat = all.map((l) => l.node.value).join('')
  let m
  const re = /%%[\s\S]*?%%/g
  const cuts = []
  while ((m = re.exec(flat))) cuts.push([m.index, m.index + m[0].length])
  for (const [a, b] of cuts.reverse()) removeRange(all, a, b)
  // Better to stop the build than to publish half of a private comment.
  if (leaves(node).some((l) => l.node.value.includes('%%'))) {
    throw new Error('A %%comment%% is not closed in the same paragraph, so it would be published.')
  }
}

/* ---- ![[image.png]] ---- */

function embedImages(node) {
  splitText(node, /!\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (m) => {
    const name = m[1].trim()
    const found = fs.readdirSync(IMAGES, { recursive: true }).find((f) => path.basename(f) === path.basename(name))
    if (!found) throw new Error(`The image "${name}" is not in public/assets/images.`)
    return { type: 'image', url: encodeURI('/assets/images/' + found.split(path.sep).join('/')), alt: m[2] ?? '' }
  })
}

/* ---- ==highlight== ---- */

function highlight(node) {
  for (const child of node.children ?? []) highlight(child)
  if (!node.children?.some((c) => c.type === 'text' && c.value.includes('=='))) return
  const parts = node.children.flatMap((c) =>
    c.type === 'text'
      ? c.value.split(/(==)/).filter(Boolean).map((v) => (v === '==' ? { type: 'marker' } : text(v)))
      : [c])
  const edge = (n, end) => (n?.type === 'text' ? n.value.at(end ? -1 : 0) : n && n.type !== 'marker' ? 'x' : ' ')
  const out = []
  let open = -1
  parts.forEach((n, i) => {
    if (n.type !== 'marker') return void out.push(n)
    if (open >= 0 && /\S/.test(edge(parts[i - 1], true))) {
      out.push(el('highlight', 'mark', {}, out.splice(open).slice(1)))
      open = -1
      return
    }
    if (open < 0 && /\S/.test(edge(parts[i + 1], false))) open = out.length
    out.push(text('=='))
  })
  node.children = out
}

/* ---- > [!note] ---- */

function marginNote(node) {
  const first = node.children[0]?.children?.[0]
  if (first?.type !== 'text' || !/^\[!note\]/i.test(first.value)) return
  first.value = first.value.replace(/^\[!note\]\s*/i, '')
  Object.assign(node, el('marginNote', 'aside', { className: ['note'], ariaLabel: 'Note to self' }, node.children))
}

/* ---- "quote" (pg. 193) ---- */

const MARK = /\s*\((?:(?:pp?|pgs?|pages?)\.?\s*(\d+(?:\s*[-–]\s*\d+)?)|((?:\d{1,2}:)?\d{1,2}:\d{2}))\)/gi
const QUOTES = /["“”]/

function cite(p, inBlockquote, link) {
  let from = 0
  for (;;) {
    const all = leaves(p)
    const flat = all.map((l) => l.node.value).join('')
    MARK.lastIndex = from
    const m = MARK.exec(flat)
    if (!m) return
    const end = m.index
    let start = -1
    if (QUOTES.test(flat[end - 1] ?? '')) start = openingQuote(flat, end - 1)
    // A block quote with no quote marks: the whole paragraph is the quote.
    else if (inBlockquote && !flat.slice(m.index + m[0].length).trim()) start = 0
    if (start < 0 || !wrap(all, start, end, label(m, link), m.index + m[0].length)) from = m.index + m[0].length
    else from = 0
  }
}

function label(m, link) {
  const words = m[1] ? `${/[-–]/.test(m[1]) ? 'pages' : 'page'} ${m[1].replace(/\s/g, '')}` : m[2]
  const name = m[1] ? words : `at ${words}`
  if (m[2] && link) {
    const seconds = m[2].split(':').reduce((t, n) => t * 60 + Number(n), 0)
    const url = new URL(link)
    url.searchParams.set('t', String(seconds))
    return el('citeLabel', 'a', { className: ['cite-label'], href: url.href, ariaLabel: name }, [text(words)])
  }
  return el('citeLabel', 'button', { type: 'button', className: ['cite-label'], ariaLabel: name }, [text(words)])
}

/** Walks back from a closing quote mark to the one that opens it, past any quotes nested inside. */
function openingQuote(s, close) {
  let depth = 0
  for (let i = close - 1; i >= 0; i--) {
    const c = s[i]
    if (!QUOTES.test(c)) continue
    const opens = c === '“' || (c === '"' && /^$|[\s([{—–=]/.test(s[i - 1] ?? '') && /\S/.test(s[i + 1] ?? ''))
    if (!opens) depth++
    else if (depth === 0) return i
    else depth--
  }
  return -1
}

/** Wraps [start, end) in a cite span and removes everything from end to markEnd. */
function wrap(all, start, end, labelNode, markEnd) {
  const at = (pos) => all.find((l) => pos >= l.start && pos < l.start + l.node.value.length)
  const a = at(start)
  const b = at(end - 1)
  const shared = [...a.path].reverse().find((n) => b.path.includes(n))
  const under = (l) => l.path[l.path.indexOf(shared) + 1] ?? l.node
  const [childA, childB] = [under(a), under(b)]
  // A quote that starts or stops halfway through a link or bold text can't be wrapped cleanly.
  if (childA !== a.node && leaves(childA)[0].node !== a.node) return false
  if (childA !== a.node && start !== a.start) return false
  if (childB !== b.node && leaves(childB).at(-1).node !== b.node) return false
  if (childB !== b.node && end !== b.start + b.node.value.length) return false

  removeRange(all, end, markEnd)
  const i = shared.children.indexOf(childA)
  const j = shared.children.indexOf(childB)
  let inner = shared.children.slice(i, j + 1)
  const before = []
  const after = []
  if (childB === b.node) {
    after.push(text(b.node.value.slice(end - b.start)))
    b.node.value = b.node.value.slice(0, end - b.start)
  }
  if (childA === a.node) {
    before.push(text(a.node.value.slice(0, start - a.start)))
    a.node.value = a.node.value.slice(start - a.start)
  }
  const keep = (n) => n.type !== 'text' || n.value
  shared.children.splice(i, j - i + 1,
    ...before.filter(keep), el('cite', 'span', { className: ['cite'] }, [...inner, labelNode]), ...after.filter(keep))
  return true
}

/* ---- helpers ---- */

/** Every text node, with its position in the joined-up text and its ancestors. Skips labels already made. */
function leaves(root) {
  const out = []
  let start = 0
  const walk = (node, trail) => {
    if (node.type === 'citeLabel') return
    if (node.type === 'text') {
      out.push({ node, start, path: trail })
      start += node.value.length
    } else for (const c of node.children ?? []) walk(c, [...trail, node])
  }
  walk(root, [])
  return out
}

function removeRange(all, from, to) {
  for (const { node, start } of [...all].reverse()) {
    const a = Math.max(from - start, 0)
    const b = Math.min(to - start, node.value.length)
    if (a < b) node.value = node.value.slice(0, a) + node.value.slice(b)
  }
}

function splitText(node, re, make) {
  node.children = node.children.flatMap((c) => {
    if (c.type !== 'text') { if (c.children) splitText(c, re, make); return [c] }
    const out = []
    let last = 0
    for (const m of c.value.matchAll(re)) {
      out.push(text(c.value.slice(last, m.index)), make(m))
      last = m.index + m[0].length
    }
    out.push(text(c.value.slice(last)))
    return out.filter((n) => n.type !== 'text' || n.value)
  })
}
