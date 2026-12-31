// The blueprint of the ship, deck by deck, drawn from the plan itself (src/plan). Two places show it: the ship map page
// (blueprint.html), which plans any ship, and in the game Settings, Test, Ship, which shows the ship he is walking in.
//   plan    the ship to show (or call show(plan) later)     nav     more buttons beside the views
//   here()  [x, z, deck, yaw] in cells: draws where he stands  enter(room)  goes to a room: a button in the text about
//     it
//   mend    the power view may mend and break parts. Never in the game: there it is the real ship
import { CELL, OUT, deckLetter, codeAt } from '../plan/planner.js'
import { ROOMS, ZONES } from '../plan/aboard.js'
import { KIT } from '../plan/rules.js'
import { PARTS, settle } from '../plan/power.js'
import { drowned } from '../plan/basin.js'
import { paintDeck, paintCrawl, paintLofts, paintSafety, paintTrails, roomColour, nameOf, INK } from '../plan/draw.js'

export const el = (tag, a = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), a)
  e.append(...kids)
  return e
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

const mix = (a, b, t) =>
  '#' +
  [1, 3, 5].map(k =>
    Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - t) + parseInt(b.slice(k, k + 2), 16) * t).toString(16).padStart(2,
      '0')
  ).join('')

const wet = v => v < .5 ? mix('#4a4a42', '#2f7f93', v * 2) : mix('#2f7f93', '#7fe0f5', Math.min(1, v * 2 - 1))
const big = t => t[0].toUpperCase() + t.slice(1)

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

