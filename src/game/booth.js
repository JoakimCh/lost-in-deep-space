// The photo booth: a stool, a curtain, four flashes, and a strip of four small pictures. The first strip is almost only
// him.
// A strip somebody left lies in the tray, once per booth. Everything is drawn here, in grey, soft and too bright, the
// way those machines did it.
import { keep } from './sketch.js'
import { diceFor } from '../lib/chance.js'

const W = 150
const H = 190
const G = 10
const g255 = (v, a = 1) => `rgba(${v * 1.02 | 0},${v | 0},${v * .93 | 0},${a})`

const soft = (x, cx, cy, rx, ry, v, a = 1, hard = 0) => {
  x.save()
  x.translate(cx, cy)
  x.scale(rx, ry)
  const q = x.createRadialGradient(0, 0, hard, 0, 0, 1)
  q.addColorStop(0, g255(v, a))
  q.addColorStop(1, g255(v, 0))
  x.fillStyle = q
  x.beginPath()
  x.arc(0, 0, 1, 0, 7)
  x.fill()
  x.restore()
}

const shape = (x, v, f) => {
  x.fillStyle = typeof v === 'number' ? g255(v) : v
  x.beginPath()
  f(x)
  x.fill()
}

// the curtain behind, in folds. gap: how far somebody has drawn it aside
function cloth(x, r, gap = 0) {
  for (let i = 0; i < W; i++) {
    const v = 92 + 26 * Math.sin(i * .37 + r.s % 7) + 10 * Math.sin(i * .91)
    x.fillStyle = g255(v)
    x.fillRect(i, 0, 1, H)
  }
  if (gap) {
    const a = W - 30 - gap
    x.fillStyle = g255(9)
    x.beginPath()
    x.moveTo(a + 5, 0)
    x.lineTo(a + 5 + gap, 0)
    x.lineTo(a + gap - 1, H)
    x.lineTo(a - 3, H)
    x.fill()
    x.fillStyle = g255(150, .5)
    x.fillRect(a + 2, 0, 1.6, H)
  }
}

