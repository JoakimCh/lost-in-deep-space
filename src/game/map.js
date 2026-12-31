// The map only remembers which rooms were entered and what was found in them; shapes come from layout.js.
import { CELL, DECK, secX, secZ } from '../ship/core.js'
import { sectionName, ROOMNAME, levelAt } from '../ship/plan.js'
import { roomById, roomAt, doorsOf, layout } from '../ship/layout.js'
import { $, folds } from './ui.js'
import { PLAN as SHIP, roomIn, partAt } from '../ship/sections.js'
import { paintDeck, INK } from '../plan/draw.js'
import { ZONES } from '../plan/aboard.js'

const MARKS = { // letter, name, colour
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
  sump: ['U', 'Bilge pump', '#6fc3e8'],
  replicator: ['C', 'Replicator', '#e8f4ff'],
  tram: ['R', 'Tram stop', '#ffd9f0'],
  grid: ['F', 'Broken junction box', '#ffe27a'],
  armory: ['!', 'Armoury', '#ff9d9d'],
  ladder: ['L', 'Ladder', '#ffffff'],
  chalk: ['*', 'Your chalk mark', '#ffffff'],
  post: ['M', 'Pneumatic post', '#d9a35a'],
  rods: ['Q', 'Fishing rods', '#a8d8ff'],
  booth: ['K', 'Photo booth', '#d9a35a'],
  piano: ['N', 'Piano', '#d9b27a'],
  billiards: ['O', 'Billiards', '#7fd38a'],
  reel: ['V', 'Film', '#ffd9a0'],
  wick: ['I', 'Candles', '#ffb36a']
}

const KIND = use =>
  use.type === 'grid'
    ? partAt(use.part).fault ? 'grid' : null
    : use.type === 'machine'
    ? use.kind
    : use.type === 'water'
    ? 'drink'
    : MARKS[use.type]
    ? use.type
    : null

export class ShipMap {
  constructor(save, player) {
    this.save = save
    this.player = player
    save.map ||= {}
    this.decks = new Map()
    this.shapes = new Map()
    for (const id in save.map) this.index(id)
  }

  // a hall is on the map of every deck it goes through
  index(id) {
    const deck = +id.split(',')[1]
    for (let index = 0, height = roomById(id)?.height || 1; index < height; index++) {
      if (!this.decks.has(deck + index)) this.decks.set(deck + index, [])
      this.decks.get(deck + index).push(id)
    }
  }

  known(id) {
    return id in this.save.map
  }

  add(loaded) { // loaded: a loaded room that has just been entered
    if (this.known(loaded.id)) return false
    const marks = []
    for (const use of loaded.uses) {
      const kind = KIND(use)
      if (kind &&
        !marks.some(mark => mark[0] === kind && Math.hypot(mark[1] - use.worldPos[0], mark[2] - use.worldPos[2]) < 3))
      {
        marks.push([kind, +use.worldPos[0].toFixed(1), +use.worldPos[2].toFixed(1),
          ...(kind === 'ladder' ? [(use.up ? 1 : 0) + (use.down ? 2 : 0)] : [])])
      }
    }
    if (loaded.room.type === 'armory') {
      marks.push(['armory', +(loaded.origin[0] + loaded.size[0] / 2).toFixed(1),
        +(loaded.origin[2] + loaded.size[2] / 2).toFixed(1)])
    }
    this.save.map[loaded.id] = marks
    this.index(loaded.id)
    return true
  }

  shape(id) {
    let shape = this.shapes.get(id)
    if (shape) return shape
    const room = roomById(id)
    shape = { x: room.cx * CELL, z: room.cz * CELL, width: room.width * CELL, depth: room.depth * CELL, type: room.type,
      den: room.den, pump: room.pump, name: room.name, doors: doorsOf(room).map(door => {
        const axis = door.from[0] !== door.to[0]
        const other = [door.from, door.to].map(cell => roomAt(...cell)).find(section => section && section.id !== id)
        return { axis, y: door.from[1], open: door.kind === 'open', vent: door.kind === 'vent', to: other?.id,
          x: axis ? Math.max(door.from[0], door.to[0]) * CELL : (door.from[0] + .5) * CELL,
          z: axis ? (door.from[2] + .5) * CELL : Math.max(door.from[2], door.to[2]) * CELL }
      }) }
    this.shapes.set(id, shape)
    return shape
  }

