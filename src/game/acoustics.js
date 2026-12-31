// How a room sounds. Nothing here is set by hand per room type: rays from his head find out what is really around him,
// and how much it swallows.
// audio.js does the sounding. Echo: three rooms (small, middling, vast) mixed by how long the sound lives here. Floor:
// what is under his foot.
// Walls: a sound from a room he cannot hear straight into comes through dull, duller for every closed door on the way
// (hear.js knows the way).
import { M } from '../ship/geo.js'
import { touch } from './crawl.js'

// the rest is steel
const EATS = { [M.CARPET]: .42, [M.FABRIC]: .5, [M.PAPER]: .3, [M.MOSS]: .5, [M.DIRT]: .35, [M.FLESH]: .4,
  [M.TIMBER]: .13, [M.BARK]: .2, [M.WALLPAPER]: .16, [M.RUBBER]: .12, [M.TILE]: .03, [M.CERAMIC]: .04 }
const FLOOR = { [M.CARPET]: 'carpet', [M.FABRIC]: 'soft', [M.RUBBER]: 'soft', [M.FLESH]: 'moss', [M.MOSS]: 'moss',
  [M.DIRT]: 'moss', [M.TIMBER]: 'wood', [M.BARK]: 'wood', [M.TILE]: 'tile', [M.CERAMIC]: 'tile', [M.PAPER]: 'paper',
  [M.GRATE]: 'grate' }
const LOOSE = new Set(['utility', 'engine', 'hydro', 'server', 'corridor', 'duct', 'fanroom'])

const RAYS = Array.from({ length: 26 }, (_, i) => {
  const y = 1 - (i + .5) / 13
  const r = Math.sqrt(1 - y * y)
  const a = i * 2.39996
  return [r * Math.cos(a), y, r * Math.sin(a)]
})

export class Acoustics {
  constructor(game) {
    this.g = game
    this.id = null
    this.life = 1.5
    this.i = this.eat = this.n = 0
    game.audio.cut = p => this.cut(p)
  }

  update() {
    const { w, pl, audio } = this.g
    const d = w.rooms.get(w.cur?.id)
    if (!audio.on) return
    const id = d?.mesh ? d.id : w.cur ? 'void' + w.cur.id : ''
    if (id !== this.id) {
      this.id = id
      this.i = this.eat = this.n = 0
      if (!d?.mesh) audio.room(this.life = 7)
    }
    // one ray a picture: big rooms have many triangles
    if (d?.mesh && this.i < RAYS.length) {
      const P = pl.p
      const o = [P[0] - d.org[0], P[1] - d.org[1] + 1.4, P[2] - d.org[2]]
      const t = touch(d, o, RAYS[this.i++], 40)
      if (t) {
        this.eat += EATS[t[2]] ?? .05
        this.n++
      }
      if (this.i === RAYS.length) {
        audio.room(this.life = this.sabine(d.size, this.n ? this.eat / this.n : .05))
      }
    }
  }

  // seconds until a clap has died away: volume against what the walls swallow
  sabine([x, y, z], a) {
    return Math.max(.2, Math.min(8, .16 * x * y * z / (2 * (x * y + y * z + z * x) * Math.min(.8, a + .035) + 1)))
  }

  floor(cur, d, lush) { // what he puts his foot on
    const P = this.g.pl.p
    const t = d?.mesh && touch(d, [P[0] - d.org[0], P[1] - d.org[1] + .15, P[2] - d.org[2]], [0, -1, 0], .5)
    const k = t && FLOOR[t[2]]
    if (k === 'wood' || k === 'carpet' || k === 'soft') return k
    if (lush) return 'moss'
    return k || (cur && LOOSE.has(cur.type) && !d?.hush ? 'grate' : 'x')
  }

  cut(p) { // the highest note that gets through to him from there, in hertz; 0: all of it
    const { w, ears } = this.g
    const cur = w.cur
    if (!cur) return 0
    let r = null
    for (const d of w.rooms.values()) {
      const o = d.org
      const s = d.size
      if (p[0] >= o[0] && p[2] >= o[2] && p[0] <= o[0] + s[0] && p[2] <= o[2] + s[2] && p[1] >= o[1] - .3 &&
        p[1] <= o[1] + s[1] + .1)
      {
        r = d
        break
      }
    }
    if (r?.id === cur.id) return 0
    if (!r) return w.rooms.has(cur.id) ? 1000 : 0
    const v = ears.reach?.get(r.id)?.v || 0
    return 420 + 9500 * v ** 2.2
  }
}
