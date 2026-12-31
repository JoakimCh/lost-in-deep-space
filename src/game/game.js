// Rules of the world: needs, ship systems, things to use, and the small signs that you may not be alone.
import { Impacts } from './impact.js'
import { Shards } from './shards.js'
import { Sheets } from './sheets.js'
import { Mesh } from '../lib/things.js'
import { SEED, OPT, HOME, seedOf, DECKS, DECK, CELL, field, setBay, secX, secZ } from '../ship/core.js'
import { startRoom, layout, doorsOf } from '../ship/layout.js'
import { target as ladder, drop } from './climb.js'
import { COND, nameOf, sectionName, coldRoom, floodAt, hisBay } from '../ship/plan.js'
import { Geo, MATERIAL } from '../ship/geo.js'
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
import { PLAN as SHIP, liftOn, line, basinParts } from '../ship/sections.js'
import { Grid } from './grid.js'
import { Dice, diceFor, chanceOf, numberOf, luckOf, seedPlay } from '../lib/chance.js'
import { after, tick, restart } from '../lib/clock.js'

const luck = luckOf('game')
// one save per ship
export const saveKey = () => 'erebos.save.1' + (SEED === seedOf(HOME) ? '' : '.' + (SEED >>> 0).toString(36))
const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value))
const NEED = { power: 'fuse', air: 'filter', water: 'gasket', heat: 'coil' }
const MACH = { power: 'Power regulator', air: 'Air scrubber', water: 'Water pump', heat: 'Heat exchanger' }
const SAVE = 27 // goes up when an old save no longer fits

const fresh = (start = nextStart()) => ({
  version: SAVE,
  start,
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
  rounds: {},
  gun: null,
  pos: null,
  yaw: 0,
  food: 68,
  water: 60,
  warmth: 72,
  rest: 80,
  health: 100,
  lamp: 100,
  ship: { power: 58, air: 66, water: 52, heat: 49 },
  inventory: { battery: 1, can: 1 },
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
// raise SAVE. fresh(0): this is asked before the ship is planned, and where to begin depends on the plan
export const loadSave = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey()))
    return saved?.version === SAVE && Object.keys(fresh(0)).every(name => name in saved) ? saved : null
  } catch {
    return null
  }
}

