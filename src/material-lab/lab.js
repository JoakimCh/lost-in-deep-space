// material-lab.html: a clean room for making materials, outside the game. One of them on a plate or a ball, under a
// lamp one can drag about.
// What a material consists of: materials/metal.js. What all can share: effects/. How it gets into a shader: paint.js.
//
// Everything can be done from outside through window.materialLab: set({ dull: .2, wear: .5 }), await measure()
import { openDevice } from '../lib/gpu.js'
import { clamp } from '../lib/numbers.js'
import { compare } from '../lab/measure.js'
import { CSS, make, button, row, title, note, slider } from '../lab/panel.js'
import { BARK } from './materials/bark.js'
import { BIOMASS } from './materials/biomass.js'
import { CARPET } from './materials/carpet.js'
import { CLOTH } from './materials/cloth.js'
import { CONCRETE } from './materials/concrete.js'
import { EARTH } from './materials/earth.js'
import { LEAVES } from './materials/leaves.js'
import { METAL } from './materials/metal.js'
import { PAINT } from './materials/paint.js'
import { PLASTIC } from './materials/plastic.js'
import { RUBBER } from './materials/rubber.js'
import { TILES } from './materials/tiles.js'
import { WALLPAPER } from './materials/wallpaper.js'
import { WOOD } from './materials/wood.js'
import { NOISES } from './noise.js'
import { AMOUNTS } from './paint.js'
import { FAR, OPENING, PLATE, Stage } from './stage.js'

const MATERIALS = { metal: METAL, paint: PAINT, plastic: PLASTIC, tiles: TILES, wood: WOOD, concrete: CONCRETE,
  rubber: RUBBER, cloth: CLOTH, carpet: CARPET, wallpaper: WALLPAPER, earth: EARTH, bark: BARK, leaves: LEAVES,
  biomass: BIOMASS }
const REACH = [8, .25] // how far and how near one can look from, in metres

// where the far picture of the plate begins: how many metres one dot covers
const FARS = { picture: ['Read from a picture', FAR], never: ['Worked out', 1e9],
  always: ['Picture, close up too', 1e-6] }

const canvas = document.getElementById('c')
document.head.append(make('style', { textContent: CSS }))
const box = make('div', { id: 'lab' }, 'Making the material ...')
document.body.append(box)

// side, up: where the lamp is, turned and lifted in degrees. slant, tilt:
// the same for him who looks. x, y: what he looks at, in metres from the middle
const state = { material: 'metal', noise: 'lumps', shape: 'plate', distance: 2, slant: 0, tilt: 8, x: 0, y: 0,
  side: -20, up: 25, lamp: 2, room: 1, age: 0, round: false, drags: 'view', far: 'picture' }