// o: at, y, k size, look -1..1, eyes 1 open 0 shut, smile 0..1, hair, beard, coat, long, tilt
function person(x, r, o) {
  const { at = 75, y = 82, k = 1, look = 0, eyes = 1, smile = 0, hair = 40, beard = 0, coat = 45, long = 0, tilt = 0,
    skin = 205 } = o
  x.save()
  x.translate(at, y)
  x.rotate(tilt)
  x.scale(k, k)
  if (long) {
    shape(x, hair, q => {
      q.moveTo(-33, -14)
      q.quadraticCurveTo(-46, 40, -36, 62)
      q.lineTo(36, 62)
      q.quadraticCurveTo(46, 40, 33, -14)
    })
  }
  shape(x, coat, q => {
    q.moveTo(-70, 220)
    q.lineTo(-66, 118)
    q.quadraticCurveTo(-62, 70, -25, 58)
    q.lineTo(25, 58)
    q.quadraticCurveTo(62, 70, 66, 118)
    q.lineTo(70, 220)
  })
  soft(x, -34, 80, 26, 34, coat + 40, .5)
  soft(x, 34, 80, 26, 34, coat + 28, .4)
  shape(x, skin * .7, q => {
    q.moveTo(-14, 28)
    q.lineTo(-17, 58)
    q.lineTo(0, 72)
    q.lineTo(17, 58)
    q.lineTo(14, 28)
  })
  soft(x, 0, 40, 18, 11, 60, .6)
  x.strokeStyle = g255(coat * .5)
  x.lineWidth = 2
  x.beginPath()
  x.moveTo(-19, 55)
  x.lineTo(0, 78)
  x.lineTo(19, 55)
  x.stroke()
  for (const s of [-1, 1]) soft(x, s * 29.5, 2, 5.5, 9, skin * .8, 1, .6)
  const face = q => {
    q.moveTo(-28, -10)
    q.bezierCurveTo(-30, 14, -23, 34, -9, 42)
    q.quadraticCurveTo(0, 45, 9, 42)
    q.bezierCurveTo(23, 34, 30, 14, 28, -10)
    q.bezierCurveTo(27, -42, -27, -42, -28, -10)
  }
  shape(x, skin, face)
  x.save()
  x.beginPath()
  face(x)
  x.clip()
  soft(x, 0, -6, 26, 34, 250, .5)
  soft(x, -31, 12, 15, 38, 60, .75)
  soft(x, 31, 12, 17, 38, 48, .85)
  soft(x, -16, 20, 9, 13, 95, .5)
  soft(x, 16, 20, 9, 13, 90, .55)
  soft(x, 0, 45, 24, 8, 70, .6)
  soft(x, 0, -30, 30, 9, 60, .5)
  if (beard) {
    soft(x, 0, 38, 27, 17, 62, beard)
    soft(x, 0, 21, 13, 5, 80, beard * .75)
  }
  const L = look * 5
  for (const s of [-1, 1]) {
    const ex = s * 11.5 + L
    soft(x, ex, -4, 9, 6.5, 92, .75)
    x.strokeStyle = g255(hair * .8 + 12, .8)
    x.lineWidth = 2.4
    x.beginPath()
    x.moveTo(ex - 7, -11 + s * .8)
    x.quadraticCurveTo(ex, -14.5, ex + 7, -11 - s * .8)
    x.stroke()
    if (eyes) {
      x.fillStyle = g255(232)
      x.beginPath()
      x.ellipse(ex, -3.4, 5, 2.5 * eyes, 0, 0, 7)
      x.fill()
      x.fillStyle = g255(24)
      x.beginPath()
      x.arc(ex + look * 2.4, -3.5, 2.3, 0, 7)
      x.fill()
      x.fillStyle = g255(255)
      x.fillRect(ex + look * 2.4 - .4, -4.8, 1.2, 1.2)
    }
    x.strokeStyle = g255(40, .85)
    x.lineWidth = 1.3
    x.beginPath()
    x.moveTo(ex - 5.4, -3)
    x.quadraticCurveTo(ex, eyes ? -7 : -.6, ex + 5.4, -3)
    x.stroke()
  }
  soft(x, L * 1.3 + 3.5, 9, 4.5, 11, 110, .45)
  soft(x, L * 1.3, 14, 7, 3.2, 72, .65)
  soft(x, L * 1.3 - 1, 6, 2.6, 9, 255, .6)
  x.strokeStyle = g255(70, .9)
  x.lineWidth = 1.9
  x.beginPath()
  x.moveTo(L - 9 - smile * 3, 25 - smile * 2.6)
  x.quadraticCurveTo(L, 26 + smile * 5, L + 9 + smile * 3, 25 - smile * 2.6)
  x.stroke()
  soft(x, L, 30, 8, 2.6, 100, .45)
  x.restore()
  shape(x, hair, q => {
    q.moveTo(-30, -2)
    q.bezierCurveTo(-37, -52, 37, -52, 30, -2)
    q.quadraticCurveTo(28, -18, 19, -25)
    q.quadraticCurveTo(0, long ? -33 : -28, -19, -25)
    q.quadraticCurveTo(-28, -18, -30, -2)
  })
  soft(x, -8, -36, 17, 7, hair + 70, .5)
  for (let i = 0; i < 110; i++) {
    const a = r.r(-1, 1)
    const e = -27 + a * a * 21 + r.r(-3, 5.5) + (long ? -3 : 0)
    const v = hair * r.r(.55, 1.15) + (r.chance(.22) ? 34 : 0)
    x.strokeStyle = g255(Math.min(235, v), .8)
    x.lineWidth = r.r(.7, 1.7)
    x.beginPath()
    x.moveTo(a * 17 + r.r(-3, 3), -45 + a * a * 9 + r.r(-2.5, 2))
    x.quadraticCurveTo(a * 32, -41 + a * a * 12, a * 29.5 + r.r(-3, 3) + 2, e)
    x.stroke()
  }
  if (beard) {
    for (let i = 0; i < 260; i++) {
      const a = r.r(-1.5, 1.5)
      const d = r.r(.5, 1)
      if (d < .72 && Math.abs(a) > .5) continue
      x.fillStyle = g255(hair, .5 * beard + .1)
      x.fillRect(Math.sin(a) * 25 * d, 10 + Math.cos(a) * 31 * d, .9, 1.3)
    }
  }
  if (long) {
    for (let i = 0; i < 40; i++) {
      const q = r.pick([-1, 1])
      x.strokeStyle = g255(Math.min(235, hair * r.r(.6, 1.3) + 12), .7)
      x.lineWidth = r.r(.8, 1.8)
      x.beginPath()
      x.moveTo(q * r.r(25, 33), -22)
      x.quadraticCurveTo(q * r.r(29, 41), 18, q * r.r(26, 39), r.r(48, 66))
      x.stroke()
    }
  }
  x.restore()
}

const HIM = { hair: 46, beard: .5, coat: 58 }

