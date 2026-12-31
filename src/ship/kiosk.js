// The kiosks of the great halls, made by the people aboard out of old cargo containers: one long side cut open and
// propped up as a roof, a counter of planks, shelves, stools, bulbs on a wire.
// The planner says where they stand and what they sold (src/plan/kiosks.js). A container is 3.4 m long, 2 m deep and
// 2.35 m high; it opens towards +z. Dice of its own.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, TIMBER, PAPER, RUBBER, DIRT } = M
const OLD = { rust: .85, grow: .4 }
const WORN = { rust: .3, grow: .25 }
const NO = { rust: 0, grow: 0 }
const IRON = [.62, .6, .58]
const COATS = [[.34, .4, .36], [.46, .24, .16], [.3, .36, .44], [.52, .44, .26], [.4, .4, .38]]
const OAK = [.86, .6, .4]

const NAMES = {
  coffee: ['HALF A CUP', 'THE URN', 'COFFEE'],
  noodles: ['LONG NOODLES', 'STEAM', 'NOODLES'],
  snacks: ['SMALL HUNGER', 'BITES', 'SNACKS'],
  drinks: ['THE TAP', 'COLD ONES', 'DRINKS'],
  flowers: ['CUT AND POTTED', 'GREEN THINGS', 'FLOWERS'],
  'small repairs': ['FIXED BY NOON', 'SOLES AND ZIPS', 'SMALL REPAIRS'],
  magazines: ['OLD NEWS', 'PAPER', 'MAGAZINES'],
  fruit: ['PICKED TODAY', 'RIPE ENOUGH', 'FRUIT']
}

const bottle = (g, x, y, z, h, t) =>
  g.set(CERAMIC, t, { ...NO, ex: 2 }).lathe(x, y, z, [[0, 0], [h * .17, 0], [h * .17, h * .62], [h * .07, h * .8], [
    h * .07,
    h
  ], [0, h]], g.low ? 8 : 12)

const pot = (g, x, y, z, R, h, t) => {
  g.set(STEEL, t, WORN).lathe(x, y, z, [[0, 0], [R, 0], [R, h], [R + .012, h], [R + .012, h + .012], [R - .012,
    h + .012], [R - .015, .03], [0, .03]], g.low ? 12 : 20)
  for (const s of [-1, 1]) {
    g.slab(x + s * R - .02, h * .7 + y, z - .035, x + s * (R + .035) + .02, h * .7 + y + .015, z + .035, .004)
  }
}

const box = (g, r, x, y, z, w, h, d) => {
  g.set(TIMBER, [1.05, .78, .52], WORN)
  const t = .014
  g.slab(x - w / 2, y, z - d / 2, x + w / 2, y + t, z + d / 2, .002)
  for (const s of [-1, 1]) {
    g.slab(x - w / 2, y, z + s * d / 2 - t / 2, x + w / 2, y + h, z + s * d / 2 + t / 2, .002)
    g.slab(x + s * w / 2 - t / 2, y, z - d / 2, x + s * w / 2 + t / 2, y + h, z + d / 2, .002)
  }
}

