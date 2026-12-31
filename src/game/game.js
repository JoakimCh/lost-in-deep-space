// Rules of the world: needs, ship systems, things to use, and the small signs that you may not be alone.
import { Impacts } from './impact.js'
import { Shards } from './shards.js'
import { Sheets } from './sheets.js'
import { Mesh } from '../lib/things.js'
import { SEED, OPT, HOME, seedOf, SX, DECKS, DECK, CELL, field, setBay, secX, secZ } from '../ship/core.js'
import { startRoom, layout, doorsOf } from '../ship/layout.js'
import { target as ladder, drop } from './climb.js'
import { COND, nameOf, sectionName, coldRoom, floodAt, hisBay } from '../ship/plan.js'
import { Geo, M } from '../ship/geo.js'
import { World, secOf } from './world.js'
import { toGeometry } from '../render/shape.js'
import { Player } from './player.js'
import { Fauna } from './fauna.js'
import { Cats, COATS } from './cats.js'
import { $, ITEMS, TABS } from './ui.js'
import { ShipMap, MiniMap, mapPanel } from './map.js'
import { Insects } from './insects.js'
import { Drips } from './drips.js'
import { Showers } from './showers.js'
import { Fountains } from './fountain.js'
import { Replicators } from './replicator.js'
import { LightInfo } from './lightinfo.js'
import { Laundry } from './laundry.js'
import { Still } from './still.js'
import { Pack } from './pack.js'
import { Loader } from './loader.js'
import { Gore } from './gore.js'
import { Perch } from './perch.js'
import { Steam } from './steam.js'
import { React } from './react.js'
import { Robots } from './robots.js'
import { Air } from './air.js'
import { snake, blocks, dump, trends, chart, unitList, callUnit, beds, patients, letters, owner } from './screens.js'
import { Brood } from './brood.js'
import { Weavers } from './weaver.js'
import { DoorLights } from './doorlights.js'
import { Panes } from './panes.js'
import { Parts } from './parts.js'
import { RailArms } from './railarm.js'
import { Lofts } from './loft.js'
import { Tracks } from './tracks.js'
import { Balls } from './balls.js'
import { BOOKS } from './books.js'
import { dream } from './dreams.js'
import { Glass } from './glass.js'
import { Windups } from './windup.js'
import { Speak } from './speak.js'
import { Sky } from './sky.js'
import { Walkers } from './walkers.js'
import { Dive } from './dive.js'
import { Lock } from './outside.js'
import { Deeds } from './deeds.js'
import { Record } from './record.js'
import { Body } from './body.js'
import { Stream } from './stream.js'
import { Drink } from './drink.js'
import { Goals } from './goals.js'
import { Warmth } from './warmth.js'
import { Death, lives, nextStart } from './death.js'
import { Sensors } from './sensors.js'
import { Tracker } from './tracker.js'
import { Hideouts } from './hide.js'
import { Arms, gunGeo, GUNS } from './arms.js'
import { LOOK, magGeo } from '../ship/guns.js'
import { devPanel, standIn, cap } from './dev.js'
import { specials } from './term.js'
import { LOOKS, BOTSAY, CALLS, ENTER, DRAWINGS, note, lastLogin, map, person } from './lore.js'
import { Tape, TAPES } from './tapes.js'
import { Drift } from './drift.js'
import { Prints } from './prints.js'
import { Crane } from './crane.js'
import { Parlour } from './parlour.js'
import { Cinema } from './cinema.js'
import { Wicks } from './wicks.js'
import { Chalk } from './chalk.js'
import { Booth } from './booth.js'
import { Post } from './post.js'
import { Fishing } from './fishing.js'
import { Grow, SEEDS, KINDS, MOIST, STAGE, keyOf, tend, stage, wild } from './grow.js'
import { Ears } from './hear.js'
import { Acoustics } from './acoustics.js'
import { pencil, keep, book } from './sketch.js'
import { page, PAGE } from './lives.js'
import { Rain } from './rain.js'
import { Birds } from './birds.js'
import { Trams } from './tram.js'
import { Boots } from './boot.js'
import { P as SHIP, liftOn, line, basinParts } from '../ship/sections.js'
import { Grid } from './grid.js'
import { Dice, diceFor, chanceOf, numberOf, luckOf, seedPlay } from '../lib/chance.js'
import { after, tick, restart } from '../lib/clock.js'

const luck = luckOf('game')
// one save per ship
export const saveKey = () => 'erebos.save.1' + (SEED === seedOf(HOME) ? '' : '.' + (SEED >>> 0).toString(36))
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v))
const NEED = { power: 'fuse', air: 'filter', water: 'gasket', heat: 'coil' }
const MACH = { power: 'Power regulator', air: 'Air scrubber', water: 'Water pump', heat: 'Heat exchanger' }
const SAVE = 26 // goes up when an old save no longer fits

const fresh = () => ({
  v: SAVE,
  start: nextStart(),
  played: 0,
  asleep: 1,
  safe: 0,
  mended: {},
  felt: {},
  plans: {},
  cleared: {},
  crates: {},
  tide: {},
  dens: {},
  mag: {},
  gun: null,
  p: null,
  yaw: 0,
  food: 68,
  water: 60,
  warmth: 72,
  rest: 80,
  health: 100,
  lamp: 100,
  ship: { power: 58, air: 66, water: 52, heat: 49 },
  inv: { battery: 1, can: 1 },
  notes: [],
  doors: {},
  taken: {},
  hours: 7,
  seen: 0,
  dist: 0,
  bed: null,
  hints: 0,
  sent: 0
})

// the game is in development: an older save starts over, also when somebody added a field to fresh() and forgot to
// raise SAVE
export const loadSave = () => {
  try {
    const s = JSON.parse(localStorage.getItem(saveKey()))
    return s?.v === SAVE && Object.keys(fresh()).every(k => k in s) ? s : null
  } catch {
    return null
  }
}

export class Game {
  constructor(R, ui, audio, trial) {
    // shapes that would hold up the picture in which they are first needed. Made one by one while the game loads, and
    // what is left after that
    this.R = R
    this.ui = ui
    ui.keep = () => {
      if (this.save && !this.save.asleep) this.store()
    }
    this.audio = audio
    this.trial = trial
    this.save = trial ? { ...fresh(), start: 0 } : loadSave() || fresh()
    restart()
    seedPlay(
      trial ? 0 : numberOf('journey', lives().n, this.save.played * 10)
    ) /* the same life goes on from the same place in the same way */
    setBay(this.save.start)
    this.w = new World(R, this.save)
    this.grid = new Grid(this)
    this.sheets = new Sheets(R, this.w)
    this.trams = new Trams(this)
    this.pl = new Player(this.w)
    this.map = new ShipMap(this.save, this.pl)
    this.mini = new MiniMap(this.map, () => this.openMap())
    ui.top.prepend(this.mini.el, this.mini.place)
    this.robots = new Robots(R, this.w, this.pl, audio)
    this.robots.game = this
    this.air = new Air(R, this.w, this.pl, audio)
    this.fauna = new Fauna(R, this.w, this.pl, audio,
      Math.round([14, 26, 44, 44][R.t.life] * Math.min(1.5, OPT.creatures)))
    this.cats = this.fauna.cats = new Cats(this)
    this.fauna.perch = new Perch(this)
    this.brood = new Brood(R, this.w, this.pl, audio, this)
    this.weavers = new Weavers(this)
    this.walkers = new Walkers(this)
    this.tracker = this.mini.tracker = new Tracker(this)
    this.hideouts = new Hideouts(this)
    this.doorlights = new DoorLights(this)
    this.impacts = new Impacts(this)
    this.parts = new Parts(this)
    this.shards = new Shards(this)
    this.panes = new Panes(this)
    this.sensors = new Sensors(this)
    this.death = new Death(this)
    this.dive = new Dive(this)
    this.goals = new Goals(this)
    this.body = new Body(this)
    this.stream = new Stream(this)
    this.showers = new Showers(this)
    this.laundry = new Laundry(this)
    this.fountains = new Fountains(this)
    this.replicators = new Replicators(this)
    this.lightInfo = new LightInfo(this)
    this.booze = new Drink(this)
    this.record = new Record(this)
    this.deeds = new Deeds(this)
    this.lock = new Lock(this)
    this.heat = new Warmth(this)
    this.railarms = new RailArms(this)
    this.lofts = new Lofts(this)
    this.tracks = new Tracks(this)
    this.glass = new Glass(this)
    this.windups = new Windups(this)
    this.birds = new Birds(this)
    this.boots = new Boots(this)
    this.speak = new Speak(this)
    this.sky = new Sky(this)
    this.balls = new Balls(this)
    this.arms = new Arms(R, this.w, this.pl, audio, this)
    this.insects = new Insects(R, this.w, this.pl, audio)
    this.steam = new Steam(this)
    this.react = new React(this)
    this.gore = new Gore(this)
    this.loader = new Loader(this)
    this.drips = new Drips(this)
    this.recycle = new Still(this)
    this.rain = new Rain(R, this.w, this.pl, audio)
    this.acoustics = new Acoustics(this)
    this.shake = 0
    this.quakeT = 200
    this.lampOn = false
    this.fade = 1
    this.fadeTo = 1
    this.t = 0
    this.saveT = 0
    this.hintT = 150
    this.cranes = new Crane(this)
    this.chalk = new Chalk(this)
    this.parlour = new Parlour(this)
    this.cinema = new Cinema(this)
    this.wicks = new Wicks(this)
    this.booth = new Booth(this)
    this.post = new Post(this)
    this.fishing = new Fishing(this)
    this.items = new Map()
    this.geos = {}
    this.pack = new Pack(this)
    this.paused = true
    this.trail = []
    this.later = [...['lean', 'pale', 'old'].map(k => () => this.walkers.herd(k)),
      ...COATS.map((_, c) => () => this.cats.herd(c))]
    const s = this.save
    if (!s.p) {
      const r = startRoom(s.start)
      s.p = this.spot(r)
      s.yaw = r.w >= r.d ? -1.57 : 3.14
      s.bed = [...s.p]
    }
    this.pl.p = [...s.p]
    this.pl.yaw = s.yaw
    this.pl.pitch = s.pitch || 0
    this.w.listeners.push((e, d) => {
      if (e === 'load') {
        this.placeItems(d)
        this.cranes.load(d)
        this.parlour.load(d)
        this.cinema.load(d)
        this.wicks.load(d)
        this.chalk.load(d)
        if (this.save.asleep && hisBay(d.room) && !this.tour?.on) this.layDown(d)
      } else if (e === 'unload') {
        this.cranes.unload(d)
        this.parlour.unload(d)
        this.cinema.unload(d)
        this.wicks.unload(d)
        this.chalk.unload(d)
        for (const it of d.items) this.dropMesh(it)
      } else if (e === 'origin') {
        for (const it of this.items.keys()) {
          this.items.get(it).position.set(it.w[0] - R.O[0], it.w[1], it.w[2] - R.O[2])
        }
      }
    })
  }

  layDown(d) { // in front of the pod, looking out into the bay
    const s = this.save
    const u = d.uses.find(u => u.t === 'mypod')
    if (!u) return
    const at = q => q.map((v, i) => v + d.org[i])
    const a = at(u.out)
    const b = at(u.way)
    this.pl.p = a
    this.pl.yaw = Math.atan2(a[0] - b[0], a[2] - b[2])
    s.bed = [...a]
    s.pod = [...a]
  }

  // From the start menu into the game. The tour behind the menu may have gone far: then it is dark until his own room
  // is there again
  async begin() {
    const there = !this.tour || this.tour.stop()
    if (!there) {
      this.fade = this.fadeTo = 1
      for (let i = 0; i < 400 && !this.w.rooms.has(this.w.cur?.id); i++) {
        await new Promise(r => setTimeout(r, 25))
      }
    }
    this.tour = null
    this.paused = false
    this.fadeTo = 0
  }

  // The first lines. No camera move: it gets in the way when starting over often.
  waking(dt) {
    const s = this.save
    const t = this.wk = (this.wk || 0) + dt
    const line = (n, at, f) => {
      if (t > at && (this.wl || 0) === n) {
        this.wl = n + 1
        f()
      }
    }
    line(0, .3, () => {
      this.audio.noise(null, .3, 2.4, 2600, .5, 'bandpass', .6, .05, 700)
      this.ui.say('Cold. Then air, and a lid going up on its own.', 5)
    })
    line(1, 6, () => {
      this.audio.clunk(null)
      this.ui.say('Every other pod in the bay is open. The dust in them is as thick as a blanket.', 7)
    })
    line(2, 14, () => {
      this.ui.say(
        lives().n
          ? [
            'You have the feeling that you have been here before. That this is not the first time you wake up like this.',
            '“I have done this before.” You say it out loud. You do not know why.',
            'You know which way the lid opens before it moves. How do you know that?',
            'Again, you think. And then: what do you mean, again?'
          ][lives().n % 4]
          : 'Nobody woke you. Nobody is here to ask.',
        7
      )
      s.asleep = 0
      this.store()
    })
    line(3, 22, () => this.ui.say('It is too quiet. You would feel better with something in your hands.', 6))
  }

  spot(r) {
    return [(r.cx + (r.w === 1 ? .5 : 1)) * CELL, r.cy * DECK + .01, (r.cz + (r.d === 1 ? .5 : 1)) * CELL]
  }

  store() {
    if (this.dead || this.trial || this.tour?.on) return
    const s = this.save
    s.p = [...(this.sit?.back || this.pl.p)]
    s.yaw = this.pl.yaw
    s.pitch = this.sit ? 0 : this.pl.pitch
    try {
      localStorage.setItem(saveKey(), JSON.stringify(s))
    } catch {}
  }

