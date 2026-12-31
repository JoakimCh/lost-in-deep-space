// texture-lab.html: every material of the ship and all its variations, in a furnished room, in the game's own light and
// dirt. One switch goes between the present way of painting surfaces and a proposal (systems.js), in the same picture
// and from the same spot, and both can be timed on this very device (measure.js).
import { doorsOf, layout, panesOf } from '../ship/layout.js'
import { moodOf, starts } from '../ship/plan.js'
import { CATALOGUE } from './catalogue.js'
import { SYSTEMS, dressers, memory } from './systems.js'
import { put } from './room.js'
import { alone, compare } from './measure.js'

const CONDITIONS = { kept: 'Kept clean', worn: 'Worn', green: 'Overgrown', foul: 'Foul' }
const LININGS = { '': 'As built', metal: 'Painted plates', plated: 'Steel sheets', moulded: 'White shells',
  tiled: 'Tiles', poured: 'Concrete', papered: 'Wallpaper', boards: 'Boards', panelled: 'Wood panels',
  slats: 'Wood slats' }
const ROOMS = { '': 'Demo room', corridor: 'Corridor', quarters: 'Cabin', kitchen: 'Kitchen', mess: 'Mess hall',
  washroom: 'Washroom', workshop: 'Workshop', engine: 'Engine room', storage: 'Store', lab: 'Laboratory',
  garden: 'Garden' }
const VIEWS = { samples: 'Samples', wall: 'Wall', floor: 'Floor', room: 'Whole room' }
// what is always timed in the same way, to compare one build of the game with another: [room, view]
const STANDARD = [['', 'samples'], ['', 'wall'], ['', 'floor'], ['', 'room'], ['corridor', 'room'], ['kitchen', 'room'],
  ['workshop', 'room']]
const PLACES = { walls: 'Walls', floor: 'Floor', ceiling: 'Ceiling' }

const CSS = `
  body { overflow: hidden }
  #c { touch-action: none }
  #lab, #lab-switch { color: #e8e2d0; font: 15px/1.4 "Roboto Condensed", system-ui, sans-serif }
  #lab { position: fixed; inset: 0 0 0 auto; width: 340px; box-sizing: border-box; overflow: auto; padding: 14px;
    background: rgba(5, 6, 5, .88); touch-action: pan-y }
  #lab h2 { font-size: 13px; font-weight: 400; color: #b5b1a2; margin: 16px 0 6px }
  #lab h2:first-child { margin-top: 0 }
  #lab p { margin: 6px 0 0; color: #b5b1a2; font-size: 13px }
  #lab .row { display: flex; flex-wrap: wrap; gap: 6px }
  #lab select, #lab button, #lab-switch button { font: inherit; color: #e8e2d0; background: #141713;
    border: 1px solid #5d6153; padding: 7px 10px; min-height: 38px }
  #lab select { width: 100% }
  #lab button:disabled { opacity: .5 }
  #lab button[aria-pressed=true], #lab-switch button[aria-pressed=true] { background: #e8e2d0; color: #141713 }
  #lab button i { display: inline-block; width: 11px; height: 11px; margin-right: 7px; border: 1px solid #5d6153;
    vertical-align: -1px }
  #lab table { border-collapse: collapse; width: 100%; margin-top: 8px; font-variant-numeric: tabular-nums }
  #lab td, #lab th { padding: 3px 0 3px 8px; text-align: right; font-weight: 400; font-size: 13px }
  #lab th { color: #b5b1a2 }
  #lab td:first-child, #lab th:first-child { text-align: left; padding-left: 0 }
  #lab-switch { position: fixed; top: max(10px, env(safe-area-inset-top)); left: 12px; display: flex }
  #lab-switch button { font-size: 16px; min-height: 44px; padding: 8px 16px }
  #lab-switch span { align-self: center; margin-left: 12px; font-size: 13px; text-shadow: 0 0 3px #000 }
  #lab-labels span { position: fixed; transform: translate(-50%, 2px); color: #e8e2d0; pointer-events: none;
    font: 12px "Roboto Condensed", system-ui, sans-serif; text-shadow: 0 0 3px #000, 0 0 3px #000; white-space: nowrap }
  @media (max-width: 760px) {
    #lab { inset: auto 0 0 0; width: auto; height: 46% }
    #lab-switch button { font-size: 14px; padding: 6px 10px }
    #lab-labels, #lab-switch span { display: none }
  }
`

