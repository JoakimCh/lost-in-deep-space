// material-lab.html: a clean room for making materials, outside the game. One of them on a plate or a ball, drawn from
// a baked picture or worked out by the shader for every dot, under a lamp one can drag about.
// What a material consists of: materials/metal.js. What all can share: effects/. How it gets into a shader: paint.js.
//
// Everything can be done from outside through window.materialLab: set({ dull: .2, way: 'live' }), await measure()
import { openDevice } from '../lib/gpu.js'
import { clamp } from '../lib/numbers.js'
import { compare } from '../lab/measure.js'
import { CSS, make, button, row, title, note, slider } from '../lab/panel.js'
import { METAL } from './materials/metal.js'
import { PAINT } from './materials/paint.js'
import { NOISES } from './noise.js'
import { slidersOf } from './paint.js'
import { OPENING, PLATE, Stage, WAYS } from './stage.js'

const MATERIALS = { metal: METAL, paint: PAINT }
const REACH = [8, .25] // how far and how near one can look from, in metres
const OWN = `
  #lab-halves { position: fixed; top: 0; bottom: 0; width: 1px; background: #e8e2d0; opacity: .5; pointer-events: none }
  #lab-halves span { position: absolute; bottom: 14px; white-space: nowrap; color: #e8e2d0; pointer-events: none;
    font: 14px "Roboto Condensed", system-ui, sans-serif }
  #lab-halves span:first-child { right: 10px }
  #lab-halves span:last-child { left: 10px }
  @media (max-width: 760px) { #lab-halves { bottom: 46% } }
`

const canvas = document.getElementById('c')
document.head.append(make('style', { textContent: CSS + OWN }))
const box = make('div', { id: 'lab' }, 'Making the material ...')
const switches = make('div', { id: 'lab-switch' })
const halves = make('div', { id: 'lab-halves' }, ...Object.values(WAYS).map(words => make('span', {}, words)))
document.body.append(halves, switches, box)

// way: one of WAYS, or both for half and half. side, up: where the lamp is, turned and lifted in degrees. slant, tilt:
// the same for him who looks. x, y: what he looks at, in metres from the middle
const state = { material: 'metal', noise: 'lumps', way: 'baked', shape: 'plate', distance: 2, slant: 0, tilt: 8, x: 0,
  y: 0, side: -20, up: 25, lamp: 2, room: 1, age: 0, round: false, drags: 'view' }
// what every material is set to, and how much there is of each effect: that goes along to the next material
const dials = Object.fromEntries(Object.entries(MATERIALS).map(([key, { settings }]) => [key, Object.fromEntries(
  Object.entries(settings).map(([name, { colours, value }]) => [name, colours ? Object.values(colours)[0] : value])
)]))
const amounts = Object.fromEntries(
  Object.values(MATERIALS).flatMap(slidersOf).map(({ effect }) => [effect.name, 0])
)
// All of it is remembered until he comes back. A colour is found again among those of its material: that is how the lab
// knows which one it is
const KEPT = 'material-lab'
const remember = () => localStorage.setItem(KEPT, JSON.stringify({ state, dials, amounts }))
function recall() {
  const kept = JSON.parse(localStorage.getItem(KEPT) || '{}')
  const take = (to, from = {}) => {
    for (const name of Object.keys(to)) if (typeof from[name] === typeof to[name]) to[name] = from[name]
  }
  take(state, kept.state)
  take(amounts, kept.amounts)
  if (!MATERIALS[state.material]) state.material = 'metal'
  if (!NOISES[state.noise]) state.noise = 'lumps'
  for (const [key, own] of Object.entries(dials)) {
    take(own, kept.dials?.[key])
    const { colours } = MATERIALS[key].settings.colour
    own.colour = Object.values(colours).find(colour => String(colour) === String(own.colour)) ?? own.colour
  }
}
// What years do, for a place neither dry nor wet: wear first, and rust only from halfway
const aged = age => ({ wear: age, rust: Math.max(0, age * 2 - 1) })
// an effect that never happens to this colour: copper does not rust
const spared = ({ not = [] }) => {
  const { colours } = MATERIALS[state.material].settings.colour
  return not.some(name => colours[name] === dials[state.material].colour)
}

