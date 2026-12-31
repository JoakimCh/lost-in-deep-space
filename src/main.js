import { Renderer } from './render/renderer.js'
import { BUILD } from './build.js'
import { Gfx } from './render/gfx.js'
import { picked } from './render/pick.js'
import { UI, fullscreen } from './game/ui.js'
import { Audio } from './game/audio.js'
import { Input } from './game/input.js'
import { Game, loadSave, saveKey } from './game/game.js'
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
const Q = new URLSearchParams(location.search)

const store = { get: k => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}, set: (k, v) => {
  try {
    localStorage.setItem(k, v)
  } catch {}
} }

let picture = null // the renderer, once there is one
const mobile = matchMedia('(pointer:coarse)').matches
const gfx = Gfx.read(Q.get('gfx') || Q.get('q') || store.get('erebos.gfx'), mobile ? 'low' : 'medium')
// models.html: the same game with nobody in it, and the page for looking at single models on top
const canvas = document.getElementById('c')
const ui = new UI()
const audio = new Audio()
const models = document.documentElement.dataset.page === 'models'
const test = Q.has('test') || models
let game
let input
let running = false
let held = false
let last = 0
let slow = 0
let fast = 0
let drawn = 0
let since = 0
let lid = 9
let lidT = 0
let perf = store.get('erebos.perf') === '1'
const times = []

function applyGraphics() {
  store.set('erebos.gfx', String(gfx))
  if (!picture) return
  const { scale, auto } = picture.t
  picture.tune()
  if (scale === picture.t.scale && auto === picture.t.auto) return
  // A new resolution choice starts fresh. The old ceiling could even lower sharpness during fast frames.
  times.length =
    slow =
    fast =
    lidT =
      0
  lid = 9
}

function frame(t) {
  if (!running) return
  requestAnimationFrame(frame)
  if (held) return
  const raw = (t - last) / 1000
  last = t
  if (document.hidden) return
  const dt = Math.min(.05, Math.max(.001, raw))
  if (game.still && ui.shut()) {
    if (t - drawn < 1000 || t - since < 250 && t - drawn < 100) return
    drawn = t
    times.length = 0
    return game.update(.001)
  }
  since = drawn = t
  game.update(dt)
  // dynamic resolution. Every change rebuilds the picture buffers, a hitch of its own: so it follows the typical frame,
  // never single hitches, and does not climb back to a size that proved too much
  if (raw < .25) {
    times.push(raw * 1000)
    if (perf) ui.perf(raw * 1000, performance.now() - t, game)
  }
  if (times.length >= 60) {
    const ms = times.sort((a, b) => a - b)[30]
    const R = game.R
    times.length = 0
    slow = ms > 24 ? slow + 1 : 0
    fast = ms < 17.6 ? fast + 1 : 0
    if (last > lidT) lid = 9
    const s = !R.t.auto
      ? R.t.scale
      : slow >= 2
      ? Math.max(R.t.scale * .55, Math.min(R.t.scale, .3), /* below that nothing can be made out any more */
        R.scale * .86)
      : fast >= 6
      ? Math.min(R.t.scale, R.scale * 1.12, lid)
      : R.scale
    if (Math.abs(s - R.scale) > .02) {
      if (s < R.scale) {
        lid = R.scale * .97
        lidT = last + 9e4
      }
      R.scale = s
      R.resize()
      slow = fast = 0
    }
  }
}

// behind the start menu, or the bag, map and settings, once everything else is made ready
async function tryBoth(R) {
  const P = R.pick
  const ready = () => !R.wait.size && !game.later.length
  const free = () => !document.hidden && (game.paused && !ui.tt.classList.contains('hide') || !!game.still)
  while (P?.need) {
    await new Promise(r => setTimeout(r, 700))
    if (!free() || !ready()) continue
    try {
      const q = await P.run(free, v => {
        held = v
        if (!v) last = performance.now()
        times.length = 0
      })
      if (q) {
        console.log(
          `shaders: ${q.was ? 16 : 32}-bit ${q.ms} ms, ${q.was ? 32 : 16}-bit ${q.other} ms, ${
            q.half ? 16 : 32
          }-bit from the next start`
        )
      }
    } catch (e) {
      console.warn('shader test', e)
    }
  }
}