  geo(t, n = 0) {
    if (t === 'rounds') t = 'r_' + this.arms.kind(n)
    if (GUNS[t]) {
      n %= LOOK[t].length
      if (this.geos[t + n]) return this.geos[t + n]
    }
    if (this.geos[t]) return this.geos[t]
    const g = new Geo(new Dice(5))
    g.solid = false
    if (this.pack.shape(t, g)) return this.geos[t] = toGeometry(g.finish())
    const P = M.PANEL
    const S = M.STEEL
    const o = { rust: .35, grow: .2 }
    if (t === 'crowbar') {
      g.push().move(-.15, .016, 0).rotZ(-1.571)
      gunGeo(t, g)
      g.pop()
    } else if (GUNS[t]) {
      g.push().move(0, .02, 0).rotZ(1.5)
      gunGeo(t, g, n)
      g.pop()
    } else if (t === 'drum') {
      g.push().move(-.17, .03, 0).rotZ(1.571)
      magGeo('mp7', g, 0, 1)
      g.pop()
    } else if (t.startsWith('r_')) {
      g.set(P, { r_colt: [.8, .62, .34], r_beretta: [.5, .66, .75], r_mac: [.62, .7, .4], r_mp7: [.95, .9, .78] }[t], o)
        .box(0, .03, -.02, .13, .06, .075, .005)
      g.set(S, [2.4, 1.7, .7], { rust: 0, grow: 0 })
      for (let i = 0; i < 6; i++) {
        g.cyl([-.045 + i * .018, .06, -.012], [-.045 + i * .018, .078, -.012], .006, .0045, 7)
      }
      g.push().move(-.075, .0145, .055).rotZ(1.571)
      magGeo(t.slice(2), g)
      g.pop()
    } /* a box of them, open, and one magazine in front of it */ else if (t === 'fuse') {
      g.set(M.CERAMIC, [1, .9, .7], o).cyl([-.05, .025, 0], [.05, .025, 0], .024).set(S, [2.2, 1.5, .8], o).cyl([-.075,
        .025, 0], [-.045, .025, 0], .027).cyl([.045, .025, 0], [.075, .025, 0], .027)
    } else if (t === 'filter') {
      g.set(P, [.5, .8, .75], o).cyl([0, 0, 0], [0, .03, 0], .085, .085, 20).cyl([0, .15, 0], [0, .18, 0], .085, .085,
        20)
      g.set(M.FABRIC, [1.6, 1.5, 1.3], { grow: 0 })
      for (let i = 0; i < 20; i++) {
        const a = i * .314
        g.box(Math.cos(a) * .065, .09, Math.sin(a) * .065, .014, .12, .014, .003)
      }
    } else if (t === 'gasket') {
      const p = []
      for (let i = 0; i <= 20; i++) {
        p.push([Math.cos(i * .314) * .08, .012, Math.sin(i * .314) * .08])
      }
      g.set(M.RUBBER, [4, 1, .7], o).tube(p, .012, 7)
    } else if (t === 'coil') {
      const p = []
      for (let i = 0; i <= 70; i++) {
        p.push([i * .0025 - .09, .035 + Math.cos(i * .7) * .028, Math.sin(i * .7) * .028])
      }
      g.set(S, [3.6, 1.6, .7], { rust: 0, grow: 0 }).tube(p, .005, 6)
    } else if (t === 'can') {
      g.set(S, [2, 1.9, 1.7], o).lathe(0, 0, 0, [[0, 0], [.036, 0], [.038, .005], [.036, .1], [.038, .106], [.034,
        .106], [.033, .1], [0, .1]], 18).set(M.PAPER, [1, .6, .35], { ex: 99, grow: .2 }).cyl([0, .015, 0], [0, .088,
          0], .0372, .0372, 18, false)
    } else if (t === 'bottle') {
      g.set(M.GLOW, [.05, .1, .11], { grow: 0 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.04, .02], [.04, .15], [.015, .19],
        [.015, .21], [0, .21]], 16).set(P, [.4, .6, .9], o).cyl([0, .2, 0], [0, .225, 0], .018)
    } else if (t === 'meds') {
      g.set(P, [1.7, 1.7, 1.6], o).box(0, .05, 0, .24, .1, .16, .015).set(P, [1.6, .2, .15], o).box(0, .102, 0, .1,
        .006, .03, .002).box(0, .102, 0, .03, .006, .1, .002)
    } else if (t === 'battery') {
      g.set(P, [.35, .36, .38], o).box(0, .05, 0, .1, .1, .07, .008).set(P, [1.8, 1.2, .2], o).box(0, .05, 0, .102, .03,
        .072, .008).set(S, [2.4, 1.6, .7], o).cyl([-.025, .1, 0], [-.025, .115, 0], .01).cyl([.025, .1, 0], [.025, .115,
          0], .01)
    } else if (t === 'note') {
      g.set(M.PAPER, [1.3, 1.25, 1.1], { ex: 1, grow: 0, rust: 0 }).box(0, .003, 0, .17, .003, .22, .001).box(.03, .006,
        .02, .17, .003, .22, .001)
    } else if (!['seeds', 'drum', 'tracker', 'crisp', 'choc', 'tape', 'booze', 'pills', 'seds', 'vits', 'clothes']
      .includes(t))
    {
      g.set(M.CERAMIC, [2, 1.9, 1.7], { grow: 0 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [.04, .09], [
        .037,
        .092
      ], [.034, .06], [0, .058]], 18)
    }
    if (t === 'seeds') {
      g.set(M.PAPER, [1.05, .98, .78], { rust: 0, grow: 0, ex: 99 }).box(0, .006, 0, .075, .01, .11, .002)
      g.set(P, [.35, .55, .25], { rust: 0, grow: 0 }).box(0, .0115, -.035, .062, .0012, .024, 0)
      for (let i = 0; i < 5; i++) {
        g.set(M.LEAF, [.5, .8, .3], { rust: 0, grow: 0 }).leaf([0, .013, .035], [Math.cos(i * .6 + .35), .05,
          -Math.sin(i * .6 + .35)], .032, .012, .05, 2, 0)
      }
    }
    if (t === 'tracker') {
      g.set(P, [.3, .34, .3], { rust: .2, grow: 0 }).box(0, .03, .02, .1, .055, .17, .012).box(0, .045, -.09, .13, .07,
        .06, .014)
      g.set(M.LAMP, [.25, .9, .5], { rust: 0, grow: 0, ex: .5 }).box(0, .083, -.09, .1, .004, .042, .002)
      g.set(M.RUBBER, [.2, .2, .2], { rust: 0, grow: 0 }).cyl([0, .03, .1], [0, .03, .2], .02, .02, 12)
      g.set(P, [1.6, .9, .15], { rust: 0 }).box(0, .059, .03, .102, .004, .018, .001)
    }
    if (t === 'booze') {
      const O = { rust: 0, grow: 0 }
      g.set(M.CERAMIC, [.1, .16, .07], { ...O, ex: 2 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.039, .006], [.039, .15], [
        .034,
        .172
      ], [.016, .2], [.0135, .215], [.0135, .262], [.017, .264], [.017, .272], [0, .272]], 20).set(M.PAPER, [1, .9,
        .66], { ...O, ex: 99 }).cyl([0, .05, 0], [0, .125, 0], .0396, .0396, 20, false).set(M.CERAMIC, [.6, .16, .1], {
          ...O,
          ex: 2
        }).cyl([0, .082, 0], [0, .094, 0], .0399, .0399, 20, false).set(M.TIMBER, [1.2, .9, .6], O).cyl([0, .262, 0], [
          0,
          .284,
          0
        ], .0118, .0125, 10)
    }
    // a strip of tablets
    if (t === 'seds') {
      const O = { rust: 0, grow: 0 }
      g.set(M.STEEL, [2, 2, 2], O).box(0, .003, 0, .1, .003, .052, .002)
      g.set(M.CERAMIC, [.5, .68, .86], { ...O, ex: 2 })
      for (let i = 0; i < 10; i++) {
        g.blob(-.038 + (i % 5) * .019, .005, i < 5 ? -.012 : .012, .0066, .0045, .0066, 8, 0)
      }
    }
    if (t === 'vits') {
      const O = { rust: 0, grow: 0 }
      g.set(M.CERAMIC, [.24, .13, .05], { ...O, ex: 2 }).lathe(0, 0, 0, [[0, 0], [.027, 0], [.029, .003], [.029, .05], [
        .022,
        .064
      ], [0, .064]], 18).set(M.CERAMIC, [.75, .62, .1], { ...O, ex: 2 }).cyl([0, .062, 0], [0, .08, 0], .0235, .0235,
        18).set(M.PAPER, [1, .95, .7], { ...O, ex: 99 }).cyl([0, .01, 0], [0, .042, 0], .0296, .0296, 18, false)
    }
    if (t === 'pills') {
      const O = { rust: 0, grow: 0 }
      g.set(M.CERAMIC, [.72, .3, .06], { ...O, ex: 2 }).lathe(0, 0, 0, [[0, 0], [.022, 0], [.024, .003], [.024, .056], [
        .02,
        .062
      ], [0, .062]], 18).set(M.CERAMIC, [.95, .94, .9], { ...O, ex: 2 }).cyl([0, .06, 0], [0, .078, 0], .0245, .0235,
        18).set(M.PAPER, [1, 1, .96], { ...O, ex: 99 }).cyl([0, .012, 0], [0, .046, 0], .0246, .0246, 18, false)
    }
    if (t === 'clothes') {
      const O = { rust: 0, grow: 0 }
      for (const [y, c, w] of [[.022, [.5, .6, .7], .3], [.062, [.85, .82, .74], .28], [.095, [.45, .3, .24], .2]]) {
        g.set(M.FABRIC, c, O).box(0, y, 0, w, .036, .22 - y * .3, .014)
      }
      for (let i = 0; i < g.n * 2; i++) g.uv[i] *= 3.5
    }
    if (t === 'crisp') {
      const O = { rust: 0, grow: 0 }
      g.set(M.PAPER, [1, .86, .55], { ...O, ex: 99 }).box(0, .017, 0, .13, .034, .075, .004)
      g.set(M.CERAMIC, [.62, .14, .08], { ...O, ex: 2 }).box(0, .017, 0, .132, .014, .077, .003)
      g.set(M.TIMBER, [1.5, 1.1, .7], O).box(.068, .017, 0, .012, .024, .064, .002)
    }
    if (t === 'choc') {
      const O = { rust: 0, grow: 0 }
      g.set(M.PAPER, [.2, .3, .5], { ...O, ex: 99 }).box(-.02, .005, 0, .1, .01, .062, .002)
      g.set(M.STEEL, [2.2, 2.1, 1.9], O).box(.035, .0045, 0, .016, .009, .06, .002)
      g.set(M.CERAMIC, [.24, .13, .08], { ...O, ex: 2 })
      for (const z of [-.02, 0, .02]) g.box(.054, .0045, z, .02, .009, .0185, .002)
    }
    if (t === 'tape') {
      g.set(P, [.16, .15, .15], { rust: 0, grow: .1 }).box(0, .007, 0, .1, .012, .064, .003)
      g.set(M.PAPER, [1.1, .75, .35], { ex: 1, grow: 0 }).box(0, .0135, -.008, .086, .001, .034, 0)
      g.set(M.CERAMIC, [1, .95, .85], { rust: 0, grow: 0 })
      for (const x of [-.021, .021]) {
        g.cyl([x, .0125, -.008], [x, .0148, -.008], .0075, .0075, 10)
      }
      g.set(P, [.1, .1, .1], { rust: 0 }).box(0, .0135, .024, .05, .002, .012, .001)
    }
    return this.geos[GUNS[t] ? t + n : t] = toGeometry(g.finish())
  }

  // Somebody uses the hideouts while you are away. Leave food and it is answered.
  denLater(d) {
    const s = this.save
    const v = s.dens[d.id]
    const u = d.uses.find(u => u.t === 'den')
    if (!v || !u) return
    if (!v.ready && s.hours - v.h > 5) {
      v.ready = 1
      v.n++
      v.gift = v.left
        ? ['fuse', 'meds', 'coil', 'filter', 'rounds', 'battery'][numberOf('vending', d.room.seed, v.n) % 6]
        : null
      v.was = v.left
      v.left = 0
    }
    if (v.gift) {
      const key = d.id + ':g' + v.n
      if (!s.taken[key] && !d.items.some(i => i.key === key)) {
        d.items.push({ t: v.gift, key, room: d, w: [u.w[0], u.w[1] - .065, u.w[2]], s: v.n })
      }
    }
  }

  denEnter(id) {
    const s = this.save
    const v = s.dens[id]
    if (!v) {
      s.dens[id] = { h: s.hours, n: 0 }
      return
    }
    if (!v.ready) return
    v.ready = 0
    s.hints++
    this.ui.say(
      v.was
        ? 'The can is gone, licked clean and stacked with the others. Something has been put in its place.'
        : ['The bedding has been folded since you were here.', 'There is one drawing more than last time.',
          'The candle is new. It is already lit.',
          'Everything is where it was, except that the crate now stands an arm’s length closer to the door.'][
            (v.n - 1) % 4
          ],
      9
    )
  }

  sump(u) {
    const s = this.save
    const w = this.w
    const sec = basinParts()[0]
    const name = 'the deck below'
    const lv = w.depth(sec)
    const have = s.inv.gasket > 0
    return { label: 'Bilge pump', sub: lv < .03
      ? 'The sump is empty'
      : !w.powered(u.room.id)
      ? 'There is no power in here'
      : have
      ? `Fit a gasket and drain ${name}`
      : 'The shaft seal is gone. Needs a gasket', f: () => {
        if (lv < .03) return this.ui.say('It turns over once, dry, and stops itself.')
        if (!w.powered(u.room.id)) {
          this.audio.clunk(u.w)
          return this.ui.say(
            'The switch goes over and nothing happens. There is no power in here.\nSomewhere between this room and the reactor something has given up.',
            7
          )
        }
        if (!have) {
          this.audio.clunk(u.w)
          return this.ui.say('The motor is willing. The seal is a ring of crumbs. A gasket would do it.')
        }
        if (s.ship.power < 10) {
          return this.ui.say('The motor hums and does not turn. The ring main is too weak.')
        }
        const all = w.joined(sec)
        s.inv.gasket--
        w.pour(all, 0)
        s.ship.power = clamp(s.ship.power - 3)
        s.ship.water = clamp(s.ship.water + 22)
        this.audio.pump(u.w)
        this.shake = Math.max(this.shake, .5)
        this.ui.say(
          `The pump coughs, catches, and settles. The water in ${name} begins to go down.\nWhat sank here will be lying on the floor.`,
          10
        )
        this.store()
      } }
  }

  // watertight doors in the bilges: the lamp tells the truth, and what you open runs together
  watertight(o) {
    const w = this.w
    const me = secOf(w.cur.id)
    const to = o.sides.find(q => q !== me) || me
    const A = w.depth(me)
    const B = w.depth(to)
    const open = o.target > .5
    const zone = o.sides.every(q => floodAt(...q.split(',').map(Number)))
    return { label: 'Watertight door', sub: open
      ? 'Turn the wheel and close it'
      : B > .03
      ? 'Red lamp. There is water behind it'
      : 'Green lamp. Dry on the other side', f: () => {
        if (o.t !== o.target) return
        if (!open && !zone && Math.max(A, B) > .03) {
          this.audio.clunk(o.p)
          return this.ui.say(
            'The wheel stops after a quarter turn. INTERLOCK: WATER.\nThe dry side of the ship keeps itself dry. There has to be a way down from above.',
            9
          )
        }
        w.toggle(o)
        this.audio.clunk(o.p)
        this.audio.door(o.p)
        if (open) {
          return this.ui.say('It shuts itself, as it did the first time. What water there is stays where it is.', 5)
        }
        const d = w.mix(me)
        if (d > .02) {
          this.audio.rush(o.p, Math.min(26, d / .035))
          this.shake = Math.max(this.shake, .6)
          this.ui.say(
            B > A
              ? 'The seal cracks, and the water comes through at your knees.'
              : 'The seal cracks. The water around you begins to pull towards the door.',
            7
          )
        }
        this.store()
      } }
  }

  placeItems(d, only) {
    if (d.room.den && !only) this.denLater(d)
    for (const it of only || d.items) {
      this.w.soon(d, () => {
        if (this.save.taken[it.key] || this.items.has(it) || !d.items.includes(it)) return
        const O = this.R.O
        const m = it.t === 'bobble' ? this.record.place(it) : new Mesh(this.geo(it.t, it.s), this.R.mat)
        if (!m) return
        m.position.set(it.w[0] - O[0], it.w[1], it.w[2] - O[2])
        m.rotation.y = it.lay?.y ?? it.s % 6
        if (it.lay?.z) m.scale.setScalar(it.lay.z)
        this.R.scene.add(m)
        this.items.set(it, m)
      })
    }
  }

  // two in three can be brought round with the crowbar
  deadTap(u) {
    const q = chanceOf('found', u.room.room.seed, Math.round(u.p[0] * 9), Math.round(u.p[2] * 9))
    return q < .34 && !(q < .2 && (this.save.thump?.[u.room.id + ':' + u.n] || 0) > 1 + q * 20)
  }

  drop(d, t, p, n) {
    const it = { t, n, p: p.map((v, i) => v - d.org[i]), w: [...p], s: numberOf('dropped', n) % 1e6, room: d,
      key: d.id + ':' + n }
    if (this.save.taken[it.key]) return
    d.items.push(it)
    const m = new Mesh(this.geo(t), this.R.mat)
    m.position.set(p[0] - this.R.O[0], p[1], p[2] - this.R.O[2])
    m.rotation.y = it.s % 6
    this.R.scene.add(m)
    this.items.set(it, m)
  }

  dropMesh(it) {
    const m = this.items.get(it)
    if (m) {
      this.R.scene.remove(m)
      this.items.delete(it)
      this.record.gone(it)
    }
  }

  beamHits(p) {
    if (!this.lampOn) return false
    const P = this.pl.p
    const d = this.pl.dir()
    const v = [p[0] - P[0], p[1] - P[1] - 1.5, p[2] - P[2]]
    const l = Math.hypot(...v)
    return (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l > .93
  }

  // ---- looking at things
  find() {
    if (this.pl.rung) return { label: 'Let go', f: () => drop(this.pl) }
    if (this.sit?.u?.what === 'tread') return null
    if (this.stream.on) return this.stream.button
    if (this.sit?.scope) {
      return { label: 'Step back', f: () => {
        this.pl.p = this.sit.back
        this.sit = null
        this.unscope()
      } }
    }
    if (this.sit?.booth) {
      return this.sit.shot && this.sit.shot < 6 ? null : { label: 'Get up', f: () => {
        this.pl.p = this.sit.back
        this.sit = null
      } }
    }
    if (this.sit?.hide) {
      return this.sit.t < .8 ? null : { label: 'Come out', f: () => this.hideouts.out() }
    }
    if (this.sit) {
      return this.sit.t < .6 || this.drawing
        ? null
        : { label: this.sit.n ? 'Draw it again' : 'Draw what you see',
          sub: this.sit.n ? '' : 'Look around first. Walk to get up', f: () => this.draw() }
    }
    const P = this.pl.p
    const e = [P[0], P[1] + this.pl.h, P[2]]
    const d = this.pl.dir()
    let best = null
    let bs = 1e9
    const [wall] = this.w.ray(e, d, 3)
    const see = (w, r, rad, mk) => {
      const v = [w[0] - e[0], w[1] - e[1], w[2] - e[2]]
      const l = Math.hypot(...v)
      const t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
      if (t < 0 || l > r || l > wall + 1.1) return
      const off = Math.sqrt(Math.max(0, l * l - t * t))
      if (off > rad) return
      const s = off / rad + l * .25
      if (s < bs) {
        bs = s
        best = mk()
      }
    }
    for (const a of this.fauna.rats.list) {
      see([a.p[0], a.p[1] + .05, a.p[2]], 2, .3,
        () => ({ label: 'Catch the rat', sub: this.pl.crouch ? '' : 'Crouch for a better chance', f: () =>
          this.catchRat(a) }))
    }
    this.cats.see(see)
    this.body.see(see)
    for (const a of this.brood.live) {
      if (a.st !== 'dead') {
        see([a.p[0], a.p[1] + a.s * .35, a.p[2]], a.big ? 2.1 : 1.8, a.big ? .8 : .5,
          () => ({ label: 'Kick it', sub: a.big ? 'It will not care much' : '', f: () => this.kick(a) }))
      }
    }
    for (const a of this.brood.eggs.list) {
      see([a.p[0], a.p[1] + .2, a.p[2]], 2, .3, () => ({ label: 'Crush the egg', sub: 'It is warm', f: () => {
        this.brood.pop(a)
        this.brood.hear(a.p, 9)
      } }))
    }
    for (const a of this.robots.crew) {
      see([a.p[0], a.p[1] + (a.kind === 'water' ? .7 : .22), a.p[2]], 2.2, .4, () => this.bot(a))
    }
    for (const a of this.robots.weld.seen) see(a.p, 2.2, .3, () => this.bot(a))
    this.weavers.see(see)
    this.parts.see(see)
    this.panes.see(see, e, d)
    this.hideouts.see(see)
    this.railarms.see(see)
    this.lofts.see(see)
    this.tracks.see(see)
    this.balls.see(see)
    this.windups.see(see)
    this.cranes.see(see)
    this.parlour.see(see)
    this.chalk.see(see)
    if (this.prints?.id) {
      for (const f of this.prints.list) {
        if (f.m.visible) {
          see(f.w, 3.1, .3, () => ({ label: 'Wet footprints', f: () => this.ui.say(this.prints.look(), 7) }))
        }
      }
    }
    for (const it of this.items.keys()) {
      if (!this.parts.shut(it)) {
        if (!it.room.wet || it.w[1] > it.room.org[1] + this.w.level(it.room)) {
          see(it.w, 2.1, .28, () =>
            it.t === 'bobble'
              ? { ...this.record.target(it), f: () => this.take(it) }
              : it.t === 'note' || it.t === 'mug'
              ? { label: it.t === 'note' ? 'Read the page' : 'Touch the mug', f: () => this.take(it) }
              : this.pack.offer(it))
        }
      }
    }
    for (const r of this.w.collidersNear(P)) {
      for (const u of r.uses) {
        if (u.t === 'search' && this.deeds.spent(u) ||
          u.out && (P[0] - u.w[0]) * u.out[0] + (P[2] - u.w[2]) * u.out[2] < 0)
        {
          continue
        } /* only from the side it faces */ else if (u.t !== 'ladder') {
          u.t !== 'sump' && r.wet && u.w[1] < r.org[1] + this.w.level(r) ||
            see(
              u.rim
                ? (l => [u.w[0] + (P[0] - u.w[0]) / l * u.rim, u.w[1], u.w[2] + (P[2] - u.w[2]) / l * u.rim])(
                  Math.hypot(P[0] - u.w[0], P[2] - u.w[2]) || 1
                ) /* a big round thing: the side he stands on */
                : u.w,
              2.2,
              .6,
              () => this.useOf(u)
            )
        } else {
          const q = ladder(this, u)
          if (q) {
            see([u.w[0], Math.max(u.w[1] - 1, Math.min(u.w[1] + (u.up ? 2.8 : .6), e[1] + d[1])), u.w[2]], 2, .75, () =>
              q)
          }
        }
      }
    }
    for (const o of this.w.doors.values()) {
      if (o.kind === 'fan') {
        if (!o.dead) {
          see([o.p[0], o.p[1] + o.h / 2, o.p[2]], o.big ? 2.9 : 2.4, .6, () => ({
            label: o.target ? 'Let it run' : 'Stop the fan',
            sub: o.target
              ? o.big ? 'Crouch, and step between the blades' : 'It swings back and starts'
              : o.big
              ? 'It starts by itself when nobody is near'
              : 'It swings aside when it has stopped',
            f: () => {
              this.w.toggle(o)
              this.audio.clunk(o.p)
              this.audio.tone(o.p, .05, 3, o.target ? 74 : 30, o.target ? 26 : 74, 'triangle', .1, .8)
            }
          }))
        }
      } else if (o.leaf) {
        const s = o.t < .5 ? 0 : -(o.w / 2 + .1)
        const w = [o.p[0] + (o.ax === 'z' ? s : 0), o.p[1] + (o.kind === 'vent' ? .6 : 1.2),
          o.p[2] + (o.ax === 'x' ? s : 0)]
        see(w, 2.4, o.t < .5 ? .85 : .45, () =>
          o.lock
            ? this.watertight(o)
            : o.tram && this.trams.busy
            ? { label: 'Tram door', sub: 'Not while it is moving', f: () => this.audio.clunk(o.p) }
            : this.lg && (o.ra?.type === 'lift' || o.rb?.type === 'lift')
            ? { label: 'Lift gate', sub: 'Not while it is moving', f: () => this.audio.clunk(o.p) }
            : o.kind === 'stuck'
            ? { label: 'Jammed door', sub: 'There is room to squeeze through', f: () => this.audio.clunk(o.p) }
            : this.w.locked(o)
            ? {
              label: 'Dead door',
              sub: this.save.mag.crowbar
                ? 'Force it with the crowbar'
                : this.save.inv.battery > 0
                ? 'Fit a battery cell to the motor'
                : 'No power. A battery cell or a crowbar would move it',
              f: () => {
                if (this.save.mag.crowbar) return this.pry(o)
                if (!(this.save.inv.battery > 0)) {
                  this.audio.clunk(o.p)
                  return this.ui.say('It does not give. Nothing has moved it in a very long time.')
                }
                this.save.inv.battery--
                this.save.doors[o.key] = 0
                this.w.toggle(o)
                this.audio.beep(420)
                this.audio.door(o.p)
                this.ui.say(
                  'The motor turns over once, thinks about it, and pulls. The air that comes out is a hundred years old.',
                  7
                )
              }
            }
            : {
              label: (o.target > .5 ? 'Close ' : 'Open ') + (o.kind === 'vent' ? 'hatch' : 'door'),
              sub: o.kind === 'vent'
                ? this.pl.crouch ? 'It goes through to the other side' : 'Crouch to crawl through'
                : '',
              f: () => {
                if (this.save.ship.power < 3 && luck.chance(.5)) {
                  this.audio.clunk(o.p)
                  return this.ui.say('The motor whines and gives up. Try again.')
                }
                this.w.toggle(o)
                this.audio.door(o.p)
                if (o.target > .5) {
                  this.trail.push(o)
                  if (this.trail.length > 12) this.trail.shift()
                }
              }
            })
      }
    }
    return this.fishing.on
      ? this.fishing.target(e, d)
      : best || this.body.here() || this.chalk.target(wall, d) || this.fishing.target(e, d)
  }

  pry(o) { // three heaves, and the whole section hears each of them
    if (this.t < (this.pryT || 0)) return
    this.pryT = this.t + .75
    const n = o.pried = (o.pried || 0) + 1
    const A = this.audio
    A.clang(o.p, .55, .6)
    A.creak(o.p)
    this.shake = Math.max(this.shake, .35)
    this.brood.hear(this.pl.p, 18)
    this.weavers.hear(this.pl.p, 18)
    if (n < 3) {
      return this.ui.say(
        n === 1
          ? 'You get the claw into the gap and lean on it. A finger’s width.'
          : 'It groans, and gives a little more.',
        4
      )
    }
    this.save.doors[o.key] = 0
    this.w.toggle(o)
    A.door(o.p)
    this.ui.say('Something in the frame snaps, and the door lets go.', 6)
    this.store()
  }

  tally(k, n = 1) {
    const T = this.save.tally ||= {}
    return T[k] = (T[k] || 0) + n
  }

  give(k, n = 1) {
    if (k === 'rounds') {
      const q = luck.f() * 1e6 | 0
      k = this.arms.kind(q)
      n = this.arms.some(k, q)
      k = 'r_' + k
    }
    if (k.startsWith('r_')) after(() => this.arms.hud(), 0)
    if (!this.pack.fits(this.pack.one(k) * n) && this.pack.spill(k, n)) return
    this.save.inv[k] = (this.save.inv[k] || 0) + n
    if (!this.save.felt.heavy) this.pack.told()
  }

  // How a weapon is used, told once: with the first crowbar, and with the first gun
  how(k) {
    const bar = k === 'crowbar'
    if (this.ui.touch) {
      return bar
        ? 'Tap the weapon button to take it out or put it away. Keep one finger on the right side to look, and tap with a second finger to swing.'
        : 'Tap the weapon button to draw it or change weapon, hold it to aim. Keep one finger on the right side to look, and press with a second finger to shoot. It loads by itself.'
    }
    return bar ? 'Q takes it out, click to swing.' : 'Q draws it, click to shoot, right click to aim, R to load.'
  }

  take(it) {
    const s = this.save
    if (it.t === 'bobble') {
      this.record.take(it)
      s.taken[it.key] = 1
      this.dropMesh(it)
      this.audio.pick()
      return
    }
    if (it.t === 'mug') {
      this.audio.pick()
      s.hints++
      return this.ui.say('The mug is still warm.', 7)
    }
    if (it.t === 'crowbar' && s.mag.crowbar) {
      return this.ui.say('You already carry one. You leave it for the next one.')
    }
    if (this.pack.take(it)) return
    s.taken[it.key] = 1
    this.dropMesh(it)
    this.audio.pick()
    if (it.t === 'crowbar') {
      this.arms.gain('crowbar')
      return this.ui.say(
        `A crowbar. The red paint is worn off where somebody held it. It opens what is stuck, and breaks what is not.\n${
          this.how('crowbar')
        }`,
        13
      )
    }
    if (it.t === 'drum') {
      this.give('drum')
      this.arms.hud()
      return this.ui.say(
        `A drum, wound up like a clock, fifty rounds in it. It is good for one time.\n${
          s.mag.mp7 === undefined
            ? 'It fits a submachine gun. You will have to find that yourself.'
            : 'It goes into the submachine gun the next time you load.'
        }`,
        9
      )
    }
    if (it.t === 'tracker') return this.tracker.found()
    if (it.t === 'seeds') {
      const k = KINDS[it.s % KINDS.length]
      const first = !s.seeds
      ;(s.seeds ||= {})[k] = (s.seeds[k] || 0) + 2
      return this.ui.say(
        `A paper packet. ${SEEDS[k].name}. Something still rattles in it.${
          first ? '\nIt would need a box of earth, some water and a lamp. The garden rooms have all three.' : ''
        }`,
        first ? 9 : 5
      )
    }
    if (it.t === 'tape') return this.gotTape(it)
    if (it.t === 'note') {
      const g = it.s >= PAGE && page(s, { id: it.key }, it.s - PAGE)
      if (g) {
        const { end, ...n } = g
        s.notes.push(n)
        return this.ui.say(`“${n.text}”\n${n.who}, ${n.job}, year ${n.year}\n${end}`, 16)
      }
      const { i, ...n } = note(it.s, s.read ||= [], it.room?.room.type)
      s.read.push(i)
      s.notes.push(n)
      return this.ui.say(`“${n.text}”\n${n.who}, year ${n.year}`, 13)
    }
    if (GUNS[it.t]) {
      const first = !this.arms.owned().some(k => !GUNS[k].melee)
      const nw = this.arms.gain(it.t, it.s)
      return this.ui.say(
        nw
          ? `${GUNS[it.t].name}. ${
            it.t === 'colt' ? 'It has been oiled. Recently.' : 'Heavier than you remember.'
          } Everything will hear it.${
            this.pack.swapped ? ` The ${GUNS[this.pack.swapped].name.toLowerCase()} stays here.` : ''
          }${first ? '\n' + this.how(it.t) : ''}`
          : 'You already carry one. You take the magazine.',
        nw && first ? 14 : 8
      )
    }
    if (it.t === 'rounds') {
      const k = this.arms.kind(it.s)
      const n = this.arms.some(k, it.s)
      this.give('r_' + k, n)
      return this.ui.say(
        `${n} rounds for the ${GUNS[k].name.toLowerCase()}.${
          s.mag[k] === undefined ? ' You do not have one. A loading machine could make something else of them.' : ''
        }`
      )
    }
    this.give(it.t)
    this.ui.say(`${ITEMS[it.t][0]}. ${ITEMS[it.t][1]}.`)
  }

  hurt(n, from, who) {
    const s = this.save
    if (s.safe || this.dead) return
    this.death.struck(who)
    if (who === 'weaver') this.body.bitten()
    s.health = clamp(s.health - n)
    this.ui.hurt()
    this.shake = Math.max(this.shake, n > 15 ? .9 : .4)
    const P = this.pl.p
    const d = Math.hypot(P[0] - from[0], P[2] - from[2]) || 1
    this.pl.v[0] += (P[0] - from[0]) / d * n * .16
    this.pl.v[2] += (P[2] - from[2]) / d * n * .16
    if (s.health < 30 && !this.low) {
      this.low = 1
      this.ui.say('Your sleeve is wet. A med kit would help.', 5)
    }
  }

  kick(a) {
    if (this.kt > 0) return
    this.kt = .7
    this.audio.thud(a.p)
    this.shake = Math.max(this.shake, .15)
    this.brood.hurt(a, a.big ? 5 : 14, this.pl.p)
  }

  // ---- a hull that still moves
  watch(dt) {
    if ((this.quakeT -= dt) < 0) {
      this.quakeT = 260 + luck.f() * 420
      this.shake = 1.4
      this.audio.boom(null)
      this.audio.creak(null)
      this.dip = 2.5
      if (luck.chance(.5)) {
        this.ui.say(
          luck.pick(['Something the size of a street shifts in the hull.',
            'The whole deck leans, a finger’s width, and comes back.', 'Dust falls in a line where the frames meet.'])
        )
      }
    }
    this.dip = Math.max(0, (this.dip || 0) - dt)
    this.kt = Math.max(0, (this.kt || 0) - dt)
  }

  catchRat(a) {
    const ok = luck.chance(this.pl.crouch ? .8 : .33)
    this.audio.squeak(a.p)
    if (ok) {
      this.fauna.rats.list = this.fauna.rats.list.filter(x => x !== a)
      this.give('rat')
      this.ui.say(
        luck.pick(['You are quick. It is over at once.', 'Got it. Your hands have learned this.',
          'A thin one. It will do.'])
      )
    } else {
      a.st = 'flee'
      a.tg = a.home
      this.ui.say('Too fast.', 2)
    }
  }

  // ---- the telescopes at the lookouts: a round picture, a slow hand, and a view that comes into focus. Any step
  // leaves
  peer(u) {
    const s = this.save
    const P = this.pl
    const n = s.felt.scope = (s.felt.scope || 0) + 1
    const z = u.room.room.open === 'z0' ? -1 : 1
    this.sit = { u, back: [...P.p], t: 0, hp: s.health, n: 0, scope: z, h: P.h }
    P.v = [0, 0, 0]
    P.moving = 0
    P.stepped = null
    P.yaw = u.face
    P.pitch = -.03
    P.fine = .22
    document.body.classList.add('scope')
    this.audio.clunk(u.w)
    const T = LOOKS.scope
    this.ui.say(T[(n - 1) % T.length] + (n < 3 ? ' Walk to step back.' : ''), 6)
  }

  scoping() { // after the camera is placed: out past the railing, and narrow
    const q = this.sit
    const R = this.R
    const c = R.camera
    const z = q.scope
    const a = c.aspect
    const P = this.pl
    const out = z > 0 ? Math.PI : 0
    const off = Math.atan2(Math.sin(P.yaw - out), Math.cos(P.yaw - out))
    P.yaw = out + clamp(off, -1.05, 1.05)
    P.pitch = clamp(P.pitch, -.9, .9)
    const half = Math.tan(.145)
    c.position.set(q.u.w[0] - R.O[0], q.u.w[1] + .3, q.u.w[2] - R.O[2] + z * 2.4)
    c.rotation.set(P.pitch + Math.sin(this.t * .7) * .0012, P.yaw + Math.sin(this.t * .43) * .0015, 0, 'YXZ')
    c.fov = Math.atan(half * Math.max(1, 1 / a)) * 360 / Math.PI
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    R.far.aim = { d: P.dir(), half }
  }

  unscope() {
    this.R.far.aim = null
    this.pl.fine = 0
    document.body.classList.remove('scope')
    this.R.resize()
  }

  read(u) { // a different one every time, until there are none left
    const s = this.save
    const B = s.books ||= []
    const left = BOOKS.map((_, i) => i).filter(i => !B.includes(i))
    const i = left.length ? left[numberOf('book', u.room.seed, u.n, B.length) % left.length] : luck.pick(B)
    const [t, by, x] = BOOKS[i]
    if (left.length) B.push(i)
    this.audio.noise(null, .1, .35, 1800, .7, 'bandpass', .3, .08, 900)
    s.rest = clamp(s.rest + 1)
    this.ui.say(
      `${t}, ${by}\n${x}${
        left.length === 1 ? '\nYou have read them all now. You begin to know the hands that wrote them.' : ''
      }`,
      9 + x.length / 26
    )
  }

  // ---- sitting down, and the sketchbook
  sitDown(u) {
    const s = this.save
    const k = 'look_' + u.what
    const L = LOOKS[u.what] || ['']
    const n = s.felt[k] = (s.felt[k] || 0) + 1
    const P = this.pl
    this.sit = { u, back: [...P.p], t: 0, hp: s.health, n: 0 }
    P.p = [u.w[0], u.w[1] - .6, u.w[2]]
    P.v = [0, 0, 0]
    P.moving = 0
    P.stepped = null
    if (u.face !== undefined) {
      P.yaw = u.face
      P.pitch = u.what === 'domeseat' ? .74 : 0
    }
    this.audio.noise(null, .1, .3, 420, .8, 'lowpass', .3, .05)
    this.ui.say(L[(n - 1) % L.length], 7)
  }

  sitting(dt, inp) { // looking is free; any step stands him up where he came from
    if (this.sit.u.what === 'tread') return this.tread(dt, inp)
    const q = this.sit
    const P = this.pl
    const s = this.save
    q.t += dt
    if (q.booth) this.booth.tick(q)
    P.moving = 0
    P.stepped = null
    if (!q.scope) P.h += ((q.eye || 1.13) - P.h) * Math.min(1, dt * 5)
    if (q.u.what === 'swing') {
      P.p[2] = q.u.w[2] + Math.sin(q.t * 2.3) * .16 * Math.min(1, q.t) * Math.exp(-q.t * .025)
    }
    if (!q.scope && !q.hide) s.rest = clamp(s.rest + dt / 150 * 8)
    if (this.drawing) {
      this.scribble(dt)
      if (s.health > q.hp - 1) return
    }
    if (q.t > .5 && Math.hypot(inp.x, inp.y) > .35 || s.health < q.hp - 1) {
      P.p = q.back
      this.sit = this.drawing = null
      if (q.hide) {
        P.h = .9
        this.hideouts.done()
      }
      if (q.scope) this.unscope()
    }
  }

  tread(dt, inp) { // forward: he runs, and stays where he is. Back or to the side: he steps off
    const q = this.sit
    const P = this.pl
    const s = this.save
    const sp = inp.y > .2 ? inp.run ? 3.7 : 2.4 : 0
    const a = q.m || 0
    const m = q.m = a + sp * dt
    q.t += dt
    P.h += (1.68 - P.h) * Math.min(1, dt * 5)
    P.moving = sp
    P.bob += sp * dt * 2.1
    P.step += sp * dt / .85
    P.stepped = null
    if (P.step > 1) {
      P.step -= 1
      this.audio.step('x')
      this.audio.noise(null, .05, .2, 190, 1, 'lowpass', .2, .03)
    }
    s.food = clamp(s.food - sp * dt * .02)
    s.water = clamp(s.water - sp * dt * .03)
    s.warmth = clamp(s.warmth + sp * dt * .05)
    for (const [k, t] of [[50, 'Fifty metres. The wall is as far away as when you started.'], [200,
      'Two hundred. You have found the rhythm. For a while you are only feet and breath.'], [500,
      'Five hundred metres. The ship is running too, under you, a good deal faster. You are both getting nowhere you can see.'],
      [1000, 'One kilometre. You raise your arms. In the empty room it does not feel silly at all.']])
    {
      if (a < k && m >= k) this.ui.say(t, 7)
    }
    if (q.t > .4 && (inp.y < -.35 || Math.abs(inp.x) > .6 && inp.y < .3) || s.health < q.hp - 1) {
      P.p = q.back
      P.moving = 0
      this.sit = null
      const b = s.felt.ran || 0
      if (m > 5) {
        s.felt.ran = Math.max(b, m)
        this.ui.say(m > b && b ? `${Math.round(m)} metres. Further than last time.` : `${Math.round(m)} metres.`, 4)
      }
    }
  }

  draw() {
    this.drawing = { t: 0, n: 0 }
    this.pl.moving = 0
  }

  scribble(dt) {
    const d = this.drawing
    const A = this.audio
    d.t += dt
    if (d.t > 0 && d.t > d.n * .17 && d.t < 2.9) {
      d.n++
      if (d.n % 6) {
        A.noise(null, .035 + luck.f() * .03, .1 + luck.f() * .1, 2400 + luck.f() * 1800, 1.4, 'bandpass', .12, .03)
      }
    }
    if (d.t > 3.1) d.now = 1
  }

  async drawn() { // right after the picture has been rendered
    const s = this.save
    const seat = this.sit
    const r = seat.u.room.room
    const sec = secOf(r.id).split(',').map(Number)
    const D = this.drawing
    D.now = 0
    D.t = -9
    const img = await pencil(this.R).catch(e => console.warn('no drawing', e))
    if (this.drawing === D) this.drawing = null
    if (!img) return this.ui.say('The pencil breaks. Another time.')
    const at = `${nameOf(r) ? cap(nameOf(r)) : 'A quiet place'}. ${cap(sectionName(...sec))}, deck ${r.cy}`
    const first = !book().length
    seat.n++
    s.hours += .4
    const n = keep({ id: r.id + ':' + seat.u.n, img, at, day: 1 + Math.floor(s.hours / 24) })
    this.ui.page(img, at)
    this.ui.say(
      first
        ? 'You find that you can still do this. The drawing goes in the notebook.'
        : ['You draw for a long while. The lines come easier than last time.',
          'It is not quite right. It is not wrong either.', 'When you look up, some time has passed.'][n % 3],
      7
    )
  }

  // ---- growing things
  plot(u) {
    const s = this.save
    const S = s.plots ||= {}
    const k = keyOf(u)
    const p = u.wild ? 1 : S[k]
    const say = (t, q = 6) => this.ui.say(t, q)
    const have = KINDS.filter(q => s.seeds?.[q] > 0)
    if (!p) {
      const put = q => {
        s.seeds[q]--
        S[k] = { k: q, g: 0, t: s.hours, w: s.hours, v: s.hours, n: 0 }
        this.audio.pick()
        say(
          `You press the seeds in with one finger, and water them. ${
            SEEDS[q].name
          }.\nNow there is something on this ship that needs you.`,
          8
        )
        this.store()
      }
      return {
        label: have.length === 1
          ? `Plant ${SEEDS[have[0]].name.toLowerCase()}`
          : have.length
          ? 'Plant something'
          : 'Seed box',
        sub: have.length ? '' : 'Dark earth, and you have no seeds',
        f: () => {
          if (!have.length) return say('You crumble some of it between your fingers. It would do.')
          if (have.length === 1) return put(have[0])
          const box = document.createElement('div')
          let pick
          box.className = 'row'
          this.freeze()
          for (const q of have) {
            const b = document.createElement('button')
            b.className = 'btn'
            b.textContent = `${SEEDS[q].name} × ${s.seeds[q]}`
            b.onclick = () => {
              pick = q
              this.ui.close()
            }
            box.append(b)
          }
          this.ui.panel('What goes in?', box, () => {
            this.resume()
            if (pick) put(pick)
          })
        }
      }
    }
    if (u.wild) {
      const p = wild(u, s)
      const D = SEEDS[p.k]
      const st = stage(tend(p, s.hours))
      return st < 4
        ? { label: D.name, sub: `Growing wild. ${STAGE[st][0].toUpperCase() + STAGE[st].slice(1)}`, f: () =>
          say(luck.pick(['Not yet. It does not know you are hungry.', 'Still green. Come back in a day or so.']), 4) }
        : {
          label: D.ripe,
          sub: 'Growing wild',
          f: () => {
            S[k] = p
            say(
              ['Nobody planted these for you. You say thank you anyway.',
                'It has been seeding itself in here for a hundred years, waiting for a customer.',
                'You wipe the first one on your sleeve. The sleeve was dirtier.',
                'You leave the roots alone. It will be back.'][this.tally('picked') % 4],
              6
            )
            this.give(p.k, D.n)
            this.audio.pick()
            p.g = D.h * (D.again || .05)
            p.w = p.t = s.hours
            this.store()
          }
        }
    }
    tend(p, s.hours)
    const D = SEEDS[p.k]
    const st = stage(p)
    const dry = s.hours - p.w > MOIST * .6
    if (this.pl.crouch) {
      return { label: 'Dig it up', sub: `${D.name}, ${STAGE[st]}`, f: () => {
        delete S[k]
        this.audio.pick()
        say('You turn it under. The box is ready for something else.')
      } }
    }
    if (p.else) {
      return {
        label: D.name,
        sub: 'The earth is wet',
        f: () => {
          p.else = 0
          s.hints++
          say(
            ['The earth is dark and wet. You have not been here since it should have dried.',
              'Somebody has watered it again. There are drops on the leaves.',
              'Wet, and turned a quarter round, so that it grows straight.'][
                (s.felt.water = (s.felt.water || 0) + 1) % 3
                  ? (s.felt.water - 1) % 3
                  : 2
              ],
            8
          )
        }
      }
    }
    if (st === 4 && (D.n || !dry)) {
      return { label: D.ripe, sub: D.n ? '' : 'In flower', f: () => {
        say(D.got[p.n++ % D.got.length], 7)
        if (!D.n) {
          s.rest = clamp(s.rest + 3)
          return
        }
        this.give(p.k, D.n)
        this.audio.pick()
        if (D.again) {
          p.g = D.h * D.again
        } else {
          delete S[k]
        }
        this.store()
      } }
    }
    return { label: dry ? 'Water it' : D.name,
      sub: `${STAGE[st][0].toUpperCase() + STAGE[st].slice(1)}. ${dry ? 'The earth is dry' : 'The earth is damp'}`,
      f: () => {
        if (!dry) {
          return say(
            luck.pick(['Nothing to do but wait. You are good at that.',
              'You look at it for a while. It does not seem to mind.',
              'It has moved since last time. Only you would know.']),
            5
          )
        }
        if (s.ship.water > 4) {
          s.ship.water = clamp(s.ship.water - .5)
        } else if (s.inv.bottle > 0) {
          s.inv.bottle--
        } else {
          return say('The pipes are dry, and you have no bottle to spare for it. It will wait. They are patient.')
        }
        p.w = s.hours
        this.audio.noise(u.w, .5, .9, 1500, .6)
        say('The water sinks in with a small ticking sound.', 4)
        this.store()
      } }
  }

  // ---- tapes
  gotTape(it) {
    const s = this.save
    const T = s.tapes ||= []
    const left = TAPES.map((_, i) => i).filter(i => !T.includes(i))
    if (!left.length) {
      this.give('battery')
      return this.ui.say('A player with a tape you already know by heart. You keep the battery.')
    }
    const i = left[it.s % left.length]
    T.push(i)
    this.ui.say(
      `${T.length === 1 ? 'A pocket player, and a tape still in it.' : 'A tape.'} “${
        TAPES[i].name
      }”.\nThe label says: ${TAPES[i].by}.${T.length === 1 ? ' You can play it from your bag.' : ''}`,
      9
    )
  }

  playTape(i) {
    const A = this.audio
    A.hold(false)
    const was = this.tape && !this.tape.dead ? this.tape.i : -1
    this.tape?.stop()
    this.tape = null
    A.noise(null, .12, .03, 1700, 2)
    if (i !== was && A.on) this.tape = new Tape(A.c, A.master, i)
  }

  consume(k) {
    const s = this.save
    if (!s.inv[k] || this.booze.refuse(k)) return
    if (k === 'seds' || k === 'vits') {
      s.inv[k]--
      this.audio.pick()
      return this.booze[k]()
    }
    if (k === 'clothes') {
      s.inv.clothes--
      const was = s.soil
      s.soil = 0
      s.soak = 0
      s.warmth = clamp(s.warmth + 8)
      this.tally('dressed')
      this.audio.noise(null, .12, .5, 1400, .6, 'bandpass', .1, .1)
      return this.ui.say(
        was
          ? 'You change. You leave the old ones where they fall, and walk away without looking back.'
          : 'Dry, and only a little too big. Somebody has sewn a name into the collar, and somebody else has sewn over it.',
        7
      )
    }
    this.body.ate(k)
    this.body.cure(k)
    if (k === 'booze') this.body.drink()
    const E = {
      booze: [2, 6, 0],
      pills: [0, 0, 0],
      can: [32, 4, 0],
      bottle: [0, 40, 0],
      rat: [16, 3, -9],
      fish: [20, 8, -3],
      grilled: [44, 6, 3],
      cooked: [36, 0, 0],
      algae: [14, 8, 0],
      crisp: [18, -3, 0],
      choc: [15, 0, 2],
      tomato: [12, 12, 3],
      strawberry: [9, 8, 4],
      bean: [14, 4, 2],
      radish: [8, 6, 1],
      soup: [46, 22, 8],
      meds: [0, 0, 60]
    }[k]
    if (k === 'battery') {
      s.lamp = 100
      this.audio.clunk(this.pl.p)
    } else {
      s.food = clamp(s.food + E[0])
      s.water = clamp(s.water + E[1])
      s.health = clamp(s.health + E[2])
      if (k === 'booze') {
        s.warmth = clamp(s.warmth + 12)
      } else if (E[0] + E[1] > 0) this.tally(E[0] >= E[1] ? 'eaten' : 'drunk')
      if (k === 'choc') s.rest = clamp(s.rest + 4)
      if (k === 'soup') {
        s.warmth = clamp(s.warmth + 25)
        s.rest = clamp(s.rest + 8)
      }
      this.audio.pick()
    }
    s.inv[k]--
  }

  useOf(u) {
    const s = this.save
    const A = this.audio
    const say = (...a) => this.ui.say(...a)
    if (u.t === 'machine') {
      const k = u.kind
      const n = NEED[k]
      const have = s.inv[n] > 0
      const lvl = s.ship[k]
      return {
        label: MACH[k],
        sub: `${k[0].toUpperCase() + k.slice(1)} ${Math.round(lvl)}%.  ` +
          (lvl > 88
            ? 'Running well'
            : have
            ? `Fit a ${ITEMS[n][0].toLowerCase()}`
            : `Needs a ${ITEMS[n][0].toLowerCase()}`),
        f: () => {
          if (lvl > 88) return say('It is running as well as it ever will.')
          if (!have) {
            A.clunk(u.w)
            return say(`Dead weight without a ${ITEMS[n][0].toLowerCase()}.`)
          }
          s.inv[n]--
          this.tally('fixed')
          s.ship[k] = clamp(lvl + 38)
          A.clunk(u.w)
          A.boom(u.w)
          say(
            { power: 'The breaker bites. Somewhere far off, lights come on.',
              air: 'A long breath moves through the ducts.',
              water: 'Pipes knock, one after another, away into the dark.',
              heat: 'The metal begins to tick as it warms.' }[k]
          )
        }
      }
    }
    if (u.t === 'water' && this.deadTap(u)) {
      return { label: 'Drink', sub: 'The light on it is out', f: () => {
        A.clunk(u.w)
        say(
          ['You press. It hums, thinks about it, and gives up.', 'Not a drop. Somebody has kicked this one before.',
            'Dead. The toilets, though. The toilets always work.'][this.tally('deadtap') % 3],
          5
        )
      } }
    }
    if (u.t === 'water') {
      return {
        label: 'Drink',
        sub: s.ship.water > 4 ? '' : 'The pumps have no pressure',
        f: () => {
          if (s.ship.water < 4) {
            A.noise(u.w, .1, .8, 300, 1)
            return say('It coughs up air and one brown drop.')
          }
          s.water = clamp(s.water + 45)
          s.ship.water = clamp(s.ship.water - 2.5)
          A.noise(u.w, .2, 1.4, 1400, .6, 'bandpass', .4, .1)
          say(luck.pick(['It tastes of pipe.', 'Cold. Clean enough.', 'You drink until your teeth hurt.']))
        }
      }
    }
    if (u.t === 'stove') {
      const veg = ['tomato', 'bean', 'radish'].flatMap(k => Array(s.inv[k] || 0).fill(k))
      const two = veg.length ? [veg[0], [...veg].reverse().find(k => k !== veg[0]) || veg[1]].filter(Boolean) : []
      if (two.length < 2 && veg.length && s.inv.algae > 0) two.push('algae')
      if (two.length > 1) {
        return {
          label: 'Make soup',
          sub: s.ship.power < 8
            ? 'No power'
            : two[0] === two[1]
            ? { tomato: 'two tomatoes', bean: 'beans', radish: 'two radishes' }[two[0]]
            : two.map(k => ITEMS[k][0].toLowerCase()).join(' and '),
          f: () => {
            if (s.ship.power < 8) return say('The plate stays cold.')
            if (s.ship.water > 4) {
              s.ship.water = clamp(s.ship.water - .5)
            } else if (s.inv.bottle > 0) {
              s.inv.bottle--
            } else {
              return say('You would need water, and the pipes are dry.')
            }
            for (const k of two) s.inv[k]--
            this.heat.plate(u.w)
            this.give('soup')
            s.warmth = clamp(s.warmth + 12)
            for (let i = 0; i < 7; i++) {
              after(() => A.noise(u.w, .06, .16, 260 + i * 25, 3, 'bandpass', .1), i * 330)
            }
            const n = s.felt.soup = (s.felt.soup || 0) + 1
            say(
              ['It takes a long time, and you do not mind. When it is done there is enough for two.',
                'You taste it with your finger. It needs salt. It has needed salt for a hundred years.',
                'The steam finds its way out into the corridor, and goes looking for somebody.'][(n - 1) % 3],
              8
            )
          }
        }
      }
    }
    if (u.t === 'stove' && s.inv.fish > 0) {
      return {
        label: 'Grill the carp',
        sub: s.ship.power < 8 ? 'No power' : '',
        f: () => {
          if (s.ship.power < 8) return say('The plate stays cold.')
          this.heat.plate(u.w)
          s.inv.fish--
          this.give('grilled')
          A.noise(u.w, .1, 2.6, 5200, .5, 'highpass', .2, .3)
          const n = s.felt.grill = (s.felt.grill || 0) + 1
          say(
            ['The skin goes gold. You did this yourself, all of it, from the water to the plate.',
              'It smells like something you were told about.',
              'You turn it once, and leave it alone, the way you must have been taught.'][(n - 1) % 3],
            7
          )
        }
      }
    }
    if (u.t === 'stove') {
      return {
        label: s.inv.rat > 0 ? 'Cook the rat' : 'Hot plate',
        sub: s.ship.power < 8 ? 'No power' : '',
        f: () => {
          if (s.ship.power < 8) return say('The plate stays cold.')
          this.heat.plate(u.w)
          if (!(s.inv.rat > 0)) {
            A.clunk(u.w)
            return say(
              luck.pick(['The ring goes from black to red. You stand as close as you can.',
                'You warm your hands over it. Stay a while.']),
              4
            )
          }
          s.inv.rat--
          this.give('cooked')
          A.noise(u.w, .1, 2.6, 5200, .5, 'highpass', .2, .3)
          say('The smell brings two more of them to the doorway.')
        }
      }
    }
    if (u.t === 'plot') return this.plot(u)
    if (u.t === 'book') return { label: 'Take down a book', f: () => this.read(u) }
    if (u.t === 'tread') {
      return { label: 'Run on it', f: () => this.sitDown({ ...u, what: 'tread' }) }
    }
    if (u.t === 'algae') {
      const k = u.room.id + ':a' + u.n
      const gone = s.taken[k] && s.hours - s.taken[k] < 30
      return { label: gone ? 'Scraped clean' : 'Scrape algae', sub: gone ? 'It will grow back' : '', f: () => {
        if (gone) return
        s.taken[k] = s.hours || .1
        this.give('algae')
        A.noise(null, .08, .3, 700, .8)
        say('A handful of wet green. It keeps growing back.')
      } }
    }
    if (u.t === 'scanner') {
      return { label: 'Lie down', sub: u.off ? 'No light in the ring' : 'It would like a look at you', f: () =>
        u.off
          ? say('You lie there with your hands folded. Nothing looks at you.')
          : (A.charge(u.w), this.terminal({ ...u, sid: u.n * 7 + 3, sys: 'med', hue: 'white' })) }
    }
    if (u.t === 'printer') {
      const left = Math.ceil((s.printer || -99) + 9 - s.hours)
      return { label: 'Food printer',
        sub: u.off ? 'Dark' : left > 0 ? 'Thinking about the next one' : 'Three cubes, still warm', f: () => {
          if (u.off || s.ship.power < 6) return say('You say the word soup to it. Nothing.')
          if (left > 0) {
            return say(
              ['PATIENCE IS AN INGREDIENT.', 'NEXT MEAL IN A WHILE. HAVE YOU TRIED WATER?',
                'It remembers that you have eaten, and says so.'][s.hours * 7 % 3 | 0]
            )
          }
          s.printer = s.hours
          s.food = clamp(s.food + 20)
          s.water = clamp(s.water + 4)
          s.warmth = clamp(s.warmth + 5)
          A.charge(u.w)
          say(
            luck.pick(['Orange: carrot. Green: peas. Yellow: it says JOY, and tastes of custard.',
              'It asks how it was. There are two buttons, and both of them say GOOD.',
              'It is a cube. It tastes exactly like a Sunday.',
              'ENJOY YOUR MEAL, TOMAS. You are not Tomas. You enjoy it.']),
            7
          )
        } }
    }
    if (u.t === 'bed') {
      return { label: 'Sleep', sub: s.rest > 88 ? 'You are not tired' : 'And remember this place', f: () =>
        s.rest > 88 ? say('You lie there and listen to the ship for a while.') : this.sleep(u) }
    }
    if (u.t === 'plan') {
      const sec = u.room.id.split(',').slice(0, 3).join()
      const q = sec.split(',').map(Number)
      const known = s.plans[sec]
      return { label: 'Section plan', sub: known ? 'Already on your map' : 'Copy the outlines to your map', f: () => {
        s.plans[sec] = 1
        A.beep(700)
        say(`You copy the outlines of ${sectionName(...q)}. The names you will have to remember.`, 6)
      } }
    }
    if (u.t === 'drawing') {
      return { label: 'Look at the drawings', f: () => {
        s.felt.draw = (s.felt.draw || 0) + 1
        s.hints++
        say(DRAWINGS[(s.felt.draw - 1) % DRAWINGS.length], 10)
      } }
    }
    if (u.t === 'airlock' && u.outer) return this.lock.use(u)
    if (u.t === 'airlock') {
      return {
        label: 'Airlock',
        sub: 'Outer door open',
        f: () => {
          A.clunk(u.w)
          A.noise(u.w, .2, 1.6, 700, .7, 'bandpass', .6, .4)
          say(
            ['INNER DOOR INTERLOCKED. OUTER DOOR: OPEN. IT HAS BEEN OPEN FOR 71 YEARS.',
              'Through the port: the ladder, the rail, one glove still clipped to it.',
              'The handle turns a quarter and stops. Good.'][numberOf('handle', u.room.room.seed) % 3],
            7
          )
        }
      }
    }
    if (u.t === 'relay') return this.grid.board(u)
    if (u.t === 'grid') return this.grid.use(u)
    if (u.t === 'tram') {
      return this.trams.busy
        ? { label: 'Close your eyes', sub: 'Until the next stop', f: () => this.trams.hurry() }
        : { label: 'Tram', sub: s.ship.power < 6 ? 'No power' : 'Choose a stop', f: () => this.tram() }
    }
    if (u.t === 'sump') return this.sump(u)
    if (u.t === 'shower') return this.showers.target(u)
    if (u.t === 'towel') return this.showers.towel(u)
    if (u.t === 'washer') return this.laundry.target(u)
    if (u.t === 'spring') return this.fountains.target(u)
    if (u.t === 'replicator') return this.replicators.target(u)
    if (u.t === 'dome') return this.sky.target(u)
    if (u.t === 'recycler') return this.recycle.target(u)
    if (u.t === 'mic') return this.speak.target(u)
    if (u.t === 'rods') return this.fishing.tub(u)
    if (u.t === 'pond') {
      return { label: 'The pond', f: () => say('Something pale turns over, far down, and is gone.', 5) }
    }
    if (u.t === 'post') return this.post.target(u)
    if (u.t === 'booth' || u.t === 'tray') return this.booth.target(u)
    if (u.t === 'billiards') return this.parlour.target(u)
    if (u.t === 'reel') return this.cinema.target(u)
    if (u.t === 'wick') return this.wicks.target(u)
    if (u.t === 'piano') return { label: 'Play a few bars', f: () => this.parlour.play(u.w) }
    if (u.t === 'organ') {
      return {
        label: 'Tread, and play',
        f: () => {
          if (this.t < (this.organT || 0)) return
          this.organT = this.t + 17
          this.audio.organ(u.w)
          s.felt.organ = (s.felt.organ || 0) + 1
          say(
            ['It takes a while to fill. Then it sings, a little flat, one key always lower than the rest.',
              'You know four chords. In here they are enough.',
              'When you take your feet away it goes on for a breath by itself.'][(s.felt.organ - 1) % 3],
            8
          )
        }
      }
    }
    if (u.t === 'crane') return this.cranes.target(u)
    if (u.t === 'scope') return { label: 'Look through it', f: () => this.peer(u) }
    if (u.t === 'seat') return { label: 'Sit down', f: () => this.sitDown(u) }
    if (u.t === 'search' || u.t === 'look') {
      const o = this.deeds.offer(u)
      if (o) return o
    }
    if (u.t === 'look') {
      return { label: u.label, f: () => {
        this.deeds.seen(u)
        const k = 'look_' + u.what
        const L = LOOKS[u.what] || ['']
        const n = s.felt[k] = (s.felt[k] || 0) + 1
        let t = L[(n - 1) % L.length]
        if (u.what === 'globe') this.parts.nudge(u.w)
        if (u.what === 'valve') {
          A.creak(u.w)
          const q = [u.w[0], u.w[1] - 9, u.w[2] + 4]
          after(() => A.knock(q, 3), 2600)
        } else if (u.what === 'clock' || u.what === 'clocks') A.tick(u.w, .2)
        if (u.what === 'model') {
          const r = u.room.room
          const a = (r.cx / 12 / SX + 1) / 2
          const d = r.cy / DECKS
          t = `The red light is ${
            a < .2
              ? 'near the stern'
              : a < .42
              ? 'aft of the middle'
              : a < .58
              ? 'close to the middle'
              : a < .8
              ? 'forward of the middle'
              : 'near the bow'
          }, on the ${r.cz > 0 ? 'starboard' : 'port'} side, ${
            d < .2
              ? 'down by the keel'
              : d < .42
              ? 'below the middle deck'
              : d < .58
              ? 'halfway up'
              : d < .8
              ? 'above the middle deck'
              : 'up under the back of the ship'
          }.\n` + (n > 1 ? 'You check. It has moved with you.' : 'That is you.')
        }
        say(t, 9)
      } }
    }
    if (u.t === 'radio') {
      return {
        label: u.juke ? 'Jukebox' : 'Radio',
        sub: this.t < this.radioT ? 'Playing' : '',
        f: () => {
          if (this.t < this.radioT) return say('You let it play.')
          this.radioT = this.t + 21
          A.clunk(u.w)
          A.radio(u.w)
          s.rest = clamp(s.rest + 4)
          say(
            ['The needle finds something by itself. A slow tune, with a lot of sea in it.',
              'The same tune. There is no station that could be sending it.'][Math.min(1, s.felt.radio | 0)],
            7
          )
          s.felt.radio = 1
        }
      }
    }
    if (u.t === 'phone') {
      return { label: 'Pick up the red one', f: () => {
        const n = s.felt.phone = (s.felt.phone || 0) + 1
        A.clunk(u.w)
        if (n % CALLS.length === 1) {
          A.tone(null, .05, 3, 425, 425, 'sine', .1)
        } else {
          A.noise(null, .03, 3, 1800, .7, 'bandpass', .1, .4)
        }
        if (n > 1) s.hints++
        this.ringT = 0
        say(CALLS[(n - 1) % CALLS.length], 9)
      } }
    }
    if (u.t === 'lift') {
      return { label: 'Lift', sub: this.lg ? 'Moving' : s.ship.power < 6 ? 'No power' : 'Choose a deck', f: () =>
        this.liftMenu(u) }
    }
    if (u.t === 'den') {
      const v = s.dens[u.room.id]
      return v?.left
        ? { label: 'The can you left', f: () => say('It stands beside the candle. You leave it there.') }
        : {
          label: 'Leave some food',
          sub: s.inv.can > 0 ? 'One can, beside the candle' : 'You have no can to spare',
          f: () => {
            if (!(s.inv.can > 0)) return say('Supper for one, and nothing you can add to it.')
            s.inv.can--
            const q = s.dens[u.room.id] ||= { h: s.hours, n: 0 }
            q.left = 1
            A.pick()
            say('You put a can beside the candle, label out.', 6)
          }
        }
    }
    if (u.t === 'mypod') {
      return {
        label: 'Your pod',
        sub: 'The plate is still lit',
        f: () => {
          A.beep(520)
          const n = s.felt.pod = (s.felt.pod || 0) + 1
          say(
            [
              'ALL CREW: RELEASED, YEAR 63.\nTHIS POD: 118 YEARS OVERDUE. RELEASED TODAY. REASON:\nThe line after that is empty.',
              'A fault would have a fault code. There is no fault code.',
              'It is still a little warm.'
            ][(n - 1) % 3],
            10
          )
        }
      }
    }
    if (u.t === 'pod' && u.room.room.start) {
      return { label: 'Read the pod plate', f: () => {
        const r = diceFor('read here', u.room.room.seed, u.n)
        A.beep(520)
        say(
          `${person(r).toUpperCase()}. RELEASED YEAR 63.\nThe lining has been gone so long that the clips have rusted.`,
          7
        )
      } }
    }
    if (u.t === 'cards') {
      return { label: 'Read a card', f: () => {
        const r = diceFor('read more', u.room.room.seed, u.n, u.read = (u.read || 0) + 1)
        const y = r.i(9, 62)
        const age = r.weighted({ 91: 3, 84: 5, 77: 5, 69: 3, 58: 2, 43: 1 }) - r.i(0, 6)
        A.noise(null, .1, .16, 2300, 1.2, 'bandpass', .3)
        say(
          `${person(r).toUpperCase()}, ${age}. YEAR ${y}.\n` +
            r.pick(['THE FAMILY HAS SAID GOODBYE. FOR THE GARDEN.', 'FOR THE GARDEN, BESIDE THE WIFE.',
              'FOR THE GARDEN. NO FLOWERS, PLEASE. BREAD.', 'RING RETURNED TO THE DAUGHTER.',
              'GLASSES TO STAY WITH HER. SHE ASKED.', 'WAITING FOR A BROTHER FROM THE OTHER END OF THE SHIP.',
              'THE CHOIR COMES ON THURSDAY.', 'TO BE BURIED IN THE BLUE COAT.']),
          7
        )
      } }
    }
    if (u.t === 'pod') {
      return { label: 'Read the pod plate', f: () => {
        const r = diceFor('read here', u.room.room.seed, u.n)
        const k = r.f()
        A.beep(520)
        say(
          `${person(r).toUpperCase()}. ADMITTED YEAR ${r.i(39, 62)}.\n` + (k < .55
            ? 'NO SIGNAL.'
            : k < .85
            ? 'SUSPENDED. VITALS FAINT.'
            : 'RELEASED. YEAR ILLEGIBLE. THE LINING IS STILL WARM.'),
          8
        )
        if (k >= .85) s.hints++
      } }
    }
    if (u.t === 'terminal' && u.dark && !u.off) {
      return { label: 'Switch it on', sub: s.ship.power < 5 ? 'No power' : 'The screen is black', f: () =>
        this.boots.start(u) }
    }
    if (u.t === 'terminal' && u.shot) {
      return { label: 'A broken screen', f: () =>
        say(
          ['There is a hole where the words were.', 'You press a key. Something inside it ticks, once, and stops.',
            'Whatever it wanted to tell somebody, it has stopped.'][u.sid % 3],
          5
        ) }
    }
    if (u.t === 'terminal') {
      return u.off
        ? { label: 'A dark screen', f: () =>
          say(
            ['It is as dark as a window. You wave. Somebody waves back.',
              'No power. The glass is clean, as if somebody still dusts it.',
              'You press a key out of politeness.'][u.sid % 3],
            5
          ) }
        : { label: s.ship.power < 5 ? 'Dead terminal' : 'Use terminal', f: () => this.terminal(u) }
    }
  }

  condAt() {
    return COND[this.w.rooms.get(this.w.cur?.id)?.cond] || COND.worn
  }

  // ---- the lift: the cab is the same room on every deck, so he is moved while the gate is shut and the lamps are out
  liftMenu(u) {
    const s = this.save
    const r = u.room.room
    const [sx, sy, sz] = r.id.split(',').map(Number)
    if (this.lg) return
    if (s.ship.power < 6) {
      this.audio.clunk(u.w)
      return this.ui.say('You press, and press harder. Nothing in the shaft answers.')
    }
    if (!Array.from({ length: DECKS }).some((_, k) => liftOn(r, k))) {
      this.audio.clunk(u.w)
      return this.ui.say('It hangs a little askew between two decks, and there it stays. The stairs, then.')
    }
    const stop = k => liftOn(r, k)
    const box = document.createElement('div')
    const grid = document.createElement('div')
    const note = document.createElement('p')
    let pick = null
    grid.className = 'decks'
    note.textContent = `Deck ${sy}. The top of the ship is ${DECKS - 1}, the bottom is 0.`
    this.freeze()
    for (let k = DECKS - 1; k >= 0; k--) {
      const b = document.createElement('button')
      const ok = !!stop(k)
      const been = this.map.decks.has(k)
      b.className = 'btn' + (been ? ' been' : '') + (k === sy ? ' here' : '')
      b.textContent = k
      b.disabled = !ok || k === sy
      b.title = !ok ? 'Gate jammed' : been ? 'You have been on this deck' : ''
      b.onclick = () => {
        pick = k
        this.ui.close()
      }
      grid.append(b)
    }
    const key = document.createElement('p')
    key.textContent = 'Bright numbers are decks you have set foot on. Faded ones do not answer.'
    box.append(note, grid, key)
    this.ui.panel('Which deck?', box, () => {
      this.resume()
      if (pick !== null) this.liftGo(r, stop(pick))
    })
  }

  liftGo(from, to) {
    const w = this.w
    const dn = to.cy - from.cy
    const gate = r => doorsOf(r)[0].key
    this.lg = { from, to, dn, t: 0, T: Math.min(13, 4 + Math.abs(dn) * .3), at: from.cy, dark: 1 }
    const o = w.doors.get(gate(from))
    if (o && o.target > .5) {
      w.toggle(o)
      this.audio.door(o.p)
    }
    this.save.doors[gate(to)] = 0
    w.hold = to.id
    this.save.ship.power = clamp(this.save.ship.power - 1)
  }

  liftTick(dt) {
    const g = this.lg
    const w = this.w
    const P = this.pl.p
    if (!g) return
    const gate = w.doors.get(doorsOf(g.moved ? g.to : g.from)[0].key)
    if (!g.go) {
      if (gate && gate.t > .01) return
      if (w.cur?.id !== g.from.id) {
        this.lg = null
        w.hold = null
        return
      }
      g.go = 1
      this.audio.lift(g.T)
      this.shake = .6
    }
    g.t += dt
    const f = Math.min(1, g.t / g.T)
    const e = f * f * (3 - 2 * f)
    const at = Math.round(w.deck = g.from.cy + g.dn * e)
    if (at !== g.at) {
      g.at = at
      this.ui.say(`DECK ${at}`, 1.4)
    }
    this.shake = Math.max(this.shake, f < .95 ? .16 : 0)
    if (!g.moved && f >= .5) {
      if (!w.rooms.has(g.to.id)) {
        g.t = g.T * .5
        g.dark = .02
        return
      }
      P[1] += g.dn * DECK
      g.moved = 1
      g.mt = g.t
      w.cur = g.to
      w.hold = null
    }
    // a deck goes by; between two of them the lamps drop out
    const k = Math.abs(g.t - (g.mt ?? g.T * .5))
    g.dark = k < .7 ? .02 : .72 + .28 * Math.sign(Math.sin(g.t * 5))
    if (f < 1) return
    this.lg = w.deck = null
    const o = w.doors.get(doorsOf(g.to)[0].key)
    if (o && o.target < .5) {
      w.toggle(o)
      this.audio.door(o.p)
    }
    const q = g.to.id.split(',').map(Number)
    this.ui.say(`Deck ${g.to.cy}. ${cap(sectionName(q[0], q[1], q[2]))}.`, 5)
    this.store()
  }

  // ---- transfer plates: anywhere it has already been, or somewhere it picks itself
  arm(k) { // for the test page: this one in his hand, in place of the one of its size
    const s = this.save
    const A = this.arms
    const r = s.mag[k] === undefined && this.pack.rival(k)
    A.next = undefined
    if (r) {
      A.lose(r)
      delete s.inv['r_' + r]
    }
    if (s.mag[k] === undefined) {
      A.gain(k)
    } else {
      A.put(k)
    }
    this.magazines()
  }

  // for the test page: every gun he has is full, with four more for it. Hands back how many guns that were
  magazines() {
    const s = this.save
    const L = this.arms.owned().filter(k => !GUNS[k].melee)
    for (const k of L) {
      s.mag[k] = Math.max(s.mag[k], this.arms.cap(k))
      s.inv['r_' + k] = Math.max(s.inv['r_' + k] || 0, GUNS[k].mag * 4)
    }
    this.arms.hud()
    this.store()
    return L.length
  }

  supplies() {
    for (const k of ['fuse', 'filter', 'gasket', 'coil', 'battery', 'can', 'bottle', 'meds']) {
      this.give(k, 2)
    }
    for (const k of ['booze', 'seds', 'vits']) this.give(k, 1)
    for (const k of ['beretta', 'mp7']) {
      if (!this.pack.rival(k)) this.arms.gain(k)
    }
    this.arms.gain('crowbar')
    for (const k of this.arms.owned()) {
      if (!GUNS[k].melee) this.give('r_' + k, 60)
    }
    this.save.tracker ||= { c: 100, on: 1 }
    const s = this.save
    Object.assign(s, { food: 100, water: 100, warmth: 90, rest: 100, health: 100, lamp: 100 })
    for (const k in s.ship) s.ship[k] = 100
  }

  async goto(r, at, how) { // put him in another room, wherever it is
    const { p, yaw } = at || standIn(r)
    const pl = this.pl
    this.going = 1
    this.paused = true
    if (!how) {
      this.fadeTo = 1
      await new Promise(f => setTimeout(f, 500))
    }
    pl.p = [...p]
    pl.yaw = yaw
    pl.pitch = 0
    pl.v = [0, 0, 0]
    this.w.cur = null
    for (let i = 0; i < 200 && !this.w.rooms.has(r.id); i++) {
      await new Promise(f => setTimeout(f, 50))
    }
    this.save.asleep = 0
    this.fadeTo = 0
    this.going = 0
    this.resume()
    this.store()
    if (!how) {
      this.ui.say(`${cap(sectionName(...r.id.split(',').slice(0, 3).map(Number)))}, deck ${r.cy}.`)
    }
  }

  // ---- the tram, nobody at the lever
  tram() {
    const s = this.save
    const r = this.w.cur
    if (!r) return
    if (s.ship.power < 6) {
      return this.ui.say('The doors twitch. There is not enough power on the ring to move it.')
    }
    const $ = (t, a = {}, ...k) => {
      const e = Object.assign(document.createElement(t), a)
      e.append(...k)
      return e
    }
    const box = $('div', { id: 'stops' })
    this.freeze()
    let ride = null
    for (const q of line()) {
      const dx = (q.car.cx - r.cx) * CELL
      if (!dx) continue
      box.append($('button', { onclick: () => {
        ride = q
        this.ui.close()
      } }, $('b', { textContent: sectionName(secX(q.station.cx), q.station.cy, secZ(q.station.cz)) }),
        $('small', { textContent: this.map.known(q.station.id) ? 'visited' : '' }),
        $('small', { textContent: `${Math.abs(dx)} m ${dx > 0 ? 'towards the bow' : 'towards the stern'}` })))
    }
    this.ui.panel('Where to?', box, () => ride ? this.ride(ride) : this.resume())
  }

  ride(q) { // the doors close by themselves; the rest is game/tram.js
    const s = this.save
    const r = this.w.cur
    this.resume()
    if (r?.type !== 'tram') return
    s.ship.power = clamp(s.ship.power - 1.5)
    s.hours += .1
    this.trams.start(r, q.car, sectionName(secX(q.station.cx), q.station.cy, secZ(q.station.cz)))
    this.ui.say('The door closes on its own. Nobody is driving.', 4)
  }

  bot(a) {
    const s = this.save
    const gift = a.gift && !(s.botDay === Math.floor(s.hours / 12))
    if (a.kind === 'sweep') {
      return {
        label: 'Collector',
        sub: a.cargo ? 'It has what it came for' : 'It is looking for something on the floor',
        f: () => {
          this.audio.chirp(a.p)
          this.ui.say(
            a.cargo
              ? 'It holds the scoop level, very carefully, and waits for you to move.'
              : luck.pick(['SMALL MATTERS, PROMPTLY.',
                'It looks under your boots, first the left one and then the right.',
                'The scoop is clean. It has been cleaned a great many times.']),
            6
          )
        }
      }
    }
    if (a.kind !== 'scrub') {
      return { label: a.kind === 'water' ? 'Gardener' : 'Welder', sub: a.kind === 'water'
        ? a.st === 'pour' ? 'Watering' : 'On its way to somebody thirsty'
        : 'It has been at this wall for a long time', f: () => {
          this.audio.chirp(a.p)
          this.ui.say(BOTSAY[a.kind][luck.f() * 5 | 0], 6)
        } }
    }
    return { label: 'Caretaker', sub: gift ? 'Something rattles in its tray' : 'Still on its rounds', f: () => {
      this.audio.chirp(a.p)
      if (gift) {
        a.gift = 0
        s.botDay = Math.floor(s.hours / 12)
        const k = luck.pick(['fuse', 'fuse', 'gasket', 'filter', 'coil'])
        this.give(k)
        return this.ui.say(`It opens its tray. ${ITEMS[k][0]}, polished. It has been saving it for someone.`, 7)
      }
      this.ui.say(
        luck.pick(['MIND THE WET FLOOR.', 'GOOD MORNING. IT HAS BEEN 31,204 DAYS SINCE THE LAST COMPLAINT.',
          'It waits, politely, for you to lift your feet.',
          'PLEASE REPORT SPILLS. The word SPILLS takes it a long time.',
          'It turns its lamp towards you, then away, the way you would for a sleeper.']),
        6
      )
    } }
  }

  sleep(u) {
    this.tally('slept')
    this.paused = true
    this.fadeTo = 1
    const s = this.save
    const q = u.room.room
    const cabin = q.type === 'quarters' && !u.room.nest && !u.room.wet
    let own = ''
    if (cabin && s.home?.id === q.id) {
      s.home.nights++
      own = ' '
    } else if (cabin) {
      s.stay = s.stay?.id === q.id ? { id: q.id, n: s.stay.n + 1 } : { id: q.id, n: 1 }
      if (s.stay.n > 1) {
        own = s.home
          ? 'You carry your things over from the old cabin before you lie down. It takes one trip.\nThis is where you live now.'
          : 'Before you lie down you sweep the floor, wipe the lamps and hang up what you have found.\nThis is where you live now.'
        const old = s.home?.id
        s.home = { id: q.id, nights: 1 }
        const d = old && this.w.rooms.get(old)
        if (d) d.stale = true
        s.stay = null
      } else {
        own = s.home ? '' : 'You slept well here. One more night in this cabin and it would start to feel like yours.'
      }
    }
    this.w.homely()
    after(() => {
      s.rest = 100
      s.hours += 6.5
      s.food = clamp(s.food - 13)
      s.water = clamp(s.water - 15)
      s.health = clamp(s.health + (s.home?.id === q.id ? 45 : 25))
      for (const k in s.ship) s.ship[k] = clamp(s.ship[k] - 6)
      s.warmth = clamp(s.warmth + (s.ship.heat > 20 ? 25 : -10))
      s.lamp = clamp(s.lamp + 40)
      this.wt = undefined
      for (const d of this.w.rooms.values()) {
        if (d.room.den) {
          const n = d.items.length
          this.denLater(d)
          if (d.items.length > n) {
            const it = d.items.pop()
            d.items.push(it)
            const m = new Mesh(this.geo(it.t, it.s), this.R.mat)
            m.position.set(it.w[0] - this.R.O[0], it.w[1], it.w[2] - this.R.O[2])
            this.R.scene.add(m)
            this.items.set(it, m)
          }
        }
      }
      s.bed = [...this.pl.p]
      this.store()
      this.fadeTo = 0
      this.paused = false
      const h = luck.f()
      const paw = this.cats.slept(u)
      if (paw && own.length < 2) return this.ui.say(paw, 9)
      if (s.dark?.[q.id] && u.room.fix && h < .25 && own.length < 2) {
        s.hints++
        this.parts.light(u.room, true)
        return this.ui.say('You wake, and the light is on. You turned it off before you lay down.', 8)
      }
      const seen = own.length < 2 && h > .35 && h < .8 && dream(s)
      if (seen) return this.ui.say(seen, 9)
      if (own.length > 1) {
        this.ui.say(own, 9)
      } else if (own && h > .45) {
        this.ui.say(
          luck.pick(['You wake, and for a moment you do not wonder where you are.',
            'The lamps are on. You left them on for yourself.', 'The plant has a new leaf. You tell it well done.',
            'You lie still a while and look at the things on the shelf.',
            'You know the sounds of this room now. That one is the pipe. That one is only the pipe.']),
          7
        )
      } else if (s.hours > 20 && h < .3) {
        s.hints++
        this.ui.say(
          luck.pick(['You wake. Someone has pulled a blanket over you.',
            'You wake. The door is closed. You are almost sure you left it open.',
            'You dreamed of footsteps. When you open your eyes they go on for three more steps.',
            'There is a smell of soup. It fades before you are properly awake.']),
          8
        )
        if (h < .1) this.audio.walk([this.pl.p[0] + 9, this.pl.p[1], this.pl.p[2] + 4], 3)
      } else {
        this.ui.say(`Day ${1 + Math.floor(s.hours / 24)}. The ship is still here.`)
      }
    }, 2200)
  }

  terminal(u) {
    const s = this.save
    const A = this.audio
    const r = diceFor('terminal', u.sid)
    if (s.ship.power < 5) return this.ui.say('The glass is cold. There is no power for it.')
    A.clunk(u.w)
    this.freeze()
    this.ui.onKey = () => A.beep(660 + luck.f() * 200)
    const room = this.w.cur
    const bar = v =>
      '['.padEnd(1 + Math.round(v / 5), '#').padEnd(21, '.') + '] ' + String(Math.round(v)).padStart(3) + '%'
    const head = `EREBOS  LIFE SUPPORT NETWORK 4       NODE ${
      (u.sid % 65536).toString(16).toUpperCase().padStart(4, '0')
    }`
    const crew = 4211
    const day = Math.floor(s.hours / 24) + 1
    const status =
      () => [head, '', 'RING MAIN',
        ...['power', 'air', 'water', 'heat'].map(k =>
          `  ${k.toUpperCase().padEnd(7)}${bar(s.ship[k])}  ${
            s.ship[k] < 12 ? 'FAILING' : s.ship[k] < 35 ? 'LOW' : 'HOLDING'
          }`
        ), '', 'Service any unit on the ring to restore it.',
        '  power: fuse    air: filter    water: gasket    heat: coil', '',
        `BIOMASS INDEX  ${(311 + (u.sid % 90)).toFixed(0)}% OF DESIGN`,
        `HULL           ${s.hours % 7 < 3 ? 'SEALED' : 'SEALED (EST.)'}`]
    const login = lastLogin(u.sid)
    if (login.includes('ago   user: ----')) s.hints++
    const sys = u.sys || 'ship'
    const hue = u.hue || 'green'
    const own = owner(u.sid)
    const sid = u.sid
    const doors = specials(this, u).filter(q => q[0] === 'DOORS')
    const look = [['UNITS', () => unitList(this)], ['CALL UNIT', () => callUnit(this)]]
    const diary = ['LOG', () => {
      const n = note(sid + 1 + (this.logN = (this.logN || 0) + 1) % 3, [], room.type)
      return [`ENTRY  YEAR ${n.year}   ${n.who.toUpperCase()}`, '', n.text]
    }]
    const line = `NODE ${(sid % 65536).toString(16).toUpperCase().padStart(4, '0')}`
    const T = {
      own: [[`PERSONAL MACHINE OF ${own}`, 'PLEASE ASK FIRST', '',
        ['You ask. Nobody minds.', `Last game: ${sid % 5 + 2} hours. It says so with some pride.`,
          'The keys are worn blank on the left side.'][sid % 3], '', 'Ready.'], sid % 2
        ? [['SNAKE', () => snake(this, sid)], ['BLOCKS', () => blocks(this, sid)], ['LETTERS', () => letters(sid, own)],
          diary]
        : [[sid % 3 ? 'BLOCKS' : 'SNAKE', () => (sid % 3 ? blocks : snake)(this, sid)], ['LETTERS',
          () => letters(sid, own)], diary]],
      med: [[`MEDIC 11   ${line}`, '', 'NO ONE IS WAITING.', 'THAT IS GOOD NEWS, USUALLY.', '', 'Ready.'], [[
        'WARD LIST',
        () => patients(sid)
      ], ['EXAMINE ME',
        () => ['HOLD STILL.', '', `  HEALTH     ${bar(s.health)}`, `  WARMTH     ${bar(s.warmth)}`,
          `  FED        ${bar(s.food)}`, `  WATERED    ${bar(s.water)}`, `  RESTED     ${bar(s.rest)}`, '', s.rest < 35
          ? 'ADVICE: SLEEP.'
          : s.food < 35
          ? 'ADVICE: EAT SOMETHING WARM.'
          : s.water < 35
          ? 'ADVICE: DRINK.'
          : s.warmth < 35
          ? 'ADVICE: A BLANKET.'
          : 'ADVICE: SPEAK TO SOMEONE.']], ['MONITOR', () => trends(this, sid)], diary]],
      grow: [[`GROW/2   PLANT CARE   ${line}`, '', 'ALL BEDS REPORTING.', '', 'Ready.'], [['BEDS', () => beds(sid)],
        ...look, ...doors]],
      dump: [[`MONITOR 0.9   ${line}`, 'NO USERS. 1 USER.', '', '* '], [['MEMORY', () => dump(this, sid)], ['PROGRAM',
        () => dump(this, sid, 1)], ['TRACES', () => trends(this, sid)], ...doors]],
      trend: [[`TREND RECORDER   ${line}`, '', 'PAPER: ENDLESS', 'INK: ENDLESS', '', 'Ready.'], [['RECORD',
        () => trends(this, sid)], ['STATUS', status], ...look, ...doors]],
      chart: [[`WAYFINDER   ${line}`, '', 'WHERE WOULD YOU LIKE TO GO?', '', 'Ready.'], [['VOYAGE',
        () => chart(this, sid)], ['MAP', () => map(room, this.pl.p)], ...specials(this, { ...u, sid: 0 })]]
    }[sys]
    if (T) return this.ui.terminal(T[0], T[1], () => this.resume(), hue)
    this.ui.terminal([head, '', login, '', 'Ready.'], [['STATUS', status], ['UNITS', () => unitList(this)], ['MAP',
      () => map(room, this.pl.p)], ['LOG', () => {
      const n = note(u.sid + 1 + (this.logN = (this.logN || 0) + 1) % 3, [], room.type)
      return [head, '', `ENTRY  YEAR ${n.year}   ${n.who.toUpperCase()}`, '', n.text]
    }], ...specials(this, u), ['CREW',
      () => [head, '', `MANIFEST        ${crew}`, 'DECEASED        3904', 'IN SUSPENSION    306   (NOT VERIFIED)',
        `AWAKE              ${s.hints > 4 ? 2 : 1}`, '', ...(s.hints > 4
          ? ['Second signature: unregistered.', `Last position:    DECK ${room.cy - 3}`]
          : [`You are listed as: ${person(diceFor('who slept here', s.bed?.[0] | 0)).toUpperCase()}`])]], ['CALL',
      () => {
        s.sent++
        this.replyT = s.sent > 2 && luck.chance(.5) ? 25 + luck.f() * 60 : 0
        return [head, '', 'OPEN CHANNEL, ALL DECKS', '', '> is anyone there', '', s.sent === 5
          ? '< please keep your lamp off by the big windows. it can see the lamp'
          : s.sent > 5 && s.sent % 4 === 0
          ? '< i liked it better when you hummed'
          : 'NO ANSWER.  CARRIER PRESENT.']
      }]], () => this.resume(), hue)
  }

  // still: a menu is open. main.js then stops the world and all but stops drawing it
  freeze() {
    this.paused = this.still = true
    document.exitPointerLock?.()
  }

  resume = () => {
    this.paused = this.still = false
    this.audio.hold(false)
    if (!this.ui.touch) this.input?.lock(this.R.canvas)
  }

  // ---- presence: quiet, rare, never confirmed
  hint() {
    const s = this.save
    const P = this.pl.p
    const a = this.pl.yaw + Math.PI + (luck.f() - .5)
    const at = d => [P[0] - Math.sin(a) * d, P[1], P[2] - Math.cos(a) * d]
    const k = luck.f()
    s.hints++
    if (this.parlour.echo(at(20))) return
    if (k < .3) return this.audio.walk(at(14), 4 + luck.f() * 4 | 0)
    if (k < .52) return this.audio.knock(at(12), 3)
    const o = this.trail.find(o =>
      !o.lock && o.target > .5 && this.w.doors.has(o.key) && !this.w.visible.has(o.ra?.id) &&
      !this.w.visible.has(o.rb?.id)
    )
    if (o) {
      this.w.toggle(o)
      return this.audio.door(o.p)
    }
    for (const d of this.w.rooms.values()) {
      if (!this.w.visible.has(d.id) && d.lampsW.some(l => l.s)) {
        for (const l of d.lampsW) l.s = 0
        return this.audio.clunk(d.org)
      }
    }
  }

  use() {
    if (this.paused) return
    const t = this.find()
    t?.f()
  }

  toggleLamp() {
    if (this.paused) return
    this.lampOn = !this.lampOn
    this.audio.clunk([this.pl.p[0], this.pl.p[1] + 1, this.pl.p[2]])
  }

  // One menu for everything that is not walking: map, bag, notes, settings. Changing tab keeps the game stopped.
  // tab: a tab or a page under one (see TABS in ui.js). Each tab opens where it was left
  menu(tab) {
    const ui = this.ui
    const last = this.page ||= { book: 'now', opt: 'set' }
    const done = () => {
      ui.nav = null
      if (!ui.swap && !this.going) this.resume()
    }
    const go = (t, sub) => {
      for (const [k, , L] of TABS) {
        if (L?.some(q => q[0] === t)) {
          sub = t
          t = k
        }
      }
      ui.swap = 1
      ui.close()
      ui.swap = 0
      const subs = TABS.find(q => q[0] === t)[2]
      if (subs) sub = last[t] = sub || last[t]
      ui.nav = { tabs: TABS, cur: t, subs, sub, go }
      if (t === 'map') {
        mapPanel(ui, this.map, done)
      } else if (t === 'help') {
        ui.help(done)
      } else if (t === 'bag') {
        ui.bag(this, k => this.consume(k), done)
      } else if (t === 'opt') {
        sub === 'dev' ? devPanel(ui, this, done) : ui.options(sub, this, done)
      } else if (sub === 'notes') {
        ui.notes(this, done)
      } else if (sub === 'sketch') {
        ui.sketches(this, done)
      } else if (sub === 'record') {
        this.record.panel(ui, $, done)
      } else {
        ui.today(this, done)
      }
    }
    if (this.paused) {
      if (!ui.nav || ui.nav.cur === tab) return ui.close()
      return go(tab)
    }
    this.freeze()
    this.audio.hold(true)
    go(tab)
  }

  openMap() {
    this.menu('map')
  }

  dev() {
    this.ui.nav = null
    this.ui.swap = 1
    this.ui.close()
    this.ui.swap = 0
    this.ui.nav = null
    this.freeze()
    this.audio.hold(true)
    devPanel(this.ui, this, () => {
      if (!this.going) this.resume()
    })
  }

  bag() {
    this.menu('bag')
  }

  update(dt) {
    tick(dt)
    const s = this.save
    const R = this.R
    const P = this.pl.p
    const w = this.w
    const A = this.audio
    this.t += dt
    const h = dt / 150
    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 1.6)
    const tour = this.tour?.on && this.paused
    const inp = (tour ? this.tour.step(dt) : this.input?.poll()) || { x: 0, y: 0 }
    const here = w.rooms.get(w.cur?.id)
    const tub = here?.pool
    const bath =
      tub && P[0] > here.org[0] + tub.a[0] && P[0] < here.org[0] + tub.b[0] && P[2] > here.org[2] + tub.a[1] &&
        P[2] < here.org[2] + tub.b[1]
        ? Math.max(0, here.org[1] + tub.y - P[1])
        : 0
    const surf =
      tub && P[0] > here.org[0] + tub.a[0] && P[0] < here.org[0] + tub.b[0] && P[2] > here.org[2] + tub.a[1] &&
        P[2] < here.org[2] + tub.b[1]
        ? here.org[1] + tub.y
        : here?.wet && w.level(here) > .02
        ? here.org[1] + w.level(here)
        : undefined
    const deep = surf === undefined ? 0 : Math.max(0, surf - P[1])
    const chill = this.pl.swim ? 1.3 : Math.min(1.3, deep)
    const weak = this.pack.slow * (s.health < 30 || s.rest < 8 ? .7 : 1) * (this.weavers.numb > 0 ? .62 : 1) /
      (this.pl.swim ? 1 : 1 + deep * 2.2)
    const o = [...P]
    this.pl.surf = surf
    this.pl.minH = deep > .4 && deep < 1.5 && !this.pl.swim ? deep + .38 : 0
    if (!this.paused) {
      if (this.sit) {
        this.sitting(dt, inp)
      } else {
        const z = this.arms.ads
        if (z > .3) inp.run = false
        this.pl.update(dt, inp, weak * (1 - .5 * z))
      }
    }
    if (tour) this.pl.update(dt, inp)
    w.update(P, dt, R.camera)
    this.pl.camera(R.camera, R.O, this.t)
    this.body.look(R.camera, dt)
    this.booze.look(R.camera)
    this.record.look(dt)
    if (this.dead) this.dead.film(dt)
    if (this.sit?.scope) this.scoping()
    if (this.lean) {
      R.camera.rotation.z += this.lean
      R.camera.updateMatrixWorld()
    }
    if (this.shake > .01) {
      this.shake *= Math.exp(-dt * 1.7)
      const k = this.shake
      const c = R.camera
      c.position.y += Math.sin(this.t * 31) * .012 * k
      c.rotation.z += Math.sin(this.t * 7.3) * .012 * k
      c.rotation.x += Math.sin(this.t * 23) * .005 * k
      c.updateMatrixWorld()
    }
    if ((s.asleep || this.wl === 3) && !this.paused) this.waking(dt)
    const cur = w.cur
    const f = field(P[0], P[1], P[2])
    const cn = this.condAt()
    f.growth *= cn.plants
    f.wet = Math.min(1, f.wet * cn.wet * 1.2 + deep * 3)
    R.env.wade = (R.env.wade || 0) +
      ((deep > .05 ? Math.min(1, this.pl.moving / 1.4) : 0) - (R.env.wade || 0)) * Math.min(1, dt * 3)
    if (bath > .5 && !s.felt.pool) {
      s.felt.pool = 1
      this.ui.say(
        tub.lit
          ? 'Warm. You had forgotten that water could be warm.\nYou stand quite still, and for a while nothing on this ship wants anything from you.'
          : 'It closes around you, black and mild. You keep your arms above the surface without knowing why.',
        9
      )
    }
    if (deep > .05 && !bath && !s.felt.flood && !s.asleep && !tour) {
      s.felt.flood = 1
      this.ui.say(
        'Black water, bitterly cold. A hundred years of leaks have run down here.\nA section this wet must have a pump room.',
        9
      )
    }
    if (cur && cur.id !== this.inId && !tour) {
      w.homely()
      const a = s.dens[this.inId]
      if (a) a.h = s.hours
      this.inId = cur.id
      if (cur.den) this.denEnter(cur.id)
      if (cur.type === 'freezer') {
        const k = coldRoom(cur) ? 'in_cold' : 'in_thaw'
        if (!s.felt[k]) {
          s.felt[k] = 1
          after(
            () =>
              this.ui.say(k === 'in_cold'
                ? 'The cold takes your breath and shows it to you. A hundred years, and it is still running. Do not stay long.'
                : 'It gave up long ago. What was kept in here has been growing since.', 8),
            500
          )
        }
      }
      if (cur.web && cur.type === 'duct' && s.felt.in_duct && !s.felt.web) {
        s.felt.web = 1
        after(() => this.ui.say('Silk, and small bones. The rats that came in here did not go out again.', 7), 500)
      }
      if (ENTER[cur.type] && !s.felt['in_' + cur.type]) {
        s.felt['in_' + cur.type] = 1
        after(() => this.ui.say(ENTER[cur.type], 7), 500)
      }
      this.ringT = cur.type === 'phones' ? 6 : 0
    }
    if (cur && !this.paused) {
      const k = cur.type
      if (k === 'clockroom' && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) {
        for (let i = 0; i < 3; i++) {
          A.tick([(cur.cx + luck.f() * cur.w) * CELL, P[1] + 1.5, (cur.cz + luck.f() * cur.d) * CELL], .07)
        }
      }
      if (k === 'quiet' && Math.floor(this.t / 1.05) !== Math.floor((this.t - dt) / 1.05)) {
        A.heart()
      }
      if (this.ringT > 0 && (this.ringT -= dt) <= 0) {
        A.ring([(cur.cx + cur.w / 2) * CELL, P[1] + 1.5, (cur.cz + cur.d / 2) * CELL])
      }
    }
    if (!this.paused) { // one ship hour is two and a half minutes
      s.hours += h
      s.played += dt
      s.dist += Math.hypot(P[0] - o[0], P[2] - o[2])
      const run = inp.run && this.pl.moving > 2.5 ? 1.8 : 1
      s.food = clamp(s.food - h * 2.6 * run)
      s.water = clamp(s.water - h * 3.4 * run)
      s.rest = clamp(s.rest - h * (this.pl.swim ? 9 : 3.2) * (s.ship.air < 15 ? 2 : 1))
      s.warmth = clamp(s.warmth + this.heat.change(dt, h, cur, bath ? 0 : chill, bath > 0 ? tub.lit ? 2 : 1 : 0))
      this.goals.update(dt)
      this.lock.update(dt)
      this.body.update(dt, bath, chill)
      this.booze.update(dt)
      this.record.update(dt)
      for (const [k, v] of [['power', 1.5], ['air', 1.15], ['water', .9], ['heat', 1.3]]) {
        s.ship[k] = clamp(s.ship[k] - h * v)
      }
      s.health = clamp(
        s.health + h * ((s.food > 20 && s.water > 20 ? 5 : 0) - this.death.drain(bath > 0 ? 0 : deep, cur))
      )
      if (s.safe) s.health = Math.max(s.health, 60)
      if (this.lampOn) {
        s.lamp = clamp(s.lamp - dt / 11)
        if (s.lamp <= 0 && !this.told) {
          this.told = 1
          this.ui.say('The lamp fades to an ember. It charges slowly while it is off.')
        }
      } else {
        s.lamp = clamp(s.lamp + dt / 24)
      }
      if (s.health < .5) return this.death.go()
      this.watch(dt)
      this.liftTick(dt)
      if (this.brood.danger > 0) this.hintT = Math.max(this.hintT, 30)
      if (s.health > 45) this.low = 0
      if ((this.hintT -= dt) < 0) {
        this.hintT = 140 + luck.f() * 260
        this.hint()
      }
      if (this.replyT > 0 && (this.replyT -= dt) <= 0) {
        A.knock([P[0] + 7, P[1], P[2] - 6], s.sent % 4 + 2)
      }
      if (this.pl.stepped) {
        A.step(
          this.pl.stepped === 'ladder'
            ? 'ladder'
            : deep > .04
            ? 'water'
            : this.acoustics.floor(cur, here, f.growth > .6 || cur?.type === 'arbor'),
          this.pl.crouch
        )
      }
      if (cur && w.rooms.has(cur.id) && !this.map.known(cur.id)) {
        this.map.add(w.rooms.get(cur.id))
        s.seen++
        {
          const d = w.rooms.get(cur.id)
          const sec = cur.id.split(',').slice(0, 3).join()
          if (cur.den) {
            s.hints++
            this.ui.say(
              s.felt.den
                ? ['Another one. The bedding is warm.', 'Another bed, another candle. Whoever it is keeps moving.',
                  'The candle is out, and still smoking.'][(s.felt.den - 1) % 3]
                : `The plan calls this a ${
                  cur.type === 'closet' ? 'locker' : 'pipe shaft'
                }. Someone lives here. The candle is lit.`,
              9
            )
            s.felt.den = (s.felt.den || 0) + 1
          } else if (cur.sealed && !s.felt.sealed) {
            s.felt.sealed = 1
            this.ui.say('Dust, and nothing else. This is what the ship looked like.', 7)
          }
          const hive = cur.hive
          if (d.brood && hive && !s.felt['n' + hive] && !s.cleared[hive]) {
            s.felt['n' + hive] = 1
            if (s.felt.nest) {
              this.ui.say('Shells again. Step lightly.', 6)
            } else {
              s.felt.nest = 1
              this.ui.say('Eggshells, thick as a plate. Whatever was inside got out by itself.', 8)
            }
          }
        }
        if (!s.asleep) {
          const k = w.rooms.get(cur.id).cond
          if (k !== 'worn' && !s.felt[k] && cur.type === 'corridor') {
            s.felt[k] = 1
            this.ui.say(
              { kept: 'The floor here is clean. Somebody, or something, still mops it.',
                green: 'It smells of rain in here. There has never been rain in here.',
                foul: 'The smell reaches you before the light does. Your boots stick.' }[k],
              8
            )
          }
        }
      }
      if ((this.saveT += dt) > 15) {
        this.saveT = 0
        this.store()
      }
      if (!this.fT || (this.fT -= dt) < 0) {
        this.fT = .1
        this.ui.target(this.find())
        this.mini.update(cur)
      }
      for (const [k, lim, m] of [['food', 20, 'You are hungry. Something small is scratching behind the panels.'], [
        'water',
        20,
        'Your tongue sticks to your teeth.'
      ], ['warmth', 20, 'You cannot feel your fingers. The heat has gone out of the deck.'], ['rest', 15,
        'You read the same sign three times. You need a bunk.']])
      {
        const key = '_' + k
        if (s[k] < lim && !this[key]) {
          this[key] = 1
          this.ui.say(m)
        } else if (s[k] > lim + 15) this[key] = 0
      }
    } else {
      this.ui.target(null)
    }
    const snd = deep > .05 && this.pl.moving > .4
      ? 1.2
      : this.pl.crouch
      ? .25
      : this.pl.moving > 2.5
      ? 1.5
      : this.pl.moving > .4
      ? .8
      : .3
    if (!this.paused) {
      this.brood.update(dt, snd)
      this.weavers.update(dt, snd)
      this.walkers.update(dt, snd)
      this.sensors.update(dt)
      this.tracker.update(dt)
      this.hideouts.update(dt)
    }
    this.arms.update(this.paused ? 0 : dt)
    this.gore.update(dt)
    this.cranes.update(this.paused ? 0 : dt)
    this.parlour.update(this.paused ? 0 : dt)
    this.cinema.update(this.paused ? 0 : dt)
    this.wicks.update()
    this.chalk.update(this.paused ? 0 : dt)
    this.post.update(this.paused ? 0 : dt)
    this.fishing.update(this.paused ? 0 : dt)
    ;(this.adrift ||= new Drift(R, w)).update(this.paused ? 0 : dt, cur, P, this.pl.h)
    ;(this.beds ||= new Grow(R, w, s)).update(dt)
    ;(this.prints ||= new Prints(R, w, s)).update(this.paused ? 0 : dt, cur)
    this.ears ||= new Ears(this)
    this.acoustics.update()
    this.audio.grit = { worn: .3, green: .2, foul: .6 }[here?.cond] || 0
    this.ears.update(dt, this.paused || cur?.type === 'quiet' || cur?.type === 'core')
    if (this.tape && !this.tape.run()) this.tape = null
    this.rain.update(this.paused ? 0 : dt, cur)
    if (!this.paused) {
      this.steam.update(dt), this.react.update(dt), this.insects.update(dt, snd, this.lampOn
        ? p => this.beamHits(p)
        : null, this.lampOn, this.brood.danger)
    }
    this.ui.vitals(s)
    this.ui.state(this.lampOn, !!this.pl.crouch)
    if (this.ui.touch && this.hop !== !!this.pl.hurdle) {
      document.body.classList.toggle('hop', this.hop = !!this.pl.hurdle)
    }
    this.robots.update(this.paused && !tour ? 0 : dt)
    this.stream.update(this.paused ? 0 : dt)
    if (!this.paused) {
      this.showers.update(dt)
      this.laundry.update(dt)
      this.fountains.update(dt)
      this.replicators.update(dt)
    }
    this.air.update(dt)
    this.doorlights.update()
    this.parts.update(dt)
    this.impacts.update(dt)
    this.shards.update(dt)
    this.panes.update(dt)
    this.audio.shards = here && this.panes.near(this.pl.p)
    this.railarms.update(this.paused ? 0 : dt)
    this.lofts.update(this.paused ? 0 : dt)
    if (!this.paused) this.balls.update(dt)
    if (!this.paused) {
      this.glass.update(dt)
      this.windups.update(dt)
      this.speak.update(dt)
      this.sky.update(dt)
      this.birds.update(dt)
      this.drips.update(dt)
      this.recycle.update(dt)
    }
    this.tracks.update(dt, deep, this.paused ? null : this.pl.stepped)
    if (!this.paused) this.cats.update(dt)
    this.fauna.update(dt, (this.uproar = Math.max(0, (this.uproar || 0) - dt)) > 0
      ? 4
      : this.pl.crouch
      ? .25
      : this.pl.moving > 2.5
      ? 1.3
      : this.pl.moving > .4
      ? .8
      : .35, p => this.beamHits(p))
    // lamp held low in the right hand; its bounce is one virtual light where the beam lands
    const d = this.pl.dir()
    const fl = R.flash
    const c = R.camera.position
    const cy = Math.cos(this.pl.yaw)
    const sy = Math.sin(this.pl.yaw)
    this.ld ||= [...d]
    for (let i = 0; i < 3; i++) this.ld[i] += (d[i] - this.ld[i]) * Math.min(1, dt * 14)
    fl.pos.set(c.x + cy * .2, c.y - .24, c.z - sy * .2)
    fl.dir.set(...this.ld).normalize()
    const tgt = this.lampOn ? (s.lamp > 0 ? 23 * Math.min(1, .25 + s.lamp / 20) * (this.near ?? 1) : 2.5) : 0
    fl.power += (tgt - fl.power) * Math.min(1, dt * 18)
    if (fl.power < .05) fl.power = 0
    if (this.beamed && !this.lampOn) this.parts.unlit()
    R.light.nobeam =
      !(this.beamed =
        this.lampOn) /* it dims over a few pictures, and must not get into the bounced light again meanwhile */
    if (this.dead) this.dead.light(fl)
    if (fl.power && !this.dead) {
      const e = [fl.pos.x + R.O[0], fl.pos.y, fl.pos.z + R.O[2]]
      const [t, n] = w.ray(e, d, 12)
      this.wallT = n ? t : 9
      this.near = .3 + .7 * Math.min(1, Math.max(0, (t - .5) / 4)) /* the iris closes down on near things */
      R.bounce.i = n ? 5 * fl.power / 27 / (1 + t * .35) : 0
      R.bounce.p.set(e[0] - R.O[0] + d[0] * (t - .15), e[1] + d[1] * (t - .15), e[2] - R.O[2] + d[2] * (t - .15))
      if (n) R.bounce.n.set(...n)
    }
    // which vista, if any, needs remembering
    let v = null
    let near = 1e9
    let round = false
    for (const r of w.rooms.values()) {
      const q = r.room
      if (!q.open && !q.out || q.type === 'tram') continue
      const x = Math.max(r.lo[0] - P[0], 0, P[0] - r.hi[0])
      const z = Math.max(r.lo[2] - P[2], 0, P[2] - r.hi[2])
      const k = Math.hypot(x, z) + Math.abs(r.org[1] - P[1])
      if (q.out === 'all' && k < 14) round = true
      if (k < near && k < 30) {
        near = k
        v = q
      }
    }
    const lk = this.dead?.out?.k || (cur?.lock && (this.lock.u || this.lock.blow) ? cur.lock === 'z0' ? -1 : 1 : 0)
    {
      const q = lk && !v ? { cz: cur?.cz ?? 0, d: cur?.d ?? 1, open: lk < 0 ? 'z0' : 'z1' } : v
      if (q && !lk && round) {
        R.far.set(true, 0, 4000) /* bow and stern: the whole sky, and so far off that no hull is in it */
      } else if (q) {
        const s = lk || ((q.open || q.out) === 'z0' ? -1 : 1)
        R.far.set(true, lk ? 0 : s, s * 336 - (s < 0 ? q.cz : q.cz + q.d) * CELL)
      } else {
        R.far.set(false, R.far.hemi, R.far.off)
      }
    }
    // Nothing with a view in sight, and none close by: then the picture may be a few metres old, and nothing is painted
    // while it is
    {
      let out = near < 8 || !!lk
      if (!out) {
        for (const id of w.visible) {
          const q = w.rooms.get(id)?.room
          if (q && q.type !== 'tram' && (q.open || q.out)) {
            out = true
            break
          }
        }
      }
      R.far.rest = !out && !R.ride
    }
    this.trams.update(this.paused && !this.going ? 0 : dt)
    R.env.sky = [.0015, .002, .003]
    const pw = s.ship.power
    R.env.power = (.12 + .88 * Math.min(1, pw / 28)) * (this.lg?.dark ?? 1) *
      (this.dip > 0 && Math.sin(this.t * 17) > -.2 ? .4 : 1) *
      (pw < 22 && Math.sin(this.t * 3.1) * Math.sin(this.t * 7.7) > .72 ? .35 : 1)
    R.env.fog = this.dead?.out
      ? 0
      : cur?.type === 'arbor'
      ? .0022
      : .009 + (cur && coldRoom(cur) ? .03 : 0) + .016 * cn.grime * .4 + .011 * f.wet
    R.env.desat = this.dead?.m
      ? .25
      : clamp(1 - Math.min(s.health, s.warmth * 2, s.food * 4, s.water * 4) / 50, 0, 1) + (s.ship.air < 15 ? .3 : 0)
    R.env.fade = this.fade
    this.dive.update(dt, surf, bath > 0)
    // slow eyes: they open in the dark over many seconds and lose it quickly in the light. R.lum is measured from the
    // picture itself
    const lum = R.lum ?? .03
    const dark = clamp(1 - Math.log2(lum / .0012) / 4.6, 0, 1)
    const ease = (v, to, up, down) => v === undefined ? to : v + (to - v) * Math.min(1, dt * (to > v ? up : down))
    this.eye = ease(this.eye, dark, .22, 1.8)
    const glare = clamp(Math.log2(lum / .07) / 2.6, 0, 1)
    this.glare = ease(this.glare, glare, 1.4, .8)
    const dusk = this.ui.opts?.dusk ??
      .4 /* his own setting: 0 = eyes that never get used to the dark, and no light but what lamps give */
    R.env.exposure = (1.1 + this.eye * 2.6 * dusk) * (1 - .5 * this.glare)
    R.env.amb = (.0015 + this.eye * this.eye * .03) * dusk
    let hum = 0
    for (const l of R.lamps.slice(0, 4)) {
      hum = Math.max(hum, l.i * .03 / (1 + Math.max(0, l.k)))
    }
    A.update(dt, { hush: cur?.type === 'quiet', p: P, yaw: this.pl.yaw, hum: Math.min(.05, hum), wet: f.wet,
      power: pw / 100, aft: clamp(1 - P[0] / (SHIP.L * CELL), 0, 1) * (P[1] < DECK * 3 ? 1 : .6) })
    if (R.frame % 4 === 0) this.later.shift()?.()
    R.render(dt)
    this.lightInfo.draw(dt)
    if (this.drawing?.now) this.drawn()
  }
}
