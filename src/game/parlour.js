// What can be played in the lounges: a piano, four bars further each time, and billiards on a table that keeps its
// balls where they came to rest.
// save.tune: how far he has got. save.tables[room] = [when, ...where each ball lies, or 0 when it is down]; the white
// comes first.
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('parlour')
const CLEAN = { rust: 0, grow: 0 }

const make = draw => {
  const geo = new Geo(new Dice(5))
  geo.solid = false
  geo.dirt = 0
  draw(geo)
  return toGeometry(geo.finish())
}

const TUNE = [[57, 0], [64, .5], [69, 1], [72, 1.5], [71, 2.4], [67, 2.9], [64, 3.4], [53, 4.4], [60, 4.9], [65, 5.4], [
  69,
  5.9
], [67, 6.8], [64, 7.3], [60, 7.8], [55, 8.8], [62, 9.3], [67, 9.8], [71, 10.3], [69, 11.6], [45, 11.6]]

const PLAYED = ['You did not know that your hands knew this.', 'It goes on. You had not thought there was more of it.',
  '', 'That is where it stops. Or where you do.']
const COLOR = [[1.1, 1.05, .9], [.05, .05, .05], [.95, .12, .08], [1.1, .75, .1], [.12, .22, .7], [.85, .35, .08], [.1,
  .4, .2]]
const BALL = .029
const HALF_LONG = 1.146
const HALF_WIDE = .596
const POCKETS = [[-1.2, -.65, .085], [0, -.65, .062], [1.2, -.65, .085], [-1.2, .65, .085], [0, .65, .062], [1.2, .65,
  .085]]
const TRIANGLE = [[-.6, 0], [.5, 0], [.552, -.031], [.552, .031], [.604, -.062], [.604, 0], [.604, .062]]

export class Parlour {
  constructor(game) {
    this.game = game
    this.on = new Map()
    this.aim = null
    this.geos = null
    this.cue = null
  }

  // ---- the piano
  bars(pos, which, v = 1) { // which: which four bars. A little out of tune, each key in its own way
    const audio = this.game.audio
    const from = which % 4 * 5
    TUNE.slice(from, from + 5).forEach(([note, beat], i, a) => {
      const freq = 440 * 2 ** ((note - 69 + ((note * 7) % 5 - 2) * .035) / 12)
      for (const [first, amount] of [[1, .2], [2, .07], [3.01, .03]]) {
        audio.tone(pos, amount * v, 2.6 / first, freq * first, freq * first * .998, first > 1 ? 'sine' : 'triangle',
          v > 1 ? 1.5 : .7, .004, beat - a[0][1])
      }
    })
  }

  play(pos) {
    const game = this.game
    const save = game.save
    const tune = save.tune || 0
    this.bars(pos, tune)
    save.tune = tune + 1
    save.tuneAt = save.hours
    save.rest = Math.min(100, save.rest + 1.5)
    if (PLAYED[tune]) game.ui.say(PLAYED[tune], 7)
  }

  echo(pos) { // somewhere far off, the bars that come next
    const save = this.game.save
    if (!save.tune || save.hours - save.tuneAt < 5 || save.echo === save.tune) return false
    save.echo = save.tune
    this.bars(pos, save.tune, 2.4)
    after(() => this.game.ui.say('A piano, a long way off. It is the next four bars.', 7), 2600)
    return true
  }

