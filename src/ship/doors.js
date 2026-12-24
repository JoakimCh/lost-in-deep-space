// Door leaves. Built in the background like rooms; o is plain data: kind, lock, seed, w, h, a, b (the cells on either side), sig (which side is flooded).
import { DECK, SECT, Rng } from './core.js'
import { Geo, M } from './geo.js'
import { roomAt } from './layout.js'
import { DISTRICTS, districtOf, COND, conditionOf } from './plan.js'

export function doorGeo(k, low) {
  if (k.lock) return lockGeo(k, low); const { w, h } = k, r = new Rng(k.seed), g = new Geo(r), ra = roomAt(...k.a), rb = roomAt(...k.b), rm = rb?.type === 'corridor' || !rb ? ra : rb, ds = DISTRICTS[districtOf(Math.floor(rm.cx / SECT), k.a[1], Math.floor(rm.cz / SECT))], tint = r.pick([ds.walls[0], ds.walls[1], ds.col.map(v => .15 + v * 2)]); g.low = low
  g.place([ra, rb].filter(Boolean).map(q => COND[conditionOf(q)]).sort((a, b) => a.grime - b.grime)[0]); g.set(M.PANEL, tint, { rust: .85, grow: .6 })
  if (k.kind === 'vent') { // louvred cover on a rail
    for (const [a, b, c, d] of [[-w / 2, 0, w / 2, .09], [-w / 2, h - .09, w / 2, h], [-w / 2, .09, -w / 2 + .09, h - .09], [w / 2 - .09, .09, w / 2, h - .09]]) g.slab(a, b, -.035, c, d, .035, .01); g.set(M.STEEL, [.7, .7, .7], { rust: .8 }); for (let y = .13; y < h - .1; y += .085) { g.push().move(0, y, 0).rotX(.6); g.box(0, 0, 0, w - .18, .012, .085, .003); g.pop() } for (const z of [-1, 1]) g.tube([[w / 2 - .14, .5, z * .035], [w / 2 - .14, .5, z * .08], [w / 2 - .14, .66, z * .08], [w / 2 - .14, .66, z * .035]], .01, 6)
  } else for (let i = 0; i < 4; i++) g.slab(-w / 2, i * h / 4 + .004, -.05, w / 2, (i + 1) * h / 4 - .004, .05, .015); if (k.kind !== 'vent') g.set(M.STEEL, [.8, .8, .8], { rust: .8 }); if (k.kind !== 'vent') for (const z of [-1, 1]) { g.slab(-w / 2, 0, z * .055 - .01, -w / 2 + .1, h, z * .055 + .01, .006).slab(w / 2 - .1, 0, z * .055 - .01, w / 2, h, z * .055 + .01, .006); g.slab(-w * .3, h * .62, z * .06 - .012, w * .3, h * .8, z * .06 + .012, .01); g.tube([[w / 2 - .18, .9, z * .06], [w / 2 - .18, .92, z * .11], [w / 2 - .18, 1.2, z * .11], [w / 2 - .18, 1.22, z * .06]], .012, 6); g.set(M.PAPER, [1, .9, .7], { ex: 4 + r.i(0, 3), rust: .4 }).slab(-.17, h * .4, z * .052 - .003, .17, h * .4 + .32, z * .052 + .003, .001).set(M.STEEL, [.8, .8, .8], { rust: .8 }) }
  return g.finish()
}
function lockGeo(o, low) { // watertight door: a ribbed slab, a hand wheel, and a lamp that tells what stands behind it
  const { w, h } = o, r = new Rng(o.seed), g = new Geo(r); g.low = low; const S = M.STEEL, P = M.PANEL; g.place(COND.worn); g.set(P, [.62, .66, .62], { rust: .9 }).slab(-w / 2, 0, -.075, w / 2, h, .075, .03); g.solid = false
  for (const z of [-1, 1]) {
    const f = (a, b, c, d, t) => g.slab(a, b, z > 0 ? .06 : -.075 - t, c, d, z > 0 ? .075 + t : -.06, .008); g.set(S, [.85, .85, .82], { rust: .8 }); for (const y of [.35, .95, 1.75, 2.15]) f(-w / 2 + .06, y - .04, w / 2 - .06, y + .04, .04); for (const x of [-w / 2 + .09, w / 2 - .09]) f(x - .05, .05, x + .05, h - .05, .045)
    g.set(P, [1.35, .85, .15], { rust: .6 }); const R = .24, y = 1.34, Z = z * .17, ring = []; for (let i = 0; i <= 24; i++) ring.push([Math.cos(i * .2618) * R, y + Math.sin(i * .2618) * R, Z]); g.tube(ring, .02, 8); g.set(S, [1, 1, 1], { rust: .6 }).cyl([0, y, z * .07], [0, y, Z], .035, .035, 12); for (let i = 0; i < 3; i++) { const a = i * 1.047; g.cyl([Math.cos(a) * R, y + Math.sin(a) * R, Z], [-Math.cos(a) * R, y - Math.sin(a) * R, Z], .012, .012, 7) }
    const wet = o.sig[z > 0 ? 0 : 1] === '1'; g.set(S, [.4, .4, .4]).cyl([0, 1.95, z * .07], [0, 1.95, z * .13], .085, .085, 18); g.set(M.GLOW, wet ? [1, .16, .03] : [.1, .9, .3], { ex: 1, rust: 0, grow: 0 }).blob(0, 1.95, z * .13, .062, .062, .04, 14, 0)
  }
  return g.finish()
}
