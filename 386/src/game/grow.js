// Growing things. A seed box takes one plant; it needs water now and then, and simply waits when it is dry: nothing
// here ever dies of neglect.
// save.plots[key] = { kind, height: hours grown, time: when that was reckoned, watered: when it last was, count: times
// picked }. Shown as separate small meshes.
import { Mesh } from '../lib/things.js'
import { Geo, MATERIAL, curve } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'

export const MOIST = 22 // hours one watering lasts

// name, hours to ripe, how many to pick, again: where it goes on from after picking (0: pulled up)
export const SEEDS = {
  radish: { name: 'Radish', height: 15, count: 2, again: 0, ripe: 'Pull the radishes',
    got: ['Two radishes, hot enough to make your eyes water. It could be that.',
      'They come up with a small sound, like a kiss.'] },
  bean: { name: 'Beans', height: 24, count: 3, again: .55, ripe: 'Pick the beans',
    got: ['Beans. You eat the first one standing there. It snaps.',
      'A pocketful. More flowers are already on the way.'] },
  tomato: { name: 'Tomato', height: 30, count: 3, again: .6, ripe: 'Pick the tomatoes',
    got: ['It is warm from the lamp. It smells of something you have no word for any more. Green, perhaps.',
      'Three, red all the way round. You turned them yourself, every day you were here.'] },
  strawberry: { name: 'Strawberries', height: 34, count: 2, again: .6, ripe: 'Pick the strawberries',
    got: ['You had forgotten that food could do this.', 'You leave the smallest one, for whoever.'] },
  sunflower: { name: 'Sunflower', height: 36, count: 0, again: 1, ripe: 'Sunflower',
    got: ['It has turned to face the door. You decide that this is on your account.',
      'Somebody has swept up the petals and left them in a little heap.',
      'You stand face to face for a while. Neither of you has anything to add.'] },
  snowdrop: { name: 'Snowdrops', height: 20, count: 0, again: 1, ripe: 'Snowdrops',
    got: ['White, and very small, and not at all impressed by a hundred and eighty years.',
      'They nod when you breathe out.'] }
}

export const KINDS = Object.keys(SEEDS)
export const keyOf = use => use.room.id + ':' + Math.round(use.pos[0] * 4) + ',' + Math.round(use.pos[2] * 4)

// bring one plant up to date
export function tend(plant, now) {
  const until = Math.min(now, plant.watered + MOIST)
  plant.height = Math.min(SEEDS[plant.kind].height, plant.height + Math.max(0, until - plant.time))
  plant.time = now
  return plant
}

// What has seeded itself. It needs nobody: always wet, and it grows back after it was picked. Only a picked one is
// written down
export function wild(use, save) {
  const plots = save.plots ||= {}
  const key = keyOf(use)
  if (plots[key]) {
    plots[key].watered = save.hours
    return plots[key]
  }
  const chance = chanceOf('wild plant', use.room.room.seed, use.number)
  const seed = SEEDS[use.wild]
  return { kind: use.wild, height: Math.min(seed.height, seed.height * (chance < .55 ? 1 : chance) + save.hours * .8),
    time: save.hours, watered: save.hours, visited: save.hours, count: 0 }
}

export const stage = plant => {
  const grown = plant.height / SEEDS[plant.kind].height
  return grown >= 1 ? 4 : grown > .62 ? 3 : grown > .32 ? 2 : grown > .1 ? 1 : 0
}

export const STAGE = ['just planted', 'coming up', 'putting out leaves', 'in flower', 'ready']

