import { numberOf } from '../lib/chance.js'

// What the planetariums show. Three skies: the one over the harbour they left, the way there, and the one they are
// going to, with pictures in it by class four.
// The projector draws them (dome() in render/lib.js); a voice on an old tape talks a little in between. Numbers for the
// stars are real where the sky is the old one.
// y: the north pole
const rad = Math.PI / 180
const skyDir = (ascension,
  declination) => [Math.cos(declination * rad) * Math.cos(ascension * rad), Math.sin(declination * rad),
  -Math.cos(declination * rad) * Math.sin(ascension * rad)]

const OLD = [[165.9, 61.8, .9], [165.5, 56.4, .8], [178.5, 53.7, .8], [183.9, 57, .6], [193.5, 56, 1], [201, 54.9, .9],
  [206.9, 49.3, .95], [37.9, 89.3, .8], [2.3, 59.1, .8], [10.1, 56.5, .8], [14.2, 60.7, .8], [21.5, 60.2, .7], [28.6,
  63.7, .6], [310.4, 45.3, 1.1], [305.6, 40.3, .8], [292.7, 28, .7], [311.6, 34, .7], [296.2, 45.1, .6], [279.2, 38.8,
  1.6], [88.8, 7.4, 1.4, 1], [81.3, 6.3, 1], [83, -.3, .8], [84.1, -1.2, .9], [85.2, -1.9, .8], [86.9, -9.7, .8], [78.6,
  -8.2, 1.5], [213.9, 19.2, 1.5, 1], [297.7, 8.9, 1.2], [68.9, 16.5, 1.2, 1], [79.2, 46, 1.3]]

const OLDL = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [8, 9], [9, 10], [10, 11], [11, 12], [13, 14], [
  14,
  15
], [16, 14], [14, 17], [19, 20], [20, 21], [21, 22], [22, 23], [23, 19], [23, 24], [24, 25], [25, 21]]

// pictures drawn on the sky: middle (turn, height), points across and up, lines
const KIDS = [[[150, 38], [[-.16, -.1], [.16, -.1], [.21, .06], [.1, .17], [-.1, .17], [-.21, .06], [.36, .15], [0,
  .3]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6], [4, 7], [7, 3]]], [[262, 40], [[-.27, 0], [-.2, .11], [
  -.06,
  .16
], [.1, .15], [.2, .08], [.23, .17], [.28, .08], [.33, .16], [.35, .02], [.24, -.07], [-.12, -.1]], [[0, 1], [1, 2], [2,
  3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0]]], [[28, 44], [[-.34, -.05], [.34, -.01], [-.34,
  .07], [.34, .1], [-.17, -.04], [-.17, .075], [0, -.03], [0, .085], [.17, -.02], [.17, .09]], [[0, 1], [2, 3], [4, 5],
  [6, 7], [8, 9]]]]

const place = ([azimuth, altitude], x, y) => {
  const compass = azimuth * rad
  const height = altitude * rad
  const dir = [Math.cos(height) * Math.cos(compass), Math.sin(height), Math.cos(height) * Math.sin(compass)]
  const right = [-Math.sin(compass), 0, Math.cos(compass)]
  const u = [-Math.sin(height) * Math.cos(compass), Math.cos(height), -Math.sin(height) * Math.sin(compass)]
  const point = dir.map((v, i) => v + right[i] * x + u[i] * y)
  const distance = Math.hypot(...point)
  return point.map(v => v / distance)
}

const WAY = Array.from({ length: 13 }, (_, i) => {
  const height = i / 12
  return place([200, 47], -.95 + 1.9 * height,
    -.3 + .5 * height + .13 * Math.sin(height * 6.3 + .5) * (1 - height * .6))
})

