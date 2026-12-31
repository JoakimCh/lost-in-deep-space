// How a room sounds. Nothing here is set by hand per room type: rays from his head find out what is really around him,
// and how much it swallows.
// audio.js does the sounding. Echo: three rooms (small, middling, vast) mixed by how long the sound lives here. Floor:
// what is under his foot.
// Walls: a sound from a room he cannot hear straight into comes through dull, duller for every closed door on the way
// (hear.js knows the way).
import { MATERIAL } from '../ship/geo.js'
import { touch } from './crawl.js'

// the rest is steel
const EATS = { [MATERIAL.CARPET]: .42, [MATERIAL.FABRIC]: .5, [MATERIAL.PAPER]: .3, [MATERIAL.MOSS]: .5,
  [MATERIAL.DIRT]: .35, [MATERIAL.FLESH]: .4, [MATERIAL.TIMBER]: .13, [MATERIAL.BARK]: .2, [MATERIAL.WALLPAPER]: .16,
  [MATERIAL.RUBBER]: .12, [MATERIAL.TILE]: .03, [MATERIAL.CERAMIC]: .04 }
const FLOOR = { [MATERIAL.CARPET]: 'carpet', [MATERIAL.FABRIC]: 'soft', [MATERIAL.RUBBER]: 'soft',
  [MATERIAL.FLESH]: 'moss', [MATERIAL.MOSS]: 'moss', [MATERIAL.DIRT]: 'moss', [MATERIAL.TIMBER]: 'wood',
  [MATERIAL.BARK]: 'wood', [MATERIAL.TILE]: 'tile', [MATERIAL.CERAMIC]: 'tile', [MATERIAL.PAPER]: 'paper',
  [MATERIAL.GRATE]: 'grate' }
const LOOSE = new Set(['utility', 'engine', 'hydro', 'server', 'corridor', 'duct', 'fanroom'])

const RAYS = Array.from({ length: 26 }, (_, i) => {
  const y = 1 - (i + .5) / 13
  const ringRadius = Math.sqrt(1 - y * y)
  const angle = i * 2.39996
  return [ringRadius * Math.cos(angle), y, ringRadius * Math.sin(angle)]
})

export class Acoustics {
  constructor(game) {
    this.game = game
    this.id = null
    this.life = 1.5
    this.turn = this.eat = this.hits = 0
    game.audio.cut = pos => this.cut(pos)
  }

  update() {
    const { world, player, audio } = this.game
    const room = world.rooms.get(world.current?.id)
    if (!audio.on) return
    const id = room?.mesh ? room.id : world.current ? 'void' + world.current.id : ''
    if (id !== this.id) {
      this.id = id
      this.turn = this.eat = this.hits = 0
      if (!room?.mesh) audio.room(this.life = 7)
    }
    // one ray a picture: big rooms have many triangles
    if (room?.mesh && this.turn < RAYS.length) {
      const pos = player.pos
      const origin = [pos[0] - room.origin[0], pos[1] - room.origin[1] + 1.4, pos[2] - room.origin[2]]
      const hit = touch(room, origin, RAYS[this.turn++], 40)
      if (hit) {
        this.eat += EATS[hit[2]] ?? .05
        this.hits++
      }
      if (this.turn === RAYS.length) {
        audio.room(this.life = this.sabine(room.size, this.hits ? this.eat / this.hits : .05))
      }
    }
  }

  // seconds until a clap has died away: volume against what the walls swallow
  sabine([x, y, z], absorbed) {
    return Math.max(.2,
      Math.min(8, .16 * x * y * z / (2 * (x * y + y * z + z * x) * Math.min(.8, absorbed + .035) + 1)))
  }

  floor(cur, loaded, lush) { // what he puts his foot on
    const pos = this.game.player.pos
    const hit = loaded?.mesh &&
      touch(loaded, [pos[0] - loaded.origin[0], pos[1] - loaded.origin[1] + .15, pos[2] - loaded.origin[2]], [0, -1, 0],
        .5)
    const kind = hit && FLOOR[hit[2]]
    if (kind === 'wood' || kind === 'carpet' || kind === 'soft') return kind
    if (lush) return 'moss'
    return kind || (cur && LOOSE.has(cur.type) && !loaded?.hush ? 'grate' : 'x')
  }

  cut(pos) { // the highest note that gets through to him from there, in hertz; 0: all of it
    const { world, ears } = this.game
    const cur = world.current
    if (!cur) return 0
    let found = null
    for (const room of world.rooms.values()) {
      const origin = room.origin
      const size = room.size
      if (pos[0] >= origin[0] && pos[2] >= origin[2] && pos[0] <= origin[0] + size[0] &&
        pos[2] <= origin[2] + size[2] && pos[1] >= origin[1] - .3 &&
        pos[1] <= origin[1] + size[1] + .1)
      {
        found = room
        break
      }
    }
    if (found?.id === cur.id) return 0
    if (!found) return world.rooms.has(cur.id) ? 1000 : 0
    const volume = ears.reach?.get(found.id)?.volume || 0
    return 420 + 9500 * volume ** 2.2
  }
}