async function start() {
  recall()
  const device = await openDevice()
  const stage = new Stage(device, canvas)
  for (const [key, material] of Object.entries(MATERIALS))
    stage.take(material, { ...dials[key], ...amounts }, state.noise)
  let busy = false
  let stale = false // the panel shows old numbers
  let costs = null

  // so far from the middle, turned and lifted by so many degrees
  const place = (side, up, distance) => {
    const [turn, lift] = [side, up].map(degrees => degrees * Math.PI / 180)
    return [Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)].map(each =>
      each * distance
    )
  }
  function arrange() {
    const material = MATERIALS[state.material]
    stage.take(material, { ...dials[state.material], ...amounts,
      ...Object.fromEntries(material.effects.filter(spared).map(({ effect }) => [effect.name, 0])) }, state.noise)
    stage.resize()
    // the middle of what the panel leaves free
    const beside = box.offsetWidth < innerWidth
    const middle = [beside ? box.offsetWidth / innerWidth : 0, beside ? 0 : -box.offsetHeight / innerHeight]
    stage.split = (1 - middle[0]) / 2
    stage.ways = state.way === 'both' ? Object.keys(WAYS) : [state.way, state.way]
    halves.style.left = `${stage.split * 100}%`
    halves.hidden = state.way !== 'both'
    const target = [state.x, state.y, 0]
    stage.set({ target, eye: place(state.slant, state.tilt, state.distance).map((each, i) => each + target[i]),
      lamp: place(state.side, state.up, 1.5), ball: state.shape === 'ball', middle, lampLight: state.lamp,
      room: state.room })
  }
  const put = more => {
    if (more.material) state.material = more.material
    const own = dials[state.material]
    for (const [name, value] of Object.entries(more)) {
      const place = name in own ? own : name in amounts ? amounts : state
      place[name] = value
    }
    state.distance = clamp(state.distance, REACH[1], REACH[0])
    state.x = clamp(state.x, -PLATE[0], PLATE[0])
    state.y = clamp(state.y, -PLATE[1], PLATE[1])
    state.slant = clamp(state.slant, -80, 80)
    state.tilt = clamp(state.tilt, -80, 80)
    state.side = clamp(state.side, -180, 180)
    state.up = clamp(state.up, -85, 85)
  }
  const set = more => {
    put(more)
    draw()
  }

  // Each way by turns with an even grey under the same light, and the two with each other
  const measure = async (rounds = 12) => {
    if (busy) throw new Error('still at something else')
    busy = true
    draw()
    const use = way => stage.ways = [way, way]
    try {
      arrange()
      const against = (first, second) => compare(stage, use, first, second, rounds)
      costs = { grey: await against('plain', 'plain'), baked: await against('plain', 'baked'),
        live: await against('plain', 'live'), both: await against('baked', 'live') }
      return costs
    } finally {
      busy = false
      draw()
    }
  }

  // ---- the panel
  const ms = value => `${value > 0 ? '+' : ''}${value.toFixed(2)} ms`
  const hex = colour =>
    '#' + colour.map(each => Math.round(each ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('')
  const setting = ([name, { words, colours, from, to }], values) => {
    if (!colours) return [slider(words, values[name], [from, to], value => put({ [name]: value }))]
    const input = make('input', { type: 'color', value: hex(values[name]), ariaLabel: words,
      oninput: () =>
        put({ [name]: [1, 3, 5].map(i => (Number.parseInt(input.value.slice(i, i + 2), 16) / 255) ** 2.2) }) })
    return [row(
      ...Object.entries(colours).map(([key, colour]) =>
        button(key[0].toUpperCase() + key.slice(1), () => set({ [name]: colour }), values[name] === colour)
      ),
      input
    )]
  }
  const drag = (words, key, to, from = 0) => slider(words, state[key], [from, to], value => put({ [key]: value }))
  const show = (label, value) => {
    const input = label.querySelector('input')
    input.value = value
    label.querySelector('span').textContent = value.toFixed(2)
  }
  const pick = (key, list) =>
    row(
      ...Object.entries(list).map(([value, words]) => button(words, () => set({ [key]: value }), state[key] === value))
    )
  function draw() {
    stale = false
    const material = MATERIALS[state.material]
    const values = dials[state.material]
    const sliders = {}
    const amount = ({ effect: { name, words }, not }) =>
      spared({ not })
        ? note(`${words}: not on this metal.`)
        : sliders[name] = slider(words, amounts[name], [0, 1], value => put({ [name]: value }))
    const wear = slidersOf(material).map(amount)
    // moves the others along, without drawing the panel anew: that would take the slider out of his hand
    const age = slider('Age: all of it, rust from halfway', state.age, [0, 1], value => {
      put({ age: value, ...aged(value) })
      for (const [name, element] of Object.entries(sliders)) show(element, amounts[name])
    })
    switches.replaceChildren(
      ...Object.entries({ ...WAYS, both: 'Half and half' }).map(([way, words]) =>
        button(words, () => set({ way }), state.way === way)
      )
    )
    const { scrollTop } = box
    box.replaceChildren(
      title('Material'),
      pick('material', Object.fromEntries(Object.entries(MATERIALS).map(([key, { name }]) => [key, name]))),
      title('Clean'),
      ...Object.entries(material.settings).flatMap(entry => setting(entry, values)),
      title('Wear'),
      age,
      ...wear,
      row(button('Spotless', () => set({ age: 0, dents: 0, ...aged(0) }))),
      title('Noise: where it wears'),
      pick('noise', Object.fromEntries(Object.entries(NOISES).map(([key, { name }]) => [key, name]))),
      note(`${NOISES[state.noise].name}: ${NOISES[state.noise].about}.`),
      title('Light'),
      drag('Lamp', 'lamp', 10),
      drag('Room around it', 'room', 2),
      row(button('Lamp goes round', () => set({ round: !state.round }), state.round)),
      title('View'),
      pick('shape', { ball: 'Ball', plate: 'Plate' }),
      // even steps are even shares of the way
      slider('Closeness', Math.log(state.distance / REACH[0]) / Math.log(REACH[1] / REACH[0]), [0, 1],
        value => put({ distance: REACH[0] * (REACH[1] / REACH[0]) ** value }),
        value => `${(REACH[0] * (REACH[1] / REACH[0]) ** value).toFixed(2)} m`),
      title('Dragging the picture moves'),
      pick('drags', { view: 'The view', lamp: 'The lamp' }),
      row(button('Back to the middle', () => set({ x: 0, y: 0, distance: 2 }))),
      title('What it costs'),
      row(button(busy ? 'Measuring ...' : 'Measure this view', () => measure())),
      ...costs
        ? [note(`The light alone, on an even grey: ${costs.grey.first.toFixed(2)} ms. On top of that:`),
          ...Object.entries(WAYS).map(([way, words]) =>
            note(`${words}: ${ms(costs[way].more)}${costs[way].sure ? '' : ', not sure'}`)
          ), note(
            `Shader against texture: ${ms(costs.both.more)}${
              costs.both.sure ? '' : ', not sure'
            }. Grey against itself: ${ms(costs.grey.more)}.`
          )]
        : [note('It times the view you have now, by turns. Leave the computer alone meanwhile.')]
    )
    box.scrollTop = scrollTop
    if (busy) { for (const element of document.querySelectorAll('#lab button, #lab input')) element.disabled = true }
  }

  // ---- fingers, mouse and keys
  const touches = new Map()
  let pinch = 0
  canvas.onpointerdown = event => {
    document.activeElement?.blur()
    canvas.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, [event.clientX, event.clientY])
    pinch = 0
  }
  canvas.onpointermove = event => {
    const from = touches.get(event.pointerId)
    if (!from || busy) return
    const [right, down] = [event.clientX - from[0], event.clientY - from[1]]
    touches.set(event.pointerId, [event.clientX, event.clientY])
    if (touches.size === 2) {
      const [one, other] = [...touches.values()]
      const apart = Math.hypot(one[0] - other[0], one[1] - other[1])
      if (pinch) put({ distance: state.distance * pinch / apart })
      pinch = apart
      stale = true
    } else if (state.drags === 'lamp') put({ side: state.side + right * .3, up: state.up - down * .3, round: false })
    else { // what lies under the finger stays there
      const metres = 2 * OPENING * state.distance / innerHeight
      put({ x: state.x - right * metres, y: state.y + down * metres })
    }
  }
  canvas.onpointerup = canvas.onpointercancel = event => touches.delete(event.pointerId)
  canvas.addEventListener('wheel', event => {
    if (busy) return
    put({ distance: state.distance * Math.exp(event.deltaY * .0012) })
    stale = true
  }, { passive: true })
  addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.repeat || busy || event.target.tagName === 'INPUT') return
    event.preventDefault()
    set({ way: state.way === 'baked' ? 'live' : 'baked' })
  })

  // a phone may never say more than that the page is hidden
  document.addEventListener('visibilitychange', () => document.hidden && remember())
  addEventListener('pagehide', remember)

  let last = performance.now()
  const loop = now => {
    requestAnimationFrame(loop)
    const dt = Math.min(.05, (now - last) / 1000)
    last = now
    if (busy || document.hidden) return
    if (state.round) state.side = (state.side + dt * 40 + 180) % 360 - 180
    arrange()
    stage.render()
    if (stale) draw()
  }
  draw()
  window.materialLab = { state, dials, amounts, set, measure, get busy() {
    return busy
  } }
  requestAnimationFrame(loop)
}

start().catch(error => {
  console.error(error)
  box.textContent = `This page could not start: ${error.message}. It needs WebGPU.`
})
