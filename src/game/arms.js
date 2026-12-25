// Old guns, loud and scarce to feed, and a crowbar that is neither. Their shapes and numbers are in ship/guns.js. All of them are heard by everything around.
import * as THREE from 'three/webgpu'
import { Geo, M } from '../ship/geo.js'
import { GUNS, LOOK, WRIST, ELBOW, gunGeo, held } from '../ship/guns.js'
import { Rng } from '../ship/core.js'
import { toGeometry } from './world.js'

export { GUNS, gunGeo }
const geoOf = f => { const g = new Geo(new Rng(6)); g.solid = false; g.dirt = 22; f(g); return toGeometry(g.finish()) }
export class Arms {
  constructor(R, w, pl, audio, game) {
    Object.assign(this, { R, w, pl, audio, game }); this.view = new THREE.Group(); this.view.rotation.order = 'YXZ'; R.scene.add(this.view); this.m = {}; this.sl = {}
    const f = new Geo(new Rng(3)); f.solid = false; f.set(M.LAMP, [1, .7, .3], { ex: 1, rust: 0, grow: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; f.cyl([0, 0, 0], [Math.cos(a) * .055, Math.sin(a) * .055, -.05], .009, .0005, 5, false) } f.cyl([0, 0, .01], [0, 0, -.15], .016, .001, 7, false); this.fl = new THREE.Mesh(toGeometry(f.finish()), R.mat); this.fl.frustumCulled = false; this.fl.visible = false; this.view.add(this.fl)
    const puff = c => { const g = new Geo(new Rng(4)); g.solid = false; g.set(c ? M.FLESH : M.LAMP, c ? [1, .35, .25] : [1, .6, .25], { ex: 1, rust: 0, grow: 0 }); for (let i = 0; i < 9; i++) g.blob(...[0, 0, 0].map(() => g.rng.r(-1, 1)), .16, .16, .16, 5, .2); return toGeometry(g.finish()) }, gs = [puff(0), puff(1)]
    this.puffs = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(gs[i & 1], R.mat); m.visible = false; m.t = 0; R.scene.add(m); return m }); this.pi = 0; this.cool = 0; this.kick = 0; this.flash = 0; this.re = 0; this.up = 0; this.held = false; this.sw = [0, 0]
    R.preShadow = () => { this.vis = this.view.visible; this.view.visible = false }; R.postShadow = () => { this.view.visible = this.vis }
  }
  shape(k) { // made the first time it is held: which finish it has came with the one he found
    const n = (this.game.save.finish ||= {})[k] || 0, mesh = f => { const m = new THREE.Mesh(geoOf(g => { g.low = !this.R.t.q; f(g) }), this.R.mat); m.userData.rest = [3, 1, 5]; m.frustumCulled = false; m.visible = false; this.view.add(m); return m }
    this.m[k] = mesh(g => { gunGeo(k, g, n, 'body'); held(k, g, GUNS[k].melee && 'hand') }); if (GUNS[k].melee) this.fore = mesh(g => held(k, g, 'arm')); if (GUNS[k].slide) this.sl[k] = mesh(g => gunGeo(k, g, n, 'slide'))
  }
  get cur() { return this.game.save.gun }
  owned() { return Object.keys(GUNS).filter(k => this.game.save.mag[k] !== undefined) }
  cycle() { const o = this.owned(); if (!o.length) return this.game.ui.say('Your hands are empty. Security posts kept an armoury, and any workshop may have left a crowbar.'); const L = [...o, null], i = L.indexOf(this.cur); this.game.save.gun = L[(i + 1) % L.length]; this.re = 0; this.up = 0; this.audio.clunk(this.pl.p); this.hud() }
  gain(k, seed = 0) { const s = this.game.save; if (s.mag[k] === undefined) { (s.finish ||= {})[k] = seed % LOOK[k].length; for (const M of [this.m, this.sl]) if (M[k]) { this.view.remove(M[k]); M[k].geometry.dispose(); delete M[k] } } if (GUNS[k].melee) { const had = s.mag[k] !== undefined; if (!had) { s.mag[k] = 1; s.gun = k; this.up = 0; this.hud() } return !had } if (s.mag[k] !== undefined) { this.game.give('rounds', 8); return false } s.mag[k] = GUNS[k].mag; s.gun = k; this.up = 0; this.hud(); return true }
  reload() { const s = this.game.save, G = GUNS[this.cur]; if (!G || G.melee || this.re > 0 || s.mag[this.cur] >= G.mag) return; if (!(s.inv.rounds > 0)) { this.audio.dry(); return this.game.ui.say('No rounds left.', 2) } this.re = G.reload; this.audio.mag() }
  hud() { const s = this.game.save; this.game.ui.ammo(GUNS[this.cur]?.melee ? [] : this.cur ? [s.mag[this.cur], s.inv.rounds || 0] : null, this.owned().length > 0) }
  puff(p, flesh) { let m = this.puffs[(this.pi = (this.pi + 2) % 8) + (flesh ? 1 : 0)]; m.at = p; m.t = flesh ? .28 : .12; m.t0 = m.t; m.visible = true; m.rotation.set(Math.random() * 6, Math.random() * 6, 0) }
  shoot() {
    const s = this.game.save, k = this.cur, G = GUNS[k]; if (!G || this.cool > 0 || this.re > 0 || this.game.paused || this.up < .7) return; if (G.melee) { this.cool = G.gap; this.swing = 0; this.struck = false; this.side = -(this.side || 1); return this.audio.whoosh() } if (s.mag[k] < 1) { this.cool = .3; if (s.inv.rounds > 0) this.reload(); else { this.audio.dry(); this.held = false } return }
    s.mag[k]--; this.cool = G.gap; const P = this.pl.p, e = [P[0], P[1] + this.pl.h, P[2]], sp = G.spread * (this.pl.crouch ? .6 : 1) * (1 + this.kick * 6), d0 = this.pl.dir(), j = () => (Math.random() + Math.random() - 1) * sp, d = [d0[0] + j(), d0[1] + j(), d0[2] + j()], L = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= L
    const [wall] = this.w.ray(e, d, 40), B = this.game.brood, W = this.game.weavers, help = this.game.ui.touch ? .035 : .004, h0 = B.aim(e, d, wall + .1, help), h = W.aim(e, d, h0 ? h0.t - 1.1 : wall, help) || h0, bug = this.game.insects.aim(e, d, h ? h.t - .5 : wall + .06, help * .6); if (bug) { this.puff(e.map((v, i) => v + d[i] * (bug.t - .04)), 0); this.squash(bug, d) } else if (h) { const p = e.map((v, i) => v + d[i] * (h.t - .15)); this.puff(p, 1); this.audio.thud(p); h.kind === 'egg' ? B.pop(h.a) : (h.kind === 'weaver' ? W : B).hurt(h.a, G.dmg * (h.t > 18 ? .6 : 1), P) } else if (this.game.railarms.struck(e, d, wall)) this.audio.clang(P, 1.6, .5); else if (wall < 40) { const g = this.game, p = e.map((v, i) => v + d[i] * (wall - .05)); g.parts.hit(e, d, wall + .15, .02) || (this.puff(p, 0), this.audio.ping(p)); for (const r of this.game.fauna.rats.list) if (Math.hypot(r.p[0] - p[0], r.p[1] - p[1], r.p[2] - p[2]) < .5) { this.game.fauna.rats.list = this.game.fauna.rats.list.filter(x => x !== r); this.audio.squeak(p) } }
    this.audio.shot(k); this.game.insects.scare(P, 7); this.game.uproar = Math.max(this.game.uproar || 0, 1); B.hear(P, G.noise); W.hear(P, G.noise); for (const r of this.game.fauna.rats.list) if (r.st !== 'flee') { r.st = 'flee'; r.tg = r.home } this.kick = Math.min(1.6, this.kick + (G.auto ? .45 : 1)); this.pl.pitch = Math.min(1.5, this.pl.pitch + G.kick * (.6 + Math.random() * .6)); this.pl.yaw += (Math.random() - .5) * G.kick * .6; this.flash = .045; this.hud(); if (s.mag[k] < 1 && s.inv.rounds > 0) setTimeout(() => this.reload(), 260)
  }
  squash(bug, d) { const s = this.game.save; this.game.insects.kill(bug, d); if ((bug.h === this.game.insects.spiders || bug.h === this.game.insects.hang) && !s.felt.spider) { s.felt.spider = 1; this.game.ui.say('It drops, and folds up. It had not done you any harm.', 6) } }
  // The bar arrives. What it meets decides the sound, and whether it survives
  strike() {
    const G = GUNS.crowbar, g = this.game, P = this.pl.p, e = [P[0], P[1] + this.pl.h, P[2]], d = this.pl.dir(), A = this.audio, [wall] = this.w.ray(e, d, G.melee), at = t => e.map((v, i) => v + d[i] * t), h0 = g.brood.aim(e, d, wall + .15, .16), h = g.weavers.aim(e, d, h0 ? h0.t - 1.1 : wall - .3, .14) || h0
    const bug = g.insects.aim(e, d, h ? h.t - .5 : wall + .08, .075); if (bug) { this.kick = 1; A.thud(at(bug.t)); return this.squash(bug, d) }
    if (h) { this.puff(at(h.t - .15), 1); A.thud(at(h.t)); g.shake = Math.max(g.shake, .15); this.kick = 1; return h.kind === 'egg' ? g.brood.pop(h.a) : (h.kind === 'weaver' ? g.weavers : g.brood).hurt(h.a, G.dmg, P) }
    for (const b of [...g.robots.crew, ...g.robots.weld.list]) { const v = [b.p[0] - e[0], b.p[1] + .35 - e[1], b.p[2] - e[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (t > 0 && t < 1.9 && Math.hypot(...v) ** 2 - t * t < .1) { this.kick = 1; A.clang(at(t), 1.5, .5); return g.ui.say(['It rolls back a little, and forward again. PLEASE MIND THE PAINT.', 'It turns its lamp on you, and waits. Then it goes on with what it was doing.', 'THAT IS NOT A PROCEDURE I KNOW, it says.'][Math.random() * 3 | 0], 6) } }
    if (g.railarms.struck(e, d, 1.9)) { this.kick = 1; A.clang(at(1), 1.6, .5); return g.ui.say('It snatches itself up under the ceiling and goes to the far end of its rail.', 5) }
    const hit = g.parts.hit(e, d, Math.min(G.melee, wall + .15), .07) || g.parts.touch(e, d, G.melee); if (!hit) return; this.kick = 1; g.shake = Math.max(g.shake, .08); g.brood.hear(P, hit.loud); g.weavers.hear(P, hit.loud); g.insects.scare(at(1), 2.5); for (const r of g.fauna.rats.list) if (r.st !== 'flee') { r.st = 'flee'; r.tg = r.home }
  }
  // The blow comes out of the wrist: the hand cocks back, snaps over and follows through, while the elbow stays about where it was and the forearm only follows
  wield(dt, c) {
    const t = this.swing, ease = x => x * x * (3 - 2 * x), w = t === undefined ? 0 : t < .08 ? -.45 * ease(t / .08) : t < .15 ? -.45 + 1.45 * ((t - .08) / .07) ** 1.4 : 1 - ease(Math.min(1, (t - .15) / .33)), tall = c.aspect < 1, low = 1 - this.up, b = this.pl.bob, mv = Math.min(1, this.pl.moving / 3), V = (...a) => new THREE.Vector3(...a), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), hit = Math.max(0, w), back = Math.min(0, w)
    const p0 = V(tall ? .12 : .22, -.27, -.5), q0 = Q(-.22, .25, .1), base = V(Math.cos(b) * .008 * mv, -low * .4 + Math.abs(Math.sin(b)) * .008 * mv, 0), m = this.m.crowbar; this.view.position.copy(c.position).add(base.applyQuaternion(c.quaternion)); this.view.quaternion.copy(c.quaternion)
    const p = p0.clone().add(V(-hit * .055, hit * .05 - back * .03, -hit * .1 - back * .06 + this.kick * .025)), q = Q(-.22 - hit * .9 - back * .75 + this.kick * .12, .25 + hit * .3, .1 + hit * .38); m.position.copy(p); m.quaternion.copy(q)
    const wrist = V(...WRIST).applyQuaternion(q).add(p), elbow = V(...ELBOW).applyQuaternion(q0).add(p0).add(p.clone().sub(p0).multiplyScalar(.45)).add(V(hit * .015, hit * .1, 0)), rest = V(...ELBOW).sub(V(...WRIST)).applyQuaternion(q0).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(rest, elbow.sub(wrist).normalize()); this.fore.quaternion.copy(turn.multiply(q0)); this.fore.position.copy(wrist).sub(V(...WRIST).applyQuaternion(this.fore.quaternion))
  }
  update(dt) {
    const s = this.game.save, k = this.cur, G = GUNS[k], R = this.R, c = R.camera; this.cool -= dt; this.flash -= dt; this.kick *= Math.exp(-dt * 9); if (this.held && G && (G.auto || !this.was)) this.shoot(); this.was = this.held
    if (this.re > 0 && (this.re -= dt) <= 0 && G) { const n = Math.min(G.mag - s.mag[k], s.inv.rounds || 0); s.mag[k] += n; s.inv.rounds -= n; this.audio.clunk(this.pl.p); this.hud() }
    this.up += ((G ? 1 : 0) - this.up) * Math.min(1, dt * 7); if (G && !this.m[k]) this.shape(k); for (const M of [this.m, this.sl]) for (const q in M) M[q].visible = q === k; if (this.fore) this.fore.visible = !!G?.melee; if (this.sl[k]) { const open = s.mag[k] < 1 && !(this.re > 0 && this.re < .3) ? 1 : Math.max(0, 1 - Math.abs((G.gap - this.cool) / .035 - 1)); this.sl[k].position.z = G.slide * open } this.view.visible = !!G
    if (G) { // hangs off the camera; tips up when a wall is close
      const near = Math.max(0, 1 - ((this.game.wallT ?? 9) - .35) / .5), b = this.pl.bob, mv = Math.min(1, this.pl.moving / 3), low = 1 - this.up, re = this.re > 0 ? Math.sin(Math.min(1, (G.reload - this.re) / G.reload) * Math.PI) : 0, tall = c.aspect < 1, off = new THREE.Vector3(G.at?.[0] * (tall ? .55 : 1) + Math.cos(b) * .008 * mv, (G.at?.[1] || 0) - low * .3 - re * .1 - near * .03 + Math.abs(Math.sin(b)) * .008 * mv - Math.sin(R.time * 1.3) * .002, (G.at?.[2] || 0) + this.kick * .05 + near * .12).applyQuaternion(c.quaternion)
      this.view.position.copy(c.position).add(off); this.view.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.kick * .16 + near * .9 - low * .5 - re * .5, .035 + re * .4, re * .35)))
    }
    if (G?.melee && this.swing !== undefined) { const t = this.swing += dt; if (t > .14 && !this.struck) { this.struck = true; this.strike() } if (t > .5) this.swing = undefined }
    if (G?.melee) this.wield(dt, c)
    this.fl.visible = this.flash > 0 && !!G?.muzzle; if (this.fl.visible) { this.fl.position.set(0, G.muzzle[0], G.muzzle[1]); this.fl.rotation.z = Math.random() * 6; const p = c.position, d = this.pl.dir(), B = 1e5; R.lamps.unshift({ p: [p.x + R.O[0] + d[0] * .7, p.y + d[1] * .7 - .05, p.z + R.O[2] + d[2] * .7], c: [1, .68, .34], i: 16, r: 16, k: 99, lo: [-B, -B, -B], hi: [B, B, B] }) }
    for (const m of this.puffs) if (m.visible) { m.t -= dt; if (m.t <= 0) m.visible = false; else { const q = 1 - m.t / m.t0; m.position.set(m.at[0] - R.O[0], m.at[1] - q * q * .1, m.at[2] - R.O[2]); m.scale.setScalar((m.t0 > .2 ? .05 : .02) + q * (m.t0 > .2 ? .13 : .06)) } }
  }
}
