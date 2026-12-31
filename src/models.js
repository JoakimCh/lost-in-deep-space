// models.html: one model at a time, taken out of the ship. Two versions of it stand side by side in a real room, in the
// game's own light and dirt, to be looked at from all sides; and a hall full of
// each is timed by turns against the empty hall, which shows what a model costs on this very device. Everything in
// PROPS is there by itself; earlier versions come from ship/before.js
import { PROPS } from './ship/props.js'
import { BEFORE } from './ship/before.js'
import { buildRoom } from './ship/rooms.js'
import { layout } from './ship/layout.js'
import { starts } from './ship/plan.js'
import { diceFor } from './lib/chance.js'

const $ = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props)
  element.append(...children)
  return element
}

// these need a wall and a section round them
const LEVEL = { full: ['Full (computer)', 0], simple: ['Simple (phone)', 1], simplest: ['Simplest (old devices)', 2] }
const NOT = ['directory']

const CSS =
  `body{overflow:hidden}#c{touch-action:none}#mod{position:fixed;inset:auto 0 0 0;max-height:52%;overflow:auto;padding:10px max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(5,6,5,.86);color:#e8e2d0;font:15px/1.4 "Roboto Condensed",system-ui,sans-serif;touch-action:pan-y}
#mod .r{display:flex;flex-wrap:wrap;gap:8px;align-items:end}#mod label{display:grid;gap:2px;font-size:13px;color:#b5b1a2}#mod select,#mod button{font:inherit;font-size:15px;color:#e8e2d0;background:#141713;border:1px solid #5d6153;padding:9px 10px;min-height:42px;max-width:46vw}#mod button:disabled{opacity:.5}
#mod table{border-collapse:collapse;margin-top:8px;font-variant-numeric:tabular-nums}#mod td,#mod th{padding:3px 14px 3px 0;text-align:right;font-weight:400}#mod th{color:#b5b1a2;font-size:13px}#mod td:first-child,#mod th:first-child{text-align:left}#mod p{margin:8px 0 0;color:#b5b1a2;font-size:13px;max-width:70ch}
#tag span{flex:1;text-align:center;padding:0 8px}#tag{position:fixed;top:max(10px,env(safe-area-inset-top));left:0;right:0;display:flex;justify-content:space-around;pointer-events:none;color:#e8e2d0;font:15px "Roboto Condensed",system-ui,sans-serif;text-shadow:0 0 5px #000}`

