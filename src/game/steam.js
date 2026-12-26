// Steam from a burst pipe (built by ship/steam.js). The nearest jet is drawn by the fog itself (gl(125) and gl(126) in lightfield.js), so lamps shine into it.
// Its handwheel turns it off and on again, kept in save.steam. Turning it mends nothing.
import { coldRoom } from '../ship/plan.js'
const BREATH = .035
export class Steam {
  constructor(game) { Object.assign(this, { g: game, k: 0, at: null, snd: 0 }) }
  update(dt) {
    const g = this.g, w = g.w, P = g.pl.p, s = g.save, R = g.R; let best = null, bd = 15
    for (const d of w.rooms.values()) for (const a of d.airs) if (a.t === 'steam') { a.w ||= a.p.map((v, i) => v + d.org[i]); a.k ??= s.steam?.[d.id] ? 0 : 1; const live = g.parts.live.get(d.id + ':' + a.part), to = s.steam?.[d.id] ? live ? 1 - live.k : 0 : live ? 1 - live.k : 1; a.k += (to - a.k) * Math.min(1, dt * 5); const q = Math.hypot(a.w[0] - P[0], (a.w[1] - P[1] - 1) * 2, a.w[2] - P[2]) - (d.id === w.cur?.id ? 4 : 0); if (q < bd && a.k > .01 && (w.visible.has(d.id) || d.id === w.cur?.id)) { bd = q; best = a } }
    if (best !== this.at) { this.k -= dt * 3; if (this.k <= 0 || !this.at) { this.at = best; this.k = 0 } } else this.k = Math.min(1, this.k + dt * 3)
    const a = this.at, e = R.env; if (!a || this.k <= 0) { e.plume = g.showers.plume || this.breath(dt); return }
    e.plume = { p: a.w, n: a.n, k: a.k * this.k * (.88 + .12 * Math.sin(R.time * 7.3) * Math.sin(R.time * 3.1)) }; const far = Math.hypot(...a.w.map((v, i) => v - P[i] - (i === 1 ? 1.3 : 0)))
    if ((this.snd -= dt) < 0 && !g.paused) { this.snd = .75; g.audio.noise(a.w, .13 * a.k, 1.5, 3400 + 1200 * a.k, .45, 'bandpass', .25, .6); g.audio.noise(a.w, .06 * a.k, 1.5, 700, .6, 'bandpass', .25, .6) }
    if (far < 2.2 && a.k > .3) { s.warmth = Math.min(100, s.warmth + dt * .9); if (!s.felt.steam) { s.felt.steam = 1; g.ui.say('Wet heat, coming out of the wall. So this is where the damp is from.', 6) } }
  }
  // In a freezer, or anywhere once the ship itself has gone cold, he can see his own breath. Out through the mouth and left hanging where it was let go.
  breath(dt) {
    const g = this.g, s = g.save, P = g.pl, cur = g.w.cur, cold = cur && (coldRoom(cur) ? 1 : s.ship.heat < 25 ? .55 : 0); if (!cold || g.paused || cur.type === 'tram') { this.b = null; return null } const b = this.b ||= { t: 1.2, k: 0 }
    b.hard = Math.max((b.hard || 0) - dt * .08, Math.min(1, P.moving / 3.5)); if ((b.t -= dt) < 0) { b.t = 4.1 - b.hard * 2.5; b.at = 0; const d = P.dir(), f = [Math.sin(P.yaw) * -1, 0, -Math.cos(P.yaw)]; b.n = [d[0], d[1] - .32, d[2]]; b.p = [P.p[0] + f[0] * .16, P.p[1] + P.h - .11, P.p[2] + f[2] * .16]; b.v = [...P.v]; g.audio.noise(null, .012 + b.hard * .03, .9, 700, .7, 'bandpass', .1, .3, 420) }
    if (b.at === undefined) return null; b.at += dt; const k = Math.min(1, b.at * 2.6) * Math.max(0, 1 - b.at / 2.3) ** 1.5; for (const i of [0, 2]) b.p[i] += b.v[i] * dt * .8; if (k < .004) return null; const go = .28 * Math.max(0, b.at - .5), n = Math.hypot(...b.n); return { p: b.p.map((v, i) => v + b.n[i] / n * go), n: b.n, k: BREATH * cold * k } // it drifts off as it thins
  }
  turn(d, shut) { const s = this.g.save, S = s.steam ||= {}; if (shut) { if (!S[d.id]) this.g.tally('pipes'); S[d.id] = 1 } else delete S[d.id]; if (shut && !s.felt.valve) { s.felt.valve = 1; setTimeout(() => this.g.ui.say('The hiss thins out and stops. The pipe is as split as before, but quiet.', 6), 1800) } }
}