  // Draw one deck. cx, cz: world centre, scale: pixels per metre, rot: radians (minimap turns with you)
  draw(pen, width, height, { cx, cz, scale, rotation: rot = 0, deck, letters = 1, names = 0 }) {
    pen.save()
    pen.clearRect(0, 0, width, height)
    pen.translate(width / 2, height / 2)
    pen.rotate(rot)
    pen.scale(scale, scale)
    pen.translate(-cx, -cz)
    const tags = []
    const radius = Math.hypot(width, height) / 2 / scale
    const near = (this.decks.get(deck) || []).map(id => [id, this.shape(id)]).filter(([, shape]) =>
      shape.x < cx + radius && shape.x + shape.width > cx - radius && shape.z < cz + radius &&
      shape.z + shape.depth > cz - radius
    )
    this.plan(pen, deck, cx, cz, radius)
    for (const [id, shape] of near) {
      const hive = roomById(id)?.hive
      if (hive && this.save.felt?.['n' + hive] && !this.save.cleared[hive]) {
        pen.fillStyle = 'rgba(200,40,20,.3)'
        pen.fillRect(shape.x, shape.z, shape.width, shape.depth)
      }
    }
    for (const [id, shape] of near) {
      const section = id.split(',').slice(0, 3)
      if ((this.save.tide?.[section.join()] ?? levelAt(...section.map(Number))) > .03 &&
        (shape.type !== 'ladder' || +section[1] === 0))
      {
        pen.fillStyle = 'rgba(40,120,190,.42)'
        pen.fillRect(shape.x, shape.z, shape.width, shape.depth)
      }
    }
    // doorways: gaps in the wall, amber where you have not been
    for (const [, shape] of near) {
      for (const door of shape.doors) {
        if (!door.to || door.y !== deck || this.known(door.to)) continue
        const length = door.open ? 1.6 : door.vent ? .45 : .9
        const time = Math.max(.5, 2.4 / scale)
        pen.fillStyle = '#e08a3c'
        door.axis
          ? pen.fillRect(door.x - time / 2, door.z - length, time, length * 2)
          : pen.fillRect(door.x - length, door.z - time / 2, length * 2, time)
      }
    }
    const label = (worldX, worldZ, size, times) => {
      pen.save()
      pen.translate(worldX, worldZ)
      pen.rotate(-rot)
      pen.scale(size / scale, size / scale)
      times()
      pen.restore()
    }
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    if (names) {
      for (const [id, shape] of near) {
        if (!['corridor', 'duct'].includes(shape.type)) {
          tags.push([
            this.save.home?.id === id ? 'home' : shape.den ? 'den' : shape.pump ? 'pump' : shape.name || shape.type,
            shape.x,
            shape.z,
            shape.width,
            shape.depth,
            '#f1eee2',
            this.save.map[id].length ? 1 : 0
          ])
        }
      }
    }
    // room names, as large as fits, upright in narrow rooms, left out when too small to read
    for (const [type, x, z, wide, deep, color, marked] of tags) {
      const text = type === 'home'
        ? 'Home'
        : type === 'den'
        ? 'Hideout'
        : type === 'pump'
        ? 'Pump room'
        : (ROOMNAME[type] || type).toLowerCase().replace(/^./, letter => letter.toUpperCase())
      if (!text) continue
      pen.font = '500 10px system-ui,sans-serif'
      const twist = pen.measureText(text).width + 4
      const fit = (wide, high) => Math.min(1.25, wide * scale / names / twist, high * scale / names / 13)
      const upright = fit(wide, deep)
      const turned = fit(deep, wide)
      const up = turned > upright * 1.3 && upright < .8
      const times = up ? turned : upright
      if (times < .62) continue
      pen.save()
      pen.translate(x + wide / 2, z + (marked && !up ? deep - 7.5 * times * names / scale : deep / 2))
      if (up) pen.rotate(-Math.PI / 2)
      pen.scale(times * names / scale, times * names / scale)
      pen.fillStyle = color
      pen.fillText(text, 0, 0)
      pen.restore()
    }
    for (const [id] of near) {
      for (const [kind, markX, markZ, index] of this.save.map[id]) {
        label(markX, markZ, letters, () => {
          const [channel, , col] = MARKS[kind]
          pen.fillStyle = col
          if (kind === 'ladder') {
            pen.beginPath()
            if (index & 1) {
              pen.moveTo(-5, -1.5)
              pen.lineTo(0, -8)
              pen.lineTo(5, -1.5)
            }
            if (index & 2) {
              pen.moveTo(-5, 1.5)
              pen.lineTo(0, 8)
              pen.lineTo(5, 1.5)
            }
            pen.fill()
            return
          }
          pen.beginPath()
          pen.arc(0, 0, 6.5, 0, 7)
          pen.fill()
          pen.fillStyle = '#0b0c0a'
          pen.font = '700 9.5px system-ui,sans-serif'
          pen.fillText(channel, 0, .5)
        })
      }
    }
    const bed = this.save.bed
    if (bed && Math.round(bed[1] / DECK) === deck) {
      label(bed[0], bed[2], letters, () => {
        pen.strokeStyle = '#fff'
        pen.lineWidth = 1.6
        pen.beginPath()
        pen.arc(0, 0, 9.5, 0, 7)
        pen.stroke()
      })
    }
    const pos = this.player.pos
    if (Math.round(pos[1] / DECK) === deck) {
      pen.save()
      pen.translate(pos[0], pos[2])
      pen.rotate(-this.player.yaw)
      pen.scale(1 / scale, 1 / scale)
      pen.fillStyle = '#fff'
      pen.strokeStyle = '#000'
      pen.lineWidth = 1.5
      pen.beginPath()
      pen.moveTo(0, -8)
      pen.lineTo(5.5, 6)
      pen.lineTo(0, 3)
      pen.lineTo(-5.5, 6)
      pen.closePath()
      pen.stroke()
      pen.fill()
      pen.restore()
    }
    pen.restore()
  }

