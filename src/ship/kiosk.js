// The kiosks of the great halls, made by the people aboard out of old cargo containers: one long side cut open and
// propped up as a roof, a counter of planks, shelves, stools, bulbs on a wire.
// The planner says where they stand and what they sold (src/plan/kiosks.js). A container is 3.4 m long, 2 m deep and
// 2.35 m high; it opens towards +z. Dice of its own.
import { MATERIAL, curve } from './geo.js'
import { text } from './signs.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, TIMBER, PAPER, RUBBER, DIRT } = MATERIAL
const OLD = { rust: .85, grow: .4 }
const WORN = { rust: .3, grow: .25 }
const CLEAN = { rust: 0, grow: 0 }
const IRON = [.62, .6, .58]
const COATS = [[.34, .4, .36], [.46, .24, .16], [.3, .36, .44], [.52, .44, .26], [.4, .4, .38]]
const OAK = [.86, .6, .4]

const NAMES = {
  coffee: ['HALF A CUP', 'THE URN', 'COFFEE'],
  noodles: ['LONG NOODLES', 'STEAM', 'NOODLES'],
  snacks: ['SMALL HUNGER', 'BITES', 'SNACKS'],
  drinks: ['THE TAP', 'COLD ONES', 'DRINKS'],
  flowers: ['CUT AND POTTED', 'GREEN THINGS', 'FLOWERS'],
  'small repairs': ['FIXED BY NOON', 'SOLES AND ZIPS', 'SMALL REPAIRS'],
  magazines: ['OLD NEWS', 'PAPER', 'MAGAZINES'],
  fruit: ['PICKED TODAY', 'RIPE ENOUGH', 'FRUIT']
}

const bottle = (geo, x, y, z, high, coat) =>
  geo.set(CERAMIC, coat, { ...CLEAN, variant: 2 }).lathe(x, y, z, [[0, 0], [high * .17, 0], [high * .17, high * .62], [
    high * .07,
    high * .8
  ], [
    high * .07,
    high
  ], [0, high]], geo.low ? 8 : 12)

const pot = (geo, x, y, z, width, height, coat) => {
  geo.set(STEEL, coat, WORN).lathe(x, y, z, [[0, 0], [width, 0], [width, height], [width + .012, height], [width + .012,
    height + .012], [width - .012, height + .012], [width - .015, .03], [0, .03]], geo.low ? 12 : 20)
  for (const side of [-1, 1]) {
    geo.slab(x + side * width - .02, height * .7 + y, z - .035, x + side * (width + .035) + .02, height * .7 + y + .015,
      z + .035, .004)
  }
}

const box = (geo, dice, x, y, z, width, height, deep) => {
  geo.set(TIMBER, [1.05, .78, .52], WORN)
  const depth = .014
  geo.slab(x - width / 2, y, z - deep / 2, x + width / 2, y + depth, z + deep / 2, .002)
  for (const side of [-1, 1]) {
    geo.slab(x - width / 2, y, z + side * deep / 2 - depth / 2, x + width / 2, y + height,
      z + side * deep / 2 + depth / 2, .002)
    geo.slab(x + side * width / 2 - depth / 2, y, z - deep / 2, x + side * width / 2 + depth / 2, y + height,
      z + deep / 2, .002)
  }
}

