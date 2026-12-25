import { DECK, CELL } from '../ship/core.js'
export class Player {
  constructor(world) { this.w = world; this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.yaw = 0; this.pitch = 0; this.h = 1.68; this.crouch = false; this.bob = 0; this.step = 0; this.buf = []; this.onLadder = false; this.lean = 0; this.moving = 0 }
  update(dt, inp, speedMul = 1) {
    this.air = this.w.cur?.type === 'duct' && !this.w.cur.big; const w = this.w, p = this.p, r = .27, f = inp.y, s = inp.x, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); let sp = (this.air && this.h < 1.3 ? inp.run ? 2.7 : 1.9 : this.crouch ? 1.1 : inp.run ? 3.7 : 2.05) * speedMul
    const low = !this.crouch && (this.h < 1.3 || this.air) && w.solid(p, r * .9, p[1] + 1.12, p[1] + 1.76, this.buf).length > 0 // no room to stand up
    this.h += (Math.max(this.crouch || low ? .95 : 1.68, this.minH || 0) - this.h) * Math.min(1, dt * 9); let vx = (-sy * f + cy * s) * sp, vz = (-cy * f - sy * s) * sp
    const room = w.cur; this.onLadder = false; if (room?.type === 'drift' && w.rooms.has(room.id)) return this.fly(dt, f, s, inp.run ? 1.7 : 1, w.rooms.get(room.id)); this.aloft = 0
    if (room?.type === 'ladder') { // look up or down and walk to climb
      const cx = (room.cx + .5) * CELL, cz = (room.cz + .5) * CELL, rel = p[1] - Math.round(p[1] / DECK) * DECK, inHole = Math.abs(p[0] - cx) < .62 && Math.abs(p[2] - cz) < .62
      if (inHole) {
        const floor = Math.round(p[1] / DECK), R = w.roomAtPos(p[0], floor * DECK, p[2]) || room, near = Math.abs(rel) < .06, up = this.pitch > .3, dn = this.pitch < -.35, mid = !near
        this.onLadder = (R.down || mid || up && R.up)
        if (this.onLadder && Math.abs(f) > .1 && (mid || up && R.up || dn && R.down)) {
          const dir = mid ? (this.pitch > -.25 ? 1 : -1) : up ? 1 : -1; let ny = p[1] + dir * f * 1.5 * speedMul * dt; const lv = Math.round(ny / DECK) * DECK; const cross = (p[1] - lv) * (ny - lv) <= 0 && Math.abs(p[1] - lv) > .001
          if (cross && !(up || dn)) ny = lv; p[1] = ny; p[0] += (cx - p[0]) * dt * 3; p[2] += (cz - .12 - p[2]) * dt * 3; vx = vz = 0; this.bob += dt * 5; this.stepped = (this.step += dt * 1.6) > 1 ? (this.step = 0, 'ladder') : null; this.moving = .5; this.v[1] = 0; return
        }
        if (mid) { vx = vz = 0 }
      }
    }
    const a = Math.min(1, dt * 10); this.v[0] += (vx - this.v[0]) * a; this.v[2] += (vz - this.v[2]) * a
    for (const ax of [0, 2]) { // slide along boxes
      p[ax] += this.v[ax] * dt; for (const b of w.solid(p, r, p[1] + .38, p[1] + this.h + .08, this.buf)) { const c = p[ax]; const lo = b[ax] - r, hi = b[ax + 3] + r; const q = c - lo < hi - c ? lo : hi; if (Math.abs(q - c) < .35) { p[ax] = q; this.v[ax] = 0 } }
    }
    let ground = -1e9; for (const b of w.solid(p, r * .6, p[1] - 1.2, p[1] + .42, this.buf)) if (b[4] <= p[1] + .42) ground = Math.max(ground, b[4])
    if (this.onLadder) { this.v[1] = 0; if (ground > -1e8 && ground >= p[1] - .02) p[1] = ground } else if (p[1] > ground + .02) { if (ground < -1e8 && !w.rooms.has(w.cur?.id)) { this.v[1] = 0 } else { this.v[1] -= 9 * dt; p[1] = Math.max(ground, p[1] + this.v[1] * dt); if (p[1] === ground) this.v[1] = 0 } } else { p[1] += (ground - p[1]) * Math.min(1, dt * 14); this.v[1] = 0 }
    const sv = Math.hypot(this.v[0], this.v[2]); this.moving = sv; this.bob += sv * dt * 2.1; this.step += sv * dt / (this.crouch ? .9 : .78); this.stepped = null; if (this.step > 1) { this.step -= 1; this.stepped = 'walk' }
  }
  fly(dt, f, s, k, d) { // no weight: he drifts where he looks, slows on the air, and comes softly off whatever he meets
    const p = this.p, v = this.v, D = this.dir(), w = this.w, r = .27, c = Math.cos(this.yaw), n = Math.sin(this.yaw), a = 1.7 * k * dt; if (!this.aloft) { this.aloft = 1; v[1] = Math.max(v[1], .34) } this.h += (1.02 - this.h) * Math.min(1, dt * 1.6); this.moving = 0; this.stepped = null; this.crouch = false
    v[0] += (D[0] * f + c * s) * a; v[1] += D[1] * f * a; v[2] += (D[2] * f - n * s) * a; const sp = Math.hypot(...v), q = Math.exp(-dt * (.32 + Math.max(0, sp - 1.6) * 1.4)); for (let i = 0; i < 3; i++) v[i] *= q
    for (const x of [0, 2]) { p[x] += v[x] * dt; for (const b of w.solid(p, r, p[1] + .12, p[1] + this.h + .1, this.buf)) { const lo = b[x] - r, hi = b[x + 3] + r, t = p[x] - lo < hi - p[x] ? lo : hi; if (Math.abs(t - p[x]) < .35) { p[x] = t; v[x] *= -.3 } } }
    p[1] += v[1] * dt; const lo = d.org[1] + .02, hi = d.org[1] + d.size[1] - this.h - .22; if (p[1] < lo) { p[1] = lo; v[1] = Math.abs(v[1]) * .3 } if (p[1] > hi) { p[1] = hi; v[1] = -Math.abs(v[1]) * .3 }
    for (const b of w.solid(p, r * .8, p[1] + .02, p[1] + this.h + .1, this.buf)) { const up = b[4] - p[1], dn = p[1] + this.h + .1 - b[1]; if (up < .3 && up <= dn) { p[1] = b[4]; v[1] = Math.abs(v[1]) * .3 } else if (dn < .3) { p[1] = b[1] - this.h - .1; v[1] = -Math.abs(v[1]) * .3 } }
  }
  camera(cam, O, t) { const b = Math.min(1, this.moving / 2), y = Math.sin(this.bob * 2) * .022 * b + Math.sin(t * .9) * .004, x = Math.cos(this.bob) * .018 * b; cam.position.set(this.p[0] - O[0] + Math.cos(this.yaw) * x, this.p[1] - O[1] + this.h + y, this.p[2] - O[2] - Math.sin(this.yaw) * x); cam.rotation.set(this.pitch, this.yaw, -x * .15, 'YXZ'); cam.updateMatrixWorld() }
  dir() { const c = Math.cos(this.pitch); return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c] }
}
