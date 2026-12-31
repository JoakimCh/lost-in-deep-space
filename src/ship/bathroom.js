// The small washroom: a toilet and a basin side by side, and the corner with towels, a robe on its hook and the scales.
import { MATERIAL, curve, BLANK } from './geo.js'
import { PROPS, wc, pipe, rose, towel as hung } from './props.js'
import { alone } from './modern.js'
import { basin, shoe } from './home.js'
import { towel } from './lock.js'
import { coat } from './berth.js'
import { spin } from './shared.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, PAPER, RUBBER } = MATERIAL
const TAU = Math.PI * 2
const WOOD = [1.2, .92, .6]
const CLEAN = { rust: 0, grow: .1 }
const WORN = { rust: .3, grow: .05 }
const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const PAINTED = { rust: .15, grow: .14, variant: 4 }
const CHROME = [1.5, 1.5, 1.5]
const BONE = [1.15, 1.1, .95]
const CLOTH = [[1.35, 1.3, 1.15], [.5, .72, .78], [.85, .62, .4], [.62, .32, .28], [.5, .6, .42]]
const turned = (geo, stepsU, place) => {
  for (let i = 0; i + 1 < place.length; i++) spin(geo, stepsU, [place[i], place[i + 1]])
}

Object.assign(PROPS, alone({
  loo(site) {
    const { geo, dice } = site
    const toiletSide = dice.chance(.5) ? 1 : -1
    const toiletX = toiletSide * .68
    const basinX = -toiletSide * .6
    const lam = dice.pick([[.5, .6, .55], [.62, .56, .42], [.42, .5, .6], [.72, .7, .62]])
    wc(site, toiletX, dice.chance(.5))
    geo.solid = false
    // a screen between them, as high as a shoulder
    geo.set(CERAMIC, lam, PAINTED).slab(toiletSide * .14 - .014, .14, .02, toiletSide * .14 + .014, 1.5, .98, .004)
    geo.set(STEEL, CHROME, WORN).cyl([toiletSide * .14, 0, .95], [toiletSide * .14, .14, .95], .014, .014, 8)
    turnedAt(geo, toiletSide * .14, 0, .95, [[.034, 0], [.03, .012], [.014, .014]])
    for (const y of [.35, 1.3]) {
      geo.slab(toiletSide * .14 - .022, y - .03, .0, toiletSide * .14 + .022, y + .03, .05, .003)
    }
    // paper on the screen, two more rolls on the cistern, and the brush
    geo.push().move(toiletSide * .154, .82, .62).rotY(toiletSide * Math.PI / 2)
    geo.set(STEEL, CHROME, WORN).tube(curve([[-.075, .06, 0], [-.075, .06, .05], [-.075, 0, .062], [.05, 0, .062]], 9),
      .0055, 6)
    if (dice.chance(.75)) {
      geo.set(PAPER, [1, .98, .92], { rust: 0, grow: .1, variant: BLANK })
      geo.push().move(-.058, 0, .062).rotZ(-Math.PI / 2)
      turned(geo, 22, [[.018, 0], [.05, 0], [.05, .1], [.018, .1], [.018, 0]])
      geo.pop()
      const length = dice.between(.06, .22)
      geo.sheet(2, 5, (u, v) => [-.057 + u * .098, -v * length, .1125 + .004 * Math.sin(v * 5)])
    }
    geo.pop()
    for (let i = 0; i < dice.whole(0, 3); i++) {
      geo.push().move(toiletX + [-.09, .05, -.02][i], .806 + (i > 1 ? .098 : 0), .125)
      geo.set(PAPER, [1, .98, .92], { rust: 0, grow: .08, variant: BLANK })
      turned(geo, 22, [[.05, 0], [.05, .097], [.018, .097], [.018, .02]])
      geo.pop()
    }
    geo.push().move(toiletX + toiletSide * .3, 0, .16)
    geo.set(CERAMIC, [.85, .86, .82], PAINTED)
    turned(geo, 20, [[.05, 0], [.055, .02], [.045, .13], [.04, .13], [.038, .03]])
    geo.set(CERAMIC, [.85, .86, .82], SMOOTH).tube([[0, .05, 0], [.006, .4, .01]], .008, 7)
    geo.pop()
    // the basin, its glass and its shelf
    basin(geo, basinX, .86, BONE)
    geo.set(STEEL, CHROME, WORN).tube(
      curve([[basinX, .86, .08], [basinX, 1.0, .1], [basinX, 1.02, .2], [basinX, .965, .23]], 8),
      .013,
      8
    )
    for (const side of [-1, 1]) {
      geo.push().move(basinX + side * .1, .858, .085)
      turned(geo, 14, [[.022, 0], [.02, .035], [.026, .04], [.024, .055], [.001, .058]])
      geo.pop()
    }
    pipe(site, [[basinX, .72, .27], [basinX, .5, .27], [basinX, .5, -.04]], .022)
    rose(geo, basinX, .5, .005, .05)
    site.part([basinX, .965, .23], 'tap')
    const round = dice.chance(.5)
    const height = 1.56
    if (round) {
      geo.set(TIMBER, WOOD.map(v => v * .8), CLEAN).tube(
        Array.from({ length: 33 },
          (_, i) => [basinX + Math.cos(i / 32 * TAU) * .305, height + Math.sin(i / 32 * TAU) * .305, .03]),
        .014,
        7
      )
      geo.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, variant: 6 }).sheet(40, 1, (u, v) => {
        const angle = -u * TAU
        return [basinX + Math.cos(angle) * .3 * (v * .999 + .001), height + Math.sin(angle) * .3 * (v * .999 + .001),
          .028]
      })
    } else {
      geo.set(STEEL, CHROME, WORN).slab(basinX - .29, height - .37, .01, basinX + .29, height + .37, .026, .003)
      geo.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, variant: 6 }).slab(basinX - .275, height - .355, .026,
        basinX + .275, height + .355, .03, 0)
    }
    {
      const y = 1.13
      geo.set(CERAMIC, [.8, .84, .82], PAINTED).slab(basinX - .3, y, .02, basinX + .3, y + .014, .14, .004)
      geo.set(STEEL, CHROME, WORN)
      for (const offset of [-.22, .22]) {
        geo.slab(basinX + offset - .008, y - .04, .015, basinX + offset + .008, y, .1, .002)
      }
      const cup = dice.pick([[.75, .35, .25], [.3, .5, .55], [.9, .86, .75]])
      geo.push().move(basinX - .2, y + .0145, .08)
      geo.set(CERAMIC, cup, SMOOTH)
      turned(geo, 20, [[.03, 0], [.035, .09], [.032, .09], [.028, .01], [.001, .01]])
      for (let i = dice.whole(1, 3); i--;) {
        const angle = dice.between(0, 6)
        const tint = dice.pick([[.75, .2, .15], [.15, .4, .6], [.85, .7, .2], [.3, .5, .25]])
        const edge = [Math.cos(angle) * .035, .165, Math.sin(angle) * .03]
        geo.set(CERAMIC, tint, SMOOTH).tube([[-edge[0] * .4, .015, -edge[2] * .4], edge], .0034, 5)
        geo.set(FABRIC, [1.5, 1.5, 1.45], CLEAN).tube([[edge[0] * .96 + .003, .143, edge[2]], [edge[0] + .003, .165,
          edge[2]]], .0056, 5)
      }
      geo.pop()
      for (let i = 0; i < 4; i++) {
        if (dice.chance(.25)) continue
        const x = basinX - .08 + i * .095
        const height = dice.between(.06, .13)
        const radius = dice.between(.016, .026)
        const tint = dice.pick([[.2, .32, .22], [.55, .35, .15], [.8, .78, .7], [.25, .3, .45], [.65, .3, .3]])
        geo.push().move(x, y + .0145, .08 + dice.between(-.02, .02))
        geo.set(CERAMIC, tint, SMOOTH)
        turned(geo, 16, [[radius, 0], [radius, height * .75], [radius * .45, height * .86]])
        geo.set(CERAMIC, [.12, .12, .12], SMOOTH)
        turned(geo, 14, [[radius * .5, height * .86], [radius * .5, height], [.001, height]])
        geo.pop()
      }
    }
    // the soap
    if (dice.chance(.75)) {
      geo.set(CERAMIC, dice.pick([[.85, .8, .6], [.6, .7, .55], [.85, .6, .6]]), SMOOTH).blob(basinX + .33, .876, .17,
        .042, .014, .028, 14, .02)
    }
    {
      const x = basinX - toiletSide * .53
      geo.set(STEEL, CHROME, WORN).cyl([x, 1.32, .012], [x, 1.32, .018], .02, .02, 12).tube(
        curve([[x, 1.325, .016], [x, 1.305, .05], [x, 1.33, .066]], 6),
        .0045,
        6
      )
      if (dice.chance(.85)) hung(geo, x, 1.312, .045, 1, dice, dice.pick(CLOTH), dice.between(.45, .6))
    }
    {
      const x = basinX + toiletSide * .32
      geo.push().move(x, 0, .3)
      geo.set(CERAMIC, dice.pick([[.7, .72, .68], [.3, .42, .45], [.6, .3, .2]]), PAINTED)
      turned(geo, 24, [[.1, 0], [.125, .26], [.12, .262], [.095, .012], [.001, .012]])
      geo.set(PAPER, [1, .97, .9], { rust: 0, grow: .1, variant: BLANK })
      for (let i = dice.whole(1, 5); i--;) {
        geo.blob(dice.between(-.05, .05), .04 + i * .035, dice.between(-.05, .05), .04, .03, .035, 9, .35)
      }
      geo.pop()
    }
    geo.solid = true
    geo.hit(toiletSide * .14, .82, .5, .04, 1.36, .97)
    geo.hit(basinX, .5, .26, .9, .8, .48)
    site.use('look', [basinX, height, .05], { what: 'mirror', label: 'The mirror', facing: [0, 0, 1], halfWidth: .29 })
  },
  hamper(site) { // towels on a rack, a robe, a basket for what is to be washed, the scales
    const { geo, dice } = site
    const shade = dice.shuffle([...CLOTH])
    geo.solid = false
    geo.set(STEEL, CHROME, WORN)
    for (const x of [-1.05, -.15]) {
      geo.slab(x - .008, 1.5, .01, x + .008, 1.62, .03, .002).cyl([x, 1.6, .02], [x, 1.6, .3], .007, .007, 8)
    }
    for (const z of [.06, .12, .18, .24, .3]) {
      geo.cyl([-1.05, 1.6, z], [-.15, 1.6, z], .006, .006, 8)
    }
    for (const x of [-.83, -.38]) {
      for (let i = dice.whole(1, 4), y = 1.607; i--; y += .058) {
        geo.push().move(x, y, .18)
        towel(geo, dice, 0, 0, 0, .36, .24, shade[dice.whole(0, 1)])
        geo.pop()
      }
    }
    geo.set(STEEL, CHROME, WORN).cyl([-1.05, 1.36, .07], [-.15, 1.36, .07], .007, .007, 8)
    for (const x of [-1.05, -.15]) geo.cyl([x, 1.36, .01], [x, 1.36, .076], .007, .007, 8)
    // folded once over the rail, a border woven into each end
    {
      const width = .25
      const x = dice.between(-.8, -.45)
      const long = dice.between(.42, .6)
      const drop = long * dice.between(.6, .85)
      const phase = dice.between(0, 6)
      const tint = shade[1]
      const total = long + drop
      for (const side of [1, -1]) {
        const from = geo.vertexCount
        geo.set(FABRIC, tint, CLEAN).sheet(26, 26, (u, v) => {
          const share = side > 0 ? u : 1 - u
          const length = v * total
          const distance = Math.abs(length - long)
          const round = Math.min(1, distance * 3.2)
          const wallX = x + (share - .5) * width * 2 * (.93 + .07 * round + .03 * Math.sin(distance * 9 + phase))
          const count = (.013 * Math.sin(share * 15 + phase) + .006 * Math.sin(share * 31 + phase * 2)) * round
          const front = length < long
          const lay = Math.min(1, distance / .012)
          return [wallX, 1.369 - distance + .006 * Math.sin(share * 15 + phase) * round,
            .07 + (front ? 1 : -1) * (.011 * Math.sqrt(1 - (1 - lay) ** 2) + (front ? .012 * round : 0)) +
            count * (front ? 1 : .5) + side * .0011]
        })
        geo.paint(from, (u, v) => {
          const edge = Math.min(v, 1 - v) * total
          const on = edge > .045 && edge < .075 || edge > .09 && edge < .1
          return tint.map(z => z * (on ? .5 : 1))
        })
        geo.weave(from, 1.6, 3)
      }
    }
    const robe = dice.chance(.8)
    if (robe) {
      geo.set(STEEL, CHROME, WORN).tube(curve([[.3, 1.62, .01], [.3, 1.6, .06], [.3, 1.63, .09]], 6), .006, 6)
      geo.push().move(.3, 1.6, .09)
      coat(geo, dice, shade[2].map(v => v * .9), .95)
      geo.pop()
      site.use('look', [.3, 1.2, .2], { what: 'robe', label: 'A bathrobe' })
    }
    // the basket: woven round, its lid a little to one side
    {
      const x = .88
      const z = .3
      const round = .21
      const stepsU = 48
      geo.push().move(x, 0, z)
      geo.set(TIMBER, [1.1, .8, .46], CLEAN)
      for (let j = 0; j < 11; j++) {
        const y = .02 + j * .046
        const radius = round * (.9 + .1 * Math.sin(j / 10 * 2.2))
        geo.sheet(stepsU, 2, (u, v) => {
          const angle = u * TAU
          const wave = Math.sin(angle * 12 + (j & 1) * Math.PI) * .006 + .007 * Math.sin(v * Math.PI)
          return [Math.sin(angle) * (radius + wave), y + v * .046, Math.cos(angle) * (radius + wave)]
        })
      }
      geo.tube(
        Array.from({ length: 25 },
          (_, i) => [Math.sin(i / 24 * TAU) * round * .985, .53, Math.cos(i / 24 * TAU) * round * .985]),
        .011,
        6
      )
      if (dice.chance(.6)) {
        geo.push().move(.02, .545, .01).rotZ(.05)
        turned(geo, 32, [[round + .01, 0], [round + .012, .014], [round * .5, .034], [.001, .038]])
        geo.set(TIMBER, WOOD, CLEAN)
        turned(geo, 14, [[.016, .036], [.02, .06], [.001, .066]])
        geo.pop()
      } else {
        geo.set(FABRIC, shade[3], CLEAN)
        geo.blob(0, .5, 0, round * .85, .08, round * .85, 16, .2)
        geo.set(FABRIC, shade[0], CLEAN).blob(.05, .55, .05, .1, .05, .12, 12, .25)
      }
      geo.pop()
    }
    // the scales
    {
      geo.push().move(-.62, 0, .62).rotY(dice.between(-.25, .25))
      const tint = dice.pick([[.82, .8, .72], [.45, .62, .6], [.8, .55, .5]])
      geo.set(CERAMIC, tint, PAINTED).slab(-.15, .012, -.17, .15, .048, .15, .014)
      geo.set(RUBBER, [.3, .3, .3], CLEAN).slab(-.125, .048, -.06, .125, .052, .135, .002)
      for (let i = 0; i < 9; i++) {
        geo.slab(-.12, .052, -.052 + i * .021, .12, .054, -.044 + i * .021, 0)
      }
      geo.set(STEEL, CHROME, WORN)
      for (const x of [-.12, .12]) {
        for (const z of [-.14, .12]) geo.cyl([x, 0, z], [x, .012, z], .016, .016, 10)
      }
      geo.push().move(0, .0485, -.115)
      turned(geo, 26, [[.045, 0], [.044, .006], [.038, .006]])
      geo.set(CERAMIC, [.93, .92, .86], SMOOTH)
      spin(geo, 26, [[.038, .004], [.001, .004]])
      geo.set(CERAMIC, [.1, .1, .1], SMOOTH)
      for (let i = -6; i <= 6; i++) {
        const angle = i * .2
        const width = .0008
        const pointAt = (round,
          share) => [Math.sin(angle) * round + Math.cos(angle) * share, .0045,
          -Math.cos(angle) * round + Math.sin(angle) * share]
        geo.quad(pointAt(i % 3 ? .031 : .027, -width), pointAt(i % 3 ? .031 : .027, width), pointAt(.036, width),
          pointAt(.036, -width), [0, 1, 0])
      }
      geo.set(CERAMIC, [.75, .08, .05], SMOOTH).quad([-.0009, .005, .008], [.0009, .005, .008], [.0009, .005, -.031], [
        -.0009,
        .005,
        -.031
      ], [0, 1, 0])
      geo.pop()
      geo.pop()
    }
    if (dice.chance(.6)) {
      for (const side of [-1, 1]) {
        shoe(geo, .3 + side * .06 + dice.between(-.02, .02), 0, .42 + dice.between(-.04, .04), shade[2].map(v =>
          v * .8
        ), dice.between(-.3, .3))
      }
    }
    geo.solid = true
    if (robe) geo.hit(.3, 1.2, .09, .5, 1, .16)
    geo.hit(.88, .28, .3, .44, .56, .44)
    geo.hit(-.6, 1.62, .16, .95, .3, .3)
    geo.hit(-.6, 1, .06, .95, .75, .09)
    site.use('look', [-.62, .08, .66], { what: 'bathscale', label: 'The scales' })
    site.use('search', [.88, .5, .32], { what: 'basket' })
  }
}))

function turnedAt(geo, x, y, z, points) {
  geo.push().move(x, y, z)
  turned(geo, 14, points)
  geo.pop()
}