function build(kind, stage, seed) {
  const dice = diceFor('plant', seed)
  const geo = new Geo(dice)
  const leafTint = [.42, .72, .28]
  const clean = { rust: 0, grow: 0 }
  const len = [0, .25, .62, .9, 1][stage]
  geo.solid = false
  geo.dirt = 6
  const leaf = (pos, angle, up, len, width, droop = .8) =>
    geo.set(MATERIAL.LEAF, leafTint.map(v => v * dice.between(.8, 1.2)), clean).leaf(pos, [Math.cos(angle), up,
      Math.sin(angle)], len, width, droop, 4, .5)
  const blob = (pos, radius, tint, lay = MATERIAL.CERAMIC) =>
    geo.set(lay, tint, { ...clean, variant: lay === MATERIAL.CERAMIC ? 2 : 0 }).blob(...pos, radius, radius, radius, 10,
      .03)
  // turned earth, and a label
  geo.set(MATERIAL.DIRT, [.7, .62, .55], clean)
  for (let i = 0; i < 7; i++) {
    geo.blob(dice.between(-.11, .11), -.002, dice.between(-.07, .07), .012, .007, .012, 6, .2)
  }
  geo.set(MATERIAL.TIMBER, [1.9, 1.7, 1.4], clean).slab(-.135, -.02, .05, -.11, .075, .054, .001)
  if (!stage) return toGeometry(geo.finish())
  if (kind === 'radish') {
    for (const x of [-.06, .06]) {
      for (let i = 0; i < 3 + stage; i++) {
        leaf([x, 0, 0], i * 2.4 + x * 9, 2, .16 * len, .055 * len, 1)
      }
      if (stage > 2) blob([x, .002, 0], stage === 4 ? .024 : .014, [.95, .13, .22])
    }
  } else if (kind === 'snowdrop') {
    for (let i = 0; i < 5; i++) {
      const x = dice.between(-.09, .09)
      const z = dice.between(-.05, .05)
      const height = dice.between(.14, .2) * len
      for (let index = 0; index < 3; index++) leaf([x, 0, z], i + index * 2.1, 4, height * .95, .012, .5)
      if (stage > 2) {
        const angle = dice.between(0, 6)
        const point = [x + Math.cos(angle) * .03, height * 1.02, z + Math.sin(angle) * .03]
        geo.set(MATERIAL.LEAF, leafTint, clean).tube(
          curve([[x, 0, z], [x, height, z], [x + Math.cos(angle) * .015, height * 1.12, z + Math.sin(angle) * .015],
            point], 8),
          .0022,
          4
        )
        geo.set(MATERIAL.CERAMIC, [1.2, 1.2, 1.15], { ...clean, variant: 2 })
        for (let index = 0; index < 3; index++) {
          geo.blob(point[0] + Math.cos(index * 2.09) * .005, point[1] - .014, point[2] + Math.sin(index * 2.09) * .005,
            .006, .014, .006, 6, 0)
        }
      }
    }
  } else if (kind === 'strawberry') {
    for (let i = 0; i < 5 + stage * 3; i++) {
      const angle = i * 2.4
      const reach = .11 * len * dice.between(.7, 1.2)
      const pos = [Math.cos(angle) * reach, .05 * len + dice.between(.02, .06) * len, Math.sin(angle) * reach * .7]
      geo.set(MATERIAL.LEAF, leafTint, clean).tube([[0, 0, 0], [pos[0] * .5, pos[1] * .8, pos[2] * .5], pos], .002, 4)
      for (const place of [-.8, 0, .8]) leaf(pos, angle + place, .5, .052 * len, .042 * len, .6)
    }
    if (stage > 2) {
      for (let i = 0; i < 4; i++) {
        const angle = .5 + i * .72
        const point = [Math.cos(angle) * .125, stage === 4 ? .014 : .085, Math.sin(angle) * .05 + .035]
        if (stage === 4) {
          geo.set(MATERIAL.CERAMIC, [1, .09, .07], { ...clean, variant: 2 }).blob(...point, .015, .019, .015, 9, .06)
        } else {
          for (let index = 0; index < 5; index++) {
            blob([point[0] + Math.cos(index * 1.257) * .007, point[1], point[2] + Math.sin(index * 1.257) * .007], .005,
              [1.2, 1.2, 1.1])
          }
        }
      }
    }
  } else if (kind === 'sunflower') {
    const height = .5 * len
    geo.set(MATERIAL.LEAF, leafTint.map(v => v * .8), clean).tube(
      curve([[0, 0, 0], [.012, height * .5, 0], [0, height, .01]], 8),
      .007 * len + .002,
      7
    )
    for (let i = 0; i < 2 + stage * 2; i++) {
      leaf([.008, height * (.15 + i * .1), 0], i * 2.4, .7, .15 * len, .1 * len, .9)
    }
    if (stage > 2) {
      geo.push().move(0, height, .02).rotX(stage === 4 ? .12 : -.6)
      const radiusX = stage === 4 ? .052 : .024
      geo.set(MATERIAL.DIRT, [1.6, 1, .6], clean).blob(0, 0, 0, radiusX, radiusX, .016, 14, .04)
      if (stage === 4) {
        for (const end of [0, 1]) {
          for (let i = 0; i < 17; i++) {
            const angle = i * .3696 + end * .18
            geo.set(MATERIAL.LEAF, [4, 2.4 - end * .3, .15], clean).leaf([Math.cos(angle) * radiusX * .85,
              Math.sin(angle) * radiusX * .85, end * .004], [
              Math.cos(angle),
              Math.sin(angle),
              .25 - end * .2
            ], .058, .022, .1, 2, .1)
          }
        }
      }
      geo.pop()
    }
  } else { // tomato and beans, tied to sticks
    const bean = kind === 'bean'
    const height = .48 * len
    geo.set(MATERIAL.TIMBER, [1.6, 1.3, .9], clean)
    const points = bean ? [[-.08, 0], [.08, 0]] : [[0, 0]]
    for (const [x] of points) geo.cyl([x, -.02, 0], [x * (bean ? .3 : 1), .5, 0], .005, .004, 6)
    for (const [x] of points) {
      const at =
        time => [x * (bean ? 1 - time * .7 : 1) + Math.cos(time * 14) * .011, time * height, Math.sin(time * 14) * .011]
      geo.set(MATERIAL.LEAF, leafTint.map(v => v * .75), clean).tube(Array.from({ length: 13 }, (_, i) => at(i / 12)),
        .0035, 5)
      const count = 3 + stage * (bean ? 2 : 3)
      for (let i = 0; i < count; i++) {
        const time = (i + 1) / count
        const angle = i * 2.4 + x * 30
        if (bean) {
          for (const place of [-.6, 0, .6]) leaf(at(time), angle + place, .4, .06 * len, .045 * len, .7)
        } else {
          for (let index = 0; index < 3; index++) {
            leaf(at(time), angle + (index - 1) * .7, .5, (.1 - index % 2 * .02) * len, .034 * len, 1)
          }
        }
      }
      if (stage > 2) {
        for (let i = 0; i < (bean ? 4 : 5); i++) {
          const angle = i * 2.1 + 1
          const time = .35 + i * .13
          const reach = at(time)
          const pos = [reach[0] + Math.cos(angle) * .045, reach[1] - .02,
            reach[2] + Math.abs(Math.sin(angle)) * .05 + .01]
          if (stage === 3) {
            for (let j = 0; j < 4; j++) {
              blob([pos[0] + Math.cos(j * 1.57) * .005, pos[1] + .02, pos[2] + Math.sin(j * 1.57) * .005], .005,
                bean ? [1.2, .9, 1.05] : [1.3, 1.05, .12])
            }
          } else if (bean) {
            geo.set(MATERIAL.LEAF, [.5, .95, .3], clean).tube(
              curve([[reach[0], reach[1], reach[2]], pos, [pos[0] * 1.1, pos[1] - .06, pos[2] + .01], [pos[0] * 1.05,
                pos[1] - .11, pos[2]]], 7),
              time => .0085 * Math.sin(.4 + time * 2.5),
              6
            )
          } else {
            blob(pos, .021 + (i % 3) * .003, i === 3 ? [1, .5, .08] : [1, .1, .05])
          }
        }
      }
    }
  }
  return toGeometry(geo.finish())
}

