// The blueprint of the ship, deck by deck, drawn from the plan itself (src/plan). Two places show it: the ship map page
// (blueprint.html), which plans any ship, and in the game Settings, Test, Ship, which shows the ship he is walking in.
//   plan    the ship to show (or call show(plan) later)     nav     more buttons beside the views
//   here()  [x, z, deck, yaw] in cells: draws where he stands  enter(room)  goes to a room: a button in the text about
//     it
//   mend    the power view may mend and break parts. Never in the game: there it is the real ship
import { deckLetter, codeAt } from '../plan/planner.js'
import { CELL, OUT } from '../plan/cells.js'
import { ROOMS, ZONES } from '../plan/aboard.js'
import { KIT } from '../plan/rules.js'
import { PARTS, settle } from '../plan/power.js'
import { drowned } from '../plan/basin.js'
import { paintDeck, paintCrawl, paintLofts, paintSafety, paintTrails, roomColour, nameOf, INK } from '../plan/draw.js'

export const node = (tag, props = {}, ...kids) => {
  const element = Object.assign(document.createElement(tag), props)
  element.append(...kids)
  return element
}

const NEXTDOOR = { homes: 'cabins', social: 'common rooms', care: 'the sickbay', science: 'laboratories',
  grow: 'grow bays', plant: 'machines', store: 'stores', command: 'command' }
const VIEWS = { rooms: 'Rooms', damp: 'Damp', wear: 'Condition', pipes: 'Pipes', power: 'Power', crawl: 'Behind walls',
  air: 'Air tunnels' }
const STATE = { dusty: '#8d8777', worn: '#6d7f7c', rusted: '#b0602f', mouldy: '#6b6f45', overgrown: '#5fae4c',
  rotten: '#7a4a35', flooded: '#3f94b8', burnt: '#0a0c0b' }
const LINE = { air: '#dfe8e4', water: '#4fb3e0', power: '#f2c53d', coolant: '#e86aa6', drain: '#86b36a',
  fire: '#e2382a', network: '#a58bff' }
const LIVE = { 'has power': '#e9cf7a', 'emergency light': '#8a2f26', dark: '#26302f', 'cable, live': '#f2c53d',
  'cable, dead': '#74807c', 'main switchboard': '#ffffff', 'district board': '#4fb3e0', 'junction box': '#e86aa6',
  broken: '#ff5a3c' }

const mix = (from, to, share) =>
  '#' +
  [1, 3, 5].map(line =>
    Math.round(parseInt(from.slice(line, line + 2), 16) * (1 - share) + parseInt(to.slice(line, line + 2), 16) * share)
      .toString(16).padStart(2, '0')
  ).join('')

const wet = v => v < .5 ? mix('#4a4a42', '#2f7f93', v * 2) : mix('#2f7f93', '#7fe0f5', Math.min(1, v * 2 - 1))
const big = text => text[0].toUpperCase() + text.slice(1)

