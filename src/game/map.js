// The map only remembers which rooms were entered and what was found in them; shapes come from layout.js.
import { CELL, DECK, secX, secZ } from '../ship/core.js'
import { sectionName, ROOMNAME, levelAt } from '../ship/plan.js'
import { roomById, roomAt, doorsOf, layout } from '../ship/layout.js'
import { $, folds } from './ui.js'
import { P as SHIP, roomIn, partAt } from '../ship/sections.js'
import { paintDeck, INK } from '../plan/draw.js'
import { ZONES } from '../plan/aboard.js'

export const MARKS = { // letter, name, colour
  power: ['P', 'Power machine', '#f2c14e'],
  air: ['A', 'Air scrubber', '#7fd6c8'],
  water: ['W', 'Water pump', '#7aa7ff'],
  heat: ['H', 'Heat exchanger', '#ff8a5c'],
  plot: ['Y', 'Seed box', '#d9b27a'],
  drink: ['D', 'Drinking water', '#a8d8ff'],
  stove: ['S', 'Hot plate', '#ffb38a'],
  algae: ['G', 'Algae', '#9fd35a'],
  bed: ['B', 'Bunk', '#e6d9c0'],
  terminal: ['T', 'Terminal', '#8dffb0'],
  lift: ['E', 'Lift', '#ffffff'],
  pad: ['J', 'Transfer plate', '#6ff0d8'],
  sump: ['U', 'Bilge pump', '#6fc3e8'],
  replicator: ['C', 'Replicator', '#e8f4ff'],
  tram: ['R', 'Tram stop', '#ffd9f0'],
  grid: ['F', 'Broken junction box', '#ffe27a'],
  armory: ['!', 'Armoury', '#ff9d9d'],
  ladder: ['L', 'Ladder', '#ffffff'],
  chalk: ['*', 'Your chalk mark', '#ffffff'],
  post: ['M', 'Pneumatic post', '#d9a35a'],
  rods: ['Q', 'Fishing rods', '#a8d8ff'],
  booth: ['C', 'Photo booth', '#d9a35a'],
  piano: ['N', 'Piano', '#d9b27a'],
  billiards: ['O', 'Billiards', '#7fd38a'],
  reel: ['V', 'Film', '#ffd9a0'],
  wick: ['I', 'Candles', '#ffb36a']
}

const KIND = u =>
  u.t === 'grid'
    ? partAt(u.part).fault ? 'grid' : null
    : u.t === 'machine'
    ? u.kind
    : u.t === 'water'
    ? 'drink'
    : MARKS[u.t]
    ? u.t
    : null

export class ShipMap {
  constructor(save, player) {
    this.save = save
    this.pl = player
    save.map ||= {}
    this.decks = new Map()
    this.shapes = new Map()
    for (const id in save.map) this.index(id)
  }

  // a hall is on the map of every deck it goes through
  index(id) {
    const k = +id.split(',')[1]
    for (let e = 0, h = roomById(id)?.h || 1; e < h; e++) {
      if (!this.decks.has(k + e)) this.decks.set(k + e, [])
      this.decks.get(k + e).push(id)
    }
  }

  known(id) {
    return id in this.save.map
  }

  add(d) { // d: a loaded room that has just been entered
    if (this.known(d.id)) return false
    const marks = []
    for (const u of d.uses) {
      const k = KIND(u)
      if (k && !marks.some(m => m[0] === k && Math.hypot(m[1] - u.w[0], m[2] - u.w[2]) < 3)) {
        marks.push([k, +u.w[0].toFixed(1), +u.w[2].toFixed(1),
          ...(k === 'ladder' ? [(u.up ? 1 : 0) + (u.down ? 2 : 0)] : [])])
      }
    }
    if (d.room.type === 'armory') {
      marks.push(['armory', +(d.org[0] + d.size[0] / 2).toFixed(1), +(d.org[2] + d.size[2] / 2).toFixed(1)])
    }
    this.save.map[d.id] = marks
    this.index(d.id)
    return true
  }

  shape(id) {
    let s = this.shapes.get(id)
    if (s) return s
    const r = roomById(id)
    s = { x: r.cx * CELL, z: r.cz * CELL, w: r.w * CELL, d: r.d * CELL, type: r.type, den: r.den, pump: r.pump,
      name: r.name, doors: doorsOf(r).map(o => {
        const ax = o.a[0] !== o.b[0]
        const other = [o.a, o.b].map(c => roomAt(...c)).find(q => q && q.id !== id)
        return { ax, y: o.a[1], open: o.kind === 'open', vent: o.kind === 'vent', to: other?.id,
          x: ax ? Math.max(o.a[0], o.b[0]) * CELL : (o.a[0] + .5) * CELL,
          z: ax ? (o.a[2] + .5) * CELL : Math.max(o.a[2], o.b[2]) * CELL }
      }) }
    this.shapes.set(id, s)
    return s
  }

