// The middle of a sickbay: a small ward. Beds side by side with a panel behind their heads, curtains on a rail between
// them, and what was within reach of whoever lay there.
import { made } from './made.js'
import { MATERIAL, curve } from './geo.js'
import { bedding } from './bedding.js'
import { drape } from './props.js'
import { drip, chart } from './ward.js'
import { openbook } from './reading.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, PAPER, LAMP } = MATERIAL
const PAINTED = { rust: .32, grow: .14, variant: 4 }
const SMOOTH = { rust: 0, grow: .03, variant: 2 }
const WORN = { rust: .25, grow: .05 }
const CLEAN = { rust: 0, grow: .04 }
const CHROME = [1.35, 1.35, 1.32]
const WHITE = [.86, .85, .79]
function frame(...args) {
  return made('iron', frame_, args)
}

function frame_(geo, dice, tint) { // long along x, the head at -1
  for (const [x, height] of [[-1, 1.02], [1, .82]]) {
    geo.set(STEEL, CHROME, WORN).tube(
      curve([[x, .1, -.4], [x, height - .12, -.4], [x, height - .02, -.35], [x, height, -.25], [x, height, .25], [x,
        height - .02, .35], [x, height - .12, .4], [x, .1, .4]], 26),
      .016,
      8
    )
    geo.set(CERAMIC, tint, PAINTED).slab(x - .009, .5, -.375, x + .009, height - .06, .375, .008)
    for (const z of [-.4, .4]) {
      geo.set(RUBBER, [.3, .3, .3], CLEAN).cyl([x, .045, z - .014], [x, .045, z + .014], .045, .045, 14)
      geo.set(STEEL, CHROME, WORN).slab(x - .02, .04, z - .022, x + .02, .11, z - .016, .001).slab(x - .02, .04,
        z + .016, x + .02, .11, z + .022, .001)
    }
  }
  geo.set(CERAMIC, [.6, .63, .62], PAINTED)
  for (const z of [-.38, .38]) geo.slab(-.99, .385, z - .018, .99, .435, z + .018, .004)
  geo.slab(-.97, .425, -.37, .97, .442, .37, .003)
  // the crank
  geo.set(STEEL, CHROME, WORN).cyl([.72, .3, -.3], [1.06, .3, -.3], .008, .008, 7).tube([[1.06, .3, -.3], [1.06, .24,
    -.3], [
    1.1,
    .24,
    -.3
  ]], .007, 6)
  for (const [z, down] of [[-.43, dice.chance(.5)], [.43, dice.chance(.8)]]) {
    const y = down ? .34 : .72
    geo.set(STEEL, CHROME, WORN).tube(
      curve([[-.52, y - .2, z], [-.52, y - .04, z], [-.46, y, z], [.26, y, z], [.32, y - .04, z], [.32, y - .2, z]],
        18),
      .01,
      7
    ).cyl([-.52, y - .11, z], [.32, y - .11, z], .006, .006, 6)
    for (const x of [-.52, .32]) {
      geo.slab(x - .012, Math.min(y - .2, .39), z - .006, x + .012, Math.max(y - .2, .43), z + .006, .002)
    }
  }
}

function cabinet(...args) {
  return made('wood', cabinet_, args)
}

