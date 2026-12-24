// Rules of the world: needs, ship systems, things to use, and the small signs that you may not be alone.
import * as THREE from 'three/webgpu'
import { SEED, OPT, HOME, seedOf, SX, DECKS, DECK, CELL, field, Rng, hash } from '../ship/core.js'
import { startRoom, roomAt, layout, doorsOf } from '../ship/layout.js'
import { COND, sectionName, sectorCondition, isStation, districtOf, padsIn, floodAt, liftStops } from '../ship/plan.js'
import { Geo, M } from '../ship/geo.js'
import { World, toGeometry, secOf } from './world.js'
import { Player } from './player.js'
import { Fauna } from './fauna.js'
import { ITEMS } from './ui.js'
import { ShipMap, MiniMap, mapPanel } from './map.js'
import { Insects } from './insects.js'
import { Brood } from './brood.js'
import { Arms, gunGeo, GUNS } from './arms.js'
import { devPanel, standIn, cap } from './dev.js'
import { DRAWINGS, note, lastLogin, map, person } from './lore.js'
export const saveKey = () => 'erebos.save.1' + (SEED === seedOf(HOME) ? '' : '.' + (SEED >>> 0).toString(36)) // one save per ship
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v))
const NEED = { power: 'fuse', air: 'filter', water: 'gasket', heat: 'coil' }, MACH = { power: 'Power regulator', air: 'Air scrubber', water: 'Water pump', heat: 'Heat exchanger' }
const fresh = () => ({ v: 7, asleep: 1, pads: {}, padT: 0, safe: 0, lit: {}, felt: {}, plans: {}, cleared: {}, tide: {}, dens: {}, mag: {}, gun: null, p: null, yaw: 0, food: 68, water: 60, warmth: 72, rest: 80, health: 100, lamp: 100, ship: { power: 58, air: 66, water: 52, heat: 49 }, inv: { battery: 1, can: 1 }, notes: [], doors: {}, taken: {}, hours: 7, seen: 0, dist: 0, bed: null, hints: 0, sent: 0 })
export const loadSave = () => { try { const s = JSON.parse(localStorage.getItem(saveKey())); return s?.v === 7 ? s : null } catch { return null } } // the game is in development: an older save starts over