// what is left of the goods. On the counter (y, about .5 deep) and on a shelf (y, .26 deep)
const GOODS = {
  coffee(geo, dice, site, at) {
    at.count(4, (x, y, z) => {
      geo.set(CERAMIC, [1, .96, .86], { ...CLEAN, variant: 4 }).lathe(x, y, z, [[0, 0], [.03, 0], [.042, .075], [.037,
        .075], [
        .026,
        .01
      ], [0, .01]], 12)
    })
    at.big((x, y, z) => {
      geo.set(STEEL, [1.25, 1.2, 1.1], WORN).lathe(x, y, z, [[0, 0], [.17, 0], [.17, .04], [.145, .06], [.145, .46], [
        .12,
        .52
      ], [.03, .55], [.03, .59], [0, .59]], 20).cyl([x, y + .12, z + .14], [x, y + .12, z + .21], .012, .012, 8)
      geo.set(RUBBER, [.2, .2, .2], CLEAN).slab(x - .008, y + .12, z + .17, x + .008, y + .17, z + .185, .002)
    })
    at.shelf((x, y, z) =>
      geo.set(PAPER, dice.pick([[.6, .42, .26], [.75, .66, .5], [.4, .3, .24]]), CLEAN).slab(x - .045, y, z - .03,
        x + .045, y + dice.between(.13, .19), z + .03, .006)
    )
  },
  noodles(geo, dice, site, at) {
    at.count(4,
      (x, y, z) =>
        geo.set(CERAMIC, dice.pick([[.95, .92, .82], [.5, .62, .7], [.72, .28, .18]]), { ...CLEAN, variant: 4 }).lathe(
          x,
          y,
          z,
          [[0, 0], [.04, 0], [.05, .012], [.085, .07], [.08, .07], [.045, .02], [0, .02]],
          16
        ))
    at.big((x, y, z) => {
      pot(geo, x, y, z, .19, .26, [1, 1, 1])
      geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([x + .05, y + .1, z], [x + .24, y + .43, z + .05], .008, .008, 6)
    })
    at.shelf((x, y, z) =>
      geo.set(PAPER, dice.pick([[.85, .6, .25], [.8, .3, .2], [.85, .8, .62]]), CLEAN).slab(x - .06, y, z - .06,
        x + .06, y + .05 * dice.whole(1, 4), z + .06, .006)
    )
  },
  snacks(geo, dice, site, at) {
    at.count(3, (x, y, z) => {
      geo.set(CERAMIC, [.72, .8, .76], { ...CLEAN, variant: 2 }).lathe(x, y, z, [[0, 0], [.08, 0], [.085, .02], [.085,
        .17], [.06, .2], [.06, .215], [0, .215]], 16)
      geo.set(STEEL, IRON, WORN).cyl([x, y + .215, z], [x, y + .235, z], .066, .066, 14)
    })
    at.big((x, y, z) => {
      box(geo, dice, x, y, z, .5, .09, .34)
      for (let i = 0; i < 9; i++) {
        if (dice.chance(.6)) {
          geo.set(PAPER, dice.pick([[.8, .28, .18], [.86, .7, .28], [.3, .46, .56]]), CLEAN).slab(
            x - .2 + (i % 3) * .15,
            y + .02,
            z - .13 + (i / 3 | 0) * .1,
            x - .09 + (i % 3) * .15,
            y + .05,
            z - .05 + (i / 3 | 0) * .1,
            .008
          )
        }
      }
    })
    at.shelf((x, y, z) =>
      geo.set(STEEL, dice.pick([[1.2, .5, .3], [.5, .8, .85], [1.1, .95, .5]]), WORN).cyl([x, y, z], [x, y + .11, z],
        .04, .04, 12)
    )
  },
  drinks(geo, dice, site, at) {
    const TINS = [[.12, .3, .16], [.34, .2, .1], [.5, .56, .52]]
    at.count(5, (x, y, z) => bottle(geo, x, y, z, dice.between(.22, .3), dice.pick(TINS)))
    at.big((x, y, z) => {
      box(geo, dice, x, y, z, .42, .2, .3)
      for (let i = 0; i < 6; i++) {
        if (dice.chance(.7)) {
          bottle(geo, x - .13 + (i % 3) * .13, y + .015, z - .07 + (i / 3 | 0) * .14, .27, TINS[i % 3])
        }
      }
    })
    at.shelf((x, y, z) => bottle(geo, x, y, z, dice.between(.2, .28), dice.pick(TINS)))
  },
  flowers(geo, dice, site, at) {
    const clay = (x, y, z, radius) => {
      geo.set(CERAMIC, [.72, .36, .2], { rust: 0, grow: .6 }).lathe(x, y, z, [[0, 0], [radius * .7, 0], [radius * .95,
        radius * 1.5], [
        radius * 1.1,
        radius * 1.5
      ], [radius * 1.1, radius * 1.8], [radius * .95, radius * 1.8], [radius * .9, radius * 1.6], [0, radius * 1.6]],
        14)
      if (dice.chance(.6)) {
        site.plant([x, y + radius * 1.6, z], radius * dice.between(2.6, 4.2), dice.pick(['fern', 'broad', 'blade']))
      }
    }
    at.count(4, (x, y, z) => clay(x, y, z, dice.between(.06, .085)))
    at.big((x, y, z) => clay(x, y, z, .14))
    at.shelf((x, y, z, i) => i % 2 || clay(x, y, z, .05))
  },
  'small repairs'(geo, dice, site, at) {
    at.count(3, (x, y, z) => {
      geo.set(STEEL, IRON, WORN).slab(x - .1, y, z - .012, x + .06, y + .02, z + .012, .004)
      geo.set(TIMBER, [.8, .4, .25], WORN).cyl([x + .06, y + .012, z], [x + .16, y + .012, z], .014, .012, 8)
    })
    at.big((x, y, z) => {
      geo.set(STEEL, IRON, WORN).slab(x - .15, y, z - .09, x + .15, y + .03, z + .09, .008).cyl([x, y, z], [x, y + .3,
        z], .02, .016, 8).slab(x - .035, y + .29, z - .12, x + .035, y + .33, z + .1, .014) /* a last for boots */
      geo.set(FABRIC, [.3, .2, .14], CLEAN).slab(x - .045, y + .33, z - .11, x + .045, y + .4, z + .12, .03).slab(
        x - .043,
        y + .38,
        z - .11,
        x + .043,
        y + .58,
        z - .01,
        .03
      )
    })
    at.shelf((x, y, z) => {
      geo.set(TIMBER, [.95, .7, .45], WORN).slab(x - .055, y, z - .08, x + .055, y + .085, z + .09, .004)
      geo.set(STEEL, [1.5, 1.2, .6], WORN).blob(x, y + .045, z + .097, .01, .01, .01, 6, 0)
    })
  },
  magazines(geo, dice, site, at) {
    const paper = [[.85, .8, .68], [.6, .2, .16], [.24, .36, .48], [.8, .66, .3]]
    const pile = (x, y, z, width, depth) => {
      for (let i = 0, count = dice.whole(2, 6), tall = 0; i < count; i++) {
        const height = dice.between(.008, .02)
        geo.push().move(x, y + tall, z).rotY(dice.between(-.14, .14))
        geo.set(PAPER, dice.pick(paper), CLEAN).slab(-width / 2, 0, -depth / 2, width / 2, height, depth / 2, .001)
        geo.pop()
        tall += height
      }
    }
    at.count(4, (x, y, z) => pile(x, y, z, .21, .28))
    at.big((x, y, z) => {
      geo.set(STEEL, IRON, WORN).cyl([x, y, z], [x, y + .55, z], .012, .012, 8).cyl([x, y, z], [x, y + .015, z], .12,
        .12, 16)
      for (let i = 0; i < 6; i++) {
        geo.push().move(x, y + .12 + (i >> 1) * .15, z).rotY(i * 3.14 + .5 * (i >> 1))
        geo.set(PAPER, dice.pick(paper), CLEAN).slab(-.07, 0, .03, .07, .14, .036, .001)
        geo.pop()
      }
    })
    at.shelf((x, y, z) => pile(x, y, z, .16, .2))
  },
  fruit(geo, dice, site, at) {
    const tray = (x, y, z, width, depth) => {
      box(geo, dice, x, y, z, width, .08, depth)
      for (let i = dice.whole(2, 8); i--;) {
        geo.set(DIRT, dice.pick([[.34, .2, .1], [.24, .16, .1], [.4, .3, .12]]), { rust: 0, grow: .7 }).blob(
          x + dice.between(-width * .4, width * .4),
          y + .035,
          z + dice.between(-depth * .36, depth * .36),
          .03,
          .022,
          .03,
          8,
          .25
        )
      }
    } /* shrivelled long ago */
    at.count(3, (x, y, z) => tray(x, y, z, .3, .26))
    at.big((x, y, z) => {
      geo.set(STEEL, IRON, WORN).cyl([x, y, z], [x, y + .03, z], .1, .1, 16).slab(x - .02, y, z - .02, x + .02, y + .36,
        z + .02, .004).slab(x - .22, y + .35, z - .012, x + .22, y + .37, z + .012, .003)
      for (const side of [-1, 1]) {
        geo.lathe(x + side * .2, y + .2 + side * .03, z, [[0, 0], [.07, .012], [.09, .035], [.088, .035], [.068, .016],
          [0, .006]], 14).cyl([x + side * .2, y + .235 + side * .03, z], [x + side * .2, y + .36, z], .003, .003, 5)
      }
    })
    at.shelf((x, y, z, i) => i % 3 || tray(x, y, z, .24, .18))
  }
}

