// The town: where people went when they were not at work. Same kit as odd.js.
import { chair, standard } from './theatre.js'
import { coffee, counter, pie } from './diner.js'
import { bench, lantern } from './lookout.js'
import { M } from './geo.js'
import { drape } from './props.js'
import { text } from './signs.js'
import { shopWindow } from './shops.js'
import { cushion } from './cushion.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, GLOW, TIMBER, PAPER, DIRT } = M
const NEAT = { rust: .12, grow: .15 }
const O = { rust: .45, grow: .22 }
const VINYL = { rust: 0, grow: .12, ex: 4 }
const NEON = [[1, .22, .12], [.15, .9, .8], [1, .6, .12], [.35, .5, 1], [.95, .25, .6]]

const neon = (k, s, x, y, z, h, col, on) => {
  const { c, g } = k
  const i0 = g.ni
  const n0 = g.n
  text(g, s, x, y, z, h, on ? col : col.map(v => .05 + v * .12), { ink: on ? 2 : 0 })
  if (on) {
    g.solid = false
    g.set(GLOW, col.map(v => v * .8), { ex: 1, rust: 0, grow: 0 })
    const w = s.length * h * .26 + h * .4
    for (const q of [-1, 1]) {
      g.cyl([x - w, y + q * h * .72, z + .03], [x + w, y + q * h * .72, z + .03], .014, .014, 7)
    }
    g.solid = true
    g.lit(M.SIGN, i0, n0)
    c.lamp([x, y - .1, z + .7], col.map(v => v * .7), on, 7)
  }
}

const pendant = (k, x, y, z, col) => {
  const { c, g, H } = k
  const s = c.lampState(.8)
  g.solid = false
  g.set(STEEL, [.4, .4, .4]).cyl([x, y + .2, z], [x, H, z], .007, .007, 5, false)
  g.set(PANEL, [.8, .3, .1], NEAT).lathe(x, y, z, [[.24, 0], [.2, .1], [.05, .2], [0, .21]], 20)
  g.set(LAMP, s ? col : [.09, .09, .09], { ex: s }).blob(x, y + .03, z, .07, .06, .07, 12, 0)
  g.solid = true
  if (s) c.lamp([x, y - .1, z], col, s, 8)
}

// A photo booth against the wall, 1.9 wide: the stool and its curtain on the left, the machine on the right
export function booth(k, r) {
  const { c, g } = k
  const on = c.lampState(.8)
  const t = r.pick([[.62, .13, .09], [.12, .34, .36], [.7, .5, .16]])
  const cream = [1.15, 1.08, .9]
  g.set(PANEL, cream, NEAT).slab(-.95, .04, .02, .95, 2, .06, .01).slab(-.95, 0, .02, -.9, 2, .85, .012)
  g.set(PANEL, t, NEAT).slab(-.97, 1.98, 0, .97, 2.32, .9, .03).slab(.3, 0, .05, .95, 1.98, .85, .02)
  g.set(STEEL, [1.4, 1.4, 1.4], NEAT).slab(-.92, 0, .06, .3, .05, .84, .008)
  g.solid = false
  neon({ g, c: { ...c, lamp: (p, q, ...o) => c.lamp([p[0], p[1], p[2] + .35], q.map(v => v * .3), ...o) } }, 'PHOTOS',
    0, 2.15, .905, .17, [1, .4, .14], on)
  g.set(STEEL, [1.5, 1.45, 1.35], NEAT).cyl([-.9, 1.9, .82], [.3, 1.9, .82], .012, .012, 8)
  drape(g, -.86, -.36, 1.9, .72, .82, diceFor('drape', c.seed), t, false, 9)
  g.set(CERAMIC, [.02, .022, .025], { rust: 0, grow: 0, ex: 2 }).slab(.285, .96, .22, .3, 1.42, .68, .003)
  g.set(STEEL, [1.2, 1.2, 1.2], NEAT).slab(.28, .93, .19, .299, .96, .71, .003).slab(.28, 1.42, .19, .299, 1.45, .71,
    .003)
  for (const y of [1.52, .76]) {
    g.set(LAMP, on ? [1, .93, .8].map(v => v * .17) : [.12, .12, .11], { ex: on }).slab(.285, y, .24, .3, y + .12, .66,
      .003)
  }
  g.set(STEEL, [1.3, 1.3, 1.3], NEAT).slab(.42, .95, .85, .84, 1.12, .875, .008)
  g.set(CERAMIC, [.03, .03, .03], { rust: 0 }).slab(.47, .985, .875, .79, 1.07, .878, .001)
  g.set(PAPER, [1, .97, .88], { rust: 0, grow: 0, ex: 99 }).slab(.52, 1, .86, .74, 1.045, .9, .001)
  for (let i = 0; i < 3; i++) {
    g.set(PAPER, [1.05, 1, .9], { rust: 0, grow: 0, ex: 99 }).slab(.4 + i * .17, 1.26, .85, .51 + i * .17, 1.78, .856,
      .001)
    for (let q = 0; q < 4; q++) {
      const y = 1.275 + q * .126
      const x = .455 + i * .17
      const v = r.r(.5, .8)
      g.set(PAPER, [.26, .25, .23], { rust: 0, grow: 0, ex: 99 }).slab(x - .045, y, .856, x + .045, y + .11, .857, 0)
      g.set(PAPER, [v, v * .96, v * .88], { rust: 0, grow: 0, ex: 99 }).slab(x - .016, y + .045, .857, x + .016,
        y + .09, .8585, .012).slab(x - .034, y, .857, x + .034, y + .032, .858, .008)
    }
  }
  g.solid = true
  g.set(STEEL, [1.2, 1.2, 1.2], NEAT).cyl([-.5, .05, .45], [-.5, .42, .45], .04, .04, 12)
  g.set(TIMBER, [.9, .6, .38], NEAT).cyl([-.5, .42, .45], [-.5, .47, .45], .17, .165, 24)
  g.hit(.62, 1, .45, .66, 2, .82)
  g.hit(0, 1, .04, 1.9, 2, .06)
  g.hit(-.92, 1, .45, .06, 2, .85)
  g.hit(-.5, .24, .45, .32, .48, .32)
  if (on) c.lamp([-.2, 1.7, .55], [.3, .26, .19], on, 3.5)
  c.use('booth', [-.5, .6, .45], { on: on ? 1 : 0, f: [1, 0, 0] })
  c.use('tray', [.63, 1.02, .88])
}

