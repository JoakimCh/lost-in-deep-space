// Test panel, Show lights: an outline round every light with why it is on or off, the light budget, and the latest
// changes with their reasons.
// It only reads what World.collectLamps, Renderer.inView and Shade decided for the picture just drawn. Nothing here
// changes a light.
import { Vec3 } from '../lib/maths.js'
import { shipName } from './dev.js'

const COL = { on: '#7dff8a', in: '#ffe14d', out: '#ff9d3c', wait: '#ff5a5a', far: '#6cb6ff', off: '#9a9a9a',
  hid: '#c88cff' }
const V = new Vec3()
const H = 60
const pct = v => Math.round(v * 100) + '%'

// Exactly where he is and looks, and which doors near him are not as the ship had them: enough to stand in the same
// picture again. Two lines on screen, one when copied
export const spotOf = g => {
  const P = g.pl.p
  const n = v => v.toFixed(2)
  const D = [...g.w.doors.values()].filter(o =>
    o.leaf && Math.round(o.t) !== Math.round(o.std) && Math.hypot(o.p[0] - P[0], o.p[2] - P[2]) < 25
  ).map(o => `${o.key}=${o.t > .5 ? 1 : 0}`)
  return [`HERE ${n(P[0])} ${n(P[1])} ${n(P[2])} look ${n(g.pl.yaw % 6.28319)} ${n(g.pl.pitch)} room ${g.w.cur?.id}`,
    `ship ${shipName()} ${g.R.gfx}${D.length ? ` doors ${D.join(' ')}` : ''}`]
}

export function toSpot(g, s) { // true if s was such a line
  const m = /HERE (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) look (-?[\d.]+) (-?[\d.]+)/.exec(s)
  if (!m) return false
  const [x, y, z, yaw, pitch] = m.slice(1).map(Number)
  const r = g.w.roomAtPos(x, y, z)
  if (!r) return false
  for (const d of (/doors (.*)$/.exec(s)?.[1] || '').split(' ')) {
    const q = /^(.+)=([01])$/.exec(d)
    if (q) {
      g.save.doors[q[1]] = +q[2]
      const o = g.w.doors.get(q[1])
      if (o) o.target = +q[2]
    }
  }
  Promise.resolve(g.goto(r, { p: [x, y, z], yaw })).then(() => {
    g.pl.pitch = pitch
  })
  return true
}

export class LightInfo {
  constructor(game) {
    this.g = game
    this.was = new Map()
    this.log = []
    this.t = 0
    this.on = false
    try {
      this.on = localStorage.getItem('erebos.lightinfo') === '1'
    } catch {}
  }

  set(v) {
    this.on = v
    try {
      localStorage.setItem('erebos.lightinfo', v ? '1' : '0')
    } catch {}
    if (!v) {
      this.el?.remove()
      this.el = null
      this.was.clear()
      this.log.length = 0
    }
  }

  // [state, reason] of one light
  state(l, d, near, drawn) {
    const g = this.g
    const b = g.w.budget
    const small = l.r <= 7.5
    const q = Math.hypot(l.p[0] - g.pl.p[0], l.p[1] - g.pl.p[1] - 1, l.p[2] - g.pl.p[2])
    l.q = q
    if (l.sense && !l.s) return ['off', 'its sensor sees nobody, or it is dead']
    if (!l.s) {
      return ['off', g.save.dark?.[d.id] !== undefined ? 'switched off at the door' : 'dead or broken']
    }
    if (l.idle && !l.f) {
      return ['off', 'a line of light in the wall, enough light from other lamps reaches it']
    }
    if (!g.w.visible.has(d.id)) return ['hid', 'its room does not count as in view']
    if (q > 30) return ['far', 'over 30 m away']
    if (near.has(l)) {
      const skip = !drawn.has(l)
        ? ', but none of its light is in the picture'
        : l.wait
        ? ', dark until its shadow is ready'
        : ''
      if (l.r > 7.5 || b.want.has(l)) {
        return l.f < 1 && l.r <= 7.5
          ? ['in', 'fading in' + skip]
          : ['on', (l.w < .99 ? 'dimmed by distance' : l.s >= 1.5 ? 'failing lamp, flickers' : 'lit') + skip]
      }
      return ['out', small && l.k >= b.reach
        ? 'fading out: too far'
        : l.away
        ? 'fading out: its light left the picture'
        : 'fading out: others count more']
    }
    if (small && l.k >= b.reach) {
      return ['far', `too far, counts from ${(q - l.k + b.reach).toFixed(0)} m`]
    }
    return ['wait', b.want.has(l)
      ? 'chosen, waits for one to fade out'
      : l.away
      ? 'none of its light is in the picture'
      : 'no free place, others count more']
  }