const CSS = `
  .panel:has(.blue) .in { max-width:none }
  .panel:has(.blue) .foot { position:static }
  .panel:has(.blue) { padding-left:max(16px,2vw)!important; padding-right:max(16px,2vw)!important }
  .blue {
    --bg:#16211f;
    --raise:#22312e;
    --ink:#f1eadb;
    --dim:#a9b5ae;
    --hot:#f08347;
    color:var(--ink);
    font:16px/1.5 system-ui,sans-serif
  }
  .blue * { box-sizing:border-box; min-width:0 }
  .blue h2 { font-size:20px; line-height:1.25; margin:0; font-weight:640 }
  .blue p { margin:4px 0 0; max-width:85ch }
  .blue .dim { color:var(--dim) }
  .blue canvas { display:block; cursor:pointer; touch-action:manipulation }
  .blue .side { width:100%; margin-top:14px }
  .blue nav { background:var(--bg); padding:10px 0; display:flex; flex-wrap:wrap; gap:8px }
  .blue button {
    font:600 15px/1 system-ui,sans-serif;
    color:var(--ink);
    background:var(--raise);
    border:0;
    border-radius:6px;
    min-height:44px;
    padding:0 14px;
    cursor:pointer;
    touch-action:manipulation
  }
  .blue button[aria-pressed=true] { background:var(--ink); color:var(--bg) }
  .blue :focus-visible { outline:3px solid var(--hot); outline-offset:2px }
  .blue .go { background:var(--hot); color:#22100a }
  .blue .key { display:flex; flex-wrap:wrap; gap:4px 16px; padding-bottom:10px; font-size:14px }
  .blue .key span { display:flex; align-items:center; gap:6px }
  .blue .key i { width:13px; height:13px; border-radius:3px; flex:none }
  .blue .wrap { overflow-x:auto; padding-bottom:12px }
  .blue .deck { margin:auto }
  .blue .info {
    position:sticky;
    bottom:0;
    z-index:1;
    background:var(--raise);
    padding:12px 14px max(14px,env(safe-area-inset-bottom));
    min-height:104px
  }
  .blue .info button { margin-top:8px; background:var(--bg) }
  .blue .info .go { background:var(--hot) }
  @media(max-width:760px) {
    .blue nav { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none }
    .blue button { flex:none; white-space:nowrap }
    .blue .info { min-height:0 }
    .blue .info .dim { display:none }
  }
`

