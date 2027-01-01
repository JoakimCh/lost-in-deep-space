// The long hall with the panes: round sofas with something green in the middle, tea and blankets on a trolley, a step
// for the children, a runner worn down the side where everybody walked, and the board about tonight's talk.
import { MATERIAL, BLANK } from './geo.js'
import { text } from './signs.js'
import { folded } from './bedding.js'
import { diceFor } from '../lib/chance.js'
import { TAU } from '../lib/numbers.js'

const { STEEL, TIMBER, CERAMIC, RUBBER, FABRIC, DIRT, PAPER } = MATERIAL
const PAINTED = { rust: .2, grow: .14, variant: 4 }
const WORN = { rust: .3, grow: .06 }
const CLEAN = { rust: 0, grow: .05 }
const CLOTH = { rust: .12, grow: .12 }
const WOOD = { rust: 0, grow: .1 }
const BRIGHT = [1.35, 1.35, 1.3]
const BRASS = [1.5, 1.12, .6]
// the line of the sofa from the floor side of the seat over the front edge, across, up the back and over into the bowl:
// how far out, how high
const LINE = [[.86, .13], [.9, .2], [.94, .3], [.955, .37], [.945, .42], [.9, .448], [.82, .455], [.72, .445], [.62,
  .435], [.545, .445], [.51, .49], [.49, .6], [.465, .72], [.44, .84], [.425, .92], [.4, .965], [.36, .985], [.32,
  .975], [.3, .94], [.295, .88]]

function island(site, tint) {
  site.geo.loose(diceFor('evening sofa', site.seed, ...site.geo.spot()), (geo, dice) => {
    const count = 14
    const phase = dice.between(0, 6)
    const worn = [dice.between(0, TAU), dice.between(0, TAU), dice.between(0, TAU)]
    geo.set(TIMBER, [.62, .42, .28], WOOD).lathe(0, 0, 0, [[.78, 0], [.78, .1], [.8, .115], [.86, .125], [.87, .14], [
      .5,
      .14
    ]], 32)
    const from = geo.vertexCount
    const hollow = angle =>
      Math.max(
        ...worn.map(value => Math.exp(-((Math.abs(((angle - value) % TAU + TAU + Math.PI) % TAU - Math.PI)) ** 2) * 9))
      )
    const seam = (angle, v) => {
      const fold = 1 - Math.abs(Math.sin(angle * count / 2)) ** .5
      return v > .5 ? fold : v > .16 ? fold * .45 : fold * .3
    }
    geo.set(FABRIC, tint, CLOTH).sheet(count * 6, LINE.length - 1, (u, v) => {
      const angle = u * TAU
      const place = Math.min(LINE.length - 1.001, v * (LINE.length - 1))
      const i = place | 0
      const share = place - i
      const radius = LINE[i][0] + (LINE[i + 1][0] - LINE[i][0]) * share
      const y = LINE[i][1] + (LINE[i + 1][1] - LINE[i][1]) * share
      const fold = seam(angle, v)
      const seat = Math.max(0, 1 - ((radius - .72) / .2) ** 2) * (v < .55 ? 1 : 0)
      const across = radius - fold * (v > .5 ? .028 : .012)
      return [Math.cos(angle) * across, y - fold * .012 * (seat > 0 ? 1 : 0) - seat * (.012 + .03 * hollow(angle)) +
        .003 * Math.sin(angle * 11 + phase) * seat, -Math.sin(angle) * across]
    })
    geo.paint(from, (u, v) => {
      const angle = u * TAU
      const shade = 1 - .5 * seam(angle, v) + (v < .5 && v > .2 ? .16 * hollow(angle) : 0)
      return tint.map(v => v * shade)
    }).weave(from, 17, 4.6)
    geo.set(CERAMIC, [.62, .6, .54], PAINTED).lathe(0, 0, 0, [[.3, .86], [.305, .97], [.3, .99], [.285, .985], [.275,
      .9]], 28)
    geo.set(DIRT, [.6, .5, .4], { grow: .5, rust: 0 }).cyl([0, .8, 0], [0, .915, 0], .28, .278, 20)
  })
  const { geo } = site
  geo.hit(0, .23, 0, 1.76, .46, 1.76)
  geo.hit(0, .72, 0, .9, .54, .9)
  const dice = diceFor('evening', site.seed, Math.round(geo.point([0, 0, 0])[0] * 20))
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.1 + dice.between(0, .8)
    site.plant([Math.cos(angle) * .12, .915, Math.sin(angle) * .12], dice.between(.4, .75))
  }
  site.use('seat', [0, .55, .68], { what: 'stargaze', facing: [0, 0, 1] })
  site.use('seat', [0, .55, -.68], { what: 'island', facing: [0, 0, -1] })
}

