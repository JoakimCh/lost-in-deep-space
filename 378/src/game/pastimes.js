// Sitting, reading, looking through a telescope, running on the treadmill, sketching.
import { luckOf, numberOf } from '../lib/chance.js'
import { LOOKS } from './lore.js'
import { wrap, clamp, percent } from '../lib/numbers.js'
import { BOOKS } from './books.js'
import { book, pencil, keep } from './sketch.js'
import { secOf } from './levels.js'
import { nameOf, sectionName } from '../ship/plan.js'
import { cap } from './dev.js'

const luck = luckOf('game')

// the telescopes at the lookouts: a round picture, a slow hand, and a view that comes into focus. Any step
// leaves
export function peer(game, use) {
  const save = game.save
  const player = game.player
  const otherScope = save.felt.scope = (save.felt.scope || 0) + 1
  const innerScope = use.room.room.open === 'z0' ? -1 : 1
  game.sit = { use, back: [...player.pos], time: 0, health: save.health, count: 0, scope: innerScope,
    height: player.height }
  player.velocity = [0, 0, 0]
  player.moving = 0
  player.stepped = null
  player.yaw = use.face
  player.pitch = -.03
  player.fine = .22
  document.body.classList.add('scope')
  game.audio.clunk(use.worldPos)
  const scope = LOOKS.scope
  game.ui.say(scope[(otherScope - 1) % scope.length] + (otherScope < 3 ? ' Walk to step back.' : ''), 6)
}

export function scoping(game) { // after the camera is placed: out past the railing, and narrow
  const sit = game.sit
  const renderer = game.renderer
  const camera = renderer.camera
  const scope = sit.scope
  const aspect = camera.aspect
  const player = game.player
  const out = scope > 0 ? Math.PI : 0
  const off = wrap(player.yaw - out)
  player.yaw = out + clamp(off, -1.05, 1.05)
  player.pitch = clamp(player.pitch, -.9, .9)
  const half = Math.tan(.145)
  camera.position.set(sit.use.worldPos[0] - renderer.origin[0], sit.use.worldPos[1] + .3,
    sit.use.worldPos[2] - renderer.origin[2] + scope * 2.4)
  camera.rotation.set(player.pitch + Math.sin(game.elapsed * .7) * .0012,
    player.yaw + Math.sin(game.elapsed * .43) * .0015, 0, 'YXZ')
  camera.fov = Math.atan(half * Math.max(1, 1 / aspect)) * 360 / Math.PI
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  renderer.far.aim = { dir: player.dir(), half }
}

export function unscope(game) {
  game.renderer.far.aim = null
  game.player.fine = 0
  document.body.classList.remove('scope')
  game.renderer.resize()
}

export function read(game, u) { // a different one every time, until there are none left
  const save = game.save
  const books = save.books ||= []
  const left = BOOKS.map((book, i) => i).filter(i => !books.includes(i))
  const i = left.length
    ? left[numberOf('book', u.room.room.seed, u.number, books.length) % left.length]
    : luck.pick(books)
  const [title, by, x] = BOOKS[i]
  if (left.length) books.push(i)
  game.audio.noise(null, .1, .35, 1800, .7, 'bandpass', .3, .08, 900)
  save.rest = percent(save.rest + 1)
  game.ui.say(
    `${title}, ${by}\n${x}${
      left.length === 1 ? '\nYou have read them all now. You begin to know the hands that wrote them.' : ''
    }`,
    9 + x.length / 26
  )
}

// sitting down, and the sketchbook
export function sitDown(game, use) {
  const save = game.save
  const roll = 'look_' + use.what
  const look = LOOKS[use.what] || ['']
  const log = save.felt[roll] = (save.felt[roll] || 0) + 1
  const player = game.player
  game.sit = { use, back: [...player.pos], time: 0, health: save.health, count: 0 }
  player.pos = [use.worldPos[0], use.worldPos[1] - .6, use.worldPos[2]]
  player.velocity = [0, 0, 0]
  player.moving = 0
  player.stepped = null
  if (use.face !== undefined) {
    player.yaw = use.face
    player.pitch = use.what === 'domeseat' ? .74 : 0
  }
  game.audio.noise(null, .1, .3, 420, .8, 'lowpass', .3, .05)
  game.ui.say(look[(log - 1) % look.length], 7)
}

