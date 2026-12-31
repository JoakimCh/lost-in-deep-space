// The baths: a hall round a raised pool. Full and lit, full and dark, or dry with somebody's living room at the bottom.
// Same kit as odd.js.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { mosaic } from './mosaic.js'
import { flags, records, pace } from './swim.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, RUBBER, FABRIC, CERAMIC, LAMP, GLOW, TIMBER, PAPER, TILE, WATER } = M
const NEAT = { rust: .1, grow: .15 }
const O = { rust: .35, grow: .24 }
const CHROME = [1.6, 1.65, 1.7]
export const EDGE = 1.14
export const FULL = .98 // height of the poolside, and of the water

export const BATH = {
  pool(k) {
    // 0 full, 1 full and dark, 2 dry
    const { c, g, W, D, H, T, room } = k
    const r = diceFor('swimming hall', room.seed)
    const hx = Math.max(2, Math.min(5.5, Math.floor((W / 2 - T - 3.1) * 2) / 2))
    const hz = Math.max(2, Math.min(5.5, Math.floor((D / 2 - T - 3.1) * 2) / 2))
    const X = W / 2
    const Z = D / 2
    const e = 1.15
    const st = r.f() < .52 ? 0 : r.f() < .4 ? 1 : 2
    const on = c.lampState(.9)
    const lit = st === 0 && on ? 1 : 0
    const long = hx >= hz
    const L = long ? hx : hz
    const S = long ? hz : hx
    const P = (l, y, s) => long ? [X + l, y, Z + s] : [X + s, y, Z + l]
    const tile = [1.15, 1.2, 1.15]
    const blue = [.32, .62, .68]
    const box = (l0, y0, s0, l1, y1, s1, b = .012) => {
      const p = P(l0, y0, s0)
      const q = P(l1, y1, s1)
      g.slab(Math.min(p[0], q[0]), y0, Math.min(p[2], q[2]), Math.max(p[0], q[0]), y1, Math.max(p[2], q[2]), b)
    }
    const firm = (...a) => {
      box(...a)
      const p = P(a[0], a[1], a[2])
      const q = P(a[3], a[4], a[5])
      g.hit((p[0] + q[0]) / 2, (a[1] + a[4]) / 2, (p[2] + q[2]) / 2, Math.abs(q[0] - p[0]), a[4] - a[1],
        Math.abs(q[2] - p[2]))
    }
    g.set(TILE, tile, O)
    for (const s of [-1, 1]) {
      firm(-L - e, 0, s > 0 ? S : -S - e, L + e, EDGE, s > 0 ? S + e : -S, .02)
      firm(s > 0 ? L : -L - e, 0, -S, s > 0 ? L + e : -L, EDGE, S, .02)
    }
    g.set(TILE, blue, NEAT)
    box(-L, .005, -S, L, .03, S, 0)
    g.solid = false
    g.set(TILE, blue, NEAT)
    for (const s of [-1, 1]) {
      box(-L - e - .008, .9, s * (S + e) - .008, L + e + .008, 1.02, s * (S + e) + .008, .002)
      box(s * (L + e) - .008, .9, -S - e, s * (L + e) + .008, 1.02, S + e, .002)
    }
    g.set(CERAMIC, [.95, .95, .9], { ...NEAT, ex: 4 })
    for (const s of [-1, 1]) {
      box(-L - .1, EDGE, s * S - (s > 0 ? .02 : .1), L + .1, EDGE + .035, s * S + (s > 0 ? .1 : .02), .012)
      box(s * L - (s > 0 ? .02 : .1), EDGE, -S, s * L + (s > 0 ? .1 : .02), EDGE + .035, S, .012)
    }
    // round windows into the water, low on the outside
    for (const s of [-1, 1]) {
      for (let i = 0, n = Math.floor(L * 2 / 1.5); i < n; i++) {
        const l = (i - (n - 1) / 2) * 1.5
        const a = P(l, .52, s * (S + e))
        const b = P(l, .52, s * (S + e + .03))
        const q = P(l, .52, s * (S + e + .034))
        g.set(STEEL, CHROME, NEAT).cyl(a, b, .27, .25, 28)
        if (lit) {
          g.set(GLOW, [.12, .62, .68], { rust: 0, grow: 0, ex: 1 })
        } else {
          g.set(CERAMIC, [.03, .06, .06], NEAT)
        }
        g.cyl(b, q, .2, .2, 26)
      }
    }
    // up to the edge at both ends, and down into it in one corner
    g.solid = true
    g.set(TILE, tile, O)
    const way = r.chance(.5) ? 1 : -1
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const l = s * (L + e)
        const a = l + s * (.34 * (2 - i))
        firm(l, 0, -.95, a, .38 * (i + 1), .95, .015)
      }
    }
    for (let i = 0; i < 2; i++) {
      g.set(TILE, blue, NEAT)
      firm(way * L, .03, S - 1.3, way * (L - .36 * (2 - i)), .38 * (i + 1), S, .01)
    }
    g.solid = false
    g.set(CERAMIC, [.95, .95, .92], { ...NEAT, ex: 4 })
    for (const s of [-1, 1]) {
      for (const q of [-.98, .98]) {
        const l = s * (L + e)
        g.tube(
          curve([P(l + s * .74, 0, q), P(l + s * .74, .8, q), P(l + s * .56, 1.12, q), P(l - s * .1, 1.98, q),
            P(l - s * .34, 2.02, q), P(l - s * .42, 1.8, q), P(l - s * .42, EDGE, q)], 22),
          .021,
          8
        )
      }
    }
    for (const q of [S - 1.36]) {
      g.tube(
        curve([P(way * (L + .3), EDGE, q), P(way * (L + .3), 1.95, q), P(way * L, 2, q), P(way * (L - .5), 1.35, q),
          P(way * (L - .78), .9, q), P(way * (L - .78), .03, q)], 20),
        .021,
        8
      )
    }
    // a starting block, +z to the water: a hollow foot, a leaning top one does not slip on, a bar for those who start
    // on their backs
    const n = Math.max(2, Math.floor(S * 2 / 1.5))
    for (let i = 0; i < n; i++) {
      const s = (i - (n - 1) / 2) * 1.35
      const l = -way * (L + .42)
      g.solid = false
      {
        const p = P(l, 0, s)
        g.hit(p[0], EDGE + .21, p[2], .48, .42, .48)
      }
      g.push().move(...P(l, EDGE, s)).rotY(long ? way * Math.PI / 2 : way > 0 ? 0 : Math.PI)
      g.set(CERAMIC, [.95, .95, .9], { ...NEAT, ex: 4 }).slab(-.2, 0, -.21, .2, .018, .19, .005)
      g.sheet(20, 5, (u, v) => {
        const a = u * Math.PI * 2
        const C = Math.cos(a)
        const Z = Math.sin(a)
        const q = 1 - .24 * Math.sin(Math.PI * Math.min(1, v * 1.1)) ** 1.2
        return [.185 * q * Math.sign(C) * Math.abs(C) ** .35, .015 + v * .37,
          -.01 - .175 * q * Math.sign(Z) * Math.abs(Z) ** .35]
      })
      g.push().move(0, .4, 0).rotX(.15)
      g.slab(-.25, -.025, -.28, .25, .015, .28, .012)
      g.set(RUBBER, [.55, .62, .64], NEAT).slab(-.23, .015, -.26, .23, .021, .26, .002)
      g.set(RUBBER, [.2, .24, .26], NEAT)
      for (let a = -.225; a < .25; a += .05) {
        g.slab(-.215, .021, a - .008, .215, .0245, a + .008, .001)
      }
      g.pop()
      g.set(STEEL, CHROME, NEAT).tube(
        curve([[-.17, .36, .2], [-.17, .27, .3], [0, .255, .315], [.17, .27, .3], [.17, .36, .2]], 14),
        .013,
        8
      )
      g.push().move(0, .09, .16)
      text(g, String(i + 1), 0, .1, .003, .15, [.1, .2, .25], { ink: 1 })
      g.pop()
      g.push().move(0, .09, -.18).rotY(Math.PI)
      text(g, String(i + 1), 0, .1, .003, .15, [.1, .2, .25], { ink: 1 })
      g.pop()
      g.pop()
    }
    if (st < 2) {
      g.set(WATER, [1, 1, 1], { rust: 0, grow: 0, ex: 2 + lit + 2 * (hx * 2 - 4 + 8 * (hz * 2 - 4)) }).quad([X - hx,
        FULL, Z + hz], [X + hx, FULL, Z + hz], [X + hx, FULL, Z - hz], [X - hx, FULL, Z - hz], [0, 1, 0], [10 - hx,
        10 + hz, 10 + hx, 10 + hz, 10 + hx, 10 - hz, 10 - hx, 10 - hz])
      c.pool = { a: [X - hx, Z - hz], b: [X + hx, Z + hz], y: FULL, lit, feet: [-1, 1].map(s =>
        g.pt(P(s * (L + e + 1), 0, 0))
      ) }
      const col = r.pick([[.95, .35, .2], [.95, .75, .2], [.9, .5, .6]])
      const q = P(r.r(-.6, .6) * L, FULL + .03, r.r(-.5, .3) * S)
      const R = .34
      g.set(CERAMIC, col, { ...NEAT, ex: 2 })
      g.tube(
        Array.from({ length: 25 }, (_, i) => [q[0] + Math.cos(i * .2618) * R, q[1], q[2] + Math.sin(i * .2618) * R]),
        .09,
        12
      )
      g.set(CERAMIC, [1, 1, .95], { ...NEAT, ex: 2 })
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + .5
        g.tube([-.12, 0, .12].map(d => [q[0] + Math.cos(a + d) * R, q[1], q[2] + Math.sin(a + d) * R]), .094, 12)
      }
      if (lit) {
        for (const s of [-1, 1]) c.lamp(P(s * L * .5, 1.5, 0), [.5, 1.5, 1.6], on, 9)
        g.set(LAMP, [.6, 1, 1], { ex: on, rust: 0, grow: 0 })
        for (const s of [-1, 1]) {
          for (let i = -1; i < 2; i++) {
            const a = P(i * L * .6, .5, s * S)
            const b = P(i * L * .6, .5, s * (S - .02))
            g.cyl(a, b, .12, .12, 18)
          }
        }
      }
    } else { // somebody moved in, down where the wind of the ship does not reach
      const home = r.chance(.75)
      const warm = [1, .72, .42]
      if (home) {
        const a = P(-way * L * .3, .03, 0)
        g.push().move(...a).rotY(r.r(-.3, .3))
        g.set(FABRIC, r.pick([[.55, .12, .08], [.14, .3, .32], [.6, .42, .14]]), O).slab(-1.35, 0, -.95, 1.35, .014,
          .95, .004)
        g.set(FABRIC, [.85, .8, .66], O).slab(-1.2, .012, -.8, 1.2, .018, .8, .003)
        g.solid = true
        g.set(FABRIC, [.8, .78, .7], O).slab(-1.25, .02, -1.5, .75, .22, -.6, .07)
        g.set(FABRIC, [.25, .38, .5], O).slab(-.6, .1, -1.53, .78, .26, -.57, .07)
        g.solid = false
        g.set(FABRIC, [1, .97, .9], O).blob(-1, .27, -1.05, .2, .08, .3, 12, .1)
        g.set(TIMBER, [1.2, .85, .55], O).slab(-1.8, 0, -1.4, -1.35, .36, -.95, .015)
        g.set(STEEL, [1.2, .9, .5], NEAT).cyl([-1.57, .36, -1.18], [-1.57, .62, -1.18], .012, .012, 8)
        g.set(FABRIC, [1, .75, .45], NEAT).lathe(-1.57, .58, -1.18, [[.17, 0], [.1, .22]], 20)
        const s = c.lampState(.7)
        g.set(LAMP, s ? warm : [.09, .09, .09], { ex: s, rust: 0, grow: 0 }).blob(-1.57, .64, -1.18, .05, .06, .05, 12,
          0)
        if (s) c.lamp([-1.57, .95, -1.1], [1.5, 1, .55], s, 6)
        c.use('look', [-1.57, .5, -1.1], { what: 'poolhome', label: 'Somebody’s corner' })
        for (let i = 0, y = .03; i < 7; i++) {
          const h = r.r(.025, .05)
          g.push().move(1.1, y, -1.2).rotY(r.r(-.4, .4))
          g.set(PAPER, r.pick([[.7, .2, .12], [.2, .4, .45], [.8, .65, .3], [.25, .28, .4]]), { rust: 0, ex: 99 }).slab(
            -.1,
            0,
            -.14,
            .1,
            h,
            .14,
            .003
          )
          g.pop()
          y += h
        }
        g.pop()
        c.surf(P(way * L * .4, .03, S * .3))
        for (let i = 0; i < 5; i++) {
          c.plant(P(way * L * r.r(.35, .85), .03, -S * r.r(.45, .85)), r.r(.4, 1))
        }
      } else {
        for (let i = 0; i < 16; i++) {
          c.plant(P(r.r(-.85, .85) * L, .03, r.r(-.8, .8) * S), r.r(.3, 1.1))
        }
        c.surf(P(0, .03, 0))
      }
    }
    if (st < 2) {
      c.use('look', P(-way * (L + .3), 1.2, S * .55), { what: lit ? 'poollit' : 'pooldark', label: 'The water' })
    }
    // along the walls: changing cabins with their striped doors, loungers, a big clock
    let i = 0
    g.solid = true
    k.each((u, q, side) => {
      const w = i++ % 3
      if (w === 0) {
        const col = r.pick([[.75, .2, .13], [.16, .4, .5], [.85, .6, .2]])
        g.set(TIMBER, [1.35, 1.25, 1.1], O).slab(-.6, 0, .02, -.55, 2.15, .8, .008).slab(.55, 0, .02, .6, 2.15, .8,
          .008).slab(-.6, 2.1, .02, .6, 2.15, .84, .008)
        g.solid = false
        g.slab(-.5, .45, .02, .5, .49, .35, .006)
        const door = c.part([-.55, 1.1, .8], 'door', () => {
          for (let j = 0; j < 8; j++) {
            g.set(TIMBER, j & 1 ? [1.35, 1.3, 1.2] : col.map(v => v * 1.4), O).slab(-.55 + j * .1375, .25, .78,
              -.55 + (j + 1) * .1375, 1.95, .805, .004)
          }
          g.set(STEEL, CHROME, NEAT).blob(.45, 1.05, .83, .028, .028, .028, 10, 0)
        }, { to: -1.7, at: [.2, 1.15, .82], name: 'cabin door' })
        g.solid = true
        c.stash([.1, .5, .2], door)
        g.hit(0, 1.1, .4, 1.2, 2.2, .8)
      } else if (w === 1) {
        g.set(TIMBER, [1.3, .95, .65], O)
        for (let j = 0; j < 7; j++) {
          g.slab(-.32, .32, .55 + j * .115, .32, .345, .64 + j * .115, .005)
        }
        g.push().move(0, .335, .52).rotX(.75)
        for (let j = 0; j < 6; j++) {
          g.slab(-.32, 0, -.1 - j * .115, .32, .025, -.01 - j * .115, .005)
        }
        g.pop()
        g.set(STEEL, CHROME, NEAT)
        for (const s of [-.3, .3]) {
          g.cyl([s, 0, .62], [s, .32, .62], .014, .014, 7).cyl([s, 0, 1.28], [s, .32, 1.28], .014, .014, 7)
        }
        g.set(FABRIC, r.pick([[.85, .8, .7], [.3, .55, .6], [.8, .4, .25]]), O).slab(-.28, .345, .75, .28, .37, 1.34,
          .01)
        g.hit(0, .2, .75, .64, .4, 1.2)
        c.use('seat', [0, .75, .75], { what: 'poolseat', f: [0, 0, 1] })
      } else {
        g.solid = false
        g.set(CERAMIC, [.95, .95, .9], { ...NEAT, ex: 4 }).cyl([0, 2.3, 0], [0, 2.3, .05], .32, .32, 32)
        g.set(PAPER, [1.1, 1.08, 1], { rust: 0, ex: 99 }).cyl([0, 2.3, .05], [0, 2.3, .052], .28, .28, 32)
        g.set(CERAMIC, [.05, .05, .06], NEAT)
        for (let j = 0; j < 12; j++) {
          const a = j * .5236
          g.box(Math.sin(a) * .24, 2.3 + Math.cos(a) * .24, .054, .014, .014, .003, .001)
        }
        g.cyl([0, 2.3, .057], [.09, 2.4, .057], .007, .005, 5).cyl([0, 2.3, .057], [-.04, 2.1, .057], .005, .004, 5)
        g.set(CERAMIC, [.9, .3, .15], { ...NEAT, ex: 2 })
        g.tube(Array.from({ length: 25 }, (_, j) => [Math.cos(j * .2618) * .26, 1.3 + Math.sin(j * .2618) * .26, .1]),
          .055, 10)
        g.solid = true
      }
    })
    // white ribs across, long lamps between them
    // the picture, between the cabins and the ribs
    g.solid = false
    const m = Math.max(3, Math.round(L * 2 / 3))
    const top = H - .1
    const wall = (long ? Z : X) - T
    {
      const s = diceFor('light in the bath', room.seed).chance(.5) ? 1 : -1
      const y = 2.8
      const len = Math.min(9.4, (long ? W : D) - T * 2 - 1.4)
      const h = Math.min(3.1, top - 2.75 - y)
      if (h > 1.6) {
        g.push().move(...P(0, y, s * (wall - .02))).rotY(long ? (s > 0 ? Math.PI : 0) : -s * Math.PI / 2)
        mosaic(g, room.seed, len, h)
        g.hit(0, h / 2, .08, len + .2, h + .2, .16)
        c.keep = [g.aabb(0, h / 2, .03, len + .2, h + .2, .1)]
        c.use('look', [0, -1.2, .1], { what: 'mosaic', label: 'The picture on the wall', f: [0, 0, 1], hw: 2 })
        g.pop()
      }
      // facing the picture
      if (len > 5.4 && top - y > 2.9) {
        g.push().move(...P(0, y + 1.25, -s * (wall - .02))).rotY(long ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2)
        g.push().move(-.65, 0, 0)
        records(g, room.seed)
        g.pop()
        g.push().move(1.95, .35, 0)
        pace(g, room.seed)
        g.pop()
        ;(c.keep ||= []).push(g.aabb(-.02, 0, .03, 5.1, 2.3, .1))
        c.use('look', [-.65, -2.6, .1], { what: 'records', label: 'The records', f: [0, 0, 1], hw: 1.6 })
        g.pop()
      }
      if (L > 2.4) {
        for (const q of [-1, 1]) {
          flags(g, room.seed, P, q * (L - 1.2), S + e - .1, EDGE, EDGE + 1.85)
        }
      }
    }
    for (let j = 0; j < m; j++) {
      const l = (j - (m - 1) / 2) * ((L + e) * 2 / m)
      const hw = S + e + .9
      g.set(CERAMIC, [.95, .95, .92], { ...O, ex: 4 })
      g.tube(
        curve([P(l, top - 2.4, -wall), P(l, top - 1.1, -wall + .35), P(l, top - .25, -hw * .55), P(l, top, 0),
          P(l, top - .25, hw * .55), P(l, top - 1.1, wall - .35), P(l, top - 2.4, wall)], 26),
        .1,
        8
      )
      for (const q of [-1, 1]) {
        const a = P(l - .17, top - 2.62, q * (wall - .03))
        const b = P(l + .17, top - 2.2, q * (wall + .02))
        g.slab(Math.min(a[0], b[0]), a[1], Math.min(a[2], b[2]), Math.max(a[0], b[0]), b[1], Math.max(a[2], b[2]), .008)
      }
      const s = c.lampState(st === 1 ? .45 : .75)
      for (const q of [-1, 1]) {
        g.set(LAMP, s ? [1, .93, .78] : [.09, .09, .09], { ex: s, rust: 0, grow: 0 })
        g.tube([P(l + .7, top - .75, q * hw * .4 - .8), P(l + .7, top - .75, q * hw * .4 + .8)], .055, 10)
        g.set(STEEL, [.6, .6, .6], NEAT)
        for (const z of [-.6, .6]) {
          g.cyl(P(l + .7, top - .7, q * hw * .4 + z), P(l + .7, H, q * hw * .4 + z), .006, .006, 5, false)
        }
      }
      if (s) c.lamp(P(l + .7, top - 1.1, 0), [2.1, 1.9, 1.5], s, 13)
    }
    g.solid = true
  }
}
