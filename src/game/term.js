// What a terminal can do besides showing text: look through a camera elsewhere, point the way, let go of a dead door.
import { SECT, SX, DECKS, CELL, DECK } from '../ship/core.js'
import { layout, doorsOf } from '../ship/layout.js'
import { buildRoom, holeSize } from '../ship/rooms.js'
import { sectionName, ROOMNAME, nameOf, liftAt, liftStops } from '../ship/plan.js'

const secOf = r => r.id.split(',').slice(0, 3).map(Number), SEEN = ['drift', 'mess', 'hold', 'library', 'datahall', 'dock', 'arbor', 'cargobay', 'works', 'cinema', 'planetarium', 'pool', 'aquarium', 'mall', 'diner', 'cryo', 'gym', 'chapel', 'school', 'station', 'machinehall', 'engine', 'hydro', 'medbay', 'lounge', 'quarters', 'galley', 'kitchen', 'freezer', 'hearth', 'upside', 'corridor']
function pickRoom(from) { const [x, y, z] = secOf(from); for (let t = 0; t < 60; t++) { const q = [x + (Math.random() * 60 - 30 | 0), y + (Math.random() * 24 - 12 | 0), z >= 0 ? 2 + (Math.random() * 5 | 0) : -3 - (Math.random() * 5 | 0)], a = layout(...q).rooms.filter(r => r.w * r.d >= 4 && !r.den && !r.sealed && r.id !== from.id && SEEN.includes(r.type) && (r.type !== 'corridor' || Math.random() < .15)); if (a.length) return a[Math.random() * a.length | 0] } return null }

