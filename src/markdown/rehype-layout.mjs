/**
 * Page layout for a piece: images get captions, and footnotes and notes to self
 * sit in a "side" column next to the paragraph they belong to.
 */
import { visit } from 'unist-util-visit'

const h = (tagName, properties, children) => ({ type: 'element', tagName, properties, children })
const blank = (n) => n.type === 'text' && !n.value.trim()
const isNote = (n) => n.tagName === 'aside' && n.properties?.className?.includes('note')

export default function rehypeLayout() {
  return (tree, file) => {
    visit(tree, 'element', (n) => {
      if (n.tagName === 'img') Object.assign(n.properties, { loading: 'lazy', decoding: 'async' })
    })
    visit(tree, { tagName: 'p' }, captionedImage)

    const footnotes = new Map()
    visit(tree, { tagName: 'li' }, (li) => {
      const id = String(li.properties?.id ?? '')
      if (/fn-/.test(id)) footnotes.set(id, li)
    })

    const out = []
    for (const node of tree.children) {
      if (isNote(node)) {
        while (out.length && blank(out.at(-1))) out.pop()
        const prev = out.pop()
        if (prev) out.push(addToRow(prev, [node]))
        else out.push(node)
        continue
      }
      const refs = []
      if (node.type === 'element' && node.tagName !== 'section') {
        visit(node, { tagName: 'a' }, (a) => {
          if (!('dataFootnoteRef' in a.properties)) return
          const id = String(a.properties.href).slice(1)
          if (footnotes.has(id)) refs.push(sideNote(footnotes.get(id), a))
          footnotes.delete(id)
        })
      }
      out.push(refs.length ? addToRow(node, refs) : node)
    }
    tree.children = out

    // An unfinished piece that breaks off mid-sentence shows it.
    if (file.data.astro?.frontmatter?.status !== 'settled') {
      const body = tree.children.filter((n) => n.type === 'element' && n.tagName !== 'section')
      const last = body.at(-1)
      if (last?.tagName === 'p' && last.children.length === 1 && last.children[0].type === 'text' && /[\w,]\s*$/.test(last.children[0].value)) {
        last.properties.className = ['trails-off']
      }
    }
  }
}

function captionedImage(p) {
  const kids = p.children.filter((n) => !blank(n) && n.tagName !== 'br')
  const [img, caption] = kids
  if (img?.tagName !== 'img' || kids.length > 2 || (caption && caption.tagName !== 'em')) return
  p.tagName = 'figure'
  p.properties = {}
  p.children = caption ? [img, h('figcaption', {}, caption.children)] : [img]
}

function addToRow(node, notes) {
  if (node.properties?.className?.includes('row')) {
    node.children[1].children.push(...notes)
    return node
  }
  return h('div', { className: ['row'] }, [node, h('div', { className: ['side'] }, notes)])
}

/** The margin copy of a footnote. The list at the end stays the one screen readers use. */
function sideNote(li, ref) {
  const copy = structuredClone(li)
  const clean = (n) => {
    if (n.properties) {
      delete n.properties.id
      if (n.tagName === 'a') n.properties.tabIndex = -1
    }
    n.children = n.children?.filter((c) => !(c.properties && 'dataFootnoteBackref' in c.properties))
    n.children?.forEach(clean)
  }
  clean(copy)
  const number = ref.children.map((c) => c.value).join('')
  return h('aside', { className: ['footnote'], ariaHidden: 'true' }, [h('span', {}, [{ type: 'text', value: number }]), ...copy.children])
}
