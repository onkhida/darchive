/**
 * Starts this month's playlist.
 *
 *   npm run month
 */
import fs from 'node:fs'
import path from 'node:path'
import { parseFrontmatter } from '@astrojs/markdown-remark'

const shelf = 'src/content/shelf'
const now = new Date()
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

// Looks inside the files, because one that has been named may have been renamed too.
const existing = fs.readdirSync(shelf)
  .filter((f) => /\.mdx?$/.test(f))
  .find((f) => {
    const { type, month: m } = parseFrontmatter(fs.readFileSync(path.join(shelf, f), 'utf8')).frontmatter
    return type === 'playlist' && String(m) === month
  })

if (existing) {
  console.log(`This month already has a playlist: ${path.join(shelf, existing)}`)
} else {
  const file = path.join(shelf, `${month}-untitled.md`)
  fs.writeFileSync(file, `---
title: Untitled
type: playlist
month: ${month}
status: working
spotify:
---

## Song — Artist
`, { flag: 'wx' })
  console.log(`Created ${file}\nIt will be at /shelf/${month}/`)
}
