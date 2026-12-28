// A cardboard box: shut and taped, or opened, with the flaps standing and what is left inside. Origin at the middle of its foot.
import { made } from './made.js'
import { M } from './geo.js'
import { text } from './signs.js'
const { PAPER, CERAMIC, FABRIC } = M, K = { rust: 0, grow: .12, ex: 4 }, KRAFT = [[.42, .28, .16], [.36, .24, .135], [.47, .33, .2], [.5, .46, .39]], SAY = ['SOCKS', 'LAMPS', 'SOAP', 'FUSES', 'SEED', 'WICK', 'CUPS', 'GLOVES', 'STRING', 'RAGS', 'FORMS', 'BULBS', 'SPARES', 'TEA', 'KEEP DRY', 'DECK 12', 'MISC']
export function carton(...a) { return made('card', carton_, a) }
function carton_(g, r, w, h, d, say = '', un = false) { // say: what is written on it, and then it is shut. un: surely open
  const W = w / 2 * .96, D = d / 2 * .94, H = h * .96, t = r.pick(KRAFT).map(v => v * r.r(.85, 1.12)), open = (r.chance(.2) || un) && H < .36 && !say, in_ = t.map(v => v * .8), dark = t.map(v => v * .3)
  g.set(CERAMIC, t, K)
  if (!open) {
    g.slab(-W, 0, -D, W, H, D, .003); g.set(CERAMIC, dark, K).quad([-W * .985, H + .0006, .0011], [W * .985, H + .0006, .0011], [W * .985, H + .0006, -.0011], [-W * .985, H + .0006, -.0011], [0, 1, 0]) // where the flaps meet
    const y = H - Math.min(.07, H * .35), q = .024, T = r.pick([[.42, .27, .11], [.52, .44, .3], [.3, .2, .12]]); g.set(CERAMIC, T, { rust: 0, grow: .05, ex: 2 }).quad([-W, H + .0012, q], [W, H + .0012, q], [W, H + .0012, -q], [-W, H + .0012, -q], [0, 1, 0]); for (const s of [-1, 1]) g.quad([s * (W + .0008), y, s * q], [s * (W + .0008), y, -s * q], [s * (W + .0008), H, -s * q], [s * (W + .0008), H, s * q], [s, 0, 0]) // tape over it and down both ends
  } else {
    const b = .004, wall = (x0, z0, x1, z1) => g.slab(x0, 0, z0, x1, H, z1, 0); wall(-W, D - b, W, D); wall(-W, -D, W, -D + b); wall(-W, -D, -W + b, D); wall(W - b, -D, W, D); g.set(CERAMIC, in_, K).slab(-W, 0, -D, W, .006, D, 0)
    const flap = (p, q, out, l, a) => { const n = [out[0] * Math.cos(a) * l, Math.sin(a) * l, out[1] * Math.cos(a) * l], P = [p, q, [q[0] + n[0], q[1] + n[1], q[2] + n[2]], [p[0] + n[0], p[1] + n[1], p[2] + n[2]]]; g.set(CERAMIC, t, K).quad(P[0], P[1], P[2], P[3], null); g.set(CERAMIC, in_, K).quad(P[3], P[2], P[1], P[0], null) }
    const L = Math.min(D, .16); flap([-W, H, D], [W, H, D], [0, 1], L, r.r(-1.2, .5)); flap([W, H, -D], [-W, H, -D], [0, -1], L, r.r(.9, 1.5)); flap([W, H, D], [W, H, -D], [1, 0], L * .8, r.r(-1.3, -.7)); flap([-W, H, -D], [-W, H, D], [-1, 0], L * .8, r.r(-1.3, -.7))
    const n = Math.max(1, Math.floor(W * 2 / .11)), m = Math.max(1, Math.floor(D * 2 / .12)), cloth = r.chance(.4), c = r.pick([[.4, .1, .07], [.1, .2, .26], [.4, .36, .28], [.1, .18, .1]]); if (cloth) for (let i = 0; i < 3; i++) g.set(FABRIC, c.map(v => v * r.r(.8, 1.2)), K).slab(-W + .01, .01 + i * H * .22, -D + .01, W - .01, .005 + (i + 1) * H * .22, D - .01, .012)
    else for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (r.chance(.65)) { const x = -W + (i + .5) * W * 2 / n, z = -D + (j + .5) * D * 2 / m, k = H * r.r(.6, .85); g.set(M.STEEL, [1, 1, .95], { rust: .4, grow: .05 }).cyl([x, .006, z], [x, k, z], .042, .042, 12).set(CERAMIC, c, K).cyl([x, .02, z], [x, k - .012, z], .0428, .0428, 12, false) }
  }
  const lw = Math.min(.1, W * .7), lh = lw * .72, u = r.r(-W + lw / 2 + .012, W - lw / 2 - .012), v = H * r.r(.2, .32) + lh / 2; g.set(PAPER, [.95, .9, .76], { rust: 0, grow: .1, ex: r.i(0, 2) }).slab(u - lw / 2, v - lh / 2, D, u + lw / 2, v + lh / 2, D + .0012, 0)
  if (say || r.chance(.6)) { const s = say || r.pick(SAY), th = Math.min(.05, H * .18, W * 1.5 / s.length / .52); g.push().move(0, 0, 0).rotZ(r.r(-.03, .03)); text(g, s, 0, H * .74, D + .0014, th, t, { ink: 1, pad: 0 }); g.pop() } // what somebody wrote on it
}