  draw(dt) {
    if (!this.on) return
    const g = this.g
    const w = g.w
    const R = g.R
    const b = w.budget
    if (!b) return
    this.t += dt
    const el = this.el ||= (() => {
      const e = document.createElement('canvas')
      e.id = 'lightinfo'
      e.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
      g.ui.hud.prepend(e)
      return e
    })()
    const k = Math.min(2, devicePixelRatio || 1)
    const W = innerWidth
    const T = innerHeight
    if (el.width !== Math.round(W * k) || el.height !== Math.round(T * k)) {
      el.width = Math.round(W * k)
      el.height = Math.round(T * k)
    }
    const x = el.getContext('2d')
    x.setTransform(k, 0, 0, k, 0, 0)
    x.clearRect(0, 0, W, T)
    x.textBaseline = 'top'
    x.font = '11px ui-monospace,Menlo,Consolas,monospace'
    const near = new Set(b.near)
    const all = new Set(R.lamps)
    const soft = (l, st) =>
      (st === 'wait' || st === 'far') && l.s &&
      all.has(
        l
      ) /* no place among the lights that shine on surfaces, but it still lights the haze and what bounces off the walls */
    const drawn = new Set(R.lamps.slice(0, R.lamps.near))
    const cam = R.camera
    const L = []
    const n = { waiting: 0, big: 0, small: 0, out: 0, seen: 0, all: 0 }
    const now = new Map()
    cam.updateMatrixWorld()
    for (const d of w.rooms.values()) {
      for (const l of d.lampsW) {
        const [st, why] = this.state(l, d, near, drawn)
        n.all++
        if (w.visible.has(d.id)) n.seen++
        if (st === 'wait') n.waiting++
        if (st === 'out') n.out++
        if (near.has(l) && l.r <= 7.5) {
          n.small++
        } else if (near.has(l)) n.big++
        const lit = near.has(l) && l.s ? 1 : 0
        const old = this.was.get(l)
        now.set(l, { st, lit })
        if (old && (old.lit !== lit || st === 'out' && old.st !== 'out') && l.q < 30) {
          this.log.unshift({ t: this.t, st,
            s: `${lit && st !== 'out' ? 'ON ' : soft(l, st) || st === 'out' ? 'SOFT' : 'OFF'} ${
              l.r > 7.5 ? 'ceiling' : 'small'
            } ${l.q.toFixed(1)} m: ${why}` })
        }
        if (l.q > 30 || st === 'hid' && l.q > 12) continue
        V.set(l.p[0] - R.O[0], l.p[1], l.p[2] - R.O[2]).applyMatrix4(cam.matrixWorldInverse)
        if (V.z > -.15) continue
        const z = -V.z
        V.applyMatrix4(cam.projectionMatrix)
        const X = (V.x * .5 + .5) * W
        const Y = (.5 - V.y * .5) * T
        if (X < -40 || X > W + 40 || Y < -40 || Y > T + 40) continue
        const h = Math.max(6, Math.min(130, (l.r > 7.5 ? .32 : .18) * cam.projectionMatrix.elements[5] * T / 2 / z))
        L.push({ l, st, why, X, Y, h })
      }
    }
    this.was = now
    if (this.log.length > 7) this.log.length = 7
    const P = [`LIGHT BUDGET  ${near.size} of ${b.all} places used${n.out ? `, ${n.out} fading out` : ''}`,
      `ceiling ${n.big} (${b.keep} kept for them, at most ${b.lamps}), small ${n.small}, no place for ${n.waiting}`,
      `worked out in this picture: ${drawn.size}`, `small lights count up to about ${b.reach} m, setting: ${R.lit}`,
      `lights in rooms in view ${n.seen}, loaded ${n.all}`, `power ${pct(R.env.power)}`, ...spotOf(g),
      ...this.log.map(e => `${(this.t - e.t).toFixed(0).padStart(3)} s ago ${e.s}`)]
    const phone = W < 700
    const x0 = 10
    const pw = Math.min(W - 20, Math.max(...P.map(s => x.measureText(s).width)) + 16)
    const ph = P.length * 14 + 10
    const y0 = phone ? Math.max(H + 110, T * .24) : T - ph - 90
    const used = [[x0, y0, x0 + pw, y0 + ph], [W - 215, 0, W, 255]] /* the small map */
    L.sort((a, c) => a.l.q - c.l.q)
    for (const { l, st, why, X, Y, h } of L) {
      x.strokeStyle = x.fillStyle = COL[st]
      x.lineWidth = st === 'on' || st === 'in' ? 2 : 1
      x.setLineDash(st === 'hid' ? [2, 4] : st === 'on' || st === 'in' || st === 'out' ? [] : [5, 4])
      x.strokeRect(X - h, Y - h, h * 2, h * 2)
      if (st === 'hid' && l.q > 6) continue
      // no room for the words: the colour says most of it
      const a = `${
        st === 'on' || st === 'in' ? 'ON' : st === 'out' ? 'GOING' : soft(l, st) ? 'SOFT LIGHT ONLY' : 'OFF'
      } ${near.has(l) && l.s ? pct(l.w ?? 1) + ' ' : ''}${l.r > 7.5 ? 'ceiling' : 'small'} ${l.q.toFixed(1)} m, reach ${
        l.r.toFixed(1)
      }`
      const tw = Math.max(x.measureText(a).width, x.measureText(why).width) + 6
      const bx = Math.max(2, Math.min(W - tw - 2, X - h))
      const by = [Y + h + 2, Y - h - 30].find(v =>
        v > 2 && v + 28 < T && !used.some(u => bx < u[2] && bx + tw > u[0] && v < u[3] && v + 28 > u[1])
      )
      if (by === undefined) continue
      used.push([bx, by, bx + tw, by + 28])
      x.fillStyle = 'rgba(6,7,6,.7)'
      x.fillRect(bx, by, tw, 28)
      x.fillStyle = COL[st]
      x.fillText(a, bx + 3, by + 2)
      x.fillText(why, bx + 3, by + 15)
    }
    x.setLineDash([])
    x.fillStyle = 'rgba(6,7,6,.78)'
    x.fillRect(x0, y0, pw, ph)
    P.forEach((s, i) => {
      x.fillStyle = i < 1 ? '#fff' : i < 6 ? '#d9d6c8' : i < 8 ? '#fff' : COL[this.log[i - 8].st]
      x.fillText(s, x0 + 8, y0 + 6 + i * 14, pw - 12)
    })
  }
}