export const TOWN = {
  diner(k) { // booths, a counter, and a coffee machine that has outlived its customers
    const { c, g, r, W, D, H, T } = k
    const col = r.pick([[.75, .12, .08], [.1, .45, .42], [.75, .45, .1], [.22, .3, .55]])
    const X = W >= D
    const L = X ? W : D
    const Q = X ? D : W
    const warm = [1, .74, .45]
    const n = Math.max(2, Math.floor((L - 4.5) / .8))
    g.push()
    if (!X) g.move(W, 0, 0).rotY(-Math.PI / 2)
    // the counter stands free, stools on one side, the machine on the other
    const z = Q / 2 + .1
    const a = L / 2 - n * .4
    const b = L / 2 + n * .4
    counter(c, col, a, b, z)
    for (let i = 0; i < n; i++) {
      const x = a + .4 + i * .8
      if (r.chance(.12)) continue
      g.set(STEEL, [1.4, 1.4, 1.4], NEAT).cyl([x, 0, z - .85], [x, .03, z - .85], .2, .18, 20).cyl([x, 0, z - .85], [x,
        .66, z - .85], .035, .035, 10).cyl([x, .64, z - .85], [x, .68, z - .85], .19, .19, 20)
      g.set(CERAMIC, col.map(v => v * 1.3), VINYL).lathe(x, .675, z - .85, [[.185, 0], [.2, .02], [.2, .045], [.18,
        .075], [.12, .087], [0, .08 - r.r(0, .02)]], 22)
      g.hit(x, .38, z - .85, .32, .76, .32)
    }
    coffee(c, a + .65, 1.043, z + .08, r.pick(['MAMA ODE', 'STRONG', 'FRESH TODAY']))
    g.set(CERAMIC, [.12, .06, .03], { rust: 0 }).cyl([a + .42, 1.09, z - .22], [a + .42, 1.25, z - .22], .07, .08, 16)
      .cyl([a + .78, 1.09, z - .22], [a + .78, 1.25, z - .22], .07, .08, 16)
    c.use('look', [a + .6, 1.4, z - .3], { what: 'coffee', label: 'The coffee machine' })
    pie(g, b - .7, 1.043, z - .05, r)
    for (let i = 0; i < n; i += 2) {
      g.set(CERAMIC, r.pick([[1.4, 1.35, 1.2], [.5, .12, .08]]), NEAT).lathe(a + 1.5 + i * .5, 1.05,
        z - .2 + r.r(0, .1), [[0, .004], [.034, .003], [.04, .09], [.037, .092], [.034, .014], [0, .012]], 12)
    }
    c.surf([L / 2, 1.06, z])
    c.surf([b - 1.2, 1.06, z + .1])
    for (let x = a + .9; x < b; x += 2.5) pendant(k, x, 2.1, z - .1, warm)
    g.pop()
    let i = 0
    k.each(u => {
      const t = i++
      if (t === 0) {
        const s = c.lampState(.95)
        neon(k, r.pick(['THE LONG NIGHT', 'STARLIGHT', 'AFTER WATCH', 'EGGS ALL DAY', 'MAMA ODE']), 0, 2.35, .03, .36,
          r.pick(NEON), s)
      }
      if (t === 2) { // jukebox
        g.set(TIMBER, [1.7, .9, .5], NEAT).slab(-.45, 0, .05, .45, 1.15, .6, .04)
        g.set(GLOW, [1, .5, .12], { ex: 1, rust: 0, grow: 0 })
        const P = []
        for (let q = 0; q <= 14; q++) {
          P.push([-Math.cos(q / 14 * Math.PI) * .42, 1.1 + Math.sin(q / 14 * Math.PI) * .42, .5])
        }
        g.tube(P, .035, 8)
        g.set(TIMBER, [1.4, .7, .4], NEAT).cyl([0, 1.1, .1], [0, 1.1, .45], .4, .4, 26)
        g.set(GLOW, [.1, .5, .6], { ex: 1, rust: 0, grow: 0 }).cyl([0, 1.12, .45], [0, 1.12, .46], .28, .28, 24)
        g.set(STEEL, [1.4, 1.4, 1.4], NEAT)
        for (let q = 0; q < 7; q++) g.slab(-.34 + q * .1, .2, .6, -.28 + q * .1, .75, .62, .006)
        g.hit(0, .75, .33, .9, 1.5, .56)
        c.use('radio', [0, 1.1, .6], { juke: 1 })
        c.lamp([0, 1.2, .9], [.9, .5, .2], 1, 5)
        return
      }
      if (t === 0 || r.chance(.85)) { // a booth, end on to the wall
        for (const s of [-1, 1]) {
          const v = col.map(q => q * 1.3)
          const pale = [1.5, 1.42, 1.2]
          g.set(CERAMIC, v, VINYL).push().move(s * .93, .27, .705)
          cushion(g, r, .56, .19, 1.29, { ridges: 7, across: 'z', sag: .035, piping: pale, split: .3 })
          g.pop()
          g.set(PANEL, col.map(q => q * .5), NEAT).slab(s * 1.25 - .025, .02, .06, s * 1.25 + .025, 1.1, 1.35, .012)
          g.set(CERAMIC, v, VINYL).push().move(s * 1.225, .76, .705).rotZ(s * 1.5708 + s * .06)
          cushion(g, r, .66, .13, 1.27, { ridges: 7, across: 'z', sag: .012, piping: pale, split: .15 })
          g.pop()
          g.set(STEEL, [1.5, 1.5, 1.45], NEAT).slab(s * 1.245 - .035, 1.095, .055, s * 1.245 + .035, 1.115, 1.355, .006)
          g.set(PANEL, [.2, .2, .2], NEAT).slab(s * .95 - .25, 0, .1, s * .95 + .25, .25, 1.3, .02)
          g.hit(s * 1.02, .3, .7, .62, .6, 1.3)
          g.hit(s * 1.24, .6, .7, .14, 1.15, 1.3)
        }
        g.set(CERAMIC, [1.25, 1.2, 1.05], { rust: 0, grow: .15, ex: 4 }).slab(-.4, .71, .06, .4, .75, 1.25, .015)
        g.set(STEEL, [1.3, 1.3, 1.3], NEAT).cyl([0, 0, .9], [0, .71, .9], .035, .035, 10)
        g.hit(0, .38, .65, .8, .76, 1.2)
        g.set(PAPER, [.95, .9, .75], NEAT).box(r.r(-.15, .15), .754, .7, .14, .006, .2, .001)
        g.set(CERAMIC, [.7, .12, .08], NEAT).cyl([.2, .75, .25], [.2, .9, .25], .03, .02, 10)
        c.surf([-.1, .76, .9])
        if (r.chance(.5)) pendant(k, 0, 1.75, .7, warm)
      }
    })
  },
  cinema(k) { // a dark hall with raised rows, and a screen for the films of src/game/cinema.js
    // screen on the short wall at x = 0
    const { c, g, r, W, D, H, T } = k
    const dice = diceFor('sales hall', k.room.seed)
    const X = W >= D
    const L = X ? W : D
    const Q = X ? D : W
    g.push()
    if (!X) g.move(W, 0, 0).rotY(-Math.PI / 2)
    const flip = r.chance(.5)
    if (flip) g.move(L, 0, Q).rotY(Math.PI)
    const on = r.chance(.6)
    const sw = Math.min(Q - 2, 9)
    const z = Q / 2
    const rows = Math.floor((L - 6.6) / 1.05)
    const n = Math.floor((Q - 3.6) / .62 / 2)
    const red = r.pick([[.5, .05, .04], [.5, .05, .04], [.08, .16, .34], [.1, .3, .16]])
    g.set(TIMBER, [1.1, .8, .5], NEAT).slab(.3, 0, 1.2, 1.7, .32, Q - 1.2, .03)
    g.hit(1, .16, z, 1.4, .32, Q - 2.4)
    g.solid = false
    g.set(CERAMIC, [1.2, 1.2, 1.15], { ex: 2, rust: 0, grow: .1 }).slab(.34, 1.6, z - sw / 2, .38, 1.6 + sw * .5,
      z + sw / 2, .004)
    g.solid = true
    g.set(FABRIC, red, O)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        g.cyl([.45 + (i & 1) * .12, .3, z + s * (sw / 2 + .12 + i * .13)], [.4 + (i & 1) * .1, 1.6 + sw * .5 + .5,
          z + s * (sw / 2 + .12 + i * .13)], .09, .075, 8)
      }
    }
    g.slab(.3, 1.6 + sw * .5 + .15, z - sw / 2 - .9, .7, 1.6 + sw * .5 + 1, z + sw / 2 + .9, .05)
    for (let i = 0; i < rows; i++) {
      const x = 4.6 + i * 1.05
      const y = i * .16
      if (i) {
        g.set(FABRIC, [.16, .05, .05], O).slab(x - .5, 0, T + 1.1, x + .55, y, Q - T - 1.1, .01)
        g.hit(x + .025, y / 2, z, 1.05, y, Q - 2 * T - 2.2)
      }
      for (const s of [-1, 1]) {
        for (let q = 0; q <= n; q++) {
          const w = z + s * (.75 + q * .62)
          g.push().move(x, y, w - s * .31)
          standard(g, q ? 0 : -s)
          g.pop()
          if (q === n) break
          if (q === 0 && i & 1 && i < 8) {
            c.use('seat', [x - .12, y + .6, z + s * .75], { what: 'cineseat', f: [-1, 0, 0] })
          }
          if (dice.chance(.04)) continue
          g.push().move(x, y, w)
          chair(g, red, dice.chance(.82) ? dice.r(.9, 1) : dice.r(0, .06))
          g.pop()
        }
      }
      for (const s of [-1, 1]) {
        g.hit(x + .14, y + .45, z + s * (.75 + (n - 1) * .31), .42, .9, n * .62)
      }
      if (i % 2 === 0) {
        g.solid = false
        g.set(LAMP, [1, .5, .2], { ex: 1 })
        for (const s of [-1, 1]) g.box(x - .5, y + .05, z + s * .42, .02, .03, .08, .004)
        g.solid = true
      }
    }
    // the lever that starts the reel, on a stand of its own
    c.lamp([L / 2, .8, z], [.5, .25, .1], 1, 9)
    c.surf([1, .33, z + 1])
    c.surf([1, .33, z - 2])
    {
      const a = z + 2.1
      g.set(PANEL, [.62, .55, .42], O).slab(2.3, 0, a - .17, 2.56, .92, a + .17, .02).slab(2.26, .92, a - .21, 2.62,
        .97, a + .21, .012)
      g.hit(2.43, .5, a, .3, 1, .36)
      g.solid = false
      g.set(STEEL, [1.6, 1.2, .6], NEAT).cyl([2.44, .97, a], [2.36, 1.2, a], .013, .011, 8)
      g.set(CERAMIC, [.75, .1, .07], { ...NEAT, ex: 2 }).blob(2.355, 1.215, a, .032, .032, .032, 12, 0)
      g.set(LAMP, on ? [1, .6, .25] : [.14, .12, .1], { ex: on ? 1 : 0 }).cyl([2.54, .97, a + .13], [2.54, .985,
        a + .13], .016, .016, 10)
      g.solid = true
      const h = sw * .5
      c.use('reel', [2.42, 1.15, a], { on,
        scr: [g.pt([.39, 1.6, z + sw / 2]), g.pt([.39, 1.6, z - sw / 2]), g.pt([.39, 1.6 + h, z + sw / 2])],
        eye: g.pt([L - .3, 5.25, z]) })
    }
    {
      const x = L - .25
      g.solid = false
      g.set(CERAMIC, [.03, .03, .03], NEAT).slab(x, 5, z - .5, x + .03, 5.5, z + .5, .01)
      if (on) {
        g.set(LAMP, [.85, .95, 1], { ex: 1 }).cyl([x - .02, 5.25, z], [x, 5.25, z], .09, .09, 18)
        c.lamp([x - .5, 5.25, z], [.5, .6, .7], 1, 7)
      }
      g.solid = true
    }
    g.pop()
    let i = 0
    k.each(() => {
      if (i++ < 2) {
        g.push().move(0, 1.2, .02)
        g.set(PANEL, [.7, .5, .2], NEAT).slab(-.45, 0, 0, .45, 1.2, .04, .01)
        g.set(PAPER, r.pick([[.9, .5, .3], [.4, .6, .7], [.8, .75, .5]]), NEAT).slab(-.4, .05, .04, .4, 1.15, .05, .002)
        const tt = ['LANDFALL', 'THE TIDE', 'TWO MOONS', 'ORDINARY RAIN', 'LAST SUMMER']
        r.pick(tt)
        text(g, tt[(numberOf('film shown', k.room.seed) + i - 1) % 5], 0, .22, .054, .1, [.08, .06, .05])
        g.pop()
      }
    })
  },
  // an arcade: shopfronts both ways round, a gallery above nobody reaches, something planted in the middle
  mall(k) {
    const { c, g, r, W, D, H, T } = k
    const SHOPS = r.shuffle(['TAILOR', 'RECORDS', 'TOYS', 'BARBER', 'SEEDS', 'SHOES', 'CLOCKS', 'BOOKS', 'SWEETS',
      'REPAIRS', 'FLOWERS', 'HATS', 'OPTICIAN', 'PAWN'])
    let i = 0
    let nb = 0
    k.each(() => {
      if (nb++ === 1) {
        const br = diceFor('photo booth', k.room.seed)
        const was = g.rng
        g.rng = br
        booth(k, br)
        g.rng = was
        return
      }
      const s = SHOPS[i % SHOPS.length]
      const on = c.lampState(.75)
      const col = NEON[i++ % NEON.length]
      const a = 1.32
      const t = r.pick([[.6, .16, .1], [.14, .36, .3], [.2, .26, .42], [.65, .45, .15]])
      g.set(TIMBER, [1.3, .85, .55], O).slab(-a, 0, 0, -a + .12, 2.7, .75, .02).slab(a - .12, 0, 0, a, 2.7, .75, .02)
        .slab(-a, 2.35, 0, a, 2.75, .75, .02).slab(-a, 0, 0, a, .5, .75, .02)
      g.hit(0, 1.35, .37, a * 2, 2.7, .76)
      neon(k, s, 0, 2.55, .77, .26, col, on)
      g.set(CERAMIC, [.2, .18, .16], NEAT).slab(-a + .12, .5, 0, a - .12, 2.35, .03, .004)
      for (let q = 0; q < 6; q++) {
        g.push().move(-a + .22 + q * .44, 3.2, .02).rotX(.4)
        g.set(FABRIC, q & 1 ? [1.2, 1.1, .9] : t, O).slab(-.22, 0, 0, .22, .02, 1.25, .004).slab(-.22, -.16, 1.235, .22,
          .02, 1.25, .004)
        g.pop()
      }
      if (on) {
        g.solid = false
        g.set(LAMP, [1, .8, .55], { ex: on }).slab(-.9, 2.28, .3, .9, 2.33, .4, .01)
        g.solid = true
        c.lamp([0, 2.1, .5], [.8, .62, .4], on, 5)
      }
      const y = .5
      shopWindow(c, diceFor('shop window', k.room.seed, i), s)
      c.surf([r.r(-.8, .8), y + .02, .62])
      g.set(PANEL, [1, .95, .8], O).slab(-1.5, 4.15, 0, 1.5, 4.3, 1.1, .03)
      g.set(STEEL, [1.2, 1, .6], NEAT)
      for (const h of [.5, 1]) {
        g.cyl([-1.5, 4.3 + h, 1.05], [1.5, 4.3 + h, 1.05], .022, .022, 7)
      }
      for (let x = -1.5; x < 1.6; x += .5) g.cyl([x, 4.3, 1.05], [x, 5.3, 1.05], .014, .014, 6)
    })
    const x = W / 2
    const z = D / 2
    const R = Math.min(1.7, Math.min(W, D) * .16)
    g.set(CERAMIC, [.9, .86, .76], O).lathe(x, 0, z, [[R, 0], [R + .08, .1], [R + .02, .42], [R + .1, .5], [R - .22,
      .5], [R - .25, .3], [0, .3]], 36)
    const dry = r.chance(.6)
    if (dry) {
      g.set(DIRT, [1, 1, 1], O).blob(x, .28, z, R - .25, .16, R - .25, 18, .1, true)
      for (let i = 0; i < 16; i++) {
        const a = r.r(0, 6.28)
        const q = Math.sqrt(r.f()) * (R - .4)
        c.plant([x + Math.cos(a) * q, .4, z + Math.sin(a) * q], r.r(.35, .9))
      }
    } else {
      g.set(STEEL, [.5, .9, .75], O).lathe(x, .3, z, [[.3, 0], [.12, .3], [.12, .9], [.7, 1.1], [.72, 1.15], [.1, 1.1],
        [.08, 1.6], [.34, 1.7], [0, 1.72]], 28)
      if (chanceOf('spring', k.room.seed) < .65) {
        c.use('spring', [x, .5, z], { rim: R - .45 })
        g.set(M.WATER, [1, 1, 1], { rust: 0, grow: 0 })
        const q = R - .235
        const P = i => [x + Math.cos(i / 32 * 6.2832) * q, .43, z + Math.sin(i / 32 * 6.2832) * q]
        for (let i = 0; i < 32; i++) {
          const a = P(i)
          const b = P(i + 1)
          const o = [x, .43, z]
          g.quad(b, a, o, o, [0, 1, 0], [b[0], b[2], a[0], a[2], x, z, x, z])
        }
      } else {
        c.use('look', [x, .5, z], { what: 'fountain', label: 'The fountain', rim: R - .45 })
      }
    }
    g.hit(x, .25, z, R * 1.75, .5, R * 1.75)
    g.hit(x, .25, z, R * 2.1, .5, R * .8)
    g.hit(x, .25, z, R * .8, .5, R * 2.1)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.5708 + .785
      const q = R + 1.5
      if (x + Math.cos(a) * q < 2.6 || z + Math.sin(a) * q < 2.6) continue
      g.push().move(x + Math.cos(a) * q, 0, z + Math.sin(a) * q).rotY(-a + 1.5708)
      bench(c, 1.6, 'arcade')
      g.pop()
    }
    {
      const q = diceFor('bench in the square', k.room.seed)
      const v = W >= D
      const lit = q.chance(.85) ? q.pick([-1, 1]) : 0
      for (const e of [-1, 1]) {
        g.push().move(x + (v ? e * (R + .75) : 0), 0, z + (v ? 0 : e * (R + .75)))
        lantern(c, e === lit ? 1 : 0)
        g.pop()
      }
    }
    const m = Math.max(1, Math.round(Math.max(W, D) / 7))
    for (let i = 0; i < m; i++) {
      const f = (i + .5) / m
      const p = W >= D ? [W * f, z] : [x, D * f]
      const s = c.lampState(.7)
      g.solid = false
      g.set(STEEL, [1.2, 1, .6], NEAT).cyl([p[0], 5.4, p[1]], [p[0], H, p[1]], .012, .012, 6, false)
      g.set(LAMP, s ? [1, .82, .58] : [.09, .09, .09], { ex: s })
      for (let j = 0; j < 6; j++) {
        g.blob(p[0] + Math.cos(j * 1.047) * .4, 5.4, p[1] + Math.sin(j * 1.047) * .4, .11, .11, .11, 12, 0)
      }
      g.solid = true
      if (s) c.lamp([p[0], 5.1, p[1]], [3, 2.4, 1.6], s, 14)
    }
  }
}