// A camera feed as a vector display draws it: solid boxes from the room's own colliders, far to near, black inside and green at the edges.
export function camera(game, from) {
  const room = pickRoom(from), el = game.ui.crt; if (!room || !el) return ['NO CAMERA ANSWERS.']; const cv = document.createElement('canvas'), W = 640, H = 400; cv.width = W; cv.height = H; cv.className = 'cam'; const x = cv.getContext('2d'); el.querySelector('pre').before(cv)
  const label = `CAM ${String(100 + room.seed % 900)}   ${sectionName(...secOf(room))}   DECK ${room.cy}   ${nameOf(room) || 'STREET'}`; let d = null, t0 = performance.now(), last = 0; const ghost = Math.random() < .22 ? 4 + Math.random() * 5 : 0; let seen = false
  setTimeout(() => { d = buildRoom(room, 0) }, 60)
  const step = now => {
    if (!cv.isConnected) return; requestAnimationFrame(step); if (now - last < 66) return; last = now; const t = (now - t0) / 1000; x.fillStyle = '#010402'; x.fillRect(0, 0, W, H); x.lineJoin = 'round'
    const snow = !d || t < 1.1 ? 700 : Math.random() < .03 ? 500 : 40; if (d && t > .9) {
      const [A, B, C] = d.size, h = Math.min(B, 5) - .35, e = [.55, h, .55], yaw = Math.atan2(A * .55 - e[0], C * .55 - e[2]) + Math.sin(t * .35) * .28, pit = Math.atan2(h - .9, Math.hypot(A, C) * .5), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), F = W * .62
      const view = p => { const a = p[0] - e[0], b = p[1] - e[1], c = p[2] - e[2], u = a * cy - c * sy, w = a * sy + c * cy; return [-u, b * cp + w * sp, w * cp - b * sp] }, scr = v => [W / 2 + v[0] / v[2] * F, H / 2 - v[1] / v[2] * F]
      const line = (p, q, k = .5) => { let a = view(p), b = view(q); if (a[2] < .1 && b[2] < .1) return; if (a[2] < .1 || b[2] < .1) { const f = (.1 - a[2]) / (b[2] - a[2]), m = a.map((v, i) => v + (b[i] - v) * f); a[2] < .1 ? a = m : b = m } a = scr(a); b = scr(b); x.strokeStyle = `rgba(110,255,160,${k})`; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke() }
      x.lineWidth = 1.2; for (const y of [0, Math.min(B, 8.3)]) { line([0, y, 0], [A, y, 0]); line([A, y, 0], [A, y, C]); line([A, y, C], [0, y, C]); line([0, y, C], [0, y, 0]) } for (const [a, c] of [[A, 0], [A, C], [0, C]]) line([a, 0, c], [a, B, c]); for (let q = 2; q < A; q += 2) line([q, 0, 0], [q, 0, C], .1); for (let q = 2; q < C; q += 2) line([0, 0, q], [A, 0, q], .1)
      for (const k of doorsOf(room)) { const ax = k.a[0] !== k.b[0], [w, hh] = holeSize(k.kind, k.big), a = ax ? Math.max(k.a[0], k.b[0]) * CELL - d.org[0] : (k.a[0] + .5) * CELL - d.org[0], c = ax ? (k.a[2] + .5) * CELL - d.org[2] : Math.max(k.a[2], k.b[2]) * CELL - d.org[2], P = s => ax ? [a, 0, c + s * w / 2] : [a + s * w / 2, 0, c], up = p => [p[0], hh, p[2]]; line(P(-1), up(P(-1)), .8); line(P(1), up(P(1)), .8); line(up(P(-1)), up(P(1)), .8) }
      const boxes = []; const c = d.colliders; for (let i = 0; i < c.length; i += 6) { const b = c.slice(i, i + 6); if (b[4] < .06 || b[1] > 2.6 || b[3] - b[0] > A * .8 && b[5] - b[2] > C * .8 || (b[0] < .02 || b[2] < .02 || b[3] > A - .02 || b[5] > C - .02) && b[4] - b[1] > 2.2) continue; boxes.push([Math.hypot((b[0] + b[3]) / 2 - e[0], (b[2] + b[5]) / 2 - e[2]), b]) }
      if (ghost && t > ghost && t < ghost + 5) { const f = (t - ghost) / 5, a = A * (.9 - f * .6), z = C * (.35 + f * .4); boxes.push([Math.hypot(a - e[0], z - e[2]), null, [a, z]]); if (!seen) { seen = true; game.save.hints++ } }
      boxes.sort((p, q) => q[0] - p[0]); for (const [dist, b, g] of boxes) {
        if (!b) { const [a, z] = g, foot = view([a, 0, z]), top = view([a, 1.74, z]); if (foot[2] < .3) continue; const p = scr(foot), q = scr(top), s = (p[1] - q[1]); x.fillStyle = '#000'; x.strokeStyle = 'rgba(150,255,190,.75)'; x.beginPath(); x.ellipse(q[0], q[1] + s * .08, s * .055, s * .075, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(q[0] - s * .1, q[1] + s * .2); x.lineTo(q[0] + s * .1, q[1] + s * .2); x.lineTo(p[0] + s * .07 * Math.sin(t * 5), p[1]); x.lineTo(p[0], p[1] - s * .45); x.lineTo(p[0] - s * .07 * Math.sin(t * 5), p[1]); x.closePath(); x.fill(); x.stroke(); continue }
        const V = []; for (let i = 0; i < 8; i++) V.push(view([b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]])); if (V.some(v => v[2] < .15)) continue; const S = V.map(scr), k = Math.max(.25, 1 - dist / 22); x.fillStyle = '#020a05'; x.strokeStyle = `rgba(110,255,160,${k})`
        for (const [q, on] of [[[0, 1, 3, 2], e[2] < b[2]], [[4, 5, 7, 6], e[2] > b[5]], [[0, 2, 6, 4], e[0] < b[0]], [[1, 3, 7, 5], e[0] > b[3]], [[2, 3, 7, 6], e[1] > b[4]]]) if (on) { x.beginPath(); q.forEach((i, j) => j ? x.lineTo(...S[i]) : x.moveTo(...S[i])); x.closePath(); x.fill(); x.stroke() } }
      for (const l of d.lamps) if (l[6]) { const v = view(l); if (v[2] < .3) continue; const s = scr(v), R = 90 / v[2] * (l[6] > 1 && Math.sin(t * 9 + l[6]) < -.3 ? .3 : 1), gr = x.createRadialGradient(...s, 0, ...s, R); gr.addColorStop(0, 'rgba(190,255,210,.5)'); gr.addColorStop(1, 'rgba(120,255,170,0)'); x.fillStyle = gr; x.fillRect(s[0] - R, s[1] - R, R * 2, R * 2) }
    }
    x.fillStyle = 'rgba(140,255,180,.35)'; for (let i = 0; i < snow; i++) x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1); x.fillStyle = 'rgba(120,255,170,.07)'; x.fillRect(0, (t * 90) % (H + 60) - 60, W, 60); x.fillStyle = '#8dffb0'; x.font = '15px ui-monospace,Menlo,Consolas,monospace'; x.fillText(d ? label : 'TUNING', 12, 22); if (Math.sin(t * 5) > 0) x.fillText('LIVE', W - 50, 22)
  }; requestAnimationFrame(step); return null
}

