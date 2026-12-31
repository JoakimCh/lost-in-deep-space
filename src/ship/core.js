// Shared constants + deterministic randomness. The whole ship is a pure function of SEED.
import { Dice, seedChance, seedOf as numberFrom } from '../lib/chance.js'

// metres; a sector is 12x12 cells, 48x48 m
export const CELL = 4
export const DECK = 4.5
export const SECT = 12
export const SM = CELL * SECT
// light-field window around the player (metres)
export const VOX = 0.25
export const WIN = [48, 12, 48]
// decks, the last section and cells across. Known once the ship is planned (sections.js)
export let DECKS = 0
export let SX = 0
export let WIDE = 0
export let secX = cx => 0
export let secZ = cz => 0 // in which section a cell lies
export const setShip = s => {
  ;({ secX, secZ, decks: DECKS, long: SX, wide: WIDE } = s)
}
export const HOME = 'erebos' // the usual ship
export const seedOf = s => s === HOME ? 0x51DE2A7 : numberFrom(s)
export let SEED = seedOf(HOME)
seedChance(SEED)
// how much of each; the test panel turns these. They never move walls
export const OPT = { water: 1, creatures: 1, decay: 1, light: 1, dens: 1, odd: 1, walkers: 1 }
// which of the suspension bays he woke up in this life. It moves no walls, only says whose pod is lit
export let BAY = 0
export const setBay = n => {
  BAY = n || 0
}

// once, before anything is generated: layouts are cached
export function configure({ seed, opt, bay }) {
  SEED = seed
  seedChance(seed)
  BAY = bay || 0
  for (const k in OPT) OPT[k] = opt?.[k] ?? 1
}

// 32^3 tileable RGBA noise volume, used identically by the CPU (placement) and the GPU (shading),
// so a plant always stands where the shader also draws moss.
export const NOISE_N = 32

export const noiseData = (() => {
  const r = new Dice(9137)
  const d = new Uint8Array(NOISE_N ** 3 * 4)
  for (let i = 0; i < d.length; i++) d[i] = r.f() * 256
  return d
})()

export function noise3(x, y, z, c) {
  const N = NOISE_N
  const M = N - 1
  x -= .5
  y -= .5
  z -= .5
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const fx = x - xi
  const fy = y - yi
  const fz = z - zi
  const s = (i, j, k) => noiseData[(((k & M) * N + (j & M)) * N + (i & M)) * 4 + c]
  const l = (a, b, t) => a + (b - a) * t
  return l(l(l(s(xi, yi, zi), s(xi + 1, yi, zi), fx), l(s(xi, yi + 1, zi), s(xi + 1, yi + 1, zi), fx), fy),
    l(l(s(xi, yi, zi + 1), s(xi + 1, yi, zi + 1), fx), l(s(xi, yi + 1, zi + 1), s(xi + 1, yi + 1, zi + 1), fx), fy),
    fz) / 255
}

const sstep = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

// The biome field. Mirrored in WGSL as `field()`.
export function field(x, y, z) {
  const a = c => noise3(x / 22, y / 9, z / 22, c) * .62 + noise3(x / 6, y / 5, z / 6, c) * .38
  return {
    growth: sstep(.40, .68, a(0)),
    rust: sstep(.25, .75, a(1)),
    wet: sstep(.42, .66, a(2)),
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

export function flick(s, t) {
  if (s < .5) return 0
  if (s < 1.5) return 1
  if (s === FLAME) {
    return .92 + .05 * Math.sin(t * 5.3) * Math.sin(t * 3.1 + 1) + .03 * Math.sin(t * 9.7 + 2) * Math.sin(t * 1.3)
  }
  return .06 +
    .94 * sstep(-.2, .1, Math.sin(t * 7.3 + s) * Math.sin(t * 3.1 + s * 1.7) + .55 * Math.sin(t * .47 + s * 2.3) + .3)
}
