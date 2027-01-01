// The photo booth: a stool, a curtain, four flashes, and a strip of four small pictures. The first strip is almost only
// him.
// A strip somebody left lies in the tray, once per booth. Everything is drawn here, in grey, soft and too bright, the
// way those machines did it.
import { keep } from './sketch.js'
import { diceFor } from '../lib/chance.js'

const WIDE = 150
const HIGH = 190
const GRAIN = 10
const grayish = (v, alpha = 1) => `rgba(${v * 1.02 | 0},${v | 0},${v * .93 | 0},${alpha})`

const soft = (pen, cx, cy, radiusX, radiusY, v, alpha = 1, hard = 0) => {
  pen.save()
  pen.translate(cx, cy)
  pen.scale(radiusX, radiusY)
  const radialGradient = pen.createRadialGradient(0, 0, hard, 0, 0, 1)
  radialGradient.addColorStop(0, grayish(v, alpha))
  radialGradient.addColorStop(1, grayish(v, 0))
  pen.fillStyle = radialGradient
  pen.beginPath()
  pen.arc(0, 0, 1, 0, 7)
  pen.fill()
  pen.restore()
}

const shape = (pen, v, trace) => {
  pen.fillStyle = typeof v === 'number' ? grayish(v) : v
  pen.beginPath()
  trace(pen)
  pen.fill()
}

// the curtain behind, in folds. gap: how far somebody has drawn it aside
function cloth(pen, dice, gap = 0) {
  for (let i = 0; i < WIDE; i++) {
    const v = 92 + 26 * Math.sin(i * .37 + dice.seed % 7) + 10 * Math.sin(i * .91)
    pen.fillStyle = grayish(v)
    pen.fillRect(i, 0, 1, HIGH)
  }
  if (gap) {
    const wide = WIDE - 30 - gap
    pen.fillStyle = grayish(9)
    pen.beginPath()
    pen.moveTo(wide + 5, 0)
    pen.lineTo(wide + 5 + gap, 0)
    pen.lineTo(wide + gap - 1, HIGH)
    pen.lineTo(wide - 3, HIGH)
    pen.fill()
    pen.fillStyle = grayish(150, .5)
    pen.fillRect(wide + 2, 0, 1.6, HIGH)
  }
}