export function blueprint({ plan: P = null, nav = [], here = null, enter = null, mend = false } = {}) {
  if (!document.getElementById('blue')) {
    document.head.append(el('style', { id: 'blue', textContent: CSS }))
  }
  const $ = {
    sum: el('p', { className: 'dim' }),
    side: el('canvas', { className: 'side', role: 'img', ariaLabel: 'The ship from the side. Tap a deck to open it' }),
    nav: el('nav', { ariaLabel: 'What the blueprint shows' }),
    key: el('div', { className: 'key' }),
    deck: el('canvas', { className: 'deck', role: 'img',
      ariaLabel: 'Plan of the chosen deck. Tap a room to read about it' }),
    info: el('div', { className: 'info', ariaLive: 'polite' })
  }
  $.wrap = el('div', { className: 'wrap' }, $.deck)
  const root = el('div', { className: 'blue' }, $.sum, $.side, $.nav, $.key, $.wrap, $.info)
  let view = 'rooms'
  let deck = 4
  let chosen = null
  let size = 0
  let tall = false
  const place = a => [a % P.L, Math.floor(a / P.L) % P.W, Math.floor(a / P.L / P.W)]
  const width = e => {
    const s = getComputedStyle(e)
    return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
  }
  function sheet(c, w, h) {
    const d = Math.min(2, devicePixelRatio || 1)
    c.width = w * d
    c.height = h * d
    c.style.width = w + 'px'
    c.style.height = h + 'px'
    const g = c.getContext('2d')
    g.scale(d, d)
    g.font = '600 13px system-ui,sans-serif'
    return g
  }

  function side() { // all decks from the side, coloured by district
    const w = width($.side.parentElement)
    const h = Math.max(22, Math.min(34, 170 / P.D))
    const g = sheet($.side, w, h * P.D + 4)
    const u = w / P.L
    for (const q of P.districts) {
      let a = 1e9
      let b = -1
      for (let x = q.x0; x <= q.x1; x++) {
        if (P.get(x, (P.W - 1) / 2, q.deck) !== OUT) {
          a = Math.min(a, x)
          b = Math.max(b, x)
        }
      }
      if (b < 0) continue
      const y = (P.D - 1 - q.deck) * h + 2
      const name = ZONES[q.zone].name || q.zone
      const on = q.deck === deck
      g.globalAlpha = on ? 1 : .42
      g.fillStyle = ZONES[q.zone].colour
      g.fillRect(a * u + 1, y, (b - a + 1) * u - 2, h - 3)
      g.globalAlpha = 1
      g.fillStyle = on ? '#16211f' : '#f1eadb'
      if (g.measureText(name).width < (b - a + 1) * u - 10) {
        g.fillText(name, a * u + 7, y + h / 2 + 3)
      }
    }
    g.strokeStyle = g.fillStyle = '#f1eadb'
    g.lineWidth = 1.5
    for (const r of P.rooms) {
      if (['atrium', 'reactor', 'dock', 'cryo', 'arbor', 'works'].includes(r.type)) {
        g.strokeRect(r.x * u + 3, (P.D - r.deck - r.tall) * h + 4, r.w * u - 6, r.tall * h - 7)
      }
    }
    g.lineWidth = 2
    for (const s of P.shafts) {
      if (s.type === 'lift') {
        g.beginPath()
        g.moveTo((s.x + 1) * u, (P.D - 1 - s.to) * h + 4)
        g.lineTo((s.x + 1) * u, (P.D - s.from) * h - 2)
        g.stroke()
      }
    }
  }
  // on a narrow screen the bow points up
  const spot = (x, z, w = 1, h = 1) =>
    tall ? [z * size, (P.L - x - w) * size, h * size, w * size] : [x * size, z * size, w * size, h * size]
  const mid = (a, o = .5) => {
    const [x, z] = place(a)
    const [X, Y] = spot(x, z)
    return [X + size * o, Y + size * o]
  }
  function plan() {
    const room = width($.wrap)
    tall = room < 760
    size = tall ? Math.max(18, room / P.W) : Math.max(20, room / P.L)
    const g = sheet($.deck, (tall ? P.W : P.L) * size, (tall ? P.L : P.W) * size)
    const u = size / CELL
    const seen = P.rooms.filter(r => r.deck <= deck && r.deck + r.tall > deck)
    const fill = (r, a) =>
      view === 'damp'
        ? wet(P.damp[a])
        : view === 'wear'
        ? STATE[r.state]
        : view === 'power'
        ? r.live
          ? r.type === 'corridor' ? '#a3935c' : LIVE['has power']
          : r.lamps === 'emergency'
          ? LIVE['emergency light']
          : LIVE.dark
        : view === 'rooms'
        ? roomColour(r)
        : mix(roomColour(r), '#16211f', .62)
    g.save()
    tall ? g.transform(0, -u, u, 0, 0, P.L * size) : g.scale(u, u)
    paintDeck(g, P, deck, { fill })
    if (view === 'crawl') paintCrawl(g, P, deck)
    if (view === 'air') paintLofts(g, P, deck)
    if (view === 'pipes') paintSafety(g, P, deck)
    if (view === 'rooms') paintTrails(g, P, deck)
    g.restore()
    if (deck === P.basin?.deck) {
      for (const r of seen) {
        if (drowned(P, r)) {
          const q = spot(r.x, r.z, r.w, r.h)
          g.fillStyle = 'rgba(40,120,200,.42)'
          g.fillRect(...q)
        }
      }
    }
    if (view === 'pipes') pipes(g)
    if (view === 'power') cables(g)
    const dot = (x, y, r, c) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
    if (view === 'rooms') {
      for (const k of P.kiosks) {
        if (k.deck === deck) {
          const [X, Y] = spot(k.x, k.z)
          dot(X + size / 2, Y + size / 2, size * .24, INK.kiosk)
        }
      }
    }
    if (view === 'wear') {
      for (const id of P.nests.rooms.slice(0, P.nests.usual)) {
        const r = P.rooms[id]
        if (r.deck === deck) dot(...mid(P.at(r.x, r.z, deck)), size * .3, '#e0402a')
      }
    }
    if (view === 'damp') {
      for (const a of P.leaks) {
        if (place(a)[2] === deck) dot(...mid(a), size * .24, '#fff')
      }
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 13px system-ui,sans-serif'
    // names, where they fit
    if (view === 'rooms' || view === 'damp' || view === 'wear') {
      for (const r of seen) {
        if (r.type !== 'corridor') {
          const [X, Y, w, h] = spot(r.x, r.z, r.w, r.h)
          const words = nameOf(r).split(' ')
          const below = r.deck < deck
          if (below) words.push('below')
          if (Math.max(...words.map(t => g.measureText(t).width)) > w - 6 || words.length * 14 > h - 4) {
            continue
          }
          g.fillStyle = below || view !== 'rooms' || r.type === 'atrium' ? '#f1eadb' : '#16211f'
          words.forEach((t, k) => g.fillText(t, X + w / 2, Y + h / 2 + (k - (words.length - 1) / 2) * 14))
        }
      }
    }
    if (chosen && seen.includes(chosen)) {
      const [X, Y, w, h] = spot(chosen.x, chosen.z, chosen.w, chosen.h)
      g.strokeStyle = '#fff'
      g.lineWidth = 3
      g.strokeRect(X, Y, w, h)
    }
    const me = here?.()
    if (me && me[2] === deck) {
      const [X, Y] = spot(me[0], me[1], 0, 0)
      g.save()
      g.translate(X, Y)
      g.rotate(tall ? -me[3] - Math.PI / 2 : -me[3])
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(0, -11)
      g.lineTo(8, 9)
      g.lineTo(0, 4)
      g.lineTo(-8, 9)
      g.closePath()
      g.stroke()
      g.fill()
      g.restore()
    }
  }
  function pipes(g) {
    g.lineCap = 'round'
    Object.keys(LINE).forEach((line, k) => {
      const o = .17 + k * .11
      g.strokeStyle = LINE[line]
      for (const e of P.lines[line]) {
        const a = place(e.a)[2]
        const b = place(e.b)[2]
        if (a !== b) {
          if (a === deck || b === deck) {
            g.lineWidth = 2
            g.beginPath()
            g.arc(...mid(e.a, o), 4, 0, 7)
            g.stroke()
          }
          continue
        }
        if (a !== deck || e.level > 2) continue
        g.lineWidth = Math.min(1 + Math.log2(1 + e.n) * .5, size * .15)
        g.beginPath()
        g.moveTo(...mid(e.a, o))
        g.lineTo(...mid(e.b, o))
        g.stroke()
      }
    })
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const r of P.rooms) {
      const f = ROOMS[r.type].feeds
      if (r.deck !== deck || !f) continue
      const [X, Y, w, h] = spot(r.x, r.z, r.w, r.h)
      g.fillStyle = LINE[f]
      g.fillRect(X + 2, Y + 2, w - 4, h - 4)
      g.fillStyle = '#16211f'
      g.fillText(f, X + w / 2, Y + h / 2)
    }
  }
  function cables(g) {
    const N = P.power.nodes
    const on = a => place(a)[2] === deck
    g.lineCap = 'round'
    for (const e of P.power.edges) {
      if (e.level < 3 && on(e.a) && on(e.b)) {
        g.strokeStyle = LIVE[N[e.from].live ? 'cable, live' : 'cable, dead']
        g.lineWidth = [5, 3.5, 2][e.level]
        g.setLineDash(e.spare ? [4, 5] : [])
        g.beginPath()
        g.moveTo(...mid(e.a))
        g.lineTo(...mid(e.b))
        g.stroke()
      }
    }
    g.setLineDash([])
    for (const n of N) {
      if (on(n.cell) && n.kind !== 'reactor' && (n.kind !== 'fuse' || n.fault)) {
        const [x, y] = mid(n.cell)
        const k = { main: .42, board: .36, box: .24, fuse: .16 }[n.kind] * size
        g.fillStyle = n.fault ? LIVE.broken : LIVE[PARTS[n.kind]]
        g.strokeStyle = '#16211f'
        g.lineWidth = 1.5
        g.fillRect(x - k, y - k, 2 * k, 2 * k)
        g.strokeRect(x - k, y - k, 2 * k, 2 * k)
      }
    }
  }
  const partName = n => n.kind === 'reactor' ? 'the reactor' : `${PARTS[n.kind]} ${n.name}`
  function info() {
    const r = chosen
    if (!r) {
      return $.info.replaceChildren(el('h2', { textContent: 'Tap a room' }),
        el('p', { className: 'dim', textContent: 'You will see what it was and what has become of it.' }))
    }
    const t = ROOMS[r.type]
    const out = [el('h2', { textContent: `${big(nameOf(r))}, ${r.code}` })]
    const say = text => out.push(el('p', { textContent: text }))
    const little = v => v > .66 ? 'heavy' : v > .33 ? 'some' : 'little'
    if (view === 'power') {
      const N = P.power.nodes
      const way = []
      for (let n = N[r.fuse]; n; n = N[n.onSpare ? n.spare : n.parent]) way.push(partName(n))
      const c = N[N[r.fuse].cause]
      say(
        `${
          r.live
            ? 'Has power'
            : `${r.lamps === 'emergency' ? 'Dim red emergency light' : 'Dark'}, because ${partName(c)} at ${
              codeAt(P, ...place(c.cell))
            } is ${c.fault}`
        }. Fed by ${way.join(', from ')}.`
      )
      if (mend) {
        out.push(
          el('button', { type: 'button', textContent: c ? 'Mend ' + partName(c) : 'Blow the fuse', onclick: () => {
            const lit = () => P.rooms.filter(r => r.live).length
            const was = lit()
            if (c) {
              c.fault = null
            } else {
              N[r.fuse].fault = 'blown'
            }
            settle(P)
            draw()
            const n = lit() - was
            $.info.querySelector('p').append(
              ` ${Math.abs(n)} room${Math.abs(n) === 1 ? '' : 's'} ${n < 0 ? 'went dark' : 'lit up'}.`
            )
          } })
        )
      }
    } else if (view === 'crawl') {
      const h = P.crawl.hatches.filter(h => h.room === r.id || h.bay === r.id)
      say(
        h.length
          ? h.map(h =>
            `${
              { robot: 'Robot hatch', crew: 'Crew hatch', bay: 'Hatch of the robot bay' }[h.kind]
            } ${h.name}, ${h.state}`
          ).join('. ') + '.'
          : 'No hatch here.'
      )
    } else if (view === 'air') {
      const f = P.air.fans.find(f => f.room === r.id)
      const g = P.air.grilles.find(q => P.own(q.x, q.z, q.deck) === r.id)
      const vent = P.doors.some(q =>
        q.kind === 'vent' && q.deck === r.deck &&
        [P.own(q.x, q.z, q.deck), P.own(q.x + !q.axis, q.z + q.axis, q.deck)].includes(r.id)
      )
      say(
        f
          ? `Fan ${f.name} blows into the small tunnel above the corridor. It ${f.dead ? 'stands still' : 'turns'}.`
          : g
          ? `Grille ${g.name} in the ceiling: ${g.state}.`
          : r.type === 'duct'
          ? 'A tunnel large enough to walk in.'
          : vent
          ? 'A hatch leads into the large tunnel.'
          : 'No way into the air tunnels here.'
      )
    } else {
      const uses = [...new Set(P.ends.filter(e => e.room === r.id).map(e => e.line))]
      const kids = P.rooms.filter(q => q.parent === r.id).map(nameOf)
      const sells = P.kiosks.filter(k => k.room === r.id).map(k => k.sells)
      say(
        `${r.w * CELL} x ${r.h * CELL} m, now ${r.state}. Damp ${Math.round(r.damp * 100)} %: ${little(r.rust)} rust, ${
          little(r.growth)
        } plants, ${little(r.mould)} mould${t.wood ? `, ${little(r.rot)} rot in the wood` : ''}. ${
          [r.tall > 1 && `${r.tall} decks high`, sells.length && 'Kiosk: ' + sells.join(', '),
            t.sleepers && `Up to ${Math.round(t.sleepers * r.w * r.h * r.tall / 2)} people slept frozen here`,
            P.windows.some(w => w.room === r.id) && 'Has windows', P.panes.some(w =>
              w.room === r.id
            ) && 'Can be looked into from the corridor',
            P.nests.rooms.slice(0, P.nests.usual).includes(r.id) && 'Something nests here',
            r.beside && `Takes after what lies next door: ${NEXTDOOR[r.beside]}`,
            drowned(P, r) && `Under ${P.basin.level} m of water`,
            r.id === P.basin?.pump && 'Its pump can empty the deck below',
            r.asks.lines.length && `Needs ${
              r.asks.lines.map(l => ({ drain: 'a drain', fire: 'sprinklers' })[l] || l).join(', ')
            }`, r.asks.must.length && `By the regulations: ${r.asks.must.map(k => KIT[k]).join(', ')}`,
            t.feeds && `Source of the ship's ${t.feeds}`,
            r.parent !== undefined && `Belongs to the ${nameOf(P.rooms[r.parent])}`,
            kids.length && 'Comes with: ' + kids.join(', '), uses.length && 'Lines to it: ' + uses.join(', ')].filter(
              Boolean
            ).join('. ')
        }`.trim().replace(/\.?$/, '.')
      )
    }
    if (enter) {
      out.push(el('button', { type: 'button', className: 'go', textContent: 'Go there', onclick: () => enter(r) }))
    }
    $.info.replaceChildren(...out)
  }
  function key() {
    const n = {}
    for (const r of P.rooms) {
      if (r.deck === deck) n[r.state] = (n[r.state] || 0) + 1
    }
    const list = view === 'rooms'
      ? Object.entries(ZONES).filter(([, z]) => z.share).map(([k, z]) => [z.name || k, z.colour])
      : view === 'wear'
      ? Object.entries(STATE).filter(([k]) => n[k]).map(([k, c]) => [`${k} ${n[k]}`, c])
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
    $.key.replaceChildren(...list.map(([t, c]) => {
      const i = el('i')
      i.style.background = c
      return el('span', {}, i, t)
    }), ...(more ? [el('span', { className: 'dim', textContent: more })] : []))
  }
  function draw() {
    const lifts = P.shafts.filter(s => s.type === 'lift')
    const button = (id, text, on, run, cls = '') => {
      const b = el('button', { type: 'button', textContent: text, className: cls, onclick: () => {
        run()
        ;[...$.nav.children].find(e => e.dataset.id === id)?.focus({ preventScroll: true })
      } })
      b.dataset.id = id
      if (on !== null) b.setAttribute('aria-pressed', on)
      return b
    }
    $.nav.replaceChildren(...Object.entries(VIEWS).map(([k, t]) =>
      button('view-' + k, t, k === view, () => {
        view = k
        draw()
      })
    ), button('up', 'Deck up', null, () => go(1)), button('down', 'Deck down', null, () => go(-1)),
      ...nav.map(([t, run]) => button('more-' + t, t, null, run, 'go')),
      ...(here ? [button('me', 'Where I am', null, find)] : []))
    $.sum.textContent = `Deck ${deckLetter(deck, P.D)} of ${P.D}. ${P.L * CELL} m long, ${P.W * CELL} m wide, ${
      P.rooms.filter(r => r.type !== 'corridor').length
    } rooms, beds for ${P.people}, ${P.sleepers} frozen sleepers, ${lifts.length} lifts (${
      lifts.filter(s => s.stuck).length
    } stuck)${P.tram ? `, tram with ${P.tram.stops.length} stops` : ''}. ${
      Math.round(100 * P.rooms.filter(r => r.live).length / P.rooms.length)
    } % has power.`
    side()
    plan()
    key()
    info()
  }
  const go = by => {
    deck = Math.max(0, Math.min(P.D - 1, deck + by))
    draw()
  }
  function find() { // to his own place on the drawing, with the room he is in chosen
    const [x, z, k] = here()
    const id = P.own(Math.floor(x), Math.floor(z), k)
    deck = k
    chosen = id >= 0 ? P.rooms[id] : null
    draw()
    const [X, Y] = spot(x, z, 0, 0)
    const r = $.wrap.getBoundingClientRect()
    $.wrap.scrollLeft = X - $.wrap.clientWidth / 2
    if (tall) {
      let up = root.parentElement
      while (up && up.scrollHeight <= up.clientHeight + 4) up = up.parentElement
      up?.scrollBy(0, r.top + Y - innerHeight / 2)
    }
  }
  $.side.onclick = e => {
    deck = Math.max(0, Math.min(P.D - 1, P.D - 1 - Math.floor((e.offsetY - 2) / ($.side.clientHeight - 4) * P.D)))
    draw()
  }
  $.deck.onclick = e => {
    const a = Math.floor(e.offsetX / size)
    const b = Math.floor(e.offsetY / size)
    const id = tall ? P.own(P.L - 1 - b, a, deck) : P.own(a, b, deck)
    chosen = id >= 0 ? P.rooms[id] : null
    plan()
    info()
  }
  let was = 0
  new ResizeObserver(() => {
    const w = root.clientWidth
    if (P && w && w !== was) {
      requestAnimationFrame(was
        ? () => {
          side()
          plan()
        }
        : here
        ? find
        : draw)
    }
    was = w
  }).observe(root)
  return { root, show(p) {
    P = p
    deck = Math.min(deck, P.D - 1)
    chosen = null
    if (root.clientWidth) draw()
  } }
}