// beside the bed: a drawer, a door, and on top what somebody wanted near
function cabinet_(site, dice, x, z, tint) {
  const { geo } = site
  const width = .2
  const depth = .19
  geo.push().move(x, 0, z)
  geo.set(CERAMIC, WHITE, PAINTED).slab(-width, .07, -depth, width, .1, depth, .003).slab(-width, .1, -depth,
    -width + .014, .72, depth - .02, .002).slab(
      width - .014,
      .1,
      -depth,
      width,
      .72,
      depth - .02,
      .002
    ).slab(-width, .1, -depth, width, .72, -depth + .012, .002).slab(-width, .53, -depth, width, .545, depth - .02,
      .002)
  geo.set(CERAMIC, tint, PAINTED).slab(-width - .01, .72, -depth - .01, width + .01, .745, depth + .01, .008)
  geo.set(RUBBER, [.3, .3, .3], CLEAN)
  for (const step of [-width + .03, width - .03]) {
    for (const index of [-depth + .03, depth - .05]) geo.cyl([step, 0, index], [step, .07, index], .018, .018, 9)
  }
  const id = site.part([0, .63, depth - .02], 'slide', () => {
    geo.set(CERAMIC, WHITE, PAINTED).slab(-width + .004, .55, depth - .02, width - .004, .716, depth, .004).slab(
      -width + .02,
      .56,
      -depth + .03,
      width - .02,
      .568,
      depth - .02,
      0
    ).slab(-width + .02, .56, -depth + .03, -width + .028, .66, depth - .02, 0).slab(width - .028, .56, -depth + .03,
      width - .02, .66, depth - .02, 0).slab(-width + .02, .56, -depth + .03, width - .02, .66, -depth + .038, 0)
    geo.set(STEEL, CHROME, WORN).slab(-.05, .64, depth, .05, .652, depth + .022, .003)
  }, { slide: [0, 0, .24], name: 'drawer' })
  site.stash([0, .585, 0], id)
  site.part([-width + .004, .1, depth - .02], 'door', () => {
    geo.set(CERAMIC, WHITE, PAINTED).slab(-width + .004, .104, depth - .02, width - .004, .542, depth, .004)
    geo.set(STEEL, CHROME, WORN).slab(width - .05, .4, depth, width - .038, .5, depth + .022, .003)
  }, { to: -1.6, at: [0, .32, depth], name: 'cupboard' })
  // a glass
  const y = .745
  const onTop = dice.whole(0, 3)
  geo.set(CERAMIC, [.62, .72, .74], SMOOTH).lathe(-.12, y, .1, [[0, .004], [.026, .004], [.031, .1], [.033, .1], [.029,
    0], [0, 0]], 18)
  if (onTop === 0) {
    geo.push().move(.05, y, .02).rotY(dice.between(-.4, .4))
    openbook(geo, dice)
    geo.pop()
  } // flowers, long dry
  else if (onTop === 1) {
    const col = dice.pick([[.85, .5, .3], [.75, .62, .25], [.6, .35, .5]])
    geo.set(CERAMIC, [.35, .55, .62], SMOOTH).lathe(.05, y, -.03, [[0, 0], [.04, 0], [.052, .05], [.03, .12], [.034,
      .15], [
      .028,
      .15
    ], [0, .14]], 20)
    for (let i = 0; i < 7; i++) {
      const angle = dice.between(0, 6.283)
      const length = dice.between(.13, .2)
      const pos = [.05 + Math.cos(angle) * length * .55, y + .14 + length * dice.between(.35, .8),
        -.03 + Math.sin(angle) * length * .55]
      geo.set(MATERIAL.TIMBER, [.75, .62, .32], CLEAN).tube(
        curve([[.05, y + .1, -.03], [.05 + Math.cos(angle) * .02, y + .2, -.03 + Math.sin(angle) * .02], pos], 7),
        .0018,
        4
      )
      geo.set(MATERIAL.FABRIC, col.map(v => v * dice.between(.7, 1)), CLEAN).blob(...pos, .018, .012, .018, 8, .4)
    }
  } // a card, folded so that it stands
  else if (onTop === 2) {
    geo.set(PAPER, [1, .96, .86], { ...CLEAN, variant: 99 })
    const point = [.05, y, .03]
    for (const side of [-1, 1]) {
      const quad = [[point[0] - .07, y, point[2] + side * .045], [point[0] + .07, y, point[2] + side * .045], [
        point[0] + .07,
        y + .16,
        point[2]
      ], [
        point[0] - .07,
        y + .16,
        point[2]
      ]]
      geo.quad(...quad, [0, .27, side])
      geo.quad(quad[1], quad[0], quad[3], quad[2], [0, -.27, -side])
    }
    for (const [str, height, index] of [['GET WELL', .1, .019], ['SOON', .065, .019]]) {
      geo.push().move(.05, y + height, .03 + .045 * (1 - height / .16) + .002).rotX(-.274)
      text(geo, str, 0, 0, 0, index, [1, .96, .86], { ink: 1, pad: 0 })
      geo.pop()
    }
  } else {for (let i = 0; i < 3; i++) {
      const farX = -.03 + i * .055
      const height = dice.between(.05, .075)
      geo.set(CERAMIC, [.32, .15, .05], SMOOTH).lathe(farX, y, -.06 + dice.between(-.02, .02), [[0, 0], [.02, 0], [.021,
        height], [.014, height + .008], [0, height + .008]], 14)
      geo.set(CERAMIC, [.92, .9, .84], SMOOTH).cyl([farX, y + height + .006, -.06], [farX, y + height + .022, -.06],
        .016, .016, 12)
    }}
  geo.pop()
  geo.hit(x, .37, z, .42, .75, .4)
}