function trolley(site) { // tea for whoever stayed late: worked from -z
  site.geo.loose(diceFor('evening side table', site.seed, ...site.geo.spot()), (geo, dice) => {
    const col = dice.pick([[.8, .76, .64], [.42, .55, .5], [.62, .3, .2]])
    geo.set(STEEL, BRIGHT, WORN)
    for (const x of [-.46, .46]) {
      geo.tube([[x, .09, -.22], [x, .93, -.22], [x, .96, -.19], [x, .96, .19], [x, .93, .22], [x, .09, .22]], .011, 8)
      for (const z of [-.22, .22]) geo.cyl([x, .06, z], [x, .1, z], .016, .016, 8)
    }
    for (const x of [-.46, .46]) {
      for (const z of [-.22, .22]) {
        const angle = dice.between(0, 3)
        geo.push().move(x, .04, z).rotY(angle)
        geo.set(RUBBER, [.3, .3, .3], CLEAN).cyl([-.011, 0, 0], [.011, 0, 0], .04, .04, 14)
        geo.set(STEEL, BRIGHT, WORN).slab(-.017, -.006, -.008, -.013, .05, .008, 0).slab(.013, -.006, -.008, .017, .05,
          .008, 0)
        geo.pop()
      }
    }
    geo.set(CERAMIC, col, PAINTED)
    for (const y of [.28, .78]) {
      geo.slab(-.45, y, -.215, .45, y + .016, .215, .003)
      for (const z of [-.215, .207]) geo.slab(-.45, y + .016, z, .45, y + .045, z + .008, .002)
    }
    // the urn, its tap over the edge of a tray
    geo.set(STEEL, BRIGHT, WORN).lathe(-.25, .796, .02, [[.12, 0], [.125, .012], [.1, .03], [.095, .045], [.135, .075],
      [
        .145,
        .12
      ], [.145, .33], [.138, .36], [.142, .365], [.142, .378], [.12, .41], [.06, .43], [.02, .435], [0, .435]], 26)
    geo.set(CERAMIC, [.05, .05, .05], CLEAN).cyl([-.25, 1.228, .02], [-.25, 1.262, .02], .014, .02, 12)
    geo.set(STEEL, BRASS, WORN).cyl([-.25, .9, -.12], [-.25, .9, -.18], .011, .011, 8).cyl([-.25, .905, -.176], [-.25,
      .872, -.176], .011, .008, 8).slab(-.253, .91, -.182, -.247, .945, -.17, .001)
    geo.set(CERAMIC, [.05, .05, .05], CLEAN).slab(-.272, .945, -.183, -.228, .954, -.169, .002)
    for (const side of [-1, 1]) {
      geo.tube([[-.25 + side * .143, 1.03, .02], [-.25 + side * .178, 1.04, .02], [-.25 + side * .178, 1.1, .02], [
        -.25 + side * .143,
        1.11,
        .02
      ]], .009, 7)
    }
    // cups upside down on a cloth, one the right way up
    const tint = dice.pick([[1.4, 1.35, 1.2], [.9, 1.05, 1.2]])
    geo.set(FABRIC, tint, CLOTH).slab(-.07, .796, -.17, .42, .8, .17, .001)
    const up = dice.whole(0, 11)
    for (let i = 0; i < 12; i++) {
      const x = -.02 + (i % 4) * .108
      const z = -.11 + (i >> 2) * .108
      const have = dice.chance(.85)
      if (!have) continue
      geo.set(CERAMIC, [.92, .9, .82], { rust: .05, grow: .08, variant: 4 }).lathe(x, .8, z, i === up
        ? [[.022, 0], [.036, .03], [.04, .07], [.037, .07], [.03, .02], [0, .014]]
        : [[.04, 0], [.036, .04], [.022, .07], [.02, .07], [.019, .064], [0, .064]], 16)
      if (i === up) {
        geo.set(CERAMIC, [.16, .08, .03], CLEAN).cyl([x, .81, z], [x, .822, z], .029, .031, 14)
      }
    }
    // blankets below, for the cold off the glass
    const COLORS = [[.55, .3, .2], [.3, .4, .45], [.6, .52, .36], [.38, .42, .3]]
    for (const x of [-.22, .22]) {
      let y = .296
      for (let i = 0, count = dice.whole(1, 3); i < count; i++) {
        folded(geo, dice, x + dice.between(-.015, .015), y, 0, .37, .32, dice.pick(COLORS))
        y += .115
      }
    }
    geo.push().move(.24, .7, -.226).rotY(Math.PI).rotZ(dice.between(-.05, .05))
    text(geo, 'TAKE ONE', 0, .025, .001, .034, [.86, .82, .7], { ink: 1, pad: .7 })
    text(geo, 'BRING IT BACK', 0, -.022, .001, .02, [.86, .82, .7], { ink: 1, pad: 1 })
    geo.pop()
  })
  const { geo } = site
  geo.hit(0, .5, 0, .96, 1, .46)
  site.surf([.36, .8, .1])
  site.use('look', [0, .95, -.1], { what: 'evening', label: 'A tea trolley' })
}