// what every material is set to, and how much there is of each effect: that goes along to the next material
const dials = Object.fromEntries(Object.entries(MATERIALS).map(([key, { settings }]) => [key, Object.fromEntries(
  Object.entries(settings).map(([name, { colours, value }]) => [name, colours ? Object.values(colours)[0] : value])
)]))
const amounts = Object.fromEntries(AMOUNTS.map(name => [name, 0]))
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
  if (!FARS[state.far]) state.far = 'picture'
  for (const [key, own] of Object.entries(dials)) {
    take(own, kept.dials?.[key])
    for (const [name, { colours }] of Object.entries(MATERIALS[key].settings)) {
      if (colours) own[name] = Object.values(colours).find(colour => String(colour) === String(own[name])) ?? own[name]
    }
  }
}
// What years do, for a place neither dry nor wet: wear first, and damp only from halfway
const aged = age => ({ wear: age, damp: Math.max(0, age * 2 - 1) })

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
    stage.take(material, { ...dials[state.material], ...amounts }, state.noise)
    stage.resize()
    // the middle of what the panel leaves free
    const beside = box.offsetWidth < innerWidth
    const middle = [beside ? box.offsetWidth / innerWidth : 0, beside ? 0 : -box.offsetHeight / innerHeight]
    const target = [state.x, state.y, 0]
    stage.set({ target, eye: place(state.slant, state.tilt, state.distance).map((each, i) => each + target[i]),
      lamp: place(state.side, state.up, 1.5), ball: state.shape === 'ball', middle, lampLight: state.lamp,
      room: state.room, far: FARS[state.far][1] })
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

  // By turns with an even grey under the same light, and that grey with itself: what timing is worth just now
  const measure = async (rounds = 12) => {
    if (busy) throw new Error('still at something else')
    busy = true
    draw()
    const use = what => stage.showing = what
    try {
      arrange()
      const against = (first, second) => compare(stage, use, first, second, rounds)
      costs = { grey: await against('grey', 'grey'), onTop: await against('grey', 'material') }
      return costs
    } finally {
      use('material')
      busy = false
      draw()
    }
  }

  // ---- the panel
  const ms = value => `${value > 0 ? '+' : ''}${value.toFixed(2)} ms`
  const hex = colour =>
    '#' + colour.map(each => Math.round(each ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('')
  const setting = ([name, { words, colours, choices, brings, from, to }], values) => {
    if (choices) {
      return [note(words), row(...choices.map((each, i) =>
        button(each, () => set({ [name]: i, ...brings?.[i] }), values[name] === i)
      ))]
    }
    if (!colours) return [slider(words, values[name], [from, to], value => put({ [name]: value }))]
    const input = make('input', { type: 'color', value: hex(values[name]), ariaLabel: words,
      oninput: () =>
        put({ [name]: [1, 3, 5].map(i => (Number.parseInt(input.value.slice(i, i + 2), 16) / 255) ** 2.2) }) })
    return [note(words), row(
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
    const words = { wear: material.own[0].words, damp: `Damp: ${material.damp}`, moss: 'Moss' }
    const wear = AMOUNTS.map(name =>
      sliders[name] = slider(words[name], amounts[name], [0, 1], value => put({ [name]: value }))
    )
    // moves the others along, without drawing the panel anew: that would take the slider out of his hand
    const age = slider('Age: all of it, damp from halfway', state.age, [0, 1], value => {
      put({ age: value, ...aged(value) })
      for (const [name, element] of Object.entries(sliders)) show(element, amounts[name])
    })
    const { scrollTop } = box
    box.replaceChildren(
      title('Material'),
      pick('material', Object.fromEntries(Object.entries(MATERIALS).map(([key, { name }]) => [key, name]))),
      title('Clean'),
      ...Object.entries(material.settings).flatMap(entry => setting(entry, values)),
      title('Wear'),
      age,
      ...wear,
      row(button('Spotless', () => set({ age: 0, ...aged(0), moss: 0 }))),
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
      title('What is far away (only on the plate)'),
      pick('far', Object.fromEntries(Object.entries(FARS).map(([key, [words]]) => [key, words]))),
      title('Dragging the picture moves'),
      pick('drags', { view: 'The view', lamp: 'The lamp' }),
      row(button('Back to the middle', () => set({ x: 0, y: 0, distance: 2 }))),
      title('What it costs'),
      row(button(busy ? 'Measuring ...' : 'Measure this view', () => measure())),
      ...costs
        ? [note(`The light alone, on an even grey: ${costs.grey.first.toFixed(2)} ms.`),
          note(`This material on top of that: ${ms(costs.onTop.more)}${costs.onTop.sure ? '' : ', not sure'}.`),
          note(`Grey against itself: ${ms(costs.grey.more)}.`)]
        : [note('It times the view you have now, by turns. Leave the computer alone meanwhile.')]
    )
    box.scrollTop = scrollTop
    if (busy) { for (const element of document.querySelectorAll('#lab button, #lab input')) element.disabled = true }
  }

  // ---- fingers and mouse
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