const POSE = [{ look: 0, eyes: 1.25 }, { look: -.8, tilt: -.06 }, { eyes: 0, tilt: .03 }, { smile: .55, tilt: .05 }, {
  look: .7,
  tilt: .04,
  eyes: .8
}, { smile: .2, y: 88 }]

export function strip(r, frames) { // frames: four functions that draw into W x H
  const c = document.createElement('canvas')
  const x = c.getContext('2d')
  c.width = 4 * W + 5 * G
  c.height = H + 2 * G
  x.fillStyle = '#e9e4d6'
  x.fillRect(0, 0, c.width, c.height)
  frames.forEach((f, i) => {
    x.save()
    x.translate(G + i * (W + G), G)
    x.beginPath()
    x.rect(0, 0, W, H)
    x.clip()
    f(x)
    x.globalAlpha = .3
    for (const [a, b] of [[1.1, .3], [-1, .6], [.2, -1.1]]) {
      x.drawImage(c, G + i * (W + G), G, W, H, a, b, W, H)
    }
    x.globalAlpha = 1
    soft(x, W / 2, H * .42, 80, 95, 255, .14)
    const v = x.createRadialGradient(W / 2, H * .45, 60, W / 2, H * .5, 135)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, 'rgba(0,0,0,.6)')
    x.fillStyle = v
    x.fillRect(0, 0, W, H)
    x.restore()
  })
  const D = x.getImageData(0, 0, c.width, c.height)
  const d = D.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (r.f() - .5) * 20
    for (let q = 0; q < 3; q++) d[i + q] += n
  }
  x.putImageData(D, 0, 0)
  for (let i = 0; i < 5; i++) {
    soft(x, r.r(0, c.width), r.r(0, c.height), r.r(12, 50), r.r(5, 22), 150, .16)
  }
  return c.toDataURL('image/jpeg', .75)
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
  ['Two of them, squeezed on to one stool. By the fourth picture they have forgotten the camera.', r => {
    const a = { hair: r.r(20, 120), long: 1, coat: r.r(40, 150), k: .82 }
    const b = { hair: r.r(20, 90), coat: r.r(30, 110), k: .86, beard: r.chance(.4) ? .5 : 0 }
    return [0, 1, 2, 3].map(i => x => {
      cloth(x, r)
      person(x, r, { ...b, at: 104 - i * 3, y: 78, look: i > 1 ? -1 : 0, smile: .3 + i * .2, tilt: -.02 - i * .06 })
      person(x, r, { ...a, at: 44 + i * 4, y: 90, look: i === 3 ? 1 : 0, smile: .4 + i * .2, tilt: .03 + i * .05,
        eyes: i === 2 ? 0 : 1 })
    })
  }],
  ['A child, too short for the camera. Somebody has lifted them up for the last one.', r => {
    const a = { hair: r.r(20, 130), coat: r.r(90, 180), k: .66, smile: .9, long: r.i(0, 1), skin: 215 }
    return [178, 160, 168, 98].map((y, i) => x => {
      cloth(x, r)
      person(x, r, { ...a, at: 75 + (i % 2) * 6 - 3, y, tilt: [.1, -.1, .16, 0][i], look: [0, .5, -.5, 0][i],
        eyes: 1.2 })
      if (i === 3) {
        for (const q of [-1, 1]) { soft(x, 75 + q * 26, 160, 13, 9, 190, 1, .5) }
      }
    })
  }],
  ['The same face four times, very serious. For a pass, perhaps. On the back: NOT GOOD ENOUGH. AGAIN.', r => {
    const a = { hair: r.r(20, 140), coat: 30, beard: r.chance(.3) ? .6 : 0, long: r.i(0, 1) }
    return [0, 1, 2, 3].map(i => x => {
      cloth(x, r)
      person(x, r, { ...a, tilt: [.02, 0, -.015, .005][i], at: 75 + i })
    })
  }],
  ['Four pictures of an empty stool. The paper is still damp.', r =>
    [0, 1, 2, 3].map(() => x => {
      cloth(x, r)
    }), 1],
  ['An old face, hair combed for the occasion. The last picture is only a hand, waving.', r => {
    const a = { hair: 205, coat: 70, skin: 190, long: r.i(0, 1) }
    return [0, 1, 2, 3].map(i => x => {
      cloth(x, r)
      if (i < 3) {
        person(x, r, { ...a, smile: .3 + i * .3, tilt: i * .03, eyes: .8 })
      } else {
        shape(x, 68, q => q.rect(52, 142, 46, 60))
        shape(x, 200, q => {
          q.ellipse(75, 112, 24, 28, 0, 0, 7)
        })
        x.lineCap = 'round'
        x.strokeStyle = g255(200)
        x.lineWidth = 11
        for (const [a, b, e, f] of [[58, 98, 47, 56], [69, 90, 65, 42], [81, 90, 84, 42], [92, 98, 102, 56], [54, 122,
          32, 100]])
        {
          x.beginPath()
          x.moveTo(a, b)
          x.lineTo(e, f)
          x.stroke()
        }
        soft(x, 72, 112, 22, 24, 250, .5)
        soft(x, 88, 126, 14, 18, 110, .4)
      }
    })
  }]
]