export class Game {
  constructor(renderer, screen, audio, trial) {
    // shapes that would hold up the picture in which they are first needed. Made one by one while the game loads, and
    // what is left after that
    this.renderer = renderer
    this.ui = screen
    screen.keep = () => {
      if (this.save && !this.save.asleep) this.store()
    }
    this.audio = audio
    this.trial = trial
    this.save = trial ? { ...fresh(), start: 0 } : loadSave() || fresh()
    restart()
    seedPlay(
      trial ? 0 : numberOf('journey', lives().count, this.save.played * 10)
    ) /* the same life goes on from the same place in the same way */
    setBay(this.save.start)
    this.world = new World(renderer, this.save)
    this.grid = new Grid(this)
    this.sheets = new Sheets(renderer, this.world)
    this.trams = new Trams(this)
    this.player = new Player(this.world)
    this.map = new ShipMap(this.save, this.player)
    this.mini = new MiniMap(this.map, () => this.openMap())
    screen.top.prepend(this.mini.element, this.mini.place)
    this.robots = new Robots(renderer, this.world, this.player, audio)
    this.robots.game = this
    this.air = new Air(renderer, this.world, this.player, audio)
    this.fauna = new Fauna(renderer, this.world, this.player, audio,
      Math.round([14, 26, 44, 44][renderer.tier.life] * Math.min(1.5, OPT.creatures)))
    this.cats = this.fauna.cats = new Cats(this)
    this.fauna.perch = new Perch(this)
    this.brood = new Brood(renderer, this.world, this.player, audio, this)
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
    this.arms = new Arms(renderer, this.world, this.player, audio, this)
    this.insects = new Insects(renderer, this.world, this.player, audio)
    this.steam = new Steam(this)
    this.react = new React(this)
    this.gore = new Gore(this)
    this.loader = new Loader(this)
    this.drips = new Drips(this)
    this.recycle = new Still(this)
    this.rain = new Rain(renderer, this.world, this.player, audio)
    this.acoustics = new Acoustics(this)
    this.shake = 0
    this.quakeT = 200
    this.lampOn = false
    this.fade = 1
    this.fadeTo = 1
    this.elapsed = 0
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
    this.later = [...['lean', 'pale', 'old'].map(roll => () => this.walkers.herd(roll)),
      ...COATS.map((coat, index) => () => this.cats.herd(index))]
    const save = this.save
    if (!save.pos) {
      const room = startRoom(save.start)
      save.pos = this.spot(room)
      save.yaw = room.width >= room.depth ? -1.57 : 3.14
      save.bed = [...save.pos]
    }
    this.player.pos = [...save.pos]
    this.player.yaw = save.yaw
    this.player.pitch = save.pitch || 0
    this.world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.placeItems(loaded)
        this.cranes.load(loaded)
        this.parlour.load(loaded)
        this.cinema.load(loaded)
        this.wicks.load(loaded)
        this.chalk.load(loaded)
        if (this.save.asleep && hisBay(loaded.room) && !this.tour?.on) this.layDown(loaded)
      } else if (event === 'unload') {
        this.cranes.unload(loaded)
        this.parlour.unload(loaded)
        this.cinema.unload(loaded)
        this.wicks.unload(loaded)
        this.chalk.unload(loaded)
        for (const item of loaded.items) this.dropMesh(item)
      } else if (event === 'origin') {
        for (const item of this.items.keys()) {
          this.items.get(item).position.set(item.worldPos[0] - renderer.origin[0], item.worldPos[1],
            item.worldPos[2] - renderer.origin[2])
        }
      }
    })
  }

  layDown(loaded) { // in front of the pod, looking out into the bay
    const save = this.save
    const use = loaded.uses.find(use => use.type === 'mypod')
    if (!use) return
    const inShip = out => out.map((v, i) => v + loaded.origin[i])
    const pos = inShip(use.out)
    const edge = inShip(use.way)
    this.player.pos = pos
    this.player.yaw = Math.atan2(pos[0] - edge[0], pos[2] - edge[2])
    save.bed = [...pos]
    save.pod = [...pos]
  }

  // From the start menu into the game. The tour behind the menu may have gone far: then it is dark until his own room
  // is there again
  async begin() {
    const there = !this.tour || this.tour.stop()
    if (!there) {
      this.fade = this.fadeTo = 1
      for (let i = 0; i < 400 && !this.world.rooms.has(this.world.current?.id); i++) {
        await new Promise(done => setTimeout(done, 25))
      }
    }
    this.tour = null
    this.paused = false
    this.fadeTo = 0
  }

  // The first lines. No camera move: it gets in the way when starting over often.
  waking(dt) {
    const save = this.save
    const wakingTime = this.wakingTime = (this.wakingTime || 0) + dt
    const line = (log, at, share) => {
      if (wakingTime > at && (this.wakingLine || 0) === log) {
        this.wakingLine = log + 1
        share()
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
        lives().count
          ? [
            'You have the feeling that you have been here before. That this is not the first time you wake up like this.',
            '“I have done this before.” You say it out loud. You do not know why.',
            'You know which way the lid opens before it moves. How do you know that?',
            'Again, you think. And then: what do you mean, again?'
          ][lives().count % 4]
          : 'Nobody woke you. Nobody is here to ask.',
        7
      )
      save.asleep = 0
      this.store()
    })
    line(3, 22, () => this.ui.say('It is too quiet. You would feel better with something in your hands.', 6))
  }

  spot(room) {
    return [(room.cx + (room.width === 1 ? .5 : 1)) * CELL, room.cy * DECK + .01,
      (room.cz + (room.depth === 1 ? .5 : 1)) * CELL]
  }

  store() {
    if (this.dead || this.trial || this.tour?.on) return
    const save = this.save
    save.pos = [...(this.sit?.back || this.player.pos)]
    save.yaw = this.player.yaw
    save.pitch = this.sit ? 0 : this.player.pitch
    try {
      localStorage.setItem(saveKey(), JSON.stringify(save))
    } catch {}
  }

  geo(kind, seed = 0) {
    if (kind === 'rounds') kind = 'r_' + this.arms.kind(seed)
    if (GUNS[kind]) {
      seed %= LOOK[kind].length
      if (this.geos[kind + seed]) return this.geos[kind + seed]
    }
    if (this.geos[kind]) return this.geos[kind]
    const geo = new Geo(new Dice(5))
    geo.solid = false
    if (this.pack.shape(kind, geo)) return this.geos[kind] = toGeometry(geo.finish())
    const panel = MATERIAL.PANEL
    const steel = MATERIAL.STEEL
    const worn = { rust: .35, grow: .2 }
    if (kind === 'crowbar') {
      geo.push().move(-.15, .016, 0).rotZ(-1.571)
      gunGeo(kind, geo)
      geo.pop()
    } else if (GUNS[kind]) {
      geo.push().move(0, .02, 0).rotZ(1.5)
      gunGeo(kind, geo, seed)
      geo.pop()
    } else if (kind === 'drum') {
      geo.push().move(-.17, .03, 0).rotZ(1.571)
      magGeo('mp7', geo, 0, 1)
      geo.pop()
    } else if (kind.startsWith('r_')) {
      geo.set(panel,
        { r_colt: [.8, .62, .34], r_beretta: [.5, .66, .75], r_mac: [.62, .7, .4], r_mp7: [.95, .9, .78] }[kind], worn)
        .box(0, .03, -.02, .13, .06, .075, .005)
      geo.set(steel, [2.4, 1.7, .7], { rust: 0, grow: 0 })
      for (let i = 0; i < 6; i++) {
        geo.cyl([-.045 + i * .018, .06, -.012], [-.045 + i * .018, .078, -.012], .006, .0045, 7)
      }
      geo.push().move(-.075, .0145, .055).rotZ(1.571)
      magGeo(kind.slice(2), geo)
      geo.pop()
    } /* a box of them, open, and one magazine in front of it */ else if (kind === 'fuse') {
      geo.set(MATERIAL.CERAMIC, [1, .9, .7], worn).cyl([-.05, .025, 0], [.05, .025, 0], .024).set(steel, [2.2, 1.5, .8],
        worn).cyl([-.075, .025, 0], [-.045, .025, 0], .027).cyl([.045, .025, 0], [.075, .025, 0], .027)
    } else if (kind === 'filter') {
      geo.set(panel, [.5, .8, .75], worn).cyl([0, 0, 0], [0, .03, 0], .085, .085, 20).cyl([0, .15, 0], [0, .18, 0],
        .085, .085, 20)
      geo.set(MATERIAL.FABRIC, [1.6, 1.5, 1.3], { grow: 0 })
      for (let i = 0; i < 20; i++) {
        const angle = i * .314
        geo.box(Math.cos(angle) * .065, .09, Math.sin(angle) * .065, .014, .12, .014, .003)
      }
    } else if (kind === 'gasket') {
      const points = []
      for (let i = 0; i <= 20; i++) {
        points.push([Math.cos(i * .314) * .08, .012, Math.sin(i * .314) * .08])
      }
      geo.set(MATERIAL.RUBBER, [4, 1, .7], worn).tube(points, .012, 7)
    } else if (kind === 'coil') {
      const points = []
      for (let i = 0; i <= 70; i++) {
        points.push([i * .0025 - .09, .035 + Math.cos(i * .7) * .028, Math.sin(i * .7) * .028])
      }
      geo.set(steel, [3.6, 1.6, .7], { rust: 0, grow: 0 }).tube(points, .005, 6)
    } else if (kind === 'can') {
      geo.set(steel, [2, 1.9, 1.7], worn).lathe(0, 0, 0, [[0, 0], [.036, 0], [.038, .005], [.036, .1], [.038, .106], [
        .034,
        .106
      ], [.033, .1], [0, .1]], 18).set(MATERIAL.PAPER, [1, .6, .35], { variant: 99, grow: .2 }).cyl([0, .015, 0], [0,
        .088, 0], .0372, .0372, 18, false)
    } else if (kind === 'bottle') {
      geo.set(MATERIAL.GLOW, [.05, .1, .11], { grow: 0 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.04, .02], [.04, .15], [
        .015,
        .19
      ], [.015, .21], [0, .21]], 16).set(panel, [.4, .6, .9], worn).cyl([0, .2, 0], [0, .225, 0], .018)
    } else if (kind === 'meds') {
      geo.set(panel, [1.7, 1.7, 1.6], worn).box(0, .05, 0, .24, .1, .16, .015).set(panel, [1.6, .2, .15], worn).box(0,
        .102, 0, .1, .006, .03, .002).box(0, .102, 0, .03, .006, .1, .002)
    } else if (kind === 'battery') {
      geo.set(panel, [.35, .36, .38], worn).box(0, .05, 0, .1, .1, .07, .008).set(panel, [1.8, 1.2, .2], worn).box(0,
        .05, 0, .102, .03, .072, .008).set(steel, [2.4, 1.6, .7], worn).cyl([-.025, .1, 0], [-.025, .115, 0], .01).cyl([
          .025,
          .1,
          0
        ], [.025, .115, 0], .01)
    } else if (kind === 'note') {
      geo.set(MATERIAL.PAPER, [1.3, 1.25, 1.1], { variant: 1, grow: 0, rust: 0 }).box(0, .003, 0, .17, .003, .22, .001)
        .box(.03, .006, .02, .17, .003, .22, .001)
    } else if (!['seeds', 'drum', 'tracker', 'crisp', 'choc', 'tape', 'booze', 'pills', 'seds', 'vits', 'clothes']
      .includes(kind))
    {
      geo.set(MATERIAL.CERAMIC, [2, 1.9, 1.7], { grow: 0 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [.04,
        .09], [
        .037,
        .092
      ], [.034, .06], [0, .058]], 18)
    }
    if (kind === 'seeds') {
      geo.set(MATERIAL.PAPER, [1.05, .98, .78], { rust: 0, grow: 0, variant: 99 }).box(0, .006, 0, .075, .01, .11, .002)
      geo.set(panel, [.35, .55, .25], { rust: 0, grow: 0 }).box(0, .0115, -.035, .062, .0012, .024, 0)
      for (let i = 0; i < 5; i++) {
        geo.set(MATERIAL.LEAF, [.5, .8, .3], { rust: 0, grow: 0 }).leaf([0, .013, .035], [Math.cos(i * .6 + .35), .05,
          -Math.sin(i * .6 + .35)], .032, .012, .05, 2, 0)
      }
    }
    if (kind === 'tracker') {
      geo.set(panel, [.3, .34, .3], { rust: .2, grow: 0 }).box(0, .03, .02, .1, .055, .17, .012).box(0, .045, -.09, .13,
        .07, .06, .014)
      geo.set(MATERIAL.LAMP, [.25, .9, .5], { rust: 0, grow: 0, variant: .5 }).box(0, .083, -.09, .1, .004, .042, .002)
      geo.set(MATERIAL.RUBBER, [.2, .2, .2], { rust: 0, grow: 0 }).cyl([0, .03, .1], [0, .03, .2], .02, .02, 12)
      geo.set(panel, [1.6, .9, .15], { rust: 0 }).box(0, .059, .03, .102, .004, .018, .001)
    }
    if (kind === 'booze') {
      const clean = { rust: 0, grow: 0 }
      geo.set(MATERIAL.CERAMIC, [.1, .16, .07], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.036, 0], [.039,
        .006], [.039, .15], [
        .034,
        .172
      ], [.016, .2], [.0135, .215], [.0135, .262], [.017, .264], [.017, .272], [0, .272]], 20).set(MATERIAL.PAPER, [1,
        .9, .66], { ...clean, variant: 99 }).cyl([0, .05, 0], [0, .125, 0], .0396, .0396, 20, false).set(
          MATERIAL.CERAMIC,
          [.6, .16, .1],
          {
            ...clean,
            variant: 2
          }
        ).cyl([0, .082, 0], [0, .094, 0], .0399, .0399, 20, false).set(MATERIAL.TIMBER, [1.2, .9, .6], clean).cyl([0,
          .262, 0], [
          0,
          .284,
          0
        ], .0118, .0125, 10)
    }
    // a strip of tablets
    if (kind === 'seds') {
      const clean = { rust: 0, grow: 0 }
      geo.set(MATERIAL.STEEL, [2, 2, 2], clean).box(0, .003, 0, .1, .003, .052, .002)
      geo.set(MATERIAL.CERAMIC, [.5, .68, .86], { ...clean, variant: 2 })
      for (let i = 0; i < 10; i++) {
        geo.blob(-.038 + (i % 5) * .019, .005, i < 5 ? -.012 : .012, .0066, .0045, .0066, 8, 0)
      }
    }
    if (kind === 'vits') {
      const clean = { rust: 0, grow: 0 }
      geo.set(MATERIAL.CERAMIC, [.24, .13, .05], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.027, 0], [.029,
        .003], [.029, .05], [
        .022,
        .064
      ], [0, .064]], 18).set(MATERIAL.CERAMIC, [.75, .62, .1], { ...clean, variant: 2 }).cyl([0, .062, 0], [0, .08, 0],
        .0235, .0235, 18).set(MATERIAL.PAPER, [1, .95, .7], { ...clean, variant: 99 }).cyl([0, .01, 0], [0, .042, 0],
          .0296, .0296, 18, false)
    }
    if (kind === 'pills') {
      const clean = { rust: 0, grow: 0 }
      geo.set(MATERIAL.CERAMIC, [.72, .3, .06], { ...clean, variant: 2 }).lathe(0, 0, 0, [[0, 0], [.022, 0], [.024,
        .003], [.024, .056], [
        .02,
        .062
      ], [0, .062]], 18).set(MATERIAL.CERAMIC, [.95, .94, .9], { ...clean, variant: 2 }).cyl([0, .06, 0], [0, .078, 0],
        .0245, .0235, 18).set(MATERIAL.PAPER, [1, 1, .96], { ...clean, variant: 99 }).cyl([0, .012, 0], [0, .046, 0],
          .0246, .0246, 18, false)
    }
    if (kind === 'clothes') {
      const clean = { rust: 0, grow: 0 }
      for (const [y, center, width] of [[.022, [.5, .6, .7], .3], [.062, [.85, .82, .74], .28], [.095, [.45, .3, .24],
        .2]])
      {
        geo.set(MATERIAL.FABRIC, center, clean).box(0, y, 0, width, .036, .22 - y * .3, .014)
      }
      for (let i = 0; i < geo.vertexCount * 2; i++) geo.uv[i] *= 3.5
    }
    if (kind === 'crisp') {
      const clean = { rust: 0, grow: 0 }
      geo.set(MATERIAL.PAPER, [1, .86, .55], { ...clean, variant: 99 }).box(0, .017, 0, .13, .034, .075, .004)
      geo.set(MATERIAL.CERAMIC, [.62, .14, .08], { ...clean, variant: 2 }).box(0, .017, 0, .132, .014, .077, .003)
      geo.set(MATERIAL.TIMBER, [1.5, 1.1, .7], clean).box(.068, .017, 0, .012, .024, .064, .002)
    }
    if (kind === 'choc') {
      const clean = { rust: 0, grow: 0 }
      geo.set(MATERIAL.PAPER, [.2, .3, .5], { ...clean, variant: 99 }).box(-.02, .005, 0, .1, .01, .062, .002)
      geo.set(MATERIAL.STEEL, [2.2, 2.1, 1.9], clean).box(.035, .0045, 0, .016, .009, .06, .002)
      geo.set(MATERIAL.CERAMIC, [.24, .13, .08], { ...clean, variant: 2 })
      for (const z of [-.02, 0, .02]) geo.box(.054, .0045, z, .02, .009, .0185, .002)
    }
    if (kind === 'tape') {
      geo.set(panel, [.16, .15, .15], { rust: 0, grow: .1 }).box(0, .007, 0, .1, .012, .064, .003)
      geo.set(MATERIAL.PAPER, [1.1, .75, .35], { variant: 1, grow: 0 }).box(0, .0135, -.008, .086, .001, .034, 0)
      geo.set(MATERIAL.CERAMIC, [1, .95, .85], { rust: 0, grow: 0 })
      for (const x of [-.021, .021]) {
        geo.cyl([x, .0125, -.008], [x, .0148, -.008], .0075, .0075, 10)
      }
      geo.set(panel, [.1, .1, .1], { rust: 0 }).box(0, .0135, .024, .05, .002, .012, .001)
    }
    return this.geos[GUNS[kind] ? kind + seed : kind] = toGeometry(geo.finish())
  }

  // Somebody uses the hideouts while you are away. Leave food and it is answered.
  denLater(room) {
    const save = this.save
    const den = save.dens[room.id]
    const use = room.uses.find(use => use.type === 'den')
    if (!den || !use) return
    if (!den.ready && save.hours - den.hour > 5) {
      den.ready = 1
      den.visits++
      den.gift = den.left
        ? ['fuse', 'meds', 'coil', 'filter', 'rounds', 'battery'][numberOf('vending', room.room.seed, den.visits) % 6]
        : null
      den.was = den.left
      den.left = 0
    }
    if (den.gift) {
      const key = room.id + ':g' + den.visits
      if (!save.taken[key] && !room.items.some(item => item.key === key)) {
        room.items.push({ kind: den.gift, key, room,
          worldPos: [use.worldPos[0], use.worldPos[1] - .065, use.worldPos[2]], seed: den.visits })
      }
    }
  }

  denEnter(id) {
    const save = this.save
    const den = save.dens[id]
    if (!den) {
      save.dens[id] = { hour: save.hours, visits: 0 }
      return
    }
    if (!den.ready) return
    den.ready = 0
    save.hints++
    this.ui.say(
      den.was
        ? 'The can is gone, licked clean and stacked with the others. Something has been put in its place.'
        : ['The bedding has been folded since you were here.', 'There is one drawing more than last time.',
          'The candle is new. It is already lit.',
          'Everything is where it was, except that the crate now stands an arm’s length closer to the door.'][
            (den.visits - 1) % 4
          ],
      9
    )
  }

  sump(u) {
    const save = this.save
    const world = this.world
    const sec = basinParts()[0]
    const name = 'the deck below'
    const level = world.depth(sec)
    const have = save.inventory.gasket > 0
    return { label: 'Bilge pump', sub: level < .03
      ? 'The sump is empty'
      : !world.powered(u.room.id)
      ? 'There is no power in here'
      : have
      ? `Fit a gasket and drain ${name}`
      : 'The shaft seal is gone. Needs a gasket', act: () => {
        if (level < .03) return this.ui.say('It turns over once, dry, and stops itself.')
        if (!world.powered(u.room.id)) {
          this.audio.clunk(u.worldPos)
          return this.ui.say(
            'The switch goes over and nothing happens. There is no power in here.\nSomewhere between this room and the reactor something has given up.',
            7
          )
        }
        if (!have) {
          this.audio.clunk(u.worldPos)
          return this.ui.say('The motor is willing. The seal is a ring of crumbs. A gasket would do it.')
        }
        if (save.ship.power < 10) {
          return this.ui.say('The motor hums and does not turn. The ring main is too weak.')
        }
        const all = world.joined(sec)
        save.inventory.gasket--
        world.pour(all, 0)
        save.ship.power = clamp(save.ship.power - 3)
        save.ship.water = clamp(save.ship.water + 22)
        this.audio.pump(u.worldPos)
        this.shake = Math.max(this.shake, .5)
        this.ui.say(
          `The pump coughs, catches, and settles. The water in ${name} begins to go down.\nWhat sank here will be lying on the floor.`,
          10
        )
        this.store()
      } }
  }

  // watertight doors in the bilges: the lamp tells the truth, and what you open runs together
  watertight(origin) {
    const world = this.world
    const sec = secOf(world.current.id)
    const side = origin.sides.find(side => side !== sec) || sec
    const depthHere = world.depth(sec)
    const depthThere = world.depth(side)
    const open = origin.target > .5
    const zone = origin.sides.every(side => floodAt(...side.split(',').map(Number)))
    return { label: 'Watertight door', sub: open
      ? 'Turn the wheel and close it'
      : depthThere > .03
      ? 'Red lamp. There is water behind it'
      : 'Green lamp. Dry on the other side', act: () => {
        if (origin.opening !== origin.target) return
        if (!open && !zone && Math.max(depthHere, depthThere) > .03) {
          this.audio.clunk(origin.pos)
          return this.ui.say(
            'The wheel stops after a quarter turn. INTERLOCK: WATER.\nThe dry side of the ship keeps itself dry. There has to be a way down from above.',
            9
          )
        }
        world.toggle(origin)
        this.audio.clunk(origin.pos)
        this.audio.door(origin.pos)
        if (open) {
          return this.ui.say('It shuts itself, as it did the first time. What water there is stays where it is.', 5)
        }
        const distance = world.mix(sec)
        if (distance > .02) {
          this.audio.rush(origin.pos, Math.min(26, distance / .035))
          this.shake = Math.max(this.shake, .6)
          this.ui.say(
            depthThere > depthHere
              ? 'The seal cracks, and the water comes through at your knees.'
              : 'The seal cracks. The water around you begins to pull towards the door.',
            7
          )
        }
        this.store()
      } }
  }

  placeItems(room, only) {
    if (room.room.den && !only) this.denLater(room)
    for (const item of only || room.items) {
      this.world.soon(room, () => {
        if (this.save.taken[item.key] || this.items.has(item) || !room.items.includes(item)) return
        const origin = this.renderer.origin
        const mesh = item.kind === 'bobble'
          ? this.record.place(item)
          : new Mesh(this.geo(item.kind, item.seed), this.renderer.surface)
        if (!mesh) return
        mesh.position.set(item.worldPos[0] - origin[0], item.worldPos[1], item.worldPos[2] - origin[2])
        mesh.rotation.y = item.lay?.y ?? item.seed % 6
        if (item.lay?.z) mesh.scale.setScalar(item.lay.z)
        this.renderer.scene.add(mesh)
        this.items.set(item, mesh)
      })
    }
  }

  // two in three can be brought round with the crowbar
  deadTap(u) {
    const chance = chanceOf('found', u.room.room.seed, Math.round(u.pos[0] * 9), Math.round(u.pos[2] * 9))
    return chance < .34 && !(chance < .2 && (this.save.thump?.[u.room.id + ':' + u.number] || 0) > 1 + chance * 20)
  }

  drop(room, kind, pos, number) {
    const item = { kind, number, pos: pos.map((v, i) => v - room.origin[i]), worldPos: [...pos],
      seed: numberOf('dropped', number) % 1e6, room, key: room.id + ':' + number }
    if (this.save.taken[item.key]) return
    room.items.push(item)
    const mesh = new Mesh(this.geo(kind), this.renderer.surface)
    mesh.position.set(pos[0] - this.renderer.origin[0], pos[1], pos[2] - this.renderer.origin[2])
    mesh.rotation.y = item.seed % 6
    this.renderer.scene.add(mesh)
    this.items.set(item, mesh)
  }

  dropMesh(item) {
    const mesh = this.items.get(item)
    if (mesh) {
      this.renderer.scene.remove(mesh)
      this.items.delete(item)
      this.record.gone(item)
    }
  }

  beamHits(spot) {
    if (!this.lampOn) return false
    const pos = this.player.pos
    const dir = this.player.dir()
    const v = [spot[0] - pos[0], spot[1] - pos[1] - 1.5, spot[2] - pos[2]]
    const distance = Math.hypot(...v)
    return (v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) / distance > .93
  }

  // ---- looking at things
  find() {
    if (this.player.rung) return { label: 'Let go', act: () => drop(this.player) }
    if (this.sit?.use?.what === 'tread') return null
    if (this.stream.on) return this.stream.button
    if (this.sit?.scope) {
      return { label: 'Step back', act: () => {
        this.player.pos = this.sit.back
        this.sit = null
        this.unscope()
      } }
    }
    if (this.sit?.booth) {
      return this.sit.shot && this.sit.shot < 6 ? null : { label: 'Get up', act: () => {
        this.player.pos = this.sit.back
        this.sit = null
      } }
    }
    if (this.sit?.hide) {
      return this.sit.time < .8 ? null : { label: 'Come out', act: () => this.hideouts.out() }
    }
    if (this.sit) {
      return this.sit.time < .6 || this.drawing
        ? null
        : { label: this.sit.count ? 'Draw it again' : 'Draw what you see',
          sub: this.sit.count ? '' : 'Look around first. Walk to get up', act: () => this.draw() }
    }
    const pos = this.player.pos
    const from = [pos[0], pos[1] + this.player.height, pos[2]]
    const dir = this.player.dir()
    let best = null
    let bestScore = 1e9
    const [wall] = this.world.ray(from, dir, 3)
    const see = (worldPos, radius, rad, make) => {
      const v = [worldPos[0] - from[0], worldPos[1] - from[1], worldPos[2] - from[2]]
      const distance = Math.hypot(...v)
      const title = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
      if (title < 0 || distance > radius || distance > wall + 1.1) return
      const off = Math.sqrt(Math.max(0, distance * distance - title * title))
      if (off > rad) return
      const score = off / rad + distance * .25
      if (score < bestScore) {
        bestScore = score
        best = make()
      }
    }
    for (const rat of this.fauna.rats.list) {
      see([rat.pos[0], rat.pos[1] + .05, rat.pos[2]], 2, .3,
        () => ({ label: 'Catch the rat', sub: this.player.crouch ? '' : 'Crouch for a better chance', act: () =>
          this.catchRat(rat) }))
    }
    this.cats.see(see)
    this.body.see(see)
    for (const animal of this.brood.live) {
      if (animal.state !== 'dead') {
        see([animal.pos[0], animal.pos[1] + animal.size * .35, animal.pos[2]], animal.big ? 2.1 : 1.8,
          animal.big ? .8 : .5, () => ({ label: 'Kick it', sub: animal.big ? 'It will not care much' : '', act: () =>
            this.kick(animal) }))
      }
    }
    for (const animal of this.brood.eggs.list) {
      see([animal.pos[0], animal.pos[1] + .2, animal.pos[2]], 2, .3,
        () => ({ label: 'Crush the egg', sub: 'It is warm', act: () => {
          this.brood.pop(animal)
          this.brood.hear(animal.pos, 9)
        } }))
    }
    for (const robot of this.robots.crew) {
      see([robot.pos[0], robot.pos[1] + (robot.kind === 'water' ? .7 : .22), robot.pos[2]], 2.2, .4, () =>
        this.bot(robot))
    }
    for (const robot of this.robots.weld.seen) see(robot.pos, 2.2, .3, () => this.bot(robot))
    this.weavers.see(see)
    this.parts.see(see)
    this.panes.see(see, from, dir)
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
      for (const print of this.prints.list) {
        if (print.mesh.visible) {
          see(print.worldPos, 3.1, .3, () => ({ label: 'Wet footprints', act: () =>
            this.ui.say(this.prints.look(), 7) }))
        }
      }
    }
    for (const item of this.items.keys()) {
      if (!this.parts.shut(item)) {
        if (!item.room.wet || item.worldPos[1] > item.room.origin[1] + this.world.level(item.room)) {
          see(item.worldPos, 2.1, .28, () =>
            item.kind === 'bobble'
              ? { ...this.record.target(item), act: () => this.take(item) }
              : item.kind === 'note' || item.kind === 'mug'
              ? { label: item.kind === 'note' ? 'Read the page' : 'Touch the mug', act: () => this.take(item) }
              : this.pack.offer(item))
        }
      }
    }
    for (const loaded of this.world.collidersNear(pos)) {
      for (const use of loaded.uses) {
        if (use.type === 'search' && this.deeds.spent(use) ||
          use.out && (pos[0] - use.worldPos[0]) * use.out[0] + (pos[2] - use.worldPos[2]) * use.out[2] < 0)
        {
          continue
        } /* only from the side it faces */ else if (use.type !== 'ladder') {
          use.type !== 'sump' && loaded.wet && use.worldPos[1] < loaded.origin[1] + this.world.level(loaded) ||
            see(
              use.rim
                ? (length => [use.worldPos[0] + (pos[0] - use.worldPos[0]) / length * use.rim, use.worldPos[1],
                  use.worldPos[2] + (pos[2] - use.worldPos[2]) / length * use.rim])(
                    Math.hypot(pos[0] - use.worldPos[0], pos[2] - use.worldPos[2]) || 1
                  ) /* a big round thing: the side he stands on */
                : use.worldPos,
              2.2,
              .6,
              () => this.useOf(use)
            )
        } else {
          const spot = ladder(this, use)
          if (spot) {
            see([use.worldPos[0],
              Math.max(use.worldPos[1] - 1, Math.min(use.worldPos[1] + (use.up ? 2.8 : .6), from[1] + dir[1])),
              use.worldPos[2]], 2, .75, () => spot)
          }
        }
      }
    }
    for (const door of this.world.doors.values()) {
      if (door.kind === 'fan') {
        if (!door.dead) {
          see([door.pos[0], door.pos[1] + door.height / 2, door.pos[2]], door.big ? 2.9 : 2.4, .6, () => ({
            label: door.target ? 'Let it run' : 'Stop the fan',
            sub: door.target
              ? door.big ? 'Crouch, and step between the blades' : 'It swings back and starts'
              : door.big
              ? 'It starts by itself when nobody is near'
              : 'It swings aside when it has stopped',
            act: () => {
              this.world.toggle(door)
              this.audio.clunk(door.pos)
              this.audio.tone(door.pos, .05, 3, door.target ? 74 : 30, door.target ? 26 : 74, 'triangle', .1, .8)
            }
          }))
        }
      } else if (door.leaf) {
        const shift = door.opening < .5 ? 0 : -(door.width / 2 + .1)
        const worldPos = [door.pos[0] + (door.axis === 'z' ? shift : 0),
          door.pos[1] + (door.kind === 'vent' ? .6 : 1.2), door.pos[2] + (door.axis === 'x' ? shift : 0)]
        see(worldPos, 2.4, door.opening < .5 ? .85 : .45, () =>
          door.lock
            ? this.watertight(door)
            : door.tram && this.trams.busy
            ? { label: 'Tram door', sub: 'Not while it is moving', act: () => this.audio.clunk(door.pos) }
            : this.liftRide && (door.roomA?.type === 'lift' || door.roomB?.type === 'lift')
            ? { label: 'Lift gate', sub: 'Not while it is moving', act: () => this.audio.clunk(door.pos) }
            : door.kind === 'stuck'
            ? { label: 'Jammed door', sub: 'There is room to squeeze through', act: () => this.audio.clunk(door.pos) }
            : this.world.locked(door)
            ? {
              label: 'Dead door',
              sub: this.save.rounds.crowbar
                ? 'Force it with the crowbar'
                : this.save.inventory.battery > 0
                ? 'Fit a battery cell to the motor'
                : 'No power. A battery cell or a crowbar would move it',
              act: () => {
                if (this.save.rounds.crowbar) return this.pry(door)
                if (!(this.save.inventory.battery > 0)) {
                  this.audio.clunk(door.pos)
                  return this.ui.say('It does not give. Nothing has moved it in a very long time.')
                }
                this.save.inventory.battery--
                this.save.doors[door.key] = 0
                this.world.toggle(door)
                this.audio.beep(420)
                this.audio.door(door.pos)
                this.ui.say(
                  'The motor turns over once, thinks about it, and pulls. The air that comes out is a hundred years old.',
                  7
                )
              }
            }
            : {
              label: (door.target > .5 ? 'Close ' : 'Open ') + (door.kind === 'vent' ? 'hatch' : 'door'),
              sub: door.kind === 'vent'
                ? this.player.crouch ? 'It goes through to the other side' : 'Crouch to crawl through'
                : '',
              act: () => {
                if (this.save.ship.power < 3 && luck.chance(.5)) {
                  this.audio.clunk(door.pos)
                  return this.ui.say('The motor whines and gives up. Try again.')
                }
                this.world.toggle(door)
                this.audio.door(door.pos)
                if (door.target > .5) {
                  this.trail.push(door)
                  if (this.trail.length > 12) this.trail.shift()
                }
              }
            })
      }
    }
    return this.fishing.on
      ? this.fishing.target(from, dir)
      : best || this.body.here() || this.chalk.target(wall, dir) || this.fishing.target(from, dir)
  }

  pry(origin) { // three heaves, and the whole section hears each of them
    if (this.elapsed < (this.pryT || 0)) return
    this.pryT = this.elapsed + .75
    const pried = origin.pried = (origin.pried || 0) + 1
    const audio = this.audio
    audio.clang(origin.pos, .55, .6)
    audio.creak(origin.pos)
    this.shake = Math.max(this.shake, .35)
    this.brood.hear(this.player.pos, 18)
    this.weavers.hear(this.player.pos, 18)
    if (pried < 3) {
      return this.ui.say(
        pried === 1
          ? 'You get the claw into the gap and lean on it. A finger’s width.'
          : 'It groans, and gives a little more.',
        4
      )
    }
    this.save.doors[origin.key] = 0
    this.world.toggle(origin)
    audio.door(origin.pos)
    this.ui.say('Something in the frame snaps, and the door lets go.', 6)
    this.store()
  }

  tally(what, count = 1) {
    const tally = this.save.tally ||= {}
    return tally[what] = (tally[what] || 0) + count
  }

  give(kind, count = 1) {
    if (kind === 'rounds') {
      const seed = luck.random() * 1e6 | 0
      kind = this.arms.kind(seed)
      count = this.arms.some(kind, seed)
      kind = 'r_' + kind
    }
    if (kind.startsWith('r_')) after(() => this.arms.hud(), 0)
    if (!this.pack.fits(this.pack.one(kind) * count) && this.pack.spill(kind, count)) return
    this.save.inventory[kind] = (this.save.inventory[kind] || 0) + count
    if (!this.save.felt.heavy) this.pack.told()
  }

  // How a weapon is used, told once: with the first crowbar, and with the first gun
  how(gun) {
    const bar = gun === 'crowbar'
    if (this.ui.touch) {
      return bar
        ? 'Tap the weapon button to take it out or put it away. Keep one finger on the right side to look, and tap with a second finger to swing.'
        : 'Tap the weapon button to draw it or change weapon, hold it to aim. Keep one finger on the right side to look, and press with a second finger to shoot. It loads by itself.'
    }
    return bar ? 'Q takes it out, click to swing.' : 'Q draws it, click to shoot, right click to aim, R to load.'
  }

  take(item) {
    const save = this.save
    if (item.kind === 'bobble') {
      this.record.take(item)
      save.taken[item.key] = 1
      this.dropMesh(item)
      this.audio.pick()
      return
    }
    if (item.kind === 'mug') {
      this.audio.pick()
      save.hints++
      return this.ui.say('The mug is still warm.', 7)
    }
    if (item.kind === 'crowbar' && save.rounds.crowbar) {
      return this.ui.say('You already carry one. You leave it for the next one.')
    }
    if (this.pack.take(item)) return
    save.taken[item.key] = 1
    this.dropMesh(item)
    this.audio.pick()
    if (item.kind === 'crowbar') {
      this.arms.gain('crowbar')
      return this.ui.say(
        `A crowbar. The red paint is worn off where somebody held it. It opens what is stuck, and breaks what is not.\n${
          this.how('crowbar')
        }`,
        13
      )
    }
    if (item.kind === 'drum') {
      this.give('drum')
      this.arms.hud()
      return this.ui.say(
        `A drum, wound up like a clock, fifty rounds in it. It is good for one time.\n${
          save.rounds.mp7 === undefined
            ? 'It fits a submachine gun. You will have to find that yourself.'
            : 'It goes into the submachine gun the next time you load.'
        }`,
        9
      )
    }
    if (item.kind === 'tracker') return this.tracker.found()
    if (item.kind === 'seeds') {
      const kind = KINDS[item.seed % KINDS.length]
      const first = !save.seeds
      ;(save.seeds ||= {})[kind] = (save.seeds[kind] || 0) + 2
      return this.ui.say(
        `A paper packet. ${SEEDS[kind].name}. Something still rattles in it.${
          first ? '\nIt would need a box of earth, some water and a lamp. The garden rooms have all three.' : ''
        }`,
        first ? 9 : 5
      )
    }
    if (item.kind === 'tape') return this.gotTape(item)
    if (item.kind === 'note') {
      const game = item.seed >= PAGE && page(save, { id: item.key }, item.seed - PAGE)
      if (game) {
        const { end, ...log } = game
        save.notes.push(log)
        return this.ui.say(`“${log.text}”\n${log.who}, ${log.job}, year ${log.year}\n${end}`, 16)
      }
      const { number, ...log } = note(item.seed, save.read ||= [], item.room?.room.type)
      save.read.push(number)
      save.notes.push(log)
      return this.ui.say(`“${log.text}”\n${log.who}, year ${log.year}`, 13)
    }
    if (GUNS[item.kind]) {
      const first = !this.arms.owned().some(roll => !GUNS[roll].melee)
      const isNew = this.arms.gain(item.kind, item.seed)
      return this.ui.say(
        isNew
          ? `${GUNS[item.kind].name}. ${
            item.kind === 'colt' ? 'It has been oiled. Recently.' : 'Heavier than you remember.'
          } Everything will hear it.${
            this.pack.swapped ? ` The ${GUNS[this.pack.swapped].name.toLowerCase()} stays here.` : ''
          }${first ? '\n' + this.how(item.kind) : ''}`
          : 'You already carry one. You take the magazine.',
        isNew && first ? 14 : 8
      )
    }
    if (item.kind === 'rounds') {
      const kind = this.arms.kind(item.seed)
      const log = this.arms.some(kind, item.seed)
      this.give('r_' + kind, log)
      return this.ui.say(
        `${log} rounds for the ${GUNS[kind].name.toLowerCase()}.${
          save.rounds[kind] === undefined
            ? ' You do not have one. A loading machine could make something else of them.'
            : ''
        }`
      )
    }
    this.give(item.kind)
    this.ui.say(`${ITEMS[item.kind][0]}. ${ITEMS[item.kind][1]}.`)
  }

  hurt(damage, from, who) {
    const save = this.save
    if (save.safe || this.dead) return
    this.death.struck(who)
    if (who === 'weaver') this.body.bitten()
    save.health = clamp(save.health - damage)
    this.ui.hurt()
    this.shake = Math.max(this.shake, damage > 15 ? .9 : .4)
    const pos = this.player.pos
    const distance = Math.hypot(pos[0] - from[0], pos[2] - from[2]) || 1
    this.player.velocity[0] += (pos[0] - from[0]) / distance * damage * .16
    this.player.velocity[2] += (pos[2] - from[2]) / distance * damage * .16
    if (save.health < 30 && !this.low) {
      this.low = 1
      this.ui.say('Your sleeve is wet. A med kit would help.', 5)
    }
  }

  kick(rat) {
    if (this.kickWait > 0) return
    this.kickWait = .7
    this.audio.thud(rat.pos)
    this.shake = Math.max(this.shake, .15)
    this.brood.hurt(rat, rat.big ? 5 : 14, this.player.pos)
  }

  // ---- a hull that still moves
  watch(dt) {
    if ((this.quakeT -= dt) < 0) {
      this.quakeT = 260 + luck.random() * 420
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
    this.kickWait = Math.max(0, (this.kickWait || 0) - dt)
  }

  catchRat(rat) {
    const ok = luck.chance(this.player.crouch ? .8 : .33)
    this.audio.squeak(rat.pos)
    if (ok) {
      this.fauna.rats.list = this.fauna.rats.list.filter(x => x !== rat)
      this.give('rat')
      this.ui.say(
        luck.pick(['You are quick. It is over at once.', 'Got it. Your hands have learned this.',
          'A thin one. It will do.'])
      )
    } else {
      rat.state = 'flee'
      rat.target = rat.home
      this.ui.say('Too fast.', 2)
    }
  }

  // ---- the telescopes at the lookouts: a round picture, a slow hand, and a view that comes into focus. Any step
  // leaves
  peer(use) {
    const save = this.save
    const player = this.player
    const otherScope = save.felt.scope = (save.felt.scope || 0) + 1
    const innerScope = use.room.room.open === 'z0' ? -1 : 1
    this.sit = { use, back: [...player.pos], time: 0, health: save.health, count: 0, scope: innerScope,
      height: player.height }
    player.velocity = [0, 0, 0]
    player.moving = 0
    player.stepped = null
    player.yaw = use.face
    player.pitch = -.03
    player.fine = .22
    document.body.classList.add('scope')
    this.audio.clunk(use.worldPos)
    const scope = LOOKS.scope
    this.ui.say(scope[(otherScope - 1) % scope.length] + (otherScope < 3 ? ' Walk to step back.' : ''), 6)
  }

  scoping() { // after the camera is placed: out past the railing, and narrow
    const sit = this.sit
    const renderer = this.renderer
    const camera = renderer.camera
    const scope = sit.scope
    const aspect = camera.aspect
    const player = this.player
    const out = scope > 0 ? Math.PI : 0
    const off = Math.atan2(Math.sin(player.yaw - out), Math.cos(player.yaw - out))
    player.yaw = out + clamp(off, -1.05, 1.05)
    player.pitch = clamp(player.pitch, -.9, .9)
    const half = Math.tan(.145)
    camera.position.set(sit.use.worldPos[0] - renderer.origin[0], sit.use.worldPos[1] + .3,
      sit.use.worldPos[2] - renderer.origin[2] + scope * 2.4)
    camera.rotation.set(player.pitch + Math.sin(this.elapsed * .7) * .0012,
      player.yaw + Math.sin(this.elapsed * .43) * .0015, 0, 'YXZ')
    camera.fov = Math.atan(half * Math.max(1, 1 / aspect)) * 360 / Math.PI
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    renderer.far.aim = { dir: player.dir(), half }
  }

  unscope() {
    this.renderer.far.aim = null
    this.player.fine = 0
    document.body.classList.remove('scope')
    this.renderer.resize()
  }

  read(u) { // a different one every time, until there are none left
    const save = this.save
    const books = save.books ||= []
    const left = BOOKS.map((book, i) => i).filter(i => !books.includes(i))
    const i = left.length
      ? left[numberOf('book', u.room.room.seed, u.number, books.length) % left.length]
      : luck.pick(books)
    const [title, by, x] = BOOKS[i]
    if (left.length) books.push(i)
    this.audio.noise(null, .1, .35, 1800, .7, 'bandpass', .3, .08, 900)
    save.rest = clamp(save.rest + 1)
    this.ui.say(
      `${title}, ${by}\n${x}${
        left.length === 1 ? '\nYou have read them all now. You begin to know the hands that wrote them.' : ''
      }`,
      9 + x.length / 26
    )
  }

  // ---- sitting down, and the sketchbook
  sitDown(use) {
    const save = this.save
    const roll = 'look_' + use.what
    const look = LOOKS[use.what] || ['']
    const log = save.felt[roll] = (save.felt[roll] || 0) + 1
    const player = this.player
    this.sit = { use, back: [...player.pos], time: 0, health: save.health, count: 0 }
    player.pos = [use.worldPos[0], use.worldPos[1] - .6, use.worldPos[2]]
    player.velocity = [0, 0, 0]
    player.moving = 0
    player.stepped = null
    if (use.face !== undefined) {
      player.yaw = use.face
      player.pitch = use.what === 'domeseat' ? .74 : 0
    }
    this.audio.noise(null, .1, .3, 420, .8, 'lowpass', .3, .05)
    this.ui.say(look[(log - 1) % look.length], 7)
  }

  sitting(dt, inp) { // looking is free; any step stands him up where he came from
    if (this.sit.use.what === 'tread') return this.tread(dt, inp)
    const sit = this.sit
    const player = this.player
    const save = this.save
    sit.time += dt
    if (sit.booth) this.booth.tick(sit)
    player.moving = 0
    player.stepped = null
    if (!sit.scope) player.height += ((sit.eye || 1.13) - player.height) * Math.min(1, dt * 5)
    if (sit.use.what === 'swing') {
      player.pos[2] = sit.use.worldPos[2] +
        Math.sin(sit.time * 2.3) * .16 * Math.min(1, sit.time) * Math.exp(-sit.time * .025)
    }
    if (!sit.scope && !sit.hide) save.rest = clamp(save.rest + dt / 150 * 8)
    if (this.drawing) {
      this.scribble(dt)
      if (save.health > sit.health - 1) return
    }
    if (sit.time > .5 && Math.hypot(inp.x, inp.y) > .35 || save.health < sit.health - 1) {
      player.pos = sit.back
      this.sit = this.drawing = null
      if (sit.hide) {
        player.height = .9
        this.hideouts.done()
      }
      if (sit.scope) this.unscope()
    }
  }

  tread(dt, inp) { // forward: he runs, and stays where he is. Back or to the side: he steps off
    const sit = this.sit
    const player = this.player
    const save = this.save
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
      this.audio.step('x')
      this.audio.noise(null, .05, .2, 190, 1, 'lowpass', .2, .03)
    }
    save.food = clamp(save.food - moving * dt * .02)
    save.water = clamp(save.water - moving * dt * .03)
    save.warmth = clamp(save.warmth + moving * dt * .05)
    for (const [amount, title] of [[50, 'Fifty metres. The wall is as far away as when you started.'], [200,
      'Two hundred. You have found the rhythm. For a while you are only feet and breath.'], [500,
      'Five hundred metres. The ship is running too, under you, a good deal faster. You are both getting nowhere you can see.'],
      [1000, 'One kilometre. You raise your arms. In the empty room it does not feel silly at all.']])
    {
      if (before < amount && walked >= amount) this.ui.say(title, 7)
    }
    if (sit.time > .4 && (inp.y < -.35 || Math.abs(inp.x) > .6 && inp.y < .3) || save.health < sit.health - 1) {
      player.pos = sit.back
      player.moving = 0
      this.sit = null
      const ran = save.felt.ran || 0
      if (walked > 5) {
        save.felt.ran = Math.max(ran, walked)
        this.ui.say(
          walked > ran && ran
            ? `${Math.round(walked)} metres. Further than last time.`
            : `${Math.round(walked)} metres.`,
          4
        )
      }
    }
  }

  draw() {
    this.drawing = { time: 0, strokes: 0 }
    this.player.moving = 0
  }

  scribble(dt) {
    const drawing = this.drawing
    const audio = this.audio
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

  async drawn() { // right after the picture has been rendered
    const save = this.save
    const seat = this.sit
    const room = seat.use.room.room
    const sec = secOf(room.id).split(',').map(Number)
    const drawing = this.drawing
    drawing.now = 0
    drawing.time = -9
    const img = await pencil(this.renderer).catch(error => console.warn('no drawing', error))
    if (this.drawing === drawing) this.drawing = null
    if (!img) return this.ui.say('The pencil breaks. Another time.')
    const at = `${nameOf(room) ? cap(nameOf(room)) : 'A quiet place'}. ${cap(sectionName(...sec))}, deck ${room.cy}`
    const first = !book().length
    seat.count++
    save.hours += .4
    const log = keep({ id: room.id + ':' + seat.use.number, img, at, day: 1 + Math.floor(save.hours / 24) })
    this.ui.page(img, at)
    this.ui.say(
      first
        ? 'You find that you can still do this. The drawing goes in the notebook.'
        : ['You draw for a long while. The lines come easier than last time.',
          'It is not quite right. It is not wrong either.', 'When you look up, some time has passed.'][log % 3],
      7
    )
  }

  // ---- growing things
  plot(u) {
    const save = this.save
    const plots = save.plots ||= {}
    const key = keyOf(u)
    const plot = u.wild ? 1 : plots[key]
    const say = (text, seconds = 6) => this.ui.say(text, seconds)
    const have = KINDS.filter(kind => save.seeds?.[kind] > 0)
    if (!plot) {
      const put = kind => {
        save.seeds[kind]--
        plots[key] = { kind, height: 0, time: save.hours, watered: save.hours, visited: save.hours, count: 0 }
        this.audio.pick()
        say(
          `You press the seeds in with one finger, and water them. ${
            SEEDS[kind].name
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
        act: () => {
          if (!have.length) return say('You crumble some of it between your fingers. It would do.')
          if (have.length === 1) return put(have[0])
          const box = document.createElement('div')
          let pick
          box.className = 'row'
          this.freeze()
          for (const spot of have) {
            const element = document.createElement('button')
            element.className = 'btn'
            element.textContent = `${SEEDS[spot].name} × ${save.seeds[spot]}`
            element.onclick = () => {
              pick = spot
              this.ui.close()
            }
            box.append(element)
          }
          this.ui.panel('What goes in?', box, () => {
            this.resume()
            if (pick) put(pick)
          })
        }
      }
    }
    if (u.wild) {
      const plant = wild(u, save)
      const seed = SEEDS[plant.kind]
      const thisStage = stage(tend(plant, save.hours))
      return thisStage < 4
        ? { label: seed.name, sub: `Growing wild. ${STAGE[thisStage][0].toUpperCase() + STAGE[thisStage].slice(1)}`,
          act: () =>
            say(luck.pick(['Not yet. It does not know you are hungry.', 'Still green. Come back in a day or so.']), 4) }
        : {
          label: seed.ripe,
          sub: 'Growing wild',
          act: () => {
            plots[key] = plant
            say(
              ['Nobody planted these for you. You say thank you anyway.',
                'It has been seeding itself in here for a hundred years, waiting for a customer.',
                'You wipe the first one on your sleeve. The sleeve was dirtier.',
                'You leave the roots alone. It will be back.'][this.tally('picked') % 4],
              6
            )
            this.give(plant.kind, seed.count)
            this.audio.pick()
            plant.height = seed.height * (seed.again || .05)
            plant.watered = plant.time = save.hours
            this.store()
          }
        }
    }
    tend(plot, save.hours)
    const seed = SEEDS[plot.kind]
    const thisStage = stage(plot)
    const dry = save.hours - plot.watered > MOIST * .6
    if (this.player.crouch) {
      return { label: 'Dig it up', sub: `${seed.name}, ${STAGE[thisStage]}`, act: () => {
        delete plots[key]
        this.audio.pick()
        say('You turn it under. The box is ready for something else.')
      } }
    }
    if (plot.else) {
      return {
        label: seed.name,
        sub: 'The earth is wet',
        act: () => {
          plot.else = 0
          save.hints++
          say(
            ['The earth is dark and wet. You have not been here since it should have dried.',
              'Somebody has watered it again. There are drops on the leaves.',
              'Wet, and turned a quarter round, so that it grows straight.'][
                (save.felt.water = (save.felt.water || 0) + 1) % 3
                  ? (save.felt.water - 1) % 3
                  : 2
              ],
            8
          )
        }
      }
    }
    if (thisStage === 4 && (seed.count || !dry)) {
      return { label: seed.ripe, sub: seed.count ? '' : 'In flower', act: () => {
        say(seed.got[plot.count++ % seed.got.length], 7)
        if (!seed.count) {
          save.rest = clamp(save.rest + 3)
          return
        }
        this.give(plot.kind, seed.count)
        this.audio.pick()
        if (seed.again) {
          plot.height = seed.height * seed.again
        } else {
          delete plots[key]
        }
        this.store()
      } }
    }
    return { label: dry ? 'Water it' : seed.name,
      sub: `${STAGE[thisStage][0].toUpperCase() + STAGE[thisStage].slice(1)}. ${
        dry ? 'The earth is dry' : 'The earth is damp'
      }`, act: () => {
        if (!dry) {
          return say(
            luck.pick(['Nothing to do but wait. You are good at that.',
              'You look at it for a while. It does not seem to mind.',
              'It has moved since last time. Only you would know.']),
            5
          )
        }
        if (save.ship.water > 4) {
          save.ship.water = clamp(save.ship.water - .5)
        } else if (save.inventory.bottle > 0) {
          save.inventory.bottle--
        } else {
          return say('The pipes are dry, and you have no bottle to spare for it. It will wait. They are patient.')
        }
        plot.watered = save.hours
        this.audio.noise(u.worldPos, .5, .9, 1500, .6)
        say('The water sinks in with a small ticking sound.', 4)
        this.store()
      } }
  }

  // ---- tapes
  gotTape(item) {
    const save = this.save
    const tapes = save.tapes ||= []
    const left = TAPES.map((tape, i) => i).filter(i => !tapes.includes(i))
    if (!left.length) {
      this.give('battery')
      return this.ui.say('A player with a tape you already know by heart. You keep the battery.')
    }
    const i = left[item.seed % left.length]
    tapes.push(i)
    this.ui.say(
      `${tapes.length === 1 ? 'A pocket player, and a tape still in it.' : 'A tape.'} “${
        TAPES[i].name
      }”.\nThe label says: ${TAPES[i].by}.${tapes.length === 1 ? ' You can play it from your bag.' : ''}`,
      9
    )
  }

  playTape(i) {
    const audio = this.audio
    audio.hold(false)
    const was = this.tape && !this.tape.dead ? this.tape.number : -1
    this.tape?.stop()
    this.tape = null
    audio.noise(null, .12, .03, 1700, 2)
    if (i !== was && audio.on) this.tape = new Tape(audio.context, audio.master, i)
  }

  consume(kind) {
    const save = this.save
    if (!save.inventory[kind] || this.booze.refuse(kind)) return
    if (kind === 'seds' || kind === 'vits') {
      save.inventory[kind]--
      this.audio.pick()
      return this.booze[kind]()
    }
    if (kind === 'clothes') {
      save.inventory.clothes--
      const was = save.soil
      save.soil = 0
      save.soak = 0
      save.warmth = clamp(save.warmth + 8)
      this.tally('dressed')
      this.audio.noise(null, .12, .5, 1400, .6, 'bandpass', .1, .1)
      return this.ui.say(
        was
          ? 'You change. You leave the old ones where they fall, and walk away without looking back.'
          : 'Dry, and only a little too big. Somebody has sewn a name into the collar, and somebody else has sewn over it.',
        7
      )
    }
    this.body.ate(kind)
    this.body.cure(kind)
    if (kind === 'booze') this.body.drink()
    const GIVES = {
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
    }[kind]
    if (kind === 'battery') {
      save.lamp = 100
      this.audio.clunk(this.player.pos)
    } else {
      save.food = clamp(save.food + GIVES[0])
      save.water = clamp(save.water + GIVES[1])
      save.health = clamp(save.health + GIVES[2])
      if (kind === 'booze') {
        save.warmth = clamp(save.warmth + 12)
      } else if (GIVES[0] + GIVES[1] > 0) this.tally(GIVES[0] >= GIVES[1] ? 'eaten' : 'drunk')
      if (kind === 'choc') save.rest = clamp(save.rest + 4)
      if (kind === 'soup') {
        save.warmth = clamp(save.warmth + 25)
        save.rest = clamp(save.rest + 8)
      }
      this.audio.pick()
    }
    save.inventory[kind]--
  }

  useOf(use) {
    const save = this.save
    const audio = this.audio
    const say = (...words) => this.ui.say(...words)
    if (use.type === 'machine') {
      const kind = use.kind
      const need = NEED[kind]
      const have = save.inventory[need] > 0
      const lvl = save.ship[kind]
      return {
        label: MACH[kind],
        sub: `${kind[0].toUpperCase() + kind.slice(1)} ${Math.round(lvl)}%.  ` +
          (lvl > 88
            ? 'Running well'
            : have
            ? `Fit a ${ITEMS[need][0].toLowerCase()}`
            : `Needs a ${ITEMS[need][0].toLowerCase()}`),
        act: () => {
          if (lvl > 88) return say('It is running as well as it ever will.')
          if (!have) {
            audio.clunk(use.worldPos)
            return say(`Dead weight without a ${ITEMS[need][0].toLowerCase()}.`)
          }
          save.inventory[need]--
          this.tally('fixed')
          save.ship[kind] = clamp(lvl + 38)
          audio.clunk(use.worldPos)
          audio.boom(use.worldPos)
          say(
            { power: 'The breaker bites. Somewhere far off, lights come on.',
              air: 'A long breath moves through the ducts.',
              water: 'Pipes knock, one after another, away into the dark.',
              heat: 'The metal begins to tick as it warms.' }[kind]
          )
        }
      }
    }
    if (use.type === 'water' && this.deadTap(use)) {
      return { label: 'Drink', sub: 'The light on it is out', act: () => {
        audio.clunk(use.worldPos)
        say(
          ['You press. It hums, thinks about it, and gives up.', 'Not a drop. Somebody has kicked this one before.',
            'Dead. The toilets, though. The toilets always work.'][this.tally('deadtap') % 3],
          5
        )
      } }
    }
    if (use.type === 'water') {
      return {
        label: 'Drink',
        sub: save.ship.water > 4 ? '' : 'The pumps have no pressure',
        act: () => {
          if (save.ship.water < 4) {
            audio.noise(use.worldPos, .1, .8, 300, 1)
            return say('It coughs up air and one brown drop.')
          }
          save.water = clamp(save.water + 45)
          save.ship.water = clamp(save.ship.water - 2.5)
          audio.noise(use.worldPos, .2, 1.4, 1400, .6, 'bandpass', .4, .1)
          say(luck.pick(['It tastes of pipe.', 'Cold. Clean enough.', 'You drink until your teeth hurt.']))
        }
      }
    }
    if (use.type === 'stove') {
      const veg = ['tomato', 'bean', 'radish'].flatMap(kind => Array(save.inventory[kind] || 0).fill(kind))
      const two = veg.length ? [veg[0], [...veg].reverse().find(kind => kind !== veg[0]) || veg[1]].filter(Boolean) : []
      if (two.length < 2 && veg.length && save.inventory.algae > 0) two.push('algae')
      if (two.length > 1) {
        return {
          label: 'Make soup',
          sub: save.ship.power < 8
            ? 'No power'
            : two[0] === two[1]
            ? { tomato: 'two tomatoes', bean: 'beans', radish: 'two radishes' }[two[0]]
            : two.map(roll => ITEMS[roll][0].toLowerCase()).join(' and '),
          act: () => {
            if (save.ship.power < 8) return say('The plate stays cold.')
            if (save.ship.water > 4) {
              save.ship.water = clamp(save.ship.water - .5)
            } else if (save.inventory.bottle > 0) {
              save.inventory.bottle--
            } else {
              return say('You would need water, and the pipes are dry.')
            }
            for (const kind of two) save.inventory[kind]--
            this.heat.plate(use.worldPos)
            this.give('soup')
            save.warmth = clamp(save.warmth + 12)
            for (let i = 0; i < 7; i++) {
              after(() => audio.noise(use.worldPos, .06, .16, 260 + i * 25, 3, 'bandpass', .1), i * 330)
            }
            const soup = save.felt.soup = (save.felt.soup || 0) + 1
            say(
              ['It takes a long time, and you do not mind. When it is done there is enough for two.',
                'You taste it with your finger. It needs salt. It has needed salt for a hundred years.',
                'The steam finds its way out into the corridor, and goes looking for somebody.'][(soup - 1) % 3],
              8
            )
          }
        }
      }
    }
    if (use.type === 'stove' && save.inventory.fish > 0) {
      return {
        label: 'Grill the carp',
        sub: save.ship.power < 8 ? 'No power' : '',
        act: () => {
          if (save.ship.power < 8) return say('The plate stays cold.')
          this.heat.plate(use.worldPos)
          save.inventory.fish--
          this.give('grilled')
          audio.noise(use.worldPos, .1, 2.6, 5200, .5, 'highpass', .2, .3)
          const grill = save.felt.grill = (save.felt.grill || 0) + 1
          say(
            ['The skin goes gold. You did this yourself, all of it, from the water to the plate.',
              'It smells like something you were told about.',
              'You turn it once, and leave it alone, the way you must have been taught.'][(grill - 1) % 3],
            7
          )
        }
      }
    }
    if (use.type === 'stove') {
      return {
        label: save.inventory.rat > 0 ? 'Cook the rat' : 'Hot plate',
        sub: save.ship.power < 8 ? 'No power' : '',
        act: () => {
          if (save.ship.power < 8) return say('The plate stays cold.')
          this.heat.plate(use.worldPos)
          if (!(save.inventory.rat > 0)) {
            audio.clunk(use.worldPos)
            return say(
              luck.pick(['The ring goes from black to red. You stand as close as you can.',
                'You warm your hands over it. Stay a while.']),
              4
            )
          }
          save.inventory.rat--
          this.give('cooked')
          audio.noise(use.worldPos, .1, 2.6, 5200, .5, 'highpass', .2, .3)
          say('The smell brings two more of them to the doorway.')
        }
      }
    }
    if (use.type === 'plot') return this.plot(use)
    if (use.type === 'book') return { label: 'Take down a book', act: () => this.read(use) }
    if (use.type === 'tread') {
      return { label: 'Run on it', act: () => this.sitDown({ ...use, what: 'tread' }) }
    }
    if (use.type === 'algae') {
      const roll = use.room.id + ':a' + use.number
      const gone = save.taken[roll] && save.hours - save.taken[roll] < 30
      return { label: gone ? 'Scraped clean' : 'Scrape algae', sub: gone ? 'It will grow back' : '', act: () => {
        if (gone) return
        save.taken[roll] = save.hours || .1
        this.give('algae')
        audio.noise(null, .08, .3, 700, .8)
        say('A handful of wet green. It keeps growing back.')
      } }
    }
    if (use.type === 'scanner') {
      return { label: 'Lie down', sub: use.off ? 'No light in the ring' : 'It would like a look at you', act: () =>
        use.off
          ? say('You lie there with your hands folded. Nothing looks at you.')
          : (audio.charge(use.worldPos),
            this.terminal({ ...use, sid: use.number * 7 + 3, system: 'med', hue: 'white' })) }
    }
    if (use.type === 'printer') {
      const left = Math.ceil((save.printer || -99) + 9 - save.hours)
      return { label: 'Food printer',
        sub: use.off ? 'Dark' : left > 0 ? 'Thinking about the next one' : 'Three cubes, still warm', act: () => {
          if (use.off || save.ship.power < 6) return say('You say the word soup to it. Nothing.')
          if (left > 0) {
            return say(
              ['PATIENCE IS AN INGREDIENT.', 'NEXT MEAL IN A WHILE. HAVE YOU TRIED WATER?',
                'It remembers that you have eaten, and says so.'][save.hours * 7 % 3 | 0]
            )
          }
          save.printer = save.hours
          save.food = clamp(save.food + 20)
          save.water = clamp(save.water + 4)
          save.warmth = clamp(save.warmth + 5)
          audio.charge(use.worldPos)
          say(
            luck.pick(['Orange: carrot. Green: peas. Yellow: it says JOY, and tastes of custard.',
              'It asks how it was. There are two buttons, and both of them say GOOD.',
              'It is a cube. It tastes exactly like a Sunday.',
              'ENJOY YOUR MEAL, TOMAS. You are not Tomas. You enjoy it.']),
            7
          )
        } }
    }
    if (use.type === 'bed') {
      return { label: 'Sleep', sub: save.rest > 88 ? 'You are not tired' : 'And remember this place', act: () =>
        save.rest > 88 ? say('You lie there and listen to the ship for a while.') : this.sleep(use) }
    }
    if (use.type === 'plan') {
      const sec = use.room.id.split(',').slice(0, 3).join()
      const section = sec.split(',').map(Number)
      const known = save.plans[sec]
      return { label: 'Section plan', sub: known ? 'Already on your map' : 'Copy the outlines to your map', act: () => {
        save.plans[sec] = 1
        audio.beep(700)
        say(`You copy the outlines of ${sectionName(...section)}. The names you will have to remember.`, 6)
      } }
    }
    if (use.type === 'drawing') {
      return { label: 'Look at the drawings', act: () => {
        save.felt.draw = (save.felt.draw || 0) + 1
        save.hints++
        say(DRAWINGS[(save.felt.draw - 1) % DRAWINGS.length], 10)
      } }
    }
    if (use.type === 'airlock' && use.outer) return this.lock.use(use)
    if (use.type === 'airlock') {
      return {
        label: 'Airlock',
        sub: 'Outer door open',
        act: () => {
          audio.clunk(use.worldPos)
          audio.noise(use.worldPos, .2, 1.6, 700, .7, 'bandpass', .6, .4)
          say(
            ['INNER DOOR INTERLOCKED. OUTER DOOR: OPEN. IT HAS BEEN OPEN FOR 71 YEARS.',
              'Through the port: the ladder, the rail, one glove still clipped to it.',
              'The handle turns a quarter and stops. Good.'][numberOf('handle', use.room.room.seed) % 3],
            7
          )
        }
      }
    }
    if (use.type === 'relay') return this.grid.board(use)
    if (use.type === 'grid') return this.grid.use(use)
    if (use.type === 'tram') {
      return this.trams.busy
        ? { label: 'Close your eyes', sub: 'Until the next stop', act: () => this.trams.hurry() }
        : { label: 'Tram', sub: save.ship.power < 6 ? 'No power' : 'Choose a stop', act: () => this.tram() }
    }
    if (use.type === 'sump') return this.sump(use)
    if (use.type === 'shower') return this.showers.target(use)
    if (use.type === 'towel') return this.showers.towel(use)
    if (use.type === 'washer') return this.laundry.target(use)
    if (use.type === 'spring') return this.fountains.target(use)
    if (use.type === 'replicator') return this.replicators.target(use)
    if (use.type === 'dome') return this.sky.target(use)
    if (use.type === 'recycler') return this.recycle.target(use)
    if (use.type === 'mic') return this.speak.target(use)
    if (use.type === 'rods') return this.fishing.tub(use)
    if (use.type === 'pond') {
      return { label: 'The pond', act: () => say('Something pale turns over, far down, and is gone.', 5) }
    }
    if (use.type === 'post') return this.post.target(use)
    if (use.type === 'booth' || use.type === 'tray') return this.booth.target(use)
    if (use.type === 'billiards') return this.parlour.target(use)
    if (use.type === 'reel') return this.cinema.target(use)
    if (use.type === 'wick') return this.wicks.target(use)
    if (use.type === 'piano') return { label: 'Play a few bars', act: () => this.parlour.play(use.worldPos) }
    if (use.type === 'organ') {
      return {
        label: 'Tread, and play',
        act: () => {
          if (this.elapsed < (this.organT || 0)) return
          this.organT = this.elapsed + 17
          this.audio.organ(use.worldPos)
          save.felt.organ = (save.felt.organ || 0) + 1
          say(
            ['It takes a while to fill. Then it sings, a little flat, one key always lower than the rest.',
              'You know four chords. In here they are enough.',
              'When you take your feet away it goes on for a breath by itself.'][(save.felt.organ - 1) % 3],
            8
          )
        }
      }
    }
    if (use.type === 'crane') return this.cranes.target(use)
    if (use.type === 'scope') return { label: 'Look through it', act: () => this.peer(use) }
    if (use.type === 'seat') return { label: 'Sit down', act: () => this.sitDown(use) }
    if (use.type === 'search' || use.type === 'look') {
      const offer = this.deeds.offer(use)
      if (offer) return offer
    }
    if (use.type === 'look') {
      return { label: use.label, act: () => {
        this.deeds.seen(use)
        const roll = 'look_' + use.what
        const look = LOOKS[use.what] || ['']
        const log = save.felt[roll] = (save.felt[roll] || 0) + 1
        let text = look[(log - 1) % look.length]
        if (use.what === 'globe') this.parts.nudge(use.worldPos)
        if (use.what === 'valve') {
          audio.creak(use.worldPos)
          const pos = [use.worldPos[0], use.worldPos[1] - 9, use.worldPos[2] + 4]
          after(() => audio.knock(pos, 3), 2600)
        } else if (use.what === 'clock' || use.what === 'clocks') audio.tick(use.worldPos, .2)
        if (use.what === 'model') {
          const room = use.room.room
          const along = (room.cx + room.width / 2) / SHIP.cellsLong
          const up = (room.cy + .5) / DECKS
          text = `The red light is ${
            along < .2
              ? 'near the stern'
              : along < .42
              ? 'aft of the middle'
              : along < .58
              ? 'close to the middle'
              : along < .8
              ? 'forward of the middle'
              : 'near the bow'
          }, on the ${(room.cz + room.depth / 2) / SHIP.cellsWide > .5 ? 'starboard' : 'port'} side, ${
            up < .2
              ? 'down by the keel'
              : up < .42
              ? 'below the middle deck'
              : up < .58
              ? 'halfway up'
              : up < .8
              ? 'above the middle deck'
              : 'up under the back of the ship'
          }.\n` + (log > 1 ? 'You check. It has moved with you.' : 'That is you.')
        }
        say(text, 9)
      } }
    }
    if (use.type === 'radio') {
      return {
        label: use.juke ? 'Jukebox' : 'Radio',
        sub: this.elapsed < this.radioT ? 'Playing' : '',
        act: () => {
          if (this.elapsed < this.radioT) return say('You let it play.')
          this.radioT = this.elapsed + 21
          audio.clunk(use.worldPos)
          audio.radio(use.worldPos)
          save.rest = clamp(save.rest + 4)
          say(
            ['The needle finds something by itself. A slow tune, with a lot of sea in it.',
              'The same tune. There is no station that could be sending it.'][Math.min(1, save.felt.radio | 0)],
            7
          )
          save.felt.radio = 1
        }
      }
    }
    if (use.type === 'phone') {
      return { label: 'Pick up the red one', act: () => {
        const phone = save.felt.phone = (save.felt.phone || 0) + 1
        audio.clunk(use.worldPos)
        if (phone % CALLS.length === 1) {
          audio.tone(null, .05, 3, 425, 425, 'sine', .1)
        } else {
          audio.noise(null, .03, 3, 1800, .7, 'bandpass', .1, .4)
        }
        if (phone > 1) save.hints++
        this.ringT = 0
        say(CALLS[(phone - 1) % CALLS.length], 9)
      } }
    }
    if (use.type === 'lift') {
      return { label: 'Lift', sub: this.liftRide ? 'Moving' : save.ship.power < 6 ? 'No power' : 'Choose a deck',
        act: () => this.liftMenu(use) }
    }
    if (use.type === 'den') {
      const den = save.dens[use.room.id]
      return den?.left
        ? { label: 'The can you left', act: () => say('It stands beside the candle. You leave it there.') }
        : {
          label: 'Leave some food',
          sub: save.inventory.can > 0 ? 'One can, beside the candle' : 'You have no can to spare',
          act: () => {
            if (!(save.inventory.can > 0)) return say('Supper for one, and nothing you can add to it.')
            save.inventory.can--
            const den = save.dens[use.room.id] ||= { hour: save.hours, visits: 0 }
            den.left = 1
            audio.pick()
            say('You put a can beside the candle, label out.', 6)
          }
        }
    }
    if (use.type === 'mypod') {
      return {
        label: 'Your pod',
        sub: 'The plate is still lit',
        act: () => {
          audio.beep(520)
          const pod = save.felt.pod = (save.felt.pod || 0) + 1
          say(
            [
              'ALL CREW: RELEASED, YEAR 63.\nTHIS POD: 118 YEARS OVERDUE. RELEASED TODAY. REASON:\nThe line after that is empty.',
              'A fault would have a fault code. There is no fault code.',
              'It is still a little warm.'
            ][(pod - 1) % 3],
            10
          )
        }
      }
    }
    if (use.type === 'pod' && use.room.room.start) {
      return { label: 'Read the pod plate', act: () => {
        const dice = diceFor('read here', use.room.room.seed, use.number)
        audio.beep(520)
        say(
          `${
            person(dice).toUpperCase()
          }. RELEASED YEAR 63.\nThe lining has been gone so long that the clips have rusted.`,
          7
        )
      } }
    }
    if (use.type === 'cards') {
      return { label: 'Read a card', act: () => {
        const dice = diceFor('read more', use.room.room.seed, use.number, use.read = (use.read || 0) + 1)
        const y = dice.whole(9, 62)
        const age = dice.weighted({ 91: 3, 84: 5, 77: 5, 69: 3, 58: 2, 43: 1 }) - dice.whole(0, 6)
        audio.noise(null, .1, .16, 2300, 1.2, 'bandpass', .3)
        say(
          `${person(dice).toUpperCase()}, ${age}. YEAR ${y}.\n` +
            dice.pick(['THE FAMILY HAS SAID GOODBYE. FOR THE GARDEN.', 'FOR THE GARDEN, BESIDE THE WIFE.',
              'FOR THE GARDEN. NO FLOWERS, PLEASE. BREAD.', 'RING RETURNED TO THE DAUGHTER.',
              'GLASSES TO STAY WITH HER. SHE ASKED.', 'WAITING FOR A BROTHER FROM THE OTHER END OF THE SHIP.',
              'THE CHOIR COMES ON THURSDAY.', 'TO BE BURIED IN THE BLUE COAT.']),
          7
        )
      } }
    }
    if (use.type === 'pod') {
      return { label: 'Read the pod plate', act: () => {
        const dice = diceFor('read here', use.room.room.seed, use.number)
        const roll = dice.random()
        audio.beep(520)
        say(
          `${person(dice).toUpperCase()}. ADMITTED YEAR ${dice.whole(39, 62)}.\n` + (roll < .55
            ? 'NO SIGNAL.'
            : roll < .85
            ? 'SUSPENDED. VITALS FAINT.'
            : 'RELEASED. YEAR ILLEGIBLE. THE LINING IS STILL WARM.'),
          8
        )
        if (roll >= .85) save.hints++
      } }
    }
    if (use.type === 'terminal' && use.dark && !use.off) {
      return { label: 'Switch it on', sub: save.ship.power < 5 ? 'No power' : 'The screen is black', act: () =>
        this.boots.start(use) }
    }
    if (use.type === 'terminal' && use.shot) {
      return { label: 'A broken screen', act: () =>
        say(
          ['There is a hole where the words were.', 'You press a key. Something inside it ticks, once, and stops.',
            'Whatever it wanted to tell somebody, it has stopped.'][use.sid % 3],
          5
        ) }
    }
    if (use.type === 'terminal') {
      return use.off
        ? { label: 'A dark screen', act: () =>
          say(
            ['It is as dark as a window. You wave. Somebody waves back.',
              'No power. The glass is clean, as if somebody still dusts it.',
              'You press a key out of politeness.'][use.sid % 3],
            5
          ) }
        : { label: save.ship.power < 5 ? 'Dead terminal' : 'Use terminal', act: () => this.terminal(use) }
    }
  }

  condAt() {
    return COND[this.world.rooms.get(this.world.current?.id)?.cond] || COND.worn
  }

  // ---- the lift: the cab is the same room on every deck, so he is moved while the gate is shut and the lamps are out
  liftMenu(u) {
    const save = this.save
    const room = u.room.room
    const [sx, sy, sz] = room.id.split(',').map(Number)
    if (this.liftRide) return
    if (save.ship.power < 6) {
      this.audio.clunk(u.worldPos)
      return this.ui.say('You press, and press harder. Nothing in the shaft answers.')
    }
    if (!Array.from({ length: DECKS }).some((_, index) => liftOn(room, index))) {
      this.audio.clunk(u.worldPos)
      return this.ui.say('It hangs a little askew between two decks, and there it stays. The stairs, then.')
    }
    const stop = deck => liftOn(room, deck)
    const box = document.createElement('div')
    const grid = document.createElement('div')
    const note = document.createElement('p')
    let pick = null
    grid.className = 'decks'
    note.textContent = `Deck ${sy}. The top of the ship is ${DECKS - 1}, the bottom is 0.`
    this.freeze()
    for (let deck = DECKS - 1; deck >= 0; deck--) {
      const element = document.createElement('button')
      const ok = !!stop(deck)
      const been = this.map.decks.has(deck)
      element.className = 'btn' + (been ? ' been' : '') + (deck === sy ? ' here' : '')
      element.textContent = deck
      element.disabled = !ok || deck === sy
      element.title = !ok ? 'Gate jammed' : been ? 'You have been on this deck' : ''
      element.onclick = () => {
        pick = deck
        this.ui.close()
      }
      grid.append(element)
    }
    const key = document.createElement('p')
    key.textContent = 'Bright numbers are decks you have set foot on. Faded ones do not answer.'
    box.append(note, grid, key)
    this.ui.panel('Which deck?', box, () => {
      this.resume()
      if (pick !== null) this.liftGo(room, stop(pick))
    })
  }

  liftGo(from, to) {
    const world = this.world
    const decks = to.cy - from.cy
    const gate = from => doorsOf(from)[0].key
    this.liftRide = { from, to, decks, elapsed: 0, lasts: Math.min(13, 4 + Math.abs(decks) * .3), at: from.cy, dark: 1 }
    const door = world.doors.get(gate(from))
    if (door && door.target > .5) {
      world.toggle(door)
      this.audio.door(door.pos)
    }
    this.save.doors[gate(to)] = 0
    world.hold = to.id
    this.save.ship.power = clamp(this.save.ship.power - 1)
  }

  liftTick(dt) {
    const liftRide = this.liftRide
    const world = this.world
    const pos = this.player.pos
    if (!liftRide) return
    const gate = world.doors.get(doorsOf(liftRide.moved ? liftRide.to : liftRide.from)[0].key)
    if (!liftRide.go) {
      if (gate && gate.opening > .01) return
      if (world.current?.id !== liftRide.from.id) {
        this.liftRide = null
        world.hold = null
        return
      }
      liftRide.go = 1
      this.audio.lift(liftRide.lasts)
      this.shake = .6
    }
    liftRide.elapsed += dt
    const share = Math.min(1, liftRide.elapsed / liftRide.lasts)
    const eased = share * share * (3 - 2 * share)
    const deck = Math.round(world.deck = liftRide.from.cy + liftRide.decks * eased)
    if (deck !== liftRide.at) {
      liftRide.at = deck
      this.ui.say(`DECK ${deck}`, 1.4)
    }
    this.shake = Math.max(this.shake, share < .95 ? .16 : 0)
    if (!liftRide.moved && share >= .5) {
      if (!world.rooms.has(liftRide.to.id)) {
        liftRide.elapsed = liftRide.lasts * .5
        liftRide.dark = .02
        return
      }
      pos[1] += liftRide.decks * DECK
      liftRide.moved = 1
      liftRide.movedAt = liftRide.elapsed
      world.current = liftRide.to
      world.hold = null
    }
    // a deck goes by; between two of them the lamps drop out
    const since = Math.abs(liftRide.elapsed - (liftRide.movedAt ?? liftRide.lasts * .5))
    liftRide.dark = since < .7 ? .02 : .72 + .28 * Math.sign(Math.sin(liftRide.elapsed * 5))
    if (share < 1) return
    this.liftRide = world.deck = null
    const door = world.doors.get(doorsOf(liftRide.to)[0].key)
    if (door && door.target < .5) {
      world.toggle(door)
      this.audio.door(door.pos)
    }
    const cell = liftRide.to.id.split(',').map(Number)
    this.ui.say(`Deck ${liftRide.to.cy}. ${cap(sectionName(cell[0], cell[1], cell[2]))}.`, 5)
    this.store()
  }

  // ---- transfer plates: anywhere it has already been, or somewhere it picks itself
  arm(gun) { // for the test page: this one in his hand, in place of the one of its size
    const save = this.save
    const arms = this.arms
    const kind = save.rounds[gun] === undefined && this.pack.rival(gun)
    arms.next = undefined
    if (kind) {
      arms.lose(kind)
      delete save.inventory['r_' + kind]
    }
    if (save.rounds[gun] === undefined) {
      arms.gain(gun)
    } else {
      arms.put(gun)
    }
    this.magazines()
  }

  // for the test page: every gun he has is full, with four more for it. Hands back how many guns that were
  magazines() {
    const save = this.save
    const owned = this.arms.owned().filter(roll => !GUNS[roll].melee)
    for (const kind of owned) {
      save.rounds[kind] = Math.max(save.rounds[kind], this.arms.cap(kind))
      save.inventory['r_' + kind] = Math.max(save.inventory['r_' + kind] || 0, GUNS[kind].magSize * 4)
    }
    this.arms.hud()
    this.store()
    return owned.length
  }

  supplies() {
    for (const roll of ['fuse', 'filter', 'gasket', 'coil', 'battery', 'can', 'bottle', 'meds']) {
      this.give(roll, 2)
    }
    for (const roll of ['booze', 'seds', 'vits']) this.give(roll, 1)
    for (const gun of ['beretta', 'mp7']) {
      if (!this.pack.rival(gun)) this.arms.gain(gun)
    }
    this.arms.gain('crowbar')
    for (const kind of this.arms.owned()) {
      if (!GUNS[kind].melee) this.give('r_' + kind, 60)
    }
    this.save.tracker ||= { charge: 100, on: 1 }
    const save = this.save
    Object.assign(save, { food: 100, water: 100, warmth: 90, rest: 100, health: 100, lamp: 100 })
    for (const key in save.ship) save.ship[key] = 100
  }

  async goto(room, at, how) { // put him in another room, wherever it is
    const { pos, yaw } = at || standIn(room)
    const player = this.player
    this.going = 1
    this.paused = true
    if (!how) {
      this.fadeTo = 1
      await new Promise(done => setTimeout(done, 500))
    }
    player.pos = [...pos]
    player.yaw = yaw
    player.pitch = 0
    player.velocity = [0, 0, 0]
    this.world.current = null
    for (let i = 0; i < 200 && !this.world.rooms.has(room.id); i++) {
      await new Promise(done => setTimeout(done, 50))
    }
    this.save.asleep = 0
    this.fadeTo = 0
    this.going = 0
    this.resume()
    this.store()
    if (!how) {
      this.ui.say(`${cap(sectionName(...room.id.split(',').slice(0, 3).map(Number)))}, deck ${room.cy}.`)
    }
  }

  // ---- the tram, nobody at the lever
  tram() {
    const save = this.save
    const current = this.world.current
    if (!current) return
    if (save.ship.power < 6) {
      return this.ui.say('The doors twitch. There is not enough power on the ring to move it.')
    }
    const $ = (tag, props = {}, ...children) => {
      const element = Object.assign(document.createElement(tag), props)
      element.append(...children)
      return element
    }
    const box = $('div', { id: 'stops' })
    this.freeze()
    let ride = null
    for (const stop of line()) {
      const dx = (stop.car.cx - current.cx) * CELL
      if (!dx) continue
      box.append($('button', { onclick: () => {
        ride = stop
        this.ui.close()
      } }, $('b', { textContent: sectionName(secX(stop.station.cx), stop.station.cy, secZ(stop.station.cz)) }),
        $('small', { textContent: this.map.known(stop.station.id) ? 'visited' : '' }),
        $('small', { textContent: `${Math.abs(dx)} m ${dx > 0 ? 'towards the bow' : 'towards the stern'}` })))
    }
    this.ui.panel('Where to?', box, () => ride ? this.ride(ride) : this.resume())
  }

  ride(stop) { // the doors close by themselves; the rest is game/tram.js
    const save = this.save
    const current = this.world.current
    this.resume()
    if (current?.type !== 'tram') return
    save.ship.power = clamp(save.ship.power - 1.5)
    save.hours += .1
    this.trams.start(current, stop.car, sectionName(secX(stop.station.cx), stop.station.cy, secZ(stop.station.cz)))
    this.ui.say('The door closes on its own. Nobody is driving.', 4)
  }

  bot(robot) {
    const save = this.save
    const gift = robot.gift && !(save.botDay === Math.floor(save.hours / 12))
    if (robot.kind === 'sweep') {
      return {
        label: 'Collector',
        sub: robot.cargo ? 'It has what it came for' : 'It is looking for something on the floor',
        act: () => {
          this.audio.chirp(robot.pos)
          this.ui.say(
            robot.cargo
              ? 'It holds the scoop level, very carefully, and waits for you to move.'
              : luck.pick(['SMALL MATTERS, PROMPTLY.',
                'It looks under your boots, first the left one and then the right.',
                'The scoop is clean. It has been cleaned a great many times.']),
            6
          )
        }
      }
    }
    if (robot.kind !== 'scrub') {
      return { label: robot.kind === 'water' ? 'Gardener' : 'Welder', sub: robot.kind === 'water'
        ? robot.state === 'pour' ? 'Watering' : 'On its way to somebody thirsty'
        : 'It has been at this wall for a long time', act: () => {
          this.audio.chirp(robot.pos)
          this.ui.say(BOTSAY[robot.kind][luck.random() * 5 | 0], 6)
        } }
    }
    return { label: 'Caretaker', sub: gift ? 'Something rattles in its tray' : 'Still on its rounds', act: () => {
      this.audio.chirp(robot.pos)
      if (gift) {
        robot.gift = 0
        save.botDay = Math.floor(save.hours / 12)
        const kind = luck.pick(['fuse', 'fuse', 'gasket', 'filter', 'coil'])
        this.give(kind)
        return this.ui.say(`It opens its tray. ${ITEMS[kind][0]}, polished. It has been saving it for someone.`, 7)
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
    const save = this.save
    const nearRoom = u.room.room
    const cabin = nearRoom.type === 'quarters' && !u.room.nest && !u.room.wet
    let own = ''
    if (cabin && save.home?.id === nearRoom.id) {
      save.home.nights++
      own = ' '
    } else if (cabin) {
      save.stay = save.stay?.id === nearRoom.id
        ? { id: nearRoom.id, nights: save.stay.nights + 1 }
        : { id: nearRoom.id, nights: 1 }
      if (save.stay.nights > 1) {
        own = save.home
          ? 'You carry your things over from the old cabin before you lie down. It takes one trip.\nThis is where you live now.'
          : 'Before you lie down you sweep the floor, wipe the lamps and hang up what you have found.\nThis is where you live now.'
        const old = save.home?.id
        save.home = { id: nearRoom.id, nights: 1 }
        const room = old && this.world.rooms.get(old)
        if (room) room.stale = true
        save.stay = null
      } else {
        own = save.home
          ? ''
          : 'You slept well here. One more night in this cabin and it would start to feel like yours.'
      }
    }
    this.world.homely()
    after(() => {
      save.rest = 100
      save.hours += 6.5
      save.food = clamp(save.food - 13)
      save.water = clamp(save.water - 15)
      save.health = clamp(save.health + (save.home?.id === nearRoom.id ? 45 : 25))
      for (const key in save.ship) save.ship[key] = clamp(save.ship[key] - 6)
      save.warmth = clamp(save.warmth + (save.ship.heat > 20 ? 25 : -10))
      save.lamp = clamp(save.lamp + 40)
      for (const room of this.world.rooms.values()) {
        if (room.room.den) {
          const itemCount = room.items.length
          this.denLater(room)
          if (room.items.length > itemCount) {
            const item = room.items.pop()
            room.items.push(item)
            const mesh = new Mesh(this.geo(item.kind, item.seed), this.renderer.surface)
            mesh.position.set(item.worldPos[0] - this.renderer.origin[0], item.worldPos[1],
              item.worldPos[2] - this.renderer.origin[2])
            this.renderer.scene.add(mesh)
            this.items.set(item, mesh)
          }
        }
      }
      save.bed = [...this.player.pos]
      this.store()
      this.fadeTo = 0
      this.paused = false
      const height = luck.random()
      const paw = this.cats.slept(u)
      if (paw && own.length < 2) return this.ui.say(paw, 9)
      if (save.dark?.[nearRoom.id] && u.room.fix && height < .25 && own.length < 2) {
        save.hints++
        this.parts.light(u.room, true)
        return this.ui.say('You wake, and the light is on. You turned it off before you lay down.', 8)
      }
      const seen = own.length < 2 && height > .35 && height < .8 && dream(save)
      if (seen) return this.ui.say(seen, 9)
      if (own.length > 1) {
        this.ui.say(own, 9)
      } else if (own && height > .45) {
        this.ui.say(
          luck.pick(['You wake, and for a moment you do not wonder where you are.',
            'The lamps are on. You left them on for yourself.', 'The plant has a new leaf. You tell it well done.',
            'You lie still a while and look at the things on the shelf.',
            'You know the sounds of this room now. That one is the pipe. That one is only the pipe.']),
          7
        )
      } else if (save.hours > 20 && height < .3) {
        save.hints++
        this.ui.say(
          luck.pick(['You wake. Someone has pulled a blanket over you.',
            'You wake. The door is closed. You are almost sure you left it open.',
            'You dreamed of footsteps. When you open your eyes they go on for three more steps.',
            'There is a smell of soup. It fades before you are properly awake.']),
          8
        )
        if (height < .1) this.audio.walk([this.player.pos[0] + 9, this.player.pos[1], this.player.pos[2] + 4], 3)
      } else {
        this.ui.say(`Day ${1 + Math.floor(save.hours / 24)}. The ship is still here.`)
      }
    }, 2200)
  }

  terminal(u) {
    const save = this.save
    const audio = this.audio
    const dice = diceFor('terminal', u.sid)
    if (save.ship.power < 5) return this.ui.say('The glass is cold. There is no power for it.')
    audio.clunk(u.worldPos)
    this.freeze()
    this.ui.onKey = () => audio.beep(660 + luck.random() * 200)
    const room = this.world.current
    const bar = v =>
      '['.padEnd(1 + Math.round(v / 5), '#').padEnd(21, '.') + '] ' + String(Math.round(v)).padStart(3) + '%'
    const head = `EREBOS  LIFE SUPPORT NETWORK 4       NODE ${
      (u.sid % 65536).toString(16).toUpperCase().padStart(4, '0')
    }`
    const crew = 4211
    const day = Math.floor(save.hours / 24) + 1
    const status =
      () => [head, '', 'RING MAIN',
        ...['power', 'air', 'water', 'heat'].map(roll =>
          `  ${roll.toUpperCase().padEnd(7)}${bar(save.ship[roll])}  ${
            save.ship[roll] < 12 ? 'FAILING' : save.ship[roll] < 35 ? 'LOW' : 'HOLDING'
          }`
        ), '', 'Service any unit on the ring to restore it.',
        '  power: fuse    air: filter    water: gasket    heat: coil', '',
        `BIOMASS INDEX  ${(311 + (u.sid % 90)).toFixed(0)}% OF DESIGN`,
        `HULL           ${save.hours % 7 < 3 ? 'SEALED' : 'SEALED (EST.)'}`]
    const login = lastLogin(u.sid)
    if (login.includes('ago   user: ----')) save.hints++
    const sys = u.system || 'ship'
    const hue = u.hue || 'green'
    const own = owner(u.sid)
    const sid = u.sid
    const doors = specials(this, u).filter(spot => spot[0] === 'DOORS')
    const look = [['UNITS', () => unitList(this)], ['CALL UNIT', () => callUnit(this)]]
    const diary = ['LOG', () => {
      const log = note(sid + 1 + (this.logN = (this.logN || 0) + 1) % 3, [], room.type)
      return [`ENTRY  YEAR ${log.year}   ${log.who.toUpperCase()}`, '', log.text]
    }]
    const line = `NODE ${(sid % 65536).toString(16).toUpperCase().padStart(4, '0')}`
    const target = {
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
        () => ['HOLD STILL.', '', `  HEALTH     ${bar(save.health)}`, `  WARMTH     ${bar(save.warmth)}`,
          `  FED        ${bar(save.food)}`, `  WATERED    ${bar(save.water)}`, `  RESTED     ${bar(save.rest)}`, '',
          save.rest < 35
            ? 'ADVICE: SLEEP.'
            : save.food < 35
            ? 'ADVICE: EAT SOMETHING WARM.'
            : save.water < 35
            ? 'ADVICE: DRINK.'
            : save.warmth < 35
            ? 'ADVICE: A BLANKET.'
            : 'ADVICE: SPEAK TO SOMEONE.']], ['MONITOR', () => trends(this, sid)], diary]],
      grow: [[`GROW/2   PLANT CARE   ${line}`, '', 'ALL BEDS REPORTING.', '', 'Ready.'], [['BEDS', () => beds(sid)],
        ...look, ...doors]],
      dump: [[`MONITOR 0.9   ${line}`, 'NO USERS. 1 USER.', '', '* '], [['MEMORY', () => dump(this, sid)], ['PROGRAM',
        () => dump(this, sid, 1)], ['TRACES', () => trends(this, sid)], ...doors]],
      trend: [[`TREND RECORDER   ${line}`, '', 'PAPER: ENDLESS', 'INK: ENDLESS', '', 'Ready.'], [['RECORD',
        () => trends(this, sid)], ['STATUS', status], ...look, ...doors]],
      chart: [[`WAYFINDER   ${line}`, '', 'WHERE WOULD YOU LIKE TO GO?', '', 'Ready.'], [['VOYAGE',
        () => chart(this, sid)], ['MAP', () => map(room, this.player.pos)], ...specials(this, { ...u, sid: 0 })]]
    }[sys]
    if (target) return this.ui.terminal(target[0], target[1], () => this.resume(), hue)
    this.ui.terminal([head, '', login, '', 'Ready.'], [['STATUS', status], ['UNITS', () => unitList(this)], ['MAP',
      () => map(room, this.player.pos)], ['LOG', () => {
      const log = note(u.sid + 1 + (this.logN = (this.logN || 0) + 1) % 3, [], room.type)
      return [head, '', `ENTRY  YEAR ${log.year}   ${log.who.toUpperCase()}`, '', log.text]
    }], ...specials(this, u), ['CREW',
      () => [head, '', `MANIFEST        ${crew}`, 'DECEASED        3904', 'IN SUSPENSION    306   (NOT VERIFIED)',
        `AWAKE              ${save.hints > 4 ? 2 : 1}`, '', ...(save.hints > 4
          ? ['Second signature: unregistered.', `Last position:    DECK ${(room.cy + 3) % DECKS}`]
          : [`You are listed as: ${person(diceFor('who slept here', save.bed?.[0] | 0)).toUpperCase()}`])]], ['CALL',
      () => {
        save.sent++
        this.replyT = save.sent > 2 && luck.chance(.5) ? 25 + luck.random() * 60 : 0
        return [head, '', 'OPEN CHANNEL, ALL DECKS', '', '> is anyone there', '', save.sent === 5
          ? '< please keep your lamp off by the big windows. it can see the lamp'
          : save.sent > 5 && save.sent % 4 === 0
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
    if (!this.ui.touch) this.input?.lock(this.renderer.canvas)
  }

  // ---- presence: quiet, rare, never confirmed
  hint() {
    const save = this.save
    const pos = this.player.pos
    const angle = this.player.yaw + Math.PI + (luck.random() - .5)
    const ahead = distance => [pos[0] - Math.sin(angle) * distance, pos[1], pos[2] - Math.cos(angle) * distance]
    const roll = luck.random()
    save.hints++
    if (this.parlour.echo(ahead(20))) return
    if (roll < .3) return this.audio.walk(ahead(14), 4 + luck.random() * 4 | 0)
    if (roll < .52) return this.audio.knock(ahead(12), 3)
    const mark = this.trail.find(mark =>
      !mark.lock && mark.target > .5 && this.world.doors.has(mark.key) && !this.world.visible.has(mark.roomA?.id) &&
      !this.world.visible.has(mark.roomB?.id)
    )
    if (mark) {
      this.world.toggle(mark)
      return this.audio.door(mark.pos)
    }
    for (const room of this.world.rooms.values()) {
      if (!this.world.visible.has(room.id) && room.lampsW.some(lamp => lamp.burns)) {
        for (const lamp of room.lampsW) lamp.burns = 0
        return this.audio.clunk(room.origin)
      }
    }
  }

  use() {
    if (this.paused) return
    const found = this.find()
    found?.act()
  }

  toggleLamp() {
    if (this.paused) return
    this.lampOn = !this.lampOn
    this.audio.clunk([this.player.pos[0], this.player.pos[1] + 1, this.player.pos[2]])
  }

  // One menu for everything that is not walking: map, bag, notes, settings. Changing tab keeps the game stopped.
  // tab: a tab or a page under one (see TABS in ui.js). Each tab opens where it was left
  menu(tab) {
    const screen = this.ui
    const last = this.page ||= { book: 'now', opt: 'set' }
    const done = () => {
      screen.nav = null
      if (!screen.swap && !this.going) this.resume()
    }
    const go = (thisTab, sub) => {
      for (const [roll, , subs] of TABS) {
        if (subs?.some(spot => spot[0] === thisTab)) {
          sub = thisTab
          thisTab = roll
        }
      }
      screen.swap = 1
      screen.close()
      screen.swap = 0
      const subs = TABS.find(tab => tab[0] === thisTab)[2]
      if (subs) sub = last[thisTab] = sub || last[thisTab]
      screen.nav = { tabs: TABS, current: thisTab, subs, sub, go }
      if (thisTab === 'map') {
        mapPanel(screen, this.map, done)
      } else if (thisTab === 'help') {
        screen.help(done)
      } else if (thisTab === 'bag') {
        screen.bag(this, kind => this.consume(kind), done)
      } else if (thisTab === 'opt') {
        sub === 'dev' ? devPanel(screen, this, done) : screen.options(sub, this, done)
      } else if (sub === 'notes') {
        screen.notes(this, done)
      } else if (sub === 'sketch') {
        screen.sketches(this, done)
      } else if (sub === 'record') {
        this.record.panel(screen, $, done)
      } else {
        screen.today(this, done)
      }
    }
    if (this.paused) {
      if (!screen.nav || screen.nav.current === tab) return screen.close()
      return go(tab)
    }
    this.freeze()
    this.audio.hold(true)
    go(tab)
  }

  openMap() {
    this.menu('map')
  }

  device() {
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
    const save = this.save
    const renderer = this.renderer
    const pos = this.player.pos
    const world = this.world
    const audio = this.audio
    this.elapsed += dt
    const hours = dt / 150
    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 1.6)
    const tour = this.tour?.on && this.paused
    const inp = (tour ? this.tour.step(dt) : this.input?.poll()) || { x: 0, y: 0 }
    const here = world.rooms.get(world.current?.id)
    const tub = here?.pool
    const bath = tub && pos[0] > here.origin[0] + tub.from[0] && pos[0] < here.origin[0] + tub.to[0] &&
        pos[2] > here.origin[2] + tub.from[1] &&
        pos[2] < here.origin[2] + tub.to[1]
      ? Math.max(0, here.origin[1] + tub.y - pos[1])
      : 0
    const surf = tub && pos[0] > here.origin[0] + tub.from[0] && pos[0] < here.origin[0] + tub.to[0] &&
        pos[2] > here.origin[2] + tub.from[1] &&
        pos[2] < here.origin[2] + tub.to[1]
      ? here.origin[1] + tub.y
      : here?.wet && world.level(here) > .02
      ? here.origin[1] + world.level(here)
      : undefined
    const deep = surf === undefined ? 0 : Math.max(0, surf - pos[1])
    const chill = this.player.swim ? 1.3 : Math.min(1.3, deep)
    const weak = this.pack.slow * (save.health < 30 || save.rest < 8 ? .7 : 1) * (this.weavers.numb > 0 ? .62 : 1) /
      (this.player.swim ? 1 : 1 + deep * 2.2)
    const origin = [...pos]
    this.player.surf = surf
    this.player.minH = deep > .4 && deep < 1.5 && !this.player.swim ? deep + .38 : 0
    if (!this.paused) {
      if (this.sit) {
        this.sitting(dt, inp)
      } else {
        const ads = this.arms.ads
        if (ads > .3) inp.run = false
        this.player.update(dt, inp, weak * (1 - .5 * ads))
      }
    }
    if (tour) this.player.update(dt, inp)
    world.update(pos, dt, renderer.camera)
    this.player.camera(renderer.camera, renderer.origin, this.elapsed)
    this.body.look(renderer.camera, dt)
    this.booze.look(renderer.camera)
    this.record.look(dt)
    if (this.dead) this.dead.film(dt)
    if (this.sit?.scope) this.scoping()
    if (this.lean) {
      renderer.camera.rotation.z += this.lean
      renderer.camera.updateMatrixWorld()
    }
    if (this.shake > .01) {
      this.shake *= Math.exp(-dt * 1.7)
      const shake = this.shake
      const camera = renderer.camera
      camera.position.y += Math.sin(this.elapsed * 31) * .012 * shake
      camera.rotation.z += Math.sin(this.elapsed * 7.3) * .012 * shake
      camera.rotation.x += Math.sin(this.elapsed * 23) * .005 * shake
      camera.updateMatrixWorld()
    }
    if ((save.asleep || this.wakingLine === 3) && !this.paused) this.waking(dt)
    const cur = world.current
    const ground = field(pos[0], pos[1], pos[2])
    const condition = this.condAt()
    ground.growth *= condition.plants
    ground.wet = Math.min(1, ground.wet * condition.wet * 1.2 + deep * 3)
    renderer.env.wade = (renderer.env.wade || 0) +
      ((deep > .05 ? Math.min(1, this.player.moving / 1.4) : 0) - (renderer.env.wade || 0)) * Math.min(1, dt * 3)
    if (bath > .5 && !save.felt.pool) {
      save.felt.pool = 1
      this.ui.say(
        tub.lit
          ? 'Warm. You had forgotten that water could be warm.\nYou stand quite still, and for a while nothing on this ship wants anything from you.'
          : 'It closes around you, black and mild. You keep your arms above the surface without knowing why.',
        9
      )
    }
    if (deep > .05 && !bath && !save.felt.flood && !save.asleep && !tour) {
      save.felt.flood = 1
      this.ui.say(
        'Black water, bitterly cold. A hundred years of leaks have run down here.\nA section this wet must have a pump room.',
        9
      )
    }
    if (cur && cur.id !== this.inId && !tour) {
      world.homely()
      const den = save.dens[this.inId]
      if (den) den.hour = save.hours
      this.inId = cur.id
      if (cur.den) this.denEnter(cur.id)
      if (cur.type === 'freezer') {
        const roll = coldRoom(cur) ? 'in_cold' : 'in_thaw'
        if (!save.felt[roll]) {
          save.felt[roll] = 1
          after(
            () =>
              this.ui.say(roll === 'in_cold'
                ? 'The cold takes your breath and shows it to you. A hundred years, and it is still running. Do not stay long.'
                : 'It gave up long ago. What was kept in here has been growing since.', 8),
            500
          )
        }
      }
      if (cur.web && cur.type === 'duct' && save.felt.in_duct && !save.felt.web) {
        save.felt.web = 1
        after(() => this.ui.say('Silk, and small bones. The rats that came in here did not go out again.', 7), 500)
      }
      if (ENTER[cur.type] && !save.felt['in_' + cur.type]) {
        save.felt['in_' + cur.type] = 1
        after(() => this.ui.say(ENTER[cur.type], 7), 500)
      }
      this.ringT = cur.type === 'phones' ? 6 : 0
    }
    if (cur && !this.paused) {
      const type = cur.type
      if (type === 'clockroom' && Math.floor(this.elapsed * 2) !== Math.floor((this.elapsed - dt) * 2)) {
        for (let i = 0; i < 3; i++) {
          audio.tick([(cur.cx + luck.random() * cur.width) * CELL, pos[1] + 1.5,
            (cur.cz + luck.random() * cur.depth) * CELL], .07)
        }
      }
      if (type === 'quiet' && Math.floor(this.elapsed / 1.05) !== Math.floor((this.elapsed - dt) / 1.05)) {
        audio.heart()
      }
      if (this.ringT > 0 && (this.ringT -= dt) <= 0) {
        audio.ring([(cur.cx + cur.width / 2) * CELL, pos[1] + 1.5, (cur.cz + cur.depth / 2) * CELL])
      }
    }
    if (!this.paused) { // one ship hour is two and a half minutes
      save.hours += hours
      save.played += dt
      save.dist += Math.hypot(pos[0] - origin[0], pos[2] - origin[2])
      const run = inp.run && this.player.moving > 2.5 ? 1.8 : 1
      save.food = clamp(save.food - hours * 2.6 * run)
      save.water = clamp(save.water - hours * 3.4 * run)
      save.rest = clamp(save.rest - hours * (this.player.swim ? 9 : 3.2) * (save.ship.air < 15 ? 2 : 1))
      save.warmth = clamp(
        save.warmth + this.heat.change(dt, hours, cur, bath ? 0 : chill, bath > 0 ? tub.lit ? 2 : 1 : 0)
      )
      this.goals.update(dt)
      this.lock.update(dt)
      this.body.update(dt, bath, chill)
      this.booze.update(dt)
      this.record.update(dt)
      for (const [roll, v] of [['power', 1.5], ['air', 1.15], ['water', .9], ['heat', 1.3]]) {
        save.ship[roll] = clamp(save.ship[roll] - hours * v)
      }
      save.health = clamp(
        save.health + hours * ((save.food > 20 && save.water > 20 ? 5 : 0) - this.death.drain(bath > 0 ? 0 : deep, cur))
      )
      if (save.safe) save.health = Math.max(save.health, 60)
      if (this.lampOn) {
        save.lamp = clamp(save.lamp - dt / 11)
        if (save.lamp <= 0 && !this.told) {
          this.told = 1
          this.ui.say('The lamp fades to an ember. It charges slowly while it is off.')
        }
      } else {
        save.lamp = clamp(save.lamp + dt / 24)
      }
      if (save.health < .5) return this.death.go()
      this.watch(dt)
      this.liftTick(dt)
      if (this.brood.danger > 0) this.hintT = Math.max(this.hintT, 30)
      if (save.health > 45) this.low = 0
      if ((this.hintT -= dt) < 0) {
        this.hintT = 140 + luck.random() * 260
        this.hint()
      }
      if (this.replyT > 0 && (this.replyT -= dt) <= 0) {
        audio.knock([pos[0] + 7, pos[1], pos[2] - 6], save.sent % 4 + 2)
      }
      if (this.player.stepped) {
        audio.step(
          this.player.stepped === 'ladder'
            ? 'ladder'
            : deep > .04
            ? 'water'
            : this.acoustics.floor(cur, here, ground.growth > .6 || cur?.type === 'arbor'),
          this.player.crouch
        )
      }
      if (cur && world.rooms.has(cur.id) && !this.map.known(cur.id)) {
        this.map.add(world.rooms.get(cur.id))
        save.seen++
        {
          const room = world.rooms.get(cur.id)
          const sec = cur.id.split(',').slice(0, 3).join()
          if (cur.den) {
            save.hints++
            this.ui.say(
              save.felt.den
                ? ['Another one. The bedding is warm.', 'Another bed, another candle. Whoever it is keeps moving.',
                  'The candle is out, and still smoking.'][(save.felt.den - 1) % 3]
                : `The plan calls this a ${
                  cur.type === 'closet' ? 'locker' : 'pipe shaft'
                }. Someone lives here. The candle is lit.`,
              9
            )
            save.felt.den = (save.felt.den || 0) + 1
          } else if (cur.sealed && !save.felt.sealed) {
            save.felt.sealed = 1
            this.ui.say('Dust, and nothing else. This is what the ship looked like.', 7)
          }
          const hive = cur.hive
          if (room.brood && hive && !save.felt['n' + hive] && !save.cleared[hive]) {
            save.felt['n' + hive] = 1
            if (save.felt.nest) {
              this.ui.say('Shells again. Step lightly.', 6)
            } else {
              save.felt.nest = 1
              this.ui.say('Eggshells, thick as a plate. Whatever was inside got out by itself.', 8)
            }
          }
        }
        if (!save.asleep) {
          const cond = world.rooms.get(cur.id).cond
          if (cond !== 'worn' && !save.felt[cond] && cur.type === 'corridor') {
            save.felt[cond] = 1
            this.ui.say(
              { kept: 'The floor here is clean. Somebody, or something, still mops it.',
                green: 'It smells of rain in here. There has never been rain in here.',
                foul: 'The smell reaches you before the light does. Your boots stick.' }[cond],
              8
            )
          }
        }
      }
      if ((this.saveT += dt) > 15) {
        this.saveT = 0
        this.store()
      }
      if (!this.nearWait || (this.nearWait -= dt) < 0) {
        this.nearWait = .1
        this.ui.target(this.find())
        this.mini.update(cur)
      }
      for (const [need, lim, sentence] of [['food', 20,
        'You are hungry. Something small is scratching behind the panels.'], [
        'water',
        20,
        'Your tongue sticks to your teeth.'
      ], ['warmth', 20, 'You cannot feel your fingers. The heat has gone out of the deck.'], ['rest', 15,
        'You read the same sign three times. You need a bunk.']])
      {
        const key = '_' + need
        if (save[need] < lim && !this[key]) {
          this[key] = 1
          this.ui.say(sentence)
        } else if (save[need] > lim + 15) this[key] = 0
      }
    } else {
      this.ui.target(null)
    }
    const snd = deep > .05 && this.player.moving > .4
      ? 1.2
      : this.player.crouch
      ? .25
      : this.player.moving > 2.5
      ? 1.5
      : this.player.moving > .4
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
    ;(this.adrift ||= new Drift(renderer, world)).update(this.paused ? 0 : dt, cur, pos, this.player.height)
    ;(this.beds ||= new Grow(renderer, world, save)).update(dt)
    ;(this.prints ||= new Prints(renderer, world, save)).update(this.paused ? 0 : dt, cur)
    this.ears ||= new Ears(this)
    this.acoustics.update()
    this.audio.grit = { worn: .3, green: .2, foul: .6 }[here?.cond] || 0
    this.ears.update(dt, this.paused || cur?.type === 'quiet' || cur?.type === 'core')
    if (this.tape && !this.tape.run()) this.tape = null
    this.rain.update(this.paused ? 0 : dt, cur)
    if (!this.paused) {
      this.steam.update(dt), this.react.update(dt), this.insects.update(dt, snd, this.lampOn
        ? pos => this.beamHits(pos)
        : null, this.lampOn, this.brood.danger)
    }
    this.ui.vitals(save)
    this.ui.state(this.lampOn, !!this.player.crouch)
    if (this.ui.touch && this.hop !== !!this.player.hurdle) {
      document.body.classList.toggle('hop', this.hop = !!this.player.hurdle)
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
    this.audio.shards = here && this.panes.near(this.player.pos)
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
    this.tracks.update(dt, deep, this.paused ? null : this.player.stepped)
    if (!this.paused) this.cats.update(dt)
    this.fauna.update(dt, (this.uproar = Math.max(0, (this.uproar || 0) - dt)) > 0
      ? 4
      : this.player.crouch
      ? .25
      : this.player.moving > 2.5
      ? 1.3
      : this.player.moving > .4
      ? .8
      : .35, pos => this.beamHits(pos))
    // lamp held low in the right hand; its bounce is one virtual light where the beam lands
    const dir = this.player.dir()
    const flash = renderer.flash
    const position = renderer.camera.position
    const cosine = Math.cos(this.player.yaw)
    const sine = Math.sin(this.player.yaw)
    this.lampDir ||= [...dir]
    for (let i = 0; i < 3; i++) this.lampDir[i] += (dir[i] - this.lampDir[i]) * Math.min(1, dt * 14)
    flash.pos.set(position.x + cosine * .2, position.y - .24, position.z - sine * .2)
    flash.dir.set(...this.lampDir).normalize()
    const tgt = this.lampOn ? (save.lamp > 0 ? 23 * Math.min(1, .25 + save.lamp / 20) * (this.near ?? 1) : 2.5) : 0
    flash.power += (tgt - flash.power) * Math.min(1, dt * 18)
    if (flash.power < .05) flash.power = 0
    if (this.beamed && !this.lampOn) this.parts.unlit()
    renderer.light.nobeam =
      !(this.beamed =
        this.lampOn) /* it dims over a few pictures, and must not get into the bounced light again meanwhile */
    if (this.dead) this.dead.light(flash)
    if (flash.power && !this.dead) {
      const from = [flash.pos.x + renderer.origin[0], flash.pos.y, flash.pos.z + renderer.origin[2]]
      const [distance, normal] = world.ray(from, dir, 12)
      this.wallT = normal ? distance : 9
      this.near = .3 + .7 * Math.min(1, Math.max(0, (distance - .5) / 4)) /* the iris closes down on near things */
      renderer.bounce.brightness = normal ? 5 * flash.power / 27 / (1 + distance * .35) : 0
      renderer.bounce.pos.set(from[0] - renderer.origin[0] + dir[0] * (distance - .15),
        from[1] + dir[1] * (distance - .15), from[2] - renderer.origin[2] + dir[2] * (distance - .15))
      if (normal) renderer.bounce.normal.set(...normal)
    }
    // which vista, if any, needs remembering
    let v = null
    let near = 1e9
    let round = false
    for (const nearRoom of world.rooms.values()) {
      const room = nearRoom.room
      if (!room.open && !room.out || room.type === 'tram') continue
      const x = Math.max(nearRoom.min[0] - pos[0], 0, pos[0] - nearRoom.max[0])
      const z = Math.max(nearRoom.min[2] - pos[2], 0, pos[2] - nearRoom.max[2])
      const distance = Math.hypot(x, z) + Math.abs(nearRoom.origin[1] - pos[1])
      if (room.out === 'all' && distance < 14) round = true
      if (distance < near && distance < 30) {
        near = distance
        v = room
      }
    }
    const thisKind = this.dead?.out?.kind ||
      (cur?.lock && (this.lock.use || this.lock.blow) ? cur.lock === 'z0' ? -1 : 1 : 0)
    {
      const flash = thisKind && !v ? { cz: cur?.cz ?? 0, depth: cur?.depth ?? 1, open: thisKind < 0 ? 'z0' : 'z1' } : v
      if (flash && !thisKind && round) {
        renderer.far.set(true, 0, 4000) /* bow and stern: the whole sky, and so far off that no hull is in it */
      } else if (flash) {
        const kind = thisKind || ((flash.open || flash.out) === 'z0' ? -1 : 1)
        renderer.far.set(true, thisKind ? 0 : kind, kind * 336 - (kind < 0 ? flash.cz : flash.cz + flash.depth) * CELL)
      } else {
        renderer.far.set(false, renderer.far.hemi, renderer.far.off)
      }
    }
    // Nothing with a view in sight, and none close by: then the picture may be a few metres old, and nothing is painted
    // while it is
    {
      let out = near < 8 || !!thisKind
      if (!out) {
        for (const id of world.visible) {
          const room = world.rooms.get(id)?.room
          if (room && room.type !== 'tram' && (room.open || room.out)) {
            out = true
            break
          }
        }
      }
      renderer.far.rest = !out && !renderer.ride
    }
    this.trams.update(this.paused && !this.going ? 0 : dt)
    renderer.env.sky = [.0015, .002, .003]
    const power = save.ship.power
    renderer.env.power = (.12 + .88 * Math.min(1, power / 28)) * (this.liftRide?.dark ?? 1) *
      (this.dip > 0 && Math.sin(this.elapsed * 17) > -.2 ? .4 : 1) *
      (power < 22 && Math.sin(this.elapsed * 3.1) * Math.sin(this.elapsed * 7.7) > .72 ? .35 : 1)
    renderer.env.fog = this.dead?.out
      ? 0
      : cur?.type === 'arbor'
      ? .0022
      : .009 + (cur && coldRoom(cur) ? .03 : 0) + .016 * condition.grime * .4 + .011 * ground.wet
    renderer.env.desat = this.dead?.mesh
      ? .25
      : clamp(1 - Math.min(save.health, save.warmth * 2, save.food * 4, save.water * 4) / 50, 0, 1) +
        (save.ship.air < 15 ? .3 : 0)
    renderer.env.fade = this.fade
    this.dive.update(dt, surf, bath > 0)
    // slow eyes: they open in the dark over many seconds and lose it quickly in the light. renderer.brightness is
    // measured from the picture itself
    const lum = renderer.brightness ?? .03
    const dark = clamp(1 - Math.log2(lum / .0012) / 4.6, 0, 1)
    const ease = (value, dark, up, down) =>
      value === undefined ? dark : value + (dark - value) * Math.min(1, dt * (dark > value ? up : down))
    this.eye = ease(this.eye, dark, .22, 1.8)
    const glare = clamp(Math.log2(lum / .07) / 2.6, 0, 1)
    this.glare = ease(this.glare, glare, 1.4, .8)
    const dusk = this.ui.opts?.dusk ??
      .4 /* his own setting: 0 = eyes that never get used to the dark, and no light but what lamps give */
    renderer.env.exposure = (1.1 + this.eye * 2.6 * dusk) * (1 - .5 * this.glare)
    renderer.env.amb = (.0015 + this.eye * this.eye * .03) * dusk
    let hum = 0
    for (const lamp of renderer.lamps.slice(0, 4)) {
      hum = Math.max(hum, lamp.brightness * .03 / (1 + Math.max(0, lamp.distance)))
    }
    audio.update(dt, { hush: cur?.type === 'quiet', pos, yaw: this.player.yaw, hum: Math.min(.05, hum), wet: ground.wet,
      power: power / 100, aft: clamp(1 - pos[0] / (SHIP.cellsLong * CELL), 0, 1) * (pos[1] < DECK * 3 ? 1 : .6) })
    if (renderer.frame % 4 === 0) this.later.shift()?.()
    renderer.render(dt)
    this.lightInfo.draw(dt)
    if (this.drawing?.now) this.drawn()
  }
}
