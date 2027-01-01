// The crane in a cargo bay. One container stands on top of a stack; the control that hangs by the painted square brings
// it down. Bridge, trolley, hook and
// container are separate meshes, and the container's colliders are appended to the room's own and moved along.
// save.crates[room] = 1 down, 2 opened.
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL } from '../ship/geo.js'
import { text } from '../ship/signs.js'
import { castings, folds } from '../ship/box.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, numberOf } from '../lib/chance.js'

const { PANEL, STEEL, TIMBER, PAPER, FABRIC, CERAMIC, LAMP, RUBBER } = MATERIAL
const YEL = [1.25, .85, .2]
const DARK = [.3, .3, .3]
const WORN = { rust: .5, grow: .2 }
const NEW = { rust: .1, grow: 0 }
const LONG = 3.05
const BROAD = 1.25
const HIGH = 2.55
const GAP = 1.4
const PAINT = [[.9, .42, .14], [.42, .58, .66], [.55, .6, .42], [.95, .78, .25], [.62, .2, .2]]
const BOX = [1.5, 1.2, .85]

// Things packed for a place nobody has reached yet. loot: what is worth taking, near the door
const LOADS = {
  piano: { loot: ['battery', 'can'],
    say: 'Blankets, straps, and under them a piano. Somebody packed a piano for the other end.' },
  seeds: { loot: ['seeds', 'seeds', 'seeds', 'bottle'],
    say: 'Drawers to the ceiling, every one with a painted flower on it. A garden, folded flat.' },
  food: { loot: ['can', 'can', 'can', 'can', 'bottle', 'bottle'],
    say: 'Food, in rows. Enough for a village, once. The rats never learned to work a crane.' },
  school: { loot: ['battery', 'filter', 'coil'],
    say: 'Small chairs, stacked. A globe of a place with no names on it yet.' },
  parts: { loot: ['fuse', 'coil', 'gasket', 'filter', 'fuse'],
    say: 'Spares, greased and wrapped, each with a card tied on. Whoever packed this expected to be needed.' }
}

const loadOf = seed => Object.keys(LOADS)[numberOf('crane load', seed) % 5]

const make = rim => {
  const geo = new Geo(new Dice(7))
  geo.solid = false
  geo.dirt = 20
  rim(geo)
  return toGeometry(geo.finish())
}

function shell(geo, tint, code) { // the steel box, open in the middle of one long side
  geo.set(PANEL, tint, WORN).slab(-LONG, 0, -BROAD, LONG, .06, BROAD, .02).slab(-LONG, 0, BROAD - .06, LONG, HIGH,
    BROAD, .02).slab(-LONG, 0, -BROAD, -LONG + .06, HIGH, BROAD, .02).slab(LONG - .06, 0, -BROAD, LONG, HIGH, BROAD,
      .02).slab(-LONG, HIGH - .06, -BROAD, LONG, HIGH, BROAD, .02).slab(-LONG, 0, -BROAD, -GAP, HIGH, -BROAD + .06, .02)
    .slab(GAP, 0, -BROAD, LONG, HIGH, -BROAD + .06, .02).slab(-GAP, HIGH - .22, -BROAD, GAP, HIGH, -BROAD + .06, .01)
  {
    const width = .037
    folds(geo, LONG - .1, BROAD + width, -LONG + .1, BROAD + width, .12, HIGH - .1)
    folds(geo, -LONG - width, BROAD - .1, -LONG - width, -BROAD + .1, .12, HIGH - .1)
    folds(geo, LONG + width, -BROAD + .1, LONG + width, BROAD - .1, .12, HIGH - .1)
    folds(geo, -LONG + .1, -BROAD - width, -GAP - .08, -BROAD - width, .12, HIGH - .1)
    folds(geo, GAP + .08, -BROAD - width, LONG - .1, -BROAD - width, .12, HIGH - .1)
    geo.set(PANEL, tint.map(v => v * .82), WORN)
    for (const x of [-LONG - width, LONG + width]) {
      for (const z of [-BROAD - width, BROAD + width]) {
        const turnX = -Math.sign(x) * .13
        const turnZ = -Math.sign(z) * .13
        geo.slab(Math.min(x, x + turnX), 0, Math.min(z, z + turnZ), Math.max(x, x + turnX), HIGH,
          Math.max(z, z + turnZ), .01)
      }
    }
    for (const [y0, y1] of [[0, .13], [HIGH - .11, HIGH]]) {
      geo.slab(-LONG - width, y0, BROAD, LONG + width, y1, BROAD + width + .004, .004).slab(-LONG - width - .004, y0,
        -BROAD, -LONG, y1, BROAD, .004).slab(LONG, y0, -BROAD, LONG + width + .004, y1, BROAD, .004).slab(-LONG - width,
          y0, -BROAD - width - .004, -GAP, y1, -BROAD, .004).slab(GAP, y0, -BROAD - width - .004, LONG + width, y1,
          -BROAD, .004)
    }
    castings(geo, -LONG - width, -BROAD - width, LONG + width, BROAD + width, 0, HIGH)
  }
  geo.set(TIMBER, [1.2, .95, .65], WORN).slab(-LONG + .07, .06, -BROAD + .07, LONG - .07, .08, BROAD - .07, .004)
  geo.push().move(-2.2, HIGH - .5, -BROAD - .045).rotY(Math.PI)
  text(geo, code, 0, 0, 0, .2, tint.map(v => v * .22))
  geo.pop()
}

