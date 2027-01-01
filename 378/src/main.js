import { Renderer } from './render/renderer.js'
import { BUILD } from './build.js'
import { Gfx } from './render/gfx.js'
import { picked } from './render/pick.js'
import { UI, fullscreen } from './game/ui.js'
import { Audio } from './game/audio.js'
import { Input } from './game/input.js'
import { Game } from './game/game.js'
import { loadSave, saveKey } from './game/save.js'
import { Tour } from './game/tour.js'
import { leaveLife } from './game/death.js'
import { burn } from './game/sketch.js'
import { loadConfig, planning, planTime, devPanel, findRoom } from './game/dev.js'
import { allRooms } from './ship/sections.js'
import { Waking } from './game/waking.js'
import { HOME } from './ship/core.js'
import { seedPlay } from './lib/chance.js'
import { restart } from './lib/clock.js'

const cfg = loadConfig()
const query = new URLSearchParams(location.search)

const store = { get: key => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}, set: (key, v) => {
  try {
    localStorage.setItem(key, v)
  } catch {}
} }

// a setting that is a number. Whatever cannot be read counts as never set
const numberKept = (key, usual) => {
  const kept = Number.parseFloat(store.get(key))
  return Number.isFinite(kept) ? kept : usual
}

let picture = null // the renderer, once there is one
const mobile = matchMedia('(pointer:coarse)').matches
const gfx = Gfx.read(query.get('gfx') || query.get('q') || store.get('erebos.gfx'), mobile ? 'low' : 'medium')
// models.html and texture-lab.html: the same game with nobody in it, and a page for looking at things on top
const canvas = document.getElementById('c')
const screen = new UI()
const audio = new Audio()
const page = { models: './models.js', textures: './lab/index.js' }[document.documentElement.dataset.page]
const test = query.has('test') || !!page
let game
let input
let running = false
let held = false
let last = 0
let slow = 0
let fast = 0
let drawn = 0
let since = 0
let ceiling = 9
let ceilingUntil = 0
let perf = store.get('erebos.perf') === '1'
const times = []

function applyGraphics() {
  store.set('erebos.gfx', String(gfx))
  if (!picture) return
  const { scale, auto } = picture.tier
  picture.tune()
  if (scale === picture.tier.scale && auto === picture.tier.auto) return
  // A new resolution choice starts fresh. The old ceiling could even lower sharpness during fast frames.
  times.length =
    slow =
    fast =
    ceilingUntil =
      0
  ceiling = 9
}

function frame(now) {
  if (!running) return
  requestAnimationFrame(frame)
  if (held) return
  const raw = (now - last) / 1000
  last = now
  if (document.hidden) return
  const dt = Math.min(.05, Math.max(.001, raw))
  if (game.still && screen.shut()) {
    if (now - drawn < 1000 || now - since < 250 && now - drawn < 100) return
    drawn = now
    times.length = 0
    return game.update(.001)
  }
  since = drawn = now
  game.update(dt)
  // dynamic resolution. Every change rebuilds the picture buffers, a hitch of its own: so it follows the typical frame,
  // never single hitches, and does not climb back to a size that proved too much
  if (raw < .25) {
    times.push(raw * 1000)
    if (perf) screen.perf(raw * 1000, performance.now() - now, game)
  }
  if (times.length >= 60) {
    const time = times.sort((a, b) => a - b)[30]
    const renderer = game.renderer
    times.length = 0
    slow = time > 24 ? slow + 1 : 0
    fast = time < 17.6 ? fast + 1 : 0
    if (last > ceilingUntil) ceiling = 9
    const scale = !renderer.tier.auto
      ? renderer.tier.scale
      : slow >= 2
      ? Math.max(renderer.tier.scale * .55, Math.min(renderer.tier.scale, .3),
        /* below that nothing can be made out any more */ renderer.scale * .86)
      : fast >= 6
      ? Math.min(renderer.tier.scale, renderer.scale * 1.12, ceiling)
      : renderer.scale
    if (Math.abs(scale - renderer.scale) > .02) {
      if (scale < renderer.scale) {
        ceiling = renderer.scale * .97
        ceilingUntil = last + 9e4
      }
      renderer.scale = scale
      renderer.resize()
      slow = fast = 0
    }
  }
}

