// Where the plates and cups of the ship are made. Clay goes round for ever on a ship: what breaks is ground up and
// thrown again.
const CLAY = [.72, .42, .28]
const WET = [.4, .24, .17]
const GLAZE = [[.2, .42, .5], [.75, .72, .6], [.45, .24, .12], [.3, .45, .28]]
const DRY = { rust: .1, grow: .15 }

// a pot, turned: its outline from the foot up, out to the lip and a little way down inside
const pot = (g, r, x, y, z, R, H) => {
  const belly = r.r(.8, 1.25)
  const neck = r.r(.55, 1)
  g.lathe(x, y, z, [[0, 0], [R * .6, 0], [R * belly, H * .4], [R * neck, H * .85], [R * neck * 1.1, H], [R * neck, H], [
    R * neck * .85,
    H * .8
  ], [0, H * .7]], 18)
}

export default {
  sign: 'POTTERY',
  group: 'live',
  letter: 'y',
  notes: 'home',
  enter: 'Everything in here is the colour of a flowerpot, and has fingerprints in it.',
  plan: { zone: 'living', size: [3, 2], once: 1, optional: 3000, damp: .35, wood: 1, fire: 1, uses: ['water'],
    glass: .6 },
  hurts: 1,
  burns: 1,
  drain: 1,
  floor: 'TILE',
  walls: 'PANEL',
  lamps: ['warm', 'cold'],
  light: 'work',
  door: 'wood',
  lining: { boards: 2, metal: 2 },
  wall: { wheel: 3, pots: 4, kiln: 2, sink: 1.4, sacks: 1.4, pegs: 1 },
  centre: { table: 1 },
  behind: 'wet',
  posters: [.08, [9, 11, 22]],
  loot: { note: 2, coil: 1, bottle: 1, can: 1 },
  toy: .1,
  tapes: 1,
  bobble: 1,
  robots: .3,
  sight: 5,
  camera: 1,
  worth: 1,
  cosy: 1,
  pages: [3],
  pieces: {
    kiln: {
      size: [1.3, 1.75, .95],
      needs: ['power'],
      once: 1,
      made: 'iron',
      look: ['Kiln', 'It took a night to heat and two days to cool. You were not allowed to look before it had.',
        'A row of small cones on the ledge, each one bent over a little further than the last.'],
      draw({ g, r, M, on, lamp }) {
        g.set(M.STEEL, [.7, .72, .7], { rust: .5, grow: .1 }).slab(-.65, .22, .05, .65, 1.75, .92, .02)
        g.both(s => g.slab(s * .5 - .05, 0, .12, s * .5 + .05, .22, .85, .005))
        // the door, lined with firebrick
        g.set(M.CERAMIC, [.8, .74, .62], { rust: .15, grow: .05, ex: 4 }).slab(-.48, .42, .9, .48, 1.5, .945, .015)
        g.set(M.STEEL, [.9, .9, .88], { rust: .4 }).cyl([.4, .8, .97], [.4, 1.12, .97], .014, .014, 8)
        g.both(s => g.cyl([-.5, .96 + s * .38, .93], [-.5, 1.04 + s * .38, .93], .022, .022, 10))
        // the hole one looked in at
        g.set(M.CERAMIC, [.03, .03, .03], DRY).cyl([0, 1.02, .94], [0, 1.02, .948], .03, .03, 12)
        // and the flue
        g.set(M.STEEL, [.6, .6, .58], { rust: .6 }).cyl([-.3, 1.75, .45], [-.3, 2.7, .45], .09, .09, 16)
        g.set(on ? M.LAMP : M.CERAMIC, on ? [1, .45, .12] : [.12, .05, .03], { rust: 0, grow: 0, ex: on ? 1 : 0 }).slab(
          .52,
          1.6,
          .92,
          .56,
          1.64,
          .926,
          0
        )
        if (on) lamp([.54, 1.62, 1.05], [1, .45, .12], .5, 2)
        g.set(M.CERAMIC, CLAY, DRY).times(5,
          i => g.lathe(-.1 + i * .09, 1.75, .8, [[0, 0], [.022, 0], [r.r(.004, .012), .07], [0, .07]], 8))
      }
    },
    wheel: {
      size: [1.1, .95, 1.1],
      needs: ['power'],
      look: ['Potter’s wheel', 'You give it a push. It goes on turning for a surprisingly long time.',
        'The clay on it has dried with somebody’s thumb still in it.'],
      draw({ g, r, M }) {
        g.set(M.TIMBER, [1.1, .85, .6], { rust: .1, grow: .2 })
        g.both(s =>
          g.both(e => g.slab(s * .5 - .035, 0, .5 + e * .4 - .035, s * .5 + .035, .72, .5 + e * .4 + .035, .004))
        )
        g.slab(-.55, .2, .1, .55, .24, .9, .004)
        // the tray, high at the back
        g.set(M.CERAMIC, [.62, .66, .64], { rust: .2, grow: .1 }).slab(-.55, .7, .06, .55, .73, .94, .01)
        g.both(s => g.slab(s * .54 - .01, .7, .06, s * .54 + .01, .86, .94, .004))
        g.slab(-.55, .7, .06, .55, .95, .08, .004)
        g.set(M.STEEL, [1.1, 1.1, 1.08], { rust: .3 }).cyl([0, .24, .5], [0, .8, .5], .03, .03, 12).cyl([0, .8, .5], [0,
          .825, .5], .17, .17, 28)
        g.set(M.CERAMIC, r.chance(.5) ? CLAY : WET, DRY)
        if (r.chance(.6)) {
          pot(g, r, 0, .825, .5, r.r(.07, .11), r.r(.08, .22))
        } else {
          g.blob(0, .86, .5, .1, .06, .1, 14, .15)
        }
        // what flew off
        g.set(M.CERAMIC, WET, DRY).times(9,
          () => g.blob(r.r(-.45, .45), .733, r.r(.15, .85), r.r(.01, .04), .004, r.r(.01, .04), 7, .3))
        g.set(M.TIMBER, [.9, .65, .45], { rust: .1, grow: .2 }).cyl([.12, .46, 1.02], [.12, .5, 1.02], .17, .17, 20)
          .times(3, i => {
            const a = i * 2.09
            g.cyl([.12 + Math.cos(a) * .15, 0, 1.02 + Math.sin(a) * .15], [.12 + Math.cos(a) * .1, .46,
              1.02 + Math.sin(a) * .1], .016, .016, 8)
          })
      }
    },
    pots: {
      size: [2.3, 2.05, .45],
      made: 'china',
      look: ['Pots on a shelf', 'Turned one over. A name is scratched in the bottom, and the word MONDAY.',
        'The bowls in the back row are the good ones. They always are.'],
      draw({ g, r, M, surf }) {
        g.set(M.TIMBER, [1, .78, .55], { rust: .1, grow: .2 })
        for (const x of [-1.13, 0, 1.13]) g.slab(x - .02, 0, .03, x + .02, 2.05, .43, .003)
        for (const y of [.3, .75, 1.2, 1.65]) {
          g.set(M.TIMBER, [1.1, .85, .6], { rust: .1, grow: .2 }).slab(-1.13, y, .03, 1.13, y + .025, .43, .003)
          // a shelf holds one batch: alike, but never quite
          const raw = r.chance(.4)
          const glaze = r.pick(GLAZE)
          const R = r.r(.05, .085)
          const H = r.r(.08, .26)
          let x = -1.05
          while (x < 1.02) {
            const k = r.r(.9, 1.1)
            if (Math.abs(x) > .11 && r.chance(.8)) {
              g.set(M.CERAMIC, raw ? CLAY : glaze, DRY)
              pot(g, r, x, y + .025, r.r(.18, .28), R * k, H * k)
            }
            x += R * 2.9
          }
        }
        surf([.6, .8, .38])
      }
    }
  }
}
