// Places for waiting: the tram platform and the telephone exchange. Own random stream, given in as r.
import { MATERIAL, curve } from './geo.js'
import { PROPS } from './props.js'
import { cable } from './fittings.js'
import { shell, suitcase } from './seats.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, CERAMIC, LAMP, GLOW, TIMBER, PAPER } = MATERIAL
const NEAT = { rust: .15, grow: .2 }
const WORN = { rust: .45, grow: .22 }
const DARK = [.7, .7, .72]
const INK = [.015, .017, .015]

const CASES = [[.42, .24, .13], [.2, .28, .24], [.5, .42, .24], [.16, .18, .3], [.45, .14, .12]]

// z0: the platform edge. A clear lane is left along the wall, along the edge and in front of the tram
export function platform({ site, geo, dice, height: roomHeight, on, lines, col, clean }, width, z0) {
  const z = z0 * .55
  const mid = width / 2
  geo.solid = true
  for (const x of [mid - 4.6]) { // seats back to back
    geo.set(STEEL, DARK, WORN).slab(x - 1.35, .3, z - .04, x + 1.35, .36, z + .04, .01)
    for (const width of [-1, 0, 1]) {
      geo.slab(x + width * 1.1 - .035, 0, z - .035, x + width * 1.1 + .035, .32, z + .035, .008).slab(
        x + width * 1.1 - .04,
        0,
        z - .3,
        x + width * 1.1 + .04,
        .035,
        z + .3,
        .008
      )
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        if (dice.chance(.08)) continue
        geo.push().move(x - 1.02 + i * .68, .4, z + side * .29).rotY(side > 0 ? 0 : Math.PI)
        geo.solid = false
        shell(geo, i === 2 && side > 0 ? [.55, .2, .1] : [.9, .46, .14])
        geo.solid = true
        geo.pop()
      }
    }
    geo.hit(x, .22, z, 2.8, .44, 1.05)
    geo.hit(x, .65, z, 2.8, .5, .3)
    site.surf([x - .34, .445, z + .3])
    site.use('seat', [x + .34, .6, z + .3], { what: 'platform', facing: [0, 0, 1] })
  }
  { // departures, hung where the whole platform can read them
    const y = Math.min(roomHeight - .9, 2.4)
    const height = .78
    const width = 3.5
    geo.solid = false
    geo.set(STEEL, DARK, WORN)
    for (const x of [-1.3, 1.3]) {
      geo.cyl([mid + x, y + height / 2, z], [mid + x, roomHeight, z], .018, .018, 7)
    }
    geo.set(PANEL, [.12, .13, .13], NEAT).slab(mid - width / 2, y - height / 2, z - .09, mid + width / 2,
      y + height / 2, z + .09, .02)
    for (const angle of [0, Math.PI]) {
      geo.push().move(mid, 0, z).rotY(angle)
      text(geo, 'DEPARTURES', -width / 2 + .1 + 10 * .026, y + .3, .094, .1, INK, { lamp: 1, ink: on ? 2 : 0, pad: 0 })
      lines.forEach(([destination, time], i) => {
        const hereY = y + .16 - i * .135
        text(geo, destination, -width / 2 + .1 + destination.length * .0247, hereY, .094, .095, INK, { lamp: 1,
          ink: on ? 2 : 0, pad: 0 })
        text(geo, time, width / 2 - .1 - time.length * .0247, hereY, .094, .095, INK, { lamp: 1, ink: on ? 2 : 0,
          pad: 0 })
      })
      geo.pop()
    }
    if (on) site.lamp([mid, y - .7, z], [.3, .9, .5], 1, 5)
    geo.solid = true
  }
  { // a kiosk: papers, tins, a shutter half down
    const x = mid + 7.3
    const tint = dice.pick([[.2, .42, .38], [.62, .2, .12], [.22, .3, .5]])
    geo.push().move(x, 0, z).rotY(-Math.PI / 2)
    geo.set(PANEL, tint, WORN).slab(-.95, 0, -.5, .95, .98, .5, .03).slab(-.95, .98, -.5, -.87, 2.15, .5, .01).slab(.87,
      .98, -.5, .95, 2.15, .5, .01).slab(-.95, .98, -.5, .95, 2.15, -.44, .01)
    geo.set(PANEL, [1.2, 1.1, .85], WORN).slab(-1.05, 2.15, -.6, 1.05, 2.24, .72, .02)
    geo.set(TIMBER, [1.5, 1.1, .75], NEAT).slab(-1, .98, -.5, 1, 1.02, .62, .01)
    geo.solid = false
    geo.set(STEEL, [1, 1, 1], WORN)
    const down = dice.between(.25, .6)
    for (let y = 2.14; y > 2.14 - down; y -= .075) {
      geo.slab(-.87, y - .07, .43, .87, y, .455, .004)
    }
    for (let i = 0; i < 3; i++) {
      geo.set(TIMBER, [1.2, .85, .55], NEAT).slab(-.86, 1.28 + i * .28, -.44, .86, 1.3 + i * .28, -.26, .004)
      dice.apart(() => {
        if (i < 2 || !geo.low) {
          for (let index = -.78; index < .8; index += .13) {
            if (dice.chance(.6)) {
              geo.set(dice.chance(.5) ? STEEL : PAPER,
                dice.pick([[1.3, .5, .3], [.5, .9, .9], [1.2, 1, .5], [1.4, 1.4, 1.3]]), { rust: .3, variant: 2 }).cyl([
                  index,
                  1.3 + i * .28,
                  -.35
                ], [index, 1.41 + i * .28, -.35], .042, .042, 10)
            }
          }
        }
      })
    }
    for (let i = 0; i < 5; i++) {
      const height = dice.whole(3, 9)
      geo.push().move(-.74 + i * .37, 1.02, .36).rotY(dice.between(-.12, .12))
      geo.set(PAPER, [1, .96, .82], { rust: 0, variant: 8 }).box(0, height * .004, 0, .25, height * .008, .34, .003)
      geo.pop()
    }
    text(geo, 'NEWS  TEA  TOBACCO', 0, 2.33, .7, .15, [.05, .05, .045], { lamp: 1, ink: on ? 2 : 0, width: 2 })
    geo.solid = true
    geo.hit(0, 1.1, 0, 2, 2.2, 1.05)
    site.surf([.2, 1.03, .5])
    site.use('look', [0, 1.3, .5], { what: 'kiosk', label: 'The kiosk' })
    if (on) site.lamp([0, 1.9, .2], [1.2, .85, .45], 1, 5)
    geo.pop()
  }
  { // the kiosk's back and side are what one sees first
    const x = mid + 7.3
    geo.push().move(x, 0, z).rotY(Math.PI / 2)
    geo.solid = false
    const painted = { rust: .25, grow: .15, variant: 4 }
    for (const width of [-.46, .46]) {
      geo.set(CERAMIC, [.84, .8, .68], painted).slab(width - .4, .28, .495, width + .4, 1.5, .512, .006)
      geo.set(PAPER, [1, .95, .82], { rust: 0, grow: 0, variant: width < 0 ? 9 : 12 }).slab(width - .33, .37, .512,
        width + .33, 1.41, .514, 0)
    }
    geo.set(CERAMIC, [.84, .8, .68], painted).slab(-.96, 1.66, .49, .96, 1.9, .508, .004)
    text(geo, 'NEWS  TEA  TOBACCO', 0, 1.78, .509, .13, [.84, .8, .68], { ink: 1, pad: 0 })
    for (const side of [-1, 1]) {
      geo.push().rotY(side * Math.PI / 2).move(0, 0, .95)
      geo.set(CERAMIC, [.84, .8, .68], painted).slab(-.42, .2, -.005, .42, .86, .012, .005)
      geo.slab(-.36, 1.2, -.005, .36, 2.02, .012, .005)
      geo.set(PAPER, [1, .95, .82], { rust: 0, grow: 0, variant: side < 0 ? 13 : 10 }).slab(-.27, 1.26, .01, .27, 1.96,
        .014, 0)
      geo.pop()
    }
    geo.solid = true
    geo.pop()
  }
  { // luggage that missed its tram
    geo.push().move(mid + 3.7, 0, z + .1).rotY(dice.between(-.5, .5))
    geo.set(STEEL, [1.2, 1.1, .9], WORN).slab(-.75, .2, -.38, .75, .25, .38, .012)
    geo.tube(
      curve([[-.75, .22, -.32], [-.86, .7, -.3], [-.86, 1.02, -.22], [-.86, 1.02, .22], [-.86, .7, .3], [-.75, .22,
        .32]], 14),
      .018,
      7
    )
    for (const x of [-.55, .55]) {
      geo.cyl([x, .09, -.33], [x, .09, .33], .012, .012, 7)
      for (const place of [-.27, .27]) geo.slab(x - .03, .08, place - .012, x + .03, .205, place + .012, .003)
    }
    geo.set(RUBBER)
    for (const x of [-.55, .55]) {
      for (const place of [-.33, .33]) geo.cyl([x, .09, place - .022], [x, .09, place + .022], .09, .09, 14)
    }
    let y = .25
    for (let i = 0; i < 3; i++) {
      const height = dice.between(.2, .3)
      geo.push().move(dice.between(-.1, .1), y, 0).rotY(dice.between(-.14, .14))
      suitcase(geo, dice, dice.between(.7, 1.05), height, dice.between(.42, .58), dice.pick(CASES))
      geo.pop()
      y += height + .01
    }
    geo.hit(0, y / 2, 0, 1.65, y, .8)
    site.surf([.1, y + .01, .1])
    geo.pop()
    geo.push().move(mid - 2.6, 0, z + .75).rotY(dice.between(-.6, .6))
    suitcase(geo, dice, .62, .46, .2, dice.pick(CASES))
    geo.hit(0, .23, 0, .62, .46, .22)
    geo.pop()
    site.use('look', [mid + 3.7, .7, z + .1], { what: 'luggage', label: 'Suitcases' })
  }
}