// hinge at the origin, the leaf towards side
const leaf = (geo, tint, side) => {
  geo.set(PANEL, tint, WORN).slab(Math.min(0, side * GAP), .08, -.03, Math.max(0, side * GAP), HIGH - .24, .03, .012)
  for (const width of [.35, 1]) geo.slab(side * width - .13, .2, -.055, side * width + .13, HIGH - .4, -.02, .01)
  geo.set(STEEL, [1.2, 1.2, 1.2], WORN).cyl([side * (GAP - .16), .15, -.075], [side * (GAP - .16), HIGH - .3, -.075],
    .02, .02, 8)
    .slab(side * (GAP - .36) - .14, 1.05, -.1, side * (GAP - .36) + .14, 1.1, -.07, .008)
}

function cargo(geo, kind, dice) {
  const crate = (x, y, z, width, height, depth, tint = BOX) => {
    geo.push().move(x, y, z).rotY(dice.between(-.05, .05))
    geo.set(TIMBER, tint, NEW).slab(-width / 2, 0, -depth / 2, width / 2, height, depth / 2, .006)
    geo.set(TIMBER, tint.map(v => v * .7), NEW)
    for (const side of [-1, 1]) {
      geo.slab(side * width * .36 - .04, -.005, -depth / 2 - .012, side * width * .36 + .04, height + .008,
        depth / 2 + .012, .003)
    }
    geo.pop()
  }
  const tall = .08
  if (kind === 'piano') {
    geo.push().move(.55, tall, .55)
    geo.set(TIMBER, [.42, .2, .12], NEW).slab(-.76, .12, .02, .76, 1.28, .5, .01).slab(-.8, 1.28, -.02, .8, 1.32, .54,
      .008).slab(-.76, .62, -.3, .76, .72, .05, .01).slab(-.76, 0, .0, -.7, .7, .5, .008).slab(.7, 0, 0, .76, .7, .5,
        .008)
    for (const x of [-.72, .72]) {
      geo.slab(x - .035, 0, -.28, x + .035, .62, -.21, .012).slab(x - .035, .72, -.29, x + .035, .8, .05, .01)
    }
    geo.set(CERAMIC, [1.1, 1.06, .95], { rust: 0, grow: 0, variant: 2 })
    for (let i = 0; i < 36; i++) {
      geo.slab(-.665 + i * .037, .72, -.27, -.63 + i * .037, .738, -.07, .001)
    }
    geo.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: 0 })
    for (let i = 0; i < 35; i++) {
      if (![2, 6].includes(i % 7)) {
        geo.slab(-.64 + i * .037, .738, -.19, -.62 + i * .037, .75, -.07, .001)
      }
    }
    geo.set(PAPER, [1.05, 1, .88], { rust: 0, grow: 0, variant: 99 }).push().move(.05, .82, -.0).rotX(-.16).slab(-.2, 0,
      -.004, -.002, .28, 0, 0).slab(.002, 0, -.004, .2, .28, 0, 0).pop()
    geo.set(STEEL, [2, 1.5, .6], NEW)
    for (const x of [-.07, .02]) geo.slab(x, .03, -.12, x + .05, .045, .04, .004)
    geo.pop()
    geo.push().move(.5, tall, -.1)
    geo.set(TIMBER, [.42, .2, .12], NEW).slab(-.36, .44, -.16, .36, .49, .16, .008)
    for (const x of [-.31, .31]) {
      for (const z of [-.12, .12]) geo.slab(x - .02, 0, z - .02, x + .02, .44, z + .02, .005)
    }
    geo.set(FABRIC, [.55, .16, .13], NEW).slab(-.35, .49, -.15, .35, .535, .15, .02)
    geo.pop()
    for (let i = 0; i < 4; i++) {
      geo.set(FABRIC, dice.pick([[.5, .5, .55], [.35, .42, .36], [.6, .5, .32]]), NEW).push().move(
        -1.3 + dice.between(-.08, .08),
        tall + i * .1,
        .75
      ).rotY(dice.between(-.1, .1)).slab(-.42, 0, -.3, .42, .095, .3, .035).pop()
    }
    crate(-2.3, tall, .4, .9, 1.1, 1.2)
    crate(-2.3, tall + 1.1, .5, .8, .6, .9)
    crate(2.35, tall, .5, .9, .9, 1.1)
  } else if (kind === 'seeds') {
    const hue = [[1, .35, .3], [1.1, .85, .2], [.55, .4, .9], [1.1, 1.05, .95], [.95, .5, .7], [.3, .5, .95]]
    for (let rib = 0; rib < 7; rib++) {
      for (let index = 0; index < 6; index++) {
        const x = -2.45 + rib * .7
        const y = tall + .1 + index * .35
        geo.set(TIMBER, BOX.map(v => v * .95), NEW).slab(x - .34, y, .72, x + .34, y + .335, 1.15, .006)
        geo.set(TIMBER, [1.9, 1.6, 1.2], NEW).slab(x - .3, y + .03, .7, x + .3, y + .305, .725, .004)
        geo.set(STEEL, [2, 1.5, .6], NEW).cyl([x, y + .08, .7], [x, y + .08, .675], .016, .02, 8)
        const color = dice.pick(hue)
        const count = 5 + index % 2
        const cx = x
        const cy = y + .205
        for (let i = 0; i < count; i++) {
          const angle = i / count * 6.2832
          geo.set(PANEL, color, { rust: 0, grow: 0 }).cyl([cx + Math.cos(angle) * .032, cy + Math.sin(angle) * .032,
            .7], [
            cx + Math.cos(angle) * .032,
            cy + Math.sin(angle) * .032,
            .697
          ], .021, .021, 8)
        }
        geo.set(PANEL, [1.2, .9, .2], { rust: 0, grow: 0 }).cyl([cx, cy, .7], [cx, cy, .695], .016, .016, 8)
      }
    }
    crate(1.9, tall, .1, 1, .5, .6)
    crate(-2.35, tall, -.35, .9, .45, .7)
  } else if (kind === 'food') {
    for (let index = 0; index < 6; index++) {
      for (let height = 0, count = dice.whole(2, 4); height < count; height++) {
        const x = -2.45 + index * .98
        crate(x, tall + height * .5, .75, .9, .48, .75)
        geo.set(PAPER, [1, .6, .3], { ...NEW, variant: 99 }).slab(x - .14, tall + height * .5 + .13, .36, x + .14,
          tall + height * .5 + .35, .362, 0)
      }
    }
    crate(-2.4, tall, -.35, .8, .5, .8)
    crate(2.4, tall, -.4, .8, .5, .7)
  } else if (kind === 'school') {
    for (let width = 0; width < 4; width++) {
      for (let i = 0; i < 6; i++) {
        geo.push().move(-2.35 + width * .62, tall + i * .1, .7).rotY(dice.between(-.04, .04))
        geo.set(TIMBER, [1.7, 1.2, .7], NEW).slab(-.17, .3, -.16, .17, .315, .16, .004).slab(-.17, .5, .14, .17, .62,
          .155, .004)
        geo.set(STEEL, PAINT[width % 4], NEW)
        for (const x of [-.16, .16]) {
          geo.tube([[x, 0, -.2], [x, .3, -.15], [x, .305, .14], [x, .62, .165]], .009, 6).cyl([x, .3, .1], [x, 0, .22],
            .009, .009, 6)
        }
        geo.pop()
      }
    }
    for (let i = 0; i < 3; i++) {
      geo.set(TIMBER, [1.6, 1.25, .85], NEW).slab(.5, tall + .5 + i * .06, .45, 1.6, tall + .53 + i * .06, 1.05, .006)
    }
    geo.set(STEEL, DARK, NEW)
    for (const x of [.55, 1.55]) {
      for (const z of [.5, 1]) geo.cyl([x, tall, z], [x, tall + .5, z], .014, .014, 7)
    }
    geo.set(STEEL, [2, 1.5, .6], NEW).cyl([1.05, tall + .65, .75], [1.05, tall + .74, .75], .09, .03, 18).tube(
      Array.from({ length: 13 },
        (_, i) => [1.05 + Math.sin(i * .2618) * .185, tall + .93 - Math.cos(i * .2618) * .185, .75]),
      .007,
      5
    )
    geo.set(CERAMIC, [.24, .48, .62], { rust: 0, grow: 0, variant: 2 }).blob(1.05, tall + .93, .75, .165, .165, .165,
      26, 0)
    geo.set(CERAMIC, [.6, .55, .3], { rust: 0, grow: 0, variant: 2 })
    for (const [x, z, radius] of [[2.4, .3, .1], [3.4, -.2, .08], [2.9, .8, .06]]) {
      geo.blob(1.05 + Math.cos(z) * Math.cos(x) * .085, tall + .93 + Math.sin(z) * .085,
        .75 + -Math.abs(Math.cos(z) * Math.sin(x)) * .085, radius, radius, radius, 14, .15)
    }
    crate(2.45, tall, .5, .8, .9, 1)
  } else {
    for (let index = 0; index < 5; index++) {
      const x = -2.4 + index * 1.1
      geo.set(STEEL, [.5, .55, .6], NEW)
      for (const width of [-.48, .48]) {
        geo.slab(x + width - .02, tall, .5, x + width + .02, tall + 2.1, .54, .004).slab(x + width - .02, tall, 1.1,
          x + width + .02, tall + 2.1, 1.14, .004)
      }
      for (let index = 0; index < 4; index++) {
        const y = tall + .1 + index * .55
        geo.set(STEEL, [.6, .65, .7], NEW).slab(x - .5, y, .5, x + .5, y + .025, 1.14, .004)
        for (let i = 0; i < 3; i++) {
          if (dice.chance(.8)) {
            const width = x - .32 + i * .32
            const kind = dice.whole(0, 2)
            if (kind === 0) {
              geo.set(PAPER, dice.pick([[.8, .6, .38], [.9, .7, .45], [.55, .6, .5]]), { ...NEW, variant: 99 }).slab(
                width - .12,
                y + .025,
                .62,
                width + .12,
                y + dice.between(.18, .34),
                .95,
                .008
              )
            } else if (kind === 1) {
              geo.set(STEEL, [1.8, 1, .55], NEW).cyl([width, y + .025, .8], [width, y + .3, .8], .1, .1, 14)
            } else {
              geo.set(RUBBER, [1.6, .5, .35], NEW).cyl([width, y + .025, .8], [width, y + .12, .8], .13, .13, 16)
            }
          }
        }
      }
    }
    crate(2.3, tall, -.4, .9, .55, .7)
  }
}