async function boot() {
  audio.vol = +(store.get('erebos.vol') ?? 1)
  audio.phone = mobile
  audio.simple = (store.get('erebos.sound') ?? (mobile ? 'simple' : 'full')) === 'simple'
  ui.opts = {
    gfx,
    started: String(gfx),
    onGfx: applyGraphics,
    restart: () => Q.has('q') || Q.has('gfx') ? location.search = '' : location.reload(),
    shaders: R => {
      const q = picked(store)
      return `${R.half ? 16 : 32}-bit shaders` +
        (q?.ms ? `, tested: 16 took ${q.was ? q.ms : q.other} ms, 32 took ${q.was ? q.other : q.ms}` : '')
    },
    sound: audio.simple ? 'simple' : 'full',
    onSound: v => {
      store.set('erebos.sound', v)
      location.reload()
    },
    get sens() {
      return +(store.get('erebos.sens') ?? 1)
    },
    set sens(v) {
      store.set('erebos.sens', v)
      if (input) input.sens = v
    },
    get dusk() {
      return +(store.get('erebos.dusk') ?? .4)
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
      if (!v) ui.perf()
    },
    dev: () => game && ui.tt.classList.contains('hide') ? game.dev() : devPanel(ui, null)
  }
  ui.title({
    ship: cfg.seed === HOME ? '' : cfg.seed,
    has: !!loadSave(),
    onStart: isNew => {
      audio.start()
      if (isNew) {
        game.pl.p = [0, 0, 0]
        leaveLife(game.save)
        try {
          localStorage.removeItem(saveKey())
          burn()
        } catch {}
        location.reload()
        return
      }
      ui.play()
      game.begin().then(() => {
        input.enabled = true
      })
      if (!ui.touch) input.lock(canvas)
    }
  })
  if (!navigator.gpu) {
    return ui.fail('This game needs WebGPU. Use a recent Chrome, Edge or Safari (iOS 26 or Android 12 and later).')
  }
  try {
    const wake = new Waking(ui, store, mobile)
    wake.step('surfaces')
    wake.draw([cfg.seed, ...['length', 'width', 'decks'].map(k => Q.get(k)), BUILD.n].join(), planning)
    const R = picture = new Renderer(canvas, gfx)
    const byHand = Q.get('half') ?? store.get('erebos.half')
    R.halves = (byHand ?? picked(store)?.half ?? (mobile ? 1 : 0)) == 1
    if (byHand === null && !test) R.picks = store /* pick.js finds out which is faster here */
    await R.init((s, p) => wake.part(p))
    R.onLost = m => {
      running = false
      ui.tt.classList.remove('hide')
      ui.fail('The graphics device was lost. Reload to continue from your last save. ' + m)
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
    await new Promise(r => setTimeout(r, 20)) /* let it be seen: what follows keeps this thread busy */
    game = window.erebos = new Game(R, ui, audio,
      test) /* a test page neither reads nor writes a save: every run starts from the same */
    input = new Input(ui, canvas, game.pl)
    game.input = input
    input.armed = () => game.save.gun
    game.arms.hud()
    input.ev = {
      use: () => game.use(),
      jump: () => {
        if (!game.paused && !game.sit) game.pl.jump()
      },
      gun: () => game.arms.cycle(),
      reload: () => game.arms.reload(),
      aim: () => game.arms.aim(),
      raise: v => game.arms.raise(v),
      track: () => game.tracker.toggle(),
      fire: v => {
        game.arms.held = v
      },
      lamp: () => game.toggleLamp(),
      bag: () => game.bag(),
      map: () => game.openMap(),
      full: () => fullscreen.ok && fullscreen.toggle(),
      esc: () => {
        ui.crtClose?.()
        ui.close()
      }
    }
    input.sens = +(store.get('erebos.sens') ?? 1)
    addEventListener('resize', () => R.resize())
    addEventListener('visibilitychange', () => {
      if (document.hidden && input.enabled) game.store()
      audio.away(document.hidden)
      last = performance.now()
    })
    R.env.fade = 1
    const frameTest = dt => game.update(dt)
    if (test) {
      await Promise.all([...R.wait])
      game.later.length = 0 /* or it gets into the measurements */
      window.G = { R, Tour, get w() {
        return game.w
      }, get pl() {
        return game.pl
      }, game, input, ui, frame: frameTest, again: n => {
        restart()
        seedPlay(n)
      }, find: findRoom, all: allRooms }
      if (models) (await import('./models.js')).start(window.G, gfx)
      return
    }
    wake.step('rooms')
    for (let i = 0; i < 400; i++) {
      game.w.update(game.pl.p, .016, R.camera)
      game.later.shift()?.()
      await new Promise(r => setTimeout(r, 12))
      if (game.w.rooms.has(game.w.cur?.id) && game.w.rooms.size >= 3) break
      wake.part(Math.min(.9, (game.w.rooms.size + (game.w.rooms.has(game.w.cur?.id) ? 1 : 0)) / 4))
    }
    // Everything the first picture needs is made behind the loading screen, side by side (R.together). One after the
    // other took the old tablet ten seconds, at every start: the browser has too little
    // room to keep our shaders there (docs/SLOW-DEVICES.md, build 334)
    wake.step('shaders')
    await new Promise(r => setTimeout(r, 40))
    await R.together(() => game.update(.001))
    wake.step('picture')
    await R.dev.queue.onSubmittedWorkDone()
    wake.done()
    // straight on after a death. Sound and mouse need a touch first: that is the browser's rule
    game.fadeTo = .35
    running = true
    last = performance.now()
    requestAnimationFrame(frame)
    ui.ready()
    if (!sessionStorage.getItem('erebos.again')) (game.tour = new Tour(game)).start()
    tryBoth(R)
    if (sessionStorage.getItem('erebos.again')) {
      sessionStorage.removeItem('erebos.again')
      ui.play()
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
  } catch (e) {
    console.error(e)
    ui.fail('Could not start: ' + e.message)
  }
}

boot()
