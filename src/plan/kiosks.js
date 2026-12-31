// Shops and kiosks. A large ship has some shops and a few kiosks, a small one a single shop and several kiosks (the
// owner, 30 December 2026).
// Kiosks stand down the middle of the great halls, each in the place of a flower bed. Where those places are is worked
// out here for the plan and for the hall (src/ship/gallery.js) alike.
const TRADES = ['coffee', 'noodles', 'snacks', 'drinks', 'flowers', 'small repairs', 'magazines', 'fruit']
const SMALL = 400 // people aboard
export const shopsFor = people => people < SMALL ? 1 : Math.min(8, Math.max(2, Math.round(people / 320)))
const kiosksFor = people => people < SMALL ? 3 : Math.min(6, Math.max(3, Math.round(people / 480)))

// metres from the end of a hall of that length to the middle of each place, and how far apart they are
export function placesIn(length) {
  const n = Math.max(1, Math.round((length - 10) / 9))
  const step = (length - 8) / n
  return { n, step, at: Array.from({ length: n }, (_, i) => 4 + step * (i + .5)) }
}

// the odd places first: trees stand in the even ones
export function kiosksOf(rooms, people, cell, dice) {
  const mix = L => {
    for (let i = L.length; i > 1;) {
      const j = Math.floor(dice() * i--)
      ;[L[i], L[j]] = [L[j], L[i]]
    }
    return L
  }
  const all = rooms.filter(r => r.type === 'atrium').flatMap(r =>
    placesIn(r.w * cell).at.map((m, place) => ({ x: r.x + Math.floor(m / cell), z: r.z + (r.h >> 1), deck: r.deck,
      room: r.id, place })
    )
  )
  const trades = mix([...TRADES])
  const odd = mix(all.filter(q => q.place & 1))
  const even = mix(all.filter(q => !(q.place & 1)))
  return [...odd, ...even].slice(0, Math.min(kiosksFor(people), all.length - 1)).map((q, i) => ({ ...q,
    sells: trades[i % trades.length] })
  )
}
