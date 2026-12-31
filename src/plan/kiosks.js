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
  const count = Math.max(1, Math.round((length - 10) / 9))
  const step = (length - 8) / count
  return { count, step, at: Array.from({ length: count }, (_, i) => 4 + step * (i + .5)) }
}

// the odd places first: trees stand in the even ones
export function kiosksOf(rooms, people, cellSize, dice) {
  const mix = all => {
    for (let count = all.length; count > 1;) {
      const j = Math.floor(dice() * count--)
      ;[all[count], all[j]] = [all[j], all[count]]
    }
    return all
  }
  const all = rooms.filter(room => room.type === 'atrium').flatMap(room =>
    placesIn(room.width * cellSize).at.map((metres, place) => ({ x: room.x + Math.floor(metres / cellSize),
      z: room.z + (room.height >> 1), deck: room.deck, room: room.id, place })
    )
  )
  const trades = mix([...TRADES])
  const odd = mix(all.filter(item => item.place & 1))
  const even = mix(all.filter(item => !(item.place & 1)))
  return [...odd, ...even].slice(0, Math.min(kiosksFor(people), all.length - 1)).map((point, i) => ({ ...point,
    sells: trades[i % trades.length] })
  )
}