export function kiosk(kit, sells, farX, farZ, seed) {
  const { site, geo } = kit
  const dice = new Dice(seed)
  const was = [site.dice, geo.dice, geo.solid]
  const fullWidth = 1.7
  const fullDepth = 1
  const height = 2.35
  const coat = dice.pick(COATS).map(v => v * dice.between(.9, 1.1))
  const trade = NAMES[sells]
  const back = dice.chance(.5)
  site.dice = geo.dice = dice
  geo.push().move(farX, 0, farZ)
  if (back) geo.rotY(Math.PI)
  geo.solid = true
  // The container: corner posts, rails, folded sheet on three sides
  geo.set(PANEL, coat.map(v => v * .8), OLD)
  for (const x of [-fullWidth, fullWidth]) {
    for (const z of [-fullDepth, fullDepth]) geo.slab(x - .06, 0, z - .06, x + .06, height, z + .06, .012)
  }
  for (const z of [-fullDepth, fullDepth]) {
    for (const y of [0, height - .12]) geo.slab(-fullWidth, y, z - .05, fullWidth, y + .12, z + .05, .01)
  }
  for (const x of [-fullWidth, fullWidth]) {
    for (const y of [0, height - .12]) geo.slab(x - .05, y, -fullDepth, x + .05, y + .12, fullDepth, .01)
  }
  geo.set(PANEL, coat, OLD)
  const fold = geo.low > 1 ? .42 : .21
  const wave = (len, put) =>
    dice.apart(() => {
      const count = Math.round(len / fold)
      const deep = len / count
      for (let i = 0; i < count; i++) {
        put(-len / 2 + i * deep, -len / 2 + (i + 1) * deep, i & 1 ? .028 : 0)
      }
    }) /* fewer folds on a phone, so apart from the other dice */
  wave(2 * fullWidth - .12,
    (from, to, depth) => geo.slab(from, .1, -fullDepth - .02 + depth, to, height - .1, -fullDepth + .01 + depth, .006))
  for (const side of [-1, 1]) {
    wave(2 * fullDepth - .12, (from, to, width) =>
      geo.slab(side * (fullWidth - width) - .015, .1, from, side * (fullWidth - width) + .015, height - .1, to, .006))
  }
  wave(2 * fullWidth - .12,
    (from, to, depth) => geo.slab(from, .1, fullDepth - .03 + depth, to, .92, fullDepth + depth, .006))
  geo.set(PANEL, coat.map(v => v * .7), OLD).slab(-fullWidth, height - .03, -fullDepth, fullWidth, height, fullDepth,
    .008)
  geo.set(TIMBER, [.5, .38, .28], { rust: 0, grow: .5 }).slab(-fullWidth + .05, .05, -fullDepth + .05, fullWidth - .05,
    .09, fullDepth - .05, .004)
  // The side that was cut out: hinged at the top, held up by two bars. It is the roof over whoever stands there
  geo.push().move(0, height - .02, fullDepth + .05).rotX(-.16)
  wave(2 * fullWidth - .1,
    (from, to, height) =>
      geo.set(PANEL, coat.map(v => v * .95), OLD).slab(from, -.015 + height * .6, 0, to, .012 + height * .6, 1.25,
        .005))
  geo.set(STEEL, IRON, OLD).slab(-fullWidth + .05, -.04, 1.2, fullWidth - .05, .03, 1.25, .006)
  geo.pop()
  geo.solid = false
  geo.set(STEEL, IRON, OLD)
  for (const side of [-1, 1]) {
    geo.cyl([side * (fullWidth - .1), 1.35, fullDepth + .04], [side * (fullWidth - .1), height + .1, fullDepth + 1.12],
      .014, .014, 7)
  }
  // Counter: three planks, and what was sold
  geo.solid = true
  for (let i = 0; i < 3; i++) {
    geo.set(TIMBER, OAK.map(v => v * dice.between(.8, 1.1)), WORN).slab(-fullWidth + .02, .95,
      fullDepth - .36 + i * .235, fullWidth - .02, .99, fullDepth - .36 + (i + 1) * .235 - .006, .006)
  }
  geo.set(TIMBER, OAK.map(v => v * .7), WORN)
  for (const y of [1.25, 1.62]) {
    geo.slab(-fullWidth + .08, y, -fullDepth + .04, fullWidth - .08, y + .025, -fullDepth + .32, .004)
  }
  geo.solid = false
  geo.set(STEEL, IRON, WORN)
  for (const x of [-1.1, 0, 1.1]) {
    for (const y of [1.25, 1.62]) {
      geo.slab(x - .012, y - .14, -fullDepth + .04, x + .012, y, -fullDepth + .06, .002)
    }
  }
  const left = dice.chance(.5) ? -1 : 1
  const at = { count: (count, put) => {
    for (let i = 0; i < count; i++) {
      const x = -left * (-.1 + (i + .5) * 1.35 / count) + dice.between(-.05, .05)
      const z = fullDepth - .12 + dice.between(-.12, .16)
      if (dice.chance(.82)) put(x, .99, z)
    }
  }, big: put => put(left * 1.05, .99, fullDepth - .08), shelf: put => {
    for (const y of [1.275, 1.645]) {
      for (let i = 0; i < 13; i++) {
        if (dice.chance(.5)) put(-1.45 + i * .24, y, -fullDepth + .18, i)
      }
    }
  } }
  GOODS[sells](geo, dice, site, at)
  // Its name on a board on the front, painted by hand, and what it sells on a smaller one at each end
  const on = site.lampState(.7)
  const name = dice.pick(trade.slice(0, 2))
  const letterColor = dice.pick([[.8, .74, .58], [.78, .62, .3], [.62, .68, .6]])
  const sign = (str, width, height, y) => {
    geo.set(TIMBER, OAK.map(v => v * .6), WORN).slab(-width / 2 - .03, y - height / 2 - .03, 0, width / 2 + .03,
      y + height / 2 + .03, .022, .005)
    text(geo, str, 0, y, .024, Math.min(height * .82, (width - .1) / str.length / .52), letterColor, { ink: 1, pad: 0,
      width })
  }
  geo.push().move(0, 0, fullDepth + .032)
  sign(name, 1.9, .3, .56)
  geo.pop()
  for (const side of [-1, 1]) {
    geo.push().move(side * (fullWidth + .03), 0, 0).rotY(side * Math.PI / 2)
    sign(trade[2], 1.35, .24, 1.62)
    geo.pop()
  }
  // Bulbs on a wire under the roof
  const wire = curve([[-fullWidth + .1, height - .02, fullDepth + .5], [-.6, height - .17, fullDepth + .55], [.5,
    height - .18, fullDepth + .55], [fullWidth - .1, height - .02, fullDepth + .5]], geo.low ? 8 : 16)
  geo.set(RUBBER, [.12, .12, .12], CLEAN).tube(wire, .006, 5)
  for (let i = 0; i < 5; i++) {
    const x = -1.2 + i * .6
    const y = height - .19 + Math.abs(x) * .06
    const lit = on && dice.chance(.8)
    geo.set(STEEL, [1.4, 1.1, .6], WORN).cyl([x, y, fullDepth + .55], [x, y + .04, fullDepth + .55], .014, .014, 8)
    geo.set(LAMP, lit ? [1, .72, .38] : [.09, .085, .08], { ...CLEAN, variant: lit ? on : 0 }).blob(x, y - .03,
      fullDepth + .55, .027, .034, .027, 10, 0)
  }
  if (on) site.lamp([0, height - .3, fullDepth + .5], [2.6, 1.75, .85], on, 7)
  // A stovepipe where something was boiled, stools, and a crate behind the counter
  if (sells === 'coffee' || sells === 'noodles') {
    geo.set(STEEL, [.4, .38, .36], OLD).cyl([left * 1.2, height, -.5], [left * 1.2, height + .75, -.5], .07, .07, 12)
      .lathe(
        left * 1.2,
        height + .74,
        -.5,
        [[.13, 0], [0, .08]],
        12
      )
  }
  geo.solid = true
  for (const x of [-1.05, -.15, .8]) {
    if (dice.chance(.25)) continue
    const u = x + dice.between(-.12, .12)
    const z = fullDepth + .85 + dice.between(-.05, .2)
    geo.set(TIMBER, OAK.map(v => v * .8), WORN).cyl([u, .6, z], [u, .64, z], .17, .17, 16)
    geo.set(STEEL, IRON, OLD)
    for (let i = 0; i < 3; i++) {
      const angle = i * 2.094 + .4
      geo.cyl([u + Math.cos(angle) * .2, 0, z + Math.sin(angle) * .2], [u + Math.cos(angle) * .08, .6,
        z + Math.sin(angle) * .08], .012, .012, 6)
    }
    geo.hit(u, .32, z, .36, .64, .36)
  }
  geo.hit(0, height / 2, 0, 2 * fullWidth + .12, height, 2 * fullDepth + .1)
  site.surf([-left * .5, .995, fullDepth + .1])
  site.use('look', [0, 1.1, fullDepth + .2], { what: 'kiosk', label: 'The stall: ' + trade[2].toLowerCase() })
  geo.pop()
  ;[site.dice, geo.dice, geo.solid] = was
}