export function blueprint({ plan: layout = null, nav = [], here = null, enter = null, mend = false } = {}) {
  if (!document.getElementById('blue')) {
    document.head.append(node('style', { id: 'blue', textContent: CSS }))
  }
  const $ = {
    sum: node('p', { className: 'dim' }),
    side: node('canvas', { className: 'side', role: 'img',
      ariaLabel: 'The ship from the side. Tap a deck to open it' }),
    nav: node('nav', { ariaLabel: 'What the blueprint shows' }),
    key: node('div', { className: 'key' }),
    deck: node('canvas', { className: 'deck', role: 'img',
      ariaLabel: 'Plan of the chosen deck. Tap a room to read about it' }),
    info: node('div', { className: 'info', ariaLive: 'polite' })
  }
  $.wrap = node('div', { className: 'wrap' }, $.deck)
  const root = node('div', { className: 'blue' }, $.sum, $.side, $.nav, $.key, $.wrap, $.info)
  let view = 'rooms'
  let deck = 4
  let chosen = null
  let size = 0
  let tall = false
  const place =
    cell => [cell % layout.cellsLong, Math.floor(cell / layout.cellsLong) % layout.cellsWide,
      Math.floor(cell / layout.cellsLong / layout.cellsWide)]
  const width = parentElement => {
    const computedStyle = getComputedStyle(parentElement)
    return parentElement.clientWidth - parseFloat(computedStyle.paddingLeft) - parseFloat(computedStyle.paddingRight)
  }
  function sheet(side, wide, high) {
    const dotRatio = Math.min(2, devicePixelRatio || 1)
    side.width = wide * dotRatio
    side.height = high * dotRatio
    side.style.width = wide + 'px'
    side.style.height = high + 'px'
    const pen = side.getContext('2d')
    pen.scale(dotRatio, dotRatio)
    pen.font = '600 13px system-ui,sans-serif'
    return pen
  }

  function side() { // all decks from the side, coloured by district
    const wide = width($.side.parentElement)
    const high = Math.max(22, Math.min(34, 170 / layout.deckCount))
    const pen = sheet($.side, wide, high * layout.deckCount + 4)
    const u = wide / layout.cellsLong
    for (const district of layout.districts) {
      let lowest = 1e9
      let to = -1
      for (let x = district.x0; x <= district.x1; x++) {
        if (layout.get(x, (layout.cellsWide - 1) / 2, district.deck) !== OUT) {
          lowest = Math.min(lowest, x)
          to = Math.max(to, x)
        }
      }
      if (to < 0) continue
      const y = (layout.deckCount - 1 - district.deck) * high + 2
      const name = ZONES[district.zone].name || district.zone
      const on = district.deck === deck
      pen.globalAlpha = on ? 1 : .42
      pen.fillStyle = ZONES[district.zone].colour
      pen.fillRect(lowest * u + 1, y, (to - lowest + 1) * u - 2, high - 3)
      pen.globalAlpha = 1
      pen.fillStyle = on ? '#16211f' : '#f1eadb'
      if (pen.measureText(name).width < (to - lowest + 1) * u - 10) {
        pen.fillText(name, lowest * u + 7, y + high / 2 + 3)
      }
    }
    pen.strokeStyle = pen.fillStyle = '#f1eadb'
    pen.lineWidth = 1.5
    for (const room of layout.rooms) {
      if (['atrium', 'reactor', 'dock', 'cryo', 'arbor', 'works'].includes(room.type)) {
        pen.strokeRect(room.x * u + 3, (layout.deckCount - room.deck - room.tall) * high + 4, room.width * u - 6,
          room.tall * high - 7)
      }
    }
    pen.lineWidth = 2
    for (const shaft of layout.shafts) {
      if (shaft.type === 'lift') {
        pen.beginPath()
        pen.moveTo((shaft.x + 1) * u, (layout.deckCount - 1 - shaft.to) * high + 4)
        pen.lineTo((shaft.x + 1) * u, (layout.deckCount - shaft.from) * high - 2)
        pen.stroke()
      }
    }
  }
  // on a narrow screen the bow points up
  const spot = (x, z, wide = 1, high = 1) =>
    tall
      ? [z * size, (layout.cellsLong - x - wide) * size, high * size, wide * size]
      : [x * size, z * size, wide * size, high * size]
  const mid = (cell, offset = .5) => {
    const [x, z] = place(cell)
    const [left, top] = spot(x, z)
    return [left + size * offset, top + size * offset]
  }
  function plan() {
    const room = width($.wrap)
    tall = room < 760
    size = tall ? Math.max(18, room / layout.cellsWide) : Math.max(20, room / layout.cellsLong)
    const pen = sheet($.deck, (tall ? layout.cellsWide : layout.cellsLong) * size,
      (tall ? layout.cellsLong : layout.cellsWide) * size)
    const u = size / CELL
    const seen = layout.rooms.filter(room => room.deck <= deck && room.deck + room.tall > deck)
    const fill = (room, cell) =>
      view === 'damp'
        ? wet(layout.damp[cell])
        : view === 'wear'
        ? STATE[room.state]
        : view === 'power'
        ? room.live
          ? room.type === 'corridor' ? '#a3935c' : LIVE['has power']
          : room.lamps === 'emergency'
          ? LIVE['emergency light']
          : LIVE.dark
        : view === 'rooms'
        ? roomColour(room)
        : mix(roomColour(room), '#16211f', .62)
    pen.save()
    tall ? pen.transform(0, -u, u, 0, 0, layout.cellsLong * size) : pen.scale(u, u)
    paintDeck(pen, layout, deck, { fill })
    if (view === 'crawl') paintCrawl(pen, layout, deck)
    if (view === 'air') paintLofts(pen, layout, deck)
    if (view === 'pipes') paintSafety(pen, layout, deck)
    if (view === 'rooms') paintTrails(pen, layout, deck)
    pen.restore()
    if (deck === layout.basin?.deck) {
      for (const room of seen) {
        if (drowned(layout, room)) {
          const box = spot(room.x, room.z, room.width, room.depth)
          pen.fillStyle = 'rgba(40,120,200,.42)'
          pen.fillRect(...box)
        }
      }
    }
    if (view === 'pipes') pipes(pen)
    if (view === 'power') cables(pen)
    const dot = (x, y, radius, color) => {
      pen.fillStyle = color
      pen.beginPath()
      pen.arc(x, y, radius, 0, 7)
      pen.fill()
    }
    if (view === 'rooms') {
      for (const kiosk of layout.kiosks) {
        if (kiosk.deck === deck) {
          const [width, height] = spot(kiosk.x, kiosk.z)
          dot(width + size / 2, height + size / 2, size * .24, INK.kiosk)
        }
      }
    }
    if (view === 'wear') {
      for (const nearRoom of layout.nests.rooms.slice(0, layout.nests.usual)) {
        const room = layout.rooms[nearRoom]
        if (room.deck === deck) dot(...mid(layout.at(room.x, room.z, deck)), size * .3, '#e0402a')
      }
    }
    if (view === 'damp') {
      for (const leak of layout.leaks) {
        if (place(leak)[2] === deck) dot(...mid(leak), size * .24, '#fff')
      }
    }
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.font = '600 13px system-ui,sans-serif'
    // names, where they fit
    if (view === 'rooms' || view === 'damp' || view === 'wear') {
      for (const room of seen) {
        if (room.type !== 'corridor') {
          const [left, top, wide, high] = spot(room.x, room.z, room.width, room.depth)
          const words = nameOf(room).split(' ')
          const below = room.deck < deck
          if (below) words.push('below')
          if (Math.max(...words.map(word => pen.measureText(word).width)) > wide - 6 || words.length * 14 > high - 4) {
            continue
          }
          pen.fillStyle = below || view !== 'rooms' || room.type === 'atrium' ? '#f1eadb' : '#16211f'
          words.forEach((word, index) =>
            pen.fillText(word, left + wide / 2, top + high / 2 + (index - (words.length - 1) / 2) * 14)
          )
        }
      }
    }
    if (chosen && seen.includes(chosen)) {
      const [left, top, wide, high] = spot(chosen.x, chosen.z, chosen.width, chosen.depth)
      pen.strokeStyle = '#fff'
      pen.lineWidth = 3
      pen.strokeRect(left, top, wide, high)
    }
    const me = here?.()
    if (me && me[2] === deck) {
      const [left, top] = spot(me[0], me[1], 0, 0)
      pen.save()
      pen.translate(left, top)
      pen.rotate(tall ? -me[3] - Math.PI / 2 : -me[3])
      pen.fillStyle = '#fff'
      pen.strokeStyle = '#000'
      pen.lineWidth = 2
      pen.beginPath()
      pen.moveTo(0, -11)
      pen.lineTo(8, 9)
      pen.lineTo(0, 4)
      pen.lineTo(-8, 9)
      pen.closePath()
      pen.stroke()
      pen.fill()
      pen.restore()
    }
  }
  function pipes(pen) {
    pen.lineCap = 'round'
    Object.keys(LINE).forEach((line, index) => {
      const offset = .17 + index * .11
      pen.strokeStyle = LINE[line]
      for (const edge of layout.lines[line]) {
        const deckFrom = place(edge.cell)[2]
        const deckTo = place(edge.parent)[2]
        if (deckFrom !== deckTo) {
          if (deckFrom === deck || deckTo === deck) {
            pen.lineWidth = 2
            pen.beginPath()
            pen.arc(...mid(edge.cell, offset), 4, 0, 7)
            pen.stroke()
          }
          continue
        }
        if (deckFrom !== deck || edge.level > 2) continue
        pen.lineWidth = Math.min(1 + Math.log2(1 + edge.count) * .5, size * .15)
        pen.beginPath()
        pen.moveTo(...mid(edge.cell, offset))
        pen.lineTo(...mid(edge.parent, offset))
        pen.stroke()
      }
    })
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    for (const room of layout.rooms) {
      const feeds = ROOMS[room.type].feeds
      if (room.deck !== deck || !feeds) continue
      const [left, top, wide, high] = spot(room.x, room.z, room.width, room.depth)
      pen.fillStyle = LINE[feeds]
      pen.fillRect(left + 2, top + 2, wide - 4, high - 4)
      pen.fillStyle = '#16211f'
      pen.fillText(feeds, left + wide / 2, top + high / 2)
    }
  }
  function cables(pen) {
    const nodes = layout.power.nodes
    const on = cell => place(cell)[2] === deck
    pen.lineCap = 'round'
    for (const edge of layout.power.edges) {
      if (edge.level < 3 && on(edge.cell) && on(edge.parent)) {
        pen.strokeStyle = LIVE[nodes[edge.from].live ? 'cable, live' : 'cable, dead']
        pen.lineWidth = [5, 3.5, 2][edge.level]
        pen.setLineDash(edge.spare ? [4, 5] : [])
        pen.beginPath()
        pen.moveTo(...mid(edge.cell))
        pen.lineTo(...mid(edge.parent))
        pen.stroke()
      }
    }
    pen.setLineDash([])
    for (const node of nodes) {
      if (on(node.cell) && node.kind !== 'reactor' && (node.kind !== 'fuse' || node.fault)) {
        const [x, y] = mid(node.cell)
        const dotSize = { main: .42, board: .36, box: .24, fuse: .16 }[node.kind] * size
        pen.fillStyle = node.fault ? LIVE.broken : LIVE[PARTS[node.kind]]
        pen.strokeStyle = '#16211f'
        pen.lineWidth = 1.5
        pen.fillRect(x - dotSize, y - dotSize, 2 * dotSize, 2 * dotSize)
        pen.strokeRect(x - dotSize, y - dotSize, 2 * dotSize, 2 * dotSize)
      }
    }
  }
  const partName = node => node.kind === 'reactor' ? 'the reactor' : `${PARTS[node.kind]} ${node.name}`
  function info() {
    const target = chosen
    if (!target) {
      return $.info.replaceChildren(node('h2', { textContent: 'Tap a room' }),
        node('p', { className: 'dim', textContent: 'You will see what it was and what has become of it.' }))
    }
    const room = ROOMS[target.type]
    const out = [node('h2', { textContent: `${big(nameOf(target))}, ${target.code}` })]
    const say = text => out.push(node('p', { textContent: text }))
    const little = v => v > .66 ? 'heavy' : v > .33 ? 'some' : 'little'
    if (view === 'power') {
      const nodes = layout.power.nodes
      const way = []
      for (let node = nodes[target.fuse]; node; node = nodes[node.onSpare ? node.spare : node.parent])
        way.push(partName(node))
      const circuit = nodes[nodes[target.fuse].cause]
      say(
        `${
          target.live
            ? 'Has power'
            : `${target.lamps === 'emergency' ? 'Dim red emergency light' : 'Dark'}, because ${partName(circuit)} at ${
              codeAt(layout, ...place(circuit.cell))
            } is ${circuit.fault}`
        }. Fed by ${way.join(', from ')}.`
      )
      if (mend) {
        out.push(
          node('button', { type: 'button', textContent: circuit ? 'Mend ' + partName(circuit) : 'Blow the fuse',
            onclick: () => {
              const lit = () => layout.rooms.filter(room => room.live).length
              const was = lit()
              if (circuit) {
                circuit.fault = null
              } else {
                nodes[target.fuse].fault = 'blown'
              }
              settle(layout)
              draw()
              const gained = lit() - was
              $.info.querySelector('p').append(
                ` ${Math.abs(gained)} room${Math.abs(gained) === 1 ? '' : 's'} ${gained < 0 ? 'went dark' : 'lit up'}.`
              )
            } })
        )
      }
    } else if (view === 'crawl') {
      const hatches = layout.crawl.hatches.filter(hatch => hatch.room === target.id || hatch.bay === target.id)
      say(
        hatches.length
          ? hatches.map(hatch =>
            `${
              { robot: 'Robot hatch', crew: 'Crew hatch', bay: 'Hatch of the robot bay' }[hatch.kind]
            } ${hatch.name}, ${hatch.state}`
          ).join('. ') + '.'
          : 'No hatch here.'
      )
    } else if (view === 'air') {
      const fan = layout.air.fans.find(fan => fan.room === target.id)
      const grille = layout.air.grilles.find(grille => layout.own(grille.x, grille.z, grille.deck) === target.id)
      const vent = layout.doors.some(door =>
        door.kind === 'vent' && door.deck === target.deck &&
        [layout.own(door.x, door.z, door.deck), layout.own(door.x + !door.axis, door.z + door.axis, door.deck)]
          .includes(target.id)
      )
      say(
        fan
          ? `Fan ${fan.name} blows into the small tunnel above the corridor. It ${fan.dead ? 'stands still' : 'turns'}.`
          : grille
          ? `Grille ${grille.name} in the ceiling: ${grille.state}.`
          : target.type === 'duct'
          ? 'A tunnel large enough to walk in.'
          : vent
          ? 'A hatch leads into the large tunnel.'
          : 'No way into the air tunnels here.'
      )
    } else {
      const uses = [...new Set(layout.ends.filter(end => end.room === target.id).map(end => end.line))]
      const kids = layout.rooms.filter(room => room.parent === target.id).map(nameOf)
      const sells = layout.kiosks.filter(kiosk => kiosk.room === target.id).map(kiosk => kiosk.sells)
      say(
        `${target.width * CELL} x ${target.depth * CELL} m, now ${target.state}. Damp ${
          Math.round(target.damp * 100)
        } %: ${little(target.rust)} rust, ${little(target.growth)} plants, ${little(target.mould)} mould${
          room.wood ? `, ${little(target.rot)} rot in the wood` : ''
        }. ${
          [target.tall > 1 && `${target.tall} decks high`, sells.length && 'Kiosk: ' + sells.join(', '),
            room.sleepers &&
            `Up to ${
              Math.round(room.sleepers * target.width * target.depth * target.tall / 2)
            } people slept frozen here`, layout.windows.some(window => window.room === target.id) && 'Has windows',
            layout.panes.some(pane => pane.room === target.id) && 'Can be looked into from the corridor',
            layout.nests.rooms.slice(0, layout.nests.usual).includes(target.id) && 'Something nests here',
            target.beside && `Takes after what lies next door: ${NEXTDOOR[target.beside]}`,
            drowned(layout, target) && `Under ${layout.basin.level} m of water`,
            target.id === layout.basin?.pump && 'Its pump can empty the deck below',
            target.asks.lines.length && `Needs ${
              target.asks.lines.map(line => ({ drain: 'a drain', fire: 'sprinklers' })[line] || line).join(', ')
            }`, target.asks.must.length && `By the regulations: ${
            target.asks.must.map(line => KIT[line]).join(', ')
          }`, room.feeds && `Source of the ship's ${room.feeds}`,
            target.parent !== undefined && `Belongs to the ${nameOf(layout.rooms[target.parent])}`,
            kids.length && 'Comes with: ' + kids.join(', '), uses.length && 'Lines to it: ' + uses.join(', ')].filter(
              Boolean
            ).join('. ')
        }`.trim().replace(/\.?$/, '.')
      )
    }
    if (enter) {
      out.push(
        node('button', { type: 'button', className: 'go', textContent: 'Go there', onclick: () => enter(target) })
      )
    }
    $.info.replaceChildren(...out)
  }
  function key() {
    const perDeck = {}
    for (const room of layout.rooms) {
      if (room.deck === deck) perDeck[room.state] = (perDeck[room.state] || 0) + 1
    }
    const list = view === 'rooms'
      ? Object.entries(ZONES).filter(([, z]) => z.share).map(([line, z]) => [z.name || line, z.colour])
      : view === 'wear'
      ? Object.entries(STATE).filter(([line]) => perDeck[line]).map((
        [state, color]
      ) => [`${state} ${perDeck[state]}`, color])
      : view === 'pipes'
      ? [...Object.entries(LINE), ['fire hose: red square', LINE.fire], ['extinguisher: red triangle', LINE.fire], [
        'room with sprinklers: drop in the corner',
        INK.sprinkler
      ]]
      : view === 'power'
      ? Object.entries(LIVE)
      : view === 'damp'
      ? [['dry', wet(0)], ['damp', wet(.5)], ['soaked', wet(1)], ['burst pipe', '#fff']]
      : view === 'air'
      ? [['tunnel to walk in', INK.air], ['tunnel to crawl in, above the ceiling', '#a8bab4'], ['fan', INK.fan], [
        'grille or hatch',
        INK.vent
      ], ['stuck', INK.broken]]
      : [['crawlway in the wall', INK.crawl], ['over the open floor', '#9a5f38'], ['robot hatch', INK.robot], [
        'crew hatch',
        INK.crew
      ], ['robot bay', INK.bay], ['jammed', INK.broken]]
    const more = {
      rooms:
        'Orange door: bulkhead. Light blue: walkway above a tall room. Pink: hatch. Yellow dot: kiosk. Coloured lines: painted on the floor, to follow; white: the board that explains them. Red: stuck or blocked',
      pipes: 'Thicker: serves more rooms. Ring: goes up or down',
      power: 'Dashed: second feed'
    }[view]
    $.key.replaceChildren(...list.map(([text, color]) => {
      const element = node('i')
      element.style.background = color
      return node('span', {}, element, text)
    }), ...(more ? [node('span', { className: 'dim', textContent: more })] : []))
  }
  function draw() {
    const lifts = layout.shafts.filter(shaft => shaft.type === 'lift')
    const button = (id, text, on, run, cls = '') => {
      const button = node('button', { type: 'button', textContent: text, className: cls, onclick: () => {
        run()
        ;[...$.nav.children].find(edge => edge.dataset.id === id)?.focus({ preventScroll: true })
      } })
      button.dataset.id = id
      if (on !== null) button.setAttribute('aria-pressed', on)
      return button
    }
    $.nav.replaceChildren(
      ...Object.entries(VIEWS).map(([line, text]) =>
        button('view-' + line, text, line === view, () => {
          view = line
          draw()
        })
      ),
      button('up', 'Deck up', null, () => go(1)),
      button('down', 'Deck down', null, () => go(-1)),
      ...nav.map(([text, run]) => button('more-' + text, text, null, run, 'go')),
      ...(here ? [button('me', 'Where I am', null, find)] : [])
    )
    $.sum.textContent = `Deck ${deckLetter(deck, layout.deckCount)} of ${layout.deckCount}. ${
      layout.cellsLong * CELL
    } m long, ${layout.cellsWide * CELL} m wide, ${
      layout.rooms.filter(room => room.type !== 'corridor').length
    } rooms, beds for ${layout.people}, ${layout.sleepers} frozen sleepers, ${lifts.length} lifts (${
      lifts.filter(lift => lift.stuck).length
    } stuck)${layout.tram ? `, tram with ${layout.tram.stops.length} stops` : ''}. ${
      Math.round(100 * layout.rooms.filter(room => room.live).length / layout.rooms.length)
    } % has power.`
    side()
    plan()
    key()
    info()
  }
  const go = by => {
    deck = Math.max(0, Math.min(layout.deckCount - 1, deck + by))
    draw()
  }
  function find() { // to his own place on the drawing, with the room he is in chosen
    const [x, z, line] = here()
    const id = layout.own(Math.floor(x), Math.floor(z), line)
    deck = line
    chosen = id >= 0 ? layout.rooms[id] : null
    draw()
    const [left, top] = spot(x, z, 0, 0)
    const boundingClientRect = $.wrap.getBoundingClientRect()
    $.wrap.scrollLeft = left - $.wrap.clientWidth / 2
    if (tall) {
      let parentElement = root.parentElement
      while (parentElement && parentElement.scrollHeight <= parentElement.clientHeight + 4)
        parentElement = parentElement.parentElement
      parentElement?.scrollBy(0, boundingClientRect.top + top - innerHeight / 2)
    }
  }
  $.side.onclick = event => {
    deck = Math.max(0,
      Math.min(layout.deckCount - 1,
        layout.deckCount - 1 - Math.floor((event.offsetY - 2) / ($.side.clientHeight - 4) * layout.deckCount)))
    draw()
  }
  $.deck.onclick = event => {
    const column = Math.floor(event.offsetX / size)
    const row = Math.floor(event.offsetY / size)
    const id = tall ? layout.own(layout.cellsLong - 1 - row, column, deck) : layout.own(column, row, deck)
    chosen = id >= 0 ? layout.rooms[id] : null
    plan()
    info()
  }
  let was = 0
  new ResizeObserver(() => {
    const clientWidth = root.clientWidth
    if (layout && clientWidth && clientWidth !== was) {
      requestAnimationFrame(was
        ? () => {
          side()
          plan()
        }
        : here
        ? find
        : draw)
    }
    was = clientWidth
  }).observe(root)
  return { root, show(page) {
    layout = page
    deck = Math.min(deck, layout.deckCount - 1)
    chosen = null
    if (root.clientWidth) draw()
  } }
}
