// Places to hide: empty robot hatches, lockers and under bunks. In there nothing finds him, unless it saw him go in or he puts the lamp on.
// He sits (game.sit) with hide set to the kind of place: walking or the use button takes him out again.
import { HOLE } from '../ship/bots.js'
const HINT = { hatch: 'You draw your knees up. It smells of machine oil and warm dust.', locker: 'You pull the door to, and breathe through your mouth.', bed: 'You lie flat, with your cheek against the deck.' }
export class Hideouts {
  constructor(game) { this.g = game; this.beat = 0 }
  see(see) {
    const g = this.g, P = g.pl.p, wary = g.pl.crouch || g.walkers.near(); for (const h of g.robots.homes) if (!h.bot && Math.abs(h.p[1] - P[1]) < 1) see([h.p[0], h.p[1] + HOLE.h / 2, h.p[2]], 2.3, .5, () => ({ label: 'Hide in the hatch', sub: 'The robot is long gone', f: () => this.enter('hatch', [h.p[0] - h.n[0] * .02, h.p[1] + .37, h.p[2] - h.n[1] * .02], h.yaw + Math.PI, h) }))
    if (!wary) return; for (const d of g.w.collidersNear(P)) {
      for (const q of d.parts) if (q.name === 'locker') { const p = q.w ||= g.parts.world(d, q.at); if (Math.hypot(p[0] - P[0], p[2] - P[2]) < 2.2) see(p, 2.1, .6, () => { const y = Math.atan2(P[0] - p[0], P[2] - p[2]), a = Math.round(y / (Math.PI / 2)) * Math.PI / 2; return { label: 'Hide in the locker', f: () => this.enter('locker', [p[0] - Math.sin(a) * .1, d.org[1] + 1.48, p[2] - Math.cos(a) * .1], a + Math.PI) } }) }
      for (const u of d.uses) if (u.t === 'bed') see([u.w[0], d.org[1] + .25, u.w[2]], 2.4, .75, () => ({ label: 'Hide under the bunk', f: () => { const y = Math.atan2(P[0] - u.w[0], P[2] - u.w[2]); this.enter('bed', [u.w[0], d.org[1] + .2, u.w[2]], y + Math.PI) } }))
    }
  }
  enter(kind, eye, yaw, home) {
    const g = this.g, P = g.pl, s = g.save, known = g.walkers.list.some(a => a.st === 'hunt' && a.level && a.lost < 1.2), n = s.felt['hid_' + kind] = (s.felt['hid_' + kind] || 0) + 1; this.lamp = g.lampOn; g.lampOn = false; g.arms.aiming = false; this.home = home; if (home) home.peek = 1
    g.sit = { u: { what: 'hide', w: eye, face: yaw, n: 0, room: g.w.rooms.get(g.w.cur?.id) }, back: [...P.p], t: 0, hp: s.health, n: 0, hide: { kind, known }, eye: .3, face: yaw }; P.p = [eye[0], eye[1] - .3, eye[2]]; P.h = .3; P.v = [0, 0, 0]; P.moving = 0; P.stepped = null; P.yaw = yaw; P.pitch = 0
    document.body.classList.add('hid', kind); g.audio.noise(null, .12, .4, kind === 'locker' ? 900 : 420, .8, 'bandpass', .3, .05); if (kind !== 'bed') setTimeout(() => g.audio.clunk(eye), 300); if (n === 1) g.ui.say(known ? 'It saw you.' : HINT[kind], 5)
  }
  out(dragged) { const g = this.g, q = g.sit; if (!q?.hide) return; g.pl.p = q.back; g.pl.h = .9; g.sit = null; this.done(); if (dragged) g.ui.say('It has you by the arm.', 3) }
  done() { const g = this.g; document.body.classList.remove('hid', 'hatch', 'locker', 'bed'); if (this.home) this.home.peek = 0; this.home = null; if (this.lamp && !g.lampOn) g.lampOn = true; this.lamp = false }
  update(dt) { // his own heart, when it is close
    const g = this.g, q = g.sit; if (!q?.hide) return; const P = g.pl, e = Math.atan2(Math.sin(P.yaw - q.face), Math.cos(P.yaw - q.face)); P.yaw = q.face + Math.max(-.95, Math.min(.95, e)); P.pitch = Math.max(-.4, Math.min(.6, P.pitch)); const d = Math.min(99, ...g.walkers.list.filter(a => a.level && a.st !== 'dead').map(a => a.d)); if (d < 14 && (this.beat -= dt) < 0) { this.beat = .62 + d * .035; g.audio.heart() }
  }
}