export class Booth {
  constructor(game) {
    this.g = game
  }
  id(u) {
    return u.room.id + ':' + u.n
  }

  target(u) {
    const g = this.g
    const s = g.save
    const B = s.booths ||= {}
    const k = this.id(u)
    if (u.t === 'tray') {
      return B[k]
        ? { label: 'The tray', sub: 'Empty', f: () => g.ui.say('Nothing more. A smell of vinegar.', 4) }
        : { label: 'Take the strip', sub: 'Somebody left it in the tray', f: () => {
          B[k] = 1
          const r = diceFor('left behind', u.room.room.seed)
          const L = LEFT[
            (s.felt.left = (s.felt.left || 0) + 1) > LEFT.length
              ? r.i(0, LEFT.length - 1)
              : (s.felt.left * 3 + 1) % LEFT.length
          ]
          if (L[2]) s.hints++
          g.audio.pick()
          this.show(strip(r, L[1](r)), L[0], 'left:' + k)
        } }
    }
    return u.on
      ? { label: 'Sit for a picture', f: () => this.sit(u) }
      : { label: 'The photo booth',
        f: () => g.ui.say('No light behind the glass. The curtain still runs well on its rings.', 5) }
  }

  sit(u) {
    const g = this.g
    const P = g.pl
    g.sit = { u, back: [...P.p], t: 0, hp: g.save.health, n: 0, booth: 1, shot: 0 }
    P.p = [u.w[0], u.w[1] - .6, u.w[2]]
    P.v = [0, 0, 0]
    P.moving = 0
    P.stepped = null
    P.yaw = u.face
    P.pitch = .02
    g.audio.noise(null, .12, .5, 3200, .9, 'bandpass', .3, .12, 2200)
    g.ui.say('You pull the curtain. Behind the glass, something starts to hum.', 4)
  }

  tick(q) { // four flashes, a wait, and the strip
    const g = this.g
    const A = g.audio
    if (q.shot < 4 && q.t > 2.6 + q.shot * 1.5) {
      q.shot++
      A.clunk(null)
      A.noise(null, .16, .12, 5200, .7, 'highpass')
      g.ui.flash()
    } else if (q.shot === 4 && q.t > 8.6) {
      q.shot = 5
      A.noise(null, .1, 1.7, 240, 2, 'bandpass', .4, .2)
      g.ui.say('It thinks it over.', 3)
    } else if (q.shot === 5 && q.t > 11.4) {
      q.shot = 6
      A.pick()
      this.give()
    }
  }

  give() {
    const g = this.g
    const s = g.save
    const n = s.felt.booth = (s.felt.booth || 0) + 1
    const [odd, t] = OWN[(n - 1) % OWN.length]
    const r = diceFor('poses', n)
    const P = r.shuffle([...POSE])
    P[0] = n === 1 ? POSE[0] : P[0]
    this.show(strip(r, [0, 1, 2, 3].map(i => x => {
      cloth(x, r, odd === 'gap' && i === 3 ? 22 : 0)
      if (odd === 'beside' && i === 3) {
        shape(x, 30, q => {
          q.moveTo(W, 84)
          q.quadraticCurveTo(W - 30, 96, W - 34, H)
          q.lineTo(W, H)
        })
        soft(x, W - 12, 118, 20, 30, 74, .5)
      }
      if (odd === 'empty' && i === 2 || odd === 'late' && i === 3) return
      person(x, r, { ...HIM, ...P[i], at: 75 + r.r(-5, 5) })
    })), t, 'booth' + n)
    if (odd) s.hints++
    s.rest = Math.min(100, s.rest + 1)
  }

  show(img, t, id) {
    const g = this.g
    const s = g.save
    keep({ id, img, at: id[0] === 'l' ? 'Left in a photo booth' : 'You, in a photo booth',
      day: 1 + Math.floor(s.hours / 24) })
    g.ui.page(img, 'Four small photographs. ' + t)
    g.ui.say(t, 9)
    g.store()
  }
}
