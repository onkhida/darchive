/**
 * The playlist page. Every song and note is already in the HTML. This shows one song at a time,
 * puts the chosen note beside its line, and steps through all the notes.
 */
const root = document.querySelector<HTMLElement>('[data-playlist]')!
const tracks = [...root.querySelectorAll<HTMLButtonElement>('[data-track]')]
const songs = [...root.querySelectorAll<HTMLElement>('.song')]
const notes = [...root.querySelectorAll<HTMLElement>('.note')]
const firstNote = (s: HTMLElement) => notes.find((n) => s.contains(n))
const list = root.querySelector<HTMLElement>('.tracks')!
const stage = root.querySelector<HTMLElement>('.stage')!
const pane = root.querySelector<HTMLElement>('[data-pane]')!
const card = pane.querySelector<HTMLElement>('.card')!
const steps = card.querySelector<HTMLElement>('.step')
const phone = matchMedia('(max-width: 820px)')

let song: HTMLElement | undefined
let note: HTMLElement | undefined

const marksFor = (n: HTMLElement) =>
  n.closest('.song')!.querySelectorAll<HTMLButtonElement>(`[data-note="${n.id.split('-n')[1]}"]`)

/** Lines the pane up with the first line the note covers. */
function place() {
  if (!note || phone.matches || stage.classList.contains('across')) return
  const mark = marksFor(note)[0]!
  const line = mark.closest('.lyric') ?? mark.closest('.moment')!
  const top = Math.max(0, line.getBoundingClientRect().top - pane.getBoundingClientRect().top)
  card.style.top = `${top}px`
  pane.style.minHeight = `${top + card.offsetHeight}px`
}

function showNote(next?: HTMLElement) {
  note = next
  notes.forEach((n) => n.classList.toggle('on', n === note))
  root.querySelectorAll('[data-note]').forEach((b) => b.setAttribute('aria-pressed', 'false'))
  card.hidden = !note
  stage.classList.toggle('across', !!note && !!marksFor(note)[0]!.closest('.timeline'))
  pane.style.minHeight = ''
  if (!note) return
  marksFor(note).forEach((b) => b.setAttribute('aria-pressed', 'true'))
  card.querySelector('[data-at]')!.textContent = note.querySelector('.at')!.textContent
  card.querySelector('[data-place]')!.textContent = `Moment ${notes.indexOf(note) + 1} of ${notes.length} on this playlist.`
  if (phone.matches) {
    // The note is open under its line, so the pane is only read out.
    card.querySelector('[data-words]')!.textContent = note.querySelector('.words')!.textContent
    if (steps) note.append(steps)
    return
  }
  if (steps) card.querySelector('[data-place]')!.before(steps)
  const words = note.querySelector('.words')!.cloneNode(true) as HTMLElement
  // The copy needs its own addresses, or its footnote links would jump to the hidden original.
  words.querySelectorAll('[id]').forEach((x) => { x.id = `pane-${x.id}` })
  words.querySelectorAll('a[href^="#"]').forEach((a) => a.setAttribute('href', `#pane-${a.getAttribute('href')!.slice(1)}`))
  card.querySelector('[data-words]')!.replaceChildren(...words.childNodes)
  place()
}

function showSong(next: HTMLElement) {
  if (next === song) return
  song = next
  songs.forEach((s) => s.classList.toggle('on', s === song))
  const button = tracks[songs.indexOf(song)]!
  tracks.forEach((t) => t.setAttribute('aria-pressed', String(t === button)))
  // Scrolls only the list, never the page.
  const [box, row] = [list.getBoundingClientRect(), button.getBoundingClientRect()]
  if (row.top < box.top) list.scrollTop -= box.top - row.top
  else if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom
  if (row.left < box.left + 20) list.scrollLeft -= box.left + 20 - row.left
  else if (row.right > box.right - 20) list.scrollLeft += row.right - box.right + 20
}

const remember = (id: string) => history.replaceState(history.state, '', `#${id}`)

/** Brings the note and its line into view if they are off screen. */
function reveal() {
  if (!note) return
  const mark = marksFor(note)[0]!
  if (!phone.matches) {
    card.scrollIntoView({ block: 'nearest' })
    mark.scrollIntoView({ block: 'nearest' })
    return
  }
  // On a timeline the note is below the markers, so the note matters more than its marker.
  const top = (mark.closest('.timeline') ? note : mark).getBoundingClientRect().top
  if (top < 48 || note.getBoundingClientRect().bottom > innerHeight) scrollBy(0, top - innerHeight / 4)
}

function openSong(s: HTMLElement) {
  showSong(s)
  showNote(firstNote(s))
  remember(s.id)
  if (root.getBoundingClientRect().top < 0) root.scrollIntoView()
}
function openNote(n: HTMLElement) {
  showSong(n.closest<HTMLElement>('.song')!)
  showNote(n)
  remember(n.id)
}

tracks.forEach((t, i) => t.addEventListener('click', () => openSong(songs[i]!)))
songs.forEach((s) => s.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-note]')
  if (!b) return
  const before = b.getBoundingClientRect().top
  openNote(document.getElementById(`${s.id}-n${b.dataset.note}`)!)
  if (!phone.matches) return
  scrollBy(0, b.getBoundingClientRect().top - before)
  if (note!.getBoundingClientRect().bottom > innerHeight) note!.scrollIntoView({ block: 'nearest' })
}))
root.querySelectorAll<HTMLElement>('[data-step]').forEach((b) => b.addEventListener('click', () => {
  if (!note) return
  openNote(notes[(notes.indexOf(note) + Number(b.dataset.step) + notes.length) % notes.length]!)
  // On phones the buttons move with the note, which drops the focus.
  b.focus({ preventScroll: true })
  reveal()
}))

/** #t2 opens the second song, and #t2-n3 its third note. */
function fromAddress() {
  const target = /^#t\d+(-n\d+)?$/.test(location.hash) ? document.getElementById(location.hash.slice(1)) : null
  if (!target) return false
  const s = target.closest<HTMLElement>('.song')!
  showSong(s)
  showNote(target === s ? firstNote(s) : target)
  if (target === s) root.scrollIntoView()
  else marksFor(target)[0]!.scrollIntoView({ block: 'center' })
  return true
}

if (songs.length && !fromAddress()) {
  showSong(songs[0]!)
  showNote(firstNote(songs[0]!))
}
addEventListener('hashchange', fromAddress)
phone.addEventListener('change', () => showNote(note))
new ResizeObserver(place).observe(root)
document.fonts.ready.then(place)
