// Loading and cocking, as a list of moments. Each moment may say how the gun is held (g: right, up, back, and three turns), where the left hand is (h), where the magazine
// is (m: metres out of the gun, then an offset; null when nobody holds one), how far the slide is back (s) and what happens then (e, heard and acted on by arms.js).
// No two loads need be alike: he may pull the slide or let it go with his thumb, slap twice, scrape past the opening, or drop the fresh one.
import { MAG } from '../ship/guns.js'
const LONG = k => k === 'mac' || k === 'mp7'
class Script {
  constructor() { this.t = 0; this.k = { g: [], h: [], m: [], s: [] }; this.ev = [] }
  at(dt, o) { this.t += dt; for (const n in o) n === 'e' ? this.ev.push([this.t, o.e]) : this.k[n].push([this.t, o[n]]); return this }
  scale(T) { const f = T / this.t; for (const n in this.k) for (const q of this.k[n]) q[0] *= f; for (const e of this.ev) e[0] *= f; this.t = T; return this }
  // [before, after, how far between them] of one of the lists
  get(n, t) { const L = this.k[n]; if (!L.length) return null; let i = 0; while (i < L.length - 1 && L[i + 1][0] <= t) i++; const a = L[i], b = L[i + 1]; if (!b) return [a[1], a[1], 0]; const x = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-4, b[0] - a[0]))); return [a[1], b[1], n === 's' ? x : x * x * (3 - 2 * x)] }
}
const rest = [0, 0, 0, 0, 0, 0], home = k => LONG(k) ? 'fore' : 'off'
// how: 'clean', 'twice' (it does not catch, so he hits it again), 'scrape' (misses the opening), 'drop' (loses the fresh one and takes another), 'slip' (loses hold of the slide)
export function loading(k, T, empty, how, thumb, open = empty, keep = false) { // empty: it has to be cocked afterwards. open: the slide stands back
  const S = new Script(), D = MAG[k].long, long = LONG(k), out = long ? [-.03, .07, -.05, .22, .12, -.42] : [-.06, .085, -.01, .3, .1, -.5], low = [out[0], out[1] - .02, out[2], out[3] - .16, out[4], out[5] + .1], jolt = (q, y, r) => [q[0], q[1] + y, q[2], q[3] + r, q[4], q[5]]
  S.at(0, { g: rest, h: home(k), s: open ? 1 : 0, m: [0, 0, 0, 0] }).at(.2, { g: out, e: 'release', m: [0, 0, 0, 0] })
  if (keep) S.at(.22, { h: 'mag', m: [0, 0, 0, 0] }).at(.2, { m: [D * .7, 0, 0, 0], h: 'mag' }).at(.22, { m: [D + .03, -.11, .1, .03], h: 'mag', g: low, e: 'fall' }).at(.1, { m: [D + .045, -.112, .098, .03], h: 'mag', e: 'load' }).at(.12, { m: [D + .03, -.11, .1, .03], h: 'mag' }).at(.12, { m: [D + .045, -.112, .098, .03], h: 'mag' }).at(.1, { m: [D + .03, -.11, .1, .03], h: 'mag', e: 'load' }).at(.12, { m: [D + .045, -.112, .098, .03], h: 'mag' }).at(.12, { m: [D + .03, -.11, .1, .03], h: 'mag' }) // out by hand, and held where he fills it
  else S.at(.05, { m: [D * .5, 0, 0, 0], h: 'off' }).at(.02, { e: 'fall', m: null })
  const fetch = () => S.at(.2, { h: 'off', g: low }).at(.02, { m: [D + .16, -.12, -.12, .12], h: 'mag' }).at(.27, { m: [D + .035, -.006, 0, .004], h: 'mag', g: out })
  if (keep) S.at(.27, { m: [D + .035, -.006, 0, .004], h: 'mag', g: out }); else fetch()
  if (how === 'drop') { S.at(.05, { e: 'lose', m: null, h: 'mag' }).at(.16, { h: 'gone', g: jolt(low, -.02, -.1) }).at(.2, { h: 'off' }); fetch() }
  if (how === 'scrape') S.at(.09, { m: [D - .012, .011, 0, -.016], e: 'scrape', g: jolt(out, .008, .05) }).at(.13, { m: [D + .025, .004, 0, .01], g: out }).at(.1, { m: [D - .008, -.009, 0, .013], e: 'scrape', g: jolt(out, .006, .03) }).at(.14, { m: [D + .02, 0, 0, 0], g: out })
  S.at(.07, { m: [D * .94, 0, 0, 0] }).at(.11, { m: [.018, 0, 0, 0], h: 'mag' }).at(.05, { m: [0, 0, 0, 0], h: 'mag', e: 'in', g: jolt(out, .012, .05) })
  if (how === 'twice') S.at(.12, { m: [.011, 0, 0, 0], h: 'under', g: out, e: 'loose' }).at(.13, { h: 'under', m: [.011, 0, 0, 0] }).at(.05, { h: 'slap', m: [0, 0, 0, 0], e: 'slap', g: jolt(out, .022, .1) }).at(.1, { h: 'under', g: out }).at(.05, { h: 'slap', e: 'slap', g: jolt(out, .016, .06) })
  else S.at(.08, { h: 'under', g: out }).at(.05, { h: 'slap', e: 'slap', g: jolt(out, .014, .06) })
  if (empty) {
    if (thumb && open && !long) S.at(.12, { h: 'under', g: [-.03, .03, .02, .12, .05, -.2], s: 1 }).at(.1, { s: 1, h: 'off' }).at(.03, { s: 0, e: 'forward', g: [-.03, .024, .01, .04, .05, -.18] })
    else rack(S, long || !open ? 0 : 1, how === 'slip', long)
  }
  S.at(.2, { h: home(k), g: rest, s: 0 }); return S.scale(T * S.t / (empty ? 1.5 : 1.17) * (keep ? .9 : 1)) // T is what a clean load takes; whatever goes wrong comes on top
}
function rack(S, open, slip, long) {
  const f = long ? -.13 : -.03, d = long ? -.035 : 0, hold = [-.05, .035 + d, .03 + f, .1, .22, -.1], back = [-.05, .04 + d, .055 + f, .16, .22, -.08] // held out in front, or his glove fills the picture
  S.at(.2, { h: 'over', g: hold, s: open }); if (slip) S.at(.1, { h: 'back', s: Math.max(open, .5), g: back }).at(.05, { h: 'off2', s: open, e: 'slip', g: hold }).at(.2, { h: 'over', s: open })
  S.at(.11, { h: 'back', s: 1, g: back, e: 'back' }).at(.04, { s: 1 }).at(.035, { s: 0, e: 'forward', g: [-.05, .03 + d, .015 + f, .04, .2, -.1] }).at(.03, { h: 'off2' })
}
export function check(k) { const S = new Script(); S.at(0, { g: rest, h: home(k), s: 0, m: [0, 0, 0, 0] }); rack(S, 0, false, LONG(k)); return S.at(.22, { h: home(k), g: rest, s: 0 }) } // the first time he draws it