// The side the operator never saw: a frame with panels in it, and one of them off for whoever mended it last. Seen from
// the back, z outwards from it
function behind(site, geo, dice) {
  const wood = [1.2, .75, .48]
  const WIRE = [[.7, .12, .08], [.12, .35, .2], [.75, .55, .15], [.7, .68, .6], [.12, .2, .5]]
  const off = dice.whole(0, 2)
  const xAt = i => -1.09 + i * .7267
  for (const [y0, y1] of [[.8, 1.7], [.03, .73]]) {
    geo.set(TIMBER, wood, NEAT)
    for (const y of [y0, y1 - .07]) geo.slab(-1.13, y, 0, 1.13, y + .07, .022, .004)
    for (let i = 0; i <= 3; i++) {
      geo.slab(xAt(i) - .035, y0 + .07, 0, xAt(i) + .035, y1 - .07, .022, .004)
    }
    for (let i = 0; i < 3; i++) {
      const left = xAt(i) + .035
      const right = xAt(i + 1) - .035
      const top = y0 > .5
      if (top && i === off) continue
      geo.set(TIMBER, wood.map(v => v * .82), NEAT).slab(left + .02, y0 + .09, 0, right - .02, y1 - .09, .012, .006)
      // slots for the warm air
      if (top) {
        geo.set(CERAMIC, [.02, .02, .02], { rust: 0, grow: 0, variant: 2 })
        for (let j = 0; j < 7; j++) {
          geo.slab(left + .12, y1 - .2 - j * .035, .012, right - .12, y1 - .188 - j * .035, .0135, 0)
        }
      }
      geo.set(CERAMIC, [.66, .5, .24], { rust: .1, variant: 4 })
      for (const x of [left + .045, right - .045]) {
        for (const y of [y0 + .115, y1 - .115]) geo.cyl([x, y, .012], [x, y, .016], .008, .008, 8)
      }
    }
  }
  // what it hid: rows of relays, and a wire from every one of them
  const breadth = xAt(off) + .035
  const right = xAt(off + 1) - .035
  const left = right - breadth
  geo.set(CERAMIC, [.05, .045, .04], { rust: 0, variant: 4 }).slab(breadth, .87, .001, right, 1.63, .004, 0)
  for (let j = 0; j < 4; j++) {
    const y = 1.52 - j * .13
    geo.set(STEEL, [1.2, 1.2, 1.2], NEAT).slab(breadth + .01, y - .045, .004, right - .01, y - .038, .02, 0)
    for (let i = 0; i < 9; i++) {
      const x = breadth + .05 + i * (left - .1) / 8
      if (dice.random() < .06) continue
      geo.set(CERAMIC, dice.random() < .12 ? [.6, .3, .1] : [.62, .6, .52], { rust: .15, variant: 4 }).slab(x - .021,
        y - .036, .004, x + .021, y + .036, .034, .003)
      geo.set(CERAMIC, [.62, .32, .12], { rust: 0, variant: 4 }).cyl([x, y - .012, .034], [x, y + .022, .034], .009,
        .009, 8)
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = breadth + .04 + i * (left - .08) / 11
    const hereX = (breadth + right) / 2 + (i - 5.5) * .009
    geo.set(RUBBER, WIRE[i % 5].map(v => v * 3), { rust: 0, grow: .1 }).tube(
      curve([[x, 1.09, .012], [x + (hereX - x) * .3, 1.0, .03], [hereX, .93, .034], [hereX, .87, .02]], 7),
      .0045,
      5
    )
  }
  // and the strap that keeps them together
  geo.set(CERAMIC, [.1, .1, .1], { rust: 0, variant: 4 }).slab((breadth + right) / 2 - .075, .925, .012,
    (breadth + right) / 2 + .075, .945, .044, .003)
  // the panel itself, against the desk
  const side = off === 0 ? 1 : -1
  const pointX = off === 1 ? xAt(1) - .36 : (breadth + right) / 2 + side * .5
  geo.push().move(pointX, .02, .2).rotX(-.2).set(TIMBER, wood.map(v => v * .82), NEAT).slab(-.31, 0, -.012, .31, .74,
    .004, .006).pop()
  // the trunk that comes up through the deck
  geo.set(CERAMIC, [.13, .13, .13], { rust: .3, variant: 4 }).cyl([1.0, .02, .05], [1.0, .74, .05], .024, .024, 12).cyl(
    [1.0, .02, .05],
    [1.0, .035, .05],
    .05,
    .05,
    14
  )
}

// one operator's place, cords still in their sockets
export function switchboard({ site, geo, dice }, roomWidth, roomDepth) {
  geo.push().move(roomWidth / 2, 0, roomDepth / 2).rotY(roomWidth >= roomDepth ? 0 : Math.PI / 2)
  geo.set(TIMBER, [1.35, .85, .55], NEAT).slab(-1.15, 0, -.5, 1.15, .74, -.06, .02).slab(-1.2, .74, -.52, 1.2, .78, .42,
    .012).slab(-1.15, .78, -.5, 1.15, 1.72, -.2, .02)
  for (const x of [-1.12, 1.06]) geo.slab(x, 0, -.1, x + .06, .74, .38, .008)
  geo.set(PANEL, [.13, .13, .14], NEAT).slab(-1.05, .86, -.2, 1.05, 1.64, -.185, .004)
  geo.hit(0, .87, -.35, 2.35, 1.74, .32)
  geo.hit(0, .4, -.04, 2.4, .8, .92)
  geo.solid = false
  const pointAt = (i, j) => [-.95 + i * .126, 1.56 - j * .105, -.182]
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 16; i++) {
      const start = pointAt(i, j)
      geo.set(STEEL, [1.7, 1.35, .75], NEAT).cyl(start, [start[0], start[1], start[2] + .006], .017, .015, 8, true)
      geo.set(CERAMIC, [.03, .03, .03], NEAT).cyl([start[0], start[1], start[2] + .006], [start[0], start[1],
        start[2] + .0065], .008, .008, 6)
    }
  }
  for (let i = 0; i < 9; i++) {
    const socket = pointAt(dice.whole(0, 15), dice.whole(0, 5))
    const x = -.9 + i * .22
    const tint = dice.pick([[.7, .12, .08], [.12, .35, .2], [.75, .55, .15], [.14, .14, .15]])
    const far = dice.chance(.6)
    geo.set(CERAMIC, [.85, .75, .5], NEAT).cyl([x, .78, .06], [x, .85, .06], .013, .01, 8)
    if (far) {
      geo.set(CERAMIC, [.1, .1, .1], NEAT).cyl([socket[0], socket[1], socket[2]], [socket[0], socket[1],
        socket[2] + .075], .012, .012, 8)
      cable(site, [socket[0], socket[1], socket[2] + .07], [x, .82, .06], .1, .007, tint, 9)
    }
  }
  for (let i = 0; i < 16; i++) {
    const lit = i === 5 || dice.chance(.08)
    geo.set(GLOW, lit ? [1.2, .55, .1] : [.07, .06, .05], { variant: 1, rust: 0 }).cyl([pointAt(i, 0)[0], .92, -.183], [
      pointAt(i, 0)[0],
      .92,
      -.174
    ], .011, .011, 7)
  }
  geo.set(STEEL, [1.4, 1.4, 1.4], NEAT).tube(
    curve([[.55, .83, .2], [.56, .93, .18], [.64, .99, .17], [.72, .93, .18], [.73, .83, .2]], 11),
    .008,
    6
  )
  geo.set(RUBBER, [1.5, 1.5, 1.5], { rust: 0 }).cyl([.54, .82, .2], [.565, .82, .2], .038, .038, 14).cyl([.715, .82,
    .2], [.74, .82, .2], .038, .038, 14)
  geo.set(PAPER, [1, .95, .78], { rust: 0 }).push().move(-.5, .783, .24).rotY(.12).box(0, 0, 0, .4, .012, .27, .003)
    .pop()
  geo.set(CERAMIC, [1.2, 1.1, .9], NEAT).lathe(-.92, .78, .28, [[0, 0], [.036, 0], [.04, .085], [.035, .085], [.031,
    .01], [0, .01]], 14)
  geo.set(STEEL, [.5, .42, .3], NEAT).cyl([.98, .78, .05], [.98, 1.12, .05], .012, .012, 8).cyl([.98, .78, .05], [.98,
    .795, .05], .07, .07, 16)
  geo.set(PANEL, [.15, .4, .28], NEAT).lathe(.98, 1.1, .05, [[.11, 0], [.07, .09], [0, .1]], 18)
  geo.set(LAMP, [1, .8, .5], { variant: 1 }).blob(.98, 1.11, .05, .035, .03, .035, 10, 0)
  site.lamp([.7, 1.25, .5], [1.3, .9, .5], 1, 5)
  geo.solid = true
  {
    const dice = diceFor('waiting things', site.seed)
    geo.own(dice, site)
    geo.push().move(0, 0, -.5).rotY(Math.PI)
    behind(site, geo, dice)
    geo.pop()
    geo.back()
  }
  PROPS.chair({ ...site, geo, dice }, 0, .95)
  site.surf([.2, .785, .3])
  site.use('look', [0, 1.2, -.1], { what: 'switchboard', label: 'The switchboard' })
  geo.pop()
}
