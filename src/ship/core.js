// Shared constants + deterministic randomness. The whole ship is a pure function of SEED.
export const CELL = 4, DECK = 4.5, SECT = 12, SM = CELL * SECT   // metres; a sector is 12x12 cells, 48x48 m
export const VOX = 0.25, WIN = [48, 12, 48]                      // light-field window around the player (metres)
export let DECKS = 60, SX = 83                                   // 60 decks, 2*83+1 sectors (8 km) long
export let secX = cx => Math.floor(cx / SECT), secZ = cz => Math.floor(cz / SECT) // in which section a cell lies
export let WIDE = 0 // cells across the planned ship, 0 on the old one
export const setShip = s => { ({ secX, secZ, decks: DECKS, long: SX, wide: WIDE } = s) } // the planned ship (sections.js) has its own
export const VOID_Z = 2, HULL_Z = 6                              // |sector z|: void inside, hull outside
export const HOME = 'erebos'                                     // the usual ship
export const seedOf = s => { if (s === HOME) return 0x51DE2A7; let h = 0x811C9DC5; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 0x01000193); return h | 0 }
export let SEED = seedOf(HOME)
export const OPT = { water: 1, creatures: 1, decay: 1, light: 1, dens: 1, pads: 1, odd: 1, walkers: 1 } // how much of each; the test panel turns these. They never move walls
export let BAY = 0 // which of the suspension bays (STARTS in plan.js) he woke up in this life. It moves no walls, only says whose pod is lit
export const setBay = n => { BAY = n || 0 }
export function configure({ seed, opt, bay }) { SEED = seed; BAY = bay || 0; for (const k in OPT) OPT[k] = opt?.[k] ?? 1 } // once, before anything is generated: layouts are cached

export function hash(...a) {
  let h = SEED | 0
  for (const v of a) {
    h = Math.imul(h ^ (v | 0), 0x9E3779B1); h ^= h >>> 15
    h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13
  }
  h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16
  return h >>> 0
}
export const hashf = (...a) => hash(...a) / 4294967296

export class Rng {
  constructor(seed) { this.s = seed >>> 0 }
  f() { // mulberry32
    let t = (this.s = (this.s + 0x6D2B79F5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  r(a, b) { return a + (b - a) * this.f() }
  apart(f) { const s = this.f() * 4294967296 >>> 0; f(); this.s = s } // for whatever draws less on a phone: afterwards the dice stand the same, however often they were thrown
  i(a, b) { return Math.floor(this.r(a, b + 1)) }              // inclusive
  chance(p) { return this.f() < p }
  pick(arr) { return arr[Math.floor(this.f() * arr.length)] }
  weighted(obj) {
    let sum = 0; for (const k in obj) sum += obj[k]
    let x = this.f() * sum
    for (const k in obj) if ((x -= obj[k]) <= 0) return k
    return Object.keys(obj)[0]
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
}

// 32^3 tileable RGBA noise volume, used identically by the CPU (placement) and the GPU (shading),
// so a plant always stands where the shader also draws moss.
export const NOISE_N = 32
export const noiseData = (() => {
  const r = new Rng(9137), d = new Uint8Array(NOISE_N ** 3 * 4)
  for (let i = 0; i < d.length; i++) d[i] = r.f() * 256
  return d
})()
export function noise3(x, y, z, c) {
  const N = NOISE_N, M = N - 1
  x -= .5; y -= .5; z -= .5
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi
  const s = (i, j, k) => noiseData[(((k & M) * N + (j & M)) * N + (i & M)) * 4 + c]
  const l = (a, b, t) => a + (b - a) * t
  return l(l(l(s(xi, yi, zi), s(xi + 1, yi, zi), fx), l(s(xi, yi + 1, zi), s(xi + 1, yi + 1, zi), fx), fy),
    l(l(s(xi, yi, zi + 1), s(xi + 1, yi, zi + 1), fx), l(s(xi, yi + 1, zi + 1), s(xi + 1, yi + 1, zi + 1), fx), fy), fz) / 255
}
const sstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
// The biome field. Mirrored in WGSL as `field()`.
export function field(x, y, z) {
  const a = c => noise3(x / 22, y / 9, z / 22, c) * .62 + noise3(x / 6, y / 5, z / 6, c) * .38
  return {
    growth: sstep(.40, .68, a(0)), rust: sstep(.25, .75, a(1)), wet: sstep(.42, .66, a(2)),
    flesh: sstep(.47, .60, noise3(x / 55, y / 14, z / 55, 3))
  }
}
export const growthAt = (x, y, z) => sstep(.40, .68, noise3(x / 22, y / 9, z / 22, 0) * .62 + noise3(x / 6, y / 5, z / 6, 0) * .38) // the first of them alone, for whoever asks thousands of times
export const rustAt = (x, y, z) => sstep(.25, .75, noise3(x / 22, y / 9, z / 22, 1) * .62 + noise3(x / 6, y / 5, z / 6, 1) * .38)
// Lamp flicker, mirrored in WGSL (all but the flame). seed 0: dead, 1: steady, >1: flickering.
export const FLAME = 60 // a candle or a fire: it breathes a little, needs no power, and no switch turns it off
export function flick(s, t) {
  if (s < .5) return 0
  if (s < 1.5) return 1
  if (s === FLAME) return .92 + .05 * Math.sin(t * 5.3) * Math.sin(t * 3.1 + 1) + .03 * Math.sin(t * 9.7 + 2) * Math.sin(t * 1.3)
  return .06 + .94 * sstep(-.2, .1, Math.sin(t * 7.3 + s) * Math.sin(t * 3.1 + s * 1.7) + .55 * Math.sin(t * .47 + s * 2.3) + .3)
}
