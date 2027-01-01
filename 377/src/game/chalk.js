// A stub of chalk that was in his pocket when he woke. Pick a sign in the bag, and the next stretch of bare wall can
// take it. The marks stay.
// save.chalk = [{ room, worldPos, normal: which way the wall faces, sign, hour }]. After half a day or more, one in
// four has been answered (a: sign), once, unseen.
import { Vec3 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, numberOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const ring = (x, y, radius, count = 14, from = 0, to = 6.4) =>
  Array.from({ length: count + 1 }, (_, i) => {
    const here = from + (to - from) * i / count
    return [x + Math.cos(here) * radius * (1 + .05 * Math.sin(here * 2 + 1)), y + Math.sin(here) * radius]
  })

const turn = (strokes, angle) =>
  strokes.map(stroke =>
    stroke.map(([x, y]) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)])
  )
const ARROW = [[[-.15, 0], [-.03, .008], [.15, -.004]], [[.06, .085], [.155, 0], [.065, -.08]]]

export const SIGNS = { // strokes, about thirty centimetres across. Name as the bag shows it
  left: ['←', 'An arrow, left', turn(ARROW, Math.PI)],
  right: ['→', 'An arrow, right', ARROW],
  on: ['↑', 'An arrow, straight on', turn(ARROW, Math.PI / 2)],
  no: ['✕', 'A cross: nothing here', [[[-.1, .11], [.1, -.1]], [[.1, .1], [-.095, -.11]]]],
  here: ['○', 'A ring: worth coming back to', [ring(0, 0, .12, 20, 1.2, 7.7)]],
  home: ['⌂', 'A house: safe here', [[[-.1, .02], [-.1, -.12], [.1, -.12], [.1, .02]], [[-.14, .0], [0, .13], [.14,
    -.004]], [[-.025, -.12], [-.025, -.04], [.03, -.04], [.03, -.12]]]]
}

const ANSWER = { // what is there afterwards, drawn by somebody whose arm reaches less high
  flower: [ring(0, .05, .018, 8),
    ...[0, 1, 2, 3, 4].map(i => ring(Math.cos(i * 1.257) * .042, .05 + Math.sin(i * 1.257) * .042, .021, 8)), [[0, .0],
    [.006, -.06], [0, -.11]], [[0, -.07], [.035, -.045], [.04, -.03]]],
  tick: [[[-.05, .0], [-.015, -.045], [.07, .06]]],
  smile: [ring(0, 0, .075, 16), [[-.026, .03], [-.026, .012]], [[.026, .03], [.026, .012]],
    ring(0, -.005, .038, 8, 3.5, 5.9)],
  cat: [ring(0, 0, .055, 14), [[-.05, .025], [-.045, .085], [-.012, .053]], [[.05, .025], [.045, .085], [.012, .053]], [
    [-.02, .012],
    [-.019, .002]
  ], [[.02, .012], [.019, .002]], [[-.03, -.012], [-.085, -.004]], [[.03, -.012], [.085, -.004]], [[-.012, -.02], [0,
    -.028], [.012, -.02]]]
}

const SAID = {
  same: ['Under your mark there is another, the same, a hand’s width lower. You drew one.',
    'It has been copied again. The line is steadier than yours.'],
  flower: ['A small flower, next to your mark. You did not draw a flower.'],
  tick: ['Somebody has ticked it. As if you had handed it in.'],
  smile: ['A face. It looks pleased with you.'],
  cat: ['A cat, drawn by someone who has looked at cats.']
}

