import fs from 'node:fs'
import path from 'node:path'
import { createMarkdownProcessor, parseFrontmatter } from '@astrojs/markdown-remark'
import { countWords, diffHtml } from '../markdown/diff.mjs'
import { markdownOptions } from '../markdown/options.mjs'
import { titleWeight, type Piece } from './pieces'

const processor = await createMarkdownProcessor({ ...markdownOptions, syntaxHighlight: false } as never)

/** Interactive figures only run in the live article, so saved versions name them instead. */
const withoutFigures = (s: string) =>
  s.replace(/^import .*$/gm, '').replace(/<div class="figure">[\s\S]*?<\/div>/g, '*(An interactive figure sits here.)*')

export interface Version {
  note: string
  thanks?: string
  date: Date
  added: number
  removed: number
  weight: number
  /** The text, with <ins> and <del> marking what changed since the version before. */
  html: string
}

/** Oldest first. Null until there are two saved versions to compare. */
export async function getHistory(piece: Piece): Promise<{ versions: Version[]; upToDate: boolean } | null> {
  const { slug, changelog } = piece.data
  if (changelog.length < 2) return null
  const dir = path.resolve('versions', slug)
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')) : []
  files.sort((a, b) => (a.slice(0, -3) < b.slice(0, -3) ? -1 : 1))
  if (files.length !== changelog.length) {
    throw new Error(`${slug}: ${changelog.length} changelog entries but ${files.length} files in versions/${slug}. Use "npm run version".`)
  }
  let before = ''
  let body = ''
  const versions: Version[] = []
  for (const [i, file] of files.entries()) {
    const { frontmatter, content } = parseFrontmatter(fs.readFileSync(path.join(dir, file), 'utf8'))
    body = content
    const { code } = await processor.render(withoutFigures(content), { frontmatter })
    const diff = i ? diffHtml(before, code) : { html: code, added: countWords(code), removed: 0 }
    versions.push({ ...changelog[i], ...diff, weight: titleWeight[frontmatter.status as keyof typeof titleWeight] ?? titleWeight.settled })
    before = code
  }
  return { versions, upToDate: body.trim() === piece.body?.trim() }
}