// so the small ones could see out: against the wall under the panes, its front towards -z
function step(site) {
  site.geo.loose(diceFor('evening sag', site.seed, ...site.geo.spot()), (geo, dice) => {
    const width = .8
    const dip = (u, v) =>
      .016 * (Math.exp(-((u - .32) ** 2) * 60) + Math.exp(-((u - .7) ** 2) * 60)) * Math.sin(v * Math.PI)
    const col = dice.pick([[.75, .22, .12], [.2, .4, .5], [.85, .6, .16]])
    geo.set(TIMBER, [1.2, .95, .68], WOOD)
    for (const x of [-width + .06, 0, width - .06]) geo.slab(x - .02, 0, -.16, x + .02, .2, .16, .003)
    geo.slab(-width, .09, -.165, width, .2, -.145, .003).slab(-width, .2, -.18, width, .218, .18, .004)
    // the paint gone where they stood
    const from = geo.vertexCount
    geo.sheet(26, 5, (u, v) => [(u - .5) * width * 1.99, .2365 - dip(u, v), .178 - v * .356], 1)
    geo.paint(from, (u, v) => {
      const shade = Math.min(1, dip(u, v) / .009)
      return col.map((v, i) => v * 1.1 * (1 - shade) + [1.25, .98, .7][i] * shade)
    })
    geo.weave(from, 1.6, .36)
    geo.set(CERAMIC, col, PAINTED).slab(-width, .218, -.182, width, .236, -.177, 0)
  })
  const { geo } = site
  geo.hit(0, .115, 0, 1.6, .23, .36)
  site.use('look', [0, .3, 0], { what: 'smallstep', label: 'A low step' })
}

function talk(site) { // read from +z
  site.geo.loose(diceFor('evening book', site.seed, ...site.geo.spot()), (geo, dice) => {
    const lean = -.2
    geo.set(TIMBER, [1.1, .85, .58], WOOD)
    for (const side of [-1, 1]) {
      geo.push().move(side * .3, 0, .16).rotZ(side * .05).rotX(lean)
      geo.slab(-.017, 0, -.011, .017, 1.62, .011, .003)
      geo.pop()
    }
    geo.push().move(0, 0, -.52).rotX(.23)
    geo.slab(-.017, 0, -.011, .017, 1.6, .011, .003)
    geo.pop()
    geo.push().move(0, 0, .16).rotX(lean)
    geo.slab(-.36, .66, .011, .36, .69, .05, .003).slab(-.31, 1.52, -.012, .31, 1.555, .012, .003)
    geo.set(TIMBER, [.75, .52, .34], WOOD).slab(-.33, .69, .012, .33, 1.47, .034, .004)
    geo.set(CERAMIC, [.05, .085, .075], { rust: .03, grow: .1, variant: 4 }).slab(-.305, .715, .034, .305, 1.445, .036,
      0)
    const back = [.05, .085, .075]
    const z = .0368
    const talk =
      [['THE STARS THAT MOVE', 'AND WHY THEY DO'], ['NAMES FOR NEW', 'CONSTELLATIONS'], ['WHAT THE FIRST', 'ONES SAW'],
        ['HOW FAR IS FAR', 'WITH LAMP AND ORANGE']][dice.whole(0, 3)]
    // letters bring their own ground: the whole board gets the same
    for (let y = .75; y < 1.42; y += .066) {
      text(geo, ' ', 0, y + .02, .0364, .066, back, { ink: 2, pad: 0, width: .605 })
    }
    text(geo, 'TONIGHT', 0, 1.33, z, .085, back, { ink: 2, pad: .3 })
    text(geo, talk[0], 0, 1.17, z, .042, back, { ink: 2, pad: .3 })
    text(geo, talk[1], 0, 1.105, z, .042, back, { ink: 2, pad: .3 })
    text(geo, 'AFTER SUPPER', 0, .94, z, .034, back, { ink: 2, pad: .3 })
    text(geo, 'BRING A BLANKET', 0, .82, z, .034, back, { ink: 2, pad: .3 })
    geo.set(PAPER, [.9, .9, .85], { ...CLEAN, variant: BLANK })
    geo.quad([-.2, 1.262, z], [.2, 1.266, z], [.2, 1.27, z], [-.2, 1.266, z], [0, 0, 1])
    geo.set(CERAMIC, [1.1, 1.1, 1.05], CLEAN).cyl([-.12, .698, .044], [-.05, .698, .046], .006, .006, 7)
    geo.pop()
  })
  const { geo } = site
  geo.hit(0, .8, 0, .64, 1.6, .3)
  site.use('look', [0, 1.1, .12], { what: 'talk', label: 'A board on an easel' })
}

