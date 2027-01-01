// Rules of the world: needs, ship systems, things to use, and the small signs that you may not be alone.
import { luckOf, seedPlay, numberOf } from '../lib/chance.js'
import { setBay, OPT, CELL, DECK, field } from '../ship/core.js'
import { Death } from './death.js'
import { fresh, loadSave, lives, saveKey } from './save.js'
import { restart, tick } from '../lib/clock.js'
import { World } from './world.js'
import { Grid } from './grid.js'
import { Sheets } from './sheets.js'
import { Trams } from './tram.js'
import { Player } from './player.js'
import { ShipMap, MiniMap, mapPanel } from './map.js'
import { Robots } from './robots.js'
import { Air } from './air.js'
import { Fauna } from './fauna.js'
import { Cats, COATS } from './cats.js'
import { Perch } from './perch.js'
import { Brood } from './brood.js'
import { Weavers } from './weaver.js'
import { Walkers } from './walkers.js'
import { Tracker } from './tracker.js'
import { Hideouts } from './hide.js'
import { DoorLights } from './doorlights.js'
import { Impacts } from './impact.js'
import { Parts } from './parts.js'
import { Shards } from './shards.js'
import { Panes } from './panes.js'
import { Sensors } from './sensors.js'
import { Dive } from './dive.js'
import { Goals } from './goals.js'
import { Body } from './body.js'
import { Stream } from './stream.js'
import { Showers } from './showers.js'
import { Laundry } from './laundry.js'
import { Fountains } from './fountain.js'
import { Replicators } from './replicator.js'
import { LightInfo } from './lightinfo.js'
import { Drink } from './drink.js'
import { Record } from './record.js'
import { Deeds } from './deeds.js'
import { Lock } from './outside.js'
import { Warmth } from './warmth.js'
import { RailArms } from './railarm.js'
import { Lofts } from './loft.js'
import { Tracks } from './tracks.js'
import { Glass } from './glass.js'
import { Windups } from './windup.js'
import { Birds } from './birds.js'
import { Boots } from './boot.js'
import { Speak } from './speak.js'
import { Sky } from './sky.js'
import { Balls } from './balls.js'
import { Arms, GUNS } from './arms.js'
import { Insects } from './insects.js'
import { Steam } from './steam.js'
import { React } from './react.js'
import { Gore } from './gore.js'
import { Loader } from './loader.js'
import { Drips } from './drips.js'
import { Still } from './still.js'
import { Rain } from './rain.js'
import { Acoustics } from './acoustics.js'
import { Crane } from './crane.js'
import { Chalk } from './chalk.js'
import { Parlour } from './parlour.js'
import { Cinema } from './cinema.js'
import { Wicks } from './wicks.js'
import { Booth } from './booth.js'
import { Post } from './post.js'
import { Fishing } from './fishing.js'
import { Pack } from './pack.js'
import { startRoom } from '../ship/layout.js'
import { hisBay, COND, sectionName } from '../ship/plan.js'
import { PLAN as SHIP } from '../ship/sections.js'
import { shapeOf } from './itemshapes.js'
import { placeItems, deadTap, dropNew, dropMesh, give, take, playTape, consume } from './taking.js'
import { beamHits, find } from './finding.js'
import { hurt, water, live, watch, complain } from './living.js'
import { unscope, sitting, scoping, drawn } from './pastimes.js'
import { useOf } from './using.js'
import { standIn, cap, devPanel } from './dev.js'
import { useComputer } from '../computer/index.js'
import { TABS, $ } from './ui.js'
import { tremble, shine, vista, view } from './looking.js'
import { arrive, roomSounds, hint, discover } from './arriving.js'
import { liftTick } from './riding.js'
import { Drift } from './drift.js'
import { Grow } from './grow.js'
import { Prints } from './prints.js'
import { Ears } from './hear.js'
import { clamp } from '../lib/numbers.js'

