// What rooms are furnished with: chairs, tables, shelves, chests and cupboards.
// Each is built in a frame of its own: x along the wall, y up, z into the room, the origin on the floor at the wall.
import { pillow } from './bedding.js'
import { cell } from './cells.js'
import { screen } from './controls.js'
import { cushion } from './cushion.js'
import { pipe, rose } from './fittings.js'
import { weights } from './gear.js'
import { MATERIAL, PLAN, curve } from './geo.js'
import { ARM } from './guns.js'
import { basin, deskchair, schoolchair } from './home.js'
import { bookcase, pew } from './joiner.js'
import { clutter, crate } from './loose.js'
import { made } from './made.js'
import { DARK, BONE, RED, TEAL } from './palette.js'
import { PROPS } from './props.js'
import { body } from './shops.js'
import { text } from './signs.js'
import { workbench } from './tools.js'
import { couch } from './ward.js'
import { lavatory } from './lavatory.js'
import { Dice, diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FABRIC, DIRT, LAMP, CERAMIC, GLOW, PAPER, TIMBER } = MATERIAL

// a laminate door: raised frame round a panel, a bar handle on two feet, two hinges
const front_ = (geo, tint, left, right, height, knobX, knobY, up) => {
  const broad = right - left
  const painted = { rust: .3, grow: .16, variant: 4 }
  const width = .05
  geo.set(CERAMIC, tint.map(v => v * .92), painted).slab(left, 0, 0, right, height, .015, .003)
  geo.set(CERAMIC, tint, painted).slab(left, 0, .015, left + width, height, .021, .002).slab(right - width, 0, .015,
    right, height, .021, .002).slab(left + width, 0, .015, right - width, width, .021, .002).slab(left + width,
      height - width, .015, right - width, height, .021, .002)
  geo.set(STEEL, [1.2, 1.2, 1.15], { rust: .3, grow: .05 })
  const x0 = y0 => up ? [knobX, knobY + y0, .05] : [knobX + y0, knobY, .05]
  geo.tube([[...x0(0).slice(0, 2), .02], x0(0), x0(.12), [...x0(.12).slice(0, 2), .02]], .0065, 6)
}

const front = (...args) => made('wood', front_, args)