  // Draw one deck. cx, cz: world centre, k: pixels per metre, rot: radians (minimap turns with you)
  draw(x, W, H, { cx, cz, k, rot = 0, deck, letters = 1, names = 0 }) {
    x.save()
    x.clearRect(0, 0, W, H)
    x.translate(W / 2, H / 2)
    x.rotate(rot)
    x.scale(k, k)
    x.translate(-cx, -cz)
    const tags = []
    const R = Math.hypot(W, H) / 2 / k
    const near = (this.decks.get(deck) || []).map(id => [id, this.shape(id)]).filter(([, s]) =>
      s.x < cx + R && s.x + s.w > cx - R && s.z < cz + R && s.z + s.d > cz - R
    )
    this.plan(x, deck, cx, cz, R)
    for (const [id, s] of near) {
      const q = roomById(id)?.hive
      if (q && this.save.felt?.['n' + q] && !this.save.cleared[q]) {
        x.fillStyle = 'rgba(200,40,20,.3)'
        x.fillRect(s.x, s.z, s.w, s.d)
      }
    }
    for (const [id, s] of near) {
      const q = id.split(',').slice(0, 3)
      if ((this.save.tide?.[q.join()] ?? levelAt(...q.map(Number))) > .03 && (s.type !== 'ladder' || +q[1] === 0)) {
        x.fillStyle = 'rgba(40,120,190,.42)'
        x.fillRect(s.x, s.z, s.w, s.d)
      }
    }
    // doorways: gaps in the wall, amber where you have not been
    for (const [, s] of near) {
      for (const o of s.doors) {
        if (!o.to || o.y !== deck || this.known(o.to)) continue
        const l = o.open ? 1.6 : o.vent ? .45 : .9
        const t = Math.max(.5, 2.4 / k)
        x.fillStyle = '#e08a3c'
        o.ax ? x.fillRect(o.x - t / 2, o.z - l, t, l * 2) : x.fillRect(o.x - l, o.z - t / 2, l * 2, t)
      }
    }
    const label = (wx, wz, px, f) => {
      x.save()
      x.translate(wx, wz)
      x.rotate(-rot)
      x.scale(px / k, px / k)
      f()
      x.restore()
    }
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    if (names) {
      for (const [id, s] of near) {
        if (!['corridor', 'duct'].includes(s.type)) {
          tags.push([this.save.home?.id === id ? 'home' : s.den ? 'den' : s.pump ? 'pump' : s.name || s.type, s.x, s.z,
            s.w, s.d, '#f1eee2', this.save.map[id].length ? 1 : 0])
        }
      }
    }
    // room names, as large as fits, upright in narrow rooms, left out when too small to read
    for (const [type, bx, bz, bw, bd, col, low] of tags) {
      const t = type === 'home'
        ? 'Home'
        : type === 'den'
        ? 'Hideout'
        : type === 'pump'
        ? 'Pump room'
        : (ROOMNAME[type] || type).toLowerCase().replace(/^./, c => c.toUpperCase())
      if (!t) continue
      x.font = '500 10px system-ui,sans-serif'
      const tw = x.measureText(t).width + 4
      const fit = (w, d) => Math.min(1.25, w * k / names / tw, d * k / names / 13)
      const a = fit(bw, bd)
      const b = fit(bd, bw)
      const up = b > a * 1.3 && a < .8
      const f = up ? b : a
      if (f < .62) continue
      x.save()
      x.translate(bx + bw / 2, bz + (low && !up ? bd - 7.5 * f * names / k : bd / 2))
      if (up) x.rotate(-Math.PI / 2)
      x.scale(f * names / k, f * names / k)
      x.fillStyle = col
      x.fillText(t, 0, 0)
      x.restore()
    }
    for (const [id] of near) {
      for (const [m, mx, mz, ud] of this.save.map[id]) {
        label(mx, mz, letters, () => {
          const [ch, , col] = MARKS[m]
          x.fillStyle = col
          if (m === 'ladder') {
            x.beginPath()
            if (ud & 1) {
              x.moveTo(-5, -1.5)
              x.lineTo(0, -8)
              x.lineTo(5, -1.5)
            }
            if (ud & 2) {
              x.moveTo(-5, 1.5)
              x.lineTo(0, 8)
              x.lineTo(5, 1.5)
            }
            x.fill()
            return
          }
          x.beginPath()
          x.arc(0, 0, 6.5, 0, 7)
          x.fill()
          x.fillStyle = '#0b0c0a'
          x.font = '700 9.5px system-ui,sans-serif'
          x.fillText(ch, 0, .5)
        })
      }
    }
    const b = this.save.bed
    if (b && Math.round(b[1] / DECK) === deck) {
      label(b[0], b[2], letters, () => {
        x.strokeStyle = '#fff'
        x.lineWidth = 1.6
        x.beginPath()
        x.arc(0, 0, 9.5, 0, 7)
        x.stroke()
      })
    }
    const p = this.pl.p
    if (Math.round(p[1] / DECK) === deck) {
      x.save()
      x.translate(p[0], p[2])
      x.rotate(-this.pl.yaw)
      x.scale(1 / k, 1 / k)
      x.fillStyle = '#fff'
      x.strokeStyle = '#000'
      x.lineWidth = 1.5
      x.beginPath()
      x.moveTo(0, -8)
      x.lineTo(5.5, 6)
      x.lineTo(0, 3)
      x.lineTo(-5.5, 6)
      x.closePath()
      x.stroke()
      x.fill()
      x.restore()
    }
    x.restore()
  }