const luck = luckOf('game')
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
  shapeOf(kind, seed) {
    return shapeOf(this, kind, seed)
  }
  placeItems(room, only) {
    return placeItems(this, room, only)
  }
  deadTap(u) {
    return deadTap(this, u)
  }
  dropNew(room, kind, pos, number) {
    return dropNew(this, room, kind, pos, number)
  }
  dropMesh(item) {
    return dropMesh(this, item)
  }
  beamHits(spot) {
    return beamHits(this, spot)
  }
  find() {
    return find(this)
  }

  tally(what, count = 1) {
    const tally = this.save.tally ||= {}
    return tally[what] = (tally[what] || 0) + count
  }
  give(kind, count) {
    return give(this, kind, count)
  }
  take(item) {
    return take(this, item)
  }
  hurt(damage, from, who) {
    return hurt(this, damage, from, who)
  }
  unscope() {
    return unscope(this)
  }
  playTape(i) {
    return playTape(this, i)
  }
  useOf(use) {
    return useOf(this, use)
  }

  condAt() {
    return COND[this.world.rooms.get(this.world.current?.id)?.cond] || COND.worn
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
  terminal(u) {
    return useComputer(this, u)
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
        screen.bag(this, kind => consume(this, kind), done)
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
    this.fade += (this.fadeTo - this.fade) * Math.min(1, dt * 1.6)
    const tour = this.tour?.on && this.paused
    const inp = (tour ? this.tour.step(dt) : this.input?.poll()) || { x: 0, y: 0 }
    const here = world.rooms.get(world.current?.id)
    const { tub, bath, surf, deep } = water(this, here)
    const chill = this.player.swim ? 1.3 : Math.min(1.3, deep)
    const weak = this.pack.slow * (save.health < 30 || save.rest < 8 ? .7 : 1) * (this.weavers.numb > 0 ? .62 : 1) /
      (this.player.swim ? 1 : 1 + deep * 2.2)
    const origin = [...pos]
    this.player.surf = surf
    this.player.minH = deep > .4 && deep < 1.5 && !this.player.swim ? deep + .38 : 0
    if (!this.paused) {
      if (this.sit) {
        sitting(this, dt, inp)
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
    if (this.sit?.scope) scoping(this)
    tremble(this, dt)
    if ((save.asleep || this.wakingLine === 3) && !this.paused) this.waking(dt)
    const cur = world.current
    const ground = field(pos[0], pos[1], pos[2])
    const condition = this.condAt()
    ground.growth *= condition.plants
    ground.wet = Math.min(1, ground.wet * condition.wet * 1.2 + deep * 3)
    renderer.env.wade = (renderer.env.wade || 0) +
      ((deep > .05 ? Math.min(1, this.player.moving / 1.4) : 0) - (renderer.env.wade || 0)) * Math.min(1, dt * 3)
    arrive(this, cur, { tub, bath, deep })
    if (cur && !this.paused) roomSounds(this, cur, dt)
    if (!this.paused) { // one ship hour is two and a half minutes
      // by his own feet: being set down somewhere else gives him a new `pos`, and this is still the old one
      const walked = Math.hypot(pos[0] - origin[0], pos[2] - origin[2])
      if (!live(this, dt, cur, { tub, bath, deep, chill, running: inp.run, walked })) return this.death.go()
      watch(this, dt)
      liftTick(this, dt)
      if (this.brood.danger > 0) this.hintT = Math.max(this.hintT, 30)
      if (save.health > 45) this.low = 0
      if ((this.hintT -= dt) < 0) {
        this.hintT = 140 + luck.random() * 260
        hint(this)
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
      if (cur && world.rooms.has(cur.id) && !this.map.known(cur.id)) discover(this, cur)
      if ((this.saveT += dt) > 15) {
        this.saveT = 0
        this.store()
      }
      if (!this.nearWait || (this.nearWait -= dt) < 0) {
        this.nearWait = .1
        this.ui.target(this.find())
        this.mini.update(cur)
      }
      complain(this)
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
    shine(this, dt)
    vista(this, cur)
    this.trams.update(this.paused && !this.going ? 0 : dt)
    view(this, dt, cur, condition, ground.wet)
    this.dive.update(dt, surf, bath > 0)
    let hum = 0
    for (const lamp of renderer.lamps.slice(0, 4)) {
      hum = Math.max(hum, lamp.brightness * .03 / (1 + Math.max(0, lamp.distance)))
    }
    audio.update(dt, { hush: cur?.type === 'quiet', pos, yaw: this.player.yaw, hum: Math.min(.05, hum), wet: ground.wet,
      power: save.ship.power / 100,
      aft: clamp(1 - pos[0] / (SHIP.cellsLong * CELL), 0, 1) * (pos[1] < DECK * 3 ? 1 : .6) })
    if (renderer.frame % 4 === 0) this.later.shift()?.()
    renderer.render(dt)
    this.lightInfo.draw(dt)
    if (this.drawing?.now) drawn(this)
  }
}
