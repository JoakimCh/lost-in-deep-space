// The arm on the ceiling rail (ship/rail.js). It goes along its rail, stops, and shines its eye on things as if it were counting them. When somebody walks in, that is more interesting.
import * as THREE from 'three/webgpu'
import { Geo } from '../ship/geo.js'
import { Rng, hash } from '../ship/core.js'
import { toGeometry } from './world.js'
import { PIECES, LINK, DROP } from '../ship/rail.js'
import { ITEMS } from './ui.js'
const V = (...a) => new THREE.Vector3(...a), Z = V(0, 0, 1), rnd = (a, b) => a + Math.random() * (b - a)
const SAY = ['STOCK COUNT. PLEASE HOLD STILL.', 'ITEM: ONE PERSON. SHELF: NONE. It thinks about that for a while.', 'It looks at your shoes, then at the floor behind you, then at your shoes.', 'It comes down until its eye is level with yours, and stays there. You are the first to blink.', 'EVERYTHING IS WHERE IT WAS LEFT. It does not sound pleased about it.', 'It tilts its head one way. You tilt yours. It tilts the other way.']
export class RailArms {
  constructor(game) { const { R, w } = Object.assign(this, { game, R: game.R, w: game.w }); this.list = []; w.listeners.push((e, d) => { if (e === 'load') this.add(d); else this.list = this.list.filter(a => a.d !== d || (a.m.forEach(m => R.scene.remove(m)), this.off(a), false)) }) }
  add(d) {
    if (!d.rail) return; this.geo ||= PIECES.map((f, i) => { const g = new Geo(new Rng(340 + i)); g.solid = false; g.dirt = 10; f(g); return toGeometry(g.finish()) }); const wp = p => V(...p.map((v, i) => v + d.org[i])), m = this.geo.map(q => { const m = new THREE.Mesh(q, this.R.mat); m.visible = false; this.R.scene.add(m); return m }), A = wp(d.rail.a), B = wp(d.rail.b), n = B.clone().sub(A), L = n.length(); n.divideScalar(L)
    const u = rnd(0, L), a = { d, m, A, n, L, u, v: 0, to: u, st: 'rest', t: rnd(0, 3), bored: 0, met: 0, shy: 0, eye: V(), look: V(), alongX: Math.abs(n.x) > .5, key: d.id + ':arm' }; a.eye.copy(A).addScaledVector(n, u).add(V(0, -.6, 0)); a.look.copy(a.eye).add(V(0, -1, 0)); this.list.push(a); this.pick(a)
  }
  base(a, u = a.u) { return a.A.clone().addScaledVector(a.n, u).add(V(0, -DROP, 0)) }
  pick(a) { // in a robot bay mostly the robot on the table. Elsewhere the next thing to look at: something in reach of the rail, with nothing in the way of the arm
    a.mending = 0; if (a.d.rail.mend && Math.random() < .8) { const p = V(...a.d.rail.mend.map((v, i) => v + a.d.org[i])); a.mending = 1; a.to = Math.max(0, Math.min(a.L, p.clone().sub(a.A).dot(a.n) + rnd(-.15, .15))); a.aim = p.clone().add(V(rnd(-.08, .08), -.02, rnd(-.08, .08))); a.goal = p.clone().add(V(rnd(-.16, .16), rnd(.2, .3), rnd(-.16, .16))); a.st = 'go'; return }
    a.to = rnd(0, a.L); const b = this.base(a, a.to), s = Math.random() < .5 ? 1 : -1, r = rnd(.15, .75) * s, side = a.alongX ? V(0, 0, r) : V(r, 0, 0); a.goal = b.clone().add(side).add(V(0, -rnd(.35, .8), 0)); a.aim = a.goal.clone().add(side.multiplyScalar(1.1)).add(V(rnd(-.3, .3), -.8, rnd(-.3, .3))); if (this.w.solid([a.goal.x, a.goal.y, a.goal.z], .16, a.goal.y - .16, a.goal.y + .16, []).length) a.goal = b.add(V(0, -.4, 0)); a.st = 'go'
  }
  hurt(a) { a.shy = 18; a.bored = 30; a.to = Math.hypot(...['x', 'z'].map(k => this.base(a, 0)[k] - this.game.pl.p[k === 'x' ? 0 : 2])) > a.L / 2 ? 0 : a.L; a.st = 'shy'; this.game.audio.tone([...a.eye], .06, .3, 900, 420, 'square', .4) }
  struck(e, d, max) { for (const a of this.list) { const v = a.eye.clone().sub(V(...e)), t = v.dot(V(...d)); if (t > 0 && t < max && v.lengthSq() - t * t < .035) { this.hurt(a); return t } } return 0 }
  see(see) { for (const a of this.list) if (!a.shy) see([a.eye.x, a.eye.y, a.eye.z], 1.9, .3, () => { const s = this.game.save, gift = !s.taken[a.key]; return { label: 'Stockkeeper', sub: gift && a.bored > 1.5 ? 'It is holding something out to you' : 'It is looking at you', f: () => {
    this.game.audio.chirp([...a.eye]); a.bored = Math.min(a.bored, 5); if (gift && a.bored > 1.5) { s.taken[a.key] = 1; const k = ['battery', 'fuse', 'can', 'coil', 'meds', 'filter'][hash(a.d.room.seed, 218) % 6]; this.game.give(k); return this.game.ui.say(`${ITEMS[k][0]}. It must have come from the top of a shelf, right at the back.\nSOMEBODY SHOULD USE THIS, it says.`, 7) } this.game.ui.say(SAY[Math.random() * SAY.length | 0], 6) } } }) }
  off(a) { const L = a.d.lampsW, i = L?.indexOf(a.lamp) ?? -1; if (i >= 0) L.splice(i, 1) }
  update(dt) {
    const G = this.game, P = G.pl.p, O = this.R.O, A = G.audio, his = V(P[0], P[1] + G.pl.h, P[2]); for (const a of this.list) {
      const on = this.w.visible.has(a.d.id); for (const m of a.m) m.visible = on; const far = Math.hypot(a.eye.x - P[0], a.eye.z - P[2]); if (far > 26) { this.off(a); continue }
      const here = this.w.cur?.id === a.d.id, u0 = Math.max(0, Math.min(a.L, his.clone().sub(a.A).dot(a.n))), across = this.base(a, u0).setY(0).distanceTo(his.clone().setY(0)); a.t -= dt; a.shy = Math.max(0, a.shy - dt); let goal, aim, sp = .55
      if (here && !a.shy && across < 2.6 && a.bored < 24) { // him
        a.bored += dt; const b = this.base(a, u0), v = b.clone().sub(his).setY(0), l = v.length(); if (l < .25) v.copy(a.n).multiplyScalar(u0 > a.L / 2 ? -1 : 1); v.normalize(); a.to = Math.max(0, Math.min(a.L, u0 + (l < .7 ? (u0 > a.L / 2 ? -.75 : .75) : 0))); goal = his.clone().addScaledVector(v, .82); if (l < .7) goal = his.clone().addScaledVector(a.n, (u0 > a.L / 2 ? -1 : 1) * .82); goal.y = Math.max(a.d.org[1] + 1.35, his.y + .06 + .03 * Math.sin(G.t * 1.7)); aim = his; sp = .95; a.st = 'him'; if (!a.met && far < 2.2) { a.met = 1; A.chirp([...a.eye]) }
        if (G.lampOn && G.save.lamp > 0 && G.beamHits([...a.eye])) { aim = his.clone().add(V(a.n.z * .9, -.7, -a.n.x * .9)); a.bored += dt } // it does not care for a lamp in the eye
      } else {
        if (!here || across > 4) { a.bored = Math.max(0, a.bored - dt * .5); if (far > 7) a.met = 0 } if (a.st === 'him') this.pick(a); if (a.st === 'shy' && !a.shy) this.pick(a)
        if (a.shy) { const b = this.base(a); goal = b.clone().addScaledVector(a.n, .2).add(V(0, -.24, 0)); aim = goal.clone().add(V(0, -1, 0)); sp = 1.6 } else if (Math.abs(a.u - a.to) > .03) { const b = this.base(a); goal = b.add(V(0, -.5, 0)).addScaledVector(a.n, .22); aim = goal.clone().add(V(0, -1, 0)).addScaledVector(a.n, Math.sign(a.to - a.u) * .7) }
        else { if (a.st === 'go') { a.st = 'work'; a.t = rnd(4, 9); this.servo(a, far) } goal = a.goal; aim = a.mending ? a.aim : a.aim.clone().add(V(Math.sin(G.t * .8) * .34, 0, Math.cos(G.t * .63) * .34)); if (a.mending && this.w.powered(a.d.id) && !a.shy) { a.arc = (a.arc ?? 1) - dt; if (a.arc < 0) { a.arc = Math.random() < .3 ? rnd(1.2, 3) : rnd(.08, .22); if (on && far < 16) { G.impacts.sparks([...a.aim], [rnd(-.5, .5), 1, rnd(-.5, .5)], 3, .5); A.noise([...a.aim], .05, .09, 3200, 1.2, 'bandpass', .3, .02) } } } if (a.t < 0) { this.pick(a); this.servo(a, far) } }
      }
      const dx = a.to - a.u, want = Math.sign(dx) * Math.min(sp, Math.abs(dx) * 2.4); a.v += (want - a.v) * Math.min(1, dt * 3.5); a.u = Math.max(0, Math.min(a.L, a.u + a.v * dt)); const b = this.base(a), step = goal.clone().sub(a.eye), l = step.length(), k = Math.min(1, dt * 2.6); if (l > .001) a.eye.addScaledVector(step, Math.min(k, dt * 1.5 / l)); a.look.lerp(aim, Math.min(1, dt * 4))
      const v = a.eye.clone().sub(b), reach = LINK[0] + LINK[1] - .02, d = Math.max(.2, Math.min(reach, v.length())); v.normalize(); a.eye.copy(b).addScaledVector(v, d); if (!on) { this.off(a); continue }
      const q = (d * d + LINK[0] ** 2 - LINK[1] ** 2) / (2 * d), h = Math.sqrt(Math.max(0, LINK[0] ** 2 - q * q)), side = a.pole ||= a.n.clone(), want2 = a.n.clone().multiplyScalar(a.u > a.L / 2 ? 1 : -1).add(V(0, .12, 0)); side.lerp(want2, Math.min(1, dt * 2)); const pole = side.clone().addScaledVector(v, -side.dot(v)); if (pole.lengthSq() < .01) pole.set(v.z, 0, -v.x); pole.normalize(); const elbow = b.clone().addScaledVector(v, q).addScaledVector(pole, h), lo = v => v.clone().sub(V(O[0], 0, O[2])), [car, up, fore, head] = a.m
      car.position.copy(lo(b)).add(V(0, DROP, 0)); car.rotation.y = a.alongX ? 0 : Math.PI / 2; up.position.copy(lo(b)); up.quaternion.setFromUnitVectors(Z, elbow.clone().sub(b).normalize()); fore.position.copy(lo(elbow)); fore.quaternion.setFromUnitVectors(Z, a.eye.clone().sub(elbow).normalize()); head.position.copy(lo(a.eye)); head.lookAt(lo(a.look)); head.updateMatrix(); a.tilt = (a.tilt || 0) + ((a.st === 'him' ? Math.sin(G.t * .55) * .45 : 0) - (a.tilt || 0)) * Math.min(1, dt * 2); head.rotateZ(a.tilt)
      const f = a.look.clone().sub(a.eye).normalize(), z = a.d.lampsW.find(l => l !== a.lamp); a.lamp ||= { p: [0, 0, 0], c: [.62, .58, .46], s: 1, r: 4.5, lo: z?.lo || a.d.lo, hi: z?.hi || a.d.hi, i: 0, own: 1 }; a.lamp.p = [...a.eye.clone().addScaledVector(f, .22)]; if (!a.d.lampsW.includes(a.lamp)) a.d.lampsW.push(a.lamp)
      if (Math.abs(a.v) > .15 && (a.hum = (a.hum || 0) - dt) < 0 && far < 9) { a.hum = .5; A.tone([...b], .018, .6, 150 + Math.abs(a.v) * 90, 150 + Math.abs(a.v) * 90, 'triangle', .3, .15) }
    }
  }
  servo(a, far) { if (far < 9) this.game.audio.tone([...a.eye], .025, .3, 380, 560, 'triangle', .3, .06) }
}