  // The new ship: the plan itself, as far as he knows it. Rooms he has been in, and the outlines of sections he has
  // copied from a plan board
  plan(pen, deck, cx, cz, radius) {
    const area = [(cx - radius) / CELL, (cz - radius) / CELL, (cx + radius) / CELL + 1, (cz + radius) / CELL + 1].map(
      Math.floor
    )
    const seen = this.sure ||= new Map()
    const know = room => {
      const game = roomIn(room.x, room.deck, room.z)
      return !game ? 0 : this.known(game.id) ? 2 : this.save.plans?.[game.id.split(',').slice(0, 3).join()] ? 1 : 0
    }
    paintDeck(pen, SHIP, deck, { area, know: room => {
      let v = seen.get(room.id)
      if (v !== 2) seen.set(room.id, v = know(room))
      return v
    } })
  }

  nearest() { // closest known example of each useful thing; a deck counts as a 25 m detour
    const pos = this.player.pos
    const out = {}
    const depth = pos[1] / DECK
    for (const id in this.save.map) {
      const deck = +id.split(',')[1]
      for (const [mark, x, z] of this.save.map[id]) {
        const flat = Math.hypot(x - pos[0], z - pos[2])
        const decksAway = deck - Math.round(depth)
        const away = flat + Math.abs(decksAway) * 25
        if (!out[mark] || away < out[mark].away) out[mark] = { away, flat, decksAway, x, z, deck }
      }
    }
    return out
  }
}

const size = (canvas, wide, high) => {
  const context = Math.min(devicePixelRatio || 1, 2)
  const width = Math.round(wide * context)
  const height = Math.round(high * context)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  return context
}

export class MiniMap {
  constructor(map, onOpen) {
    this.map = map
    this.span = 44
    this.place = $('div', { id: 'place' })
    this.canvas = $('canvas')
    this.element = $('button', { id: 'mini', ariaLabel: 'Open map, bag and settings', onclick: onOpen }, this.canvas)
  }

  update(cur) {
    const clientWidth = this.canvas.clientWidth
    if (!clientWidth) return
    if (cur) {
      const big = cur.type === 'corridor'
        ? 46
        : Math.max(17, Math.min(48, Math.max(cur.width, cur.depth) * CELL * 1.25 + 9))
      this.span += (big - this.span) * .18
      const sx = secX(cur.cx)
      const sz = secZ(cur.cz)
      const shownPlace = `Deck ${cur.cy}\n${sectionName(sx, cur.cy, sz)}`
      if (shownPlace !== this.shownPlace) this.place.innerText = this.shownPlace = shownPlace
    }
    const context = size(this.canvas, clientWidth, clientWidth)
    const pos = this.map.player.pos
    const width = this.canvas.width
    this.map.draw(this.canvas.getContext('2d'), width, width, { cx: pos[0], cz: pos[2], scale: width / this.span,
      rotation: this.map.player.yaw, deck: Math.round(pos[1] / DECK), letters: context * .92 })
    this.tracker?.draw(this.canvas.getContext('2d'), this.canvas.width, width / this.span, this.map.player.yaw, pos[0],
      pos[2])
  }
}

