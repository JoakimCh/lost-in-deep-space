// Shared constants + deterministic randomness. The whole ship is a pure function of SEED.
import { Dice, seedChance, seedOf as numberFrom } from '../lib/chance.js'

// metres; a sector is 12x12 cells, 48x48 m
export const CELL = 4
export const DECK = 4.5
const SECT = 12
export const SECTION_SIZE = CELL * SECT
// light-field window around the player (metres)
export const VOX = 0.25
export const WIN = [48, 12, 48]
// decks, and cells across. Known once the ship is planned (sections.js)
export let DECKS = 0
export let WIDE = 0
export let secX = cx => 0
export let secZ = cz => 0 // in which section a cell lies
export const setShip = size => {
  ;({ secX, secZ, decks: DECKS, wide: WIDE } = size)
}
export const HOME = 'erebos' // the usual ship
export const seedOf = home => home === HOME ? 0x51DE2A7 : numberFrom(home)
export let SEED = seedOf(HOME)
seedChance(SEED)
// how much of each; the test panel turns these. They never move walls
export const OPT = { water: 1, creatures: 1, decay: 1, light: 1, dens: 1, odd: 1, walkers: 1 }
// which of the suspension bays he woke up in this life. It moves no walls, only says whose pod is lit
export let BAY = 0
export const setBay = start => {
  BAY = start || 0
}

export let SHIP_NAME = HOME

// once, before anything is generated: layouts are cached
export function configure({ seed, opt, bay, name }) {
  SEED = seed
  SHIP_NAME = name || HOME
  seedChance(seed)
  BAY = bay || 0
  for (const key in OPT) OPT[key] = opt?.[key] ?? 1
}

// 32^3 tileable RGBA noise volume, used identically by the CPU (placement) and the GPU (shading),
// so a plant always stands where the shader also draws moss.
export const NOISE_N = 32

export const noiseData = (() => {
  const dice = new Dice(9137)
  const data = new Uint8Array(NOISE_N ** 3 * 4)
  for (let i = 0; i < data.length; i++) data[i] = dice.random() * 256
  return data
})()

export function noise3(x, y, z, channel) {
  const noiseN = NOISE_N
  const middle = noiseN - 1
  x -= .5
  y -= .5
  z -= .5
  const cellX = Math.floor(x)
  const cellY = Math.floor(y)
  const cellZ = Math.floor(z)
  const partX = x - cellX
  const partY = y - cellY
  const partZ = z - cellZ
  const sample = (i, j, amount) =>
    noiseData[(((amount & middle) * noiseN + (j & middle)) * noiseN + (i & middle)) * 4 + channel]
  const lerp = (from, to, share) => from + (to - from) * share
  return lerp(
    lerp(lerp(sample(cellX, cellY, cellZ), sample(cellX + 1, cellY, cellZ), partX),
      lerp(sample(cellX, cellY + 1, cellZ), sample(cellX + 1, cellY + 1, cellZ), partX), partY),
    lerp(lerp(sample(cellX, cellY, cellZ + 1), sample(cellX + 1, cellY, cellZ + 1), partX),
      lerp(sample(cellX, cellY + 1, cellZ + 1), sample(cellX + 1, cellY + 1, cellZ + 1), partX), partY),
    partZ
  ) / 255
}

const sstep = (from, to, x) => {
  x = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

// The biome field. Mirrored in WGSL as `field()`.
export function field(x, y, z) {
  const layered = channel => noise3(x / 22, y / 9, z / 22, channel) * .62 + noise3(x / 6, y / 5, z / 6, channel) * .38
  return {
    growth: sstep(.40, .68, layered(0)),
    rust: sstep(.25, .75, layered(1)),
    wet: sstep(.42, .66, layered(2)),
    flesh: sstep(.47, .60, noise3(x / 55, y / 14, z / 55, 3))
  }
}

// the first of them alone, for whoever asks thousands of times
export const growthAt = (x, y, z) =>
  sstep(.40, .68, noise3(x / 22, y / 9, z / 22, 0) * .62 + noise3(x / 6, y / 5, z / 6, 0) * .38)
export const rustAt = (x, y, z) =>
  sstep(.25, .75, noise3(x / 22, y / 9, z / 22, 1) * .62 + noise3(x / 6, y / 5, z / 6, 1) * .38)
// Lamp flicker, mirrored in WGSL (all but the flame). seed 0: dead, 1: steady, >1: flickering.
// a candle or a fire: it breathes a little, needs no power, and no switch turns it off
export const FLAME = 60

export function flick(burns, share) {
  if (burns < .5) return 0
  if (burns < 1.5) return 1
  if (burns === FLAME) {
    return .92 + .05 * Math.sin(share * 5.3) * Math.sin(share * 3.1 + 1) +
      .03 * Math.sin(share * 9.7 + 2) * Math.sin(share * 1.3)
  }
  return .06 +
    .94 *
      sstep(-.2, .1, Math.sin(share * 7.3 + burns) * Math.sin(share * 3.1 + burns * 1.7) +
        .55 * Math.sin(share * .47 + burns * 2.3) + .3)
}

// The air ducts above the corridors: half its width; above the deck its floor, its roof and the middle between them; half of what it is high; half a grating
export const LOFT = { wide: .4, floor: 3.4, roof: 4.46, middle: 3.93, high: .53, hole: .34 }
