// The numbers every shader reads: one list of four at a time, gl(i), written once for each picture. Places are measured
// from R.O, the point the world is drawn around, to stay exact far out.
//   0 eye, time             1, 2 flashlight: place and power, way     3, 4 its bounce         5 corner of the light
//     grid        6 fog, glow, exposure, fine
//   7 size of the picture, count, shadow on     8-11 how the flashlight sees      12-14, 23 the two paintings of far
//     away       16-18 the picture's sides and way
//   19 R.O                  20 lamps, those near, power       21 washed out, faded, under water, rooms beyond       22
//     sky and how deep he wades
//   24 (LAMP0) lamps, four each: place and strength, colour and reach, corner and slot, corner and share         120 a
//     ghost   121-124, 130-138 a dome   125, 126 a plume of steam
//   256 rooms beyond the light grid, four each              288 fish tanks, two each
import { Mat4 } from '../lib/maths.js'
import { VOX } from '../ship/core.js'
import { G_SIZE, LAMP0, MAX_LAMPS } from './lib.js'
import { reach } from './shade.js'

const VP = new Mat4()

export class Numbers {
  constructor(device) {
    this.device = device
    this.list = new Float32Array(G_SIZE * 4)
    this.buffer = device.createBuffer({ size: G_SIZE * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  }

  set(i, ...v) {
    const g = this.list
    i *= 4
    for (let k = 0; k < v.length; k++) g[i + k] = v[k]
  }

  write(R) {
    const { O, env: e, t } = R
    const near = p => [p[0] - O[0], p[1], p[2] - O[2]]
    this.view(R)
    this.torch(R)
    this.away(R, O)
    this.set(6, e.fog, e.amb, e.exposure, t.fine)
    this.set(19, ...O, 0)
    this.set(22, ...e.sky, e.wade || 0)
    this.set(120, ...(e.ghost || [0, 0, 0, 0]))
    this.sights(e, O, near)
    const Y = R.beyond || []
    this.set(21, e.desat, e.fade, e.under || 0, Y.length)
    Y.forEach((q, i) => {
      const k = 256 + i * 4
      this.set(k, ...q.c0, 0)
      this.set(k + 1, ...near(q.lo), q.ax ? 1 : 0)
      this.set(k + 2, ...near(q.hi), 0)
      this.set(k + 3, ...q.c1, 0)
    })
    this.lamps(R, near)
    this.device.queue.writeBuffer(this.buffer, 0, this.list)
  }

  view({ camera: c, time, frame, size, flash, t, light, O }) {
    c.updateMatrixWorld()
    const m = c.matrixWorld.elements
    const th = Math.tan(c.fov * Math.PI / 360)
    const tw = th * c.aspect
    const w = light.min || [0, 0, 0]
    const p = c.position
    this.set(0, p.x, p.y, p.z, time % 3600)
    this.set(5, w[0] * VOX - O[0], w[1] * VOX - O[1], w[2] * VOX - O[2], 0)
    this.set(7, size[0], size[1], frame % 1024, t.shadow && flash.power > 0 ? 1 : 0)
    this.set(16, m[0] * tw, m[1] * tw, m[2] * tw, 0)
    this.set(17, m[4] * th, m[5] * th, m[6] * th, 0)
    this.set(18, -m[8], -m[9], -m[10], 0)
  }

  torch({ flash: f, bounce: b, shadowCam: sc }) {
    this.set(1, ...f.pos, f.power)
    this.set(2, ...f.dir, Math.cos(.6))
    this.set(3, ...b.p, f.power > 0 ? b.i : 0)
    this.set(4, ...b.n, 0)
    sc.position.copy(f.pos)
    sc.lookAt(f.pos.x + f.dir.x, f.pos.y + f.dir.y, f.pos.z + f.dir.z)
    sc.updateMatrixWorld()
    this.list.set(VP.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse).elements, 8 * 4)
  }

  // two paintings, one fading into the other. Painting 0 is always texture 0: what is swapped is where each was painted
  // from
  away({ far: F }, O) {
    const a = F.org[F.front] || [0, 0, 0]
    const b = F.org[1 - F.front] || a
    const first = F.front === 0
    const from = q => [q[0] - O[0], q[1] - O[1], q[2] - O[2]]
    const w = F.win
    this.set(12, ...from(first ? a : b), F.front)
    this.set(13, ...from(first ? b : a), F.blend >= 1 ? +first : first ? F.blend : 1 - F.blend)
    this.set(14, F.active ? 1 : 0, F.ready ? 1 : 0, F.hemi, 0)
    if (w?.c) {
      this.set(23, ...w.c, w.k, w.w)
    } else {
      this.set(23, 0, 0, 1, 0)
    }
  }

  sights({ plume: j, dome: d, tanks }, O, near) {
    if (j) {
      const l = Math.hypot(...j.n)
      this.set(125, ...near(j.p), j.k)
      this.set(126, j.n[0] / l, j.n[1] / l, j.n[2] / l, 0)
    } else {
      this.set(125, 0, 0, 0, 0)
    }
    if (d) {
      this.set(121, ...d.a)
      this.set(122, ...d.b)
      this.set(123, ...d.c)
      this.set(124, ...d.d)
      if (this.dome !== d.data) {
        this.dome = d.data
        this.list.set(d.data, 130 * 4)
      }
    } else {
      this.set(124, 0, 0, 0, 0)
    }
    for (let i = 0; i < 4; i++) {
      const q = tanks?.[i]
      const k = 288 + i * 2
      if (q) {
        this.set(k, q.c[0] - O[0], q.top, q.c[1] - O[2], q.slosh)
        this.set(k + 1, q.fish, 1)
      } else {
        this.set(k + 1, 0, 0)
      }
    }
  }

  lamps({ lamps: L, t, env }, near) {
    const n = Math.min(MAX_LAMPS, L.length)
    this.set(20, n, Math.min(n, L.near ?? t.lamps), env.power, 0)
    for (let i = 0; i < n; i++) {
      const l = L[i]
      const k = LAMP0 + i * 4
      const [lo, hi] = reach(l)
      this.set(k, ...near(l.p), l.i)
      this.set(k + 1, ...l.c.slice(0, 3), l.r)
      this.set(k + 2, ...near(lo), l.slot || 0)
      this.set(k + 3, ...near(hi), l.wait ? 0 : l.w ?? 1)
    }
  }
}
