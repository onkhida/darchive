// Copied unchanged from the approved share image designs.
const svg = (attributes: string, inner: string) =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#1b1f1e" stroke-linecap="round" stroke-linejoin="round" ${attributes}>${inner}</svg>`).toString('base64')}`

export const danfo = svg('viewBox="0 0 58 34" width="87" height="51" stroke-width="1.7"', `
<path d="M3 27 L4 8 C4 4 7 3 10 3 L40 3 C44 3 46 5 48 9 L51 15 C55 16 56 18 56 21 L56 27 Z" fill="#f5b81a"/>
<path d="M9 8 H17 V14 H9 Z M21 8 H30 V14 H21 Z M34 8 H42 L45 14 H34 Z" fill="#fff"/>
<path d="M4 18.5 H55 M4 21.5 H55" stroke-width="1.4"/>
<circle cx="15" cy="28" r="4.6" fill="#fff"/><circle cx="44" cy="28" r="4.6" fill="#fff"/>
`)

/**
 * Every doodle packed into one skyline. In the design this is a 1104px drawing, 48px from the left,
 * whose ground line runs off both edges. Here the frame is widened to the full 1200px at the same
 * scale (1104 / 792), so the line isn't cut short.
 */
const scale = 1104 / 792
export const packedDoodles = svg(`viewBox="${-12 - 48 / scale} 8 ${1200 / scale} 76" width="1200" height="106" stroke-width="1.5"`, `
<path d="M-400 80 H1400"/>
<g transform="translate(-58 0)"><path d="M58 80 L60 46 L87 45 L88 80 M94 80 L95 30 L108 29 L109 14 L110 29 L124 30 L125 80 M131 80 L132 56 L160 55 L161 80"/><path d="M66 54 h5 M77 54 h5 M66 64 h5 M77 64 h5 M102 40 h5 M113 40 h5 M102 52 h5 M113 52 h5 M102 64 h5 M113 64 h5"/></g>
<g transform="translate(-131 0)"><path d="M256 80 L257 73 C265 70 268 62 269 54 L263 53 L266 49 C257 40 263 29 275 29 C287 29 293 40 284 49 L287 53 L281 54 C282 62 285 70 293 73 L294 80"/></g>
<g transform="translate(-214 0)"><path d="M414 80 L418 60 L399 47 C442 62 500 62 543 47 L524 60 L528 80 M436 80 L437 63 M456 80 V65 M476 80 V65 M496 80 V64 M512 80 L511 62"/></g>
<g transform="translate(-290 0)"><path d="M640 80 C650 69 661 69 668 80 C677 69 687 69 695 80 C703 69 713 69 721 80"/></g>
<g transform="translate(-343 0)"><path d="M800 80 C795 62 801 50 808 46 L806 32 L814 38 H824 L832 32 L831 46 C846 55 851 68 848 80 C872 82 880 70 868 62 M815 47 v1 M824 47 v1 M819 51 l1.5 1.5 l1.5 -1.5"/></g>
<g transform="translate(-397 0)"><circle cx="974" cy="63" r="16.5"/><path d="M974 56 l7 5 l-3 8 h-8 l-3 -8 Z M974 56 V47 M981 61 L990 58 M978 69 L983 76 M970 69 L965 76 M967 61 L958 58"/></g>
<g transform="translate(-447 0)"><path d="M1062 80 L1063 53 L1086 52 L1087 80 M1093 80 L1094 40 L1110 26 L1125 40 L1126 80 M1101 50 h5 M1113 50 h5 M1101 62 h5 M1113 62 h5"/></g>
<g transform="translate(700 46)" stroke-width="1.5"><path d="M3 27 L4 8 C4 4 7 3 10 3 L40 3 C44 3 46 5 48 9 L51 15 C55 16 56 18 56 21 L56 27 Z" fill="#f5b81a"/><path d="M9 8 H17 V14 H9 Z M21 8 H30 V14 H21 Z M34 8 H42 L45 14 H34 Z" fill="#fff"/><path d="M4 18.5 H55 M4 21.5 H55" stroke-width="1.2"/><circle cx="15" cy="28" r="4.6" fill="#fff"/><circle cx="44" cy="28" r="4.6" fill="#fff"/></g>
`)