const SKIES = [
  {
    name: 'The sky we left',
    thick: 82,
    spin: .0075,
    say: [[.5, 'The lights go down. A click, a hum, and then all of it at once.'], [9,
      '“This is the sky over the harbour, on the last clear night before we went,” says a voice on a tape. “I stayed up to draw it.”'],
      [24,
        '“Those seven are the Plough. Follow the two at the end and you find north.\nYou are not going to need north. Learn it anyway.”'],
      [41,
        '“The crooked five are a queen on a chair. The long cross is a swan.\nThe one with the belt comes up late, and stays in the window all winter.”'],
      [59, '“Everybody’s grandmother found her way home by these.\nNow we are going to have a closer look at them.”']]
  },
  {
    name: 'The way',
    thick: 76,
    spin: .002,
    say: [[.5, 'The stars come on again, and they are in the wrong places.'], [8,
      '“The yellow one, low down. That is home. It is not very bright, is it? That is all right.”'], [22,
      '“The line is us. One mark for every fifty years.”'], [38,
      '“Nobody in this room is going to see both ends of it. The man who drew it knew that too. He drew it very carefully.”'],
      [57, '“Look how even it is in the middle. Those are the good years. You are the good years.”']]
  },
  {
    name: 'The sky we are going to',
    thick: 80,
    spin: .005,
    say: [[.5, 'Two moons come up, one after the other.'], [9,
      '“Nobody has stood here yet. This was worked out with a pencil.”'], [22,
      '“It had no pictures in it, so class four were asked to make some.”'], [37,
      '“That one is the Kettle. That is the Cat, asleep.\nThe long one is the Ladder, and nobody is allowed to say it looks like a fish.”'],
      [59, '“When you get there, please check.”']]
  }
]

const END = ['The light comes back a little at a time, so that nobody has to be seen crying.',
  'The dome is only a dome again. You look at it a while longer.',
  'The machine clicks twice and rests. Somebody has written on the desk: AGAIN!']

export class Sky {
  constructor(game) {
    this.game = game
    this.on = new Map()
    game.world.listeners.push((event, loaded) => {
      const use = loaded.uses?.find(use => use.type === 'dome')
      if (!use) return
      if (event === 'load') {
        const number = numberOf('sky', loaded.room.seed)
        const was = game.save.skies?.[loaded.id] || 0
        this.on.set(loaded.id, { loaded, use, showing: (number + was) % 3, time: -1, house: 1, running: 0,
          loop: use.on && !was && number % 100 < 45, said: 0, lamps: loaded.lampsW.map(lamp => [lamp, lamp.color]) })
      } else if (event === 'unload') this.on.delete(loaded.id)
    })
  }

  target(u) {
    const show = this.on.get(u.room.id)
    const game = this.game
    const save = game.save
    if (!show) return null
    const stop = () => {
      show.time = -1
      show.loop = false
      game.audio.clunk(u.worldPos)
    }
    if (show.time >= 0) {
      return { label: 'Bring up the lights', sub: SKIES[show.showing].name, act: () => {
        stop()
        show.showing = (show.showing + 1) % 3
        game.ui.say('The stars go out from the edges in.', 5)
      } }
    }
    return { label: 'Start the star machine', sub: SKIES[show.showing].name, act: () => {
      game.audio.clunk(u.worldPos)
      if (!u.on && !game.world.powered(u.room.id) || save.ship.power < 5) {
        return game.ui.say('The buttons stay dark. There is no power for the stars.', 6)
      }
      show.time = 0
      show.said = 0
      show.loop = false
    } }
  }

