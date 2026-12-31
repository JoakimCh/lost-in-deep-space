// The windows in the hull, one builder per style. Which style, where and how wide stands in the blueprint
// (src/plan/windows.js); how high is worked out here.
//   port    heavy octagon with bolts and a steel shutter: engines, holds, plant       round   a porthole with a storm
//     cover on a hinge: cabins
//   smooth  the ship's own white moulding: command, wards, offices, corridors          slit    long and low, high up on
//     the wall: stores
//   bay     wide and nearly down to the floor, with a sill to sit on: where people spend their time. deck: the same
//     width above the desks of a control room
// Every style throws the dice equally often on phone and computer: only slab and cyl do, and their number depends on
// nothing but the plan
import { M } from './geo.js'

const { STEEL, PANEL, CERAMIC, RUBBER } = M
const SIZE = { port: [1, 1.3], round: [1.05, 1.2], smooth: [.95, 1.4], slit: [1.45, .5], bay: [.5, 2.5],
  deck: [1.05, 1.75] }

// a gallery runs round the tall halls one deck up, so no higher than that
export const opening = (style, H) => {
  const [y0, h] = SIZE[style]
  return { y0, h: Math.min(h + (H > 5 && style === 'bay' ? .8 : 0), H - .4 - y0) }
}

// once round the opening, the corners rounded
const round = (a, b, y0, y1, R, n) => {
  const P = []
  ;[[b - R, y1 - R], [a + R, y1 - R], [a + R, y0 + R], [b - R, y0 + R]].forEach(([x, y], k) => {
    for (let i = 0; i <= n; i++) {
      const t = (k + i / n) * Math.PI / 2
      const d = [Math.cos(t), Math.sin(t)]
      P.push([x + d[0] * R, y + d[1] * R, d])
    }
  })
  return P
}

// the wall between the round corners and the square hole it is built with
function corners(g, P, a, b, y0, y1, z, n) {
  const C = [[b, y1], [a, y1], [a, y0], [b, y0]]
  C.forEach((c, k) => {
    const o = g.v([c[0], c[1], z], [0, 0, 1], c[0], c[1])
    const I = []
    for (let i = 0; i <= n; i++) {
      const p = P[k * (n + 1) + i]
      I.push(g.v([p[0], p[1], z], [0, 0, 1], p[0], p[1]))
    }
    for (let i = 0; i < n; i++) g.tri(I[i], o, I[i + 1])
  })
}

// a moulding all the way round. prof: [how far out, how far into the room], from the wall inwards and back to the hull
function rim(g, P, prof) {
  for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, z0] = prof[k]
    const [r1, z1] = prof[k + 1]
    const l = Math.hypot(r1 - r0, z1 - z0)
    const nr = (z1 - z0) / l
    const nz = (r0 - r1) / l
    let s = 0
    let last = null
    let I = []
    for (let i = 0; i <= P.length; i++) {
      const [x, y, d] = P[i % P.length]
      if (last) s += Math.hypot(x - last[0], y - last[1])
      last = [x, y]
      const N = [d[0] * nr, d[1] * nr, nz]
      I.push([g.v([x + d[0] * r0, y + d[1] * r0, z0], N, s, 0), g.v([x + d[0] * r1, y + d[1] * r1, z1], N, s, l)])
    }
    for (let i = 0; i < P.length; i++) {
      const [a, b] = I[i]
      const [c, d] = I[i + 1]
      g.tri(a, c, d)
      g.tri(a, d, b)
    }
  }
}