export function mapPanel(screen, map, onClose) {
  const pos = map.player.pos
  const here = () => Math.round(pos[1] / DECK)
  const room = { cx: pos[0], cz: pos[2], z: 7, deck: here() }
  const canvas = $('canvas', { id: 'bigmap', ariaLabel: 'Map of explored rooms' })
  const title = $('b')
  const pts = new Map()
  let pinch = 0
  const draw = () => {
    const clientWidth = canvas.clientWidth
    const clientHeight = canvas.clientHeight
    if (!clientWidth) return
    const names = size(canvas, clientWidth, clientHeight)
    map.draw(canvas.getContext('2d'), canvas.width, canvas.height, { cx: room.cx, cz: room.cz, scale: room.z * names,
      deck: room.deck, letters: names * Math.min(1.25, Math.max(.7, room.z / 6)), names })
    title.textContent = `Deck ${room.deck}${
      room.deck === here() ? '' : room.deck > here() ? ` (${room.deck - here()} up)` : ` (${here() - room.deck} down)`
    }, ${
      sectionName(secX(Math.floor(room.cx / CELL)), room.deck, secZ(Math.floor(room.cz / CELL))).toLowerCase().replace(
        /^./,
        letter => letter.toUpperCase()
      ).replace(/ (.*)/, word => word.toUpperCase())
    }`
  }
  const zoom = times => {
    room.z = Math.max(1.2, Math.min(22, room.z * times))
    draw()
  }
  const deckBeyond = way => {
    const known = [...map.decks.keys(), here()].sort((a, b) => a - b)
    const deck = way > 0 ? known.find(deck => deck > room.deck) : known.reverse().find(deck => deck < room.deck)
    if (deck !== undefined) {
      room.deck = deck
      draw()
    }
  }
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId)
    pts.set(event.pointerId, [event.clientX, event.clientY])
    pinch = 0
  })
  canvas.addEventListener('pointermove', event => {
    const section = pts.get(event.pointerId)
    if (!section) return
    const size = pts.size
    room.cx -= (event.clientX - section[0]) / room.z / size
    room.cz -= (event.clientY - section[1]) / room.z / size
    pts.set(event.pointerId, [event.clientX, event.clientY])
    if (size === 2) {
      const [upright, turned] = [...pts.values()]
      const distance = Math.hypot(upright[0] - turned[0], upright[1] - turned[1])
      if (pinch) room.z = Math.max(1.2, Math.min(22, room.z * distance / pinch))
      pinch = distance
    }
    draw()
  })
  for (const text of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(text, event => {
      pts.delete(event.pointerId)
      pinch = 0
    })
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault()
    zoom(Math.exp(-event.deltaY * .0014))
  }, { passive: false })
  const button = (text, label, onclick) => $('button', { className: 'btn', ariaLabel: label, onclick }, text)
  const near = map.nearest()
  const list = $('div', { id: 'near' }, $('h3', {}, 'Nearest you have found'))
  for (const key in MARKS) {
    const mark = near[key]
    if (!mark) continue
    const [channel, name, col] = MARKS[key]
    list.append($('button', { onclick: () => {
      room.cx = mark.x
      room.cz = mark.z
      room.deck = mark.deck
      draw()
    } }, $('i', { style: `background:${col}` }, key === 'ladder' ? '▲' : channel), $('span', {}, name),
      $('small', {}, `${Math.round(mark.flat)} m${
        mark.decksAway
          ? `, ${Math.abs(mark.decksAway)} deck${Math.abs(mark.decksAway) > 1 ? 's' : ''} ${
            mark.decksAway > 0 ? 'up' : 'down'
          }`
          : ''
      }`)))
  }
  list.append($('h3', {}, 'Rooms'), $('div', { id: 'key' }, ...[...[
    ...Object.entries(ZONES).map((
      [district, section]
    ) => [(section.name || district).replace(/^./, letter => letter.toUpperCase()), section.colour]),
    [
      'Corridors',
      INK.way
    ],
    ['Walkway high up', INK.gallery],
    ['Window', INK.window]
  ], ['Flooded', '#2f6d9c']].map(([mark, color]) => $('span', {}, $('i', { style: `background:${color}` }), mark))))
  if (!Object.keys(near).length) {
    list.append($('p', {}, 'Nothing useful yet. Rooms are added as you enter them.'))
  }
  list.append(
    $('p', {},
      `Amber doorways lead somewhere you have not been. Nests are red, and rooms you only know from a plan board are dark until you have been inside. A narrow gap is a crawl hatch. The white ring is where you last slept.`)
  )
  for (const element of list.querySelectorAll('h3')) {
    if (element.textContent === 'Rooms') element.textContent = 'Colours and marks'
  }
  folds(list, ['Nearest you have found', ...(innerWidth > 640 ? ['Colours and marks'] : [])])
  screen.panel('Map',
    $('div', { id: 'mapbox' },
      $('div', { id: 'mapview' }, canvas,
        $('div', { id: 'mapctl' }, title, button('▲', 'Deck up', () => deckBeyond(1)),
          button('▼', 'Deck down', () => deckBeyond(-1)), button('+', 'Zoom in', () => zoom(1.35)),
          button('−', 'Zoom out', () => zoom(1 / 1.35)), button('Me', 'Centre on me', () => {
            room.cx = pos[0]
            room.cz = pos[2]
            room.deck = here()
            draw()
          }))), list), () => {
    resizeObserver.disconnect()
    onClose()
  })
  screen.openPanel.classList.add('map')
  const resizeObserver = new ResizeObserver(draw)
  resizeObserver.observe(canvas)
}
