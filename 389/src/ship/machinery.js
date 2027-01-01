// Machines and whatever is worked at: terminals, racks, pumps, tanks, the life-support machines.
// Each is built in a frame of its own: x along the wall, y up, z into the room, the origin on the floor at the wall.
import { screen, keys, lights } from './controls.js'
import { desk } from './desk.js'
import { cable, dangling, pipe, valve, gauge, rose, gaugeFlat } from './fittings.js'
import { treadmill } from './gear.js'
import { MATERIAL, curve } from './geo.js'
import { clutter } from './loose.js'
import { DARK, BONE, RED, YEL, TEAL, OLIVE, COPPER } from './palette.js'
import { pile } from './pile.js'
import { PROPS } from './props.js'
import { sysOf, picture, caseOf } from './screens.js'
import { text } from './signs.js'
import { tank } from './tanks.js'
import { turbine } from './turbine.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, DIRT, LAMP, CERAMIC, GLOW, PAPER } = MATERIAL

// The four machines he keeps alive share a control cabinet; what stands beside it tells them apart from across the
// room.
const machineBody = {
  power(site, col) { // a generator: wound copper between ribs, three porcelain insulators
    const { geo } = site
    geo.set(PANEL, col, { rust: .7 }).cyl([-.3, .75, .55], [-.05, .75, .55], .46, .46, 26).cyl([.95, .75, .55], [1.15,
      .75, .55], .46, .46, 26)
    geo.set(STEEL, DARK, { rust: .6 }).cyl([-.05, .75, .55], [.95, .75, .55], .36, .36, 26)
    geo.cyl([1.15, .75, .55], [1.3, .75, .55], .2, .16, 18)
    geo.set(STEEL, [3.2, 1.45, .7], { rust: .15 })
    for (let i = 0; i < 3; i++) {
      for (let index = 0; index < (geo.low ? 2 : 4); index++) {
        geo.cyl([.02 + i * .31 + index * (geo.low ? .11 : .055), .75, .55], [
          .02 + i * .31 + index * (geo.low ? .11 : .055) + (geo.low ? .1 : .048),
          .75,
          .55
        ], .41, .41, 26)
      }
    }
    for (const x of [-.1, .85]) {
      geo.set(STEEL, DARK, { rust: .9 }).slab(x, .16, .3, x + .12, .5, .8, .01)
    }
    for (let i = 0; i < 3; i++) {
      const x = .1 + i * .32
      geo.set(CERAMIC, [1.5, 1.35, 1.1], { rust: .1 }).lathe(x, 1.12, .55, [[.05, 0], [.1, .03], [.05, .07], [.09, .1],
        [
          .045,
          .14
        ], [.08, .17], [.03, .21], [0, .22]], 16)
      geo.set(STEEL, [3, 1.4, .7], { rust: .2 })
      pipe(site, [[x, 1.33, .55], [x, 1.62, .5], [x, site.height, .2 + i * .06]], .018, COPPER)
    }
  },
  air(site, col) { // a scrubber: a fan behind a guard, and a wide duct going up
    const { geo } = site
    geo.set(PANEL, col, { rust: .7 }).slab(-.28, .16, .12, 1.25, 1.62, .8, .04)
    geo.set(STEEL, [.25, .26, .27], { rust: .3 }).cyl([.48, .88, .78], [.48, .88, .815], .6, .6, 30)
    geo.solid = false
    geo.set(STEEL, [1.2, 1.2, 1.15], { rust: .5 })
    for (let i = 0; i < 6; i++) {
      const angle = i * 1.047 + .3
      geo.push().move(.48, .88, .83).rotZ(angle)
      geo.push().move(.31, 0, 0).rotX(.5)
      geo.box(0, 0, 0, .46, .19, .012, .004)
      geo.pop()
      geo.pop()
    }
    geo.cyl([.48, .88, .82], [.48, .88, .88], .09, .07, 16)
    geo.set(STEEL, [.8, .8, .8], { rust: .7 })
    for (const index of geo.low ? [.22, .42, .61] : [.15, .27, .38, .5, .61]) {
      const points = []
      for (let i = 0; i <= 26; i++) {
        points.push([.48 + Math.cos(i * .2417) * index, .88 + Math.sin(i * .2417) * index, .92])
      }
      geo.tube(points, index > .6 ? .018 : .007, index > .6 ? 7 : 4)
    }
    for (let i = 0; i < 4; i++) {
      const y0 = i * .785
      geo.cyl([.48 + Math.cos(y0) * .61, .88 + Math.sin(y0) * .61, .92], [.48 - Math.cos(y0) * .61,
        .88 - Math.sin(y0) * .61, .92], .008, .008, 5)
    }
    geo.solid = true
    geo.set(PANEL, [.75, .8, .8], { rust: .6 }).slab(.1, 1.62, .18, .86, site.height, .66, .02)
    geo.set(STEEL, DARK, { rust: .7 })
    for (let y = 2; y < site.height; y += .7) geo.slab(.06, y, .14, .9, y + .05, .7, .008)
  },
  water(site, col) { // a pump: two pressure vessels and a sight glass with something still in it
    const { geo, dice } = site
    for (const x of [.05, .9]) {
      geo.set(PANEL, col, { rust: .7 }).lathe(x, .16, .5, [[.2, 0], [.34, .05], [.36, .14], [.36, 1.12], [.33, 1.24], [
        .22,
        1.33
      ], [0, 1.37]], 24)
      geo.set(STEEL, [1, .95, .9], { rust: .8 })
      for (const y of [.42, 1.1]) geo.cyl([x, y, .5], [x, y + .05, .5], .375, .375, 24)
      pipe(site, [[x, 1.5, .5], [x, 1.85, .45], [.47, 1.85, .4]], .05, COPPER)
    }
    pipe(site, [[.47, 1.85, .4], [.47, site.height, .3]], .07)
    const y = dice.between(.35, .75)
    geo.solid = false
    geo.set(GLOW, [.05, .3, .5], { variant: 1, rust: 0, grow: 0 }).cyl([.47, .5, .84], [.47, .5 + y, .84], .032, .032,
      12)
    geo.set(GLOW, [.02, .035, .045], { variant: 1, rust: 0, grow: 0 }).cyl([.47, .5 + y, .84], [.47, 1.38, .84], .032,
      .032, 12)
    geo.set(STEEL, [2.2, 1.6, .8], { rust: .2 })
    for (const place of [.44, 1.36]) {
      geo.cyl([.47, place, .84], [.47, place + .07, .84], .05, .05, 12).cyl([.47, place + .035, .84], [.47,
        place + .035, .5], .02, .02, 8)
    }
    for (const side of [-1, 1]) {
      geo.cyl([.47 + side * .045, .5, .87], [.47 + side * .045, 1.38, .87], .006, .006, 5)
    }
    geo.solid = true
  },
  heat(site, col) { // an exchanger: a block of fins with a red heart
    const { geo } = site
    geo.set(STEEL, DARK, { rust: .7 }).slab(-.28, .16, .12, 1.25, .34, .9, .02).slab(-.28, 1.36, .12, 1.25, 1.5, .9,
      .02)
    geo.set(GLOW, [1.1, .24, .04], { variant: 1, rust: 0, grow: 0 }).slab(-.2, .36, .42, 1.17, 1.34, .6, .01)
    geo.set(PANEL, col, { rust: .8 })
    const count = geo.low ? 13 : 19
    geo.dice.apart(() => {
      for (let i = 0; i < count; i++) {
        const x = -.25 + i * 1.46 / (count - 1)
        geo.slab(x, .34, .14, x + .022, 1.36, .88, .004)
      }
    })
    geo.set(STEEL, [3, 1.4, .7], { rust: .2 })
    for (const y of [.55, .85, 1.15]) geo.cyl([-.27, y, .8], [1.24, y, .8], .022, .022, 9)
    site.lamp([.5, .85, 1.15], [.9, .26, .06], 1, 3.4)
    pipe(site, [[.1, 1.5, .5], [.1, site.height, .4]], .09)
    pipe(site, [[.85, 1.5, .5], [.85, 1.95, .5], [1.3, 1.95, .3], [1.3, site.height, .3]], .06, COPPER)
  }
}

