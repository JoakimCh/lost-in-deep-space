// Which lamps count for this picture: through which doorways they shine, and how much each is worth.
import { luckOf } from '../lib/chance.js'
import { depth } from './levels.js'
import { flick, FLAME } from '../ship/core.js'
import { ray } from './solids.js'

const luck = luckOf('world')

const SPREAD = 4.5 // metres along a room over which a lamp's light fades to a third

// seconds a small light takes to fade in or out, how long a light keeps its place after its shine has left the picture,
// and how far a light may reach and still count as one: ceiling lamps reach 8 m and more
const GLOW = .9

const HOLD = 4

const SOFT = 7.5

// Rooms in view that reach past the light grid: how bright they are at the near and the far end of that piece, from
// their own lamps. What a lamp gives fades along the room, and a little less than a third comes back from the walls
// each time
export function beyond(world, points) {
  const lamps = []
  const near = new Set(world.renderer.lamps.slice(0, world.renderer.lamps.near))
  const REACH = 21
  const power = world.renderer.env.power
  const time = world.renderer.time % 3600
  for (const id of world.visible) {
    const room = world.rooms.get(id)
    if (!room ||
      Math.max(room.max[0] - points[0], points[0] - room.min[0], room.max[2] - points[2], points[2] - room.min[2]) <
        REACH)
    {
      continue
    }
    const [width, height, depth] = room.size
    const axis = depth > width ? 2 : 0
    const girth = 2 * ((axis ? width : depth) + height)
    const sky = room.room.type === 'station' ? .4 : 0
    const lightAt = v => {
      const starlight = world.renderer.env.sky.map(view => view * sky)
      for (const lamp of room.lampsW) {
        if (lamp.sense && !lamp.burns || lamp.idle) continue
        const flicker = flick(lamp.burns, time) *
          (lamp.color[1] > lamp.color[0] * 2 || lamp.burns === FLAME ? 1 : power) * (lamp.reach > 5 ? 3.2 : 1.1) *
          12.57 /
          girth * Math.exp(-Math.abs(lamp.pos[axis] - v) / SPREAD) / SPREAD / 2 * (near.has(lamp) ? .3 : .9)
        for (let j = 0; j < 3; j++) starlight[j] += lamp.color[j] * flicker
      }
      return starlight
    }
    const add = (lamp, loaded) => {
      const min = [...room.min]
      const max = [...room.max]
      min[axis] = Math.max(min[axis], lamp)
      max[axis] = Math.min(max[axis], loaded)
      if (max[axis] > min[axis]) {
        lamps.push({ min, max, axis, c0: lightAt(min[axis]), c1: lightAt(max[axis]),
          depth: Math.min(Math.abs(min[axis] - points[axis]), Math.abs(max[axis] - points[axis])) })
      }
    }
    if (Math.max(room.max[2 - axis] - points[2 - axis], points[2 - axis] - room.min[2 - axis]) > REACH) {
      add(-1e9, 1e9)
    } else {
      add(-1e9, points[axis] - REACH)
      add(points[axis] + REACH, 1e9)
    }
  }
  world.renderer.beyond = lamps.sort((a, b) => a.depth - b.depth).slice(0, 8)
}

