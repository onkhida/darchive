import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { parsePlaylist } from '../src/lib/playlist.ts'

const script = path.resolve('scripts/month.mjs')
const now = new Date()
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
const shelf = 'src/content/shelf'
const file = `${shelf}/${month}-untitled.md`

function site(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'month-'))
  fs.mkdirSync(path.join(dir, shelf), { recursive: true })
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, shelf, name), text)
  const run = () => spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' })
  return { dir, run, list: () => fs.readdirSync(path.join(dir, shelf)).sort(), read: (f) => fs.readFileSync(path.join(dir, f), 'utf8') }
}

test('npm run month: starts this month, as a file the site can read', () => {
  const s = site()
  const { status, stdout } = s.run()
  assert.equal(status, 0)
  assert.ok(stdout.includes(file))
  assert.equal(s.read(file), `---\ntitle: Untitled\ntype: playlist\nmonth: ${month}\nstatus: working\nspotify:\n---\n\n## Song — Artist\n`)
  assert.equal(parsePlaylist(s.read(file), file).tracks[0].title, 'Song')
})
test('npm run month: leaves a month that is already there alone', () => {
  const s = site()
  s.run()
  fs.appendFileSync(path.join(s.dir, file), '\n## Mine — Me\n')
  const before = s.read(file)
  const { status, stdout } = s.run()
  assert.equal(status, 0)
  assert.match(stdout, /already/)
  assert.equal(s.read(file), before)
})
test('npm run month: knows the month even when its file was renamed', () => {
  const s = site({ 'embers.md': `---\ntitle: Embers\ntype: playlist\nmonth: "${month}"\nstatus: working\n---\n`, 'book.md': '---\ntitle: A Book\ntype: book\n---\n' })
  assert.match(s.run().stdout, /embers\.md/)
  assert.deepEqual(s.list(), ['book.md', 'embers.md'])
})
