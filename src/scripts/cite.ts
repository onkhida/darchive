// Hover and keyboard focus show a quote's page with CSS alone. This adds tapping.
document.addEventListener('click', (e) => {
  const cite = (e.target as Element).closest('.cite')
  document.querySelectorAll('.cite.open').forEach((c) => { if (c !== cite) c.classList.remove('open') })
  if (cite && !(e.target as Element).closest('a')) cite.classList.toggle('open')
})