// Does what this lamp lights show up in the part of the picture (rect) where its room is seen? Both the ball it
// reaches and the box of its room must.
export function shows(world, lamp, rect) {
  const camera = world.renderer.camera
  const elements = camera.matrixWorldInverse.elements
  const origin = world.renderer.origin
  const perY = 1 / camera.projectionMatrix.elements[5]
  const perX = 1 / camera.projectionMatrix.elements[0]
  const MARGIN = .04
  const radius = lamp.reach + .15
  const pos = lamp.pos
  // the four sides of rect, as slopes seen from the camera
  const left = (rect[0] - MARGIN) * perX
  const right = (rect[2] + MARGIN) * perX
  const bottom = (rect[1] - MARGIN) * perY
  const top = (rect[3] + MARGIN) * perY
  {
    const farX = pos[0] - origin[0]
    const farY = pos[1]
    const farZ = pos[2] - origin[2]
    const x = elements[0] * farX + elements[4] * farY + elements[8] * farZ + elements[12]
    const y = elements[1] * farX + elements[5] * farY + elements[9] * farZ + elements[13]
    const z = -(elements[2] * farX + elements[6] * farY + elements[10] * farZ + elements[14])
    if (z < -radius || left * z - x > radius * Math.hypot(1, left) || x - right * z > radius * Math.hypot(1, right) ||
      bottom * z - y > radius * Math.hypot(1, bottom) || y - top * z > radius * Math.hypot(1, top))
    {
      return false
    }
  }
  const min = lamp.min
  const max = lamp.max
  let front = false
  let all = 15
  for (let i = 0; i < 8; i++) {
    const farX = (i & 1 ? Math.min(max[0], pos[0] + radius) : Math.max(min[0], pos[0] - radius)) - origin[0]
    const farY = i & 2 ? Math.min(max[1], pos[1] + radius) : Math.max(min[1], pos[1] - radius)
    const farZ = (i & 4 ? Math.min(max[2], pos[2] + radius) : Math.max(min[2], pos[2] - radius)) - origin[2]
    const x = elements[0] * farX + elements[4] * farY + elements[8] * farZ + elements[12]
    const y = elements[1] * farX + elements[5] * farY + elements[9] * farZ + elements[13]
    const z = -(elements[2] * farX + elements[6] * farY + elements[10] * farZ + elements[14])
    if (z > 0) front = true
    // all: sides that every corner so far lies beyond
    all &= (left * z - x > 0 ? 1 : 0) | (x - right * z > 0 ? 2 : 0) | (bottom * z - y > 0 ? 4 : 0) |
      (y - top * z > 0 ? 8 : 0)
  }
  return front && !all
}

// Surfaces can only be lit by a few lights at once (renderer.tier.all). Who gets a place: ceiling lamps he can see
// the light of keep `keep` places, so that doorways stay lit, and the rest go to whatever is nearest, lamp or plant.
// His own room comes first. A light whose shine has been outside the picture for HOLD seconds gives its place up. A
// lamp lights nothing outside its own room, so rooms out of sight take none.
// Does more light than `least` from the other lamps of the room arrive at thisLamp? The same falloff as in uber(),
// and nothing standing in between
export function reaches(world, loaded, thisLamp, least) {
  let sum = 0
  for (const lamp of loaded.lampsW) {
    if (lamp === thisLamp || lamp.strip || lamp.moving || !lamp.burns || lamp.burns >= 1.5 && lamp.burns !== FLAME)
      continue
    const v = [0, 1, 2].map(i => lamp.pos[i] - thisLamp.pos[i])
    const squared = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]
    const left = 1 - squared * squared / lamp.reach ** 4
    if (left <= 0) continue
    const bright = (lamp.color[0] * .3 + lamp.color[1] * .6 + lamp.color[2] * .1) *
      (lamp.color[1] > lamp.color[0] * 2 || lamp.burns === FLAME ? 1 : world.renderer.env.power) *
      (lamp.reach > 5 ? 3.2 : 1.1) * left * left / (squared + .12)
    if (bright < .01) continue
    const distance = Math.sqrt(squared)
    if (distance > .5 && ray(world, thisLamp.pos, v.map(view => view / distance), distance - .35)[1]) continue
    if ((sum += bright) > least) return true
  }
  return false
}