// who: at, y, size, look -1..1, eyes 1 open 0 shut, smile 0..1, hair, beard, coat, long, tilt
function person(pen, dice, who) {
  const { at = 75, y = 82, tint: size = 1, look = 0, eyes = 1, smile = 0, hair = 40, beard = 0, coat = 45, long = 0,
    tilt = 0, skin = 205 } = who
  pen.save()
  pen.translate(at, y)
  pen.rotate(tilt)
  pen.scale(size, size)
  if (long) {
    shape(pen, hair, pen => {
      pen.moveTo(-33, -14)
      pen.quadraticCurveTo(-46, 40, -36, 62)
      pen.lineTo(36, 62)
      pen.quadraticCurveTo(46, 40, 33, -14)
    })
  }
  shape(pen, coat, pen => {
    pen.moveTo(-70, 220)
    pen.lineTo(-66, 118)
    pen.quadraticCurveTo(-62, 70, -25, 58)
    pen.lineTo(25, 58)
    pen.quadraticCurveTo(62, 70, 66, 118)
    pen.lineTo(70, 220)
  })
  soft(pen, -34, 80, 26, 34, coat + 40, .5)
  soft(pen, 34, 80, 26, 34, coat + 28, .4)
  shape(pen, skin * .7, pen => {
    pen.moveTo(-14, 28)
    pen.lineTo(-17, 58)
    pen.lineTo(0, 72)
    pen.lineTo(17, 58)
    pen.lineTo(14, 28)
  })
  soft(pen, 0, 40, 18, 11, 60, .6)
  pen.strokeStyle = grayish(coat * .5)
  pen.lineWidth = 2
  pen.beginPath()
  pen.moveTo(-19, 55)
  pen.lineTo(0, 78)
  pen.lineTo(19, 55)
  pen.stroke()
  for (const side of [-1, 1]) soft(pen, side * 29.5, 2, 5.5, 9, skin * .8, 1, .6)
  const face = pen => {
    pen.moveTo(-28, -10)
    pen.bezierCurveTo(-30, 14, -23, 34, -9, 42)
    pen.quadraticCurveTo(0, 45, 9, 42)
    pen.bezierCurveTo(23, 34, 30, 14, 28, -10)
    pen.bezierCurveTo(27, -42, -27, -42, -28, -10)
  }
  shape(pen, skin, face)
  pen.save()
  pen.beginPath()
  face(pen)
  pen.clip()
  soft(pen, 0, -6, 26, 34, 250, .5)
  soft(pen, -31, 12, 15, 38, 60, .75)
  soft(pen, 31, 12, 17, 38, 48, .85)
  soft(pen, -16, 20, 9, 13, 95, .5)
  soft(pen, 16, 20, 9, 13, 90, .55)
  soft(pen, 0, 45, 24, 8, 70, .6)
  soft(pen, 0, -30, 30, 9, 60, .5)
  if (beard) {
    soft(pen, 0, 38, 27, 17, 62, beard)
    soft(pen, 0, 21, 13, 5, 80, beard * .75)
  }
  const turned = look * 5
  for (const side of [-1, 1]) {
    const edgeX = side * 11.5 + turned
    soft(pen, edgeX, -4, 9, 6.5, 92, .75)
    pen.strokeStyle = grayish(hair * .8 + 12, .8)
    pen.lineWidth = 2.4
    pen.beginPath()
    pen.moveTo(edgeX - 7, -11 + side * .8)
    pen.quadraticCurveTo(edgeX, -14.5, edgeX + 7, -11 - side * .8)
    pen.stroke()
    if (eyes) {
      pen.fillStyle = grayish(232)
      pen.beginPath()
      pen.ellipse(edgeX, -3.4, 5, 2.5 * eyes, 0, 0, 7)
      pen.fill()
      pen.fillStyle = grayish(24)
      pen.beginPath()
      pen.arc(edgeX + look * 2.4, -3.5, 2.3, 0, 7)
      pen.fill()
      pen.fillStyle = grayish(255)
      pen.fillRect(edgeX + look * 2.4 - .4, -4.8, 1.2, 1.2)
    }
    pen.strokeStyle = grayish(40, .85)
    pen.lineWidth = 1.3
    pen.beginPath()
    pen.moveTo(edgeX - 5.4, -3)
    pen.quadraticCurveTo(edgeX, eyes ? -7 : -.6, edgeX + 5.4, -3)
    pen.stroke()
  }
  soft(pen, turned * 1.3 + 3.5, 9, 4.5, 11, 110, .45)
  soft(pen, turned * 1.3, 14, 7, 3.2, 72, .65)
  soft(pen, turned * 1.3 - 1, 6, 2.6, 9, 255, .6)
  pen.strokeStyle = grayish(70, .9)
  pen.lineWidth = 1.9
  pen.beginPath()
  pen.moveTo(turned - 9 - smile * 3, 25 - smile * 2.6)
  pen.quadraticCurveTo(turned, 26 + smile * 5, turned + 9 + smile * 3, 25 - smile * 2.6)
  pen.stroke()
  soft(pen, turned, 30, 8, 2.6, 100, .45)
  pen.restore()
  shape(pen, hair, pen => {
    pen.moveTo(-30, -2)
    pen.bezierCurveTo(-37, -52, 37, -52, 30, -2)
    pen.quadraticCurveTo(28, -18, 19, -25)
    pen.quadraticCurveTo(0, long ? -33 : -28, -19, -25)
    pen.quadraticCurveTo(-28, -18, -30, -2)
  })
  soft(pen, -8, -36, 17, 7, hair + 70, .5)
  for (let i = 0; i < 110; i++) {
    const tilt = dice.between(-1, 1)
    const lean = -27 + tilt * tilt * 21 + dice.between(-3, 5.5) + (long ? -3 : 0)
    const v = hair * dice.between(.55, 1.15) + (dice.chance(.22) ? 34 : 0)
    pen.strokeStyle = grayish(Math.min(235, v), .8)
    pen.lineWidth = dice.between(.7, 1.7)
    pen.beginPath()
    pen.moveTo(tilt * 17 + dice.between(-3, 3), -45 + tilt * tilt * 9 + dice.between(-2.5, 2))
    pen.quadraticCurveTo(tilt * 32, -41 + tilt * tilt * 12, tilt * 29.5 + dice.between(-3, 3) + 2, lean)
    pen.stroke()
  }
  if (beard) {
    for (let i = 0; i < 260; i++) {
      const turn = dice.between(-1.5, 1.5)
      const distance = dice.between(.5, 1)
      if (distance < .72 && Math.abs(turn) > .5) continue
      pen.fillStyle = grayish(hair, .5 * beard + .1)
      pen.fillRect(Math.sin(turn) * 25 * distance, 10 + Math.cos(turn) * 31 * distance, .9, 1.3)
    }
  }
  if (long) {
    for (let i = 0; i < 40; i++) {
      const side = dice.pick([-1, 1])
      pen.strokeStyle = grayish(Math.min(235, hair * dice.between(.6, 1.3) + 12), .7)
      pen.lineWidth = dice.between(.8, 1.8)
      pen.beginPath()
      pen.moveTo(side * dice.between(25, 33), -22)
      pen.quadraticCurveTo(side * dice.between(29, 41), 18, side * dice.between(26, 39), dice.between(48, 66))
      pen.stroke()
    }
  }
  pen.restore()
}