function runner(site, list, tint) { // along x, 1.3 wide
  site.geo.loose(diceFor('evening low table', site.seed, ...site.geo.spot()), (geo, dice) => {
    const width = .65
    const edge = tint.map(v => v * .55)
    const stepsU = Math.round(list / .45)
    const phase = dice.between(0, 9)
    const from = geo.vertexCount
    geo.set(FABRIC, tint, { rust: .35, grow: .34 })
    const stepsV = 10
    geo.sheet(stepsU, stepsV,
      (u,
        v) => [(u - .5) * list, .012 + .0025 * Math.sin(u * list * 1.7 + phase) * Math.sin(v * 5),
        width - v * width * 2], 1)
    geo.paint(from, (u, v) => {
      const out = Math.abs(v - .5) * 2
      const x = u * list
      const wear = Math.exp(-((v - .5 - .07 * Math.sin(x * .5 + phase)) ** 2) * 26) *
        (.6 + .4 * Math.sin(x * .83 + phase * 2))
      return tint.map((tint, i) => (out > .64 && out < .95 ? edge[i] : tint) * (1 - wear * .1) + wear * .16)
    }).weave(from, list * 3, 3.9)
    geo.set(FABRIC, edge, { rust: .35, grow: .34 })
    for (const side of [-1, 1]) {
      geo.quad([side * list / 2, .001, side * width], [side * list / 2, .001, -side * width], [side * list / 2, .013,
        -side * width], [side * list / 2, .013, side * width], [
        side,
        0,
        0
      ])
      geo.quad([-side * list / 2, .001, side * width], [side * list / 2, .001, side * width], [side * list / 2, .013,
        side * width], [-side * list / 2, .013, side * width], [
        0,
        0,
        side
      ])
    }
  })
}

// Called with +z towards the panes. gaps: free places between the chairs, chairs: where they stand; z0: their line
export function evening(kit, halfWide, depth, gaps, chairs, z0, tint) {
  const { site, geo } = kit
  const dice = diceFor('game table', site.seed)
  const free = dice.shuffle([...gaps])
  const shuffled = dice.shuffle([...chairs])
  const at = (x, z, angle, draw) => {
    geo.push().move(x, 0, z).rotY(angle)
    draw()
    geo.pop()
  }
  runner(((geo.push().move(0, 0, -depth - .6)), site), halfWide * 2 + 1.6, tint.map(v => v * .62))
  geo.pop()
  const islands = gaps.length > 3 ? 2 : 1
  for (const x of free.splice(0, islands)) at(x, z0 - 1.45, 0, () => island(site, tint))
  if (free.length) at(free.pop(), z0 - 1.05, dice.between(-.12, .12), () => trolley(site))
  if (free.length) at(free.pop(), z0 - 1.2, Math.PI + dice.between(-.25, .25), () => talk(site))
  if (shuffled.length) at(shuffled[0], depth + 1.9, 0, () => step(site))
}