// chalk skips: every stroke is a few thin ribbons with gaps in them
function draw(strokes, seed, scale = 1) {
  const dice = new Dice(seed)
  const geo = new Geo(dice)
  geo.solid = false
  geo.dirt = 0
  for (const stroke of strokes) {
    for (let index = 0; index < 4; index++) {
      const offset = (index - 1.5) * .0036 * scale
      for (let i = 0; i + 1 < stroke.length; i++) {
        const [here, there] = [stroke[i], stroke[i + 1]]
        const dx = there[0] - here[0]
        const dy = there[1] - here[1]
        const distance = Math.hypot(dx, dy) || 1
        const acrossX = -dy / distance
        const acrossY = dx / distance
        const rows = Math.max(1, Math.round(distance * scale / .011))
        for (let j = 0; j < rows; j++) {
          if (dice.chance(index === 0 || index === 3 ? .34 : .1)) continue
          const from = j / rows
          const to = Math.min(1, (j + 1.06) / rows)
          const aside = .0021 * dice.between(.7, 1.3) * scale
          const strength = dice.between(.72, 1.1)
          const width = offset + Math.sin(j * .7 + index) * .0006
          const strokeAt = (time,
            aside) => [(here[0] + dx * time) * scale + acrossX * (width + aside),
            (here[1] + dy * time) * scale + acrossY * (width + aside), 0]
          geo.set(MATERIAL.CERAMIC, [strength, strength, strength * .96], { rust: 0, grow: 0, variant: 2 })
          geo.quad(strokeAt(from, -aside), strokeAt(to, -aside), strokeAt(to, aside), strokeAt(from, aside), [0, 0, 1])
        }
      }
    }
  }
  return toGeometry(geo.finish())
}

export class Chalk {
  constructor(game) {
    this.game = game
    this.list = []
    game.save.chalk ||= []
    this.sign = null
    this.time = 0
  }

  hold(kind) {
    this.sign = this.sign === kind ? null : kind
    this.time = 90
  }

  mesh(loaded, mark, strokes, seed, scale, dx, dy) {
    const normal = mark.normal
    const right = [normal[2], 0, -normal[0]]
    const mesh = new Mesh(draw(strokes, seed, scale), this.game.renderer.surface)
    const worldPos = [mark.worldPos[0] + right[0] * dx + normal[0] * .004, mark.worldPos[1] + dy,
      mark.worldPos[2] + right[2] * dx + normal[2] * .004]
    mesh.rotation.y = Math.atan2(normal[0], normal[2])
    this.game.renderer.scene.add(mesh)
    return { object: mesh, worldPos }
  }

  show(loaded, mark) {
    const pieces = [
      this.mesh(loaded, mark, SIGNS[mark.sign][2], numberOf('chalk', Math.round(mark.hour * 1e3)), 1, 0, 0)
    ]
    if (mark.said) {
      const same = mark.said === 'same'
      pieces.push(
        this.mesh(loaded, mark, same ? SIGNS[mark.sign][2] : ANSWER[mark.said],
          numberOf('chalk answer', Math.round(mark.hour * 1e3)), same ? .55 : .9, same ? .03 : .2, same ? -.24 : -.16)
      )
    }
    this.list.push({ mark, loaded, pos: pieces })
    this.place()
  }

  load(loaded) {
    for (const drawn of this.game.save.chalk) {
      if (drawn.room === loaded.id) {
        const save = this.game.save
        if (drawn.said === undefined && save.hours - drawn.hour > 12) {
          const dice = diceFor('chalk reply', Math.round(drawn.hour * 1e3))
          drawn.said = dice.chance(.25) ? dice.pick(['same', 'same', 'flower', 'tick', 'smile', 'cat']) : null
        }
        this.show(loaded, drawn)
      }
    }
  }

  drop(mark) {
    for (const piece of mark.pos) {
      this.game.renderer.scene.remove(piece.object)
      piece.object.geometry.dispose()
    }
  }

  unload(loaded) {
    this.list = this.list.filter(mark => mark.loaded !== loaded || this.drop(mark))
  }

  place() {
    const origin = this.game.renderer.origin
    for (const mark of this.list) {
      for (const piece of mark.pos) {
        piece.object.position.set(piece.worldPos[0] - origin[0], piece.worldPos[1] - origin[1],
          piece.worldPos[2] - origin[2])
      }
    }
  }

  update(dt) {
    this.place()
    if (this.sign && (this.time -= dt) < 0) this.sign = null
  }