const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props)
  element.append(...children)
  return element
}

// a plain room of a homely size near where he wakes, without windows or fans: what moves draws the eye
function demoRoom() {
  const [homeX, homeY] = starts()[0]
  const rooms = [0, 1, -1].flatMap(x => [0, 1].flatMap(z => layout(homeX + x, homeY, z).rooms)).filter(room =>
    room.height === 1 && Math.min(room.width, room.depth) >= 2 && Math.max(room.width, room.depth) >= 3 && !room.odd &&
    !panesOf(room).length && doorsOf(room).every(door => door.kind === 'door') &&
    !['corridor', 'ladder', 'cryo', 'pool', 'planetarium', 'drift', 'lift', 'stairs', 'station'].includes(room.type)
  )
  // bright: white lamps, which show colours best
  const fault = room => Math.abs(room.width * room.depth - 6) + (moodOf(room) === 'bright' ? 0 : 100)
  const best = rooms.sort((a, b) => fault(a) - fault(b))[0]
  return { ...best, demo: true }
}

export async function start(page) {
  const { game, renderer } = page
  const { world, player } = game
  const query = new URLSearchParams(location.search)
  document.head.append(make('style', { textContent: CSS }))
  page.ui.titleScreen.classList.add('hide')
  page.ui.hud.classList.add('hide')
  game.save.safe = 1
  game.save.asleep = 0
  game.save.lamp = 100
  game.paused = false
  game.lampOn = false
  game.walkers.look = () => {}
  renderer.tier.auto = 0
  const box = make('div', { id: 'lab' }, 'Making the other system ready ...')
  const labels = make('div', { id: 'lab-labels' })
  const switches = make('div', { id: 'lab-switch' })
  document.body.append(labels, switches, box)
  const pick = (key, list, usual) => list.includes(query.get(key)) ? query.get(key) : usual
  const state = {
    system: pick('system', Object.keys(SYSTEMS), 'now'),
    material: pick('m', Object.keys(CATALOGUE), 'PANEL'),
    look: 0,
    cond: pick('cond', Object.keys(CONDITIONS), 'worn'),
    lining: pick('walls', Object.keys(LININGS), 'metal'),
    place: '',
    view: 'samples',
    on: new Set()
  }
  let spots = []
  let busy = false
  let room = null
  const systems = dressers(renderer)
  // false: it could not be made, and the page says why
  const have = async key => {
    try {
      await systems.need(key, part => box.textContent = `Baking the other system, ${Math.round(part * 100)}%`)
      return true
    } catch (error) {
      box.textContent = `The other system could not be made: ${error.message}`
      state.system = 'now'
      return false
    }
  }

  // ---- standing somewhere and looking round
  const loaded = () => world.rooms.get(room.id)
  const spot = (along, across, yaw, pitch) => { // counted as in room.js: along the longer side, and away from the board
    const { origin, size } = loaded()
    const long = size[0] >= size[2]
    player.pos = long
      ? [origin[0] + size[0] * along, origin[1], origin[2] + across]
      : [origin[0] + across, origin[1], origin[2] + size[2] * (1 - along)]
    player.yaw = yaw + (long ? 0 : Math.PI / 2)
    player.pitch = pitch
  }
  const across = () => Math.min(loaded().size[0], loaded().size[2])
  const VIEW = {
    samples: () => spot(.5, Math.min(across() - .8, 4.6), 0, -.12),
    wall: () => spot(.8, 1.9, 0, 0),
    floor: () => spot(.5, across() * .7, 0, -.85),
    room: () => spot(.86, across() - .7, .75, -.1)
  }
  const look = view => {
    state.view = view
    VIEW[view]()
  }
  const keys = new Set()
  const move = (forward, side) => {
    const { origin, size, thick } = loaded()
    const [sine, cosine] = [Math.sin(player.yaw), Math.cos(player.yaw)]
    const held = (value, i) => Math.max(origin[i] + thick + .25, Math.min(origin[i] + size[i] - thick - .25, value))
    player.pos = [held(player.pos[0] - sine * forward + cosine * side, 0), origin[1],
      held(player.pos[2] - cosine * forward - sine * side, 2)]
  }
  const step = dt => {
    game.fade = game.fadeTo = 0
    game.paused = false
    const at = player.pos
    player.velocity = [0, 0, 0]
    page.frame(dt)
    player.pos = at // furniture does not push him aside here
  }
  const name = () => {
    const { projectionMatrix, matrixWorldInverse } = renderer.camera
    const through = ({ elements }, point) =>
      [0, 1, 2, 3].map(i => point.reduce((sum, value, column) => sum + elements[column * 4 + i] * value, 0))
    const { origin } = renderer
    spots.forEach(({ at }, i) => {
      const [x, y, , ahead] = through(projectionMatrix,
        through(matrixWorldInverse, [at[0] - origin[0], at[1] - origin[1], at[2] - origin[2], 1]))
      const { style } = labels.children[i]
      style.display = ahead > .3 ? '' : 'none'
      style.left = `${(x / ahead * .5 + .5) * innerWidth}px`
      style.top = `${(.5 - y / ahead * .5) * innerHeight}px`
    })
  }
  let last = performance.now()
  const loop = now => {
    requestAnimationFrame(loop)
    if (busy || document.hidden) return
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000))
    last = now
    const down = (...names) => names.some(key => keys.has(key)) ? 1 : 0
    const forward = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')
    const side = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
    if (forward || side) move(forward * dt * 2, side * dt * 2)
    step(dt)
    name()
  }

  // ---- what is in the room
  const build = sheet => {
    spots = put(world, room, state, sheet)
    labels.replaceChildren(...spots.map(({ name }) => make('span', { textContent: name })))
  }
  const enter = async kind => {
    const found = kind ? await page.find(kind, [0, 0, 0]) : demoRoom()
    if (found) {
      room = found
      state.place = kind
      world.current = null
      game.goto(room, undefined, true)
      for (let i = 0; i < 400 && !(world.rooms.has(room.id) && world.current?.id === room.id && i > 20); i++) {
        step(.016)
        await new Promise(done => setTimeout(done, 8))
      }
      for (const door of world.doors.values()) {
        if (door.leaf && (door.roomA?.id === room.id || door.roomB?.id === room.id)) door.target = door.opening = 0
      }
      build()
      look(kind ? 'room' : 'samples')
    }
  }
  const go = async kind => {
    busy = true
    await enter(kind)
    busy = false
    draw()
  }
  const change = more => {
    Object.assign(state, more)
    build()
    draw()
  }
  const flick = async key => {
    if (busy) return
    busy = true
    const made = await have(key)
    busy = false
    if (!made) return
    state.system = key
    systems.use(key)
    draw()
  }

  // ---- what it costs
  const result = make('div')
  const table = (head, rows) =>
    make('table', {}, make('tr', {}, ...head.map(textContent => make('th', { textContent }))), ...rows.map(row =>
      make('tr', {}, ...row.map(textContent => make('td', { textContent })))
    ))
  // a question mark: the rounds differ too much among themselves to be sure
  const signed = ({ more, sure }) => `${more > 0 ? '+' : ''}${more.toFixed(2)}${sure ? '' : ' ?'}`
  const measuring = async work => {
    if (busy) return
    busy = true
    draw()
    try {
      await work()
    } catch (error) {
      result.textContent = `It stopped: ${error.message}`
    } finally {
      systems.use(state.system)
      busy = false
      draw()
    }
  }
  const thisView = () =>
    measuring(async () => {
      result.textContent = 'Measuring this view ...'
      await systems.need('laid')
      const control = await compare(renderer, systems.use, 'now', 'now')
      const both = await compare(renderer, systems.use, 'now', 'laid')
      state.result = { control, both }
      result.replaceChildren(
        table(['', 'ms a picture', 'more'], [
          [SYSTEMS.now.name, both.first.toFixed(2), ''],
          ['New', both.second.toFixed(2), signed(both)],
          ['Current against itself', control.second.toFixed(2), signed(control)]
        ]),
        make('p', {
          textContent: `Rounds differ by ${
            both.noise.toFixed(2)
          } ms. The last line shows what luck alone does: believe nothing smaller. A question mark: not sure.`
        })
      )
    })
  const settle = async () => {
    for (let i = 0; i < 14; i++) {
      step(.016)
      if (i % 3 === 0) await renderer.device.queue.onSubmittedWorkDone()
    }
    await Promise.all([...renderer.wait])
  }
  const everything = () =>
    measuring(async () => {
      const kept = { material: state.material, look: state.look }
      const was = { pos: player.pos, yaw: player.yaw, pitch: player.pitch }
      const rows = state.rows = []
      await systems.need('laid')
      try {
        for (const material of Object.keys(CATALOGUE).filter(key => key !== 'POSTER')) {
          Object.assign(state, { material,
            look: CATALOGUE[material].looks.length > 1 && !CATALOGUE[material].baked ? 1 : 0 })
          systems.use('now')
          build(true)
          spot(.5, across() / 2 + 1.5, 0, 0)
          await settle()
          const found = await compare(renderer, systems.use, 'now', 'laid', 7)
          rows.push({ material, ...found })
          result.replaceChildren(
            table(['Fills the view', 'current', 'new', 'more'], rows.map(
              row => [CATALOGUE[row.material].words.split(',')[0], row.first.toFixed(2), row.second.toFixed(2),
                signed(row)]
            ))
          )
        }
        const gaps = rows.map(row => row.more).sort((a, b) => a - b)
        result.append(
          make('p', {
            textContent: `Half of them take at least ${
              gaps[gaps.length >> 1].toFixed(2)
            } ms more. A question mark: the rounds differ too much to be sure of that line.`
          })
        )
      } finally {
        Object.assign(state, kept)
        Object.assign(player, was)
        systems.use(state.system)
        build()
      }
    })

  // Every time the same views, with the clock standing still, painted the way that is switched on
  const standard = () =>
    measuring(async () => {
      const rows = state.standard = []
      Object.assign(state, { material: 'PANEL', look: 0, cond: 'worn', lining: 'metal', on: new Set() })
      game.lampOn = false
      for (const [kind, view] of STANDARD) {
        if (state.place !== kind || !rows.length) await enter(kind)
        look(view)
        await settle()
        renderer.time = 500
        game.elapsed = 300
        step(.0001)
        rows.push({ name: `${ROOMS[kind]}, ${VIEWS[view].toLowerCase()}`, ...await alone(renderer) })
        const sum = rows.reduce((total, { ms }) => total + ms, 0)
        result.replaceChildren(
          table(['', 'ms a picture', '±'], [
            ...rows.map(({ name, ms, noise }) => [name, ms.toFixed(2), noise.toFixed(2)]),
            ['All together', sum.toFixed(2), '']
          ])
        )
      }
    })

  // ---- the page
  const button = (textContent, onclick, pressed, tint) => {
    const element = make('button', { onclick, disabled: busy })
    if (tint) {
      const shade = tint.map(value => Math.round(Math.min(1, value * .55) * 255)).join()
      element.append(make('i', { style: `background: rgb(${shade})` }))
    }
    element.append(textContent)
    if (pressed !== undefined) element.setAttribute('aria-pressed', pressed)
    return element
  }
  const select = (label, list, value, onchange) => {
    const element = make('select', { ariaLabel: label, disabled: busy, onchange: () => onchange(element.value) },
      ...Object.entries(list).map(([key, text]) =>
        make('option', { value: key, textContent: text, selected: key === value })
      ))
    return element
  }
  const row = (...children) => make('div', { className: 'row' }, ...children)
  const title = textContent => make('h2', { textContent })
  const note = textContent => make('p', { textContent })
  const names = Object.keys(CATALOGUE)
  const next = distance => {
    if (busy) return
    change({ material: names[(names.indexOf(state.material) + distance + names.length) % names.length], look: 0 })
  }
  function draw() {
    const { looks, baked, on = Object.keys(PLACES) } = CATALOGUE[state.material]
    history.replaceState(null, '', '?' +
      new URLSearchParams({ ...Object.fromEntries(query), system: state.system, m: state.material, cond: state.cond,
        walls: state.lining }))
    switches.replaceChildren(
      ...Object.entries(SYSTEMS).map(([key, { name }]) => button(name, () => flick(key), state.system === key)),
      make('span', { textContent: 'Space: current or new. Q, E: material' })
    )
    const { scrollTop } = box
    box.replaceChildren(
      title(`Material, ${names.indexOf(state.material) + 1} of ${names.length}`),
      select('Material', Object.fromEntries(names.map(key => [key, CATALOGUE[key].words])), state.material,
        material => change({ material, look: 0 })),
      note(state.material === 'POSTER'
        ? 'Pictures from the folder posters/, worn down by the state of the room.'
        : baked
        ? 'Has baked pictures: colour and height, slope and shine, and a close-up on Fine.'
        : 'Drawn by the shader, without baked pictures of its own.'),
      title(`Variations, ${looks.length}`),
      row(
        ...looks.map(([name, tint], i) =>
          button(name, () => change({ look: i }), state.look === i, CATALOGUE[state.material].picture ? null : tint)
        )
      ),
      title('Cover the room with it'),
      on.length
        ? row(...on.map(place =>
          button(PLACES[place], () => {
            const covered = new Set(state.on)
            covered.has(place) ? covered.delete(place) : covered.add(place)
            change({ on: covered })
          }, state.on.has(place))
        ))
        : note('This one only comes on things.'),
      title('Room'),
      select('Room', ROOMS, state.place, go),
      title('State of the room'),
      row(
        ...Object.entries(CONDITIONS).map(([cond, words]) => button(words, () => change({ cond }), state.cond === cond))
      ),
      title('Walls'),
      select('Walls', LININGS, state.lining, lining => change({ lining })),
      title('Look at'),
      row(...Object.entries(VIEWS).map(([view, words]) => button(words, () => look(view))), button('Flashlight', () => {
        game.lampOn = !game.lampOn
        game.save.lamp = 100
        draw()
      }, game.lampOn)),
      title('What it costs'),
      row(button('Measure this view', thisView), button('Measure every material', everything),
        button('Measure the standard views', standard)),
      note(
        `Baked pictures: ${
          Object.entries(systems.made).map(([key, made]) =>
            `${key === 'now' ? 'current' : 'new'} ${Math.round(memory(made))} MB`
          ).join(', ')
        }. Leave the computer alone while it measures.`
      ),
      result,
      title('Keys'),
      note(
        'Space: switch system. Click the picture: look round with the mouse, Escape or a right click lets go of it. W A S D or the wheel: move. Q and E: the material before and after.'
      )
    )
    box.scrollTop = scrollTop
  }

  // ---- fingers, mouse and keys
  const canvas = document.getElementById('c')
  const touches = new Map()
  let pinch = 0
  const turn = (right, down, speed) => {
    player.yaw -= right * speed
    player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch - down * speed))
  }
  const captured = () => document.pointerLockElement === canvas // the browser itself lets go on Escape
  canvas.oncontextmenu = event => event.preventDefault()
  canvas.onpointerdown = event => {
    if (event.button === 2) return document.exitPointerLock()
    if (event.pointerType === 'mouse') {
      document.activeElement?.blur() // or the keys would still go to a list
      // refused right after Escape: until the next click dragging turns too
      if (!captured()) canvas.requestPointerLock()?.catch(() => {})
    }
    touches.set(event.pointerId, [event.clientX, event.clientY])
    pinch = 0
  }
  addEventListener('pointerup', event => touches.delete(event.pointerId))
  addEventListener('pointercancel', event => touches.delete(event.pointerId))
  addEventListener('pointermove', event => {
    if (captured() && !busy) return turn(event.movementX, event.movementY, .0021)
    const from = touches.get(event.pointerId)
    if (!from || busy) return
    if (touches.size === 1) turn(event.clientX - from[0], event.clientY - from[1], .004)
    touches.set(event.pointerId, [event.clientX, event.clientY])
    if (touches.size === 2) {
      const [one, other] = [...touches.values()]
      const distance = Math.hypot(one[0] - other[0], one[1] - other[1])
      if (pinch) move((distance - pinch) * .01, 0)
      pinch = distance
    }
  })
  canvas.addEventListener('wheel', event => {
    if (!busy) move(-event.deltaY * .002, 0)
  }, { passive: true })
  addEventListener('keydown', event => {
    if (event.target.tagName === 'SELECT') return
    if (event.code === 'Space') {
      event.preventDefault()
      const all = Object.keys(SYSTEMS)
      if (!busy && !event.repeat) flick(all[(all.indexOf(state.system) + 1) % all.length])
    } else if (event.code === 'KeyQ') {
      next(-1)
    } else if (event.code === 'KeyE') {
      next(1)
    } else keys.add(event.code)
  })
  addEventListener('keyup', event => keys.delete(event.code))
  addEventListener('blur', () => keys.clear())

  if (await have(state.system)) systems.use(state.system)
  await go('')
  requestAnimationFrame(loop)
  window.textureLab = { state, change, flick, look, go, step, thisView, everything, standard, catalogue: CATALOGUE,
    get busy() {
      return busy
    } }
}
