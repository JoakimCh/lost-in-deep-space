// What makes a galley belong to several cabins: a mug for everybody, tins on the shelf, and whose turn it is.
import { M, BLANK, curve } from './geo.js'
import { PROPS, towel } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, PAPER } = M
const TAU = Math.PI * 2
const WOOD = [1.2, .9, .58]
const N = { rust: 0, grow: .08 }
const S = { rust: .2, grow: .05 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const L4 = { rust: .12, grow: .12, ex: 4 }
const BRASS = [1.5, 1.12, .6]
const CREAM = [.95, .92, .82]
const GLAZE = [[.75, .2, .13], [.16, .4, .52], [.85, .6, .14], [.25, .45, .22], [.9, .87, .78], [.32, .3, .3], [.72,
  .45, .3], [.5, .62, .66]]
const NAMES = ['ANNA', 'IVO', 'MILA', 'TOMAS', 'JUN', 'ELSE', 'OSKAR', 'NADIA', 'PIA', 'LEV', 'RUTH', 'SAMI', 'BO',
  'INGA', 'KARL', 'YUN']
const JOBS = ['COOK', 'WASH', 'DRY', 'SWEEP']

const NOTE = [['WHO HAS', 'MY SPOON?'], ['THE PAN IS', 'NOT A LID'], ['LESS SALT', 'PLEASE'], ['HAPPY 70TH', 'RUTH!'], [
  'CAKE UNTIL',
  'IT IS GONE'
], ['RINSE', 'THEN LEAVE']]

// one band of a lathe, round on a phone too
export const spin = (g, n, [[q0, y0], [q1, y1]]) =>
  g.sheet(n, 1, (u, v) => {
    const q = q0 + (q1 - q0) * v
    const a = u * TAU
    return [Math.sin(a) * q, y0 + (y1 - y0) * v, Math.cos(a) * q]
  })

function mug(g, r, x, y, z, t) { // hung up by its handle, open to the room; (x, y) is the hook
  const R = r.r(.036, .043)
  const l = r.r(.078, .095)
  const a = r.r(-.18, .18)
  g.push().move(x, y, z).rotZ(a)
  g.set(CERAMIC, t, C2).tube(Array.from({ length: 11 }, (_, i) => {
    const q = i / 10 * Math.PI
    return [0, -.034 + Math.sin(q) * .032, l * .5 - Math.cos(q) * .027]
  }), .0055, 7)
  g.move(0, -.034 - R + .003, 0).rotX(Math.PI / 2)
  {
    const O = [[.0004, 0], [R * .82, 0], [R, .012], [R, l]]
    const I = [[R, l], [R - .005, l], [R - .005, .016], [.0004, .008]]
    for (const Q of [O, I]) {
      for (let i = 0; i < 3; i++) spin(g, 26, [Q[i], Q[i + 1]])
    }
  }
  if (r.chance(.45)) {
    const u = r.pick(GLAZE)
    g.set(CERAMIC, u, C2)
    for (const h of r.pick([[.55], [.4, .7], [.25]])) {
      spin(g, 26, [[R + .0006, l * h], [R + .0006, l * h + .009]])
    }
  }
  g.pop()
}

Object.assign(PROPS, alone({
  mugs(c) {
    const { g, r } = c
    const who = r.shuffle([...NAMES]).slice(0, 9)
    const hue = who.map(() => r.pick(GLAZE))
    const paint = r.pick([[.42, .56, .5], [.75, .55, .22], [.62, .24, .16], [.4, .48, .56]])
    g.solid = false
    // the shelf and its tins
    g.set(TIMBER, WOOD, N).slab(-1.2, 1.78, .012, .32, 1.806, .2, .004).slab(-1.2, 1.5, .012, .32, 1.6, .032, .003)
    g.set(STEEL, [.4, .4, .4], S)
    for (const x of [-1.05, -.44, .17]) {
      g.slab(x - .012, 1.62, .012, x + .012, 1.78, .018, 0).slab(x - .012, 1.772, .012, x + .012, 1.778, .18, 0).tube([[
        x,
        1.64,
        .02
      ], [x, 1.77, .16]], .006, 6)
    }
    {
      let x = -1.1
      for (const n of r.shuffle(['TEA', 'FLOUR', 'SALT', 'SUGAR', 'RICE', 'OATS', 'BEANS'])) {
        const w = r.r(.055, .075)
        const h = r.r(.12, .2)
        if (x + w * 2 > .28) break
        x += w
        if (r.chance(.88)) {
          g.set(CERAMIC, paint, L4).lathe(x, 1.807, .105, [[w - .002, 0], [w, .004], [w, h]], 24)
          g.set(STEEL, [1.3, 1.28, 1.2], S).lathe(x, 1.807, .105, [[w + .003, h - .016], [w + .003, h], [w - .006,
            h + .008], [.014, h + .012], [.012, h + .026], [0, h + .028]], 24)
          g.set(CERAMIC, CREAM, C2)
          {
            const b = .032
            const a0 = Math.asin(Math.min(.95, .04 / w))
            g.sheet(6, 1, (u, v) => {
              const a = -a0 + u * a0 * 2
              return [x + Math.sin(a) * (w + .0008), 1.807 + h * .5 - b / 2 + v * b, .105 + Math.cos(a) * (w + .0008)]
            })
          }
          text(g, n, x, 1.807 + h * .5, .105 + w + .0014, .02, CREAM, { ink: 1, pad: 0 })
        }
        x += w + r.r(.012, .04)
      }
    }
    // a hook and a name each
    for (let i = 0; i < 9; i++) {
      const x = -1.1 + i * .165
      text(g, who[i], x, 1.572, .0325, .02, WOOD.map(v => v * .5), { ink: 1, pad: .2 })
      g.set(STEEL, BRASS, S).tube(curve([[x, 1.535, .03], [x, 1.53, .06], [x, 1.518, .085], [x, 1.53, .1]], 7), .0032,
        5)
      if (r.chance(.78)) mug(g, r, x, 1.524, .03, hue[i])
    }
    // whose turn it is
    {
      const X = .85
      const Y = 1.62
      const w = .36
      const h = .27
      g.set(TIMBER, WOOD.map(v => v * .8), N).slab(X - w - .02, Y - h - .02, .012, X + w + .02, Y + h + .02, .024, .003)
      g.set(CERAMIC, CREAM, L4).slab(X - w, Y - h, .024, X + w, Y + h, .028, 0)
      const z = .0288
      const line = (a, b, d, e) => g.quad([a, b, z], [d, b, z], [d, e, z], [a, e, z], [0, 0, 1])
      const cx = i => X - .185 + i * .083
      const cy = j => Y + .115 - j * .072
      for (let i = 0; i < 7; i++) {
        text(g, String(i + 1), cx(i), Y + .19, .0282, .032, CREAM, { ink: 1, pad: 0 })
      }
      JOBS.forEach((t, j) => text(g, t, X - .285, cy(j), .0282, .026, CREAM, { ink: 1, pad: 0 }))
      g.set(CERAMIC, [.45, .43, .38], C2)
      for (let i = 0; i <= 7; i++) line(cx(i) - .0425, cy(3) - .036, cx(i) - .0405, Y + .215)
      for (let j = 0; j <= 4; j++) line(X - w + .02, cy(j) + .035, cx(6) + .0415, cy(j) + .037)
      const P = [0, 1, 2, 3, 4]
      const dot = (x, y, i) => {
        g.set(CERAMIC, GLAZE[[0, 1, 2, 3, 5][i]], C2).push().move(x, y, .0285).rotX(Math.PI / 2)
        spin(g, 18, [[.016, 0], [.016, .01]])
        spin(g, 18, [[.016, .01], [.0004, .012]])
        g.pop()
      }
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 4; j++) {
          if (r.chance(.93)) {
            dot(cx(i) + r.r(-.004, .004), cy(j) + r.r(-.004, .004), (i + j * 2) % 5)
          }
        }
      }
      for (const i of P) {
        const x = X - .3 + i * .142
        dot(x, Y - .218, i)
        text(g, who[i], x + .022 + who[i].length * .0062, Y - .218, .0282, .012, CREAM, { ink: 1, pad: 0 })
      }
    }
    // two notes, and the cloths under the hooks
    for (const [i, x, y] of [[0, .62, 1.21], [1, .98, 1.17]]) {
      if (r.chance(.8)) {
        const n = NOTE[(c.who[0] + i * 3) % 6]
        g.push().move(x, y, .013).rotZ(r.r(-.09, .09))
        g.set(PAPER, i ? [1, .9, .5] : [.85, .95, 1], { rust: 0, grow: .04, ex: BLANK }).quad([-.1, -.075, 0], [.1,
          -.075, .006], [.1, .075, 0], [-.1, .075, 0], [0, 0, 1])
        text(g, n[0], 0, .02, .0065, .024, i ? [.95, .86, .5] : [.8, .88, .92], { ink: 1, pad: 0 })
        text(g, n[1], 0, -.018, .0065, .024, i ? [.95, .86, .5] : [.8, .88, .92], { ink: 1, pad: 0 })
        g.set(STEEL, [1.4, .3, .2], S).blob(0, .064, .006, .006, .006, .005, 8, 0)
        g.pop()
      }
    }
    for (const x of [-.86, -.44, -.02]) {
      g.set(STEEL, BRASS, S).cyl([x, 1.23, .012], [x, 1.23, .018], .016, .016, 12).tube(
        curve([[x, 1.235, .016], [x, 1.215, .05], [x, 1.24, .066]], 6),
        .0045,
        6
      )
      if (r.chance(.7)) {
        towel(g, x, 1.222, .045, 1, r, r.pick([[1.4, 1.35, 1.2], [.62, .3, .22], [.35, .5, .6], [.8, .68, .4]]),
          r.r(.42, .55))
      }
    }
    g.solid = true
    g.hit(-.44, 1.68, .06, 1.52, .5, .1)
    g.hit(.85, 1.62, .02, .8, .6, .03)
    g.hit(-.45, 1, .06, 1.1, .5, .08)
    c.use('look', [-.45, 1.5, .15], { what: 'mugs', label: 'Mugs on hooks' })
    c.use('look', [.85, 1.55, .1], { what: 'rota', label: 'Whose turn it is' })
  }
}))