const FIND = { lift: 'LIFT', pad: 'TRANSFER PLATE', station: 'TRAM', armory: 'ARMOURY', medbay: 'MEDBAY', kitchen: 'KITCHEN', galley: 'GALLEY', quarters: 'BUNKS', utility: 'UTILITY' }
export function locate(from, p) {
  const [sx, sy, sz] = secOf(from), best = {}, D = p[1] / DECK; for (let y = Math.max(0, sy - 2); y <= Math.min(DECKS - 1, sy + 2); y++) for (let x = Math.max(-SX, sx - 5); x <= Math.min(SX, sx + 5); x++) for (let z = sz - 1; z <= sz + 1; z++) for (const r of layout(x, y, z).rooms) if (FIND[r.type]) { const dx = (r.cx + r.w / 2) * CELL - p[0], dz = (r.cz + r.d / 2) * CELL - p[2], c = Math.abs(dx) + Math.abs(dz) + Math.abs(y - D) * 30; if (!best[r.type] || c < best[r.type].c) best[r.type] = { c, dx, dz, dy: y - Math.round(D), at: sectionName(x, y, z) } }
  const m = v => String(Math.round(Math.abs(v))).padStart(3), out = ['NEAREST OF EACH, FROM THIS TERMINAL', '']; for (const k in FIND) { const b = best[k]; out.push(`  ${FIND[k].padEnd(16)}${b ? `${m(b.dx)} m ${b.dx > 0 ? 'BOW      ' : 'STERN    '} ${m(b.dz)} m ${b.dz > 0 ? 'STARBOARD' : 'PORT     '}  ${b.dy ? Math.abs(b.dy) + (b.dy > 0 ? ' UP  ' : ' DOWN') : 'HERE  '}` : 'NONE LISTED'}`) } return [...out, '', 'BOW is towards higher section numbers. The Hollow lies in the middle.']
}
// Dead doors in this section that nobody has opened yet.
export const held = (from, save) => layout(...secOf(from)).doors.filter(d => d.kind === 'dead' && save.doors[d.key] === undefined)
export function specials(game, u) {
  const from = game.w.cur, s = game.save, out = [], cam = u.ctl || u.sid % 2, D = held(from, s)
  if (cam) out.push(['CAMERA', () => camera(game, from)]); if (!cam || u.ctl) out.push(['FIND', () => locate(from, game.pl.p)])
  if (D.length) out.push(['DOORS', () => { const d = held(from, s)[0]; if (!d) return ['ALL BULKHEADS IN THIS SECTION ANSWER.']; if (s.ship.power < 12) return ['BULKHEAD HELD CLOSED.', '', 'NOT ENOUGH POWER ON THE RING TO MOVE IT.']; s.ship.power -= 4; s.doors[d.key] = 0; const o = game.w.doors.get(d.key); if (o) { game.w.toggle(o); game.audio.door(o.p) } else s.doors[d.key] = 1; const r = [d.a, d.b].map(c => layout(...secOf(from)).rooms[layout(...secOf(from)).grid[(c[2] - secOf(from)[2] * SECT) * SECT + c[0] - secOf(from)[0] * SECT]]).find(r => r.sealed); return ['BULKHEAD RELEASED.', '', `  ${ROOMNAME[r?.type] || 'ROOM'} ${String(r?.i ?? 0).padStart(2, '0')}, THIS SECTION`, '', 'CLOSED SINCE YEAR ' + (54 + r?.seed % 20) + '.', D.length > 1 ? `${D.length - 1} MORE HELD CLOSED.` : ''] }])
  return out
}