export class Crane {
  constructor(game) {
    this.game = game
    this.on = new Map()
    this.geos = {}
  }

  geo(kind, draw) {
    return this.geos[kind] ||= make(draw)
  }

  load(loaded) {
    const use = loaded.uses.find(use => use.type === 'crane')
    if (!use) return
    const { renderer } = this.game
    const rig = use.rig
    const dice = diceFor('crane', loaded.room.seed)
    const tint = dice.pick(PAINT)
    const kind = loadOf(loaded.room.seed)
    const inShip = pos => [pos[0] + loaded.origin[0], pos[1] + loaded.origin[1], pos[2] + loaded.origin[2]]
    const stage = this.game.save.crates[loaded.id] || 0
    const mesh = geo => {
      const mesh = new Mesh(geo, renderer.surface)
      renderer.scene.add(mesh)
      return mesh
    }
    const crane = { loaded, use, kind, state: stage, flip: rig.flip, top: rig.y + loaded.origin[1], at: inShip(rig.at),
      pad: inShip(rig.pad), park: inShip(rig.park),
      z: [rig.z[0] + loaded.origin[2], rig.z[1] + loaded.origin[2]].sort((a, b) => a - b), open: stage > 1 ? 1 : 0,
      job: null, hold: 0, own: [], base: loaded.colliders.length }
    const span = crane.z[1] - crane.z[0]
    crane.own.push(crane.shell = make(geo => {
      shell(geo, tint, `${dice.pick(['EREB', 'HAUL', 'SEED', 'HOME'])} ${dice.whole(1000, 9999)}`)
      cargo(geo, kind, dice)
    }), crane.leftGeo = make(geo => leaf(geo, tint, 1)), crane.rightGeo = make(geo => leaf(geo, tint, -1)),
      crane.bridgeGeo = make(geo => {
        geo.set(PANEL, YEL, WORN)
        for (const x of [-.8, .8]) geo.slab(x - .18, .3, -span / 2, x + .18, 1.1, span / 2, .03)
        for (const z of [-span / 2 + .2, span / 2 - .2]) {
          geo.slab(-1.3, .32, z - .16, 1.3, .7, z + .16, .03)
        }
      }))
    crane.box = mesh(crane.shell)
    crane.leftLeaf = mesh(crane.leftGeo)
    crane.rightLeaf = mesh(crane.rightGeo)
    crane.bridge = mesh(crane.bridgeGeo)
    crane.trolley = mesh(this.geo('trolley', game => {
      game.set(PANEL, [.4, .42, .4], WORN).slab(-1.1, .9, -.7, 1.1, 1.7, .7, .05)
      game.set(STEEL, DARK, WORN).cyl([-.7, .8, 0], [.7, .8, 0], .34, .34, 18)
      game.set(LAMP, [1, .5, .08], { variant: 1, grow: 0 }).blob(0, .72, .55, .07, .09, .07, 10, 0)
    }))
    crane.rope = mesh(this.geo('rope', geo => {
      geo.set(STEEL, [.4, .4, .4], NEW)
      for (const x of [-.16, .16]) geo.cyl([x, 0, 0], [x, 1, 0], .018, .018, 6, false)
    }))
    crane.hook = mesh(this.geo('hook', geo => {
      geo.set(PANEL, YEL, WORN).slab(-.3, .45, -.18, .3, 1, .18, .05).slab(-1.6, .1, -.09, 1.6, .28, .09, .02)
      geo.set(STEEL, DARK, WORN).cyl([0, .28, 0], [0, .46, 0], .06, .06, 10)
      for (const place of [-1.5, 1.5]) {
        for (const z of [-1.1, 1.1]) geo.tube([[place, .12, 0], [place * 1.6, -.0, z]], .022, 6)
      }
    }))
    crane.pos = stage ? [...crane.pad] : [...crane.at]
    crane.hook2 = [crane.park[0], crane.park[1], crane.park[2]]
    loaded.colliders = Float32Array.from([...loaded.colliders, ...Array(8 * 6).fill(0)])
    if (stage) this.loot(crane)
    this.on.set(loaded.id, crane)
    this.solid(crane)
    this.place(crane)
  }