  // ---- billiards
  load(loaded) {
    const tableLuck = luckOf('billiards', loaded.room.seed)
    const use = loaded.uses.find(use => use.type === 'billiards')
    if (!use) return
    this.geos ||= COLOR.map(color =>
      make(game => game.set(MATERIAL.CERAMIC, color, { ...CLEAN, variant: 2 }).blob(0, 0, 0, BALL, BALL, BALL, 14, 0))
    )
    this.cue ||= this.stick()
    const thisTable = this.game.save.tables?.[loaded.id]
    const dice = diceFor('billiards', loaded.room.seed)
    const table = { loaded, use, balls: [], shots: 0, still: true, odd: false }
    // somebody had a turn
    if (thisTable) {
      table.balls = thisTable.slice(1).map(ball => ball ? { x: ball[0], z: ball[1], vx: 0, vz: 0 } : { down: 1 })
      if (this.game.save.hours - thisTable[0] > 9 && tableLuck.chance(.4)) {
        const index = table.balls.findIndex((ball, i) => i && !ball.down)
        const ball = table.balls[0]
        if (index > 0) {
          table.balls[index] = { down: 1 }
          ball.x = dice.between(-HALF_LONG, HALF_LONG) * .8
          ball.z = dice.between(-HALF_WIDE, HALF_WIDE) * .8
          table.odd = true
        }
      }
    } else {
      for (let i = 0; i < 7; i++) {
        let thisBall
        let tries = 0
        do thisBall = { x: dice.between(-HALF_LONG, HALF_LONG) * .9, z: dice.between(-HALF_WIDE, HALF_WIDE) * .85,
          vx: 0, vz: 0 }
        while (table.balls.some(ball => Math.hypot(ball.x - thisBall.x, ball.z - thisBall.z) < .09) && tries++ < 20)
        table.balls.push(i && dice.chance(.25) ? { down: 1 } : thisBall)
      }
    }
    table.meshes = table.balls.map((ball, i) => {
      const mesh = new Mesh(this.geos[i], this.game.renderer.surface)
      this.game.renderer.scene.add(mesh)
      return mesh
    })
    this.on.set(loaded.id, table)
    this.place(table)
  }

  unload(loaded) {
    const table = this.on.get(loaded.id)
    if (!table) return
    for (const mesh of table.meshes) this.game.renderer.scene.remove(mesh)
    this.on.delete(loaded.id)
  }

  stick() {
    const mesh = new Mesh(
      make(game =>
        game.set(MATERIAL.CERAMIC, [.3, .5, .75], CLEAN).cyl([0, 0, 0], [0, 0, .012], .0055, .0058, 9).set(
          MATERIAL.CERAMIC,
          [1.1, 1.05, .9],
          CLEAN
        ).cyl([0, 0, .012], [0, 0, .035], .0058, .006, 9).set(MATERIAL.TIMBER, [1.5, 1.05, .65], CLEAN).cyl([0, 0,
          .035], [0, 0, 1], .006, .011, 10).set(MATERIAL.TIMBER, [.5, .2, .12], CLEAN).cyl([0, 0, 1], [0, 0, 1.42],
            .0112, .0145, 10)
      ),
      this.game.renderer.surface
    )
    mesh.rotation.order = 'YXZ'
    mesh.visible = false
    this.game.renderer.scene.add(mesh)
    return mesh
  }

  world(table, ball) {
    const worldPos = table.use.worldPos
    return table.use.axis === 'x'
      ? [worldPos[0] + ball.x, worldPos[1] + BALL, worldPos[2] + ball.z]
      : [worldPos[0] - ball.z, worldPos[1] + BALL, worldPos[2] + ball.x]
  }

  place(table) {
    const origin = this.game.renderer.origin
    table.balls.forEach((ball, i) => {
      const mesh = table.meshes[i]
      if (!(mesh.visible = !ball.down && table.loaded.mesh.visible)) return
      const worldPos = this.world(table, ball)
      mesh.position.set(worldPos[0] - origin[0], worldPos[1] - origin[1], worldPos[2] - origin[2])
    })
  }

  see(see) {
    this.aim = null
    for (const table of this.on.values()) {
      if (table.still && !this.hit) {
        const worldPos = this.world(table, table.balls[0])
        see(worldPos, 2.7, .16, () => {
          const yaw = this.game.player.yaw
          const dir = [-Math.sin(yaw), -Math.cos(yaw)]
          this.aim = { table, worldPos, dir }
          return { label: 'Strike the white', sub: this.game.player.crouch ? 'Softly' : 'Crouch for a soft one',
            act: () => {
              this.hit = { table, worldPos, dir, speed: this.game.player.crouch ? 1.05 : 2.5, time: 0 }
            } }
        })
      }
    }
  }

