// How cold he is. Ordinary rooms leave him alone; black water and freezers do not. Afterwards his clothes are wet, and
// he only gets properly warm where it is warm.
import { coldRoom, conditionOf } from '../ship/plan.js'
import { those } from '../rooms/index.js'

const COSY = those('cosy')

export class Warmth {
  constructor(game) {
    this.game = game
    this.hot = []
  }

  // a hot plate stays on for a while
  plate(pos) {
    const fire = this.hot.find(fire => Math.hypot(fire.pos[0] - pos[0], fire.pos[2] - pos[2]) < .5)
    if (fire) {
      fire.time = 90
    } else {
      this.hot.push({ pos: [...pos], time: 90 })
    }
  }

  near() {
    const pos = this.game.player.pos
    const room = this.game.world.rooms.get(this.game.world.current?.id)
    let nearness = 0
    for (const fire of this.hot) {
      nearness = Math.max(nearness,
        1 - Math.hypot(fire.pos[0] - pos[0], fire.pos[1] - pos[1] - 1, fire.pos[2] - pos[2]) / 2.6)
    }
    if (room) {
      for (const use of room.uses) {
        if (use.what === 'fire') {
          nearness = Math.max(nearness, 1 - Math.hypot(use.worldPos[0] - pos[0], use.worldPos[2] - pos[2]) / 4.5)
        }
      }
    }
    return Math.max(0, nearness)
  }

  // change of warmth in this picture; hours: ship hours, chill: how deep he stands in black water, bath: 0 none, 1 dark
  // pool, 2 lit
  change(dt, hours, cur, chill, bath) {
    const save = this.game.save
    for (const fire of this.hot) fire.time -= dt
    this.hot = this.hot.filter(fire => fire.time > 0)
    const near = this.near()
    const ice = cur && coldRoom(cur)
    const wet = bath || chill > .5
    const was = save.soak || 0
    save.soak = wet ? 1 : Math.max(0, was - hours * (near > 0 ? 9 * near : COSY.has(cur?.type) ? .9 : .4))
    if (!was && save.soak && !bath) this.told = 0
    if (was > 0 && !wet && !this.told && chill < .05) {
      this.told = 1
      if (!bath && save.warmth < 60) {
        this.game.ui.say('Your clothes are soaked. A hot plate would help, or a fire.', 5)
      }
    }
    if (was > 0 && !save.soak) this.game.ui.say('Dry again.', 3)
    if (near > .15 && save.warmth < 90 && !this.near1) {
      this.near1 = 1
      if (save.warmth < 45) this.game.ui.say('The heat hurts first. Then it does not.', 4)
    }
    if (near < .05) this.near1 = 0
    let rate = bath === 2 ? 30 : bath ? -12 : -48 * chill
    if (ice) rate -= 55
    if (near > 0) rate += 420 * near
    if (save.ship.heat < 25) {
      rate -= 5
    } else {
      const cosy = COSY.has(cur?.type) && conditionOf(cur) !== 'foul' && !ice
      const aim = 72 - save.soak * 34
      rate += (aim - save.warmth) * (aim < save.warmth ? .2 : cosy ? .9 : .2)
    }
    return hours * rate
  }
}