  // The new ship: the plan itself, as far as he knows it. Rooms he has been in, and the outlines of sections he has
  // copied from a plan board
  plan(x, deck, cx, cz, R) {
    const a = [(cx - R) / CELL, (cz - R) / CELL, (cx + R) / CELL + 1, (cz + R) / CELL + 1].map(Math.floor)
    const seen = this.sure ||= new Map()
    const know = r => {
      const g = roomIn(r.x, r.deck, r.z)
      return !g ? 0 : this.known(g.id) ? 2 : this.save.plans?.[g.id.split(',').slice(0, 3).join()] ? 1 : 0
    }
    paintDeck(x, SHIP, deck, { area: a, know: r => {
      let v = seen.get(r.id)
      if (v !== 2) seen.set(r.id, v = know(r))
      return v
    } })
  }

  nearest() { // closest known example of each useful thing; a deck counts as a 25 m detour
    const p = this.pl.p
    const out = {}
    const D = p[1] / DECK
    for (const id in this.save.map) {
      const deck = +id.split(',')[1]
      for (const [m, x, z] of this.save.map[id]) {
        const flat = Math.hypot(x - p[0], z - p[2])
        const dd = deck - Math.round(D)
        const c = flat + Math.abs(dd) * 25
        if (!out[m] || c < out[m].c) out[m] = { c, flat, dd, x, z, deck }
      }
    }
    return out
  }
}

const size = (cv, w, h) => {
  const d = Math.min(devicePixelRatio || 1, 2)
  const W = Math.round(w * d)
  const H = Math.round(h * d)
  if (cv.width !== W || cv.height !== H) {
    cv.width = W
    cv.height = H
  }
  return d
}

export class MiniMap {
  constructor(map, onOpen) {
    this.map = map
    this.span = 44
    this.place = $('div', { id: 'place' })
    this.cv = $('canvas')
    this.el = $('button', { id: 'mini', ariaLabel: 'Open map, bag and settings', onclick: onOpen }, this.cv)
  }

  update(cur) {
    const w = this.cv.clientWidth
    if (!w) return
    if (cur) {
      const big = cur.type === 'corridor' ? 46 : Math.max(17, Math.min(48, Math.max(cur.w, cur.d) * CELL * 1.25 + 9))
      this.span += (big - this.span) * .18
      const sx = secX(cur.cx)
      const sz = secZ(cur.cz)
      const t = `Deck ${cur.cy}\n${sectionName(sx, cur.cy, sz)}`
      if (t !== this.pt) this.place.innerText = this.pt = t
    }
    const d = size(this.cv, w, w)
    const p = this.map.pl.p
    const W = this.cv.width
    this.map.draw(this.cv.getContext('2d'), W, W, { cx: p[0], cz: p[2], k: W / this.span, rot: this.map.pl.yaw,
      deck: Math.round(p[1] / DECK), letters: d * .92 })
    this.tracker?.draw(this.cv.getContext('2d'), this.cv.width, W / this.span, this.map.pl.yaw, p[0], p[2])
  }
}

