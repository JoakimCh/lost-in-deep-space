// Test panel, Show lights: an outline round every light with why it is on or off, the light budget, and the latest
// changes with their reasons.
// It only reads what World.collectLamps, Renderer.inView and Shade decided for the picture just drawn. Nothing here
// changes a light.
import { SHIP_NAME } from '../ship/core.js'
import { Vec3 } from '../lib/maths.js'

const COL = { on: '#7dff8a', in: '#ffe14d', out: '#ff9d3c', wait: '#ff5a5a', far: '#6cb6ff', off: '#9a9a9a',
  hid: '#c88cff' }
const onScreen = new Vec3()
const HIGH = 60
const pct = power => Math.round(power * 100) + '%'

// Exactly where he is and looks, and which doors near him are not as the ship had them: enough to stand in the same
// picture again. Two lines on screen, one when copied
export const spotOf = game => {
  const pos = game.player.pos
  const twoDigits = v => v.toFixed(2)
  const doors = [...game.world.doors.values()].filter(door =>
    door.leaf && Math.round(door.opening) !== Math.round(door.std) &&
    Math.hypot(door.pos[0] - pos[0], door.pos[2] - pos[2]) < 25
  ).map(door => `${door.key}=${door.opening > .5 ? 1 : 0}`)
  return [
    `HERE ${twoDigits(pos[0])} ${twoDigits(pos[1])} ${twoDigits(pos[2])} look ${twoDigits(game.player.yaw % 6.28319)} ${
      twoDigits(game.player.pitch)
    } room ${game.world.current?.id}`,
    `ship ${SHIP_NAME} ${game.renderer.gfx}${doors.length ? ` doors ${doors.join(' ')}` : ''}`
  ]
}

export function toSpot(game, text) { // true if it was such a line
  const marks = /HERE (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) look (-?[\d.]+) (-?[\d.]+)/.exec(text)
  if (!marks) return false
  const [x, y, z, yaw, pitch] = marks.slice(1).map(Number)
  const room = game.world.roomAtPos(x, y, z)
  if (!room) return false
  for (const id of (/doors (.*)$/.exec(text)?.[1] || '').split(' ')) {
    const point = /^(.+)=([01])$/.exec(id)
    if (point) {
      game.save.doors[point[1]] = +point[2]
      const door = game.world.doors.get(point[1])
      if (door) door.target = +point[2]
    }
  }
  Promise.resolve(game.goto(room, { pos: [x, y, z], yaw })).then(() => {
    game.player.pitch = pitch
  })
  return true
}

export class LightInfo {
  constructor(game) {
    this.game = game
    this.was = new Map()
    this.log = []
    this.time = 0
    this.on = false
    try {
      this.on = localStorage.getItem('erebos.lightinfo') === '1'
    } catch {}
  }

  set(v) {
    this.on = v
    try {
      localStorage.setItem('erebos.lightinfo', v ? '1' : '0')
    } catch {}
    if (!v) {
      this.element?.remove()
      this.element = null
      this.was.clear()
      this.log.length = 0
    }
  }

  // [state, reason] of one light
  state(lamp, loaded, near, drawn) {
    const game = this.game
    const budget = game.world.budget
    const small = lamp.reach <= 7.5
    const distance = Math.hypot(lamp.pos[0] - game.player.pos[0], lamp.pos[1] - game.player.pos[1] - 1,
      lamp.pos[2] - game.player.pos[2])
    lamp.howFar = distance
    if (lamp.sense && !lamp.burns) return ['off', 'its sensor sees nobody, or it is dead']
    if (!lamp.burns) {
      return ['off', game.save.dark?.[loaded.id] !== undefined ? 'switched off at the door' : 'dead or broken']
    }
    if (lamp.idle && !lamp.glow) {
      return ['off', 'a line of light in the wall, enough light from other lamps reaches it']
    }
    if (!game.world.visible.has(loaded.id)) return ['hid', 'its room does not count as in view']
    if (distance > 30) return ['far', 'over 30 m away']
    if (near.has(lamp)) {
      const skip = !drawn.has(lamp)
        ? ', but none of its light is in the picture'
        : lamp.wait
        ? ', dark until its shadow is ready'
        : ''
      if (lamp.reach > 7.5 || budget.want.has(lamp)) {
        return lamp.glow < 1 && lamp.reach <= 7.5
          ? ['in', 'fading in' + skip]
          : ['on',
            (lamp.weight < .99 ? 'dimmed by distance' : lamp.burns >= 1.5 ? 'failing lamp, flickers' : 'lit') + skip]
      }
      return ['out', small && lamp.distance >= budget.reach
        ? 'fading out: too far'
        : lamp.away
        ? 'fading out: its light left the picture'
        : 'fading out: others count more']
    }
    if (small && lamp.distance >= budget.reach) {
      return ['far', `too far, counts from ${(distance - lamp.distance + budget.reach).toFixed(0)} m`]
    }
    return ['wait', budget.want.has(lamp)
      ? 'chosen, waits for one to fade out'
      : lamp.away
      ? 'none of its light is in the picture'
      : 'no free place, others count more']
  }