  unload(loaded) {
    const crane = this.on.get(loaded.id)
    if (!crane) return
    for (const stride of [crane.box, crane.leftLeaf, crane.rightLeaf, crane.bridge, crane.trolley, crane.rope,
      crane.hook])
    {
      this.game.renderer.scene.remove(stride)
    }
    for (const mesh of crane.own) mesh.dispose()
    this.on.delete(loaded.id)
  }

  solid(crane) { // the container's walls, wherever it is now
    const origin = crane.loaded.origin
    const side = crane.flip ? -1 : 1
    const colliders = crane.loaded.colliders
    let base = crane.base
    const box = (left, y0, front, long, high, broad) => {
      const x = [crane.pos[0] - origin[0] + side * left, crane.pos[0] - origin[0] + side * long]
      const z = [crane.pos[2] - origin[2] + side * front, crane.pos[2] - origin[2] + side * broad]
      const y = crane.pos[1] - origin[1]
      colliders.set([Math.min(...x), y + y0, Math.min(...z), Math.max(...x), y + high, Math.max(...z)], base)
      base += 6
    }
    box(-LONG, 0, BROAD - .08, LONG, HIGH, BROAD)
    box(-LONG, 0, -BROAD, -LONG + .08, HIGH, BROAD)
    box(LONG - .08, 0, -BROAD, LONG, HIGH, BROAD)
    box(-LONG, HIGH - .08, -BROAD, LONG, HIGH, BROAD)
    box(-LONG, 0, -BROAD, -GAP, HIGH, -BROAD + .08)
    box(GAP, 0, -BROAD, LONG, HIGH, -BROAD + .08)
    box(-LONG, .08, .45, LONG, 1.3, BROAD)
    if (crane.open < .5) {
      box(-GAP, 0, -BROAD, GAP, HIGH, -BROAD + .08)
    } else {
      box(0, -9, 0, 0, -9, 0)
    }
  }

