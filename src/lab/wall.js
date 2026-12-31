// wall-lab.html: one bare wall of any material and nothing else, so it starts at once and nothing gets in the way of
// what one looks at or times. Colour, wear, distance, light, marks and shader are each a value in `state`.
//
// Everything on the panel can be done from outside through window.wallLab, without loading the page again:
//   set({ material: 'TILE', wear: 1, distance: 1.5 })     any of `state`
//   await use('laid')                                     another look (src/looks)
//   await go({ bits: 16 })                                another size of numbers in the shader, 16 or 32
//   await shader('mine', code => code.replace(...))       a changed surface shader, made on the spot, to be used by name.
//                                                         A third word: the look it starts from
//   await measure([{}, { wear: 1 }, { system: 'mine' }])  what each costs, by turns with the first
import { Renderer } from '../render/renderer.js'
import { Gfx, PRESETS } from '../render/gfx.js'
import { picked } from '../render/pick.js'
import { scarMat } from '../render/scar.js'
import { toGeometry } from '../render/shape.js'
import { repeatOf, NEAR } from '../looks/common.js'
import { LOOKS } from '../looks/index.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { COND } from '../ship/plan.js'
import { Quads, stuff, lie, flatOf, barMark, HOLE, BLOW } from '../game/marks.js'
import { Mesh } from '../lib/things.js'
import { diceFor } from '../lib/chance.js'
import { CATALOGUE } from './catalogue.js'
import { dressers, rival } from './systems.js'
import { HELP } from './help.js'
import { compare } from './measure.js'
import { CSS, make, button, select, row, title, note, slider, inPicture } from './panel.js'

const [WIDE, HIGH] = [28, 4.5] // metres. Wide enough to see a picture come back a dozen times
const NAMES = Object.keys(CATALOGUE).filter(name => !['POSTER', 'SIGN'].includes(name))
const REACH = [14, .2] // how far and how near one can look from
const MIDDLE = [0, 1.7] // what one looks at
const DETAIL = ['Ordinary', 'Fine', 'Fine and deep']
const SPOTLESS = { wear: 0, moisture: 0, moss: 0, flesh: false, wetness: 0 } // nothing on board is
const LAMPS = { off: 0, dim: .5, on: 3.2 }
const EXPOSURE = { off: 2.4, dim: 2, on: 1.7 }
const TOOLS = { '': 'None', bullet: 'Bullet', bar: 'Crowbar' }
const QUALITY = { old: 'Old phone or tablet', low: 'Phone', medium: 'Computer', high: 'Fast computer' }

const query = new URLSearchParams(location.search)
const canvas = document.getElementById('c')
document.head.append(make('style', { textContent: CSS }))
const box = make('div', { id: 'lab' }, 'Baking the surfaces ...')
const over = make('canvas', { id: 'lab-over' })
const switches = make('div', { id: 'lab-switch' })
document.body.append(over, switches, box)

const state = { system: 'now', material: 'PANEL', look: 0, tint: null, wear: .5, moisture: .25, moss: .15, flesh: false,
  wetness: 0, spot: 0, flat: false, distance: 5, slant: 0, tilt: 0, lamps: 'on', torch: false, swing: 0, sway: false,
  detail: 1, bits: 32, grid: false, twins: false, tool: '' }
const marks = [] // { at: where on the wall, bar: by the crowbar }
let wall = null
let busy = true
let pointer = null // where on the wall one points
let help = false // the panel shows the help
let stale = false // the panel shows old numbers

const store = { get: key => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
} }

async function open() {
  const mobile = matchMedia('(pointer:coarse)').matches
  const renderer = new Renderer(canvas,
    Gfx.read(query.get('gfx') || store.get('erebos.gfx'), mobile ? 'low' : 'medium'))
  renderer.halves = (query.get('half') ?? picked(store)?.half ?? (mobile ? 1 : 0)) == 1
  // close-ups are always baked, so that each detail can be looked at. The simplest shader has no use for them
  if (!renderer.tier.bare) renderer.tier.close = 512
  await renderer.init((what, part) => box.textContent = `Baking the surfaces, ${Math.round(part * 100)}%`)
  return renderer
}