export function sitting(game, dt, inp) { // looking is free; any step stands him up where he came from
  if (game.sit.use.what === 'tread') return tread(game, dt, inp)
  const sit = game.sit
  const player = game.player
  const save = game.save
  sit.time += dt
  if (sit.booth) game.booth.tick(sit)
  player.moving = 0
  player.stepped = null
  if (!sit.scope) player.height += ((sit.eye || 1.13) - player.height) * Math.min(1, dt * 5)
  if (sit.use.what === 'swing') {
    player.pos[2] = sit.use.worldPos[2] +
      Math.sin(sit.time * 2.3) * .16 * Math.min(1, sit.time) * Math.exp(-sit.time * .025)
  }
  if (!sit.scope && !sit.hide) save.rest = percent(save.rest + dt / 150 * 8)
  if (game.drawing) {
    scribble(game, dt)
    if (save.health > sit.health - 1) return
  }
  if (sit.time > .5 && Math.hypot(inp.x, inp.y) > .35 || save.health < sit.health - 1) {
    player.pos = sit.back
    game.sit = game.drawing = null
    if (sit.hide) {
      player.height = .9
      game.hideouts.done()
    }
    if (sit.scope) unscope(game)
  }
}

export function tread(game, dt, inp) { // forward: he runs, and stays where he is. Back or to the side: he steps off
  const sit = game.sit
  const player = game.player
  const save = game.save
  const moving = inp.y > .2 ? inp.run ? 3.7 : 2.4 : 0
  const before = sit.m || 0
  const walked = sit.m = before + moving * dt
  sit.time += dt
  player.height += (1.68 - player.height) * Math.min(1, dt * 5)
  player.moving = moving
  player.bob += moving * dt * 2.1
  player.step += moving * dt / .85
  player.stepped = null
  if (player.step > 1) {
    player.step -= 1
    game.audio.step('x')
    game.audio.noise(null, .05, .2, 190, 1, 'lowpass', .2, .03)
  }
  save.food = percent(save.food - moving * dt * .02)
  save.water = percent(save.water - moving * dt * .03)
  save.warmth = percent(save.warmth + moving * dt * .05)
  for (const [amount, title] of [[50, 'Fifty metres. The wall is as far away as when you started.'], [200,
    'Two hundred. You have found the rhythm. For a while you are only feet and breath.'], [500,
    'Five hundred metres. The ship is running too, under you, a good deal faster. You are both getting nowhere you can see.'],
    [1000, 'One kilometre. You raise your arms. In the empty room it does not feel silly at all.']])
  {
    if (before < amount && walked >= amount) game.ui.say(title, 7)
  }
  if (sit.time > .4 && (inp.y < -.35 || Math.abs(inp.x) > .6 && inp.y < .3) || save.health < sit.health - 1) {
    player.pos = sit.back
    player.moving = 0
    game.sit = null
    const ran = save.felt.ran || 0
    if (walked > 5) {
      save.felt.ran = Math.max(ran, walked)
      game.ui.say(
        walked > ran && ran
          ? `${Math.round(walked)} metres. Further than last time.`
          : `${Math.round(walked)} metres.`,
        4
      )
    }
  }
}

export function draw(game) {
  game.drawing = { time: 0, strokes: 0 }
  game.player.moving = 0
}

export function scribble(game, dt) {
  const drawing = game.drawing
  const audio = game.audio
  drawing.time += dt
  if (drawing.time > 0 && drawing.time > drawing.strokes * .17 && drawing.time < 2.9) {
    drawing.strokes++
    if (drawing.strokes % 6) {
      audio.noise(null, .035 + luck.random() * .03, .1 + luck.random() * .1, 2400 + luck.random() * 1800, 1.4,
        'bandpass', .12, .03)
    }
  }
  if (drawing.time > 3.1) drawing.now = 1
}

export async function drawn(game) { // right after the picture has been rendered
  const save = game.save
  const seat = game.sit
  const room = seat.use.room.room
  const sec = secOf(room.id).split(',').map(Number)
  const drawing = game.drawing
  drawing.now = 0
  drawing.time = -9
  const img = await pencil(game.renderer).catch(error => console.warn('no drawing', error))
  if (game.drawing === drawing) game.drawing = null
  if (!img) return game.ui.say('The pencil breaks. Another time.')
  const at = `${nameOf(room) ? cap(nameOf(room)) : 'A quiet place'}. ${cap(sectionName(...sec))}, deck ${room.cy}`
  const first = !book().length
  seat.count++
  save.hours += .4
  const log = keep({ id: room.id + ':' + seat.use.number, img, at, day: 1 + Math.floor(save.hours / 24) })
  game.ui.page(img, at)
  game.ui.say(
    first
      ? 'You find that you can still do this. The drawing goes in the notebook.'
      : ['You draw for a long while. The lines come easier than last time.',
        'It is not quite right. It is not wrong either.', 'When you look up, some time has passed.'][log % 3],
    7
  )
}