// what is left of the goods. On the counter (y, about .5 deep) and on a shelf (y, .26 deep)
const GOODS = {
  coffee(g, r, c, at) {
    at.count(4, (x, y, z) => {
      g.set(CERAMIC, [1, .96, .86], { ...NO, ex: 4 }).lathe(x, y, z, [[0, 0], [.03, 0], [.042, .075], [.037, .075], [
        .026,
        .01
      ], [0, .01]], 12)
    })
    at.big((x, y, z) => {
      g.set(STEEL, [1.25, 1.2, 1.1], WORN).lathe(x, y, z, [[0, 0], [.17, 0], [.17, .04], [.145, .06], [.145, .46], [.12,
        .52], [.03, .55], [.03, .59], [0, .59]], 20).cyl([x, y + .12, z + .14], [x, y + .12, z + .21], .012, .012, 8)
      g.set(RUBBER, [.2, .2, .2], NO).slab(x - .008, y + .12, z + .17, x + .008, y + .17, z + .185, .002)
    })
    at.shelf((x, y, z) =>
      g.set(PAPER, r.pick([[.6, .42, .26], [.75, .66, .5], [.4, .3, .24]]), NO).slab(x - .045, y, z - .03, x + .045,
        y + r.r(.13, .19), z + .03, .006)
    )
  },
  noodles(g, r, c, at) {
    at.count(4,
      (x, y, z) =>
        g.set(CERAMIC, r.pick([[.95, .92, .82], [.5, .62, .7], [.72, .28, .18]]), { ...NO, ex: 4 }).lathe(x, y, z, [[0,
          0], [.04, 0], [.05, .012], [.085, .07], [.08, .07], [.045, .02], [0, .02]], 16))
    at.big((x, y, z) => {
      pot(g, x, y, z, .19, .26, [1, 1, 1])
      g.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([x + .05, y + .1, z], [x + .24, y + .43, z + .05], .008, .008, 6)
    })
    at.shelf((x, y, z) =>
      g.set(PAPER, r.pick([[.85, .6, .25], [.8, .3, .2], [.85, .8, .62]]), NO).slab(x - .06, y, z - .06, x + .06,
        y + .05 * r.i(1, 4), z + .06, .006)
    )
  },
  snacks(g, r, c, at) {
    at.count(3, (x, y, z) => {
      g.set(CERAMIC, [.72, .8, .76], { ...NO, ex: 2 }).lathe(x, y, z, [[0, 0], [.08, 0], [.085, .02], [.085, .17], [.06,
        .2], [.06, .215], [0, .215]], 16)
      g.set(STEEL, IRON, WORN).cyl([x, y + .215, z], [x, y + .235, z], .066, .066, 14)
    })
    at.big((x, y, z) => {
      box(g, r, x, y, z, .5, .09, .34)
      for (let i = 0; i < 9; i++) {
        if (r.chance(.6)) {
          g.set(PAPER, r.pick([[.8, .28, .18], [.86, .7, .28], [.3, .46, .56]]), NO).slab(x - .2 + (i % 3) * .15,
            y + .02, z - .13 + (i / 3 | 0) * .1, x - .09 + (i % 3) * .15, y + .05, z - .05 + (i / 3 | 0) * .1, .008)
        }
      }
    })
    at.shelf((x, y, z) =>
      g.set(STEEL, r.pick([[1.2, .5, .3], [.5, .8, .85], [1.1, .95, .5]]), WORN).cyl([x, y, z], [x, y + .11, z], .04,
        .04, 12)
    )
  },
  drinks(g, r, c, at) {
    const T = [[.12, .3, .16], [.34, .2, .1], [.5, .56, .52]]
    at.count(5, (x, y, z) => bottle(g, x, y, z, r.r(.22, .3), r.pick(T)))
    at.big((x, y, z) => {
      box(g, r, x, y, z, .42, .2, .3)
      for (let i = 0; i < 6; i++) {
        if (r.chance(.7)) {
          bottle(g, x - .13 + (i % 3) * .13, y + .015, z - .07 + (i / 3 | 0) * .14, .27, T[i % 3])
        }
      }
    })
    at.shelf((x, y, z) => bottle(g, x, y, z, r.r(.2, .28), r.pick(T)))
  },
  flowers(g, r, c, at) {
    const clay = (x, y, z, R) => {
      g.set(CERAMIC, [.72, .36, .2], { rust: 0, grow: .6 }).lathe(x, y, z, [[0, 0], [R * .7, 0], [R * .95, R * 1.5], [
        R * 1.1,
        R * 1.5
      ], [R * 1.1, R * 1.8], [R * .95, R * 1.8], [R * .9, R * 1.6], [0, R * 1.6]], 14)
      if (r.chance(.6)) {
        c.plant([x, y + R * 1.6, z], R * r.r(2.6, 4.2), r.pick(['fern', 'broad', 'blade']))
      }
    }
    at.count(4, (x, y, z) => clay(x, y, z, r.r(.06, .085)))
    at.big((x, y, z) => clay(x, y, z, .14))
    at.shelf((x, y, z, i) => i % 2 || clay(x, y, z, .05))
  },
  'small repairs'(g, r, c, at) {
    at.count(3, (x, y, z) => {
      g.set(STEEL, IRON, WORN).slab(x - .1, y, z - .012, x + .06, y + .02, z + .012, .004)
      g.set(TIMBER, [.8, .4, .25], WORN).cyl([x + .06, y + .012, z], [x + .16, y + .012, z], .014, .012, 8)
    })
    at.big((x, y, z) => {
      g.set(STEEL, IRON, WORN).slab(x - .15, y, z - .09, x + .15, y + .03, z + .09, .008).cyl([x, y, z], [x, y + .3, z],
        .02, .016, 8).slab(x - .035, y + .29, z - .12, x + .035, y + .33, z + .1, .014) /* a last for boots */
      g.set(FABRIC, [.3, .2, .14], NO).slab(x - .045, y + .33, z - .11, x + .045, y + .4, z + .12, .03).slab(x - .043,
        y + .38, z - .11, x + .043, y + .58, z - .01, .03)
    })
    at.shelf((x, y, z) => {
      g.set(TIMBER, [.95, .7, .45], WORN).slab(x - .055, y, z - .08, x + .055, y + .085, z + .09, .004)
      g.set(STEEL, [1.5, 1.2, .6], WORN).blob(x, y + .045, z + .097, .01, .01, .01, 6, 0)
    })
  },
  magazines(g, r, c, at) {
    const paper = [[.85, .8, .68], [.6, .2, .16], [.24, .36, .48], [.8, .66, .3]]
    const pile = (x, y, z, w, d) => {
      for (let i = 0, n = r.i(2, 6), h = 0; i < n; i++) {
        const e = r.r(.008, .02)
        g.push().move(x, y + h, z).rotY(r.r(-.14, .14))
        g.set(PAPER, r.pick(paper), NO).slab(-w / 2, 0, -d / 2, w / 2, e, d / 2, .001)
        g.pop()
        h += e
      }
    }
    at.count(4, (x, y, z) => pile(x, y, z, .21, .28))
    at.big((x, y, z) => {
      g.set(STEEL, IRON, WORN).cyl([x, y, z], [x, y + .55, z], .012, .012, 8).cyl([x, y, z], [x, y + .015, z], .12, .12,
        16)
      for (let i = 0; i < 6; i++) {
        g.push().move(x, y + .12 + (i >> 1) * .15, z).rotY(i * 3.14 + .5 * (i >> 1))
        g.set(PAPER, r.pick(paper), NO).slab(-.07, 0, .03, .07, .14, .036, .001)
        g.pop()
      }
    })
    at.shelf((x, y, z) => pile(x, y, z, .16, .2))
  },
  fruit(g, r, c, at) {
    const tray = (x, y, z, w, d) => {
      box(g, r, x, y, z, w, .08, d)
      for (let i = r.i(2, 8); i--;) {
        g.set(DIRT, r.pick([[.34, .2, .1], [.24, .16, .1], [.4, .3, .12]]), { rust: 0, grow: .7 }).blob(
          x + r.r(-w * .4, w * .4),
          y + .035,
          z + r.r(-d * .36, d * .36),
          .03,
          .022,
          .03,
          8,
          .25
        )
      }
    } /* shrivelled long ago */
    at.count(3, (x, y, z) => tray(x, y, z, .3, .26))
    at.big((x, y, z) => {
      g.set(STEEL, IRON, WORN).cyl([x, y, z], [x, y + .03, z], .1, .1, 16).slab(x - .02, y, z - .02, x + .02, y + .36,
        z + .02, .004).slab(x - .22, y + .35, z - .012, x + .22, y + .37, z + .012, .003)
      for (const s of [-1, 1]) {
        g.lathe(x + s * .2, y + .2 + s * .03, z, [[0, 0], [.07, .012], [.09, .035], [.088, .035], [.068, .016], [0,
          .006]], 14).cyl([x + s * .2, y + .235 + s * .03, z], [x + s * .2, y + .36, z], .003, .003, 5)
      }
    })
    at.shelf((x, y, z, i) => i % 3 || tray(x, y, z, .24, .18))
  }
}