async function start() {
  const renderer = await open()
  const { camera, flash } = renderer
  const systems = dressers(renderer)
  const both = renderer.device.features.has('shader-f16') // else the graphics chip only knows 32-bit numbers
  state.bits = renderer.half ? 16 : 32
  const scars = new Quads(renderer, scarMat(renderer), 110, 4)
  state.detail = renderer.tier.fine

  // ---- the wall. A place on it: how far across, how far up. Laid flat it is a floor, and up leads away
  const place = ([across, up], out = 0) => state.flat ? [across, out, -up] : [across, up, out]
  const normal = () => place([0, 0], 1)
  const looks = () =>
    CATALOGUE[state.material].looks.filter(([, , variant]) => state.material !== 'WATER' || variant < 131)
  const tint = () => state.tint || looks()[state.look][1]

  function build() {
    const geo = new Geo(diceFor('wall'))
    const { material, wear, moisture, moss, flesh, wetness } = state
    // the shader calls wear dirt and moisture rust, after what they do to steel
    const dirt = Math.round(Math.min(127, wear * 64))
    // below 0 living mat grows instead of moss (looks/common.js). Too near 0 it would not be noticed
    geo.dirt = flesh ? -Math.max(3, dirt) : dirt
    // below .35 a corner stands in water, and is no darker for it
    geo.set(MATERIAL[material], tint(), { variant: looks()[state.look][2], rust: moisture, grow: moss,
      occlusion: wetness ? .34 * (1 - wetness) : 1 })
    if (state.flat) geo.rotX(-Math.PI / 2)
    const piece = (x0, y0, x1, y1, uvs) => geo.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [0, 0, 1], uvs)
    if (CATALOGUE[material].picture) {
      for (let x = -WIDE / 2; x < WIDE / 2; x++) {
        for (let y = 0; y < Math.floor(HIGH); y++) piece(x, y, x + .96, y + .96, [0, 1, 1, 1, 1, 0, 0, 0])
      }
    } else if (material === 'WATER') piece(-2, .3, 2, 4.3, [8, 12, 12, 12, 12, 8, 8, 8])
    else piece(-WIDE / 2, 0, WIDE / 2, HIGH)
    if (wall) {
      renderer.scene.remove(wall)
      wall.geometry.dispose()
    }
    wall = new Mesh(toGeometry(geo.finish()), renderer.surface)
    wall.rest = [state.spot * 37, 0, state.spot * 53]
    renderer.scene.add(wall)
    scar()
  }

  // the same places on every material, each with the mark that belongs there. Some leave none: glass, water, and
  // cloth under the bar
  function scar() {
    const kind = stuff(MATERIAL[state.material])
    let count = 0
    marks.forEach(({ at, bar }, i) => {
      const scale = (bar ? BLOW : HOLE)[kind]
      if (!scale) return
      const mark = bar ? barMark(kind) : kind
      const dice = diceFor('mark', i)
      const [across, up] = lie(normal(), mark, dice)
      scars.put(count++, place(at, .0016), across.map(value => value * scale),
        up.map(value => value * scale * flatOf(mark)), normal(), [mark, dice.random(), 1, 0], tint())
    })
    scars.done(count)
  }

  // ---- light and eye
  const lamps = [0, -5.5, 5.5, -11, 11].map(x => ({ at: x, color: [1, .94, .84], reach: 9 }))
  function light() {
    const inside = [[-WIDE / 2 - 1, -.5, -8], [WIDE / 2 + 1, HIGH + 1, 20]]
    const on = LAMPS[state.lamps]
    const swing = state.sway ? 60 * Math.sin(renderer.time * .7) : state.swing
    renderer.lamps = on
      ? lamps.map(lamp =>
        Object.assign(lamp, {
          pos: [lamp.at + (state.torch ? 0 : swing / 20), state.flat ? 2.4 : HIGH - .2, state.flat ? -1.7 : 2.2],
          brightness: on,
          min: inside[0],
          max: inside[1]
        })
      )
      : []
    renderer.lamps.near = Math.min(renderer.lamps.length, renderer.tier.lamps)
    // amb: what the other walls of a room would throw back
    Object.assign(renderer.env, { exposure: EXPOSURE[state.lamps], amb: .05 * on / 3.2 + .0006, fog: .009,
      sky: [.0015, .002, .003] })
    // it closes down on near things, as in the game (looking.js)
    flash.power = state.torch ? 23 * (.3 + .7 * Math.min(1, Math.max(0, (state.distance - .5) / 4))) : 0
    if (!state.torch) return
    // round the middle of the picture, never nearer than half a metre
    const [x, y, z] = round(swing, -10, Math.max(.5, state.distance))
    const [toX, toY, toZ] = place(MIDDLE)
    flash.pos.set(x, y, z)
    flash.dir.set(toX - x, toY - y, toZ - z).normalize()
  }
  // so far from the middle, turned to the side and up by so many degrees
  function round(side, up, distance) {
    const [turn, lift] = [side, up].map(degrees => degrees * Math.PI / 180)
    const away = Math.cos(lift) * distance
    return place([MIDDLE[0] + Math.sin(turn) * away, MIDDLE[1] + Math.sin(lift) * distance], Math.cos(turn) * away)
  }
  // Laid flat he walks round it, and looks down more or less steeply
  function above() {
    const [turn, lift] = [state.slant, Math.min(88, 50 + state.tilt)].map(degrees => degrees * Math.PI / 180)
    const away = Math.cos(lift) * state.distance
    return place([MIDDLE[0] + Math.sin(turn) * away, MIDDLE[1] - Math.cos(turn) * away],
      Math.sin(lift) * state.distance)
  }
  let middle = [0, 0]
  function stand() {
    camera.position.set(...state.flat ? above() : round(state.slant, state.tilt, state.distance))
    camera.lookAt(...place(MIDDLE))
    // the middle of what the panel leaves free
    const { offsetWidth, offsetHeight } = box
    const beside = offsetWidth < innerWidth
    middle = [beside ? offsetWidth / innerWidth : 0, beside ? 0 : -offsetHeight / innerHeight]
    camera.projectionMatrix.elements.splice(8, 2, ...middle)
  }
  const step = dt => {
    stand()
    light()
    renderer.tier.fine = state.detail
    renderer.render(dt)
  }

  // ---- changing something
  const SHAPED = ['material', 'look', 'tint', 'wear', 'moisture', 'moss', 'flesh', 'wetness', 'spot', 'flat']
  const put = more => {
    if (more.material && more.material !== state.material) {
      more = { look: 0, tint: null, flat: more.material === 'WATER', ...more }
    }
    if ('flat' in more && more.flat !== state.flat) Object.assign(state, { slant: 0, tilt: 0 })
    Object.assign(state, more)
    state.distance = Math.max(REACH[1], Math.min(REACH[0], state.distance))
    // all the way round a floor, but never behind a wall
    state.slant = state.flat ? (state.slant % 360 + 540) % 360 - 180 : Math.max(-80, Math.min(80, state.slant))
    state.tilt = Math.max(-40, Math.min(40, state.tilt))
    systems.use(state.system, state.bits)
    if (SHAPED.some(key => key in more)) build()
  }
  const set = more => {
    put(more)
    draw()
  }
  const working = async work => {
    if (busy) throw new Error('still at something else')
    busy = true
    draw()
    try {
      return await work()
    } finally {
      busy = false
      draw()
    }
  }
  // to another look or size of numbers, at once if it is ready
  const go = async more => {
    const { system, bits } = { ...state, ...more }
    if (!systems.ready(system, bits)) {
      box.textContent = 'Making it ready ...'
      await working(() =>
        systems.need(system, part => box.textContent = `Baking the surfaces, ${Math.round(part * 100)}%`, bits)
      )
    }
    set(more)
  }
  const use = system => go({ system })
  const shader = (key, change, from = 'now') =>
    working(async () => {
      if (key in LOOKS && !LOOKS[key].change) throw new Error(`"${key}" is taken`)
      if (state.system === key) put({ system: 'now' })
      delete systems.made[key]
      LOOKS[key] = { ...LOOKS[from], name: key, change }
      try {
        await systems.need(key, undefined, state.bits)
      } catch (error) {
        delete LOOKS[key]
        throw error
      }
    })
  const hit = (at, bar) => {
    marks.push({ at, bar })
    if (marks.length > scars.max) marks.shift()
    scar()
  }

  // ---- what it costs. Each of the settings by turns with the first, and the first with itself: what luck alone does
  let costs = []
  const measure = (settings, rounds = 12) =>
    working(async () => {
      const kept = { ...state }
      for (const { system, bits } of settings.map(more => ({ ...kept, ...more }))) {
        await systems.need(system, undefined, bits)
      }
      await loading
      const to = more => {
        put({ ...kept, ...more })
        step(.0001)
      }
      try {
        // lamps that were off need a few pictures for their shadows
        for (let i = 0; i < 20; i++) to(settings[i % settings.length])
        const [first, ...others] = settings
        costs = []
        for (const other of [first, ...others]) costs.push(await compare(renderer, to, first, other, rounds))
        return costs
      } finally {
        put(kept)
      }
    })

  // ---- where the picture comes back. Drawn over the page, so it costs the wall nothing
  const paper = over.getContext('2d')
  function repeats() {
    const ratio = devicePixelRatio || 1
    const [width, height] = [Math.round(innerWidth * ratio), Math.round(innerHeight * ratio)]
    if (over.width !== width || over.height !== height) Object.assign(over, { width, height })
    paper.clearRect(0, 0, width, height)
    if (!CATALOGUE[state.material].baked || !state.grid && !(state.twins && pointer)) return
    const every = repeatOf(MATERIAL[state.material])
    const at = (across, up) => {
      const [x, y, ahead] = inPicture(camera, place([across, up]))
      return ahead > .02 ? [x * width, y * height] : null
    }
    paper.lineWidth = 1.5 * ratio
    if (state.grid) {
      paper.strokeStyle = '#ffd84a'
      paper.beginPath()
      // in short pieces: what lies behind him has no place in the picture
      const line = (from, to) => {
        for (let i = 0; i < 40; i++) {
          const [one, other] = [i, i + 1].map(part =>
            at(from[0] + (to[0] - from[0]) * part / 40, from[1] + (to[1] - from[1]) * part / 40)
          )
          if (one && other) {
            paper.moveTo(...one)
            paper.lineTo(...other)
          }
        }
      }
      for (let x = 0; x <= WIDE; x += every) line([x - WIDE / 2, 0], [x - WIDE / 2, HIGH])
      for (let y = 0; y <= HIGH; y += every) line([-WIDE / 2, y], [WIDE / 2, y])
      paper.stroke()
    }
    if (!state.twins || !pointer) return
    paper.strokeStyle = '#ff5fd0'
    const size = every * .09
    for (let x = (pointer[0] + WIDE / 2) % every; x < WIDE; x += every) {
      for (let y = pointer[1] % every; y < HIGH; y += every) {
        const middle = at(x - WIDE / 2, y)
        const edge = at(x - WIDE / 2, y + size)
        if (!middle || !edge) continue
        paper.beginPath()
        paper.arc(...middle, Math.max(4 * ratio, Math.hypot(edge[0] - middle[0], edge[1] - middle[1])), 0, 7)
        paper.stroke()
      }
    }
  }

  // ---- the page
  const choose = (list, key) =>
    // state[key] is one of the list
    row(...Object.entries(list).map(([value, words]) => {
      const right = typeof state[key] === 'number' ? +value : value
      return button(words, () => set({ [key]: right }), state[key] === right)
    }))
  const toggle = (words, key) => button(words, () => set({ [key]: !state[key] }), state[key])
  const drag = (words, key, to) => slider(words, state[key], [0, to], value => put({ [key]: value }))
  const angle = (words, key, most) =>
    slider(words, state[key], [-most, most], value => put({ [key]: value }), value => `${Math.round(value)}°`)
  // Where something new is drawn as one comes nearer. The picture is at its sharpest where one dot of it fills one of
  // the screen
  const steps = () => {
    const { baked } = CATALOGUE[state.material]
    if (!baked) return []
    // of the screen, for a metre seen from a metre
    const dots = renderer.size[1] / 2 / Math.tan(camera.fov * Math.PI / 360)
    const list = [[dots * repeatOf(MATERIAL[state.material]) / renderer.tier.tex, 'sharpest']]
    if (state.detail > 0) list.push([NEAR.begin, 'scratches begin'], [NEAR.full, 'scratches in full'])
    if (state.detail > 1) list.push([NEAR.relief, 'relief'])
    return list.filter(([metres]) => metres < REACH[0] && metres > REACH[1]).sort((near, far) => far[0] - near[0])
  }
  // even steps on the slider are even shares of the way: from 14 to 7 m is as far as from 1 to .5
  const share = metres => Math.log(metres / REACH[0]) / Math.log(REACH[1] / REACH[0])
  const metresAt = value => REACH[0] * (REACH[1] / REACH[0]) ** value
  const closeness = () => {
    const list = steps()
    const show = value => {
      const metres = metresAt(value)
      const words = list.findLast(([from]) => metres <= from)?.[1]
      return `${metres.toFixed(metres < 1 ? 2 : 1)} m${words ? `, ${words}` : ''}`
    }
    return [
      slider('Closeness', share(state.distance), [0, 1], value => put({ distance: metresAt(value) }), show),
      make('div', { className: 'ticks' },
        ...list.map(([metres]) => make('i', { style: `left: ${share(metres) * 100}%` }))),
      row(button('Whole wall', () => set({ distance: REACH[0] })),
        ...list.map(([metres, words]) =>
          button(`${metres.toFixed(1)} m: ${words}`, () => set({ distance: metres * .98 }))
        ))
    ]
  }
  // Quality is only decided at the start. Everything else is as it was when the page comes back
  const again = gfx => {
    const { detail, ...kept } = state
    if (LOOKS[kept.system].change) kept.system = 'now'
    sessionStorage.setItem('wall-lab', JSON.stringify({ kept, marks }))
    location.search = new URLSearchParams({ gfx })
  }
  const next = distance =>
    set({ material: NAMES[(NAMES.indexOf(state.material) + distance + NAMES.length) % NAMES.length] })
  // the same scale as the small squares on the buttons
  const hex = colour =>
    '#' + colour.map(value => Math.round(Math.min(1, value * .55) * 255).toString(16).padStart(2, '0')).join('')
  const ownColour = () => {
    const input = make('input', { type: 'color', value: hex(tint()), ariaLabel: 'Colour',
      oninput: () => put({ tint: [1, 3, 5].map(i => Number.parseInt(input.value.slice(i, i + 2), 16) / 255 / .55) }) })
    return input
  }
  const condition = ({ grime, rust, grow, flesh }) => ({ wear: grime, moisture: Math.min(1, rust * .5),
    moss: Math.min(1, grow * .5), flesh: !!flesh, wetness: 0 })

  function draw() {
    stale = false
    switches.replaceChildren(
      ...Object.entries(LOOKS).map(([key, { name }]) => button(name, () => use(key), state.system === key)),
      make('span', { textContent: 'Space: the next one. Q, E: material' })
    )
    if (busy) {
      for (const element of document.querySelectorAll('#lab button, #lab select, #lab input')) element.disabled = true
      return
    }
    const { scrollTop } = box
    box.replaceChildren(tabs(), ...help ? explained() : controls())
    box.scrollTop = scrollTop
  }
  const tabs = () => {
    const tab = (words, which) =>
      button(words, () => {
        help = which
        draw()
        box.scrollTop = 0
      }, help === which)
    return row(tab('Wall', false), tab('Help', true))
  }
  const explained = () =>
    HELP.flatMap((
      [words, text, examples]
    ) => [title(words), note(text), row(...Object.entries(examples).map(([name, more]) =>
      button(name, () =>
        set(more), Object.entries(more).every(([key, value]) => state[key] === value))
    ))])
  const controls = () => {
    const { words, baked } = CATALOGUE[state.material]
    const every = baked && repeatOf(MATERIAL[state.material])
    return [
      title(`Material, ${NAMES.indexOf(state.material) + 1} of ${NAMES.length}: ${words}`),
      select('Material', Object.fromEntries(NAMES.map(key => [key, CATALOGUE[key].words])), state.material,
        material => set({ material })),
      title('Colour and variation'),
      row(
        ...looks().map(([name, colour], look) =>
          button(name, () => set({ look, tint: null }), !state.tint && state.look === look, colour)
        ),
        ownColour()
      ),
      title('State of the place'),
      row(
        button('Spotless', () => set(SPOTLESS)),
        ...Object.entries({ kept: 'Kept clean', worn: 'Worn', green: 'Overgrown', foul: 'Foul' }).map(([key, name]) =>
          button(name, () => set(condition(COND[key])))
        )
      ),
      drag('Wear', 'wear', 1.7),
      drag('Moisture', 'moisture', 1),
      drag(state.flesh ? 'Living mat' : 'Moss', 'moss', 1),
      row(button('Moss', () => set({ flesh: false }), !state.flesh),
        button('Living mat', () => set({ flesh: true }), state.flesh)),
      drag('Wetness', 'wetness', 1),
      row(button('Another spot in the ship', () => set({ spot: state.spot + 1 }))),
      note('How it all works stands under Help.'),
      title('Camera'),
      ...closeness(),
      angle(state.flat ? 'Walked round it' : 'Turned to the side', 'slant', state.flat ? 180 : 80),
      angle(state.flat ? 'Steeper or flatter' : 'Turned up or down', 'tilt', 40),
      row(toggle('Lay it flat', 'flat')),
      title('Detail'),
      renderer.tier.bare ? note('This quality has only the simplest surfaces.') : choose(DETAIL, 'detail'),
      select('Quality', Object.fromEntries(Object.keys(PRESETS).map(key => [key, QUALITY[key]])), renderer.gfx.base,
        again),
      ...both
        ? [
          row(button('32-bit numbers', () => go({ bits: 32 }), state.bits === 32),
            button('16-bit numbers', () => go({ bits: 16 }), state.bits === 16)),
          note('How exactly the shader counts colours and patterns. Phones use 16 bits, which is faster there.')
        ]
        : [note('This graphics chip only knows 32-bit numbers.')],
      note('Another quality loads the page again, but keeps what you have set.'),
      title('Light'),
      choose({ on: 'Ceiling light on', dim: 'Dim', off: 'Off' }, 'lamps'),
      row(toggle('Flashlight', 'torch'), toggle('Swings by itself', 'sway')),
      angle(state.torch ? 'Flashlight to the side' : 'Ceiling light to the side', 'swing', 80),
      note('From the side, relief shows best.'),
      title('Where the picture repeats'),
      row(toggle('Grid', 'grid'), toggle('Same spot in each', 'twins')),
      note(every
        ? `Every ${every.toFixed(2)} m, ${
          Math.floor(WIDE / every)
        } times along this wall. The second one marks what you point at in every repeat.`
        : 'Drawn by the shader: it has no picture that comes back.'),
      title('Marks'),
      choose(TOOLS, 'tool'),
      row(
        button('A row of both', () => {
          for (let i = 0; i < 3; i++) {
            hit([MIDDLE[0] - .3 + i * .3, MIDDLE[1] + .13], false)
            hit([MIDDLE[0] - .3 + i * .3, MIDDLE[1] - .13], true)
          }
        }),
        button('Take them away', () => {
          marks.length = 0
          scar()
        })
      ),
      note(
        'Pick one and click the wall. They stay when you change the material. Glass and water take none, cloth only bullets.'
      ),
      title('What it costs'),
      row(
        button(`Current against ${LOOKS[rival(state.system)].name}`,
          () => measure([{ system: 'now' }, { system: rival(state.system) }])),
        ...both ? [button('32 against 16 bits', () => measure([{ bits: 32 }, { bits: 16 }]))] : [],
        button('Spotless against this state', () => measure([SPOTLESS, {}]))
      ),
      ...costs.length
        ? [note(costs.map(({ first, second, more, sure }, i) =>
          i
            ? `Second: ${second.toFixed(2)} ms, ${more > 0 ? '+' : ''}${more.toFixed(2)}${sure ? '' : ', not sure'}.`
            : `First: ${first.toFixed(2)} ms, against itself ${more.toFixed(2)}.`
        ).join(' '))]
        : [],
      title('Keys'),
      note('Wheel or two fingers: closeness. Drag: turn. Space: the next look. Q and E: material.'),
      make('p', {}, make('a', { href: './texture-lab.html', textContent: 'The lab with furnished rooms' }))
    ]
  }

  // ---- fingers, mouse and keys. The sliders follow them, once in every picture at most (stale)
  // Where on the wall a spot of the picture lies, or null
  const under = ({ clientX, clientY }) => {
    const { elements } = camera.matrixWorld
    const high = Math.tan(camera.fov * Math.PI / 360)
    const across = (clientX / innerWidth * 2 - 1 + middle[0]) * high * camera.aspect
    const up = (1 - clientY / innerHeight * 2 + middle[1]) * high
    const way = [0, 1, 2].map(i => elements[i] * across + elements[4 + i] * up - elements[8 + i])
    const axis = state.flat ? 1 : 2
    const far = -elements[12 + axis] / way[axis]
    if (!(far > 0)) return null
    const [x, y, z] = way.map((value, i) => elements[12 + i] + value * far)
    const at = [x, state.flat ? -z : y]
    return Math.abs(x) <= WIDE / 2 && at[1] >= 0 && at[1] <= HIGH ? at : null
  }
  const touches = new Map()
  let moved = 0
  let pinch = 0
  canvas.onpointerdown = event => {
    document.activeElement?.blur()
    canvas.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, [event.clientX, event.clientY])
    moved = pinch = 0
  }
  canvas.onpointermove = event => {
    pointer = under(event)
    const from = touches.get(event.pointerId)
    if (!from || busy) return
    const [right, down] = [event.clientX - from[0], event.clientY - from[1]]
    touches.set(event.pointerId, [event.clientX, event.clientY])
    moved += Math.abs(right) + Math.abs(down)
    if (touches.size === 1) {
      put({ slant: state.slant - right * .2, tilt: state.tilt + down * .2 })
      stale = true
    } else if (touches.size === 2) {
      const [one, other] = [...touches.values()]
      const apart = Math.hypot(one[0] - other[0], one[1] - other[1])
      if (pinch) put({ distance: state.distance * pinch / apart })
      stale = true
      pinch = apart
    }
  }
  canvas.onpointerup = event => {
    touches.delete(event.pointerId)
    const at = under(event)
    if (moved > 6 || busy || !at) return
    pointer = at
    if (state.tool) hit(at, state.tool === 'bar')
  }
  canvas.onpointercancel = event => touches.delete(event.pointerId)
  canvas.addEventListener('wheel', event => {
    if (busy) return
    put({ distance: state.distance * Math.exp(event.deltaY * .0012) })
    stale = true
  }, { passive: true })
  addEventListener('keydown', event => {
    if (busy || ['SELECT', 'INPUT'].includes(event.target.tagName)) return
    if (event.repeat) return
    const all = Object.keys(LOOKS)
    if (event.code === 'Space') {
      event.preventDefault()
      use(all[(all.indexOf(state.system) + 1) % all.length])
    } else if (event.code === 'KeyQ') next(-1)
    else if (event.code === 'KeyE') next(1)
  })
  addEventListener('resize', () => renderer.resize())

  let last = performance.now()
  const loop = now => {
    requestAnimationFrame(loop)
    const dt = Math.min(.05, Math.max(.001, (now - last) / 1000))
    last = now
    if (busy || document.hidden) return
    step(dt)
    if (stale) draw()
    repeats()
  }
  const { kept, marks: before } = JSON.parse(sessionStorage.getItem('wall-lab') || '{}')
  sessionStorage.removeItem('wall-lab')
  marks.push(...before || [])
  build()
  busy = false
  if (kept) await go(kept)
  draw()
  const loading = systems.all(both ? [state.bits, 48 - state.bits] : undefined).catch(error => console.error(error))
  window.wallLab = { state, set, use, go, shader, measure, hit, renderer, get busy() {
    return busy
  } }
  requestAnimationFrame(loop)
}

start().catch(error => {
  console.error(error)
  box.textContent = `This page could not start: ${error.message}. It needs WebGPU.`
})
