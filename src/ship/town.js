// The town: where people went when they were not at work. Same kit as odd.js.
import { chair, standard } from './theatre.js'
import { coffee, counter, pie } from './diner.js'
import { bench, lantern } from './lookout.js'
import { MATERIAL } from './geo.js'
import { drape } from './cloth.js'
import { text } from './signs.js'
import { shopWindow } from './shops.js'
import { cushion } from './cushion.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'

const { PANEL, STEEL, FABRIC, CERAMIC, LAMP, GLOW, TIMBER, PAPER, DIRT } = MATERIAL
const NEAT = { rust: .12, grow: .15 }
const WORN = { rust: .45, grow: .22 }
const VINYL = { rust: 0, grow: .12, variant: 4 }
const NEON = [[1, .22, .12], [.15, .9, .8], [1, .6, .12], [.35, .5, 1], [.95, .25, .6]]

const neon = (kit, str, x, y, z, height, col, variant) => {
  const { site, geo } = kit
  const firstIndex = geo.indexCount
  const firstVertex = geo.vertexCount
  text(geo, str, x, y, z, height, variant ? col : col.map(v => .05 + v * .12), { ink: variant ? 2 : 0 })
  if (variant) {
    geo.solid = false
    geo.set(GLOW, col.map(v => v * .8), { variant: 1, rust: 0, grow: 0 })
    const width = str.length * height * .26 + height * .4
    for (const side of [-1, 1]) {
      geo.cyl([x - width, y + side * height * .72, z + .03], [x + width, y + side * height * .72, z + .03], .014, .014,
        7)
    }
    geo.solid = true
    geo.lit(MATERIAL.SIGN, firstIndex, firstVertex)
    site.lamp([x, y - .1, z + .7], col.map(v => v * .7), variant, 7)
  }
}

const pendant = (kit, x, y, z, col) => {
  const { site, geo, height: roomHeight } = kit
  const variant = site.lampState(.8)
  geo.solid = false
  geo.set(STEEL, [.4, .4, .4]).cyl([x, y + .2, z], [x, roomHeight, z], .007, .007, 5, false)
  geo.set(PANEL, [.8, .3, .1], NEAT).lathe(x, y, z, [[.24, 0], [.2, .1], [.05, .2], [0, .21]], 20)
  geo.set(LAMP, variant ? col : [.09, .09, .09], { variant }).blob(x, y + .03, z, .07, .06, .07, 12, 0)
  geo.solid = true
  if (variant) site.lamp([x, y - .1, z], col, variant, 8)
}