const HIM = { hair: 46, beard: .5, coat: 58 }

const POSE = [{ look: 0, eyes: 1.25 }, { look: -.8, tilt: -.06 }, { eyes: 0, tilt: .03 }, { smile: .55, tilt: .05 }, {
  look: .7,
  tilt: .04,
  eyes: .8
}, { smile: .2, y: 88 }]

function strip(dice, frames) { // frames: four functions that draw into W x H
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  canvas.width = 4 * WIDE + 5 * GRAIN
  canvas.height = HIGH + 2 * GRAIN
  pen.fillStyle = '#e9e4d6'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  frames.forEach((frame, i) => {
    pen.save()
    pen.translate(GRAIN + i * (WIDE + GRAIN), GRAIN)
    pen.beginPath()
    pen.rect(0, 0, WIDE, HIGH)
    pen.clip()
    frame(pen)
    pen.globalAlpha = .3
    for (const [armX, armY] of [[1.1, .3], [-1, .6], [.2, -1.1]]) {
      pen.drawImage(canvas, GRAIN + i * (WIDE + GRAIN), GRAIN, WIDE, HIGH, armX, armY, WIDE, HIGH)
    }
    pen.globalAlpha = 1
    soft(pen, WIDE / 2, HIGH * .42, 80, 95, 255, .14)
    const radialGradient = pen.createRadialGradient(WIDE / 2, HIGH * .45, 60, WIDE / 2, HIGH * .5, 135)
    radialGradient.addColorStop(0, 'rgba(0,0,0,0)')
    radialGradient.addColorStop(1, 'rgba(0,0,0,.6)')
    pen.fillStyle = radialGradient
    pen.fillRect(0, 0, WIDE, HIGH)
    pen.restore()
  })
  const imageData = pen.getImageData(0, 0, canvas.width, canvas.height)
  const dots = imageData.data
  for (let i = 0; i < dots.length; i += 4) {
    const grain = (dice.random() - .5) * 20
    for (let index = 0; index < 3; index++) dots[i + index] += grain
  }
  pen.putImageData(imageData, 0, 0)
  for (let i = 0; i < 5; i++) {
    soft(pen, dice.between(0, canvas.width), dice.between(0, canvas.height), dice.between(12, 50), dice.between(5, 22),
      150, .16)
  }
  return canvas.toDataURL('image/jpeg', .75)
}