  see(see) {
    for (const mark of this.list) {
      const [here, there] = mark.pos
      see(here.worldPos, 1.9, .2, () => ({ label: 'Your chalk mark', sub: 'Wipe it off', act: () => this.wipe(mark) }))
      if (there) {
        see(there.worldPos, 1.9, .16, () => ({ label: 'A chalk mark', sub: 'Not yours', act: () => {
          const words = SAID[mark.mark.said]
          const save = this.game.save
          if (!mark.mark.seen) {
            mark.mark.seen = 1
            save.hints++
          }
          const chalk = save.felt.chalk = (save.felt.chalk || 0) + 1
          this.game.ui.say(words[(chalk - 1) % words.length], 8)
        } }))
      }
    }
  }

  target(wall, dir) {
    return this.sign && wall < 1.9 && Math.abs(dir[1]) < .75
      ? { label: 'Draw on the wall', sub: SIGNS[this.sign][1], act: () => this.put() }
      : null
  }

  put() {
    const game = this.game
    const pos = game.player.pos
    const dir = game.player.dir()
    const origin = game.renderer.origin
    const from = [pos[0], pos[1] + game.player.height, pos[2]]
    const [near] = game.world.ray(from, dir, 3)
    const ray = new Ray(new Vec3(from[0] - origin[0], from[1] - origin[1], from[2] - origin[2]), new Vec3(...dir), 2.4)
    let hit = null
    let at = null
    for (const room of game.world.rooms.values()) {
      if (game.world.visible.has(room.id) || room.id === game.world.current?.id) {
        room.mesh.updateMatrixWorld()
        const struck = ray.hit(room.mesh)
        if (struck && (!hit || struck.distance < hit.distance)) {
          hit = struck
          at = room
        }
      }
    }
    const normal = hit?.normal
    if (!hit || Math.abs(normal.y) > .35 || hit.distance > near + .45) {
      return game.ui.say('It needs a bare piece of wall.', 4)
    }
    const distance = Math.hypot(normal.x, normal.z)
    const side = Math.sign(-(normal.x * dir[0] + normal.z * dir[2])) || 1
    const drawn = { room: at.id,
      worldPos: [hit.point.x + origin[0], hit.point.y + origin[1], hit.point.z + origin[2]].map(v => +v.toFixed(3)),
      normal: [+(normal.x / distance * side).toFixed(3), 0, +(normal.z / distance * side).toFixed(3)], sign: this.sign,
      hour: game.save.hours }
    game.save.chalk.push(drawn)
    if (game.save.chalk.length > 400) game.save.chalk.shift()
    this.show(at, drawn)
    this.time = 90
    for (let i = 0; i < SIGNS[drawn.sign][2].length; i++) {
      after(() => game.audio.noise(drawn.worldPos, .12, .22, 2600, 1.4, 'bandpass', .3, .03, 1900), i * 260)
    }
    game.map.save.map[at.id]?.push(['chalk', +drawn.worldPos[0].toFixed(1), +drawn.worldPos[2].toFixed(1)])
    if (!game.save.felt.chalked) {
      game.save.felt.chalked = 1
      game.ui.say('The stub fits your fingers as if it had been worn down there.', 7)
    }
  }

  wipe(mark) {
    const game = this.game
    this.drop(mark)
    this.list = this.list.filter(piece => piece !== mark)
    game.save.chalk = game.save.chalk.filter(piece => piece !== mark.mark)
    const words = game.map.save.map[mark.loaded.id]
    const x = +mark.mark.worldPos[0].toFixed(1)
    const z = +mark.mark.worldPos[2].toFixed(1)
    const i = words
      ? words.findIndex(piece => piece[0] === 'chalk' && piece[1] === x && piece[2] === z)
      : -1
    if (i >= 0) words.splice(i, 1)
    game.audio.noise(mark.mark.worldPos, .1, .3, 700, .8, 'bandpass', .3, .06)
  }
}