export class Game {
  constructor(R, ui, audio, isNew) {
    this.R = R; this.ui = ui; this.audio = audio; this.save = (!isNew && loadSave()) || fresh(); this.w = new World(R, this.save); this.pl = new Player(this.w); this.map = new ShipMap(this.save, this.pl); this.mini = new MiniMap(this.map, () => this.openMap()); ui.top.prepend(this.mini.el, this.mini.place); this.fauna = new Fauna(R, this.w, this.pl, audio, Math.round((R.t.q > 0 ? 44 : 26) * Math.min(1.5, OPT.creatures))); this.brood = new Brood(R, this.w, this.pl, audio, this); this.arms = new Arms(R, this.w, this.pl, audio, this); this.insects = new Insects(R, this.w, this.pl, audio); this.shake = 0; this.quakeT = 200; this.lampOn = false; this.fade = 1; this.fadeTo = 1; this.t = 0; this.saveT = 0; this.hintT = 150; this.walker = null; this.items = new Map(); this.geos = {}; this.paused = true; this.trail = []
    const s = this.save; if (!s.p) { const r = startRoom(); s.p = this.spot(r); s.yaw = r.w >= r.d ? -1.57 : 3.14; s.bed = [...s.p] } this.pl.p = [...s.p]; this.pl.yaw = s.yaw
    this.w.listeners.push((e, d) => { if (e === 'load') { this.placeItems(d); if (this.save.asleep && d.room.start) this.layDown(d) } else if (e === 'unload') { for (const it of d.items) this.dropMesh(it) } else if (e === 'origin') for (const it of this.items.keys()) this.items.get(it).position.set(it.w[0] - R.O[0], it.w[1], it.w[2] - R.O[2]) })
  }
  layDown(d) { // in front of the pod, looking out into the bay
    const s = this.save, u = d.uses.find(u => u.t === 'mypod'); if (!u) return; const at = q => q.map((v, i) => v + d.org[i]), a = at(u.out), b = at(u.way); this.pl.p = a; this.pl.yaw = Math.atan2(a[0] - b[0], a[2] - b[2]); s.bed = [...a]; s.pod = [...a]
  }
  // The first lines. No camera move: it gets in the way when starting over often.
  waking(dt) {
    const s = this.save, t = this.wk = (this.wk || 0) + dt
    const line = (n, at, f) => { if (t > at && (this.wl || 0) === n) { this.wl = n + 1; f() } }; line(0, .3, () => { this.audio.noise(null, .3, 2.4, 2600, .5, 'bandpass', .6, .05, 700); this.ui.say('Cold. Then air, and a lid going up on its own.', 5) }); line(1, 6, () => { this.audio.clunk(null); this.ui.say('Every other pod in the bay is open. The dust in them is as thick as a blanket.', 7) }); line(2, 14, () => { this.ui.say('Nobody woke you. Nobody is here to ask.', 6); s.asleep = 0; this.store() })
  }
  spot(r) { return [(r.cx + (r.w === 1 ? .5 : 1)) * CELL, r.cy * DECK + .01, (r.cz + (r.d === 1 ? .5 : 1)) * CELL] }
  store() { const s = this.save; s.p = [...this.pl.p]; s.yaw = this.pl.yaw; try { localStorage.setItem(saveKey(), JSON.stringify(s)) } catch {} }
  geo(t) {
    if (this.geos[t]) return this.geos[t]; const g = new Geo(new Rng(5)); g.solid = false; const P = M.PANEL, S = M.STEEL, o = { rust: .35, grow: .2 }
    if (GUNS[t]) { g.push().move(0, .02, 0).rotZ(1.5); gunGeo(t, g); g.pop() } else if (t === 'rounds') { g.set(P, [.75, .6, .35], o).box(0, .03, 0, .12, .06, .08, .006); g.set(S, [2.4, 1.7, .7], { rust: 0, grow: 0 }); for (let i = 0; i < 5; i++) g.cyl([-.04 + i * .02, .06, .01], [-.04 + i * .02, .078, .01], .005, .004, 7) } else if (t === 'fuse') g.set(M.CERAMIC, [1, .9, .7], o).cyl([-.05, .025, 0], [.05, .025, 0], .024).set(S, [2.2, 1.5, .8], o).cyl([-.075, .025, 0], [-.045, .025, 0], .027).cyl([.045, .025, 0], [.075, .025, 0], .027); else if (t === 'filter') { g.set(P, [.5, .8, .75], o).cyl([0, 0, 0], [0, .03, 0], .085, .085, 20).cyl([0, .15, 0], [0, .18, 0], .085, .085, 20); g.set(M.FABRIC, [1.6, 1.5, 1.3], { grow: 0 }); for (let i = 0; i < 20; i++) { const a = i * .314; g.box(Math.cos(a) * .065, .09, Math.sin(a) * .065, .014, .12, .014, .003) } }
    else if (t === 'gasket') { const p = []; for (let i = 0; i <= 20; i++) p.push([Math.cos(i * .314) * .08, .012, Math.sin(i * .314) * .08]); g.set(M.RUBBER, [4, 1, .7], o).tube(p, .012, 7) } else if (t === 'coil') { const p = []; for (let i = 0; i <= 70; i++) p.push([i * .0025 - .09, .035 + Math.cos(i * .7) * .028, Math.sin(i * .7) * .028]); g.set(S, [3.6, 1.6, .7], { rust: 0, grow: 0 }).tube(p, .005, 6) }
    else if (t === 'can') g.set(S, [2, 1.9, 1.7], o).lathe(0, 0, 0, [[0, 0], [.036, 0], [.038, .005], [.036, .1], [.038, .106], [.034, .106], [.033, .1], [0, .1]], 18).set(M.PAPER, [1, .6, .35], { ex: 2, grow: .2 }).cyl([0, .015, 0], [0, .088, 0], .0372, .0372, 18, false); else if (t === 'bottle') g.set(M.GLOW, [.05, .1, .11], { grow: 0 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.04, .02], [.04, .15], [.015, .19], [.015, .21], [0, .21]], 16).set(P, [.4, .6, .9], o).cyl([0, .2, 0], [0, .225, 0], .018); else if (t === 'meds') g.set(P, [1.7, 1.7, 1.6], o).box(0, .05, 0, .24, .1, .16, .015).set(P, [1.6, .2, .15], o).box(0, .102, 0, .1, .006, .03, .002).box(0, .102, 0, .03, .006, .1, .002); else if (t === 'battery') g.set(P, [.35, .36, .38], o).box(0, .05, 0, .1, .1, .07, .008).set(P, [1.8, 1.2, .2], o).box(0, .05, 0, .102, .03, .072, .008).set(S, [2.4, 1.6, .7], o).cyl([-.025, .1, 0], [-.025, .115, 0], .01).cyl([.025, .1, 0], [.025, .115, 0], .01); else if (t === 'note') g.set(M.PAPER, [1.3, 1.25, 1.1], { ex: 1, grow: 0, rust: 0 }).box(0, .003, 0, .17, .003, .22, .001).box(.03, .006, .02, .17, .003, .22, .001); else g.set(M.CERAMIC, [2, 1.9, 1.7], { grow: 0 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [.04, .09], [.037, .092], [.034, .06], [0, .058]], 18)
    return this.geos[t] = toGeometry(g.finish())
  }
  // Somebody uses the hideouts while you are away. Leave food and it is answered.
  denLater(d) {
    const s = this.save, v = s.dens[d.id], u = d.uses.find(u => u.t === 'den'); if (!v || !u) return
    if (!v.ready && s.hours - v.h > 5) { v.ready = 1; v.n++; v.gift = v.left ? ['fuse', 'meds', 'coil', 'filter', 'rounds', 'battery'][hash(d.room.seed, v.n) % 6] : null; v.was = v.left; v.left = 0 }
    if (v.gift) { const key = d.id + ':g' + v.n; if (!s.taken[key] && !d.items.some(i => i.key === key)) d.items.push({ t: v.gift, key, room: d, w: [u.w[0], u.w[1] - .065, u.w[2]], s: v.n }) }
  }
  denEnter(id) {
    const s = this.save, v = s.dens[id]; if (!v) { s.dens[id] = { h: s.hours, n: 0 }; return } if (!v.ready) return; v.ready = 0; s.hints++
    this.ui.say(v.was ? 'The can is gone, licked clean and stacked with the others. Something has been put in its place.' : ['The bedding has been folded since you were here.', 'There is one drawing more than last time.', 'The candle is new. It is already lit.', 'Everything is where it was, except that the crate now stands an arm’s length closer to the door.'][(v.n - 1) % 4], 9)
  }
  sump(u) {
    const s = this.save, w = this.w, sec = secOf(u.room.id), name = cap(sectionName(...sec.split(',').map(Number))), lv = w.depth(sec), have = s.inv.gasket > 0
    return { label: 'Bilge pump', sub: lv < .03 ? 'The sump is empty' : lv > .6 ? 'The motor is under water' : have ? `Fit a gasket and drain ${name}` : 'The shaft seal is gone. Needs a gasket', f: () => {
      if (lv < .03) return this.ui.say('It turns over once, dry, and stops itself.'); if (lv > .6) { this.audio.slosh(1); return this.ui.say('Drowned to the terminals. The water has to come down before this can run.\nIf it had somewhere else to go, it would.', 8) }
      if (!have) { this.audio.clunk(u.w); return this.ui.say('The motor is willing. The seal is a ring of crumbs. A gasket would do it.') } if (s.ship.power < 10) return this.ui.say('The motor hums and does not turn. The ring main is too weak.')
      const all = w.joined(sec); s.inv.gasket--; w.pour(all, 0); s.ship.power = clamp(s.ship.power - 3); s.ship.water = clamp(s.ship.water + 22); this.audio.pump(u.w); this.shake = Math.max(this.shake, .5); this.ui.say(all.length > 1 ? `The pump coughs, catches, and settles. The water goes down in all ${all.length} sections you have opened to each other.\nWhat sank here will be lying on the floor.` : `The pump coughs, catches, and settles. The water in ${name} begins to go down.\nWhat sank here will be lying on the floor.`, 10); this.store()
    } }
  }
  lock(o) { // watertight doors in the bilges: the lamp tells the truth, and what you open runs together
    const w = this.w, me = secOf(w.cur.id), to = o.sides.find(q => q !== me) || me, A = w.depth(me), B = w.depth(to), open = o.target > .5, zone = o.sides.every(q => floodAt(...q.split(',').map(Number)))
    return { label: 'Watertight door', sub: open ? 'Turn the wheel and close it' : B > .03 ? 'Red lamp. There is water behind it' : 'Green lamp. Dry on the other side', f: () => {
      if (o.t !== o.target) return; if (!open && !zone && Math.max(A, B) > .03) { this.audio.clunk(o.p); return this.ui.say('The wheel stops after a quarter turn. INTERLOCK: WATER.\nThe dry side of the ship keeps itself dry. There has to be a way down from above.', 9) }
      w.toggle(o); this.audio.clunk(o.p); this.audio.door(o.p); if (open) return this.ui.say('It shuts itself, as it did the first time. What water there is stays where it is.', 5)
      const d = w.mix(me); if (d > .02) { this.audio.rush(o.p, Math.min(26, d / .035)); this.shake = Math.max(this.shake, .6); this.ui.say(B > A ? 'The seal cracks, and the water comes through at your knees.' : 'The seal cracks. The water around you begins to pull towards the door.', 7) } this.store()
    } }
  }
  placeItems(d) { if (d.room.den) this.denLater(d); const O = this.R.O; for (const it of d.items) if (!this.save.taken[it.key]) { const m = new THREE.Mesh(this.geo(it.t), this.R.mat); m.position.set(it.w[0] - O[0], it.w[1], it.w[2] - O[2]); m.rotation.y = it.s % 6; this.R.scene.add(m); this.items.set(it, m) } }
  dropMesh(it) { const m = this.items.get(it); if (m) { this.R.scene.remove(m); this.items.delete(it) } }
  beamHits(p) { if (!this.lampOn) return false; const P = this.pl.p, d = this.pl.dir(), v = [p[0] - P[0], p[1] - P[1] - 1.5, p[2] - P[2]], l = Math.hypot(...v); return (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l > .93 }
  // ---- looking at things
  find() {
    const P = this.pl.p, e = [P[0], P[1] + this.pl.h, P[2]], d = this.pl.dir(); let best = null, bs = 1e9; const [wall] = this.w.ray(e, d, 3), see = (w, r, rad, mk) => { const v = [w[0] - e[0], w[1] - e[1], w[2] - e[2]], l = Math.hypot(...v), t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (t < 0 || l > r || l > wall + 1.1) return; const off = Math.sqrt(Math.max(0, l * l - t * t)); if (off > rad) return; const s = off / rad + l * .25; if (s < bs) { bs = s; best = mk() } }
    for (const a of this.fauna.rats.list) see([a.p[0], a.p[1] + .05, a.p[2]], 2, .3, () => ({ label: 'Catch the rat', sub: this.pl.crouch ? '' : 'Crouch for a better chance', f: () => this.catchRat(a) })); for (const a of this.fauna.cats.list) see([a.p[0], a.p[1] + .25, a.p[2]], 2, .4, () => ({ label: 'Pet the cat', f: () => { a.st = 'idle'; a.t = 12; this.save.rest = clamp(this.save.rest + 6); this.save.warmth = clamp(this.save.warmth + 4); this.audio.meow(a.p); this.ui.say(['It leans into your hand. It is so warm.', 'It allows this.', 'You can feel it purring through the deck plates.'][Math.random() * 3 | 0]) } }))
    for (const a of this.brood.live) if (a.st !== 'dead') see([a.p[0], a.p[1] + a.s * .35, a.p[2]], a.big ? 2.1 : 1.8, a.big ? .8 : .5, () => ({ label: 'Kick it', sub: a.big ? 'It will not care much' : '', f: () => this.kick(a) })); for (const a of this.brood.eggs.list) see([a.p[0], a.p[1] + .2, a.p[2]], 2, .3, () => ({ label: 'Crush the egg', sub: 'It is warm', f: () => { this.brood.pop(a); this.brood.hear(a.p, 9) } }))
    for (const a of this.fauna.bots.list) see([a.p[0], a.p[1] + .35, a.p[2]], 2.2, .4, () => this.bot(a))
    for (const it of this.items.keys()) if (!it.room.wet || it.w[1] > it.room.org[1] + this.w.level(it.room)) see(it.w, 2.1, .28, () => ({ label: it.t === 'note' ? 'Read the page' : it.t === 'mug' ? 'Touch the mug' : 'Take ' + ITEMS[it.t][0].toLowerCase(), f: () => this.take(it) }))
    for (const r of this.w.collidersNear(P)) for (const u of r.uses) if (u.t !== 'ladder') u.t !== 'sump' && r.wet && u.w[1] < r.org[1] + this.w.level(r) || see(u.w, 2.2, u.t === 'tally' ? .9 : .6, () => this.useOf(u)); else if (!this.pl.onLadder) see(u.w, 1.8, .6, () => ({ label: 'Ladder', sub: `Look ${u.up && u.down ? 'up or down' : u.up ? 'up' : 'down'} and walk`, f: () => {} }))
    for (const o of this.w.doors.values()) if (o.leaf) { const s = o.t < .5 ? 0 : -(o.w / 2 + .1), w = [o.p[0] + (o.ax === 'z' ? s : 0), o.p[1] + (o.kind === 'vent' ? .6 : 1.2), o.p[2] + (o.ax === 'x' ? s : 0)]; see(w, 2.4, o.t < .5 ? .85 : .45, () => o.lock ? this.lock(o) : this.lg && (o.ra?.type === 'lift' || o.rb?.type === 'lift') ? { label: 'Lift gate', sub: 'Not while it is moving', f: () => this.audio.clunk(o.p) } : o.kind === 'stuck' ? { label: 'Jammed door', sub: 'There is room to squeeze through', f: () => this.audio.clunk(o.p) } : this.w.locked(o) ? { label: 'Dead door', sub: this.save.inv.battery > 0 ? 'Fit a battery cell to the motor' : 'No power. A battery cell would move it', f: () => { if (!(this.save.inv.battery > 0)) { this.audio.clunk(o.p); return this.ui.say('It does not give. Nothing has moved it in a very long time.') } this.save.inv.battery--; this.save.doors[o.key] = 0; this.w.toggle(o); this.audio.beep(420); this.audio.door(o.p); this.ui.say('The motor turns over once, thinks about it, and pulls. The air that comes out is a hundred years old.', 7) } } : { label: (o.target > .5 ? 'Close ' : 'Open ') + (o.kind === 'vent' ? 'hatch' : 'door'), sub: o.kind === 'vent' ? this.pl.crouch ? 'It goes through to the other side' : 'Crouch to crawl through' : '', f: () => { if (this.save.ship.power < 3 && Math.random() < .5) { this.audio.clunk(o.p); return this.ui.say('The motor whines and gives up. Try again.') } this.w.toggle(o); this.audio.door(o.p); if (o.target > .5) { this.trail.push(o); if (this.trail.length > 12) this.trail.shift() } } }) } return best
  }
  give(k, n = 1) { this.save.inv[k] = (this.save.inv[k] || 0) + n }
  take(it) {
    const s = this.save; if (it.t === 'mug') { this.audio.pick(); s.hints++; return this.ui.say('The mug is still warm.', 7) } s.taken[it.key] = 1; this.dropMesh(it); this.audio.pick()
    if (it.t === 'note') { const n = note(it.s); s.notes.push(n); return this.ui.say(`“${n.text}”\n${n.who}, year ${n.year}`, 13) } if (GUNS[it.t]) { const nw = this.arms.gain(it.t); return this.ui.say(nw ? `${GUNS[it.t].name}. ${it.t === 'pistol' ? 'It has been oiled. Recently.' : 'Heavier than you remember.'} ${this.ui.touch ? 'Gun draws it, Fire shoots.' : 'Q draws it, click to fire, R to reload.'}\nEverything will hear it.` : 'You already carry one. You take the rounds.', 9) } if (it.t === 'rounds') { const n = 10 + it.s % 7; this.give('rounds', n); this.arms.hud(); return this.ui.say(`${n} rounds.`) } this.give(it.t); this.ui.say(`${ITEMS[it.t][0]}. ${ITEMS[it.t][1]}.`)
  }
  hurt(n, from) { const s = this.save; if (s.safe) return; s.health = clamp(s.health - n); this.ui.hurt(); this.shake = Math.max(this.shake, n > 15 ? .9 : .4); const P = this.pl.p, d = Math.hypot(P[0] - from[0], P[2] - from[2]) || 1; this.pl.v[0] += (P[0] - from[0]) / d * n * .16; this.pl.v[2] += (P[2] - from[2]) / d * n * .16; if (s.health < 30 && !this.low) { this.low = 1; this.ui.say('Your sleeve is wet. A med kit would help.', 5) } }
  kick(a) { if (this.kt > 0) return; this.kt = .7; this.audio.thud(a.p); this.shake = Math.max(this.shake, .15); this.brood.hurt(a, a.big ? 5 : 14, this.pl.p) }
  // ---- the ship as a ship: bells, watches, and a hull that still moves
  watch(dt) {
    const s = this.save, h = s.hours % 24, w = h < 6 || h >= 22 ? 2 : h < 14 ? 0 : 1;
    if (this.wt !== undefined && w !== this.wt && s.ship.power > 5) { this.audio.bell([2, 4, 8][w]); this.ui.say(['FIRST WATCH. BREAKFAST IS SERVED IN ALL MESS HALLS.', 'SECOND WATCH. ALL SECTIONS REPORT.\nNobody does.', 'THIRD WATCH. PLEASE KEEP YOUR VOICES DOWN IN THE CORRIDORS.'][w], 7) } this.wt = w
    if ((this.quakeT -= dt) < 0) { this.quakeT = 260 + Math.random() * 420; this.shake = 1.4; this.audio.boom(null); this.audio.creak(null); this.dip = 2.5; if (Math.random() < .5) this.ui.say(['Something the size of a street shifts in the hull.', 'The whole deck leans, a finger’s width, and comes back.', 'Dust falls in a line where the frames meet.'][Math.random() * 3 | 0]) } this.dip = Math.max(0, (this.dip || 0) - dt); this.kt = Math.max(0, (this.kt || 0) - dt)
  }
  catchRat(a) { const ok = Math.random() < (this.pl.crouch ? .8 : .33); this.audio.squeak(a.p); if (ok) { this.fauna.rats.list = this.fauna.rats.list.filter(x => x !== a); this.give('rat'); this.ui.say(['You are quick. It is over at once.', 'Got it. Your hands have learned this.', 'A thin one. It will do.'][Math.random() * 3 | 0]) } else { a.st = 'flee'; a.tg = a.home; this.ui.say('Too fast.', 2) } }
  consume(k) {
    const s = this.save; if (!s.inv[k]) return; const E = { can: [32, 4, 0], bottle: [0, 40, 0], rat: [16, 3, -9], cooked: [36, 0, 0], algae: [14, 8, 0], meds: [0, 0, 60] }[k]; if (k === 'battery') { s.lamp = 100; this.audio.clunk(this.pl.p) } else { s.food = clamp(s.food + E[0]); s.water = clamp(s.water + E[1]); s.health = clamp(s.health + E[2]); this.audio.pick() } s.inv[k]--
  }
  useOf(u) {
    const s = this.save, A = this.audio, say = (...a) => this.ui.say(...a)
    if (u.t === 'machine') { const k = u.kind, n = NEED[k], have = s.inv[n] > 0, lvl = s.ship[k]; return { label: MACH[k], sub: `${k[0].toUpperCase() + k.slice(1)} ${Math.round(lvl)}%.  ` + (lvl > 88 ? 'Running well' : have ? `Fit a ${ITEMS[n][0].toLowerCase()}` : `Needs a ${ITEMS[n][0].toLowerCase()}`), f: () => { if (lvl > 88) return say('It is running as well as it ever will.'); if (!have) { A.clunk(u.w); return say(`Dead weight without a ${ITEMS[n][0].toLowerCase()}.`) } s.inv[n]--; s.ship[k] = clamp(lvl + 38); A.clunk(u.w); A.boom(u.w); say({ power: 'The breaker bites. Somewhere far off, lights come on.', air: 'A long breath moves through the ducts.', water: 'Pipes knock, one after another, away into the dark.', heat: 'The metal begins to tick as it warms.' }[k]) } } }
    if (u.t === 'water') return { label: 'Drink', sub: s.ship.water > 4 ? '' : 'The pumps have no pressure', f: () => { if (s.ship.water < 4) { A.noise(u.w, .1, .8, 300, 1); return say('It coughs up air and one brown drop.') } s.water = clamp(s.water + 45); s.ship.water = clamp(s.ship.water - 2.5); A.noise(u.w, .2, 1.4, 1400, .6, 'bandpass', .4, .1); say(['It tastes of pipe.', 'Cold. Clean enough.', 'You drink until your teeth hurt.'][Math.random() * 3 | 0]) } }
    if (u.t === 'stove') return { label: s.inv.rat > 0 ? 'Cook the rat' : 'Hot plate', sub: s.ship.power < 8 ? 'No power' : '', f: () => { if (s.ship.power < 8) return say('The plate stays cold.'); if (!(s.inv.rat > 0)) { s.warmth = clamp(s.warmth + 12); return say('You warm your hands over it.') } s.inv.rat--; this.give('cooked'); A.noise(u.w, .1, 2.6, 5200, .5, 'highpass', .2, .3); say('The smell brings two more of them to the doorway.') } }
    if (u.t === 'algae') { const k = u.room.id + ':a' + u.n, gone = s.taken[k] && s.hours - s.taken[k] < 30; return { label: gone ? 'Scraped clean' : 'Scrape algae', sub: gone ? 'It will grow back' : '', f: () => { if (gone) return; s.taken[k] = s.hours || .1; this.give('algae'); A.noise(null, .08, .3, 700, .8); say('A handful of wet green. It keeps growing back.') } } }
    if (u.t === 'bed') return { label: 'Sleep', sub: s.rest > 88 ? 'You are not tired' : 'And remember this place', f: () => s.rest > 88 ? say('You lie there and listen to the ship for a while.') : this.sleep(u) }
    if (u.t === 'plan') { const sec = u.room.id.split(',').slice(0, 3).join(), q = sec.split(',').map(Number), known = s.plans[sec]; return { label: 'Section plan', sub: known ? 'Already on your map' : 'Copy the outlines to your map', f: () => { s.plans[sec] = 1; A.beep(700); say(`You copy the outlines of ${sectionName(...q)}. The names you will have to remember.`, 6) } } }
    if (u.t === 'drawing') return { label: 'Look at the drawings', f: () => { s.felt.draw = (s.felt.draw || 0) + 1; s.hints++; say(DRAWINGS[(s.felt.draw - 1) % DRAWINGS.length], 10) } }
    if (u.t === 'airlock') return { label: 'Airlock', sub: 'Outer door open', f: () => { A.clunk(u.w); A.noise(u.w, .2, 1.6, 700, .7, 'bandpass', .6, .4); say(['INNER DOOR INTERLOCKED. OUTER DOOR: OPEN. IT HAS BEEN OPEN FOR 71 YEARS.', 'Through the port: the ladder, the rail, one glove still clipped to it.', 'The handle turns a quarter and stops. Good.'][hash(u.room.room.seed, 6) % 3], 7) } }
    if (u.t === 'relay') return this.relay(u)
    if (u.t === 'tram') return { label: 'Tram', sub: s.ship.power < 6 ? 'No power' : 'Choose a stop', f: () => this.tram() }
    if (u.t === 'sump') return this.sump(u)
    if (u.t === 'pad') return this.pad(u)
    if (u.t === 'lift') return { label: 'Lift', sub: this.lg ? 'Moving' : s.ship.power < 6 ? 'No power' : 'Choose a deck', f: () => this.liftMenu(u) }
    if (u.t === 'den') { const v = s.dens[u.room.id]; return v?.left ? { label: 'The can you left', f: () => say('It stands beside the candle. You leave it there.') } : { label: 'Leave some food', sub: s.inv.can > 0 ? 'One can, beside the candle' : 'You have no can to spare', f: () => { if (!(s.inv.can > 0)) return say('Supper for one, and nothing you can add to it.'); s.inv.can--; const q = s.dens[u.room.id] ||= { h: s.hours, n: 0 }; q.left = 1; A.pick(); say('You put a can beside the candle, label out.', 6) } } }
    if (u.t === 'mypod') return { label: 'Your pod', sub: 'The plate is still lit', f: () => { A.beep(520); const n = s.felt.pod = (s.felt.pod || 0) + 1; say(['ALL CREW: RELEASED, YEAR 63.\nTHIS POD: 118 YEARS OVERDUE. RELEASED TODAY. REASON:\nThe line after that is empty.', 'A fault would have a fault code. There is no fault code.', 'It is still a little warm.'][(n - 1) % 3], 10) } }
    if (u.t === 'pod' && u.room.room.start) return { label: 'Read the pod plate', f: () => { const r = new Rng(hash(u.room.room.seed, u.n, 5)); A.beep(520); say(`${person(r).toUpperCase()}. RELEASED YEAR 63.\nThe lining has been gone so long that the clips have rusted.`, 7) } }
    if (u.t === 'pod') return { label: 'Read the pod plate', f: () => { const r = new Rng(hash(u.room.room.seed, u.n, 5)), k = r.f(); A.beep(520); say(`${person(r).toUpperCase()}. ADMITTED YEAR ${r.i(39, 62)}.\n` + (k < .55 ? 'NO SIGNAL.' : k < .85 ? 'SUSPENDED. VITALS FAINT.' : 'RELEASED. YEAR ILLEGIBLE. THE LINING IS STILL WARM.'), 8); if (k >= .85) s.hints++ } }
    if (u.t === 'tally') return { label: 'Tally marks', f: () => { const n = 30 + hash(u.room.room.seed, 4) % 900; say(`You count ${n} of them. The last ones are ${n % 3 ? 'shaky' : 'fresh. There is still dust from the scratching on the floor'}.`, 7); s.hints++ } }
    if (u.t === 'terminal') return { label: s.ship.power < 5 ? 'Dead terminal' : 'Use terminal', f: () => this.terminal(u) }
  }
  condAt() { return COND[this.w.rooms.get(this.w.cur?.id)?.cond] || COND.worn }
  // ---- section boards: one fuse brings the lights of a whole section back for good
  relay(u) {
    const s = this.save, sec = u.room.id.split(',').slice(0, 3).join(), name = sectionName(...sec.split(',').map(Number)), on = s.lit[sec], have = s.inv.fuse > 0
    return { label: 'Section board', sub: on ? `${name} is live` : have ? `Fit a fuse and light ${name}` : 'Needs a fuse', f: () => {
      if (on) return this.ui.say('Every breaker is up. It hums to itself.'); if (!have) { this.audio.clunk(u.w); return this.ui.say('One fuse is missing. The rest of the board looks willing.') } if (s.ship.power < 10) return this.ui.say('The ring main is too weak to carry it. Power first.')
      s.inv.fuse--; s.lit[sec] = 1; s.ship.power = clamp(s.ship.power - 4); this.audio.clunk(u.w); this.audio.relight(u.w); this.w.relight(sec); this.ui.say(`One after another, away down the corridor, the lamps of ${name} come on.\n${Object.keys(s.lit).length} section${Object.keys(s.lit).length > 1 ? 's' : ''} relit.`, 8); this.store()
    } }
  }
  // ---- the lift: the cab is the same room on every deck, so he is moved while the gate is shut and the lamps are out
  liftMenu(u) {
    const s = this.save, r = u.room.room, [sx, sy, sz] = r.id.split(',').map(Number); if (this.lg) return; if (s.ship.power < 6) { this.audio.clunk(u.w); return this.ui.say('You press, and press harder. Nothing in the shaft answers.') }
    const box = document.createElement('div'), grid = document.createElement('div'), note = document.createElement('p'); let pick = null; grid.className = 'decks'; note.textContent = `Deck ${sy}. The top of the ship is ${DECKS - 1}, the bilges are 0.`; this.freeze()
    for (let k = DECKS - 1; k >= 0; k--) { const b = document.createElement('button'), ok = liftStops(sx, k, sz), been = this.map.decks.has(k); b.className = 'btn' + (been ? ' been' : '') + (k === sy ? ' here' : ''); b.textContent = k; b.disabled = !ok || k === sy; b.title = !ok ? 'Gate jammed' : been ? 'You have been on this deck' : ''; b.onclick = () => { pick = k; this.ui.close() }; grid.append(b) }
    const key = document.createElement('p'); key.textContent = 'Bright numbers are decks you have set foot on. Faded ones do not answer.'; box.append(note, grid, key)
    this.ui.panel('Which deck?', box, () => { this.resume(); if (pick !== null) this.liftGo(r, layout(sx, pick, sz).rooms.find(q => q.type === 'lift')) })
  }
  liftGo(from, to) {
    const w = this.w, dn = to.cy - from.cy, gate = r => doorsOf(r)[0].key; this.lg = { from, to, dn, t: 0, T: Math.min(13, 4 + Math.abs(dn) * .3), at: from.cy, dark: 1 }; const o = w.doors.get(gate(from)); if (o && o.target > .5) { w.toggle(o); this.audio.door(o.p) } this.save.doors[gate(to)] = 0; w.hold = to.id; this.save.ship.power = clamp(this.save.ship.power - 1)
  }
  liftTick(dt) {
    const g = this.lg, w = this.w, P = this.pl.p; if (!g) return; const gate = w.doors.get(doorsOf(g.moved ? g.to : g.from)[0].key); if (!g.go) { if (gate && gate.t > .01) return; if (w.cur?.id !== g.from.id) { this.lg = null; w.hold = null; return } g.go = 1; this.audio.lift(g.T); this.shake = .6 }
    g.t += dt; const f = Math.min(1, g.t / g.T), e = f * f * (3 - 2 * f), at = Math.round(g.from.cy + g.dn * e); if (at !== g.at) { g.at = at; this.ui.say(`DECK ${at}`, 1.4) } this.shake = Math.max(this.shake, f < .95 ? .16 : 0)
    if (!g.moved && f >= .5) { if (!w.rooms.has(g.to.id)) { g.t = g.T * .5; g.dark = .02; return } P[1] += g.dn * DECK; g.moved = 1; g.mt = g.t; w.cur = g.to; w.hold = null }
    const k = Math.abs(g.t - (g.mt ?? g.T * .5)); g.dark = k < .7 ? .02 : .72 + .28 * Math.sign(Math.sin(g.t * 5)) // a deck goes by; between two of them the lamps drop out
    if (f < 1) return; this.lg = null; const o = w.doors.get(doorsOf(g.to)[0].key); if (o && o.target < .5) { w.toggle(o); this.audio.door(o.p) } const q = g.to.id.split(',').map(Number); this.ui.say(`Deck ${g.to.cy}. ${cap(sectionName(q[0], q[1], q[2]))}.`, 5); this.store()
  }
  // ---- transfer plates: anywhere it has already been, or somewhere it picks itself
  supplies() { for (const k of ['fuse', 'filter', 'gasket', 'coil', 'battery', 'can', 'bottle', 'meds']) this.give(k, 5); this.give('rounds', 60); this.arms.gain('pistol'); const s = this.save; Object.assign(s, { food: 100, water: 100, warmth: 90, rest: 100, health: 100, lamp: 100 }); for (const k in s.ship) s.ship[k] = 100 }
  async goto(r, at, how) { // put him in another room, wherever it is
    const { p, yaw } = at || standIn(r), pl = this.pl; this.going = 1; this.paused = true; if (!how) { this.fadeTo = 1; await new Promise(f => setTimeout(f, 500)) } pl.p = [...p]; pl.yaw = yaw; pl.pitch = 0; pl.v = [0, 0, 0]; this.w.cur = null
    for (let i = 0; i < 200 && !this.w.rooms.has(r.id); i++) await new Promise(f => setTimeout(f, 50)); this.save.asleep = 0; this.fadeTo = 0; this.going = 0; this.resume(); this.store()
    if (!how) this.ui.say(`${cap(sectionName(...r.id.split(',').slice(0, 3).map(Number)))}, deck ${r.cy}.`)
  }
  padRoom(q) { return layout(...q).rooms.find(r => r.type === 'pad') }
  pad(u) {
    const s = this.save, id = u.room.id, on = s.pads[id], have = s.inv.fuse > 0 && s.inv.battery > 0, wait = Math.ceil(s.padT / 60)
    return { label: 'Transfer plate', sub: !on ? have ? 'Fit a fuse and a battery cell' : 'Dead. Needs a fuse and a battery cell' : this.padGo ? 'Step onto the plate' : wait > 0 ? `Recharging, about ${wait} min` : 'Choose where to go', f: () => {
      if (!on) { if (!have) { this.audio.clunk(u.w); return this.ui.say('The coils are whole and the plate is clean. Nobody has stood on it for a very long time. A fuse and a battery cell might start it.', 7) } if (s.ship.power < 12) return this.ui.say('The needle lifts a hair and falls back. The ring main is too weak.')
        s.inv.fuse--; s.inv.battery--; s.pads[id] = 1; s.ship.power = clamp(s.ship.power - 4); u.room.stale = true; this.audio.clunk(u.w); this.audio.relight(u.w); this.shake = Math.max(this.shake, .5); this.store(); return this.ui.say('The coils take the charge one after another. The ring around the plate comes up green.\nTRANSFER STATION READY.', 8) }
      if (this.padGo) return this.ui.say('It is waiting for you on the plate.'); if (s.padT > 0) { this.audio.beep(330); return this.ui.say(`COILS HOT. ${Math.ceil(s.padT)} SECONDS.`) } if (s.ship.power < 8) return this.ui.say('NOT ENOUGH POWER ON THE RING.')
      this.padMenu(u)
    } }
  }
  padMenu(u) {
    const s = this.save, here = u.room.room, $ = (t, a = {}, ...k) => { const e = Object.assign(document.createElement(t), a); e.append(...k); return e }, box = $('div', { id: 'stops' }); this.freeze(); let pick
    const row = (name, note, where, go) => box.append($('button', { onclick: () => { pick = go; this.ui.close() } }, $('b', { textContent: name }), $('small', { textContent: note }), $('small', { textContent: where })))
    row('Anywhere', 'long recharge', 'It chooses. Somewhere you have not been', { any: 1 })
    for (const id of Object.keys(s.pads)) if (id !== here.id) { const q = id.split(',').map(Number), dx = (q[0] - Math.floor(here.cx / 12)) * 48, dd = q[1] - here.cy; row(cap(sectionName(...q)), `deck ${q[1]}`, [dx && `${Math.abs(dx)} m ${dx > 0 ? 'towards the bow' : 'towards the stern'}`, dd && `${Math.abs(dd)} deck${Math.abs(dd) > 1 ? 's' : ''} ${dd > 0 ? 'up' : 'down'}`].filter(Boolean).join(', ') || 'across the Hollow', { id }) }
    this.ui.panel('Transfer to', box, () => { this.resume(); if (pick) { this.padGo = { ...pick, from: here, t: 40, c: 0 }; this.audio.beep(990); this.ui.say('Step onto the plate and stand still.', 6) } })
  }
  padAny(from) { // a station nobody has woken yet, anywhere on the ship
    const s = this.save; for (let i = 0; i < 400; i++) { const P = padsIn(Math.floor((Math.random() * 2 - 1) * SX / 4), Math.random() * DECKS / 3 | 0, Math.random() < .5 ? 1 : 0); if (!P.length) continue; const r = this.padRoom(P[Math.random() * P.length | 0]); if (r && r !== from && (i > 200 || !s.pads[r.id])) return r } return null
  }
  padTick(dt) {
    const s = this.save, g = this.padGo; s.padT = Math.max(0, s.padT - dt); if (!g) return; const P = this.pl.p, on = Math.hypot(P[0] - (g.from.cx + g.from.w / 2) * CELL, P[2] - (g.from.cz + g.from.d / 2) * CELL) < .95 && this.w.cur?.id === g.from.id
    if (!on) { if (g.c > 0) { g.c = 0; this.ui.say('The hum falls away. It wants you on the plate.', 4) } if ((g.t -= dt) < 0) { this.padGo = null; this.ui.say('TRANSFER CANCELLED.') } return }
    if (g.c === 0) this.audio.charge(P); g.c += dt; this.shake = Math.max(this.shake, g.c * .35); if (g.c < 3.2) return
    this.padGo = null; const r = g.any ? this.padAny(g.from) : this.padRoom(g.id.split(',').slice(0, 3).map(Number)); if (!r) return this.ui.say('NO ANSWER FROM ANY STATION.')
    const nw = !s.pads[r.id]; s.pads[r.id] = 1; s.padT = g.any ? 240 : 40; s.ship.power = clamp(s.ship.power - (g.any ? 5 : 3)); const old = this.w.rooms.get(r.id); if (old && !old.live) old.stale = true; this.ui.flash(); this.audio.leap(); this.fade = this.fadeTo = 1; const sec = r.id.split(',').slice(0, 3).map(Number)
    this.goto(r, { p: [(r.cx + r.w / 2) * CELL, r.cy * DECK + .2, (r.cz + r.d / 2) * CELL], yaw: this.pl.yaw }, 1).then(() => { this.shake = 1; this.ui.say(nw ? `Your teeth ache. The light goes out of your eyes slowly.\n${cap(sectionName(...sec))}, deck ${r.cy}. It will remember this place.` : `${cap(sectionName(...sec))}, deck ${r.cy}.`, 9) })
  }
  // ---- trams run along the Hollow, driverless
  tram() {
    const s = this.save, r = this.w.cur; if (!r) return; if (s.ship.power < 6) return this.ui.say('The doors twitch. There is not enough power on the ring to move it.')
    const sx = Math.floor(r.cx / 12), sz = Math.floor(r.cz / 12), sy = r.cy, $ = (t, a = {}, ...k) => { const e = Object.assign(document.createElement(t), a); e.append(...k); return e }, box = $('div', { id: 'stops' }), stops = []
    for (const d of [-20, -12, -8, -4, 4, 8, 12, 20]) if (isStation(sx + d, sy, sz)) stops.push([sx + d, sy, sz]); stops.push([sx, sy, sz >= 0 ? -3 : 2]); for (const d of [-10, -5, 5, 10]) if (sy + d >= 0 && sy + d < 60) stops.push([sx, sy + d, sz])
    this.freeze(); let ride = null
    for (const q of stops) { const st = layout(...q).rooms.find(a => a.type === 'station'); if (!st) continue; const dx = (q[0] - sx) * 48, dd = q[1] - sy, where = dx ? `${Math.abs(dx)} m ${dx > 0 ? 'towards the bow' : 'towards the stern'}` : dd ? `${Math.abs(dd)} decks ${dd > 0 ? 'up' : 'down'}, by the inclined line` : 'across the Hollow'
      box.append($('button', { onclick: () => { ride = st; this.ui.close() } }, $('b', { textContent: sectionName(...q) }), $('small', { textContent: this.map.known(st.id) ? 'visited' : '' }), $('small', { textContent: `Deck ${q[1]}, ${where}` }))) }
    this.ui.panel('Where to?', box, () => ride ? this.ride(ride) : this.resume())
  }
  ride(st) {
    const s = this.save; this.paused = true; this.fadeTo = 1; this.audio.tram(); s.ship.power = clamp(s.ship.power - 1.5); this.ui.say(['The doors close on their own. Nobody is driving.', 'Dark windows slide past, then one that is lit, then dark ones.', 'You sit where the seat is already worn. The rails sing.', 'An announcement plays, too slow to understand.'][Math.random() * 4 | 0], 5)
    setTimeout(async () => {
      this.pl.p = [(st.cx + st.w / 2) * CELL, st.cy * DECK + .01, st.cz * CELL + 2.6]; this.pl.yaw = 0; this.w.cur = null; s.hours += .15
      for (let i = 0; i < 150 && !this.w.rooms.has(st.id); i++) await new Promise(r => setTimeout(r, 60))
      this.fadeTo = 0; this.audio.door(this.pl.p); this.resume(); this.ui.say(`${sectionName(Math.floor(st.cx / 12), st.cy, Math.floor(st.cz / 12))}. Deck ${st.cy}.`); this.store()
    }, 4200)
  }
  bot(a) {
    const s = this.save, gift = a.gift && !(s.botDay === Math.floor(s.hours / 12)); return { label: 'Caretaker', sub: gift ? 'Something rattles in its tray' : 'Still on its rounds', f: () => {
      this.audio.chirp(a.p); if (gift) { a.gift = 0; s.botDay = Math.floor(s.hours / 12); const k = ['fuse', 'fuse', 'gasket', 'filter', 'coil'][Math.random() * 5 | 0]; this.give(k); return this.ui.say(`It opens its tray. ${ITEMS[k][0]}, polished. It has been saving it for someone.`, 7) }
      this.ui.say(['MIND THE WET FLOOR.', 'GOOD MORNING. IT HAS BEEN 31,204 DAYS SINCE THE LAST COMPLAINT.', 'It waits, politely, for you to lift your feet.', 'PLEASE REPORT SPILLS. The word SPILLS takes it a long time.', 'It turns its lamp towards you, then away, the way you would for a sleeper.'][Math.random() * 5 | 0], 6)
    } }
  }
  sleep(u) {
    this.paused = true; this.fadeTo = 1; const s = this.save; setTimeout(() => {
      s.rest = 100; s.hours += 6.5; s.food = clamp(s.food - 13); s.water = clamp(s.water - 15); s.health = clamp(s.health + 25); for (const k in s.ship) s.ship[k] = clamp(s.ship[k] - 6); s.warmth = clamp(s.warmth + (s.ship.heat > 20 ? 25 : -10)); s.lamp = clamp(s.lamp + 40); this.wt = undefined; for (const d of this.w.rooms.values()) if (d.room.den) { const n = d.items.length; this.denLater(d); if (d.items.length > n) { const it = d.items.pop(); d.items.push(it); const m = new THREE.Mesh(this.geo(it.t), this.R.mat); m.position.set(it.w[0] - this.R.O[0], it.w[1], it.w[2] - this.R.O[2]); this.R.scene.add(m); this.items.set(it, m) } } s.bed = [...this.pl.p]; this.store(); this.fadeTo = 0; this.paused = false
      const h = Math.random(); if (s.hours > 20 && h < .3) { s.hints++; this.ui.say(['You wake. Someone has pulled a blanket over you.', 'You wake. The door is closed. You are almost sure you left it open.', 'You dreamed of footsteps. When you open your eyes they go on for three more steps.', 'There is a smell of soup. It fades before you are properly awake.'][Math.random() * 4 | 0], 8); if (h < .1) this.audio.walk([this.pl.p[0] + 9, this.pl.p[1], this.pl.p[2] + 4], 3) } else this.ui.say(`Day ${1 + Math.floor(s.hours / 24)}. The ship is still here.`)
    }, 2200)
  }
  terminal(u) {
    const s = this.save, A = this.audio, r = new Rng(hash(u.sid, 3)); if (s.ship.power < 5) return this.ui.say('The glass is cold. There is no power for it.'); A.clunk(u.w); this.freeze(); this.ui.onKey = () => A.beep(660 + Math.random() * 200)
    const room = this.w.cur, bar = v => '['.padEnd(1 + Math.round(v / 5), '#').padEnd(21, '.') + '] ' + String(Math.round(v)).padStart(3) + '%', head = `EREBOS  LIFE SUPPORT NETWORK 4       NODE ${(u.sid % 65536).toString(16).toUpperCase().padStart(4, '0')}`
    const crew = 4211, day = Math.floor(s.hours / 24) + 1; const status = () => [head, '', 'RING MAIN', ...['power', 'air', 'water', 'heat'].map(k => `  ${k.toUpperCase().padEnd(7)}${bar(s.ship[k])}  ${s.ship[k] < 12 ? 'FAILING' : s.ship[k] < 35 ? 'LOW' : 'HOLDING'}`), '', 'Service any unit on the ring to restore it.', '  power: fuse    air: filter    water: gasket    heat: coil', '', `BIOMASS INDEX  ${(311 + (u.sid % 90)).toFixed(0)}% OF DESIGN`, `HULL           ${s.hours % 7 < 3 ? 'SEALED' : 'SEALED (EST.)'}`]
    const login = lastLogin(u.sid); if (login.includes('ago   user: ----')) s.hints++
    this.ui.terminal([head, '', login, '', 'Ready.'], [['STATUS', status], ['MAP', () => map(room, this.pl.p)], ['LOG', () => { const n = note(u.sid + 1 + (this.lg = (this.lg || 0) + 1) % 3); return [head, '', `ENTRY  YEAR ${n.year}   ${n.who.toUpperCase()}`, '', n.text] }], ['CREW', () => [head, '', `MANIFEST        ${crew}`, 'DECEASED        3904', 'IN SUSPENSION    306   (NOT VERIFIED)', `AWAKE              ${s.hints > 4 ? 2 : 1}`, '', ...(s.hints > 4 ? ['Second signature: unregistered.', `Last position:    DECK ${room.cy - 3}`] : [`You are listed as: ${person(new Rng(hash(s.bed?.[0] | 0, 1))).toUpperCase()}`])]], ['CALL', () => { s.sent++; this.replyT = s.sent > 2 && Math.random() < .5 ? 25 + Math.random() * 60 : 0; return [head, '', 'OPEN CHANNEL, ALL DECKS', '', '> is anyone there', '', s.sent === 5 ? '< please keep your lamp off on the bridges. it can see the lamp' : s.sent > 5 && s.sent % 4 === 0 ? '< i liked it better when you hummed' : 'NO ANSWER.  CARRIER PRESENT.'] }]], () => this.resume())
  }
  freeze() { this.paused = true; document.exitPointerLock?.() }
  resume = () => { this.paused = false; if (!this.ui.touch) this.input?.lock(this.R.canvas) }
  // ---- presence: quiet, rare, never confirmed
  hint() {
    const s = this.save, P = this.pl.p, a = this.pl.yaw + Math.PI + (Math.random() - .5), at = d => [P[0] - Math.sin(a) * d, P[1], P[2] - Math.cos(a) * d], k = Math.random(); s.hints++
    if (this.R.far.active && this.R.far.mode === 0 && Math.abs(P[2]) < 100 && k < .8) { const x = P[0] + (Math.random() < .5 ? -1 : 1) * (70 + Math.random() * 110), y = (Math.round(P[1] / DECK) + (Math.random() * 9 | 0) - 6) * DECK + 1.4; this.walker = { p: [x, y, P[2] > 0 ? -93 : 93], v: Math.random() < .5 ? .9 : -.9, t: 50, i: 0, seen: 0 }; return }
    if (k < .3) return this.audio.walk(at(14), 4 + Math.random() * 4 | 0); if (k < .52) return this.audio.knock(at(12), 3); const o = this.trail.find(o => !o.lock && o.target > .5 && this.w.doors.has(o.key) && !this.w.visible.has(o.ra?.id) && !this.w.visible.has(o.rb?.id)); if (o) { this.w.toggle(o); return this.audio.door(o.p) } for (const d of this.w.rooms.values()) if (!this.w.visible.has(d.id) && d.lampsW.some(l => l.s)) { for (const l of d.lampsW) l.s = 0; return this.audio.clunk(d.org) }
  }
  use() { if (this.paused) return; const t = this.find(); t?.f() }
  toggleLamp() { if (this.paused) return; this.lampOn = !this.lampOn; this.audio.clunk([this.pl.p[0], this.pl.p[1] + 1, this.pl.p[2]]) }
  openMap() { if (this.paused) return this.ui.close(); this.freeze(); mapPanel(this.ui, this.map, this.resume) }
  dev() { this.ui.close(); this.freeze(); devPanel(this.ui, this, () => { if (!this.going) this.resume() }) }
  bag() { if (this.paused) return this.ui.close(); this.freeze(); this.ui.bag(this, k => this.consume(k)) }
  update(dt) {
    const s = this.save, R = this.R, P = this.pl.p, w = this.w, A = this.audio; this.t += dt; const h = dt / 150; this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 1.6)
    const inp = this.input?.poll() || { x: 0, y: 0 }, here = w.rooms.get(w.cur?.id), deep = here?.wet && P[1] < here.org[1] + .2 ? w.level(here) : 0, weak = (s.health < 30 || s.rest < 8 ? .7 : 1) / (1 + deep * 2.2), o = [...P]; this.pl.minH = deep > .4 ? deep + .38 : 0; if (!this.paused) this.pl.update(dt, inp, weak); w.update(P, dt, R.camera); this.pl.camera(R.camera, R.O, this.t); if (this.shake > .01) { this.shake *= Math.exp(-dt * 1.7); const k = this.shake, c = R.camera; c.position.y += Math.sin(this.t * 31) * .012 * k; c.rotation.z += Math.sin(this.t * 7.3) * .012 * k; c.rotation.x += Math.sin(this.t * 23) * .005 * k; c.updateMatrixWorld() } if (s.asleep && !this.paused) this.waking(dt); const cur = w.cur, f = field(P[0], P[1], P[2]), cn = this.condAt(); f.growth *= cn.plants; f.wet = Math.min(1, f.wet * cn.wet * 1.2 + deep * 3); R.env.wade = (R.env.wade || 0) + ((deep > .05 ? Math.min(1, this.pl.moving / 1.4) : 0) - (R.env.wade || 0)) * Math.min(1, dt * 3)
    if (deep > .05 && !s.felt.flood && !s.asleep) { s.felt.flood = 1; this.ui.say('Black water, bitterly cold. A hundred years of leaks have run down here.\nA section this wet must have a pump room.', 9) }
    if (cur && cur.id !== this.inId) { const a = s.dens[this.inId]; if (a) a.h = s.hours; this.inId = cur.id; if (cur.den) this.denEnter(cur.id) }
    if (!this.paused) { // one ship hour is two and a half minutes
      s.hours += h; s.dist += Math.hypot(P[0] - o[0], P[2] - o[2]); const run = inp.run && this.pl.moving > 2.5 ? 1.8 : 1; s.food = clamp(s.food - h * 2.6 * run); s.water = clamp(s.water - h * 3.4 * run); s.rest = clamp(s.rest - h * 3.2 * (s.ship.air < 15 ? 2 : 1)); const cold = s.ship.heat < 25 ? 1 : 0; s.warmth = clamp(s.warmth - h * deep * 48 + h * (cold ? -5 : (72 - s.warmth) * .2)); for (const [k, v] of [['power', 1.5], ['air', 1.15], ['water', .9], ['heat', 1.3]]) s.ship[k] = clamp(s.ship[k] - h * v); s.health = clamp(s.health + h * ((s.food > 20 && s.water > 20 ? 5 : 0) - (s.food < 1 ? 9 : 0) - (s.water < 1 ? 14 : 0) - (s.warmth < 5 ? 9 : 0) - (s.ship.air < 3 ? 6 : 0))); if (s.safe) s.health = Math.max(s.health, 60)
      if (this.lampOn) { s.lamp = clamp(s.lamp - dt / 11); if (s.lamp <= 0 && !this.told) { this.told = 1; this.ui.say('The lamp fades to an ember. It charges slowly while it is off.') } } else s.lamp = clamp(s.lamp + dt / 24)
      if (s.health < .5) { this.arms.held = false; this.paused = true; this.fadeTo = 1; setTimeout(() => { this.pl.p = [...(s.bed || this.spot(startRoom()))]; this.brood.small.list = this.brood.small.list.filter(a => a.st !== 'hunt'); Object.assign(s, { health: 45, food: Math.max(s.food, 30), water: Math.max(s.water, 30), warmth: 50, rest: 60 }); s.hours += 19; s.hints++; w.cur = null; this.fadeTo = 0; this.paused = false; this.ui.say(s.pod && Math.hypot(P[0] - s.pod[0], P[2] - s.pod[2]) < 1 ? 'You wake by the pod. You did not walk here.' : 'You wake in your bunk. You did not walk here.', 8) }, 3000) }
      this.watch(dt); this.padTick(dt); this.liftTick(dt); if (this.brood.danger > 0) this.hintT = Math.max(this.hintT, 30); if (s.health > 45) this.low = 0
      if ((this.hintT -= dt) < 0) { this.hintT = 140 + Math.random() * 260; this.hint() } if (this.replyT > 0 && (this.replyT -= dt) <= 0) A.knock([P[0] + 7, P[1], P[2] - 6], s.sent % 4 + 2)
      if (this.pl.stepped) A.step(this.pl.stepped === 'ladder' ? 'ladder' : deep > .04 ? 'water' : f.growth > .6 ? 'moss' : cur && ['utility', 'engine', 'hydro', 'server', 'bridge', 'corridor'].includes(cur.type) ? 'grate' : 'x', this.pl.crouch); if (cur && w.rooms.has(cur.id) && !this.map.known(cur.id)) { this.map.add(w.rooms.get(cur.id)); s.seen++; { const d = w.rooms.get(cur.id), sec = cur.id.split(',').slice(0, 3).join(); if (cur.den) { s.hints++; this.ui.say(s.felt.den ? ['Another one. The bedding is warm.', 'Another bed, another candle. Whoever it is keeps moving.', 'The candle is out, and still smoking.'][(s.felt.den - 1) % 3] : `The plan calls this a ${cur.type === 'closet' ? 'locker' : 'pipe shaft'}. Someone lives here. The candle is lit.`, 9); s.felt.den = (s.felt.den || 0) + 1 } else if (cur.sealed && !s.felt.sealed) { s.felt.sealed = 1; this.ui.say('Dust, and nothing else. This is what the ship looked like.', 7) } if (d.brood && !s.felt['n' + sec] && !s.cleared[sec]) { s.felt['n' + sec] = 1; if (s.felt.nest) this.ui.say('Shells again. Step lightly.', 6); else { s.felt.nest = 1; this.ui.say('Eggshells, thick as a plate. Whatever was inside got out by itself.', 8) } } } if (!s.asleep) { const k = w.rooms.get(cur.id).cond; if (k !== 'worn' && !s.felt[k] && cur.type === 'corridor') { s.felt[k] = 1; this.ui.say({ kept: 'The floor here is clean. Somebody, or something, still mops it.', green: 'It smells of rain in here. There has never been rain in here.', foul: 'The smell reaches you before the light does. Your boots stick.' }[k], 8) } } if (cur.type === 'overlook' && !s.saw) { s.saw = 1; this.ui.say('It goes on for kilometres. There is weather in here.', 8) } }
      if ((this.saveT += dt) > 15) { this.saveT = 0; this.store() } if (!this.fT || (this.fT -= dt) < 0) { this.fT = .1; this.ui.target(this.find()); this.mini.update(cur) }
      for (const [k, lim, m] of [['food', 20, 'You are hungry. Something small is scratching behind the panels.'], ['water', 20, 'Your tongue sticks to your teeth.'], ['warmth', 20, 'You cannot feel your fingers. The heat has gone out of the deck.'], ['rest', 15, 'You read the same sign three times. You need a bunk.']]) { const key = '_' + k; if (s[k] < lim && !this[key]) { this[key] = 1; this.ui.say(m) } else if (s[k] > lim + 15) this[key] = 0 }
    } else this.ui.target(null)
    const snd = deep > .05 && this.pl.moving > .4 ? 1.2 : this.pl.crouch ? .25 : this.pl.moving > 2.5 ? 1.5 : this.pl.moving > .4 ? .8 : .3; if (!this.paused) this.brood.update(dt, snd); this.arms.update(this.paused ? 0 : dt)
    if (!this.paused) this.insects.update(dt, snd, this.lampOn ? p => this.beamHits(p) : null, this.lampOn, this.brood.danger)
    this.ui.vitals(s); this.fauna.update(dt, this.pl.crouch ? .25 : this.pl.moving > 2.5 ? 1.3 : this.pl.moving > .4 ? .8 : .35, p => this.beamHits(p))
    // lamp held low in the right hand; its bounce is one virtual light where the beam lands
    const d = this.pl.dir(), fl = R.flash, c = R.camera.position, cy = Math.cos(this.pl.yaw), sy = Math.sin(this.pl.yaw); this.ld ||= [...d]; for (let i = 0; i < 3; i++) this.ld[i] += (d[i] - this.ld[i]) * Math.min(1, dt * 14); fl.pos.set(c.x + cy * .2, c.y - .24, c.z - sy * .2); fl.dir.set(...this.ld).normalize(); const tgt = this.lampOn ? (s.lamp > 0 ? 23 * Math.min(1, .25 + s.lamp / 20) * (this.near ?? 1) : 2.5) : 0; fl.power += (tgt - fl.power) * Math.min(1, dt * 18); if (fl.power < .05) fl.power = 0
    if (fl.power) { const e = [fl.pos.x + R.O[0], fl.pos.y, fl.pos.z + R.O[2]], [t, n] = w.ray(e, d, 12); this.wallT = n ? t : 9; this.near = .3 + .7 * Math.min(1, Math.max(0, (t - .5) / 4)); /* the iris closes down on near things */ R.bounce.i = n ? 5 * fl.power / 27 / (1 + t * .35) : 0; R.bounce.p.set(e[0] - R.O[0] + d[0] * (t - .15), e[1] + d[1] * (t - .15), e[2] - R.O[2] + d[2] * (t - .15)); if (n) R.bounce.n.set(...n) }
    // which vista, if any, needs remembering
    let v = null, near = 1e9; for (const r of w.rooms.values()) { const q = r.room; if (!q.open && q.type !== 'bridge') continue; const x = Math.max(r.lo[0] - P[0], 0, P[0] - r.hi[0]), z = Math.max(r.lo[2] - P[2], 0, P[2] - r.hi[2]), k = Math.hypot(x, z) + Math.abs(r.org[1] - P[1]); if (k < near && k < 30) { near = k; v = q } } R.far.set(!!v, v?.space ? 1 : 0, !v || v.type === 'bridge' || v.bridge ? 0 : v.open === 'z0' ? -1 : 1)
    const inHollow = Math.abs(P[2]) < 190; R.env.sky = inHollow ? [.15, .205, .185] : [.0015, .002, .003]; const pw = s.ship.power; R.env.power = (.12 + .88 * Math.min(1, pw / 28)) * (this.lg?.dark ?? 1) * (this.dip > 0 && Math.sin(this.t * 17) > -.2 ? .4 : 1) * (pw < 22 && Math.sin(this.t * 3.1) * Math.sin(this.t * 7.7) > .72 ? .35 : 1); R.env.fog = .012 + .016 * cn.grime * .6 + .02 * f.wet; R.env.desat = clamp(1 - Math.min(s.health, s.warmth * 2, s.food * 4, s.water * 4) / 50, 0, 1) + (s.ship.air < 15 ? .3 : 0); R.env.fade = this.fade
    let lum = 0; for (const l of R.lamps.slice(0, 5)) lum += l.i * (l.c[0] + l.c[1] + l.c[2]) / (2 + (l.k > 30 ? 99 : Math.max(l.k, 0) ** 2 * .3)); const ex = 2.1 - Math.min(1, lum * .22 + fl.power * .012) * 1.05; this.ex = this.ex ? this.ex + (ex - this.ex) * Math.min(1, dt * .7) : ex; R.env.exposure = this.ex // slow eyes
    const W = this.walker; if (W) { W.t -= dt; W.p[0] += W.v * dt; const q = [W.p[0] - c.x - R.O[0], W.p[1] - c.y, W.p[2] - c.z - R.O[2]], l = Math.hypot(...q); if (this.lampOn && (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l > .975) W.seen += dt; if (W.seen > 1.2) { W.v = 0; if (W.seen > 2.6) W.t = Math.min(W.t, .01) } W.i += ((W.t > 0 ? 1 : 0) - W.i) * Math.min(1, dt * (W.t > 0 ? 1 : 9)); R.env.walker = [W.p[0] - R.O[0], W.p[1] + Math.abs(Math.sin(this.t * 3)) * .06, W.p[2] - R.O[2], W.i]; if (W.t < -1) { this.walker = null; R.env.walker = [0, 0, 0, 0] } }
    let hum = 0; for (const l of R.lamps.slice(0, 4)) hum = Math.max(hum, l.i * .03 / (1 + Math.max(0, l.k))); A.update(dt, { p: P, yaw: this.pl.yaw, hum: Math.min(.05, hum), hollow: v && !v.space ? Math.max(0, 1 - near / 18) : 0, wet: f.wet, power: pw / 100, aft: clamp((1500 - P[0]) / 5500, 0, 1) * (P[1] < 90 ? 1 : .6) }); R.render(dt)
  }
}