Object.assign(PROPS, {
  chair(site, x = 0, z = 1) {
    const { geo, dice } = site
    if (Math.min(site.width, site.depth) <= 4) z = Math.min(z, .92)
    geo.push().move(x, 0, z).rotY(dice.between(-1.2, 1.2))
    const down = dice.chance(.25)
    const [foot, top] = deskchair(site)
    if (down) {
      site.part([0, .25, 0], 'tip', () => {
        geo.push().move(0, .25, 0).rotX(1.5)
        foot()
        top()
        geo.pop()
      }, { axis: [1, 0, 0], to: -1.5, slide: [0, -.25, 0], name: 'chair' })
      geo.move(0, .25, 0).rotX(1.5)
    } else {
      foot()
      site.part([0, 0, 0], 'spin', top, { at: [0, .6, .1], name: 'chair' })
    }
    geo.hit(0, .4, 0, .35, .8, .35)
    geo.pop()
  },
  shelf(site) {
    const { geo, dice } = site
    const width = 2.6
    geo.set(PANEL, site.tint2, { rust: .8 })
    for (const x of [-width / 2, 0, width / 2]) {
      for (const z of [.08, .55]) {
        geo.set(STEEL, [.9, .8, .7], { rust: .85 }).slab(x - .02, 0, z - .02, x + .02, 2.05, z + .02, .003)
      }
    }
    for (const y of [.15, .75, 1.35, 1.95]) {
      const sag = dice.chance(.12) ? dice.between(-.12, .12) : 0
      geo.push().rotZ(sag * .5)
      geo.set(STEEL, [1, .95, .85], { rust: .8 }).slab(-width / 2, y, .06, width / 2, y + .03, .57, .004)
      let x = -width / 2 + .2
      while (x < width / 2 - .2) {
        const width = dice.between(.2, .5)
        if (dice.chance(.6)) {
          crate(site, x + width / 2, y + .03, .32, width, dice.between(.15, .42), .4)
        } else {
          clutter(site, x + width / 2, y + .03, .32, width * .8, .3, 2)
          if (dice.chance(.4)) site.surf([x + width / 2, y + .05, .42])
        }
        x += width + .06
      }
      geo.pop()
    }
    geo.hit(0, 1, .32, width, 2, .5)
  },
  crates(site) {
    const { geo, dice } = site
    let x = -1.2
    while (x < 1.2) {
      const width = dice.between(.6, 1)
      const depth = dice.between(.6, .9)
      let y = 0
      for (let index = dice.whole(1, 3); index--;) {
        const height = dice.between(.45, .7)
        geo.push().move(x + width / 2, 0, .1 + depth / 2).rotY(dice.between(-.12, .12))
        const firstIndex = geo.indexCount
        const kind = crate(site, 0, y, 0, width * .95, height, depth)
        geo.hit(0, y + height / 2, 0, width, height, depth)
        if (!index && kind === 'wood') {
          site.crates?.push({ ranges: [firstIndex, geo.indexCount], pos: geo.point([0, y, 0]),
            size: [width, height, depth], hit: geo.colliders.length - 6 })
        }
        geo.pop()
        y += height
      }
      if (dice.chance(.5)) site.surf([x + width / 2, y + .02, .1 + depth / 2])
      x += width + dice.between(.05, .4)
    }
  },
  medbed(site) {
    const { dice } = site
    couch(site)
    screen(site, -1.1, 1.5, .4, .34, .26, dice.chance(.5))
    if (dice.chance(.6)) site.surf([-.1, .73, 1.4])
  },
  // steel drawers on a plinth, a wooden top with a vice, what is used most on hooks above
  toolchest(site) {
    const { geo, dice } = site
    const tint = dice.pick([[.6, .12, .08], [.16, .32, .42], [.85, .6, .12], [.3, .36, .3]])
    const worn = { rust: .7 }
    geo.set(STEEL, DARK, worn).slab(-1.2, 0, .05, 1.2, .1, .55, .01)
    geo.set(PANEL, tint, worn).slab(-1.24, .1, .03, 1.24, .88, .55, .012)
    geo.set(MATERIAL.TIMBER, [1.05, .8, .55], { rust: 0, grow: .1 }).slab(-1.3, .88, .02, 1.3, .94, .64, .01)
    geo.hit(0, .47, .32, 2.56, .94, .6)
    const was = geo.solid
    geo.solid = false
    for (let i = 0; i < 3; i++) {
      for (let j = 0, y = .13; j < (i === 1 ? 5 : 4); j++) {
        const height = i === 1 ? .142 : [.1, .14, .2, .275][3 - j]
        const x = -.8 + i * .8
        const id = site.part([x, y + height / 2, .55], 'slide', () => {
          geo.set(PANEL, tint.map(v => v * .88), worn).slab(x - .37, y, .55, x + .37, y + height - .008, .572, .004)
          geo.set(STEEL, [1.3, 1.3, 1.3], { rust: .4 }).slab(x - .3, y + height - .035, .572, x + .3, y + height - .022,
            .592, .003)
          geo.set(STEEL, DARK, worn).slab(x - .35, y + .01, .2, x + .35, y + .016, .55, 0)
        }, { slide: [0, 0, dice.between(.2, .32)], open: dice.chance(.08) ? 1 : 0, at: [x, y + height / 2, .58],
          name: 'drawer' })
        if (j === 2) site.stash([x, y + .02, .45], id)
        y += height
      }
    }
    geo.push().move(.98, .94, .46)
    geo.set(STEEL, [.5, .62, .7], worn).slab(-.07, 0, -.09, .07, .05, .09, .01).slab(-.055, .05, -.05, .055, .15, 0,
      .008)
      .slab(-.055, .05, .035, .055, .15, .075, .008).cyl([0, .08, .07], [0, .08, .2], .012, .012, 8).cyl([-.08, .08,
        .19], [.08, .08, .19], .006, .006, 6)
    geo.pop()
    geo.set(PANEL, [.62, .64, .58], worn).slab(-1.2, 1.18, .02, 1.2, 1.98, .04, .004)
    for (let i = 0; i < 15; i++) {
      const x = -1.08 + i * .155
      const column = i % 5
      const y = 1.86
      if (dice.chance(.22)) {
        geo.set(STEEL, DARK, worn).cyl([x, y, .04], [x, y, .07], .004, .004, 5)
        continue
      }
      geo.set(STEEL, [1.15, 1.15, 1.18], { rust: .45 })
      if (column === 0) {
        const length = dice.between(.2, .42)
        geo.slab(x - .011, y - length, .05, x + .011, y, .058, .003).cyl([x, y, .05], [x, y, .06], .024, .024, 10).cyl([
          x,
          y - length,
          .05
        ], [x, y - length, .06], .022, .022, 10)
      } else if (column === 1) {
        geo.slab(x - .055, y - .03, .045, x + .055, y + .015, .085, .006)
        geo.set(MATERIAL.TIMBER, [1.3, .95, .6], { rust: 0, grow: .1 }).cyl([x, y - .32, .065], [x, y - .03, .065],
          .014, .011, 8)
      } else if (column === 2) {
        geo.cyl([x, y - .22, .055], [x, y - .08, .055], .004, .004, 6)
        geo.set(CERAMIC, dice.pick([[.8, .15, .1], [.9, .65, .1], [.15, .3, .5]]), { rust: 0, variant: 2 }).cyl([x,
          y - .08, .055], [x, y + .02, .055], .014, .016, 10)
      } else if (column === 3) {
        for (const side of [-1, 1]) {
          geo.tube(
            curve([[x + side * .012, y, .055], [x + side * .004, y - .06, .055], [x + side * .035, y - .13, .055], [
              x + side * .026,
              y - .22,
              .055
            ]], 8),
            .007,
            6
          )
        }
      } else {
        geo.slab(x - .05, y - .3, .05, x + .05, y - .06, .053, .001)
        geo.set(MATERIAL.TIMBER, [1.1, .7, .4], { rust: 0, grow: .1 }).slab(x - .045, y - .06, .045, x + .045, y + .03,
          .062, .008)
      }
    }
    clutter(site, -.2, .94, .36, 1.7, .35, 6)
    geo.solid = was
    site.surf([dice.between(-.9, .6), .95, .4])
  },
  cabinet(site) {
    // what the old, closed front took: the rest of the room must not change
    const { geo, dice: roomDice } = site
    geo.hit(0, .425, .285, 2.4, .85, .53)
    {
      const was = [geo.solid, geo.dice]
      for (let i = 0; i < 9; i++) geo.dice.random()
      geo.dice = diceFor('cupboard front', site.seed)
      geo.solid = false
      geo.set(CERAMIC, site.tint2, { rust: .3, grow: .2, variant: 4 }).slab(-1.2, 0, .02, 1.2, .1, .53, .006).slab(-1.2,
        .1, .02, 1.2, .85, .05, .004).slab(-1.2, .815, .02, 1.2, .85, .55, .006)
      for (let i = 0; i < 5; i++) {
        const x = i ? i === 4 ? 1.19 : -.6 + (i - 1) * .6 : -1.19
        geo.slab(x - .012, .09, .04, x + .012, .83, .548, .004)
      }
      geo.set(CERAMIC, site.tint2.map(v => v * .8), { rust: .3, grow: .1, variant: 4 }).slab(-1.18, .46, .05, 1.18,
        .474, .46, .002)
      geo.solid = true
      geo.slab(-1.15, .02, .06, 1.15, .08, .5, 0)
      ;[geo.solid, geo.dice] = was
    }
    geo.set(CERAMIC, [.6, .62, .6], { rust: .2, grow: .16, variant: 4 }).slab(-1.22, .85, .02, 1.22, .89, .58, .01)
    {
      const was = [geo.dice, geo.solid]
      geo.dice = diceFor('worktop', site.seed)
      geo.solid = false
      geo.slab(-1.22, .89, .02, 1.22, .97, .038, .004)
      geo.set(STEEL, [1.1, 1.1, 1.05], { rust: .4, grow: .1 }).slab(-1.222, .852, .578, 1.222, .888, .584, .001)
      geo.set(RUBBER, [.3, .3, .3], { rust: 0, grow: .1 }).slab(-1.19, 0, .5, 1.19, .09, .505, 0)
      ;[geo.dice, geo.solid] = was
    }
    for (let i = 0; i < 4; i++) { // hung in pairs, so two open away from each other
      const x0 = -1.18 + i * .6
      const list = i % 2 === 0
      const halfX = list ? x0 : x0 + .56
      const dice = diceFor('shelf', site.seed, i, ...geo.spot([x0, 0, 0]))
      const open = dice.chance(.12)
      const angle = (open ? dice.between(.3, 1.5) : 0) * (list ? -1 : 1)
      const jam = !open && dice.chance(.07)
      geo.own(dice)
      const id = site.part([halfX, .1, .555], 'door', () => {
        geo.push().move(halfX, .1, .555)
        if (open) geo.rotY(angle)
        const back = list ? 0 : -.56
        const innerFront = list ? .43 : -.53
        front(geo, site.tint2, back, back + .56, .71, innerFront, .655, 0)
        geo.pop()
      }, { to: open ? -angle : list ? -1.7 : 1.7, open, jam, at: [x0 + .28, .47, .58], name: 'cupboard' })
      for (const y of [.1, .474]) {
        for (let j = 0; j < 3; j++) {
          const x = x0 + .11 + j * .17
          const roll = dice.random()
          if (roll < .3) {
            geo.set(STEEL, dice.pick([[1.2, 1.2, 1.18], [1.8, 1, .55], [.4, .4, .42]]), { rust: .4, grow: 0 }).lathe(x,
              y, .3, [[0, 0], [.075, 0], [.08, .01], [.08, dice.between(.07, .15)], [.074, .1], [.07, .012], [0, .01]],
              14)
          } else if (roll < .5) {
            geo.set(CERAMIC, dice.pick([[.95, .93, .86], [.5, .62, .7], [.85, .7, .45]]), { rust: .05, grow: 0 })
            for (let count = dice.whole(2, 7), height = 0; height < count; height++) {
              geo.lathe(x, y + height * .012, .3, [[0, 0], [.045, 0], [.082, .014], [.08, .018], [.04, .006], [0,
                .006]], 14)
            }
          } else if (roll < .68) {
            geo.set(STEEL, dice.pick([[.9, .3, .2], [.3, .55, .4], [.9, .75, .35]]), { rust: .5, grow: 0 }).cyl([x, y,
              .28], [x, y + .11, .28], .038, .038, 14)
          }
        }
      }
      geo.back()
      if (!open) site.stash([x0 + .3, .48, .42], id, jam)
    }
    geo.set(CERAMIC, site.tint2, { rust: .3, grow: .2, variant: 4 }).slab(-1.2, 1.5, .02, 1.2, 2.2, .06, .006).slab(
      -1.2,
      1.5,
      .02,
      1.2,
      1.52,
      .335,
      .004
    ).slab(-1.2, 2.18, .02, 1.2, 2.2, .335, .004).slab(-1.18, 1.845, .05, 1.18, 1.857, .3, .002)
    for (let i = 0; i < 5; i++) {
      geo.slab(-1.2 + i * .595, 1.5, .02, -1.18 + i * .595, 2.2, .335, .003)
    }
    for (let i = 0; i < 4; i++) {
      const LEFT = -1.18 + i * .6
      const open = roomDice.chance(.3)
      const y0 = open ? roomDice.between(.4, 1.8) : 0
      const id = site.part([LEFT, 1.52, .34], 'door', () => {
        geo.push().move(LEFT, 1.52, .34)
        if (open) geo.rotY(-y0)
        {
          const was = [geo.dice, geo.solid]
          geo.dice = diceFor('cupboard door', site.seed, i)
          geo.solid = false
          front(geo, site.tint2, 0, .57, .66, .545, .05, 1)
          ;[geo.dice, geo.solid] = was
        }
        geo.pop()
      }, { to: open ? y0 : -1.75, open, at: [LEFT + .28, 1.82, .36], name: 'cupboard' })
      const dice = diceFor('cupboard', site.seed, i, ...geo.spot([LEFT, 0, 0]))
      const was = geo.solid
      geo.solid = false
      for (let j = 0; j < 4; j++) {
        const x = LEFT + .09 + j * .125
        const y = j & 1 ? 1.857 : 1.52
        const high = dice.between(.08, .19)
        const radius = dice.between(.025, .045)
        const tint = dice.pick([[.9, .88, .8], [.35, .5, .45], [.75, .4, .22], [.3, .35, .5]])
        if (dice.chance(.75)) {
          geo.set(CERAMIC, tint, { rust: .1, grow: .3 }).lathe(x, y, .2, [[0, 0], [radius, 0], [radius, high * .7], [
            radius * .5,
            high * .85
          ], [
            radius * .5,
            high
          ], [0, high]], 12)
        }
      }
      geo.solid = was
      site.stash([LEFT + .3, 1.525, .23], id)
    }
    clutter(site, 0, .89, .3, 2.2, .4, 8)
    site.surf([roomDice.between(-.9, .9), .9, .35])
    if (roomDice.chance(.5)) site.surf([roomDice.between(-.9, .9), .9, .35])
  },
  galley(site) {
    const { geo, dice } = site
    made('wood', PROPS.cabinet, [site])
    geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .5, grow: .15 }).slab(-.5, .89, .1, .1, .95, .5, .01)
    for (const x of [-.35, -.05]) {
      geo.set(LAMP, [.25, .05, .02], { variant: 0 }).cyl([x, .95, .3], [x, .965, .3], .1, .1, 20)
    }
    site.use('stove', [-.2, 1, .3])
    geo.set(STEEL, [1.1, 1.1, 1.1], { rust: .8 }).lathe(-.35, .97, .3, [[0, 0], [.09, 0], [.1, .01], [.1, .09], [.095,
      .09], [.09, .015], [0, .012]], 18)
  },
  // two cubicles, their doors left standing open. Now and then one is locked, and stays so
  toilet(site) {
    const { geo, dice } = site
    const depth = 1.34
    for (const side of [-1, 1]) {
      const x = side * .72
      const up = dice.chance(.45)
      lavatory(site, x, up)
      const was = geo.solid
      geo.solid = false
      geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).tube(
        curve([[x + side * -.3 + side * .92, .9, .72], [x + side * .56, .9, .72], [x + side * .56, .9, .6]], 6),
        .008,
        6
      )
      if (dice.chance(.8)) {
        geo.set(PAPER, [1, .98, .92], { rust: 0, grow: .1, variant: 99 }).cyl([x + side * .57, .87, .6], [
          x + side * .57,
          .87,
          .71
        ], .045, .045, 18)
        geo.slab(x + side * .57 - .046, .72, .605, x + side * .57 - .043, .87, .705, 0)
      }
      geo.solid = was
    }
    const painted = { rust: .15, grow: .12, variant: 4 }
    const LAM = [[.5, .6, .55], [.62, .56, .42], [.42, .5, .6], [.6, .42, .36]][site.seed % 4]
    const shut = dice.chance(.3) ? dice.pick([-1, 1]) : 0
    geo.set(CERAMIC, LAM, painted)
    for (const x of [-1.42, 0, 1.42]) {
      geo.slab(x - .016, .14, .02, x + .016, 2, depth, .004)
      geo.hit(x, 1, depth / 2, .05, 2, depth)
    }
    for (const side of [-1, 1]) {
      for (const [width, y1] of [[0, .36], [1.06, 1.42]]) {
        geo.slab(Math.min(side * width, side * y1), .14, depth - .016, Math.max(side * width, side * y1), 2,
          depth + .016, .004)
        geo.hit(side * (width + y1) / 2, 1, depth, y1 - width, 2, .05)
      }
    }
    geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .4 }).slab(-1.44, 2, depth - .02, 1.44, 2.04, depth + .02, .004)
    for (const x of [-1.42, -1.06, -.36, 0, .36, 1.06, 1.42]) {
      geo.cyl([x, 0, depth - .01], [x, .14, depth - .01], .014, .014, 8).cyl([x, 0, depth - .01], [x, .012,
        depth - .01], .035, .03, 12)
    }
    for (const leftRight of [-1, 1]) {
      const jam = shut === leftRight
      const y0 = jam ? 0 : dice.between(.9, 1.5)
      const high = leftRight * 1.055
      const placed = () => {
        geo.push().move(high, 0, depth).rotY(leftRight * y0)
        geo.set(CERAMIC, LAM.map(v => v * .86), painted).slab(Math.min(0, -leftRight * .69), .16, -.012,
          Math.max(0, -leftRight * .69), 1.98, .012, .004)
        geo.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 })
        for (const side of [-1, 1]) {
          geo.cyl([-leftRight * .62, 1.05, side * .012], [-leftRight * .62, 1.05, side * .024], .03, .028, 16)
        }
        geo.set(CERAMIC, jam ? [.75, .08, .06] : [.15, .5, .25], { rust: 0, grow: 0, variant: 2 }).cyl([
          -leftRight * .62,
          1.05,
          .024
        ], [
          -leftRight * .62,
          1.05,
          .0255
        ], .017, .017, 14)
        geo.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 })
        for (const y of [.4, 1.7]) {
          geo.slab(Math.min(0, -leftRight * .09), y - .03, .012, Math.max(0, -leftRight * .09), y + .03, .018, .001)
        }
        geo.pop()
      }
      site.part([high, 1, depth], 'door', placed, { to: leftRight * (jam ? 1.4 : y0), open: jam ? 0 : 1, jam,
        at: [leftRight * .7, 1.1, depth + .02], name: 'cubicle' })
      if (jam) geo.hit(leftRight * .71, 1, depth, .72, 2, .06)
    }
  },
  sink(site) {
    const { geo, dice } = site
    for (const x of [-.45, .45]) {
      basin(geo, x, .86, BONE)
      geo.set(STEEL, [1.5, 1.5, 1.5], { rust: .3 }).tube(
        curve([[x, .86, .08], [x, 1.02, .1], [x, 1.04, .2], [x, .98, .23]], 8),
        .013,
        8
      )
      pipe(site, [[x, .72, .27], [x, .5, .27], [x, .5, -.04]], .022)
      rose(geo, x, .5, .005, .05)
      site.part([x, .98, .23], 'tap')
    }
    geo.hit(0, .5, .26, 1.8, .8, .5)
    geo.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, variant: 6 }).slab(-.85, 1.15, .02, .85, 1.95, .035, .004)
    geo.set(STEEL, [1.5, 1.5, 1.45], { rust: .5 })
    for (const y of [1.14, 1.95]) geo.slab(-.87, y - .012, .015, .87, y + .012, .045, .004)
    for (const x of [-.86, .86]) geo.slab(x - .012, 1.14, .015, x + .012, 1.95, .045, .004)
    site.use('look', [0, 1.6, .05], { what: 'mirror', label: 'The mirror', facing: [0, 0, 1], halfWidth: .85 })
    if (dice.chance(.4)) site.surf([0, .88, .3])
  },
  workbench: site => workbench(site, clutter),
  table(site) { // free-standing: origin at centre
    const { geo, dice } = site
    geo.set(site.timber ? MATERIAL.TIMBER : PANEL, site.timber || site.tint2, { rust: .5 }).slab(-.9, .72, -.45, .9,
      .77, .45, .02)
    geo.set(STEEL, DARK).cyl([0, 0, 0], [0, .72, 0], .06)
    geo.cyl([0, 0, 0], [0, .03, 0], .35, .33, 20)
    geo.hit(0, .4, 0, 1.7, .8, .85)
    clutter(site, 0, .77, 0, 1.5, .7, 8)
    site.surf([dice.between(-.6, .6), .78, dice.between(-.3, .3)])
    PROPS.chair(site, dice.between(-.5, .5), .9)
    geo.push().rotY(3.14)
    PROPS.chair(site, dice.between(-.5, .5), .9)
    geo.pop()
  },
  // a frame on legs, three seats with a favourite among them, three backs that have sunk a little
  sofa(site) {
    const { geo, dice } = site
    const tint = dice.pick([[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46]])
    const otherLay = { grow: .2 }
    const best = dice.whole(0, 2)
    const lay = (x, y, z, draw) => {
      geo.push().move(x, y, z)
      draw()
      geo.pop()
    }
    geo.set(TIMBER, [1.2, .75, .45], { rust: 0, grow: .05 })
    for (const x of [-1.08, 1.08]) {
      for (const z of [.18, .82]) geo.cyl([x, 0, z], [x, .12, z], .018, .028, 9)
    }
    geo.set(FABRIC, tint.map(v => v * .85), otherLay).slab(-1.12, .11, .12, 1.12, .36, .88, .03)
    geo.set(FABRIC, tint, otherLay)
    lay(0, .3, .17, () => cushion(geo, dice, 2.24, .52, .17, { round: .06, sag: 0, crown: .01, stepsU: 20, stepsV: 8 }))
    for (const side of [-1, 1]) {
      lay(side * 1.17, .11, .5, () =>
        cushion(geo, dice, .2, .54, .82, { round: .085, sag: .012, crown: 0, stepsU: 10, stepsV: 14 }))
    }
    // closed behind, for a sofa in the middle of a room
    for (let i = 0; i < 3; i++) {
      const x = -.7 + i * .7
      const piping = tint.map(v => v * .7)
      geo.set(FABRIC, tint, otherLay)
      lay(x, .35, .57, () => {
        geo.rotY(dice.between(-.03, .03))
        cushion(geo, dice, .69, .19, .66, { sag: i === best ? .06 : .02, crown: .03, piping, split: .1 })
      })
      geo.set(FABRIC, tint, otherLay)
      lay(x, .73 - (i === best ? .02 : 0), .235, () => {
        geo.rotX(1.5708 - .2 + dice.between(-.03, .03)).rotY(dice.between(-.04, .04))
        cushion(geo, dice, .67, .17, .42, { sag: i === best ? .03 : .005, crown: .045, piping })
        geo.set(FABRIC, tint, otherLay).rotX(Math.PI)
        cushion(geo, new Dice(1), .655, .02, .41, { round: .018, sag: 0, crown: .02, stepsU: 6, stepsV: 6 })
      })
    }
    if (dice.chance(.4)) {
      geo.set(FABRIC, dice.pick([[.8, .5, .16], [.75, .72, .62], [.5, .16, .12]]), otherLay)
      pillow(geo, dice, dice.between(-.85, .85), .54, .5, dice.between(-.6, .6), .4, .36, .14)
    }
    geo.hit(0, .3, .5, 2.5, .6, .8)
    site.use('bed', [0, .6, .7])
    site.use('search', [.98, .52, .55], { what: 'sofa' })
    if (dice.chance(.4)) site.surf([.4, .58, .5])
  },
  longtable(site) { // mess table and benches on one bent-tube frame, the way ships bolt them down
    const { geo, dice } = site
    const TOP_STEEL = [1.05, 1.05, 1.1]
    geo.set(PANEL, [.8, .78, .7], { rust: .3 }).slab(-1.5, .735, -.4, 1.5, .775, .4, .014)
    geo.set(STEEL, TOP_STEEL, { rust: .35 })
    for (const z of [-.41, .41]) geo.slab(-1.51, .728, z - .012, 1.51, .782, z + .012, .006)
    for (const x of [-1.51, 1.51]) geo.slab(x - .012, .728, -.42, x + .012, .782, .42, .006)
    geo.set(STEEL, DARK, { rust: .6 })
    for (const x of [-1.05, 1.05]) {
      geo.tube(curve([[x, .4, -.8], [x, .1, -.66], [x, .05, -.4], [x, .05, .4], [x, .1, .66], [x, .4, .8]], 14), .026,
        8)
      for (const z of [-.24, .24]) {
        geo.cyl([x, .05, z], [x, .73, z * 1.15], .022, .022, 8)
        geo.cyl([x, 0, z * 1.5], [x, .012, z * 1.5], .06, .055, 12)
      }
      geo.slab(x - .04, .715, -.34, x + .04, .735, .34, .004)
      for (const z of [-.8, .8]) geo.slab(x - .035, .4, z - .15, x + .035, .42, z + .15, .004)
    }
    geo.cyl([-1.05, .3, 0], [1.05, .3, 0], .016, .016, 7)
    for (const x of [-1.05, 1.05]) geo.cyl([x, .3, -.25], [x, .3, .25], .016, .016, 7)
    for (const z of [-.8, .8]) {
      for (const depth of [-.09, .09]) {
        geo.set(PANEL, site.tint2, { rust: .4 }).slab(-1.5, .42, z + depth - .08, 1.5, .455, z + depth + .08, .014)
      }
      geo.hit(0, .24, z, 3, .47, .34)
    }
    // supper, never cleared
    for (const z of [-.2, .2]) {
      for (let x = -1.2; x < 1.3; x += .6) {
        if (dice.chance(.3)) {
          geo.push().move(x + dice.between(-.08, .08), .776, z).rotY(dice.between(-.25, .25))
          geo.set(STEEL, TOP_STEEL, { rust: .5 }).box(0, .006, 0, .38, .01, .26, .004)
          for (const index of [-.187, .187]) geo.box(index, .014, 0, .008, .016, .26, .003)
          for (const index of [-.127, .127]) geo.box(0, .014, index, .38, .016, .008, .003)
          geo.box(.04, .013, 0, .005, .012, .25, .002)
          geo.set(DIRT, [.5, .4, .25], { grow: 1 }).box(-.08, .014, .02, dice.between(.08, .16), .014,
            dice.between(.08, .14), .006)
          geo.set(CERAMIC, dice.pick([BONE, TEAL, RED]), { rust: 0 }).cyl([.12, .01, -.06], [.12, .09, -.06], .032,
            .038, 14)
          geo.set(STEEL, TOP_STEEL).box(.23, .005, 0, .018, .004, .17, .001)
          geo.pop()
        }
      }
    }
    geo.hit(0, .4, 0, 3, .8, .8)
    clutter(site, 0, .782, 0, 2.7, .6, 5)
    if (dice.chance(.6)) site.surf([dice.between(-1.2, 1.2), .79, dice.between(-.2, .2)])
  },
  schooldesk(site) { // two small desks facing the board
    const { geo, dice } = site
    for (const x of [-.8, .8]) {
      geo.push().move(x, 0, 0).rotY(dice.between(-.12, .12))
      geo.set(MATERIAL.TIMBER, [1.65, 1.45, 1.12], { rust: .3, grow: .14 }).slab(-.4, .56, -.25, .4, .6, .25, .015)
      geo.set(STEEL, DARK, { rust: .7, grow: .2 })
      for (const index of [-.35, .35]) {
        for (const z of [-.2, .2]) geo.cyl([index, 0, z], [index, .56, z], .014, .014, 7)
      }
      schoolchair(site, 0, .56, dice.pick([[.55, .16, .1], [.2, .42, .4], [.68, .5, .14]]))
      clutter(site, 0, .6, 0, .6, .35, 2)
      geo.hit(0, .3, .1, .8, .6, .8)
      geo.pop()
    }
    if (dice.chance(.3)) site.surf([.8, .61, 0])
  },
  board(site) { // teaching board with a child's drawing of the ship
    const { geo, dice } = site
    geo.set(MATERIAL.TIMBER, [1.54, 1.45, 1.2], { rust: .3 }).slab(-1.3, .85, .02, 1.3, 2.15, .05, .01)
    geo.set(PANEL, [.1, .22, .16], { rust: .1, grow: .2 }).slab(-1.23, .92, .04, 1.23, 2.08, .06, .004)
    geo.solid = false
    geo.set(CERAMIC, [1.2, 1.2, 1.1], { rust: 0, grow: 0 })
    const line = (...x0) =>
      geo.tube(x0.map(([x, y]) => [x + dice.between(-.01, .01), y + dice.between(-.01, .01), .063]), .005, 4)
    line([-.9, 1.5], [.2, 1.55], [.6, 1.4], [.15, 1.22], [-.9, 1.25], [-.9, 1.5])
    for (let i = 0; i < 6; i++) line([-.75 + i * .15, 1.34], [-.7 + i * .15, 1.42])
    line([.75, 1.8], [.85, 1.7], [.75, 1.6], [.65, 1.7], [.75, 1.8])
    for (let i = 0; i < 4; i++) {
      const x = -.6 + i * .16
      line([x, 1.02], [x, 1.12])
      line([x - .04, 1.09], [x + .04, 1.09])
    }
    geo.solid = true
  },
  bookshelf: bookcase,
  weights,
  gunrack: site => ARM.rack(site, text),
  vests: site => ARM.vests(site, text, body),
  ammoshelf: site => ARM.rounds(site, text),
  cell,
  directory(site, text) { // a numbered plan with the names beside it, and a red dot where it hangs
    const { geo } = site
    const breadth = site.plan.cellSize || .087
    const wide = -1.13
    const tall = 2.1
    const nameCount = site.plan.names.length
    const height = Math.min(.088, 1.04 / nameCount)
    const thick = Math.min(.08, height * .96)
    const css = col => [1, 3, 5].map(i => (parseInt(col.slice(i, i + 2), 16) / 255) ** 2.2 * 1.7)
    const line = [.12, .5, .26]
    const off = site.cut
    const GLASS = off ? CERAMIC : GLOW
    const smooth = off ? { rust: 0, grow: 0, variant: 2 } : { rust: 0, grow: 0, variant: 1 }
    geo.set(STEEL, [.9, .9, .9], { rust: .4 }).slab(-1.2, .98, 0, 1.2, 2.32, .05, .015)
    geo.set(PANEL, [.08, .1, .09], { rust: 0, grow: .1 }).slab(-1.16, 1.02, .04, 1.16, 2.13, .058, .004)
    geo.solid = false
    // each has a small light of its own behind the glass
    const field = (layer, kind = PLAN) => {
      const firstIndex = geo.indexCount
      const firstVertex = geo.vertexCount
      const was = geo.tough
      geo.tough = 1
      layer()
      geo.tough = was
      if (!off) geo.lit(kind, firstIndex, firstVertex)
    }
    for (const [x, y, index, first, col, amount, gates = []] of site.plan.rooms) {
      field(() => {
        const x0 = wide + x * breadth
        const y1 = tall - y * breadth
        const x1 = x0 + index * breadth
        const y0 = y1 - first * breadth
        geo.set(GLASS, css(col), smooth).slab(x0, y0, .0582, x1, y1, .0595, .0003)
        geo.set(GLASS, line, smooth)
        for (const [wide, tall, width, height] of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1,
          y1]])
        {
          geo.slab(wide - .0015, tall - .0015, .058, width + .0015, height + .0015, .061, .0005)
        }
        // doorways
        geo.set(GLASS, [1.1, 1, .8], smooth)
        for (const [width, height] of gates) {
          geo.slab(wide + width * breadth - .005, tall - height * breadth - .005, .058, wide + width * breadth + .005,
            tall - height * breadth + .005, .0616, .0003)
        }
        if (amount >= 0) {
          text(geo, String(amount + 1), (x0 + x1) / 2, (y0 + y1) / 2, .0612, Math.min(.058, breadth * .8), [.015, .02,
            .018], {
            lamp: off ? 0 : 1,
            ink: off ? 0 : 2,
            pad: .06
          })
        }
      })
    }
    site.plan.names.forEach(([name, col], i) => {
      const y = tall - height * (i + .5)
      const line = String(i + 1).padStart(2, ' ') + ' ' + name
      field(() => {
        geo.set(GLASS, css(col), smooth).slab(.0, y - height * .36, .0582, .035, y + height * .36, .0595, .0003)
        text(geo, line, .05 + line.length * thick * .26, y, .0594, thick, [.015, .02, .018], { lamp: off ? 0 : 1,
          ink: off ? 0 : 2, pad: 0 })
      })
    })
    const [hereX, hereZ] = site.plan.me
    field(
      () =>
        geo.set(GLASS, [1, .08, .04], smooth).cyl([wide + hereX * breadth, tall - hereZ * breadth, .058], [
          wide + hereX * breadth,
          tall - hereZ * breadth,
          .0635
        ], .015, .015, 14),
      MATERIAL.SIGN
    )
    geo.solid = true
    site.use('plan', [0, 1.55, .1])
  },
  pew
})