const OWN = [ // what is wrong with a strip, and what he thinks. Taken in turn
  ['gap', 'Four pictures of a man you nearly know. In the last one, the curtain behind you is open by a hand’s width.'],
  ['', 'You try to look the way you feel. The machine will not have it.'],
  ['empty', 'In the third picture the stool is empty. You did not get up.'],
  ['', 'You look rested, or the paper is kind.'],
  ['beside', 'There is a shoulder at the edge of the last picture. The booth is made for one.'],
  ['', 'The same four faces. You are beginning to like him.'],
  ['late', 'It has taken a fifth. You had already pulled the curtain when you heard it go.']
]

const LEFT = [ // strips people left in the tray
  ['Two of them, squeezed on to one stool. By the fourth picture they have forgotten the camera.', dice => {
    const her = { hair: dice.between(20, 120), long: 1, coat: dice.between(40, 150), tint: .82 }
    const other = { hair: dice.between(20, 90), coat: dice.between(30, 110), tint: .86,
      beard: dice.chance(.4) ? .5 : 0 }
    return [0, 1, 2, 3].map(i => pen => {
      cloth(pen, dice)
      person(pen, dice, { ...other, at: 104 - i * 3, y: 78, look: i > 1 ? -1 : 0, smile: .3 + i * .2,
        tilt: -.02 - i * .06 })
      person(pen, dice, { ...her, at: 44 + i * 4, y: 90, look: i === 3 ? 1 : 0, smile: .4 + i * .2, tilt: .03 + i * .05,
        eyes: i === 2 ? 0 : 1 })
    })
  }],
  ['A child, too short for the camera. Somebody has lifted them up for the last one.', dice => {
    const who = { hair: dice.between(20, 130), coat: dice.between(90, 180), tint: .66, smile: .9,
      long: dice.whole(0, 1), skin: 215 }
    return [178, 160, 168, 98].map((y, i) => pen => {
      cloth(pen, dice)
      person(pen, dice, { ...who, at: 75 + (i % 2) * 6 - 3, y, tilt: [.1, -.1, .16, 0][i], look: [0, .5, -.5, 0][i],
        eyes: 1.2 })
      if (i === 3) {
        for (const side of [-1, 1]) { soft(pen, 75 + side * 26, 160, 13, 9, 190, 1, .5) }
      }
    })
  }],
  ['The same face four times, very serious. For a pass, perhaps. On the back: NOT GOOD ENOUGH. AGAIN.', dice => {
    const who = { hair: dice.between(20, 140), coat: 30, beard: dice.chance(.3) ? .6 : 0, long: dice.whole(0, 1) }
    return [0, 1, 2, 3].map(i => pen => {
      cloth(pen, dice)
      person(pen, dice, { ...who, tilt: [.02, 0, -.015, .005][i], at: 75 + i })
    })
  }],
  ['Four pictures of an empty stool. The paper is still damp.', dice =>
    [0, 1, 2, 3].map(() => pen => {
      cloth(pen, dice)
    }), 1],
  ['An old face, hair combed for the occasion. The last picture is only a hand, waving.', dice => {
    const who = { hair: 205, coat: 70, skin: 190, long: dice.whole(0, 1) }
    return [0, 1, 2, 3].map(i => pen => {
      cloth(pen, dice)
      if (i < 3) {
        person(pen, dice, { ...who, smile: .3 + i * .3, tilt: i * .03, eyes: .8 })
      } else {
        shape(pen, 68, side => side.rect(52, 142, 46, 60))
        shape(pen, 200, path => {
          path.ellipse(75, 112, 24, 28, 0, 0, 7)
        })
        pen.lineCap = 'round'
        pen.strokeStyle = grayish(200)
        pen.lineWidth = 11
        for (const [x0, y0, x1, y1] of [[58, 98, 47, 56], [69, 90, 65, 42], [81, 90, 84, 42], [92, 98, 102, 56], [54,
          122, 32, 100]])
        {
          pen.beginPath()
          pen.moveTo(x0, y0)
          pen.lineTo(x1, y1)
          pen.stroke()
        }
        soft(pen, 72, 112, 22, 24, 250, .5)
        soft(pen, 88, 126, 14, 18, 110, .4)
      }
    })
  }]
]

export class Booth {
  constructor(game) {
    this.game = game
  }
  id(u) {
    return u.room.id + ':' + u.number
  }