export function mapPanel(ui, map, onClose) {
  const p = map.pl.p
  const here = () => Math.round(p[1] / DECK)
  const v = { cx: p[0], cz: p[2], z: 7, deck: here() }
  const cv = $('canvas', { id: 'bigmap', ariaLabel: 'Map of explored rooms' })
  const title = $('b')
  const pts = new Map()
  let pinch = 0
  const draw = () => {
    const w = cv.clientWidth
    const h = cv.clientHeight
    if (!w) return
    const d = size(cv, w, h)
    map.draw(cv.getContext('2d'), cv.width, cv.height, { cx: v.cx, cz: v.cz, k: v.z * d, deck: v.deck,
      letters: d * Math.min(1.25, Math.max(.7, v.z / 6)), names: d })
    title.textContent = `Deck ${v.deck}${
      v.deck === here() ? '' : v.deck > here() ? ` (${v.deck - here()} up)` : ` (${here() - v.deck} down)`
    }, ${
      sectionName(secX(Math.floor(v.cx / CELL)), v.deck, secZ(Math.floor(v.cz / CELL))).toLowerCase().replace(/^./, c =>
        c.toUpperCase()).replace(/ (.*)/, m => m.toUpperCase())
    }`
  }
  const zoom = f => {
    v.z = Math.max(1.2, Math.min(22, v.z * f))
    draw()
  }
  const deck = n => {
    const ks = [...map.decks.keys(), here()].sort((a, b) => a - b)
    const t = n > 0 ? ks.find(k => k > v.deck) : ks.reverse().find(k => k < v.deck)
    if (t !== undefined) {
      v.deck = t
      draw()
    }
  }
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId)
    pts.set(e.pointerId, [e.clientX, e.clientY])
    pinch = 0
  })
  cv.addEventListener('pointermove', e => {
    const q = pts.get(e.pointerId)
    if (!q) return
    const n = pts.size
    v.cx -= (e.clientX - q[0]) / v.z / n
    v.cz -= (e.clientY - q[1]) / v.z / n
    pts.set(e.pointerId, [e.clientX, e.clientY])
    if (n === 2) {
      const [a, b] = [...pts.values()]
      const l = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch) v.z = Math.max(1.2, Math.min(22, v.z * l / pinch))
      pinch = l
    }
    draw()
  })
  for (const t of ['pointerup', 'pointercancel']) {
    cv.addEventListener(t, e => {
      pts.delete(e.pointerId)
      pinch = 0
    })
  }
  cv.addEventListener('wheel', e => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * .0014))
  }, { passive: false })
  const b = (t, label, f) => $('button', { className: 'btn', ariaLabel: label, onclick: f }, t)
  const near = map.nearest()
  const list = $('div', { id: 'near' }, $('h3', {}, 'Nearest you have found'))
  for (const k in MARKS) {
    const n = near[k]
    if (!n) continue
    const [ch, name, col] = MARKS[k]
    list.append($('button', { onclick: () => {
      v.cx = n.x
      v.cz = n.z
      v.deck = n.deck
      draw()
    } }, $('i', { style: `background:${col}` }, k === 'ladder' ? '▲' : ch), $('span', {}, name),
      $('small', {},
        `${Math.round(n.flat)} m${
          n.dd ? `, ${Math.abs(n.dd)} deck${Math.abs(n.dd) > 1 ? 's' : ''} ${n.dd > 0 ? 'up' : 'down'}` : ''
        }`)))
  }
  list.append($('h3', {}, 'Rooms'),
    $('div', { id: 'key' },
      ...[...[...Object.entries(ZONES).map(([k, q]) => [(q.name || k).replace(/^./, c => c.toUpperCase()), q.colour]), [
        'Corridors',
        INK.way
      ], ['Walkway high up', INK.gallery], ['Window', INK.window]], ['Flooded', '#2f6d9c']].map(([n, c]) =>
        $('span', {}, $('i', { style: `background:${c}` }), n)
      )))
  if (!Object.keys(near).length) {
    list.append($('p', {}, 'Nothing useful yet. Rooms are added as you enter them.'))
  }
  list.append(
    $('p', {},
      `Amber doorways lead somewhere you have not been. Nests are red, and rooms you only know from a plan board are dark until you have been inside. A narrow gap is a crawl hatch. The white ring is where you last slept.`)
  )
  for (const h of list.querySelectorAll('h3')) {
    if (h.textContent === 'Rooms') h.textContent = 'Colours and marks'
  }
  folds(list, ['Nearest you have found', ...(innerWidth > 640 ? ['Colours and marks'] : [])])
  ui.panel('Map',
    $('div', { id: 'mapbox' },
      $('div', { id: 'mapview' }, cv,
        $('div', { id: 'mapctl' }, title, b('▲', 'Deck up', () => deck(1)), b('▼', 'Deck down', () => deck(-1)),
          b('+', 'Zoom in', () => zoom(1.35)), b('−', 'Zoom out', () => zoom(1 / 1.35)), b('Me', 'Centre on me', () => {
            v.cx = p[0]
            v.cz = p[2]
            v.deck = here()
            draw()
          }))), list), () => {
    ro.disconnect()
    onClose()
  })
  ui.pn.classList.add('map')
  const ro = new ResizeObserver(draw)
  ro.observe(cv)
}