// A photo booth against the wall, 1.9 wide: the stool and its curtain on the left, the machine on the right
function booth(kit, dice) {
  const { site, geo } = kit
  const variant = site.lampState(.8)
  const tint = dice.pick([[.62, .13, .09], [.12, .34, .36], [.7, .5, .16]])
  const cream = [1.15, 1.08, .9]
  geo.set(PANEL, cream, NEAT).slab(-.95, .04, .02, .95, 2, .06, .01).slab(-.95, 0, .02, -.9, 2, .85, .012)
  geo.set(PANEL, tint, NEAT).slab(-.97, 1.98, 0, .97, 2.32, .9, .03).slab(.3, 0, .05, .95, 1.98, .85, .02)
  geo.set(STEEL, [1.4, 1.4, 1.4], NEAT).slab(-.92, 0, .06, .3, .05, .84, .008)
  geo.solid = false
  neon({ geo,
    site: { ...site,
      lamp: (pos, away, ...rest) => site.lamp([pos[0], pos[1], pos[2] + .35], away.map(v => v * .3), ...rest) } },
    'PHOTOS', 0, 2.15, .905, .17, [1, .4, .14], variant)
  geo.set(STEEL, [1.5, 1.45, 1.35], NEAT).cyl([-.9, 1.9, .82], [.3, 1.9, .82], .012, .012, 8)
  drape(geo, -.86, -.36, 1.9, .72, .82, diceFor('drape', site.seed), tint, false, 9)
  geo.set(CERAMIC, [.02, .022, .025], { rust: 0, grow: 0, variant: 2 }).slab(.285, .96, .22, .3, 1.42, .68, .003)
  geo.set(STEEL, [1.2, 1.2, 1.2], NEAT).slab(.28, .93, .19, .299, .96, .71, .003).slab(.28, 1.42, .19, .299, 1.45, .71,
    .003)
  for (const y of [1.52, .76]) {
    geo.set(LAMP, variant ? [1, .93, .8].map(v => v * .17) : [.12, .12, .11], { variant }).slab(.285, y, .24, .3,
      y + .12, .66, .003)
  }
  geo.set(STEEL, [1.3, 1.3, 1.3], NEAT).slab(.42, .95, .85, .84, 1.12, .875, .008)
  geo.set(CERAMIC, [.03, .03, .03], { rust: 0 }).slab(.47, .985, .875, .79, 1.07, .878, .001)
  geo.set(PAPER, [1, .97, .88], { rust: 0, grow: 0, variant: 99 }).slab(.52, 1, .86, .74, 1.045, .9, .001)
  for (let i = 0; i < 3; i++) {
    geo.set(PAPER, [1.05, 1, .9], { rust: 0, grow: 0, variant: 99 }).slab(.4 + i * .17, 1.26, .85, .51 + i * .17, 1.78,
      .856, .001)
    for (let index = 0; index < 4; index++) {
      const y = 1.275 + index * .126
      const x = .455 + i * .17
      const v = dice.between(.5, .8)
      geo.set(PAPER, [.26, .25, .23], { rust: 0, grow: 0, variant: 99 }).slab(x - .045, y, .856, x + .045, y + .11,
        .857, 0)
      geo.set(PAPER, [v, v * .96, v * .88], { rust: 0, grow: 0, variant: 99 }).slab(x - .016, y + .045, .857, x + .016,
        y + .09, .8585, .012).slab(x - .034, y, .857, x + .034, y + .032, .858, .008)
    }
  }
  geo.solid = true
  geo.set(STEEL, [1.2, 1.2, 1.2], NEAT).cyl([-.5, .05, .45], [-.5, .42, .45], .04, .04, 12)
  geo.set(TIMBER, [.9, .6, .38], NEAT).cyl([-.5, .42, .45], [-.5, .47, .45], .17, .165, 24)
  geo.hit(.62, 1, .45, .66, 2, .82)
  geo.hit(0, 1, .04, 1.9, 2, .06)
  geo.hit(-.92, 1, .45, .06, 2, .85)
  geo.hit(-.5, .24, .45, .32, .48, .32)
  if (variant) site.lamp([-.2, 1.7, .55], [.3, .26, .19], variant, 3.5)
  site.use('booth', [-.5, .6, .45], { on: variant ? 1 : 0, facing: [1, 0, 0] })
  site.use('tray', [.63, 1.02, .88])
}