  loot(crane) { // set out just inside the doors, once
    const game = this.game
    const side = crane.flip ? -1 : 1
    const loot = LOADS[crane.kind].loot
    for (const [index, kind] of loot.entries()) {
      const key = crane.loaded.id + ':k' + index
      if (game.save.taken[key] || crane.loaded.items.some(mesh => mesh.key === key)) continue
      const it = { kind, key, room: crane.loaded,
        worldPos: [crane.pad[0] + side * (-1.15 + index * 2.3 / Math.max(1, loot.length - 1)), crane.pad[1] + .085,
          crane.pad[2] + side * (-.35 + (index % 2) * .22)],
        seed: numberOf('load piece', crane.loaded.room.seed, index) }
      if (crane.open) {
        crane.loaded.items.push(it)
        game.placeItems({ room: {}, items: [it] })
      }
    }
  }

  start(crane) {
    crane.job = 0
    this.game.audio.clunk(crane.use.worldPos)
    this.game.ui.say('High up, something wakes and starts to roll.', 6)
  }

  target(u) {
    const crane = this.on.get(u.room.id)
    if (!crane) return null
    if (crane.job !== null) {
      return { label: 'Crane control', sub: 'It is moving', act: () => this.game.audio.clunk(u.worldPos) }
    }
    if (crane.state) {
      return { label: 'Crane control', sub: 'Nothing else is on its list', act: () =>
        this.game.audio.clunk(u.worldPos) }
    }
    return this.game.save.ship.power < 5
      ? { label: 'Crane control', sub: 'No power', act: () => this.game.audio.clunk(u.worldPos) }
      : { label: 'Bring down the container', sub: 'The one on top', act: () => this.start(crane) }
  }

