// How cold he is. Ordinary rooms leave him alone; black water and freezers do not. Afterwards his clothes are wet, and
// he only gets properly warm where it is warm.
import { coldRoom, conditionOf } from '../ship/plan.js'
import { those } from '../rooms/index.js'

const COSY = those('cosy')

export class Warmth {
  constructor(game) {
    this.g = game
    this.hot = []
  }

  // a hot plate stays on for a while
  plate(p) {
    const o = this.hot.find(h => Math.hypot(h.p[0] - p[0], h.p[2] - p[2]) < .5)
    if (o) {
      o.t = 90
    } else {
      this.hot.push({ p: [...p], t: 90 })
    }
  }

  near() {
    const P = this.g.pl.p
    const d = this.g.w.rooms.get(this.g.w.cur?.id)
    let n = 0
    for (const h of this.hot) {
      n = Math.max(n, 1 - Math.hypot(h.p[0] - P[0], h.p[1] - P[1] - 1, h.p[2] - P[2]) / 2.6)
    }
    if (d) {
      for (const u of d.uses) {
        if (u.what === 'fire') {
          n = Math.max(n, 1 - Math.hypot(u.w[0] - P[0], u.w[2] - P[2]) / 4.5)
        }
      }
    }
    return Math.max(0, n)
  }

  // change of warmth in this picture; h: ship hours, chill: how deep he stands in black water, bath: 0 none, 1 dark
  // pool, 2 lit
  change(dt, h, cur, chill, bath) {
    const s = this.g.save
    for (const o of this.hot) o.t -= dt
    this.hot = this.hot.filter(o => o.t > 0)
    const near = this.near()
    const ice = cur && coldRoom(cur)
    const wet = bath || chill > .5
    const was = s.soak || 0
    s.soak = wet ? 1 : Math.max(0, was - h * (near > 0 ? 9 * near : COSY.has(cur?.type) ? .9 : .4))
    if (!was && s.soak && !bath) this.told = 0
    if (was > 0 && !wet && !this.told && chill < .05) {
      this.told = 1
      if (!bath && s.warmth < 60) {
        this.g.ui.say('Your clothes are soaked. A hot plate would help, or a fire.', 5)
      }
    }
    if (was > 0 && !s.soak) this.g.ui.say('Dry again.', 3)
    if (near > .15 && s.warmth < 90 && !this.near1) {
      this.near1 = 1
      if (s.warmth < 45) this.g.ui.say('The heat hurts first. Then it does not.', 4)
    }
    if (near < .05) this.near1 = 0
    let d = bath === 2 ? 30 : bath ? -12 : -48 * chill
    if (ice) d -= 55
    if (near > 0) d += 420 * near
    if (s.ship.heat < 25) {
      d -= 5
    } else {
      const cosy = COSY.has(cur?.type) && conditionOf(cur) !== 'foul' && !ice
      const aim = 72 - s.soak * 34
      d += (aim - s.warmth) * (aim < s.warmth ? .2 : cosy ? .9 : .2)
    }
    return h * d
  }
}
