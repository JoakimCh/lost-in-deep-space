// The planetarium: a white dome hung in a two-deck hall, rings of seats that lean back, and the star machine in the middle. The sky itself is drawn in dome() in
// render/lib.js and run by src/game/sky.js. Same kit as town.js.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { Rng, hash } from './core.js'
const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, GLOW, PAPER } = M, NEAT = { rust: .1, grow: .15 }, O = { rust: .35, grow: .22 }, WHITE = [.93, .92, .88], SHIP = { rust: .3, grow: .3, ex: 4 }
export const RIM = 2.55
export const DOME = {
  planetarium(k) {
    const { c, g, W, D, H, T, room } = k, r = new Rng(hash(room.seed, 230)), X = W / 2, Z = D / 2, R = Math.min(X, Z, 7.9) - T - .7, V = H - .62 - RIM, on = c.lampState(.85), ring = (rad, y, w, n = 72) => g.tube(Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.2832) * rad, y, Math.sin(i / n * 6.2832) * rad]), w, 8)
    g.push().move(X, 0, Z); g.solid = false
    const at = (u, v, a) => { const t = u * 6.2832, q = v * Math.PI / 2, x = Math.cos(q) * Math.cos(t), y = Math.sin(q), z = Math.cos(q) * Math.sin(t); return [x * (R + a), RIM + y * (V + a), z * (R + a)] }
    g.set(CERAMIC, [.9, .9, .88], { rust: 0, grow: 0, ex: 7 }).sheet(64, 18, (u, v) => at(u, v * .999, 0), 1); g.set(PANEL, [1.2, 1.18, 1.1], O).sheet(48, 12, (u, v) => at(1 - u, v * .999, .1), 8) // the sky, and the outside of it
    g.set(CERAMIC, WHITE, SHIP); ring(R + .06, RIM - .02, .11); g.set(STEEL, [1.3, 1.3, 1.3], NEAT); ring(R - .03, RIM - .13, .018); for (let i = 0; i < 24; i++) { const t = i / 24 * 6.2832; g.tube([0, .1, .2, .3, .4, .5, .6, .7, .8, .9].map(v => at(i / 24, .03 + v, .13)), .022, 5) }
    g.solid = true; for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * 6.2832, x = Math.cos(t) * (R + .06), z = Math.sin(t) * (R + .06); g.set(CERAMIC, WHITE, SHIP).cyl([x, 0, z], [x, RIM - .05, z], .075, .06, 16).cyl([x, 0, z], [x, .05, z], .15, .13, 18); g.hit(x, 1.2, z, .18, 2.4, .18) }
    // seats, all leaning back towards the far side of the sky
    const red = r.pick([[.12, .2, .42], [.12, .2, .42], [.46, .1, .07], [.1, .3, .2]]); let nth = 0
    for (let rad = 2.35; rad < R - 1; rad += 1.2) { const n = Math.floor(rad * 6.2832 / .78); for (let i = 0; i < n; i++) {
      const t = (i + .5) / n * 6.2832, e = Math.min(Math.abs(Math.sin(t)), Math.abs(Math.cos(t))) * rad; if (e < .62 || r.chance(.06)) continue; const back = r.chance(.12) ? .15 : .62; g.push().move(Math.cos(t) * rad, 0, Math.sin(t) * rad).rotY(-t - Math.PI / 2); g.solid = false // the sitter looks along -z, at the middle
      g.set(PANEL, [.16, .16, .17], NEAT).slab(-.05, 0, -.1, .05, .3, .1, .01).slab(-.17, 0, -.2, .17, .025, .2, .008); g.set(FABRIC, red, NEAT).slab(-.25, .3, -.32, .25, .41, .2, .045); g.push().move(0, .38, .17).rotX(back); g.slab(-.25, 0, -.05, .25, .72, .06, .045); g.slab(-.15, .7, -.045, .15, .9, .05, .04); g.pop(); for (const s of [-1, 1]) g.set(CERAMIC, WHITE, SHIP).slab(s * .29 - .03, .3, -.26, s * .29 + .03, .56, .24, .018); g.solid = true; g.hit(0, .28, 0, .56, .56, .6); g.hit(0, .7, .34, .5, .4, .3)
      if (nth++ % 2 === 0) c.use('seat', [0, .6, 0], { what: 'domeseat', f: [0, 0, -1] }); g.pop() } }
    // the machine: two balls full of holes on one tilted axle, and a small desk to run it from
    g.set(CERAMIC, WHITE, SHIP).lathe(0, 0, 0, [[.72, 0], [.72, .12], [.62, .17], [.55, .55], [.5, .6], [0, .6]], 40); g.hit(0, .35, 0, 1.3, .7, 1.3); g.hit(0, 1.2, 0, .8, 1.3, .8); g.solid = false; g.set(STEEL, [1.35, 1.35, 1.35], NEAT); ring(.56, .585, .012, 40)
    const spin = r.r(0, 6.28); g.push().rotY(spin); for (const s of [-1, 1]) g.set(STEEL, [.5, .5, .52], NEAT).tube(curve([[s * .34, .58, 0], [s * .5, .95, 0], [s * .36, 1.3, 0]], 10), .045, 10).cyl([s * .4, 1.3, 0], [s * .2, 1.3, 0], .05, .05, 14); g.move(0, 1.3, 0).rotX(.72)
    g.set(STEEL, [.55, .55, .58], NEAT).cyl([0, 0, -.16], [0, 0, .16], .2, .2, 28); for (let i = 0; i < 8; i++) { const a = i * .7854; g.cyl([Math.cos(a) * .15, Math.sin(a) * .15, -.52], [Math.cos(a) * .15, Math.sin(a) * .15, .52], .009, .009, 6) } g.set(STEEL, [1.4, 1.35, 1.2], NEAT); for (const s of [-1, 1]) for (const q of [.26, .38, .5]) g.cyl([0, 0, s * q], [0, 0, s * (q + .015)], .18, .18, 26)
    for (const s of [-1, 1]) { g.set(CERAMIC, [.05, .052, .06], { rust: 0, grow: .1, ex: 2 }).blob(0, 0, s * .74, .27, .27, .27, 30, 0); g.set(STEEL, [1.6, 1.5, 1.2], { rust: 0 }); for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 17, q = Math.sqrt(1 - y * y), a = i * 2.4, n = [Math.cos(a) * q, Math.sin(a) * q, y]; if (n[2] * s < -.75) continue; const p = m => [n[0] * m, n[1] * m, s * .74 + n[2] * m]; g.cyl(p(.262), p(.285), .026, .022, 10); g.set(GLOW, [.03, .035, .05], { rust: 0, grow: 0 }).cyl(p(.284), p(.287), .014, .014, 8); g.set(STEEL, [1.6, 1.5, 1.2], { rust: 0 }) } } g.pop()
    g.push().rotY(Math.PI / 2 * r.i(0, 3)); g.set(CERAMIC, WHITE, SHIP).slab(-.3, 0, .72, .3, .82, 1.02, .03); g.push().move(0, .84, .87).rotX(.35); g.slab(-.34, -.03, -.19, .34, .02, .2, .015); g.set(CERAMIC, [.1, .1, .11], { rust: 0, grow: .1, ex: 2 }).slab(-.3, .02, -.15, .3, .026, .16, .004); g.set(STEEL, [1.5, 1.5, 1.4], NEAT).cyl([-.18, .026, .02], [-.18, .05, .02], .04, .035, 20).cyl([-.06, .026, .02], [-.06, .05, .02], .04, .035, 20); g.set(GLOW, on ? [.95, .5, .12] : [.12, .09, .05], { rust: 0, grow: 0, ex: 1 }); for (let i = 0; i < 3; i++) g.slab(.06 + i * .075, .026, -.02, .115 + i * .075, .038, .06, .003); g.set(PAPER, [1, .95, .8], { rust: 0, grow: .2, ex: 2 }).slab(-.27, .026, .09, .02, .0275, .15, 0); g.pop(); g.solid = true; g.hit(0, .45, .87, .66, .9, .36)
    c.use('dome', [0, .95, .95], { on: on ? 1 : 0, mid: g.pt([0, 0, 0]).map((v, i) => i === 1 ? RIM : 0), R, V }); g.pop()
    c.surf([.35, .61, .35]); c.dome = { c: g.pt([0, RIM, 0]), R, V }; g.pop()
    let i = 0; k.each(() => { const n = i++; if (n > 3 || n & 1) return; g.solid = false; g.push().move(0, 1.25, .02); g.set(PANEL, [.3, .3, .32], NEAT).slab(-.42, 0, 0, .42, 1.1, .035, .01); g.set(CERAMIC, [.04, .06, .13], { rust: 0, grow: .1, ex: 2 }).slab(-.38, .04, .035, .38, 1.06, .04, .002); g.set(CERAMIC, [.95, .93, .8], { rust: 0, grow: 0, ex: 2 }); for (let q = 0; q < 26; q++) { const s = r.r(.002, .007), x = r.r(-.35, .35), y = r.r(.28, 1.02); g.cyl([x, y, .04], [x, y, .0415], s, s, 6, false) } text(g, n ? 'THE WAY WE GO' : 'TONIGHT: ALL OF IT', 0, .12, .043, .06, [.95, .9, .7]); g.pop(); g.solid = true })
    for (const [x, z] of [[0, 0], [1, 1], [-1, -1], [-1, 1], [1, -1]]) c.lamp([X + x * R * .5, x ? 2.9 : 5, Z + z * R * .5], x ? [.75, .55, .34] : [2.3, 1.7, 1.08], on, x ? 7 : 14)
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.lamp([X + x * (X - 1.1), 2.2, Z + z * (Z - 1.1)], [.55, .42, .28], on, 7)
  }
}