  target(u) {
    const table = this.on.get(u.room.id)
    if (!table || !table.still || this.hit) return null
    if (table.odd) {
      return { label: 'Billiards', act: () => {
        table.odd = false
        this.game.save.hints++
        this.game.ui.say(
          'One ball fewer than when you left, and the white is lying somewhere else. You go over it twice in your head.',
          9
        )
      } }
    }
    return { label: 'Billiards', sub: 'Look at the white ball',
      act: () => this.game.ui.say(`${table.balls.slice(1).filter(ball => !ball.down).length} still on the table.`, 4) }
  }

  update(dt) {
    const struck = this.hit
    const hit = struck || this.aim
    const origin = this.game.renderer.origin
    if (this.cue && (this.cue.visible = !!hit)) {
      const back = struck
        ? (struck.time < .28 ? .05 + struck.time * .5 : Math.max(0, .19 - (struck.time - .28) * 3.2))
        : .05 + Math.sin(this.game.renderer.time * 1.8) * .008
      this.cue.position.set(hit.worldPos[0] - origin[0] - hit.dir[0] * (back + BALL),
        hit.worldPos[1] - origin[1] + .004, hit.worldPos[2] - origin[2] - hit.dir[1] * (back + BALL))
      this.cue.rotation.set(-.1, Math.atan2(-hit.dir[0], -hit.dir[1]), 0)
    }
    if (struck && (struck.time += dt) > .34) {
      const ball = struck.table.balls[0]
      const [x, z] = struck.dir
      if (struck.table.use.axis === 'x') {
        ball.vx = x * struck.speed
        ball.vz = z * struck.speed
      } else {
        ball.vx = z * struck.speed
        ball.vz = -x * struck.speed
      }
      struck.table.still = false
      struck.table.shots++
      this.hit = null
      this.tock(struck.worldPos, .5)
    }
    for (const table of this.on.values()) {
      if (!table.still) {
        for (let i = 0; i < 6; i++) this.step(table, dt / 6)
        if (table.balls.every(ball => ball.down || !ball.vx && !ball.vz)) this.rest(table)
      }
      this.place(table)
    }
  }

  shot(eye, v, max) { // a bullet in among them: whatever lay near it goes
    for (const table of this.on.values()) {
      let hit = null
      let nearest = max
      for (const ball of table.balls) {
        if (!ball.down) {
          const worldPos = this.world(table, ball).map((x, i) => x - eye[i])
          const along = worldPos[0] * v[0] + worldPos[1] * v[1] + worldPos[2] * v[2]
          const length = Math.sqrt(Math.max(0, worldPos[0] ** 2 + worldPos[1] ** 2 + worldPos[2] ** 2 - along * along))
          if (along > 0 && along < nearest && length < BALL * 1.25) {
            nearest = along
            hit = ball
          }
        }
      }
      if (!hit) continue
      const force = 4.5 / (Math.hypot(v[0], v[2]) || 1)
      const x = v[0] * force
      const z = v[2] * force
      if (table.use.axis === 'x') {
        hit.vx = x
        hit.vz = z
      } else {
        hit.vx = z
        hit.vz = -x
      }
      table.still = false
      table.shots++
      const pos = this.world(table, hit)
      this.tock(pos, .8)
      return pos
    }
    return null
  }

  tock(pos, v) {
    this.game.audio.tone(pos, Math.min(.5, .7 * v), .06, 2150, 1650, 'triangle', .25, .001)
    this.game.audio.noise(pos, Math.min(.2, .3 * v), .02, 3000, 3)
  }