  draw(dt) {
    if (!this.on) return
    const game = this.game
    const world = game.world
    const renderer = game.renderer
    const budget = world.budget
    if (!budget) return
    this.time += dt
    const element = this.element ||= (() => {
      const canvas = document.createElement('canvas')
      canvas.id = 'lightinfo'
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
      game.ui.hud.prepend(canvas)
      return canvas
    })()
    const ratio = Math.min(2, devicePixelRatio || 1)
    const width = innerWidth
    const tall = innerHeight
    if (element.width !== Math.round(width * ratio) || element.height !== Math.round(tall * ratio)) {
      element.width = Math.round(width * ratio)
      element.height = Math.round(tall * ratio)
    }
    const pen = element.getContext('2d')
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.clearRect(0, 0, width, tall)
    pen.textBaseline = 'top'
    pen.font = '11px ui-monospace,Menlo,Consolas,monospace'
    const near = new Set(budget.near)
    const all = new Set(renderer.lamps)
    const soft = (lamp, state) =>
      (state === 'wait' || state === 'far') && lamp.burns &&
      all.has(
        lamp
      ) /* no place among the lights that shine on surfaces, but it still lights the haze and what bounces off the walls */
    const drawn = new Set(renderer.lamps.slice(0, renderer.lamps.near))
    const cam = renderer.camera
    const rows = []
    const counts = { waiting: 0, big: 0, small: 0, out: 0, seen: 0, all: 0 }
    const now = new Map()
    cam.updateMatrixWorld()
    for (const room of world.rooms.values()) {
      for (const lamp of room.lampsW) {
        const [state, why] = this.state(lamp, room, near, drawn)
        counts.all++
        if (world.visible.has(room.id)) counts.seen++
        if (state === 'wait') counts.waiting++
        if (state === 'out') counts.out++
        if (near.has(lamp) && lamp.reach <= 7.5) {
          counts.small++
        } else if (near.has(lamp)) counts.big++
        const lit = near.has(lamp) && lamp.burns ? 1 : 0
        const old = this.was.get(lamp)
        now.set(lamp, { state, lit })
        if (old && (old.lit !== lit || state === 'out' && old.state !== 'out') && lamp.howFar < 30) {
          this.log.unshift({ time: this.time, state,
            text: `${lit && state !== 'out' ? 'ON ' : soft(lamp, state) || state === 'out' ? 'SOFT' : 'OFF'} ${
              lamp.reach > 7.5 ? 'ceiling' : 'small'
            } ${lamp.howFar.toFixed(1)} m: ${why}` })
        }
        if (lamp.howFar > 30 || state === 'hid' && lamp.howFar > 12) continue
        onScreen.set(lamp.pos[0] - renderer.origin[0], lamp.pos[1], lamp.pos[2] - renderer.origin[2]).applyMatrix4(
          cam.matrixWorldInverse
        )
        if (onScreen.z > -.15) continue
        const z = -onScreen.z
        onScreen.applyMatrix4(cam.projectionMatrix)
        const screenX = (onScreen.x * .5 + .5) * width
        const farY = (.5 - onScreen.y * .5) * tall
        if (screenX < -40 || screenX > width + 40 || farY < -40 || farY > tall + 40) continue
        const height = Math.max(6,
          Math.min(130, (lamp.reach > 7.5 ? .32 : .18) * cam.projectionMatrix.elements[5] * tall / 2 / z))
        rows.push({ lamp, state, why, X: screenX, Y: farY, height })
      }
    }
    this.was = now
    if (this.log.length > 7) this.log.length = 7
    const texts = [
      `LIGHT BUDGET  ${near.size} of ${budget.all} places used${counts.out ? `, ${counts.out} fading out` : ''}`,
      `ceiling ${counts.big} (${budget.keep} kept for them, at most ${budget.lamps}), small ${counts.small}, no place for ${counts.waiting}`,
      `worked out in this picture: ${drawn.size}`,
      `small lights count up to about ${budget.reach} m, setting: ${renderer.lit}`,
      `lights in rooms in view ${counts.seen}, loaded ${counts.all}`,
      `power ${pct(renderer.env.power)}`,
      ...spotOf(game),
      ...this.log.map(item => `${(this.time - item.time).toFixed(0).padStart(3)} s ago ${item.text}`)
    ]
    const phone = width < 700
    const x0 = 10
    const boxWide = Math.min(width - 20, Math.max(...texts.map(word => pen.measureText(word).width)) + 16)
    const boxHigh = texts.length * 14 + 10
    const y0 = phone ? Math.max(HIGH + 110, tall * .24) : tall - boxHigh - 90
    const used = [[x0, y0, x0 + boxWide, y0 + boxHigh], [width - 215, 0, width, 255]] /* the small map */
    rows.sort((a, b) => a.lamp.howFar - b.lamp.howFar)
    for (const { lamp, state, why, X: x, Y: y, height } of rows) {
      pen.strokeStyle = pen.fillStyle = COL[state]
      pen.lineWidth = state === 'on' || state === 'in' ? 2 : 1
      pen.setLineDash(state === 'hid' ? [2, 4] : state === 'on' || state === 'in' || state === 'out' ? [] : [5, 4])
      pen.strokeRect(x - height, y - height, height * 2, height * 2)
      if (state === 'hid' && lamp.howFar > 6) continue
      // no room for the words: the colour says most of it
      const text = `${
        state === 'on' || state === 'in'
          ? 'ON'
          : state === 'out'
          ? 'GOING'
          : soft(lamp, state)
          ? 'SOFT LIGHT ONLY'
          : 'OFF'
      } ${near.has(lamp) && lamp.burns ? pct(lamp.weight ?? 1) + ' ' : ''}${lamp.reach > 7.5 ? 'ceiling' : 'small'} ${
        lamp.howFar.toFixed(1)
      } m, reach ${lamp.reach.toFixed(1)}`
      const twist = Math.max(pen.measureText(text).width, pen.measureText(why).width) + 6
      const boxX = Math.max(2, Math.min(width - twist - 2, x - height))
      const by = [y + height + 2, y - height - 30].find(v =>
        v > 2 && v + 28 < tall && !used.some(u => boxX < u[2] && boxX + twist > u[0] && v < u[3] && v + 28 > u[1])
      )
      if (by === undefined) continue
      used.push([boxX, by, boxX + twist, by + 28])
      pen.fillStyle = 'rgba(6,7,6,.7)'
      pen.fillRect(boxX, by, twist, 28)
      pen.fillStyle = COL[state]
      pen.fillText(text, boxX + 3, by + 2)
      pen.fillText(why, boxX + 3, by + 15)
    }
    pen.setLineDash([])
    pen.fillStyle = 'rgba(6,7,6,.78)'
    pen.fillRect(x0, y0, boxWide, boxHigh)
    texts.forEach((word, i) => {
      pen.fillStyle = i < 1 ? '#fff' : i < 6 ? '#d9d6c8' : i < 8 ? '#fff' : COL[this.log[i - 8].state]
      pen.fillText(word, x0 + 8, y0 + 6 + i * 14, boxWide - 12)
    })
  }
}
