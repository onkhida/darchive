import { el } from './render'

/**
 * The picture on a technical piece's share image, by slug. A piece without one gets words only,
 * so add a drawing here when publishing a new technical piece.
 */
export const figures: Record<string, () => unknown[]> = {
  'the-great-divide': () => {
    // [lateness, money, waited for the BRT or took a danfo]
    const mornings = [[1, 6, 1], [2, 8, 1], [3, 5, 1], [4, 9, 1], [6, 8, 1], [7, 9, 1], [2, 1, -1], [5, 2, -1], [8, 4, -1], [9, 6, -1], [7, 3, -1]]
    const [w, h] = [378, 328] // inside the 2px axes
    const region = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" width="${w}" height="${h}"><polygon points="28,0 100,0 100,100 66,100" fill="#e3edeb"/></svg>`
    return [
      el('div', { display: 'flex', position: 'absolute', right: 72, bottom: 86, width: 380, height: 330, borderLeft: '2px solid #1b1f1e', borderBottom: '2px solid #1b1f1e' }, [
        el('img', { position: 'absolute', left: 0, top: 0, width: w, height: h }, undefined, { src: `data:image/svg+xml;base64,${Buffer.from(region).toString('base64')}`, width: w, height: h }),
        ...mornings.map(([x, y, brt]) => el('div', {
          position: 'absolute', left: (x! / 10) * w - 11, top: (1 - y! / 10) * h - 11, width: 22, height: 22,
          border: '2px solid #1b1f1e', borderRadius: brt! > 0 ? 11 : 0, background: brt! > 0 ? '#0c4a50' : '#f5b81a',
        })),
      ]),
    ]
  },
}