  step(table, dt) {
    const balls = table.balls
    for (const [step, thisBall] of balls.entries()) {
      if (thisBall.down) continue
      const distance = Math.hypot(thisBall.vx, thisBall.vz)
      if (!distance) continue
      const slow = Math.max(0, distance - (.17 + distance * .32) * dt) / distance
      thisBall.vx *= slow
      thisBall.vz *= slow
      if (distance * slow < .012) thisBall.vx = thisBall.vz = 0
      thisBall.x += thisBall.vx * dt
      thisBall.z += thisBall.vz * dt
      const pocket = POCKETS.find(pocket => Math.hypot(thisBall.x - pocket[0], thisBall.z - pocket[1]) < pocket[2])
      if (pocket) {
        const pos = this.world(table, thisBall)
        this.game.audio.tone(pos, .3, .2, 170, 90, 'sine', .3, .004)
        this.game.audio.noise(pos, .2, .5, 420, 1, 'lowpass', .3, .05)
        if (step) {
          balls[step] = { down: 1 }
          this.game.save.rest = Math.min(100, this.game.save.rest + .5)
        } else {
          thisBall.vx = thisBall.vz = 0
          thisBall.wet = 1
          thisBall.x = -.6
          thisBall.z = 0
          while (balls.some((ball, index) =>
            index && !ball.down && Math.hypot(ball.x - thisBall.x, ball.z - thisBall.z) < .07
          )) {
            thisBall.z += .071
          }
        }
        continue
      }
      for (const [axis, speed, amount] of [['x', 'vx', HALF_LONG], ['z', 'vz', HALF_WIDE]]) {
        if (Math.abs(thisBall[axis]) > amount) {
          thisBall[axis] = Math.sign(thisBall[axis]) * amount
          if (thisBall[speed] * thisBall[axis] > 0) {
            thisBall[speed] *= -.74
            if (Math.abs(thisBall[speed]) > .1) {
              this.game.audio.noise(this.world(table, thisBall), Math.min(.25, Math.abs(thisBall[speed]) * .2), .06,
                260, .9, 'lowpass', .2)
            }
          }
        }
      }
      for (const [index, ball] of balls.entries()) {
        if (index !== step && !ball.down) {
          let dx = ball.x - thisBall.x
          let dz = ball.z - thisBall.z
          const distance = Math.hypot(dx, dz) || 1e-6
          if (distance >= BALL * 2) continue
          dx /= distance
          dz /= distance
          const overlap = (BALL * 2 - distance) / 2
          thisBall.x -= dx * overlap
          thisBall.z -= dz * overlap
          ball.x += dx * overlap
          ball.z += dz * overlap
          const u = (thisBall.vx - ball.vx) * dx + (thisBall.vz - ball.vz) * dz
          if (u <= 0) continue
          const share = u * .965
          thisBall.vx -= dx * share
          thisBall.vz -= dz * share
          ball.vx += dx * share
          ball.vz += dz * share
          if (u > .04) this.tock(this.world(table, thisBall), u * .45)
        }
      }
    }
  }

  rest(table) {
    const save = this.game.save
    const screen = this.game.ui
    table.still = true
    const ball = table.balls[0]
    if (table.balls.slice(1).every(ball => ball.down)) {
      screen.say(
        table.shots > 1
          ? `The last one, after ${table.shots} strokes. Nobody saw it. You set them up again for whoever comes next.`
          : 'The last one. You set them up again for whoever comes next.',
        8
      )
      table.balls = TRIANGLE.map(([x, z]) => ({ x, z, vx: 0, vz: 0 }))
      table.shots = 0
    } else if (ball.wet) {
      screen.say('The white goes down too. You fetch it out and put it back where it belongs.', 5)
    }
    ball.wet = 0
    ;(save.tables ||= {})[table.loaded.id] = [save.hours,
      ...table.balls.map(ball => ball.down ? 0 : [+ball.x.toFixed(3), +ball.z.toFixed(3)])]
  }
}
