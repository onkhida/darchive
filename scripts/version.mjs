/**
 * Saves the current text of a piece as a version, so it shows in its History.
 *
 *   npm run version <slug> "<what changed>"
 *   npm run version <slug> "<what changed>" -- --thanks "Ada"
 */
import fs from 'node:fs'
import path from 'node:path'
import { parseFrontmatter } from '@astrojs/markdown-remark'

const args = process.argv.slice(2)
let thanks
const t = args.indexOf('--thanks')
if (t >= 0) [, thanks] = args.splice(t, 2)
const [slug, note] = args
const stop = (message) => { console.error(message); process.exit(1) }
if (!slug || !note?.trim()) stop('Usage: npm run version <slug> "<what changed>"')

const root = 'src/content'
const pieces = fs.readdirSync(root, { recursive: true }).filter((f) => /\.mdx?$/.test(f)).map((f) => path.join(root, f))
const file = pieces.find((f) => parseFrontmatter(fs.readFileSync(f, 'utf8')).frontmatter.slug === slug)
if (!file) stop(`No piece has the slug "${slug}".`)

const source = fs.readFileSync(file, 'utf8')
const { frontmatter, content } = parseFrontmatter(source)
const dir = path.join('versions', slug)
const saved = fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => f.replace(/\.md$/, '')).sort() : []
if (saved.length !== (frontmatter.changelog ?? []).length) stop(`The changelog in ${file} doesn't match the files in ${dir}.`)
if (saved.length && parseFrontmatter(fs.readFileSync(path.join(dir, saved.at(-1) + '.md'), 'utf8')).content.trim() === content.trim()) {
  stop('Nothing has changed since the last saved version.')
}

const now = new Date()
const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
let name = date
for (let n = 2; saved.includes(name); n++) name = `${date}-${n}`

// Edited as text so the rest of the front matter stays exactly as Daniel typed it.
const entry = `  - { date: ${date}, note: ${JSON.stringify(note.trim())}${thanks ? `, thanks: ${JSON.stringify(thanks)}` : ''} }`
const close = source.indexOf('\n---', 3)
let head = source.slice(0, close).replace(/\nchangelog:\s*\[\]\s*(?=\n|$)/, '')
if (/\nchangelog:/.test(head)) head = head.replace(/\nchangelog:[^\n]*(?:\n[ \t]+[^\n]*)*/, (block) => `${block}\n${entry}`)
else head += `\nchangelog:\n${entry}`
head = /\nupdated:/.test(head) ? head.replace(/\nupdated:[^\n]*/, `\nupdated: ${date}`) : head.replace(/\ndate:[^\n]*/, (d) => `${d}\nupdated: ${date}`)
const updated = head + source.slice(close)
if (parseFrontmatter(updated).frontmatter.changelog.length !== saved.length + 1) stop('Could not add to the changelog. Nothing was saved.')

fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(path.join(dir, `${name}.md`), updated, { flag: 'wx' })
fs.writeFileSync(file, updated)
console.log(`Saved version ${saved.length + 1} of "${frontmatter.title}" to ${path.join(dir, name + '.md')}`)
if (!saved.length) console.log('The History panel appears once there are two versions.')