// behind the start menu, or the bag, map and settings, once everything else is made ready
async function tryBoth(renderer) {
  const pick = renderer.pick
  const ready = () => !renderer.wait.size && !game.later.length
  const free = () => !document.hidden && (game.paused && !screen.titleScreen.classList.contains('hide') || !!game.still)
  while (pick?.need) {
    await new Promise(done => setTimeout(done, 700))
    if (!free() || !ready()) continue
    try {
      const found = await pick.run(free, v => {
        held = v
        if (!v) last = performance.now()
        times.length = 0
      })
      if (found) {
        console.log(
          `shaders: ${found.was ? 16 : 32}-bit ${found.ms} ms, ${found.was ? 32 : 16}-bit ${found.other} ms, ${
            found.half ? 16 : 32
          }-bit from the next start`
        )
      }
    } catch (error) {
      console.warn('shader test', error)
    }
  }
}

async function boot() {
  audio.vol = numberKept('erebos.vol', 1)
  audio.phone = mobile
  audio.simple = (store.get('erebos.sound') ?? (mobile ? 'simple' : 'full')) === 'simple'
  screen.opts = {
    gfx,
    started: String(gfx),
    onGfx: applyGraphics,
    restart: () => query.has('q') || query.has('gfx') ? location.search = '' : location.reload(),
    shaders: renderer => {
      const found = picked(store)
      return `${renderer.half ? 16 : 32}-bit shaders` +
        (found?.ms
          ? `, tested: 16 took ${found.was ? found.ms : found.other} ms, 32 took ${found.was ? found.other : found.ms}`
          : '')
    },
    sound: audio.simple ? 'simple' : 'full',
    onSound: v => {
      store.set('erebos.sound', v)
      location.reload()
    },
    get sens() {
      return numberKept('erebos.sens', 1)
    },
    set sens(sens) {
      store.set('erebos.sens', sens)
      if (input) input.sens = sens
    },
    get dusk() {
      return numberKept('erebos.dusk', .4)
    },
    set dusk(v) {
      store.set('erebos.dusk', v)
    },
    get vol() {
      return audio.vol
    },
    set vol(v) {
      store.set('erebos.vol', v)
      audio.volume(v)
    },
    get perf() {
      return perf
    },
    set perf(v) {
      perf = v
      store.set('erebos.perf', v ? '1' : '0')
      if (!v) screen.perf()
    },
    dev: () => game && screen.titleScreen.classList.contains('hide') ? game.dev() : devPanel(screen, null)
  }
  screen.title({
    ship: cfg.seed === HOME ? '' : cfg.seed,
    has: !!loadSave(),
    onStart: isNew => {
      audio.start()
      if (isNew) {
        game.player.pos = [0, 0, 0]
        leaveLife(game.save)
        try {
          localStorage.removeItem(saveKey())
          burn()
        } catch {}
        location.reload()
        return
      }
      screen.play()
      game.begin().then(() => {
        input.enabled = true
      })
      if (!screen.touch) input.lock(canvas)
    }
  })
  if (!navigator.gpu) {
    return screen.fail('This game needs WebGPU. Use a recent Chrome, Edge or Safari (iOS 26 or Android 12 and later).')
  }
  try {
    const wake = new Waking(screen, store, mobile)
    wake.step('surfaces')
    wake.draw([cfg.seed, ...['length', 'width', 'decks'].map(value => query.get(value)), BUILD.n].join(), planning)
    const thisPicture = picture = new Renderer(canvas, gfx)
    const byHand = query.get('half') ?? store.get('erebos.half')
    thisPicture.halves = (byHand ?? picked(store)?.half ?? (mobile ? 1 : 0)) == 1
    if (byHand === null && !test) thisPicture.picks = store /* pick.js finds out which is faster here */
    await thisPicture.init((state, part) => wake.part(part))
    thisPicture.onLost = message => {
      running = false
      screen.titleScreen.classList.remove('hide')
      screen.fail('The graphics device was lost. Reload to continue from your last save. ' + message)
    }
    wake.step('plan')
    const waited = performance.now()
    await planning
    if (planning) {
      console.log(
        `ship planned in ${Math.round(planTime.ms)} ms, waited ${Math.round(performance.now() - waited)} ms for it`
      )
    }
    wake.step('ship')
    await new Promise(done => setTimeout(done, 20)) /* let it be seen: what follows keeps this thread busy */
    game = window.erebos = new Game(thisPicture, screen, audio,
      test) /* a test page neither reads nor writes a save: every run starts from the same */
    input = new Input(screen, canvas, game.player)
    game.input = input
    input.armed = () => game.save.gun
    game.arms.hud()
    input.events = {
      use: () => game.use(),
      jump: () => {
        if (!game.paused && !game.sit) game.player.jump()
      },
      gun: () => game.arms.cycle(),
      reload: () => game.arms.reload(),
      aim: () => game.arms.aim(),
      raise: v => game.arms.raise(v),
      track: () => game.tracker.toggle(),
      fire: held => {
        game.arms.held = held
      },
      lamp: () => game.toggleLamp(),
      bag: () => game.bag(),
      map: () => game.openMap(),
      full: () => fullscreen.ok && fullscreen.toggle(),
      esc: () => {
        screen.crtClose?.()
        screen.close()
      }
    }
    input.sens = numberKept('erebos.sens', 1)
    addEventListener('resize', () => thisPicture.resize())
    addEventListener('visibilitychange', () => {
      if (document.hidden && input.enabled) game.store()
      audio.away(document.hidden)
      last = performance.now()
    })
    thisPicture.env.fade = 1
    const oneFrame = dt => game.update(dt)
    if (test) {
      await Promise.all([...thisPicture.wait])
      game.later.length = 0 /* or it gets into the measurements */
      window.G = { renderer: thisPicture, Tour, get world() {
        return game.world
      }, get player() {
        return game.player
      }, game, input, ui: screen, frame: oneFrame, again: seed => {
        restart()
        seedPlay(seed)
      }, find: findRoom, all: allRooms }
      if (page) (await import(page)).start(window.G, gfx)
      return
    }
    wake.step('rooms')
    for (let i = 0; i < 400; i++) {
      game.world.update(game.player.pos, .016, thisPicture.camera)
      game.later.shift()?.()
      await new Promise(done => setTimeout(done, 12))
      if (game.world.rooms.has(game.world.current?.id) && game.world.rooms.size >= 3) break
      wake.part(Math.min(.9, (game.world.rooms.size + (game.world.rooms.has(game.world.current?.id) ? 1 : 0)) / 4))
    }
    // Everything the first picture needs is made behind the loading screen, side by side (renderer.together). One after
    // the other took the old tablet ten seconds, at every start: the browser has too little
    // room to keep our shaders there (docs/SLOW-DEVICES.md, build 334)
    wake.step('shaders')
    await new Promise(done => setTimeout(done, 40))
    await thisPicture.together(() => game.update(.001))
    wake.step('picture')
    await thisPicture.device.queue.onSubmittedWorkDone()
    wake.done()
    // straight on after a death. Sound and mouse need a touch first: that is the browser's rule
    game.fadeTo = .35
    running = true
    last = performance.now()
    requestAnimationFrame(frame)
    screen.ready()
    // game/death.js leaves a note when the next life should begin at once. A browser may refuse us that store
    let again = null
    try {
      again = sessionStorage.getItem('erebos.again')
      sessionStorage.removeItem('erebos.again')
    } catch {}
    if (!again) (game.tour = new Tour(game)).start()
    tryBoth(thisPicture)
    if (again) {
      screen.play()
      game.paused = false
      game.fadeTo = 0
      input.enabled = true
      const first = () => {
        audio.start()
        removeEventListener('pointerdown', first)
        removeEventListener('keydown', first)
      }
      addEventListener('pointerdown', first)
      addEventListener('keydown', first)
    }
  } catch (error) {
    console.error(error)
    screen.fail('Could not start: ' + error.message)
  }
}

boot()