  update(dt) {
    let thisShow = null
    for (const show of this.on.values()) {
      const near = this.game.world.current?.id === show.loaded.id
      const sky = SKIES[show.showing]
      if (show.loop && show.time < 0 && show.loaded.mesh.visible) {
        show.time = sky.thick * .3
        show.said = 99
      }
      if (show.time >= 0) {
        show.time += dt
        if (near) this.sound(show, dt)
        if (near && show.said < sky.say.length && show.time > sky.say[show.said][0])
          this.game.ui.say(sky.say[show.said++][1], 9)
        if (show.time > sky.thick) {
          const save = this.game.save
          if (show.loop) {
            show.time = 0
            show.showing = (show.showing + 1) % 3
          } else {
            show.time = -1
            if (near) {
              ;(save.skies ||= {})[show.loaded.id] = (save.skies[show.loaded.id] || 0) + 1
              save.felt.dome = (save.felt.dome || 0) | 1 << show.showing
              save.rest = Math.min(100, save.rest + 10)
              this.game.ui.say(END[(save.skies[show.loaded.id] - 1) % 3], 8)
            }
            show.showing = (show.showing + 1) % 3
          }
        }
      }
      const run = show.time >= 0 ? 1 : 0
      const ease = Math.min(1, dt * (run ? .45 : .6))
      show.running += (run - show.running) * ease
      show.house += ((run ? .02 : 1) - show.house) * ease
      for (const [lamp, color] of show.lamps) {
        lamp.color = color.map((v, i) => v * show.house + [.05, .07, .13][i] * show.running * 1.6)
      }
      if (show.loaded.mesh.visible && (!thisShow || near)) thisShow = show
    }
    const env = this.game.renderer.env
    if (!thisShow) {
      env.dome = null
      return
    }
    if (this.show !== thisShow || this.key !== thisShow.showing) {
      this.show = thisShow
      this.key = thisShow.showing
      this.data = this.stars(thisShow.showing)
    }
    const origin = this.game.renderer.origin
    const loaded = thisShow.loaded
    const room = loaded.room
    const sky = SKIES[thisShow.showing]
    const dome = loaded.dome
    const time = Math.max(0, thisShow.time)
    const tables = this.data
    const linesFrom = [20, 20, 34][thisShow.showing]
    env.dome = {
      a: [loaded.origin[0] + dome.center[0] - origin[0], loaded.origin[1] + dome.center[1],
        loaded.origin[2] + dome.center[2] - origin[2], thisShow.running],
      b: [thisShow.showing, time / sky.thick, Math.max(0, (time - linesFrom) / (thisShow.showing === 1 ? 2.2 : .9)),
        time * sky.spin],
      c: [tables.n, tables.m, thisShow.house * (thisShow.use.on ? 1 : .25), this.game.renderer.env.power],
      size: [dome.radius, dome.height, time, 0],
      data: tables.facing
    }
  }

  stars(i) { // points, then lines, four numbers each, ready for the graphics chip
    const points = []
    const innerLines = []
    if (i === 0) {
      for (const [first, declination, amount, warm] of OLD)
        points.push([...skyDir(first + 150, declination), amount * (warm ? -1 : 1)])
      for (const [from, to] of OLDL) innerLines.push([points[from], points[to]])
    } else if (i === 1) {
      points.push([...WAY[0], 1.5], [...WAY[12], -1.2])
      for (let index = 0; index < 12; index++) innerLines.push([WAY[index], WAY[index + 1]])
    } else {
      for (const [color, pts, lines] of KIDS) {
        const count = points.length
        for (const [x, y] of pts) points.push([...place(color, x, y), .75])
        for (const [first, amount] of lines) innerLines.push([points[count + first], points[count + amount]])
      }
    }
    const facing = new Float32Array(120 * 4)
    points.slice(0, 40).forEach((value, index) => facing.set(value, index * 4))
    innerLines.slice(0, 38).forEach(([from, to], index) => {
      facing.set([...from.slice(0, 3), 0], (40 + index * 2) * 4)
      facing.set([...to.slice(0, 3), 0], (41 + index * 2) * 4)
    })
    return { n: Math.min(40, points.length), m: Math.min(38, innerLines.length), facing }
  }

  sound(show, dt) { // a motor in the plinth, and one long chord changing under the voice
    const audio = this.game.audio
    const worldPos = show.use.worldPos
    if ((show.humIn = (show.humIn || 0) - dt) < 0) {
      show.humIn = 3.6
      audio.tone(worldPos, .05, 4, 50, 50, 'triangle', .3, .8)
      audio.noise(worldPos, .012, 4, 900, 1, 'bandpass', .3, .8)
    }
    if ((show.padIn = (show.padIn || 1) - dt) < 0) {
      show.padIn = 7.5
      const chirps = show.chirps = (show.chirps || 0) + 1
      const radius = [41, 46, 38, 43, 36, 41, 39, 34][chirps % 8] + [0, 2, 5][show.showing]
      for (const [amount, v] of [[0, .07], [7, .05], [16, .032], [19, .026], [26, .016]]) {
        const pitch = 440 * 2 ** ((radius + amount - 69) / 12)
        audio.tone(null, v, 10, pitch, pitch * 1.002, 'sine', 1.2, 3.2)
        audio.tone(null, v * .35, 9, pitch * 2.003, pitch * 2, 'triangle', 1.2, 3.8, .3)
      }
      if (chirps % 2) {
        audio.tone(null, .02, 5, 440 * 2 ** ((radius + 38 - 69) / 12), 440 * 2 ** ((radius + 38 - 69) / 12), 'sine',
          1.6, .02, 2.4)
      }
    }
  }
}