export class Grow {
  constructor(renderer, world, save) {
    Object.assign(this, { renderer, world, save, on: new Map(), checkWait: 0 })
  }

  update(dt) {
    if ((this.checkWait -= dt) < 0) {
      this.checkWait = .6
      const plots = this.save.plots ||= {}
      const seen = new Set()
      let made = 0
      for (const room of this.world.rooms.values()) {
        for (const use of room.uses) {
          if (use.type === 'plot') {
            const key = keyOf(use)
            const part = use.wild ? wild(use, this.save) : plots[key]
            if (!part) continue
            seen.add(key)
            let shown = this.on.get(key)
            const now = this.save.hours
            if (!shown && !use.wild && now - part.visited > 7 && now - part.watered > MOIST * .8 &&
              numberOf('tended', room.room.seed, Math.floor(now / 5)) % 100 < 38)
            {
              tend(part, now - 3)
              part.watered = part.time = now - 3
              part.else = 1
            }
            part.visited = now
            const sig = part.kind + stage(tend(part, now))
            if (shown?.signature !== sig && made++) {
              this.checkWait = 0 /* one at a time, the next in the next picture */
            } else if (shown?.signature !== sig) {
              if (shown) this.drop(key)
              shown = { signature: sig, loaded: room, worldPos: use.worldPos,
                mesh: new Mesh(build(part.kind, +sig.at(-1), numberOf('plant shape', room.room.seed, use.number)),
                  this.renderer.surface) }
              shown.mesh.rotation.y = use.face || (use.wild ? use.number : 0)
              if (use.wild && !use.face) {
                shown.mesh.scale.setScalar(1.75)
                shown.worldPos = [use.worldPos[0], use.worldPos[1] + .035, use.worldPos[2]]
              } /* out on the ground there is nobody to keep it small */
              this.renderer.scene.add(shown.mesh)
              this.on.set(key, shown)
            }
          }
        }
      }
      for (const key of [...this.on.keys()]) {
        if (!seen.has(key)) this.drop(key)
      }
    }
    const origin = this.renderer.origin
    for (const shown of this.on.values()) {
      shown.mesh.visible = this.world.visible.has(shown.loaded.id)
      shown.mesh.position.set(shown.worldPos[0] - origin[0], shown.worldPos[1] - origin[1],
        shown.worldPos[2] - origin[2])
    }
  }

  drop(key) {
    const shown = this.on.get(key)
    this.renderer.scene.remove(shown.mesh)
    shown.mesh.geometry.dispose()
    this.on.delete(key)
  }
}
