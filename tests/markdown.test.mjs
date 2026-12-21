import assert from 'node:assert/strict'
import test from 'node:test'
import { createMarkdownProcessor } from '@astrojs/markdown-remark'
import { diffHtml } from '../src/markdown/diff.mjs'
import { markdownOptions } from '../src/markdown/options.mjs'

const processor = await createMarkdownProcessor({ ...markdownOptions, syntaxHighlight: false })
const render = async (md, frontmatter = {}) => (await processor.render(md, { frontmatter: { status: 'settled', ...frontmatter } })).code
const cites = (html) => [...html.matchAll(/<span class="cite">(.*?)<(?:button|a)[^>]*class="cite-label"[^>]*>(.*?)<\/(?:button|a)><\/span>/gs)]
  .map((m) => [m[1].replace(/<[^>]+>/g, ''), m[2]])

test('a quote followed by its page', async () => {
  const html = await render('He says "growth is loose." (pg. 33). But then "it moved" (pg. 35) on.')
  assert.deepEqual(cites(html), [['“growth is loose.”', 'page 33'], ['“it moved”', 'page 35']])
  assert.ok(!html.includes('pg.'))
  assert.match(html, /<\/span>\. But then/)
  assert.match(html, /aria-label="page 33"/)
})
test('the page outside a highlight, as in the Unix draft', async () => {
  const html = await render('In his words, =="the long-term goal"== (pg. 185). The end')
  assert.match(html, /<mark><span class="cite">“the long-term goal”/)
  assert.deepEqual(cites(html), [['“the long-term goal”', 'page 185']])
})
test('quotes inside quotes, brackets, links and emphasis', async () => {
  assert.deepEqual(cites(await render('That "notion \'modernise\' of [that] _x_ [y](/z) end." (pg. 3) So')), [['“notion ‘modernise’ of [that] x y end.”', 'page 3']])
  assert.deepEqual(cites(await render('A "first" and "she said "no" to it" (p. 4)')), [['“she said “no” to it”', 'page 4']])
})
test('a block quote without quote marks', async () => {
  assert.deepEqual(cites(await render('> The theory is static. (pg. 51)')), [['The theory is static.', 'page 51']])
})
test('timestamps, with and without a link', async () => {
  assert.deepEqual(cites(await render('"I am death" (1:42:10)')), [['“I am death”', '1:42:10']])
  assert.match(await render('"Hi" (42:10)', { link: 'https://youtu.be/x' }), /href="https:\/\/youtu\.be\/x\?t=2530"/)
})
test('a page or time with no quote is left alone', async () => {
  assert.match(await render('See the book (pg. 9) or meet me (10:30).'), /\(pg\. 9\).*\(10:30\)/)
})
test('highlights, and == that is not one', async () => {
  assert.match(await render('a ==b [c](/d)== e'), /a <mark>b <a href="\/d">c<\/a><\/mark> e/)
  assert.ok(!(await render('if a == b then')).includes('<mark>'))
})
test('private comments never reach the page', async () => {
  assert.ok(!(await render('Hello %%secret _x_%% there')).includes('secret'))
  await assert.rejects(render('Hello %%secret'))
})
test('margin notes and footnotes sit beside their paragraph', async () => {
  const html = await render('Text[^1].\n\n> [!note] Rework this.\n\nMore.\n\n[^1]: Foot.')
  assert.match(html, /<div class="row"><p>Text.*<div class="side"><aside class="footnote".*Foot\..*<aside class="note".*Rework this\./s)
})
test('missing images stop the build', async () => {
  await assert.rejects(render('![[nope.png]]'), /nope\.png/)
  assert.match(await render('![[mother.png]]'), /src="\/assets\/images\/commentary\/mother\.png"/)
})
test('one-line equations are centred', async () => {
  const html = await render('So\n$$x=1$$\n(where)')
  assert.match(html, /<p>So\s*<\/p>\s*.*katex-display.*<p>\(where\)<\/p>/s)
})
test('word-by-word comparison', () => {
  const d = diffHtml('<p>one two three</p><p>gone entirely now</p>', '<p>one <em>2</em> three</p><p>brand new words</p>')
  assert.equal(d.added, 4)
  assert.equal(d.removed, 4)
  assert.match(d.html, /<del>two <\/del>/)
  assert.match(d.html, /<em><ins>2<\/ins><\/em>/)
  assert.match(d.html, /<p class="cut"><del>gone entirely now<\/del><\/p>/)
  assert.deepEqual(diffHtml('<p>same</p>', '<p>same</p>'), { html: '<p>same</p>', added: 0, removed: 0 })
})
