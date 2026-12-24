import { Renderer, TIERS } from './render/renderer.js'
import { UI, fullscreen } from './game/ui.js'
import { Audio } from './game/audio.js'
import { Input } from './game/input.js'
import { Game, loadSave, saveKey } from './game/game.js'
import { loadConfig, devPanel } from './game/dev.js'
import { HOME } from './ship/core.js'

const cfg = loadConfig()
const Q = new URLSearchParams(location.search), store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } }
const mobile = matchMedia('(pointer:coarse)').matches, tier = TIERS[Q.get('q')] ? Q.get('q') : TIERS[store.get('erebos.tier')] ? store.get('erebos.tier') : mobile ? 'low' : 'medium'
const canvas = document.getElementById('c'), ui = new UI(), audio = new Audio(), test = Q.has('test')
let game, input, running = false, last = 0, acc = 0, n = 0, cool = 0

function frame(t) {
  if (!running) return; requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (document.hidden) return; const dt = Math.min(.05, Math.max(.001, raw)); game.update(dt)
  // dynamic resolution: hold the frame rate, let sharpness float
  if (raw < .25) { acc += raw; n++ } if (n >= 45) { const ms = acc / n * 1000, R = game.R, k = ms > 25 ? .88 : ms < 14.5 ? 1.08 : 1, s = Math.min(R.t.scale, Math.max(R.t.scale * .55, R.scale * k)); acc = n = 0; if (cool-- <= 0 && Math.abs(s - R.scale) > .02) { R.scale = s; R.resize(); cool = 2 } }
}
async function boot() {
  audio.vol = +(store.get('erebos.vol') ?? 1); ui.opts = { tier, onTier: t => { store.set('erebos.tier', t); Q.has('q') ? location.search = '' : location.reload() }, get sens() { return +(store.get('erebos.sens') ?? 1) }, set sens(v) { store.set('erebos.sens', v); if (input) input.sens = v }, get vol() { return audio.vol }, set vol(v) { store.set('erebos.vol', v); audio.volume(v) }, dev: () => game && ui.tt.classList.contains('hide') ? game.dev() : devPanel(ui, null) }
  ui.title({ ship: cfg.seed === HOME ? '' : cfg.seed, has: !!loadSave(), onStart: isNew => { audio.start(); if (isNew) { game.pl.p = [0, 0, 0]; try { localStorage.removeItem(saveKey()) } catch {} location.reload(); return } ui.play(); game.paused = false; game.fadeTo = 0; input.enabled = true; if (!ui.touch) input.lock(canvas) } })
  if (!navigator.gpu) return ui.fail('This game needs WebGPU. Use a recent Chrome, Edge or Safari (iOS 26 or Android 12 and later).')
  try {
    const R = new Renderer(canvas, tier); await R.init((s, p) => ui.progress('Growing surfaces', p * .7)); R.onLost = m => { running = false; ui.tt.classList.remove('hide'); ui.fail('The graphics device was lost. Reload to continue from your last save. ' + m) }
    game = window.erebos = new Game(R, ui, audio, false); input = new Input(ui, canvas, game.pl); game.input = input; input.armed = () => game.save.gun; game.arms.hud(); input.ev = { use: () => game.use(), gun: () => game.arms.cycle(), reload: () => game.arms.reload(), fire: v => { game.arms.held = v }, lamp: () => game.toggleLamp(), bag: () => game.bag(), map: () => game.openMap(), full: () => fullscreen.ok && fullscreen.toggle(), esc: () => { ui.crtClose?.(); ui.close() } }; input.sens = +(store.get('erebos.sens') ?? 1)
    addEventListener('resize', () => R.resize()); addEventListener('visibilitychange', () => { if (document.hidden && input.enabled) game.store(); last = performance.now() }); R.env.fade = 1
    const frameTest = dt => game.update(dt); if (test) { window.G = { R, get w() { return game.w }, get pl() { return game.pl }, game, input, ui, frame: frameTest }; return }
    ui.progress('Waking the ship', .75); for (let i = 0; i < 400; i++) { game.w.update(game.pl.p, .016, R.camera); await new Promise(r => setTimeout(r, 12)); if (game.w.rooms.has(game.w.cur?.id) && game.w.rooms.size >= 3) break; ui.progress('Waking the ship', .75 + Math.min(.2, i / 400)) }
    game.fadeTo = .35; running = true; last = performance.now(); requestAnimationFrame(frame); ui.ready()
  } catch (e) { console.error(e); ui.fail('Could not start: ' + e.message) }
}
boot()