export function collectLamps(world, pos) {
  const lamps = []
  const time = world.renderer.time
  const dt = Math.min(.1, Math.max(0, time - (world.lampT ?? time)))
  const turn = world.lampN = (world.lampN || 0) + 1
  const tier = world.renderer.tier
  world.lampT = time
  for (const room of world.rooms.values()) {
    const visible = world.visible.has(room.id)
    if (!visible &&
      Math.hypot(Math.max(room.min[0] - pos[0], 0, pos[0] - room.max[0]),
          Math.max(room.min[2] - pos[2], 0, pos[2] - room.max[2])) > 32)
    {
      if (!room.unlit) {
        room.unlit = true
        for (const lamp of room.lampsW) {
          lamp.glow = 0
          lamp.show = false
        }
      }
      continue
    } /* too far off for any of its lamps to count */
    room.unlit = false
    const own = room === world.rooms.get(world.current?.id)
    const fresh = visible && room.inSight !== turn - 1
    const rect = world.seen?.get(room.id) || [-1, -1, 1, 1]
    if (visible) room.inSight = turn
    for (const lamp of room.lampsW) {
      if (fresh || !visible) lamp.glow = 0
      const distance = Math.hypot(lamp.pos[0] - pos[0], lamp.pos[1] - pos[1] - 1, lamp.pos[2] - pos[2])
      if (distance > 30 || lamp.sense && !lamp.burns) {
        lamp.glow = 0
        lamp.show = false
        continue
      }
      // a line of light in a wall is only worth a lamp where little other light reaches it. Asked twice a second
      if (lamp.strip) {
        if (fresh || !(lamp.next > time && lamp.next < time + 1)) {
          lamp.next = time + .4 + luck.random() * .2
          lamp.idle = reaches(world, room, lamp, lamp.idle ? .1 : .15)
        }
        if (lamp.idle && (!lamp.glow || !visible)) {
          lamp.glow = 0
          lamp.show = false
          continue
        }
      }
      const was = lamp.show
      lamp.show = visible && shows(world, lamp, rect)
      if (lamp.show) lamp.last = time
      lamp.now = fresh || lamp.show && !was && !lamp.glow
      const away = lamp.idle || !lamp.show && time - (lamp.last ?? -99) > HOLD
      lamp.distance = distance + (visible ? 0 : 40) - (own ? 5 : 0) - lamp.reach * .4 - (lamp.sense && own ? 40 : 0)
      lamp.visible = visible
      lamp.away = away
      lamp.brightness = flick(lamp.burns, time % 3600) *
        (lamp.color[1] > lamp.color[0] * 2 || lamp.burns === FLAME ? 1 : world.renderer.env.power) *
        (lamp.reach > 5 ? 3.2 : 1.1)
      lamps.push(lamp)
    }
  }
  const nearerFirst = (a, other) => a.distance - other.distance
  const stay = lamp => lamp.distance - (lamp.glow ? lamp.reach > SOFT ? 2.5 : 1.5 : 0)
  const firstToStay = (one, other) => stay(one) - stay(other)
  const lit = lamps.filter(item => item.visible && item.burns)
  const big = lit.filter(item => item.reach > SOFT && !item.away).sort(firstToStay).slice(0, tier.lamps)
  const small = lit.filter(item => item.reach <= SOFT && !item.away && item.distance < tier.reach).sort(firstToStay)
  const keep = Math.min(big.length, Math.ceil(tier.all * .4))
  const pick = new Set([...big.slice(0, keep),
    ...[...big.slice(keep), ...small].sort(firstToStay).slice(0, tier.all - keep)])
  // ceiling lamps are on or off
  const kept = big.filter(lamp => pick.has(lamp))
  const want = new Set(small.filter(lamp => pick.has(lamp)))
  const size = want.size
  for (const lamp of lamps) {
    if (lamp.reach > SOFT) lamp.glow = 0
  }
  for (const lamp of kept) lamp.glow = lamp.weight = 1
  // Smaller ones fade in and out (GLOW seconds) and wait until a place is free. One whose shine only now comes into
  // the picture is lit already, and may overlap with up to two that are on their way out
  // nobody sees this one go
  for (const lamp of lamps) {
    if (lamp.reach <= SOFT && !lamp.show && !want.has(lamp)) lamp.glow = 0
  }
  const glowing = lamps.filter(item => item.glow && item.reach <= SOFT && item.visible && item.burns).slice(0,
    20 - kept.length)
  for (const lamp of want) {
    if (!lamp.glow && kept.length + glowing.length < tier.all + (lamp.now ? 2 : 0) &&
      kept.length + glowing.length < 20)
    {
      lamp.glow = lamp.now ? 1 : 1e-3
      glowing.push(lamp)
    }
  }
  for (const lamp of glowing) {
    if (!lamp.now) {
      lamp.glow = want.has(lamp) ? Math.min(1, lamp.glow + dt / GLOW) : Math.max(0, lamp.glow - dt / GLOW)
    }
    lamp.weight = lamp.glow * lamp.glow * (3 - 2 * lamp.glow) *
      Math.min(1, Math.max(0, (tier.reach - lamp.distance) / 3))
  }
  const near = new Set([...kept, ...glowing])
  world.renderer.lamps = [...near, ...lamps.filter(lamp => !near.has(lamp)).sort(nearerFirst)].slice(0, 24)
  world.renderer.lamps.near = near.size
  world.budget = { near, want, all: tier.all, lamps: tier.lamps, keep, reach: tier.reach } /* for lightinfo.js */
  beyond(world, pos)
}