  see(see) {
    for (const crane of this.on.values()) {
      if (crane.state) {
        const side = crane.flip ? -1 : 1
        const pos = [crane.pad[0], crane.pad[1] + 1.2, crane.pad[2] - side * BROAD]
        if (crane.state === 1 && crane.job === null) {
          see(pos, 2.6, 1.2, () => ({ label: 'Open the container', act: () => {
            crane.state = this.game.save.crates[crane.loaded.id] = 2
            this.game.audio.door(pos)
            this.game.audio.creak(pos)
            this.game.ui.say(LOADS[crane.kind].say, 9)
          } }))
        } else if (crane.state === 2 && crane.kind === 'piano') {
          see([crane.pad[0] + side * .55, crane.pad[1] + .82, crane.pad[2] + side * .35], 1.9, .6,
            () => ({ label: 'Touch the keys', act: () => this.play(crane) }))
        }
      }
    }
  }

  play(crane) {
    this.game.parlour.play([crane.pad[0], crane.pad[1] + .9, crane.pad[2]])
  }

  place(crane) {
    const origin = this.game.renderer.origin
    const top = crane.top
    const side = crane.flip ? Math.PI : 0
    const putAt = (mesh, x, height, z) => mesh.position.set(x - origin[0], height - origin[1], z - origin[2])
    const swing = crane.open * 1.9
    const width = crane.flip ? -1 : 1
    putAt(crane.box, ...crane.pos)
    crane.box.rotation.y = side
    putAt(crane.leftLeaf, crane.pos[0] - width * GAP, crane.pos[1], crane.pos[2] - width * (BROAD + .02))
    crane.leftLeaf.rotation.y = side + swing
    putAt(crane.rightLeaf, crane.pos[0] + width * GAP, crane.pos[1], crane.pos[2] - width * (BROAD + .02))
    crane.rightLeaf.rotation.y = side - swing
    putAt(crane.bridge, crane.hook2[0], top, (crane.z[0] + crane.z[1]) / 2)
    putAt(crane.trolley, crane.hook2[0], top, crane.hook2[2])
    putAt(crane.hook, ...crane.hook2)
    putAt(crane.rope, crane.hook2[0], crane.hook2[1] + .95, crane.hook2[2])
    crane.rope.scale.y = Math.max(.05, top + .8 - crane.hook2[1] - .95)
  }