export const TOWN = {
  diner(kit) { // booths, a counter, and a coffee machine that has outlived its customers
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick } = kit
    const col = dice.pick([[.75, .12, .08], [.1, .45, .42], [.75, .45, .1], [.22, .3, .55]])
    const alongX = roomWidth >= roomDepth
    const long = alongX ? roomWidth : roomDepth
    const across = alongX ? roomDepth : roomWidth
    const warm = [1, .74, .45]
    const total = Math.max(2, Math.floor((long - 4.5) / .8))
    geo.push()
    if (!alongX) geo.move(roomWidth, 0, 0).rotY(-Math.PI / 2)
    // the counter stands free, stools on one side, the machine on the other
    const z = across / 2 + .1
    const counterStart = long / 2 - total * .4
    const counterEnd = long / 2 + total * .4
    counter(site, col, counterStart, counterEnd, z)
    for (let i = 0; i < total; i++) {
      const x = counterStart + .4 + i * .8
      if (dice.chance(.12)) continue
      geo.set(STEEL, [1.4, 1.4, 1.4], NEAT).cyl([x, 0, z - .85], [x, .03, z - .85], .2, .18, 20).cyl([x, 0, z - .85], [
        x,
        .66,
        z - .85
      ], .035, .035, 10).cyl([x, .64, z - .85], [x, .68, z - .85], .19, .19, 20)
      geo.set(CERAMIC, col.map(v => v * 1.3), VINYL).lathe(x, .675, z - .85, [[.185, 0], [.2, .02], [.2, .045], [.18,
        .075], [.12, .087], [0, .08 - dice.between(0, .02)]], 22)
      geo.hit(x, .38, z - .85, .32, .76, .32)
    }
    coffee(site, counterStart + .65, 1.043, z + .08, dice.pick(['MAMA ODE', 'STRONG', 'FRESH TODAY']))
    geo.set(CERAMIC, [.12, .06, .03], { rust: 0 }).cyl([counterStart + .42, 1.09, z - .22], [counterStart + .42, 1.25,
      z - .22], .07, .08, 16)
      .cyl([counterStart + .78, 1.09, z - .22], [counterStart + .78, 1.25, z - .22], .07, .08, 16)
    site.use('look', [counterStart + .6, 1.4, z - .3], { what: 'coffee', label: 'The coffee machine' })
    pie(geo, counterEnd - .7, 1.043, z - .05, dice)
    for (let i = 0; i < total; i += 2) {
      geo.set(CERAMIC, dice.pick([[1.4, 1.35, 1.2], [.5, .12, .08]]), NEAT).lathe(counterStart + 1.5 + i * .5, 1.05,
        z - .2 + dice.between(0, .1), [[0, .004], [.034, .003], [.04, .09], [.037, .092], [.034, .014], [0, .012]], 12)
    }
    site.surf([long / 2, 1.06, z])
    site.surf([counterEnd - 1.2, 1.06, z + .1])
    for (let x = counterStart + .9; x < counterEnd; x += 2.5) pendant(kit, x, 2.1, z - .1, warm)
    geo.pop()
    let i = 0
    kit.each(u => {
      const number = i++
      if (number === 0) {
        const variant = site.lampState(.95)
        neon(kit, dice.pick(['THE LONG NIGHT', 'STARLIGHT', 'AFTER WATCH', 'EGGS ALL DAY', 'MAMA ODE']), 0, 2.35, .03,
          .36, dice.pick(NEON), variant)
      }
      if (number === 2) { // jukebox
        geo.set(TIMBER, [1.7, .9, .5], NEAT).slab(-.45, 0, .05, .45, 1.15, .6, .04)
        geo.set(GLOW, [1, .5, .12], { variant: 1, rust: 0, grow: 0 })
        const points = []
        for (let index = 0; index <= 14; index++) {
          points.push([-Math.cos(index / 14 * Math.PI) * .42, 1.1 + Math.sin(index / 14 * Math.PI) * .42, .5])
        }
        geo.tube(points, .035, 8)
        geo.set(TIMBER, [1.4, .7, .4], NEAT).cyl([0, 1.1, .1], [0, 1.1, .45], .4, .4, 26)
        geo.set(GLOW, [.1, .5, .6], { variant: 1, rust: 0, grow: 0 }).cyl([0, 1.12, .45], [0, 1.12, .46], .28, .28, 24)
        geo.set(STEEL, [1.4, 1.4, 1.4], NEAT)
        for (let width = 0; width < 7; width++) geo.slab(-.34 + width * .1, .2, .6, -.28 + width * .1, .75, .62, .006)
        geo.hit(0, .75, .33, .9, 1.5, .56)
        site.use('radio', [0, 1.1, .6], { juke: 1 })
        site.lamp([0, 1.2, .9], [.9, .5, .2], 1, 5)
        return
      }
      if (number === 0 || dice.chance(.85)) { // a booth, end on to the wall
        for (const side of [-1, 1]) {
          const v = col.map(v => v * 1.3)
          const pale = [1.5, 1.42, 1.2]
          geo.set(CERAMIC, v, VINYL).push().move(side * .93, .27, .705)
          cushion(geo, dice, .56, .19, 1.29, { ridges: 7, across: 'z', sag: .035, piping: pale, split: .3 })
          geo.pop()
          geo.set(PANEL, col.map(v => v * .5), NEAT).slab(side * 1.25 - .025, .02, .06, side * 1.25 + .025, 1.1, 1.35,
            .012)
          geo.set(CERAMIC, v, VINYL).push().move(side * 1.225, .76, .705).rotZ(side * 1.5708 + side * .06)
          cushion(geo, dice, .66, .13, 1.27, { ridges: 7, across: 'z', sag: .012, piping: pale, split: .15 })
          geo.pop()
          geo.set(STEEL, [1.5, 1.5, 1.45], NEAT).slab(side * 1.245 - .035, 1.095, .055, side * 1.245 + .035, 1.115,
            1.355, .006)
          geo.set(PANEL, [.2, .2, .2], NEAT).slab(side * .95 - .25, 0, .1, side * .95 + .25, .25, 1.3, .02)
          geo.hit(side * 1.02, .3, .7, .62, .6, 1.3)
          geo.hit(side * 1.24, .6, .7, .14, 1.15, 1.3)
        }
        geo.set(CERAMIC, [1.25, 1.2, 1.05], { rust: 0, grow: .15, variant: 4 }).slab(-.4, .71, .06, .4, .75, 1.25, .015)
        geo.set(STEEL, [1.3, 1.3, 1.3], NEAT).cyl([0, 0, .9], [0, .71, .9], .035, .035, 10)
        geo.hit(0, .38, .65, .8, .76, 1.2)
        geo.set(PAPER, [.95, .9, .75], NEAT).box(dice.between(-.15, .15), .754, .7, .14, .006, .2, .001)
        geo.set(CERAMIC, [.7, .12, .08], NEAT).cyl([.2, .75, .25], [.2, .9, .25], .03, .02, 10)
        site.surf([-.1, .76, .9])
        if (dice.chance(.5)) pendant(kit, 0, 1.75, .7, warm)
      }
    })
  },
  cinema(kit) { // a dark hall with raised rows, and a screen for the films of src/game/cinema.js
    // screen on the short wall at x = 0
    const { site, geo, dice: ownDice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick } = kit
    const dice = diceFor('sales hall', kit.room.seed)
    const alongX = roomWidth >= roomDepth
    const long = alongX ? roomWidth : roomDepth
    const across = alongX ? roomDepth : roomWidth
    geo.push()
    if (!alongX) geo.move(roomWidth, 0, 0).rotY(-Math.PI / 2)
    const flip = ownDice.chance(.5)
    if (flip) geo.move(long, 0, across).rotY(Math.PI)
    const on = ownDice.chance(.6)
    const deep = Math.min(across - 2, 9)
    const z = across / 2
    const rows = Math.floor((long - 6.6) / 1.05)
    const count = Math.floor((across - 3.6) / .62 / 2)
    const red = ownDice.pick([[.5, .05, .04], [.5, .05, .04], [.08, .16, .34], [.1, .3, .16]])
    geo.set(TIMBER, [1.1, .8, .5], NEAT).slab(.3, 0, 1.2, 1.7, .32, across - 1.2, .03)
    geo.hit(1, .16, z, 1.4, .32, across - 2.4)
    geo.solid = false
    geo.set(CERAMIC, [1.2, 1.2, 1.15], { variant: 2, rust: 0, grow: .1 }).slab(.34, 1.6, z - deep / 2, .38,
      1.6 + deep * .5, z + deep / 2, .004)
    geo.solid = true
    geo.set(FABRIC, red, WORN)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        geo.cyl([.45 + (i & 1) * .12, .3, z + side * (deep / 2 + .12 + i * .13)], [.4 + (i & 1) * .1,
          1.6 + deep * .5 + .5, z + side * (deep / 2 + .12 + i * .13)], .09, .075, 8)
      }
    }
    geo.slab(.3, 1.6 + deep * .5 + .15, z - deep / 2 - .9, .7, 1.6 + deep * .5 + 1, z + deep / 2 + .9, .05)
    for (let i = 0; i < rows; i++) {
      const x = 4.6 + i * 1.05
      const y = i * .16
      if (i) {
        geo.set(FABRIC, [.16, .05, .05], WORN).slab(x - .5, 0, wallThick + 1.1, x + .55, y, across - wallThick - 1.1,
          .01)
        geo.hit(x + .025, y / 2, z, 1.05, y, across - 2 * wallThick - 2.2)
      }
      for (const side of [-1, 1]) {
        for (let index = 0; index <= count; index++) {
          const depth = z + side * (.75 + index * .62)
          geo.push().move(x, y, depth - side * .31)
          standard(geo, index ? 0 : -side)
          geo.pop()
          if (index === count) break
          if (index === 0 && i & 1 && i < 8) {
            site.use('seat', [x - .12, y + .6, z + side * .75], { what: 'cineseat', facing: [-1, 0, 0] })
          }
          if (dice.chance(.04)) continue
          geo.push().move(x, y, depth)
          chair(geo, red, dice.chance(.82) ? dice.between(.9, 1) : dice.between(0, .06))
          geo.pop()
        }
      }
      for (const side of [-1, 1]) {
        geo.hit(x + .14, y + .45, z + side * (.75 + (count - 1) * .31), .42, .9, count * .62)
      }
      if (i % 2 === 0) {
        geo.solid = false
        geo.set(LAMP, [1, .5, .2], { variant: 1 })
        for (const side of [-1, 1]) geo.box(x - .5, y + .05, z + side * .42, .02, .03, .08, .004)
        geo.solid = true
      }
    }
    // the lever that starts the reel, on a stand of its own
    site.lamp([long / 2, .8, z], [.5, .25, .1], 1, 9)
    site.surf([1, .33, z + 1])
    site.surf([1, .33, z - 2])
    {
      const depth = z + 2.1
      geo.set(PANEL, [.62, .55, .42], WORN).slab(2.3, 0, depth - .17, 2.56, .92, depth + .17, .02).slab(2.26, .92,
        depth - .21, 2.62, .97, depth + .21, .012)
      geo.hit(2.43, .5, depth, .3, 1, .36)
      geo.solid = false
      geo.set(STEEL, [1.6, 1.2, .6], NEAT).cyl([2.44, .97, depth], [2.36, 1.2, depth], .013, .011, 8)
      geo.set(CERAMIC, [.75, .1, .07], { ...NEAT, variant: 2 }).blob(2.355, 1.215, depth, .032, .032, .032, 12, 0)
      geo.set(LAMP, on ? [1, .6, .25] : [.14, .12, .1], { variant: on ? 1 : 0 }).cyl([2.54, .97, depth + .13], [2.54,
        .985, depth + .13], .016, .016, 10)
      geo.solid = true
      const height = deep * .5
      site.use('reel', [2.42, 1.15, depth], { on,
        scr: [geo.point([.39, 1.6, z + deep / 2]), geo.point([.39, 1.6, z - deep / 2]),
          geo.point([.39, 1.6 + height, z + deep / 2])], eye: geo.point([long - .3, 5.25, z]) })
    }
    {
      const x = long - .25
      geo.solid = false
      geo.set(CERAMIC, [.03, .03, .03], NEAT).slab(x, 5, z - .5, x + .03, 5.5, z + .5, .01)
      if (on) {
        geo.set(LAMP, [.85, .95, 1], { variant: 1 }).cyl([x - .02, 5.25, z], [x, 5.25, z], .09, .09, 18)
        site.lamp([x - .5, 5.25, z], [.5, .6, .7], 1, 7)
      }
      geo.solid = true
    }
    geo.pop()
    let i = 0
    kit.each(() => {
      if (i++ < 2) {
        geo.push().move(0, 1.2, .02)
        geo.set(PANEL, [.7, .5, .2], NEAT).slab(-.45, 0, 0, .45, 1.2, .04, .01)
        geo.set(PAPER, ownDice.pick([[.9, .5, .3], [.4, .6, .7], [.8, .75, .5]]), NEAT).slab(-.4, .05, .04, .4, 1.15,
          .05, .002)
        const titles = ['LANDFALL', 'THE TIDE', 'TWO MOONS', 'ORDINARY RAIN', 'LAST SUMMER']
        ownDice.pick(titles)
        text(geo, titles[(numberOf('film shown', kit.room.seed) + i - 1) % 5], 0, .22, .054, .1, [.08, .06, .05])
        geo.pop()
      }
    })
  },
  // an arcade: shopfronts both ways round, a gallery above nobody reaches, something planted in the middle
  mall(kit) {
    const { site, geo, dice, width: roomWidth, depth: roomDepth, height: roomHeight, thick: wallThick } = kit
    const SHOPS = dice.shuffle(['TAILOR', 'RECORDS', 'TOYS', 'BARBER', 'SEEDS', 'SHOES', 'CLOCKS', 'BOOKS', 'SWEETS',
      'REPAIRS', 'FLOWERS', 'HATS', 'OPTICIAN', 'PAWN'])
    let i = 0
    let boothNumber = 0
    kit.each(() => {
      if (boothNumber++ === 1) {
        const dice = diceFor('photo booth', kit.room.seed)
        const was = geo.dice
        geo.dice = dice
        booth(kit, dice)
        geo.dice = was
        return
      }
      const shop = SHOPS[i % SHOPS.length]
      const variant = site.lampState(.75)
      const col = NEON[i++ % NEON.length]
      const wide = 1.32
      const tint = dice.pick([[.6, .16, .1], [.14, .36, .3], [.2, .26, .42], [.65, .45, .15]])
      geo.set(TIMBER, [1.3, .85, .55], WORN).slab(-wide, 0, 0, -wide + .12, 2.7, .75, .02).slab(wide - .12, 0, 0, wide,
        2.7, .75, .02)
        .slab(-wide, 2.35, 0, wide, 2.75, .75, .02).slab(-wide, 0, 0, wide, .5, .75, .02)
      geo.hit(0, 1.35, .37, wide * 2, 2.7, .76)
      neon(kit, shop, 0, 2.55, .77, .26, col, variant)
      geo.set(CERAMIC, [.2, .18, .16], NEAT).slab(-wide + .12, .5, 0, wide - .12, 2.35, .03, .004)
      for (let width = 0; width < 6; width++) {
        geo.push().move(-wide + .22 + width * .44, 3.2, .02).rotX(.4)
        geo.set(FABRIC, width & 1 ? [1.2, 1.1, .9] : tint, WORN).slab(-.22, 0, 0, .22, .02, 1.25, .004).slab(-.22, -.16,
          1.235, .22, .02, 1.25, .004)
        geo.pop()
      }
      if (variant) {
        geo.solid = false
        geo.set(LAMP, [1, .8, .55], { variant }).slab(-.9, 2.28, .3, .9, 2.33, .4, .01)
        geo.solid = true
        site.lamp([0, 2.1, .5], [.8, .62, .4], variant, 5)
      }
      const y = .5
      shopWindow(site, diceFor('shop window', kit.room.seed, i), shop)
      site.surf([dice.between(-.8, .8), y + .02, .62])
      geo.set(PANEL, [1, .95, .8], WORN).slab(-1.5, 4.15, 0, 1.5, 4.3, 1.1, .03)
      geo.set(STEEL, [1.2, 1, .6], NEAT)
      for (const place of [.5, 1]) {
        geo.cyl([-1.5, 4.3 + place, 1.05], [1.5, 4.3 + place, 1.05], .022, .022, 7)
      }
      for (let x = -1.5; x < 1.6; x += .5) geo.cyl([x, 4.3, 1.05], [x, 5.3, 1.05], .014, .014, 6)
    })
    const x = roomWidth / 2
    const z = roomDepth / 2
    const wide = Math.min(1.7, Math.min(roomWidth, roomDepth) * .16)
    geo.set(CERAMIC, [.9, .86, .76], WORN).lathe(x, 0, z, [[wide, 0], [wide + .08, .1], [wide + .02, .42], [wide + .1,
      .5], [wide - .22, .5], [wide - .25, .3], [0, .3]], 36)
    const dry = dice.chance(.6)
    if (dry) {
      geo.set(DIRT, [1, 1, 1], WORN).blob(x, .28, z, wide - .25, .16, wide - .25, 18, .1, true)
      for (let i = 0; i < 16; i++) {
        const angle = dice.between(0, 6.28)
        const away = Math.sqrt(dice.random()) * (wide - .4)
        site.plant([x + Math.cos(angle) * away, .4, z + Math.sin(angle) * away], dice.between(.35, .9))
      }
    } else {
      geo.set(STEEL, [.5, .9, .75], WORN).lathe(x, .3, z, [[.3, 0], [.12, .3], [.12, .9], [.7, 1.1], [.72, 1.15], [.1,
        1.1], [.08, 1.6], [.34, 1.7], [0, 1.72]], 28)
      if (chanceOf('spring', kit.room.seed) < .65) {
        site.use('spring', [x, .5, z], { rim: wide - .45 })
        geo.set(MATERIAL.WATER, [1, 1, 1], { rust: 0, grow: 0 })
        const radius = wide - .235
        const rimAt = i => [x + Math.cos(i / 32 * 6.2832) * radius, .43, z + Math.sin(i / 32 * 6.2832) * radius]
        for (let i = 0; i < 32; i++) {
          const corner2 = rimAt(i)
          const nextRim = rimAt(i + 1)
          const corner3 = [x, .43, z]
          geo.quad(nextRim, corner2, corner3, corner3, [0, 1, 0], [nextRim[0], nextRim[2], corner2[0], corner2[2], x, z,
            x, z])
        }
      } else {
        site.use('look', [x, .5, z], { what: 'fountain', label: 'The fountain', rim: wide - .45 })
      }
    }
    geo.hit(x, .25, z, wide * 1.75, .5, wide * 1.75)
    geo.hit(x, .25, z, wide * 2.1, .5, wide * .8)
    geo.hit(x, .25, z, wide * .8, .5, wide * 2.1)
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.5708 + .785
      const width = wide + 1.5
      if (x + Math.cos(angle) * width < 2.6 || z + Math.sin(angle) * width < 2.6) continue
      geo.push().move(x + Math.cos(angle) * width, 0, z + Math.sin(angle) * width).rotY(-angle + 1.5708)
      bench(site, 1.6, 'arcade')
      geo.pop()
    }
    {
      const dice = diceFor('bench in the square', kit.room.seed)
      const v = roomWidth >= roomDepth
      const lit = dice.chance(.85) ? dice.pick([-1, 1]) : 0
      for (const side of [-1, 1]) {
        geo.push().move(x + (v ? side * (wide + .75) : 0), 0, z + (v ? 0 : side * (wide + .75)))
        lantern(site, side === lit ? 1 : 0)
        geo.pop()
      }
    }
    const columns = Math.max(1, Math.round(Math.max(roomWidth, roomDepth) / 7))
    for (let i = 0; i < columns; i++) {
      const share = (i + .5) / columns
      const points = roomWidth >= roomDepth ? [roomWidth * share, z] : [x, roomDepth * share]
      const variant = site.lampState(.7)
      geo.solid = false
      geo.set(STEEL, [1.2, 1, .6], NEAT).cyl([points[0], 5.4, points[1]], [points[0], roomHeight, points[1]], .012,
        .012, 6, false)
      geo.set(LAMP, variant ? [1, .82, .58] : [.09, .09, .09], { variant })
      for (let j = 0; j < 6; j++) {
        geo.blob(points[0] + Math.cos(j * 1.047) * .4, 5.4, points[1] + Math.sin(j * 1.047) * .4, .11, .11, .11, 12, 0)
      }
      geo.solid = true
      if (variant) site.lamp([points[0], 5.1, points[1]], [3, 2.4, 1.6], variant, 14)
    }
  }
}
