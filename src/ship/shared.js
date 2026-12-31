// What makes a galley belong to several cabins: a mug for everybody, tins on the shelf, and whose turn it is.
import { MATERIAL, BLANK, curve } from './geo.js'
import { PROPS } from './props.js'
import { towel } from './cloth.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { TAU } from '../lib/numbers.js'
import { HOUSEHOLD } from './names.js'

const { STEEL, TIMBER, CERAMIC, PAPER } = MATERIAL
const WOOD = [1.2, .9, .58]
const CLEAN = { rust: 0, grow: .08 }
const WORN = { rust: .2, grow: .05 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const PAINTED = { rust: .12, grow: .12, variant: 4 }
const BRASS = [1.5, 1.12, .6]
const CREAM = [.95, .92, .82]
const GLAZE = [[.75, .2, .13], [.16, .4, .52], [.85, .6, .14], [.25, .45, .22], [.9, .87, .78], [.32, .3, .3], [.72,
  .45, .3], [.5, .62, .66]]
const JOBS = ['COOK', 'WASH', 'DRY', 'SWEEP']

const NOTE = [['WHO HAS', 'MY SPOON?'], ['THE PAN IS', 'NOT A LID'], ['LESS SALT', 'PLEASE'], ['HAPPY 70TH', 'RUTH!'], [
  'CAKE UNTIL',
  'IT IS GONE'
], ['RINSE', 'THEN LEAVE']]

// one band of a lathe, round on a phone too
export const spin = (geo, stepsU, [[radius0, y0], [radius1, y1]]) =>
  geo.sheet(stepsU, 1, (u, v) => {
    const radius = radius0 + (radius1 - radius0) * v
    const angle = u * TAU
    return [Math.sin(angle) * radius, y0 + (y1 - y0) * v, Math.cos(angle) * radius]
  })

// the same for a whole outline: [[radius, height], ...]
export const turned = (geo, stepsU, place) => {
  for (let i = 0; i + 1 < place.length; i++) spin(geo, stepsU, [place[i], place[i + 1]])
}

function mug(geo, dice, x, y, z, tint) { // hung up by its handle, open to the room; (x, y) is the hook
  const height = dice.between(.036, .043)
  const length = dice.between(.078, .095)
  const angle = dice.between(-.18, .18)
  geo.push().move(x, y, z).rotZ(angle)
  geo.set(CERAMIC, tint, SMOOTH).tube(Array.from({ length: 11 }, (_, i) => {
    const angle = i / 10 * Math.PI
    return [0, -.034 + Math.sin(angle) * .032, length * .5 - Math.cos(angle) * .027]
  }), .0055, 7)
  geo.move(0, -.034 - height + .003, 0).rotX(Math.PI / 2)
  {
    const OUTSIDE = [[.0004, 0], [height * .82, 0], [height, .012], [height, length]]
    const INSIDE = [[height, length], [height - .005, length], [height - .005, .016], [.0004, .008]]
    for (const profile of [OUTSIDE, INSIDE]) {
      for (let i = 0; i < 3; i++) spin(geo, 26, [profile[i], profile[i + 1]])
    }
  }
  if (dice.chance(.45)) {
    const glaze = dice.pick(GLAZE)
    geo.set(CERAMIC, glaze, SMOOTH)
    for (const index of dice.pick([[.55], [.4, .7], [.25]])) {
      spin(geo, 26, [[height + .0006, length * index], [height + .0006, length * index + .009]])
    }
  }
  geo.pop()
}

Object.assign(PROPS, alone({
  mugs(site) {
    const { geo, dice } = site
    const who = dice.shuffle([...HOUSEHOLD]).slice(0, 9)
    const hue = who.map(() => dice.pick(GLAZE))
    const paint = dice.pick([[.42, .56, .5], [.75, .55, .22], [.62, .24, .16], [.4, .48, .56]])
    geo.solid = false
    // the shelf and its tins
    geo.set(TIMBER, WOOD, CLEAN).slab(-1.2, 1.78, .012, .32, 1.806, .2, .004).slab(-1.2, 1.5, .012, .32, 1.6, .032,
      .003)
    geo.set(STEEL, [.4, .4, .4], WORN)
    for (const x of [-1.05, -.44, .17]) {
      geo.slab(x - .012, 1.62, .012, x + .012, 1.78, .018, 0).slab(x - .012, 1.772, .012, x + .012, 1.778, .18, 0).tube(
        [[
          x,
          1.64,
          .02
        ], [x, 1.77, .16]],
        .006,
        6
      )
    }
    {
      let x = -1.1
      for (const word of dice.shuffle(['TEA', 'FLOUR', 'SALT', 'SUGAR', 'RICE', 'OATS', 'BEANS'])) {
        const radius = dice.between(.055, .075)
        const height = dice.between(.12, .2)
        if (x + radius * 2 > .28) break
        x += radius
        if (dice.chance(.88)) {
          geo.set(CERAMIC, paint, PAINTED).lathe(x, 1.807, .105, [[radius - .002, 0], [radius, .004], [radius, height]],
            24)
          geo.set(STEEL, [1.3, 1.28, 1.2], WORN).lathe(x, 1.807, .105, [[radius + .003, height - .016], [radius + .003,
            height], [radius - .006, height + .008], [.014, height + .012], [.012, height + .026], [0, height + .028]],
            24)
          geo.set(CERAMIC, CREAM, SMOOTH)
          {
            const thick = .032
            const angle0 = Math.asin(Math.min(.95, .04 / radius))
            geo.sheet(6, 1, (u, v) => {
              const angle = -angle0 + u * angle0 * 2
              return [x + Math.sin(angle) * (radius + .0008), 1.807 + height * .5 - thick / 2 + v * thick,
                .105 + Math.cos(angle) * (radius + .0008)]
            })
          }
          text(geo, word, x, 1.807 + height * .5, .105 + radius + .0014, .02, CREAM, { ink: 1, pad: 0 })
        }
        x += radius + dice.between(.012, .04)
      }
    }
    // a hook and a name each
    for (let i = 0; i < 9; i++) {
      const x = -1.1 + i * .165
      text(geo, who[i], x, 1.572, .0325, .02, WOOD.map(v => v * .5), { ink: 1, pad: .2 })
      geo.set(STEEL, BRASS, WORN).tube(curve([[x, 1.535, .03], [x, 1.53, .06], [x, 1.518, .085], [x, 1.53, .1]], 7),
        .0032, 5)
      if (dice.chance(.78)) mug(geo, dice, x, 1.524, .03, hue[i])
    }
    // whose turn it is
    {
      const wide = .85
      const tall = 1.62
      const width = .36
      const height = .27
      geo.set(TIMBER, WOOD.map(v => v * .8), CLEAN).slab(wide - width - .02, tall - height - .02, .012,
        wide + width + .02, tall + height + .02, .024, .003)
      geo.set(CERAMIC, CREAM, PAINTED).slab(wide - width, tall - height, .024, wide + width, tall + height, .028, 0)
      const z = .0288
      const line = (x0, y0, x1, y1) => geo.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1])
      const columnX = i => wide - .185 + i * .083
      const rowY = j => tall + .115 - j * .072
      for (let i = 0; i < 7; i++) {
        text(geo, String(i + 1), columnX(i), tall + .19, .0282, .032, CREAM, { ink: 1, pad: 0 })
      }
      JOBS.forEach((job, index) => text(geo, job, wide - .285, rowY(index), .0282, .026, CREAM, { ink: 1, pad: 0 }))
      geo.set(CERAMIC, [.45, .43, .38], SMOOTH)
      for (let i = 0; i <= 7; i++) line(columnX(i) - .0425, rowY(3) - .036, columnX(i) - .0405, tall + .215)
      for (let j = 0; j <= 4; j++) line(wide - width + .02, rowY(j) + .035, columnX(6) + .0415, rowY(j) + .037)
      const order = [0, 1, 2, 3, 4]
      const dot = (x, y, i) => {
        geo.set(CERAMIC, GLAZE[[0, 1, 2, 3, 5][i]], SMOOTH).push().move(x, y, .0285).rotX(Math.PI / 2)
        spin(geo, 18, [[.016, 0], [.016, .01]])
        spin(geo, 18, [[.016, .01], [.0004, .012]])
        geo.pop()
      }
      for (let i = 0; i < 7; i++) {
        for (let j = 0; j < 4; j++) {
          if (dice.chance(.93)) {
            dot(columnX(i) + dice.between(-.004, .004), rowY(j) + dice.between(-.004, .004), (i + j * 2) % 5)
          }
        }
      }
      for (const i of order) {
        const x = wide - .3 + i * .142
        dot(x, tall - .218, i)
        text(geo, who[i], x + .022 + who[i].length * .0062, tall - .218, .0282, .012, CREAM, { ink: 1, pad: 0 })
      }
    }
    // two notes, and the cloths under the hooks
    for (const [i, x, y] of [[0, .62, 1.21], [1, .98, 1.17]]) {
      if (dice.chance(.8)) {
        const lines = NOTE[(site.who[0] + i * 3) % 6]
        geo.push().move(x, y, .013).rotZ(dice.between(-.09, .09))
        geo.set(PAPER, i ? [1, .9, .5] : [.85, .95, 1], { rust: 0, grow: .04, variant: BLANK }).quad([-.1, -.075, 0], [
          .1,
          -.075,
          .006
        ], [.1, .075, 0], [-.1, .075, 0], [0, 0, 1])
        text(geo, lines[0], 0, .02, .0065, .024, i ? [.95, .86, .5] : [.8, .88, .92], { ink: 1, pad: 0 })
        text(geo, lines[1], 0, -.018, .0065, .024, i ? [.95, .86, .5] : [.8, .88, .92], { ink: 1, pad: 0 })
        geo.set(STEEL, [1.4, .3, .2], WORN).blob(0, .064, .006, .006, .006, .005, 8, 0)
        geo.pop()
      }
    }
    for (const x of [-.86, -.44, -.02]) {
      geo.set(STEEL, BRASS, WORN).cyl([x, 1.23, .012], [x, 1.23, .018], .016, .016, 12).tube(
        curve([[x, 1.235, .016], [x, 1.215, .05], [x, 1.24, .066]], 6),
        .0045,
        6
      )
      if (dice.chance(.7)) {
        towel(geo, x, 1.222, .045, 1, dice, dice.pick([[1.4, 1.35, 1.2], [.62, .3, .22], [.35, .5, .6], [.8, .68, .4]]),
          dice.between(.42, .55))
      }
    }
    geo.solid = true
    geo.hit(-.44, 1.68, .06, 1.52, .5, .1)
    geo.hit(.85, 1.62, .02, .8, .6, .03)
    geo.hit(-.45, 1, .06, 1.1, .5, .08)
    site.use('look', [-.45, 1.5, .15], { what: 'mugs', label: 'Mugs on hooks' })
    site.use('look', [.85, 1.55, .1], { what: 'rota', label: 'Whose turn it is' })
  }
}))