  target(u) {
    const game = this.game
    const save = game.save
    const booths = save.booths ||= {}
    const kind = this.id(u)
    if (u.type === 'tray') {
      return booths[kind]
        ? { label: 'The tray', sub: 'Empty', act: () => game.ui.say('Nothing more. A smell of vinegar.', 4) }
        : { label: 'Take the strip', sub: 'Somebody left it in the tray', act: () => {
          booths[kind] = 1
          const dice = diceFor('left behind', u.room.room.seed)
          const chosen = LEFT[
            (save.felt.left = (save.felt.left || 0) + 1) > LEFT.length
              ? dice.whole(0, LEFT.length - 1)
              : (save.felt.left * 3 + 1) % LEFT.length
          ]
          if (chosen[2]) save.hints++
          game.audio.pick()
          this.show(strip(dice, chosen[1](dice)), chosen[0], 'left:' + kind)
        } }
    }
    return u.on
      ? { label: 'Sit for a picture', act: () => this.sit(u) }
      : { label: 'The photo booth',
        act: () => game.ui.say('No light behind the glass. The curtain still runs well on its rings.', 5) }
  }

  sit(use) {
    const game = this.game
    const player = game.player
    game.sit = { use, back: [...player.pos], time: 0, health: game.save.health, count: 0, booth: 1, shot: 0 }
    player.pos = [use.worldPos[0], use.worldPos[1] - .6, use.worldPos[2]]
    player.velocity = [0, 0, 0]
    player.moving = 0
    player.stepped = null
    player.yaw = use.face
    player.pitch = .02
    game.audio.noise(null, .12, .5, 3200, .9, 'bandpass', .3, .12, 2200)
    game.ui.say('You pull the curtain. Behind the glass, something starts to hum.', 4)
  }

  tick(session) { // four flashes, a wait, and the strip
    const game = this.game
    const audio = game.audio
    if (session.shot < 4 && session.time > 2.6 + session.shot * 1.5) {
      session.shot++
      audio.clunk(null)
      audio.noise(null, .16, .12, 5200, .7, 'highpass')
      game.ui.flash()
    } else if (session.shot === 4 && session.time > 8.6) {
      session.shot = 5
      audio.noise(null, .1, 1.7, 240, 2, 'bandpass', .4, .2)
      game.ui.say('It thinks it over.', 3)
    } else if (session.shot === 5 && session.time > 11.4) {
      session.shot = 6
      audio.pick()
      this.give()
    }
  }

  give() {
    const game = this.game
    const save = game.save
    const booth = save.felt.booth = (save.felt.booth || 0) + 1
    const [odd, text] = OWN[(booth - 1) % OWN.length]
    const dice = diceFor('poses', booth)
    const pos = dice.shuffle([...POSE])
    pos[0] = booth === 1 ? POSE[0] : pos[0]
    this.show(strip(dice, [0, 1, 2, 3].map(i => x => {
      cloth(x, dice, odd === 'gap' && i === 3 ? 22 : 0)
      if (odd === 'beside' && i === 3) {
        shape(x, 30, pen => {
          pen.moveTo(WIDE, 84)
          pen.quadraticCurveTo(WIDE - 30, 96, WIDE - 34, HIGH)
          pen.lineTo(WIDE, HIGH)
        })
        soft(x, WIDE - 12, 118, 20, 30, 74, .5)
      }
      if (odd === 'empty' && i === 2 || odd === 'late' && i === 3) return
      person(x, dice, { ...HIM, ...pos[i], at: 75 + dice.between(-5, 5) })
    })), text, 'booth' + booth)
    if (odd) save.hints++
    save.rest = Math.min(100, save.rest + 1)
  }

  show(img, text, id) {
    const game = this.game
    const save = game.save
    keep({ id, img, at: id[0] === 'l' ? 'Left in a photo booth' : 'You, in a photo booth',
      day: 1 + Math.floor(save.hours / 24) })
    game.ui.page(img, 'Four small photographs. ' + text)
    game.ui.say(text, 9)
    game.store()
  }
}
