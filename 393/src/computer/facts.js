// What the computers know about the ship: the nearest of everything, robots, doors that are held shut, broken boxes.
import { CELL, DECK } from '../ship/core.js'
import { layout, roomAt } from '../ship/layout.js'
import { allRooms, PLAN, partAt } from '../ship/sections.js'
import { ROOMNAME } from '../ship/plan.js'

export const sectionOf = room => room.id.split(',').slice(0, 3).map(Number)
export const hex = (number, long = 4) => (number >>> 0).toString(16).toUpperCase().padStart(long, '0').slice(-long)
export const SYSTEMS = ['power', 'air', 'water', 'heat']
export const word = value => value < 12 ? 'FAILING' : value < 35 ? 'LOW' : 'HOLDING'

const FIND = { lift: 'LIFT', station: 'TRAM', armory: 'ARMOURY', medbay: 'MEDBAY', kitchen: 'KITCHEN', galley: 'GALLEY',
  quarters: 'BUNKS', utility: 'UTILITY', cinema: 'CINEMA', library: 'LIBRARY' }

// how to say where something is, from where he stands
export function direction(dx, dz, up) {
  const parts = []
  if (Math.abs(dx) > 5) parts.push(`${Math.round(Math.abs(dx))} M ${dx > 0 ? 'BOW' : 'STERN'}`)
  if (Math.abs(dz) > 5) parts.push(`${Math.round(Math.abs(dz))} M ${dz > 0 ? 'STBD' : 'PORT'}`)
  if (up) parts.push(`${Math.abs(up)} ${up > 0 ? 'UP' : 'DOWN'}`)
  return parts.join(', ') || 'RIGHT HERE'
}

// the nearest of each kind of place: [name, how to get there]
export function nearest(from, pos) {
  const best = {}
  for (const room of allRooms()) {
    if (!FIND[room.type] || Math.abs(room.cy - from.cy) > 2) continue
    const dx = (room.cx + room.width / 2) * CELL - pos[0]
    const dz = (room.cz + room.depth / 2) * CELL - pos[2]
    const far = Math.abs(dx) + Math.abs(dz) + Math.abs(room.cy - from.cy) * 30
    if (!(far >= best[room.type]?.far)) best[room.type] = { far, dx, dz, up: room.cy - from.cy }
  }
  return Object.keys(FIND).filter(type => best[type]).sort((a, b) => best[a].far - best[b].far).map(
    type => [FIND[type], direction(best[type].dx, best[type].dz, best[type].up)]
  )
}

// broken boxes and boards, nearest first
export function broken(from, pos) {
  return PLAN.power.nodes.map((node, id) => node.fault && node.kind !== 'fuse' ? partAt(id) : null).filter(Boolean)
    .map(part => {
      const dx = (part.cx + .5) * CELL - pos[0]
      const dz = (part.cz + .5) * CELL - pos[2]
      const up = part.cy - from.cy
      return { name: `${part.kind.toUpperCase()} ${part.name}`, fault: String(part.fault).toUpperCase(),
        way: direction(dx, dz, up), far: Math.abs(dx) + Math.abs(dz) + Math.abs(up) * 30 }
    }).sort((a, b) => a.far - b.far)
}

// robots that live in this section
export const units = (game, room) => {
  const section = sectionOf(room).join()
  return game.robots.homes.filter(home => sectionOf(home.loaded.room).join() === section)
}

export const DOING = { out: 'LEAVING', work: 'WORKING', pour: 'WATERING', in: 'RETURNING' }

// the nearest one that is free comes out. Gives its name and where from, or nothing
export function callUnit(game, room) {
  const pos = game.player.pos
  const far = home => Math.hypot(home.pos[0] - pos[0], home.pos[2] - pos[2])
  const home = units(game, room).filter(home => !home.bot).sort((a, b) => far(a) - far(b))[0]
  if (!home) return null
  home.time = 0
  home.fresh = false
  return [home.tag || 'M--', ROOMNAME[home.loaded.room.type] || 'STREET']
}

// dead doors in this section that nobody has opened yet
export const heldDoors = (room, save) =>
  layout(...sectionOf(room)).doors.filter(door => door.kind === 'dead' && save.doors[door.key] === undefined)

// lets go of one. Costs power. Gives what lies behind it
export function release(game, door) {
  const save = game.save
  save.ship.power -= 4
  save.doors[door.key] = 0
  const standing = game.world.doors.get(door.key)
  if (standing) {
    game.world.toggle(standing)
    game.audio.door(standing.pos)
  } else {
    save.doors[door.key] = 1
  }
  const room = [door.from, door.to].map(corner => roomAt(...corner)).find(room => room?.sealed)
  return { name: ROOMNAME[room?.type] || 'ROOM', number: String(room?.index ?? 0).padStart(2, '0'),
    year: 54 + (room?.seed || 0) % 20 }
}

export const deckOf = pos => Math.round(pos[1] / DECK)