export function viewport({ g, T, H, tint, accent, surf }, h) {
  const a = h.u - h.w / 2
  const b = h.u + h.w / 2
  const y0 = h.y0
  const y1 = y0 + h.h
  const o = { rust: .6 }
  const n = g.low > 1 ? 3 : g.low ? 4 : 8
  const style = h.port
  const big = style === 'bay' || style === 'deck'
  g.hit(h.u, H / 2, T / 2, h.w, H, T)
  g.set(PANEL, tint, o).slab(a, 0, 0, b, y0, T, .02).slab(a, y1, 0, b, H, T, .02)
  if (style === 'port') {
    g.set(PANEL, accent, { rust: .7 }).slab(a - .1, y0 - .1, 0, b + .1, y0, T + .1, .02).slab(a - .1, y1, 0, b + .1,
      y1 + .1, T + .06, .02).slab(a - .1, y0, 0, a, y1, T + .06, .02).slab(b, y0, 0, b + .1, y1, T + .06, .02)
    for (const [x, s] of [[a, 1], [b, -1]]) {
      for (const [y, t] of [[y0, 1], [y1, -1]]) {
        g.push().move(x + s * .06, y + t * .06, T / 2).rotZ(s * t * -Math.PI / 4)
        g.box(0, 0, 0, .34, .12, T, .01)
        g.pop()
        g.set(STEEL, [1, 1, 1], o).cyl([x + s * -.05, y - t * .05, T + .05], [x + s * -.05, y - t * .05, T + .075],
          .022, .018, 8)
        g.set(PANEL, accent, { rust: .7 })
      }
    }
    for (let i = 1, k = Math.round(h.w / 1.4); i < k; i++) {
      const x = a + i * h.w / k
      g.set(STEEL, [.9, .88, .85], o).slab(x - .04, y0, .02, x + .04, y1, T, .01)
    }
    if (h.shut) {
      for (let y = y1 - h.shut * h.h; y < y1; y += .1) {
        g.set(STEEL, [.7, .7, .68], { rust: .9 }).slab(a, y, .06, b, y + .092, .1, .01)
      }
    }
    return surf([h.u + .3, y0 + .01, T * .6])
  }
  const R = style === 'round' ? h.w / 2 : style === 'slit' ? h.h / 2 : big ? .22 : .3
  const P = round(a, b, y0, y1, R, style === 'round' ? n * 2 : n)
  const m = style === 'round' ? n * 2 : n
  g.set(PANEL, tint, o)
  corners(g, P, a, b, y0, y1, T, m)
  // a turned steel ring with eight bolts, and the cover that is swung shut when dust is about
  if (style === 'round') {
    g.set(STEEL, [1.15, 1.1, 1], { rust: .55 })
    rim(g, P, [[.15, T], [.15, T + .035], [.12, T + .055], [.03, T + .055], [0, T + .03], [0, 0]])
    g.set(RUBBER, [.2, .2, .2], { rust: 0 })
    rim(g, P, [[0, .07], [-.025, .06], [-.025, .02]])
    for (let i = 0; i < 8; i++) {
      const t = (i + .5) * Math.PI / 4
      const x = h.u + Math.cos(t) * (R + .085)
      const y = y0 + R + Math.sin(t) * (R + .085)
      g.set(STEEL, [.85, .85, .85], { rust: .8 }).cyl([x, y, T + .05], [x, y, T + .072], .02, .017, 6)
    }
    const turn = h.shut > .5 ? .5 : 2.75
    g.push().move(a - .17, y0 + R, T + .09).rotY(-turn)
    g.set(STEEL, [.95, .93, .9], { rust: .75 }).cyl([R + .17, 0, -.012], [R + .17, 0, .014], R + .05, R + .02, 28).cyl([
      R + .17,
      0,
      .01
    ], [R + .17, 0, .035], .05, .04, 10).cyl([0, -.12, 0], [0, .12, 0], .022, .022, 8).slab(-.01, -.05, -.012, .2, .05,
      .012, .004)
    g.pop()
    return surf([h.u, y0 + .02, T * .5])
  }
  if (style === 'slit') {
    g.set(PANEL, accent, { rust: .7 })
    rim(g, P, [[.09, T], [.08, T + .04], [.015, T + .04], [0, T + .02], [0, 0]])
    for (const s of [-1, 1]) {
      g.set(STEEL, [.9, .88, .85], o).slab(h.u + s * h.w / 6 - .025, y0, .03, h.u + s * h.w / 6 + .025, y1, T - .02,
        .008)
    }
    return
  }
  const white = [.95, .95, .92]
  const E = { rust: .35, grow: .35, ex: 4 }
  if (style === 'smooth') {
    g.set(CERAMIC, white, E)
    rim(g, P, [[.17, T], [.15, T + .03], [.09, T + .05], [.03, T + .035], [0, T * .6], [0, 0]])
    g.set(RUBBER, [.18, .18, .18], { rust: 0 })
    rim(g, P, [[0, .09], [-.02, .08], [-.02, .03]])
    for (let i = 1, k = Math.round(h.w / 1.6); i < k; i++) {
      const x = a + i * h.w / k
      g.set(CERAMIC, white, E).slab(x - .03, y0, .03, x + .03, y1, T * .7, .012)
    }
    if (h.shut) {
      g.set(PANEL, [.85, .86, .85], { rust: .5 }).slab(a, y1 - h.shut * h.h, .1, b, y1, .13, .006)
    }
    return surf([h.u + .3, y0 + .03, T * .6])
  }
  const wood = style === 'bay'
  const bars = Math.max(1, Math.round(h.w / 2.1))
  g.set(wood ? STEEL : CERAMIC, wood ? [.9, .88, .85] : white, wood ? { rust: .6 } : E)
  rim(g, P, [[.12, T], [.12, T + .07], [.02, T + .07], [0, T + .04], [0, 0]])
  for (let i = 1; i < bars; i++) {
    const x = a + i * h.w / bars
    g.slab(x - .035, y0, .02, x + .035, y1, T + .03, .012)
  }
  // the sill, on brackets
  if (wood) {
    g.set(M.TIMBER, [.9, .8, .7], { grow: .3 }).slab(a - .1, y0 - .06, T - .02, b + .1, y0, T + .36, .015)
    for (let i = 0; i <= bars; i++) {
      const x = a + .1 + i * (h.w - .2) / bars
      g.set(STEEL, [.8, .8, .78], { rust: .7 }).slab(x - .025, y0 - .34, T, x + .025, y0 - .06, T + .3, .006)
    }
    g.hit(h.u, y0 / 2, T + .18, h.w + .2, y0, .36)
  }
  if (h.shut) {
    g.set(STEEL, [1, .98, .93], { rust: .5 }).slab(a, y1 - h.shut * h.h * .5, .08, b, y1, .11, .006)
  }
  for (let i = 0; i < bars; i++) surf([a + (i + .5) * h.w / bars, y0 + .005, T + .12])
}