  update(dt) {
    for (const crane of this.on.values()) {
      if (crane.state > 1 && crane.open < 1) {
        crane.open = Math.min(1, crane.open + dt * .5)
        if (crane.open >= 1) {
          this.solid(crane)
          this.loot(crane)
        }
      } else if (crane.state > 1 && !crane.done) {
        crane.done = 1
        this.solid(crane)
        this.loot(crane)
      }
      if (crane.job !== null) this.run(crane, dt)
      this.place(crane)
    }
  }

  run(crane, dt) { // roll over, lower, take, lift, roll back, lower, let go, lift
    const hookAt = crane.hook2
    const audio = this.game.audio
    const high = crane.top - .92
    const seat = pad => pad[1] + HIGH + .08
    const goal =
      [[crane.at[0], high, crane.at[2]], [crane.at[0], seat(crane.at), crane.at[2]], [crane.at[0], high, crane.at[2]], [
        crane.pad[0],
        high,
        crane.pad[2]
      ], [
        crane.pad[0],
        seat(crane.pad),
        crane.pad[2]
      ], [crane.pad[0], high, crane.pad[2]]][crane.job]
    const pos = this.game.player.pos
    const roll = crane.job === 0 || crane.job === 3
    const v = roll ? 1.7 : crane.job === 1 || crane.job === 5 ? 1.9 : 1.25
    if (crane.job === 4 && Math.abs(pos[0] - crane.pad[0]) < LONG + .5 &&
      Math.abs(pos[2] - crane.pad[2]) < BROAD + .5 &&
      hookAt[1] < crane.pad[1] + HIGH + 3.4)
    {
      if (!crane.waits) {
        crane.waits = 1
        audio.clunk(hookAt)
        this.game.ui.say('It stops over your head, and waits.', 5)
      }
      return
    }
    crane.waits = 0
    let left = 0
    for (let i = 0; i < 3; i++) {
      const remaining = goal[i] - hookAt[i]
      const stride = Math.min(Math.abs(remaining),
        v * dt * Math.min(1, .15 + Math.abs(remaining) * .9, .1 + (crane.run = (crane.run || 0) + dt / 3) * .7))
      hookAt[i] += Math.sign(remaining) * stride
      left = Math.max(left, Math.abs(goal[i] - hookAt[i]))
    }
    if (crane.hold) {
      const sway = roll ? Math.sin(crane.run * 1.9) * .05 * Math.min(1, left) : 0
      crane.pos = [hookAt[0] + sway, hookAt[1] - HIGH - .08, hookAt[2]]
      this.solid(crane)
    }
    if ((crane.soundWait = (crane.soundWait || 0) - dt) < 0) {
      crane.soundWait = .9
      const pos = [hookAt[0], crane.top, hookAt[2]]
      const pitch = roll ? 52 : 78
      audio.tone(pos, .16, 1.3, pitch, pitch * 1.02, 'sawtooth', .8, .2)
      audio.noise(pos, .1, 1.1, roll ? 320 : 900, 2, 'bandpass', .8, .2)
    }
    if (left < .012) {
      crane.run = 0
      crane.job++
      audio.clunk(hookAt)
      audio.noise(hookAt, .3, .25, 220, .8, 'lowpass', 1)
      if (crane.job === 2) {
        crane.hold = 1
      } else if (crane.job === 5) {
        crane.hold = 0
        crane.pos = [...crane.pad]
        this.solid(crane)
        this.game.shake = Math.max(this.game.shake, .5)
        this.game.ui.say('It sets it down as if it were asleep.', 6)
      } else if (crane.job === 6) crane.job = null
      if (crane.job === 5) crane.state = this.game.save.crates[crane.loaded.id] = 1
    }
  }
}