export async function start(page, gfx) {
  const game = page.game
  const world = game.world
  const renderer = page.renderer
  const wait = () => renderer.device.queue.onSubmittedWorkDone()
  const query = new URLSearchParams(location.search)
  document.head.append($('style', { textContent: CSS }))
  page.ui.titleScreen.classList.add('hide')
  page.ui.hud.classList.add('hide')
  game.save.safe = 1
  game.save.asleep = 0
  game.paused = false
  game.lampOn = false
  game.walkers.look = () => {}
  renderer.tier.auto = 0
  renderer.tier.scale = renderer.scale
  // the biggest plain room near where he wakes
  let home = null
  const [homeX, homeY, homeZ] = starts()[0]
  for (const offset of [0, 1, -1].flatMap(x => [0, 1].map(z => [homeX + x, homeY, z]))) {
    for (const room of layout(...offset).rooms) {
      if (room.height === 1 && Math.min(room.width, room.depth) >= 2 && room.width * room.depth <= 24 &&
        !['corridor', 'ladder', 'cryo', 'pool', 'planetarium', 'drift', 'lift'].includes(room.type) && !room.odd &&
        (!home || room.width * room.depth > home.width * home.depth))
      {
        home = room
      }
    }
  }
  const names = Object.keys(PROPS).filter(value => !NOT.includes(value)).sort()
  const versions = kind => [...Object.keys(LEVEL), ...Object.keys(BEFORE[kind] || {})]
  const label = v => LEVEL[v]?.[0] || v
  const state = { kind: names.includes(query.get('m')) ? query.get('m') : 'shelf', a: query.get('a') || 'full',
    b: query.get('b') || 'simplest', turn: .5, up: 0, far: 3.4, spin: true }
  let last = null
  let tris = {}
  let busy = false
  // one piece, the same dice every time, so only the version differs
  const piece = (site, kind, version, seed) => {
    const keep = [site.dice, site.geo.dice, site.geo.low]
    site.dice = site.geo.dice = diceFor('model', seed)
    site.geo.low = LEVEL[version]?.[1] ?? 0
    const firstIndex = site.geo.indexCount
    const stack = site.geo.stack.length
    try {
      ;(LEVEL[version] ? PROPS[kind] : BEFORE[kind][version])(site, ...({ reactor: [.8], engine: [4, 1] }[kind] || []))
    } catch (error) {
      state.err = `${kind}: ${error.message}`
      while (site.geo.stack.length > stack) site.geo.pop()
    }
    ;[site.dice, site.geo.dice, site.geo.low] = keep
    return (site.geo.indexCount - firstIndex) / 3
  }
  const put = show => { // the room again, with other things in it
    const room = buildRoom({ ...home, show, nest: 0, den: 0, wet: 0 }, .2, true, 1)
    room.live = world.live(home.id)
    world.finished = world.finished.filter(room => room.id !== home.id)
    world.remove(home.id)
    room.balls = []
    room.hatches = []
    world.install(room)
    return room
  }
  const pair = again => {
    state.err = ''
    tris = {}
    let wide = 0
    let high = 0
    let deep = 0
    put((site, { width, depth }) =>
      [[-1, state.a], [1, state.b]].forEach(([side, v], i) => {
        const long = width >= depth
        const innerOffset = (state.gap || 1.35) * side
        const vertexStart = site.geo.vertexCount
        site.geo.push().move(width / 2 + (long ? innerOffset : 0), 0, depth / 2 + (long ? 0 : -innerOffset))
        if (!long) site.geo.rotY(Math.PI / 2)
        site.geo.push().rotY(state.turned || 0)
        tris[i] = piece(site, state.kind, v, 3)
        site.geo.pop()
        site.geo.pop()
        const pos = site.geo.pos
        const x = long ? 0 : 2
        const offset = long ? depth / 2 : width / 2
        const edge = long ? width / 2 + innerOffset : depth / 2 - innerOffset
        for (let firstVertex = vertexStart; firstVertex < site.geo.vertexCount; firstVertex++) {
          wide = Math.max(wide, Math.abs(pos[firstVertex * 3 + x] - edge))
          deep = Math.max(deep, pos[firstVertex * 3 + 2 - x] - offset)
          high = Math.max(high, pos[firstVertex * 3 + 1])
        }
      })
    )
    // side by side, as far apart as they are wide
    const gap = Math.max(.45, Math.min(3.2, wide + .2))
    if (!again && Math.abs(gap - (state.gap || 1.35)) > .04) {
      state.gap = gap
      return pair(true)
    }
    state.wide = gap * 2.1
    state.high = high
    state.deep = deep
    tag()
  }
  const mid = () => {
    const room = world.rooms.get(home.id)
    return [room.origin[0] + room.size[0] / 2, room.origin[1], room.origin[2] + room.size[2] / 2]
  }
  // the panel covers the lower part of the picture: what is looked at belongs in the middle of the rest, all of it
  const free = () => 1 - Math.min(.7, box.offsetHeight / innerHeight)
  const tan = () => Math.tan(renderer.camera.fov * Math.PI / 360)
  const fit = () => {
    const now = tan()
    state.up = 0
    state.far = Math.max(1.2, Math.min(9, state.deep * .8 + .2 +
      Math.max(state.wide / 2 / (now * innerWidth / innerHeight), state.high * .6 / (now * free()))))
  }
  const look = () => {
    const edge = mid()
    const room = world.rooms.get(home.id)
    const long = room.size[0] >= room.size[2]
    const yaw = state.turn + (long ? 0 : Math.PI / 2)
    const lim = i => room.size[i] / 2 - .5
    const x = Math.max(-lim(0), Math.min(lim(0), Math.sin(yaw) * state.far))
    const z = Math.max(-lim(2), Math.min(lim(2), Math.cos(yaw) * state.far))
    game.player.pos = [edge[0] + x, edge[1], edge[2] + z]
    game.player.velocity = [0, 0, 0]
    game.player.yaw = yaw
    game.player.pitch = Math.max(-1.3, Math.min(1.2, state.up +
      (state.aim ??
        Math.atan2(state.high / 2 - game.player.height, Math.hypot(x, z)) - Math.atan((1 - free()) * tan()))))
  }
  const step = dt => {
    game.fade = game.fadeTo = 0
    game.paused = false
    page.frame(dt)
  }
  const loop = now => {
    requestAnimationFrame(loop)
    if (busy || document.hidden) return
    const dt = Math.min(.05, (now - (last || now)) / 1000 || .016)
    last = now
    if (state.spin) state.turn = Math.sin(now / 5200) * .75
    look()
    step(dt)
  }

  // ---- what it costs
  const PER_FIELD = 30
  const field = v => (site, { width: fullWidth, depth }) => {
    if (!v) return
    const width = Math.max(2, Math.round(Math.sqrt(PER_FIELD * fullWidth / depth)))
    const count = Math.ceil(PER_FIELD / width)
    let pieces = 0
    for (let z = 0; z < count; z++) {
      for (let x = 0; x < width && pieces < PER_FIELD; x++, pieces++) {
        site.geo.push().move(fullWidth * (x + .5) / width, 0, .3 + (depth - .6) * (z + .5) / count)
        piece(site, state.kind, v, 3)
        site.geo.pop()
      }
    }
  }
  const time = async count => {
    const times = []
    for (let i = 0; i < count; i++) {
      await wait()
      const now = performance.now()
      step(.016)
      await wait()
      times.push(performance.now() - now)
    }
    return times.sort((a, b) => a - b)[times.length >> 1]
  }
  const size = scale => {
    renderer.scale = scale
    renderer.resize()
  }
  // by turns, three times over, so that a device that gets warm and slow does so for all of them. Once at full size,
  // once with almost no dots: what is left then is the triangles
  const measure = async () => {
    busy = true
    go.disabled = true
    const full = renderer.scale
    const versions = [null, state.a, state.b]
    const groups = versions.map(() => [[], []])
    const triangles = []
    const far = [state.turn, state.up, state.far]
    Object.assign(state, { turn: 0, up: 0, aim: -.16, far: 99, spin: false })
    try {
      for (let index = 0; index < 3; index++) {
        for (const i of index % 2 ? [2, 1, 0] : [0, 1, 2]) {
          out.textContent = `Measuring, ${index * 3 + (index % 2 ? 2 - i : i) + 1} of 9 ...`
          triangles[i] = put(field(versions[i])).geo?.idx.length / 3 || world.rooms.get(home.id).tris
          look()
          for (let index = 0; index < 14; index++) {
            step(.016)
            if (index % 3 === 0) await wait()
          }
          await new Promise(done => setTimeout(done))
          groups[i][0].push(await time(17))
          size(.08)
          await time(4)
          groups[i][1].push(await time(17))
          size(full)
          await time(2)
        }
      }
      const median = numbers => [...numbers].sort((a, b) => a - b)[1]
      const base = groups[0].map(median)
      const spread = Math.max(...groups.flat().map(numbers => median(numbers.map(v => Math.abs(v - median(numbers))))))
      const row = (name, i) =>
        $('tr', {}, $('td', {}, name),
          ...[Math.round((triangles[i] - triangles[0]) / PER_FIELD).toLocaleString('en'),
            (median(groups[i][0]) - base[0]).toFixed(1), (median(groups[i][1]) - base[1]).toFixed(1)].map(x =>
              $('td', {}, x)
            ))
      state.result = { kind: state.kind, n: PER_FIELD, empty: base,
        from: [state.a, triangles[1] - triangles[0], median(groups[1][0]) - base[0], median(groups[1][1]) - base[1]],
        to: [state.b, triangles[2] - triangles[0], median(groups[2][0]) - base[0], median(groups[2][1]) - base[1]],
        spread }
      out.replaceChildren(
        $('table', {}, $('tr', {}, ...['', 'triangles each', `ms for ${PER_FIELD}`, 'of that, triangles'].map(x =>
          $('th', {}, x)
        )), row('Left: ' + label(state.a), 1), row('Right: ' + label(state.b), 2)),
        $('p', {},
          `The empty room takes ${base[0].toFixed(1)} ms. Differences under ${
            Math.max(.3, spread * 2).toFixed(1)
          } ms mean nothing.`)
      )
    } catch (error) {
      out.textContent = 'It stopped: ' + error.message
    } finally {
      size(full)
      ;[state.turn, state.up, state.far] = far
      delete state.aim
      pair()
      busy = false
      go.disabled = false
    }
  }

  // ---- the page
  const sel = (label, list, v, change) => {
    const side = $('select', { onchange: () => change(side.value) },
      ...list.map(([key, textContent]) => $('option', { value: key, textContent, selected: key === v })))
    return $('label', {}, label, side)
  }
  const out = $('div')
  const go = $('button', { textContent: 'Measure', onclick: measure })
  const box = $('div', { id: 'mod' })
  const tags = $('div', { id: 'tag' })
  const row = $('div', { className: 'r' })
  const tag = () =>
    tags.replaceChildren(
      ...[state.a, state.b].map((v, i) =>
        $('span', {}, `${label(v)}, ${Math.round(tris[i] || 0).toLocaleString('en')} triangles`)
      )
    )
  const again = () => {
    const innerVersions = versions(state.kind)
    if (!innerVersions.includes(state.a)) state.a = 'full'
    if (!innerVersions.includes(state.b)) state.b = 'simplest'
    history.replaceState(null, '',
      '?' + new URLSearchParams({ ...Object.fromEntries(query), m: state.kind, a: state.a, b: state.b }))
    draw()
    pair()
    fit()
    out.textContent = state.err ? 'It cannot stand by itself. ' + state.err : ''
  }
  const draw = () => {
    const list = versions(state.kind).map(v => [v, label(v)])
    const turn = distance => {
      state.kind = names[(names.indexOf(state.kind) + distance + names.length) % names.length]
      again()
    }
    row.replaceChildren($('button', { textContent: '‹', ariaLabel: 'The one before', onclick: () => turn(-1) }),
      sel('Model', names.map(name => [name, name]), state.kind, kind => {
        state.kind = kind
        again()
      }), $('button', { textContent: '›', ariaLabel: 'The next one', onclick: () => turn(1) }),
      sel('Left', list, state.a, v => {
        state.a = v
        again()
      }), sel('Right', list, state.b, v => {
        state.b = v
        again()
      }), $('button', { textContent: 'Turn round', onclick: () => {
        state.turned = ((state.turned || 0) + Math.PI / 2) % 6.2832
        pair()
      } }), $('button', { textContent: 'Lamp', onclick: () => {
        game.lampOn = !game.lampOn
        game.save.lamp = 100
      } }), go)
  }
  box.append(row, out)
  document.body.append(tags, box)
  addEventListener('resize', () => setTimeout(fit, 50))
  const touches = new Map()
  const canvas = document.getElementById('c')
  let pinch = 0
  canvas.onpointerdown = event => {
    touches.set(event.pointerId, [event.clientX, event.clientY])
    state.spin = false
    pinch = 0
  }
  canvas.onpointerup = canvas.onpointercancel = event => {
    touches.delete(event.pointerId)
    pinch = 0
  }
  addEventListener('pointermove', event => {
    const offset = touches.get(event.pointerId)
    if (!offset) return
    if (touches.size === 1) {
      state.turn -= (event.clientX - offset[0]) * .008
      state.up = Math.max(-.9, Math.min(.9, state.up + (event.clientY - offset[1]) * .004))
    }
    touches.set(event.pointerId, [event.clientX, event.clientY])
    if (touches.size === 2) {
      const [fingerA, fingerB] = [...touches.values()]
      const distance = Math.hypot(fingerA[0] - fingerB[0], fingerA[1] - fingerB[1])
      if (pinch) state.far = Math.max(.9, Math.min(9, state.far * pinch / distance))
      pinch = distance
    }
  })
  canvas.addEventListener('wheel', event => {
    state.spin = false
    state.far = Math.max(.9, Math.min(9, state.far * (1 + event.deltaY * .001)))
  }, { passive: true })
  window.models = { state, names, again, measure, piece, get busy() {
    return busy
  }, step: () => {
    look()
    step(.016)
  } }
  // there
  game.goto(home)
  for (let i = 0; i < 300 && !(world.rooms.has(home.id) && world.current?.id === home.id && i > 20); i++) {
    step(.016)
    await new Promise(done => setTimeout(done, 8))
  }
  for (const door of world.doors.values()) {
    if (door.leaf && (door.roomA?.id === home.id || door.roomB?.id === home.id)) door.target = door.opening = 0
  }
  again()
  requestAnimationFrame(loop)
}