export function ward(kit, wide) {
  // room to get round the ends, also past a bed along the wall
  wide = wide > 2.5 ? Math.min(wide - .75, 3.6) : wide - .1
  const { site, geo, height: roomHeight } = kit
  const dice = diceFor('sickbed', site.seed)
  const count = wide > 2 ? 3 : 2
  const width = wide * 2 / count
  const tint = dice.pick([[.5, .66, .66], [.78, .72, .58], [.62, .7, .56], [.72, .56, .5]])
  const cloth = dice.pick([[.62, .8, .72], [.85, .8, .66], [.55, .7, .82]])
  const shut = dice.chance(.45) ? dice.whole(0, count - 1) : -1
  const lit = dice.whole(0, count - 1)
  const first = dice.whole(0, 2) * 3 + 1
  geo.own(dice, site)
  // the panel along the heads: a rail, a number, a lamp on an arm, air and a cord to pull for each
  geo.set(CERAMIC, WHITE, PAINTED).slab(-wide, .86, -1.2, wide, 1.3, -1.12, .012)
  geo.set(CERAMIC, tint, PAINTED).slab(-wide - .004, 1.02, -1.206, wide + .004, 1.06, -1.112, .004)
  geo.set(STEEL, CHROME, WORN)
  for (let i = 0; i <= count; i++) {
    const x = -wide + .1 + i * (wide * 2 - .2) / count
    geo.slab(x - .02, 0, -1.18, x + .02, .86, -1.14, .004).slab(x - .025, 0, -1.3, x + .025, .02, -1.02, .004)
  }
  // the rails under the ceiling
  const y = 2.12
  const z0 = -1.08
  const z1 = 1.28
  geo.set(STEEL, CHROME, WORN).cyl([-wide, y, z1], [wide, y, z1], .011, .011, 7)
  for (let i = 0; i <= count; i++) {
    const x = -wide + i * width
    geo.set(STEEL, CHROME, WORN).cyl([x, y, z0], [x, y, z1], .011, .011, 7)
    for (const z of [z0 + .1, z1]) geo.cyl([x, y, z], [x, roomHeight, z], .007, .007, 6)
    const besideShut = i === shut || i === shut + 1
    const len = besideShut ? z1 - z0 - .06 : dice.chance(.18) ? 0 : dice.pick([.42, .5, 1.1, 1.6])
    if (len) {
      geo.push().move(x, 0, z0).rotY(-Math.PI / 2)
      drape(geo, .03, .03 + len, y, .32, 0, dice, cloth, 0, Math.round(5 + len * 5) + (len < .6 ? 3 : 0))
      geo.pop()
    }
  }
  if (shut >= 0) {
    drape(geo, -wide + shut * width + .04, -wide + (shut + 1) * width - (dice.chance(.4) ? .35 : .05), y, .32, z1, dice,
      cloth)
  }
  for (let i = 0; i < count; i++) {
    const x = -wide + (i + .5) * width - .27
    const no = first + i
    geo.push().move(x, 0, 0).rotY(-Math.PI / 2)
    frame(geo, dice, tint)
    const state = dice.weighted({ made: 4, slept: 4, bare: 2 })
    if (state === 'bare') geo.rotY(Math.PI) /* stripped: its things lie at the head */
    bedding(geo, dice, -.95, .95, .442, .13, -.36, .36, { state, drop: .2,
      colour: dice.pick([[.8, .78, .7], [.55, .72, .68], [.62, .68, .76]]) })
    geo.pop()
    geo.hit(x, .3, 0, .9, .6, 2.05)
    geo.hit(x, .8, -1, .84, .45, .06)
    // the chart
    {
      const y = .56
      geo.set(MATERIAL.TIMBER, [.9, .62, .38], CLEAN).slab(x - .11, y - .06, 1.018, x + .11, y + .23, 1.024, .002)
      chart(geo, dice, x, y + .0775, 1.024, .19, .245, 'BED ' + no)
      geo.set(STEEL, CHROME, WORN).slab(x - .04, y + .195, 1.022, x + .04, y + .235, 1.034, .002)
    }
    cabinet(site, dice, x + .7, -.84, tint)
    text(geo, String(no), x, 1.19, -1.1185, .1, tint, { ink: 1, pad: .03 })
    {
      const farX = x + .34
      const variant = i === lit ? site.lampState(.7) : 0
      const place = [farX - .12, 1.52, -.9]
      geo.set(STEEL, CHROME, WORN).cyl([farX, 1.18, -1.12], [farX, 1.18, -1.09], .03, .03, 14).tube(
        curve([[farX, 1.18, -1.1], [farX + .02, 1.4, -1.07], [farX - .04, 1.56, -1], place], 14),
        .007,
        6
      )
      geo.push().move(...place).rotX(-.5).rotZ(-.35)
      geo.set(CERAMIC, tint, PAINTED).lathe(0, 0, 0, [[.072, -.075], [.066, -.05], [.035, -.008], [.012, .01], [0,
        .012]], 20)
      geo.set(variant ? LAMP : CERAMIC, variant ? [1, .86, .62] : [.75, .74, .68], variant ? { variant } : SMOOTH)
        .lathe(0, 0, 0, [[0, -.05], [
          .045,
          -.055
        ], [.07, -.0745]], 18)
      geo.pop()
      if (variant) site.lamp([place[0] - .04, place[1] - .14, place[2] + .05], [.85, .66, .42], variant, 3.6)
    }
    {
      const farX = x - .32
      geo.set(CERAMIC, [.2, .42, .55], SMOOTH).cyl([farX, 1.18, -1.12], [farX, 1.18, -1.105], .026, .026, 14)
      geo.set(STEEL, CHROME, WORN).cyl([farX, 1.18, -1.105], [farX, 1.18, -1.085], .013, .011, 10)
      geo.set(CERAMIC, [.8, .22, .14], SMOOTH).tube(
        curve([[farX + .11, 1.18, -1.115], [farX + .12, 1.1, -1.08], [farX + .14, .9, -1.0], [farX + .13, .74, -.9]],
          12),
        .003,
        5
      ).cyl([farX + .13, .755, -.905], [farX + .13, .7, -.875], .011, .009, 9)
    }
  }
  if (dice.chance(.75)) {
    const i = dice.whole(0, count - 1)
    const x = -wide + (i + .5) * width - .27
    drip(site, dice, x + .62, -.42, [x + .2, .62, -.1], dice.chance(.7))
    geo.hit(x + .62, 1, -.42, .24, 2, .24)
  }
  geo.back()
  geo.hit(0, 1.08, -1.16, wide * 2, .46, .1)
  const closed = shut === 1 ? 0 : 1
  const x = -wide + (closed + .5) * width - .27
  site.use('bed', [x, .62, .2])
  site.use('look', [-wide + (1.5 - closed) * width - .27, .65, 1.05], { what: 'ward', label: 'The chart',
    facing: [0, 0, -1] })
  site.surf([x + .74, .75, -.8])
}