Object.assign(PROPS, {
  terminal(site) { // desk with CRT computer
    const { geo, dice } = site
    const on = dice.chance(.6)
    geo.collide = true
    geo.set(site.timber ? MATERIAL.TIMBER : PANEL, site.timber || site.tint2, { grow: .24 }).slab(-.8, .7, .05, .8, .75,
      .75, .012)
    geo.slab(-.78, 0, .08, -.42, .7, .7, .012)
    geo.collide = false
    geo.set(STEEL, DARK, { grow: .2 }).slab(.74, 0, .1, .78, .7, .14).slab(.74, 0, .64, .78, .7, .68)
    for (let i = 0; i < 3; i++) {
      geo.set(PANEL, site.tint2, { rust: .7 }).slab(-.76, .06 + i * .21, .69, -.44, .25 + i * .21, .715, .008)
      geo.set(STEEL).slab(-.65, .16 + i * .21, .715, -.55, .175 + i * .21, .735, .004)
    }
    geo.hit(0, .4, .4, 1.6, .8, .7)
    const sys = sysOf(site.type, site.seed, (site.nth || 0) + 1)
    const sid = dice.whole(0, 1e6)
    screen(site, .1, 1.02, .5, .42, .32, on, -.08, picture(sys), 1, caseOf(sys.system, sid))
    keys(site, .1, .75, .66, .46, .15)
    clutter(site, -.5, .75, .4, .4, .4, 3)
    clutter(site, .6, .75, .4, .25, .4, 2)
    cable(site, [.1, .8, .2], [.5, .05, .08], .1)
    cable(site, [.0, .8, .2], [-.3, .02, .06], .1)
    site.use('terminal', [.1, 1, .55], { sid, system: sys.system, hue: sys.hue, dark: on ? 0 : 1, pic: picture(sys) })
    site.surf([-.55, .76, .45])
    PROPS.chair(site, dice.between(-.2, .4), dice.between(.95, 1.3))
  },
  console(site) { // control desk with a bank of screens
    const { dice } = site
    desk(site, { screen, lights, keys, gaugeFlat, dangling })
    if (dice.chance(.7)) {
      site.use('terminal', [0, 1.3, .5], { sid: dice.whole(0, 1e6), system: 'ring', hue: 'green', place: 'bank' })
    }
    PROPS.chair(site, dice.between(-.6, .6), 1.35)
  },
  rack(site) { // server / equipment racks
    const { geo, dice } = site
    site.hold?.('volts', 0, 1.05, .33, 2.3, 2.1, .62)
    for (let index = -1; index <= 1; index++) {
      const x = index * .78
      geo.collide = true
      geo.set(STEEL, DARK, { occlusion: .5 }).slab(x - .36, 0, .05, x + .36, 2.1, .6, .01)
      geo.collide = false
      for (const width of [-.36, .33]) {
        geo.set(PANEL, site.tint2).slab(x + width, 0, .6, x + width + .03, 2.1, .66, .006)
      }
      let y = .08
      while (y < 1.95) {
        const height = dice.pick([.09, .13, .18, .27])
        if (!dice.chance(.18)) {
          geo.set(PANEL, dice.pick([DARK, [.5, .5, .5], site.tint2]), { rust: .4 }).slab(x - .32, y, .6, x + .32,
            y + height - .012, .64 + (dice.chance(.1) ? .12 : 0), .006)
          if (dice.chance(.7)) lights(site, x - .28, y + height * .4, .64, dice.whole(4, 12), 1, .03, .03)
          geo.set(STEEL).slab(x + .2, y + .02, .64, x + .28, y + height - .04, .66, .004)
        } else {
          dangling(site, [x + dice.between(-.2, .2), y + height, .6], .4, 3)
        }
        y += height
      }
      for (let j = 0; j < 4; j++) {
        cable(site, [x + dice.between(-.3, .3), dice.between(.5, 1.9), .65], [x + dice.between(-.3, .3),
          dice.between(.2, 1.6), .65], dice.between(.05, .4), .008,
          dice.pick([[1, 1, 1], [1, 2, 4.5], [5, 1, .8], [4, 3.4, .8]]))
      }
      cable(site, [x, 2.1, .3], [x + dice.between(-.3, .3), site.height, .2], -.1, .025)
    }
  },
  water(site) { // water reclaimer tap
    const { geo } = site
    geo.collide = true
    geo.set(PANEL, TEAL, { rust: .6 }).slab(-.35, 0, .02, .35, 1.7, .5, .03)
    geo.collide = false
    geo.set(STEEL, DARK, { occlusion: .4 }).slab(-.22, .8, .45, .22, 1.2, .51, .01)
    geo.set(STEEL, [1.4, 1.4, 1.3], { rust: .3 }).tube(curve([[0, 1.15, .5], [0, 1.18, .6], [0, 1.08, .62]], 6), .018,
      8)
    geo.slab(-.2, .74, .45, .2, .78, .72, .008)
    gauge(site, -.15, 1.42, .52)
    lights(site, .05, 1.4, .5, 4, 2, .05, .05)
    site.use('water', [0, 1.1, .6])
    pipe(site, [[.25, 1.7, .25], [.25, site.height - .3, .25], [1.4, site.height - .3, .25]], .035, COPPER)
    pipe(site, [[-.25, 1.7, .25], [-.25, site.height, .25]], .05)
  },
  tank(site) {
    for (const x of [-.75, .75]) tank(site, x, { pipe, valve, gauge, rose })
  },
  pipes(site) { // dense wall of pipework
    const { geo, dice } = site
    let x = -1.3
    while (x < 1.3) {
      const depth = dice.pick([.03, .045, .07, .11])
      const y = dice.between(.4, 1.6)
      const j = dice.chance(.5) ? dice.between(.2, .6) : 0
      const z = .1 + depth + dice.between(0, .15)
      pipe(site, j && x + j < 1.35
        ? [[x, 0, z], [x, y, z], [x + j, y, z], [x + j, site.height, z]]
        : [[x, 0, z], [x, site.height, z]], depth, dice.pick([DARK, DARK, COPPER, [.9, .5, .35], TEAL]),
        dice.chance(.3) ? PANEL : STEEL)
      if (dice.chance(.35))
        valve(site, x, dice.between(.9, 1.6), z + depth + .1, dice.between(.07, .14))
      if (dice.chance(.3)) gauge(site, x + .1, dice.between(1.3, 1.8), z + depth + .05)
      x += depth * 2 + dice.between(.06, .25)
    }
    geo.hit(0, 1.2, .2, 2.7, 2.4, .35)
  },
  machine(site, kind) { // a life-support machine the player can service
    const { geo, dice } = site
    kind = kind || dice.pick(['power', 'air', 'water', 'heat'])
    const col = { power: YEL, air: TEAL, water: [.5, .65, .95], heat: [1, .5, .3] }[kind]
    geo.collide = true
    geo.set(STEEL, DARK, { rust: .8 }).slab(-1.35, 0, .05, 1.35, .16, 1.15, .02)
    geo.set(PANEL, col, { rust: .8 }).slab(-1.25, .16, .1, -.35, 1.5, .95, .04)
    geo.collide = false
    geo.hit(0, .8, .6, 2.6, 1.6, 1)
    geo.dice.apart(() => machineBody[kind](site, col))
    text(geo, { power: 'POWER', air: 'AIR', water: 'WATER', heat: 'HEAT' }[kind], -.8, .6, .955, .15,
      col.map(v => v * .3), { ink: 0, width: .66 })
    geo.set(STEEL, DARK, { occlusion: .4 }).slab(-1.15, .85, .95, -.45, 1.4, .96, .003)
    gauge(site, -1, 1.25, .99)
    gauge(site, -.8, 1.25, .99)
    lights(site, -1.1, .95, .96, 8, 3, .06, .05)
    valve(site, -.55, 1.05, 1.08, .09)
    dangling(site, [-.4, 1.4, .98], .8, 4)
    cable(site, [-1.2, 1.4, .3], [-1.4, site.height - .1, .1], .2, .03)
    site.use('machine', [-.8, 1.1, 1], { kind })
    if (dice.chance(.4)) site.surf([.3, .18, 1.08])
  },
  hydro(site) { // grow tray, long since gone wild
    const { geo, dice } = site
    for (const y of [.55, 1.45]) {
      geo.set(PANEL, BONE, { rust: .5 }).slab(-1.346, y, .05, 1.346, y + .04, .75, .008)
      for (const z of [.05, .72]) geo.slab(-1.346, y, z, 1.346, y + .2, z + .03, .008)
      geo.set(DIRT, [1, 1, 1], { grow: 1 }).slab(-1.32, y + .04, .08, 1.32, y + .16, .72, .02)
      for (let i = 0; i < 9; i++) {
        site.plant([dice.between(-1.25, 1.25), y + .15, dice.between(.15, .65)], dice.between(.2, .5))
      }
      const variant = site.lampState(.8)
      geo.set(STEEL, DARK).slab(-1.2, y + .78, .3, 1.2, y + .83, .5, .006)
      // it hangs from the posts
      for (const x of [-1.33, 0, 1.33]) geo.slab(x - .015, y + .825, .06, x + .015, y + .85, .74, .003)
      geo.slab(-1.33, y + .83, .385, 1.33, y + .845, .415, .003)
      geo.set(LAMP, variant ? [1, .35, .75] : [.06, .05, .05], { variant }).cyl([-1.1, y + .765, .4], [1.1, y + .765,
        .4], .015, .015, 8, false)
      if (variant) site.lamp([0, y + .7, .55], [2.2, .75, 1.6], variant, 5)
    }
    for (const x of [-1.33, 0, 1.33]) {
      for (const z of [.06, .74]) {
        geo.set(STEEL, [.9, .85, .8], { rust: .8 }).slab(x - .02, 0, z - .02, x + .02, 2.3, z + .02, .004)
      }
    }
    geo.hit(0, .9, .4, 2.7, 1.8, .7)
    if (dice.chance(.7)) site.use('algae', [dice.between(-1, 1), .8, .7])
  },
  sump(site) { // bilge pump: a motor on a volute, two fat pipes, one wheel
    const { geo } = site
    geo.set(STEEL, DARK, { rust: .8 }).slab(-1, 0, .1, 1, .42, .95, .03)
    geo.set(PANEL, [.3, .55, .75], { rust: .8 }).cyl([-.75, .78, .52], [.1, .78, .52], .28, .28, 24)
    for (let i = 0; i < 9; i++) {
      geo.cyl([-.68 + i * .085, .78, .52], [-.66 + i * .085, .78, .52], .315, .315, 24)
    }
    geo.set(PANEL, [.3, .55, .75], { rust: .9 }).cyl([.22, .8, .52], [.62, .8, .52], .38, .38, 28).cyl([.1, .78, .52], [
      .24,
      .79,
      .52
    ], .12, .2, 16)
    geo.set(STEEL, [.9, .9, .9], { rust: .8 })
    for (let i = 0; i < 8; i++) {
      const y0 = i * .785
      geo.cyl([.6, .8 + Math.cos(y0) * .33, .52 + Math.sin(y0) * .33], [.65, .8 + Math.cos(y0) * .33,
        .52 + Math.sin(y0) * .33], .022, .022, 6)
    }
    pipe(site, [[.42, 1.1, .52], [.42, site.height, .52]], .13, [.55, .75, .85])
    pipe(site, [[.62, .8, .52], [.95, .8, .52], [.95, 0, .52]], .13, [.55, .75, .85])
    valve(site, .42, 1.55, .72, .16)
    geo.set(PANEL, BONE, { rust: .5 }).slab(-.85, 1.35, 0, -.2, 1.95, .14, .02)
    geo.set(CERAMIC, [.03, .03, .03], { rust: 0 }).cyl([-.68, 1.7, .14], [-.68, 1.7, .155], .1, .1, 18)
    geo.set(CERAMIC, RED, { rust: 0 }).cyl([-.36, 1.68, .14], [-.36, 1.68, .19], .045, .04, 14)
    lights(site, -.72, 1.45, .145, 3, 1, .1, .1)
    geo.hit(0, .6, .52, 2, 1.2, .85)
    site.use('sump', [0, 1.15, .8])
  },
  engine(site, list = 4, radius = 1) {
    turbine(site, list, radius, { pipe, valve, gauge, lights, dangling })
  },
  reactor(site, depth = 1.7) {
    const { geo, dice } = site
    const height = site.height
    pile(site, depth, { pipe, copper: COPPER, yellow: YEL, dark: DARK })
    for (const y of [2.8, height / 2, height - 2.8]) {
      site.lamp([depth * 1.4, y, 0], [.1, .8, 1], 40, 12), site.lamp([-depth * 1.4, y, 0], [.1, .8, 1], 40, 12)
    }
    for (let i = 0; i < 4; i++) {
      geo.push().rotY(i * 1.57 + .8).move(0, 0, depth * 1.75)
      geo.set(PANEL, OLIVE, { rust: .5 }).slab(-.42, .06, 0, .42, .92, .42, .02)
      geo.set(STEEL, DARK).slab(-.4, 0, .02, .4, .06, .4, .004)
      const was = geo.solid
      geo.solid = false
      for (const side of [-1, 1]) {
        geo.set(PANEL, OLIVE.map(v => v * .85), { rust: .5 }).slab(side * .2 - .185, .12, .42, side * .2 + .185, .82,
          .432, .006)
        for (let height = 0; height < 5; height++) {
          geo.set(STEEL, DARK).slab(side * .2 - .12, .18 + height * .035, .432, side * .2 + .12, .195 + height * .035,
            .438, .001)
        }
        geo.set(STEEL, [1.6, 1.2, .7], { rust: .2 }).cyl([side * .05, .55, .432], [side * .05, .55, .46], .016, .014, 8)
      }
      geo.push().move(0, .92, .21).rotX(.42)
      geo.set(PANEL, OLIVE.map(v => v * 1.15), { rust: .4 }).slab(-.424, -.1, -.24, .424, .1, .22, .015)
      for (let index = 0; index < 3; index++) {
        const x = -.27 + index * .27
        geo.set(STEEL, [1.5, 1.45, 1.3], { rust: .2 }).cyl([x, .1, -.09], [x, .118, -.09], .095, .09, 20)
        geo.set(CERAMIC, [1.1, 1.05, .9], { rust: 0, grow: 0, variant: 2 }).cyl([x, .118, -.09], [x, .12, -.09], .078,
          .078, 20)
        const angle = dice.between(-1.1, 1.1)
        geo.set(STEEL, [.7, .08, .05], { rust: 0 }).push().move(x, .122, -.09).rotY(angle).slab(-.003, 0, -.066, .003,
          .002, .014, 0).pop()
      }
      for (let index = 0; index < 6; index++) {
        const left = dice.chance(.5)
        geo.set(LAMP, left ? dice.pick([[1, .25, .1], [.3, 1, .5], [1, .7, .2]]) : [.1, .08, .07], {
          variant: left ? dice.whole(1, 9) : 0
        })
          .cyl([-.3 + index * .12, .1, .11], [-.3 + index * .12, .115, .11], .016, .014, 8)
      }
      geo.pop()
      geo.solid = was
      geo.hit(0, .5, .21, .84, 1, .42)
      geo.pop()
    }
    site.use('machine', [0, 1.2, depth * 1.8], { kind: 'power' })
  },
  // tall, white and rounded, humming if there is anything to hum with. Beside it the dry stores
  fridge(site) {
    const { geo, dice: roomDice } = site
    const on = site.lampState(.6)
    const painted = { rust: .35, grow: .36, variant: 4 }
    const ENAMEL = [.93, .92, .88]
    const dice = diceFor('fridge', site.seed)
    geo.hit(-.5, 1, .34, .84, 2, .66)
    geo.hit(.5, 1.05, .3, .92, 2.1, .56)
    geo.set(CERAMIC, ENAMEL, painted).slab(-.9, .06, .02, -.1, 1.95, .1, .02).slab(-.9, .06, .04, -.86, 1.95, .6, .012)
      .slab(-.14, .06, .04, -.1, 1.95, .6, .012).slab(-.9, 1.89, .04, -.1, 1.95, .6, .02).slab(-.9, .06, .04, -.1, .14,
        .6, .015)
    geo.solid = false
    geo.set(CERAMIC, [.75, .8, .8], { rust: 0, grow: .2, variant: 4 })
    for (const y of [.52, .9, 1.28, 1.6]) geo.slab(-.86, y, .1, -.14, y + .008, .54, .001)
    geo.set(LAMP, on ? [.85, .95, 1] : [.09, .09, .09], { rust: 0, grow: 0, variant: on ? 1 : 0 }).slab(-.62, 1.872, .3,
      -.38, 1.888, .36, 0)
    const id = site.part([-.9, 1, .61], 'door', () => {
      geo.set(CERAMIC, ENAMEL, painted).slab(-.9, .1, .61, -.1, 1.95, .68, .03)
      geo.set(STEEL, [1.6, 1.6, 1.6], { rust: .2 }).tube(
        curve([[-.2, .95, .68], [-.2, .98, .735], [-.2, 1.32, .735], [-.2, 1.35, .68]], 8),
        .012,
        8
      )
      geo.set(CERAMIC, [.7, .14, .1], { rust: 0, grow: 0, variant: 2 }).slab(-.78, 1.62, .679, -.6, 1.655, .684, .001)
      geo.set(PAPER, [1, .95, .8], { rust: 0, variant: dice.whole(8, 15) }).slab(-.7, 1.12, .68, -.45, 1.45, .682, 0)
    }, { to: -1.8, at: [-.42, 1.2, .7], name: 'fridge', hum: 1,
      glow: on ? [[-.5, 1.6, .62], [.75, .9, 1], 3.4] : null })
    for (let i = 0; i < 13; i++) {
      const y = [.148, .528, .908, 1.288, 1.608][i % 5]
      const x = -.77 + (i * .37 % 1) * .54
      const high = dice.between(.07, .22)
      const tint = dice.pick([[.9, .88, .8], [.5, .62, .3], [.75, .3, .16], [.35, .5, .6], [.85, .65, .25]])
      if (!dice.chance(.75)) continue
      i % 3
        ? geo.set(CERAMIC, tint, { rust: 0, grow: .5 }).lathe(x, y, .3 + (i % 2) * .1, [[0, 0], [.04, 0], [.04,
          high * .65], [
          .018,
          high * .85
        ], [.018, high], [0, high]], 12)
        : geo.set(MATERIAL.MOSS, [.9, 1, .6], { rust: 0 }).blob(x, y, .34, .07, .035, .06, 9, .3, true)
    }
    site.stash([-.3, .91, .44], id)
    geo.solid = true
    geo.set(PANEL, site.tint2, { rust: .4 }).slab(.06, 0, .02, .94, 2.1, .06, .008).slab(.06, 0, .04, .08, 2.1, .5,
      .005)
      .slab(.92, 0, .04, .94, 2.1, .5, .005).slab(.06, 2.07, .04, .94, 2.1, .5, .005).slab(.06, 0, .04, .94, .1, .5,
        .005)
    geo.solid = false
    for (const y of [.5, .9, 1.3, 1.7]) geo.slab(.08, y, .05, .92, y + .015, .46, .002)
    const ids = [-1, 1].map(side =>
      site.part([.5 + side * .43, 1, .5], 'door', () => {
        geo.set(PANEL, site.tint2, { rust: .45 }).slab(side < 0 ? .07 : .503, .1, .5, side < 0 ? .497 : .93, 2.07, .52,
          .006)
        geo.set(STEEL, [1.2, 1.2, 1.2]).slab(.5 + side * .05 - .008, 1, .52, .5 + side * .05 + .008, 1.18, .54, .004)
      }, { to: side * 1.75, at: [.5 + side * .2, 1.15, .54], name: 'cupboard' })
    )
    for (let i = 0; i < 24; i++) {
      const y = [.1, .515, .915, 1.315, 1.715][i % 5]
      const x = .16 + (i * .618 % 1) * .68
      const radius0 = dice.between(.035, .05)
      const high = dice.between(.09, .14)
      const tint = dice.pick([[1, .9, .65], [.75, .25, .14], [.35, .5, .32], [.8, .6, .25]])
      if (dice.chance(.7)) {
        geo.set(STEEL, [1.3, 1.3, 1.25], { rust: .5 }).cyl([x, y, .28], [x, y + high, .28], radius0, radius0, 14).set(
          PAPER,
          tint,
          {
            rust: 0,
            variant: 99
          }
        ).cyl([x, y + .012, .28], [x, y + high - .012, .28], radius0 + .001, radius0 + .001, 14, false)
      }
    }
    geo.solid = true
    site.stash([.32, .92, .42], ids[0])
    site.stash([.7, .92, .42], ids[1])
    if (roomDice.chance(.4)) site.surf([.5, 2.1, .3])
  },
  airlock(site) { // inner door of a lock, with its warning lamp
    const { geo } = site
    geo.set(STEEL, [.9, .9, .9], { rust: .6 }).cyl([0, 1.2, .02], [0, 1.2, .16], 1.18, 1.12, 40)
    geo.set(PANEL, [1.3, .85, .15], { rust: .6 }).cyl([0, 1.2, .16], [0, 1.2, .24], .95, .92, 40)
    geo.set(GLOW, [.02, .025, .03], { rust: 0 }).cyl([0, 1.45, .24], [0, 1.45, .26], .22, .2, 24)
    valve(site, 0, .9, .34, .26)
    for (let i = 0; i < 10; i++) {
      const y0 = i * .628
      geo.set(STEEL, [1.2, 1.2, 1.2]).cyl([Math.cos(y0) * 1.04, 1.2 + Math.sin(y0) * 1.04, .14], [Math.cos(y0) * 1.04,
        1.2 + Math.sin(y0) * 1.04, .2], .04, .04, 8)
    }
    geo.set(LAMP, [1, .12, .05], { variant: 90 }).blob(0, 2.55, .15, .06, .06, .06, 10, 0)
    site.lamp([0, 2.5, .4], [1, .15, .06], 90, 5)
    geo.hit(0, 1.2, .14, 2.4, 2.4, .3)
    site.use('airlock', [0, 1.2, .5], site.lock ? { outer: 1 } : {})
  },
  treadmill(site) {
    for (const x of [-.7, .7]) {
      treadmill(site, x)
      site.use('tread', [x, .81, 1.05], { facing: [0, 0, -1] })
    }
  }
})