export function kiosk(k, sells, X, Z, seed) {
  const { c, g } = k
  const r = new Dice(seed)
  const was = [c.r, g.rng, g.solid]
  const W = 1.7
  const D = 1
  const H = 2.35
  const t = r.pick(COATS).map(v => v * r.r(.9, 1.1))
  const trade = NAMES[sells]
  const back = r.chance(.5)
  c.r = g.rng = r
  g.push().move(X, 0, Z)
  if (back) g.rotY(Math.PI)
  g.solid = true
  // The container: corner posts, rails, folded sheet on three sides
  g.set(PANEL, t.map(v => v * .8), OLD)
  for (const x of [-W, W]) {
    for (const z of [-D, D]) g.slab(x - .06, 0, z - .06, x + .06, H, z + .06, .012)
  }
  for (const z of [-D, D]) {
    for (const y of [0, H - .12]) g.slab(-W, y, z - .05, W, y + .12, z + .05, .01)
  }
  for (const x of [-W, W]) {
    for (const y of [0, H - .12]) g.slab(x - .05, y, -D, x + .05, y + .12, D, .01)
  }
  g.set(PANEL, t, OLD)
  const fold = g.low > 1 ? .42 : .21
  const wave = (len, put) =>
    r.apart(() => {
      const n = Math.round(len / fold)
      const d = len / n
      for (let i = 0; i < n; i++) {
        put(-len / 2 + i * d, -len / 2 + (i + 1) * d, i & 1 ? .028 : 0)
      }
    }) /* fewer folds on a phone, so apart from the other dice */
  wave(2 * W - .12, (a, b, o) => g.slab(a, .1, -D - .02 + o, b, H - .1, -D + .01 + o, .006))
  for (const s of [-1, 1]) {
    wave(2 * D - .12, (a, b, o) => g.slab(s * (W - o) - .015, .1, a, s * (W - o) + .015, H - .1, b, .006))
  }
  wave(2 * W - .12, (a, b, o) => g.slab(a, .1, D - .03 + o, b, .92, D + o, .006))
  g.set(PANEL, t.map(v => v * .7), OLD).slab(-W, H - .03, -D, W, H, D, .008)
  g.set(TIMBER, [.5, .38, .28], { rust: 0, grow: .5 }).slab(-W + .05, .05, -D + .05, W - .05, .09, D - .05, .004)
  // The side that was cut out: hinged at the top, held up by two bars. It is the roof over whoever stands there
  g.push().move(0, H - .02, D + .05).rotX(-.16)
  wave(2 * W - .1,
    (a, b, o) => g.set(PANEL, t.map(v => v * .95), OLD).slab(a, -.015 + o * .6, 0, b, .012 + o * .6, 1.25, .005))
  g.set(STEEL, IRON, OLD).slab(-W + .05, -.04, 1.2, W - .05, .03, 1.25, .006)
  g.pop()
  g.solid = false
  g.set(STEEL, IRON, OLD)
  for (const s of [-1, 1]) {
    g.cyl([s * (W - .1), 1.35, D + .04], [s * (W - .1), H + .1, D + 1.12], .014, .014, 7)
  }
  // Counter: three planks, and what was sold
  g.solid = true
  for (let i = 0; i < 3; i++) {
    g.set(TIMBER, OAK.map(v => v * r.r(.8, 1.1)), WORN).slab(-W + .02, .95, D - .36 + i * .235, W - .02, .99,
      D - .36 + (i + 1) * .235 - .006, .006)
  }
  g.set(TIMBER, OAK.map(v => v * .7), WORN)
  for (const y of [1.25, 1.62]) {
    g.slab(-W + .08, y, -D + .04, W - .08, y + .025, -D + .32, .004)
  }
  g.solid = false
  g.set(STEEL, IRON, WORN)
  for (const x of [-1.1, 0, 1.1]) {
    for (const y of [1.25, 1.62]) {
      g.slab(x - .012, y - .14, -D + .04, x + .012, y, -D + .06, .002)
    }
  }
  const left = r.chance(.5) ? -1 : 1
  const at = { count: (n, put) => {
    for (let i = 0; i < n; i++) {
      const x = -left * (-.1 + (i + .5) * 1.35 / n) + r.r(-.05, .05)
      const z = D - .12 + r.r(-.12, .16)
      if (r.chance(.82)) put(x, .99, z)
    }
  }, big: put => put(left * 1.05, .99, D - .08), shelf: put => {
    for (const y of [1.275, 1.645]) {
      for (let i = 0; i < 13; i++) {
        if (r.chance(.5)) put(-1.45 + i * .24, y, -D + .18, i)
      }
    }
  } }
  GOODS[sells](g, r, c, at)
  // Its name on a board on the front, painted by hand, and what it sells on a smaller one at each end
  const on = c.lampState(.7)
  const name = r.pick(trade.slice(0, 2))
  const pale = r.pick([[.8, .74, .58], [.78, .62, .3], [.62, .68, .6]])
  const sign = (str, w, h, y) => {
    g.set(TIMBER, OAK.map(v => v * .6), WORN).slab(-w / 2 - .03, y - h / 2 - .03, 0, w / 2 + .03, y + h / 2 + .03, .022,
      .005)
    text(g, str, 0, y, .024, Math.min(h * .82, (w - .1) / str.length / .52), pale, { ink: 1, pad: 0, width: w })
  }
  g.push().move(0, 0, D + .032)
  sign(name, 1.9, .3, .56)
  g.pop()
  for (const s of [-1, 1]) {
    g.push().move(s * (W + .03), 0, 0).rotY(s * Math.PI / 2)
    sign(trade[2], 1.35, .24, 1.62)
    g.pop()
  }
  // Bulbs on a wire under the roof
  const wire = curve([[-W + .1, H - .02, D + .5], [-.6, H - .17, D + .55], [.5, H - .18, D + .55], [W - .1, H - .02,
    D + .5]], g.low ? 8 : 16)
  g.set(RUBBER, [.12, .12, .12], NO).tube(wire, .006, 5)
  for (let i = 0; i < 5; i++) {
    const x = -1.2 + i * .6
    const y = H - .19 + Math.abs(x) * .06
    const lit = on && r.chance(.8)
    g.set(STEEL, [1.4, 1.1, .6], WORN).cyl([x, y, D + .55], [x, y + .04, D + .55], .014, .014, 8)
    g.set(LAMP, lit ? [1, .72, .38] : [.09, .085, .08], { ...NO, ex: lit ? on : 0 }).blob(x, y - .03, D + .55, .027,
      .034, .027, 10, 0)
  }
  if (on) c.lamp([0, H - .3, D + .5], [2.6, 1.75, .85], on, 7)
  // A stovepipe where something was boiled, stools, and a crate behind the counter
  if (sells === 'coffee' || sells === 'noodles') {
    g.set(STEEL, [.4, .38, .36], OLD).cyl([left * 1.2, H, -.5], [left * 1.2, H + .75, -.5], .07, .07, 12).lathe(
      left * 1.2,
      H + .8,
      -.5,
      [[.13, 0], [0, .08]],
      12
    )
  }
  g.solid = true
  for (const x of [-1.05, -.15, .8]) {
    if (r.chance(.25)) continue
    const u = x + r.r(-.12, .12)
    const z = D + .85 + r.r(-.05, .2)
    g.set(TIMBER, OAK.map(v => v * .8), WORN).cyl([u, .6, z], [u, .64, z], .17, .17, 16)
    g.set(STEEL, IRON, OLD)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + .4
      g.cyl([u + Math.cos(a) * .2, 0, z + Math.sin(a) * .2], [u + Math.cos(a) * .08, .6, z + Math.sin(a) * .08], .012,
        .012, 6)
    }
    g.hit(u, .32, z, .36, .64, .36)
  }
  g.hit(0, H / 2, 0, 2 * W + .12, H, 2 * D + .1)
  c.surf([-left * .5, .995, D + .1])
  c.use('look', [0, 1.1, D + .2], { what: 'kiosk', label: 'The stall: ' + trade[2].toLowerCase() })
  g.pop()
  ;[c.r, g.rng, g.solid] = was
}
