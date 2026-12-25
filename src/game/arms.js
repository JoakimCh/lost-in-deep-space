// Two old guns, loud and scarce to feed, and a crowbar that is neither. All of them are heard by everything around.
import * as THREE from 'three/webgpu'
import { Geo, M, curve } from '../ship/geo.js'
import { Rng } from '../ship/core.js'
import { toGeometry } from './world.js'

export const GUNS = {
  pistol: { name: 'Pistol', mag: 10, dmg: 34, gap: .24, spread: .008, kick: .035, noise: 26, reload: 1.3 },
  smg: { name: 'Submachine gun', mag: 28, dmg: 17, gap: .085, spread: .026, kick: .014, noise: 32, reload: 1.9, auto: 1 },
  crowbar: { name: 'Crowbar', mag: 1, dmg: 32, gap: .55, melee: 1.95 }
}
const DARK = [.8, .82, .86], o = { rust: .35, grow: 0 }
export function gunGeo(kind, g = new Geo(new Rng(6))) { // muzzle towards -z, grip at the origin
  g.solid = false; g.dirt = 22; const S = M.STEEL
  if (kind === 'crowbar') { // held low on the bar, the hook up and forward
    const red = [1.15, .2, .13], q = { rust: .45, grow: 0 }, bare = [1.25, 1.25, 1.3]; g.set(M.PANEL, red, q).tube([[0, -.16, 0], [0, .1, 0], [0, .4, 0]], .0125, 6, true)
    g.set(M.PANEL, red, q).tube(curve([[0, .4, 0], [0, .455, -.008], [0, .485, -.045], [0, .47, -.085]], 7), .0125, 6); g.set(S, bare, { rust: .3, grow: 0 }).tube([[0, .47, -.085], [0, .452, -.103], [0, .425, -.12]], t => .0125 - t * .002, 6, true); for (const s of [-1, 1]) g.push().move(s * .009, .42, -.122).rotX(.5).slab(-.007, -.03, -.004, .007, .012, .004, .002).pop()
    g.set(S, bare, { rust: .3, grow: 0 }).push().move(0, -.16, 0).rotX(-.28).slab(-.017, -.055, -.004, .017, .004, .005, .002).pop()
  } else if (kind === 'pistol') {
    g.set(S, [1.5, 1.5, 1.55], o).slab(-.014, .035, -.135, .014, .072, .055, .005); g.set(S, DARK, o).slab(-.013, .012, -.11, .013, .036, .05, .004).cyl([0, .053, -.15], [0, .053, -.13], .0085, .0085, 12); for (let i = 0; i < 5; i++) g.slab(-.0152, .04, .02 + i * .006, .0152, .068, .0225 + i * .006, .0005)
    g.push().move(0, .01, .03).rotX(.22); g.set(M.RUBBER, [.6, .42, .32], { rust: .1, grow: 0 }).slab(-.015, -.1, -.02, .015, .008, .024, .006); g.pop(); g.set(S, DARK, o).tube([[0, .012, -.045], [0, -.022, -.04], [0, -.026, -.015], [0, -.004, .004]], .0028, 6).cyl([0, .008, -.02], [0, -.014, -.014], .003, .002, 6).slab(-.0025, .072, -.128, .0025, .08, -.12, .0008).slab(-.008, .072, .042, -.003, .079, .05, .0008).slab(.003, .072, .042, .008, .079, .05, .0008)
  } else {
    g.set(S, [1.2, 1.2, 1.25], o).slab(-.02, .02, -.2, .02, .085, .13, .008); g.set(S, DARK, o).cyl([0, .052, -.34], [0, .052, -.2], .017, .017, 14).cyl([0, .052, -.37], [0, .052, -.34], .01, .01, 10); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.cyl([s * .0165, .052, -.32 + i * .025], [s * .0185, .052, -.32 + i * .025], .005, .005, 7)
    g.push().move(0, .02, .05).rotX(.2); g.set(M.RUBBER, [.6, .6, .6], { rust: .1, grow: 0 }).slab(-.016, -.1, -.02, .016, .005, .026, .006); g.pop(); g.set(S, DARK, o).slab(-.012, -.17, -.12, .012, .02, -.075, .004); g.tube([[0, .02, -.03], [0, -.018, -.025], [0, -.022, .005], [0, .0, .025]], .003, 6); g.tube([[-.014, .07, .13], [-.014, .065, .27], [-.014, -.03, .29]], .005, 7).tube([[.014, .07, .13], [.014, .065, .27], [.014, -.03, .29]], .005, 7).slab(-.02, -.05, .283, .02, .075, .295, .004); g.slab(-.004, .085, -.19, .004, .1, -.18, .001).slab(-.01, .085, .08, .01, .099, .09, .001).cyl([.02, .062, -.06], [.045, .062, -.06], .006, .006, 8)
  }
  return g
}
export class Arms {
  constructor(R, w, pl, audio, game) {
    Object.assign(this, { R, w, pl, audio, game }); this.view = new THREE.Group(); this.view.rotation.order = 'YXZ'; R.scene.add(this.view); this.m = {}; for (const k in GUNS) { const m = this.m[k] = new THREE.Mesh(toGeometry(gunGeo(k).finish()), R.mat); m.userData.rest = [3, 1, 5]; m.frustumCulled = false; m.visible = false; this.view.add(m) }
    const f = new Geo(new Rng(3)); f.solid = false; f.set(M.LAMP, [1, .7, .3], { ex: 1, rust: 0, grow: 0 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; f.cyl([0, 0, 0], [Math.cos(a) * .055, Math.sin(a) * .055, -.05], .009, .0005, 5, false) } f.cyl([0, 0, .01], [0, 0, -.15], .016, .001, 7, false); this.fl = new THREE.Mesh(toGeometry(f.finish()), R.mat); this.fl.frustumCulled = false; this.fl.visible = false; this.view.add(this.fl)
    const puff = c => { const g = new Geo(new Rng(4)); g.solid = false; g.set(c ? M.FLESH : M.LAMP, c ? [1, .35, .25] : [1, .6, .25], { ex: 1, rust: 0, grow: 0 }); for (let i = 0; i < 9; i++) g.blob(...[0, 0, 0].map(() => g.rng.r(-1, 1)), .16, .16, .16, 5, .2); return toGeometry(g.finish()) }, gs = [puff(0), puff(1)]
    this.puffs = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(gs[i & 1], R.mat); m.visible = false; m.t = 0; R.scene.add(m); return m }); this.pi = 0; this.cool = 0; this.kick = 0; this.flash = 0; this.re = 0; this.up = 0; this.held = false; this.sw = [0, 0]
    R.preShadow = () => { this.vis = this.view.visible; this.view.visible = false }; R.postShadow = () => { this.view.visible = this.vis }
  }
  get cur() { return this.game.save.gun }
  owned() { return Object.keys(GUNS).filter(k => this.game.save.mag[k] !== undefined) }
  cycle() { const o = this.owned(); if (!o.length) return this.game.ui.say('Your hands are empty. Security posts kept an armoury, and any workshop may have left a crowbar.'); const L = [...o, null], i = L.indexOf(this.cur); this.game.save.gun = L[(i + 1) % L.length]; this.re = 0; this.up = 0; this.audio.clunk(this.pl.p); this.hud() }
  gain(k) { const s = this.game.save; if (GUNS[k].melee) { const had = s.mag[k] !== undefined; if (!had) { s.mag[k] = 1; s.gun = k; this.up = 0; this.hud() } return !had } if (s.mag[k] !== undefined) { this.game.give('rounds', 8); return false } s.mag[k] = GUNS[k].mag; s.gun = k; this.up = 0; this.hud(); return true }
  reload() { const s = this.game.save, G = GUNS[this.cur]; if (!G || G.melee || this.re > 0 || s.mag[this.cur] >= G.mag) return; if (!(s.inv.rounds > 0)) { this.audio.dry(); return this.game.ui.say('No rounds left.', 2) } this.re = G.reload; this.audio.mag() }
  hud() { const s = this.game.save; this.game.ui.ammo(GUNS[this.cur]?.melee ? [] : this.cur ? [s.mag[this.cur], s.inv.rounds || 0] : null, this.owned().length > 0) }
  puff(p, flesh) { let m = this.puffs[(this.pi = (this.pi + 2) % 8) + (flesh ? 1 : 0)]; m.at = p; m.t = flesh ? .28 : .12; m.t0 = m.t; m.visible = true; m.rotation.set(Math.random() * 6, Math.random() * 6, 0) }
  shoot() {
    const s = this.game.save, k = this.cur, G = GUNS[k]; if (!G || this.cool > 0 || this.re > 0 || this.game.paused || this.up < .7) return; if (G.melee) { this.cool = G.gap; this.swing = 0; this.struck = false; this.side = -(this.side || 1); return this.audio.whoosh() } if (s.mag[k] < 1) { this.cool = .3; if (s.inv.rounds > 0) this.reload(); else { this.audio.dry(); this.held = false } return }
    s.mag[k]--; this.cool = G.gap; const P = this.pl.p, e = [P[0], P[1] + this.pl.h, P[2]], sp = G.spread * (this.pl.crouch ? .6 : 1) * (1 + this.kick * 6), d0 = this.pl.dir(), j = () => (Math.random() + Math.random() - 1) * sp, d = [d0[0] + j(), d0[1] + j(), d0[2] + j()], L = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= L
    const [wall] = this.w.ray(e, d, 40), B = this.game.brood, W = this.game.weavers, help = this.game.ui.touch ? .035 : .004, h0 = B.aim(e, d, wall + .1, help), h = W.aim(e, d, h0 ? h0.t - 1.1 : wall, help) || h0; if (h) { const p = e.map((v, i) => v + d[i] * (h.t - .15)); this.puff(p, 1); this.audio.thud(p); h.kind === 'egg' ? B.pop(h.a) : (h.kind === 'weaver' ? W : B).hurt(h.a, G.dmg * (h.t > 18 ? .6 : 1), P) } else if (this.game.railarms.struck(e, d, wall)) this.audio.clang(P, 1.6, .5); else if (wall < 40) { const g = this.game, p = e.map((v, i) => v + d[i] * (wall - .05)); g.parts.hit(e, d, wall + .15, .02) || (this.puff(p, 0), this.audio.ping(p)); for (const r of this.game.fauna.rats.list) if (Math.hypot(r.p[0] - p[0], r.p[1] - p[1], r.p[2] - p[2]) < .5) { this.game.fauna.rats.list = this.game.fauna.rats.list.filter(x => x !== r); this.audio.squeak(p) } }
    this.audio.shot(k); this.game.uproar = Math.max(this.game.uproar || 0, 1); B.hear(P, G.noise); W.hear(P, G.noise); for (const r of this.game.fauna.rats.list) if (r.st !== 'flee') { r.st = 'flee'; r.tg = r.home } this.kick = Math.min(1.6, this.kick + (G.auto ? .45 : 1)); this.pl.pitch = Math.min(1.5, this.pl.pitch + G.kick * (.6 + Math.random() * .6)); this.pl.yaw += (Math.random() - .5) * G.kick * .6; this.flash = .045; this.hud(); if (s.mag[k] < 1 && s.inv.rounds > 0) setTimeout(() => this.reload(), 260)
  }
  // The bar arrives. What it meets decides the sound, and whether it survives
  strike() {
    const G = GUNS.crowbar, g = this.game, P = this.pl.p, e = [P[0], P[1] + this.pl.h, P[2]], d = this.pl.dir(), A = this.audio, [wall] = this.w.ray(e, d, G.melee), at = t => e.map((v, i) => v + d[i] * t), h0 = g.brood.aim(e, d, wall + .15, .16), h = g.weavers.aim(e, d, h0 ? h0.t - 1.1 : wall - .3, .14) || h0
    if (h) { this.puff(at(h.t - .15), 1); A.thud(at(h.t)); g.shake = Math.max(g.shake, .15); this.kick = 1; return h.kind === 'egg' ? g.brood.pop(h.a) : (h.kind === 'weaver' ? g.weavers : g.brood).hurt(h.a, G.dmg, P) }
    for (const b of [...g.robots.crew, ...g.robots.weld.list]) { const v = [b.p[0] - e[0], b.p[1] + .35 - e[1], b.p[2] - e[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (t > 0 && t < 1.9 && Math.hypot(...v) ** 2 - t * t < .1) { this.kick = 1; A.clang(at(t), 1.5, .5); return g.ui.say(['It rolls back a little, and forward again. PLEASE MIND THE PAINT.', 'It turns its lamp on you, and waits. Then it goes on with what it was doing.', 'THAT IS NOT A PROCEDURE I KNOW, it says.'][Math.random() * 3 | 0], 6) } }
    if (g.railarms.struck(e, d, 1.9)) { this.kick = 1; A.clang(at(1), 1.6, .5); return g.ui.say('It snatches itself up under the ceiling and goes to the far end of its rail.', 5) }
    const hit = g.parts.hit(e, d, Math.min(G.melee, wall + .15), .07) || g.parts.touch(e, d, G.melee); if (!hit) return; this.kick = 1; g.shake = Math.max(g.shake, .08); g.brood.hear(P, hit.loud); g.weavers.hear(P, hit.loud); for (const r of g.fauna.rats.list) if (r.st !== 'flee') { r.st = 'flee'; r.tg = r.home }
  }
  update(dt) {
    const s = this.game.save, k = this.cur, G = GUNS[k], R = this.R, c = R.camera; this.cool -= dt; this.flash -= dt; this.kick *= Math.exp(-dt * 9); if (this.held && G && (G.auto || !this.was)) this.shoot(); this.was = this.held
    if (this.re > 0 && (this.re -= dt) <= 0 && G) { const n = Math.min(G.mag - s.mag[k], s.inv.rounds || 0); s.mag[k] += n; s.inv.rounds -= n; this.audio.clunk(this.pl.p); this.hud() }
    this.up += ((G ? 1 : 0) - this.up) * Math.min(1, dt * 7); for (const q in this.m) this.m[q].visible = q === k; this.view.visible = !!G
    if (G) { // hangs off the camera; tips up when a wall is close
      const near = Math.max(0, 1 - ((this.game.wallT ?? 9) - .35) / .5), b = this.pl.bob, mv = Math.min(1, this.pl.moving / 3), low = 1 - this.up, re = this.re > 0 ? Math.sin(Math.min(1, (G.reload - this.re) / G.reload) * Math.PI) : 0, tall = c.aspect < 1, off = new THREE.Vector3((tall ? .085 : .15) + Math.cos(b) * .008 * mv, -.155 - low * .3 - re * .1 - near * .03 + Math.abs(Math.sin(b)) * .008 * mv - Math.sin(R.time * 1.3) * .002, -(k === 'smg' ? .4 : .42) + this.kick * .05 + near * .12).applyQuaternion(c.quaternion)
      this.view.position.copy(c.position).add(off); this.view.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.kick * .16 + near * .9 - low * .5 - re * .5, .035 + re * .4, re * .35)))
    }
    if (G?.melee && this.swing !== undefined) { const t = this.swing += dt; if (t > .13 && !this.struck) { this.struck = true; this.strike() } if (t > .5) this.swing = undefined }
    if (G?.melee) { const t = this.swing, w = t === undefined ? 0 : t < .07 ? t / .07 * -.35 : t < .15 ? -.35 + (t - .07) / .08 * 1.35 : Math.max(0, 1 - (t - .15) / .33) ** 2, s = c.aspect < 1, low = 1 - this.up, b = this.pl.bob, mv = Math.min(1, this.pl.moving / 3); this.view.position.copy(c.position).add(new THREE.Vector3((s ? .12 : .22) - w * (s ? .07 : .15) + Math.cos(b) * .008 * mv, -.27 - low * .4 + w * .07 + Math.abs(Math.sin(b)) * .008 * mv, -.5 - w * .2 + this.kick * .04).applyQuaternion(c.quaternion)); this.view.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.22 - w * 1.15 + this.kick * .1, .25 + w * .35, .1 + w * .45))) }
    this.fl.visible = this.flash > 0 && !!G; if (this.fl.visible) { this.fl.position.set(0, .052, k === 'smg' ? -.38 : -.155); this.fl.rotation.z = Math.random() * 6; const p = c.position, d = this.pl.dir(), B = 1e5; R.lamps.unshift({ p: [p.x + R.O[0] + d[0] * .7, p.y + d[1] * .7 - .05, p.z + R.O[2] + d[2] * .7], c: [1, .68, .34], i: 16, r: 16, k: 99, lo: [-B, -B, -B], hi: [B, B, B] }) }
    for (const m of this.puffs) if (m.visible) { m.t -= dt; if (m.t <= 0) m.visible = false; else { const q = 1 - m.t / m.t0; m.position.set(m.at[0] - R.O[0], m.at[1] - q * q * .1, m.at[2] - R.O[2]); m.scale.setScalar((m.t0 > .2 ? .05 : .02) + q * (m.t0 > .2 ? .13 : .06)) } }
  }
}
