// A hundred figures with a nodding head: twenty trades, each in five moods. body() stands on y = 0 and looks along +z,
// head() hangs on its spring at NECK. Also their small portraits for the record page.
import { M } from './geo.js'

const { CERAMIC, STEEL } = M
const A = { rust: 0, grow: 0, ex: 2 }
const TAU = Math.PI * 2
const ON = { rust: 0, grow: 0 }
export const NECK = .083
export const MOODS = ['Cheerful', 'Sleepy', 'Furious', 'Worried', 'Proud']

// trade: name, clothes, hat, its colour, what it holds
const TRADE = [
  ['Plumber', [.1, .22, .5], 'cap', [.55, .08, .06], 'wrench'],
  ['Cook', [.75, .74, .7], 'toque', [.8, .79, .75], 'spoon'],
  ['Captain', [.05, .08, .2], 'peak', [.75, .74, .7], 'spyglass'],
  ['Gardener', [.12, .34, .1], 'brim', [.62, .46, .18], 'flower'],
  ['Doctor', [.72, .76, .76], null, null, 'board'],
  ['Librarian', [.32, .16, .09], 'bun', null, 'book'],
  ['Welder', [.22, .23, .24], 'visor', [.12, .13, .14], 'torch'],
  ['Teacher', [.55, .34, .06], null, null, 'baton'],
  ['Postman', [.55, .07, .05], 'peak', [.4, .05, .04], 'letter'],
  ['Baker', [.7, .6, .42], 'flat', [.78, .76, .7], 'loaf'],
  ['Fisherman', [.7, .5, .03], 'brim', [.7, .5, .03], 'fish'],
  ['Cleaner', [.06, .36, .36], 'scarf', [.6, .16, .3], 'mop'],
  ['Night Guard', [.06, .06, .07], 'peak', [.06, .06, .07], 'lamp'],
  ['Dentist', [.35, .55, .7], null, null, 'brush'],
  ['Conductor', [.04, .04, .04], 'bun', null, 'baton'],
  ['Stargazer', [.22, .08, .36], 'beret', [.14, .05, .24], 'spyglass'],
  ['Machinist', [.62, .26, .03], 'helmet', [.75, .55, .03], 'hammer'],
  ['Diver', [.05, .05, .06], 'helmet', [.6, .36, .1], 'fish'],
  ['Undertaker', [.07, .07, .08], 'topper', [.05, .05, .05], 'flower'],
  ['Sleepwalker', [.6, .62, .72], 'nightcap', [.3, .4, .6], 'candle']
]

const SKIN = [[.72, .46, .32], [.36, .19, .11], [.56, .33, .19], [.2, .1, .06], [.78, .54, .42]]
const HAIR = [[.05, .035, .025], [.3, .15, .05], [.5, .48, .45], [.55, .36, .1], [.32, .07, .02]]
export const bobbleName = n => `The ${MOODS[n % 5]} ${TRADE[n / 5 | 0][0]}`
export const bobbleKinds = TRADE.length

const HOLD = {
  wrench(g) {
    g.set(STEEL, [1.2, 1.2, 1.2], ON).cyl([0, -.012, 0], [0, .026, 0], .0028, .0028, 8).box(-.004, .031, 0, .004, .012,
      .004, .001).box(.004, .031, 0, .004, .012, .004, .001)
  },
  spoon(g) {
    g.set(CERAMIC, [.4, .22, .09], A).cyl([0, -.01, 0], [0, .03, 0], .0016, .0016, 7).blob(0, .035, 0, .006, .008, .003,
      10, 0)
  },
  spyglass(g) {
    g.set(CERAMIC, [.55, .36, .1], A).cyl([0, -.004, 0], [0, .014, .008], .0046, .0046, 12).cyl([0, .014, .008], [0,
      .03, .017], .0036, .0036, 12)
  },
  flower(g) {
    g.set(CERAMIC, [.1, .3, .06], A).cyl([0, -.012, 0], [0, .026, 0], .0011, .0011, 6).set(CERAMIC, [.75, .2, .28], A)
    for (let i = 0; i < 6; i++) {
      g.blob(Math.cos(i / 6 * TAU) * .006, .029 + Math.sin(i / 6 * TAU) * .006, 0, .0042, .0042, .002, 8, 0)
    }
    g.set(CERAMIC, [.75, .55, .05], A).blob(0, .029, .001, .0036, .0036, .003, 8, 0)
  },
  board(g) {
    g.set(CERAMIC, [.36, .2, .09], A).box(0, .006, 0, .022, .03, .002, .0006).set(CERAMIC, [.8, .8, .76], A).box(0,
      .005, .0014, .018, .024, .0008, 0)
  },
  book(g) {
    g.set(CERAMIC, [.4, .06, .05], A).box(0, .006, 0, .02, .027, .007, .001).set(CERAMIC, [.8, .76, .62], A).box(.0012,
      .006, 0, .02, .0245, .0052, .0004)
  },
  torch(g) {
    g.set(CERAMIC, [.6, .4, .1], A).cyl([0, -.01, 0], [0, .02, 0], .0028, .0022, 9).cyl([0, .02, 0], [0, .029, .007],
      .002, .0012, 8)
  },
  baton(g) {
    g.set(CERAMIC, [.75, .73, .66], A).cyl([0, -.006, 0], [.004, .044, .01], .0013, .0007, 7).set(CERAMIC, [.05, .04,
      .04], A).blob(0, -.006, 0, .003, .004, .003, 8, 0)
  },
  letter(g) {
    g.set(CERAMIC, [.8, .76, .64], A).box(0, .008, 0, .026, .017, .0016, .0004).set(CERAMIC, [.55, .07, .05], A).box(0,
      .008, .0012, .005, .005, .0008, .0003)
  },
  loaf(g) {
    g.set(CERAMIC, [.55, .3, .1], A).blob(0, .004, .002, .0065, .024, .006, 12, 0)
  },
  fish(g) {
    g.set(CERAMIC, [.42, .5, .54], A).blob(0, .004, 0, .0042, .017, .0065, 12, 0).box(0, -.016, 0, .0015, .008, .011,
      .0005)
  },
  mop(g) {
    g.set(CERAMIC, [.45, .26, .1], A).cyl([0, -.03, 0], [0, .044, 0], .0017, .0017, 7).set(CERAMIC, [.7, .68, .6], A)
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU
      g.tube([[0, .046, 0], [Math.cos(a) * .008, .044, Math.sin(a) * .008], [Math.cos(a) * .0105, .032,
        Math.sin(a) * .0105]], .0021, 5)
    }
  },
  lamp(g) {
    g.set(CERAMIC, [.08, .08, .08], A).cyl([0, -.002, -.004], [0, .004, .015], .0032, .0036, 10).cyl([0, .004, .015], [
      0,
      .006,
      .021
    ], .0036, .0058, 12).set(CERAMIC, [.8, .75, .5], A).cyl([0, .006, .021], [0, .0062, .0217], .005, .005, 12)
  },
  brush(g) {
    g.set(CERAMIC, [.1, .5, .55], A).cyl([0, -.022, 0], [0, .034, 0], .0024, .002, 8).set(CERAMIC, [.8, .8, .8], A).box(
      0,
      .029,
      .004,
      .0036,
      .012,
      .005,
      .0006
    )
  },
  hammer(g) {
    g.set(CERAMIC, [.42, .24, .1], A).cyl([0, -.012, 0], [0, .026, 0], .002, .002, 7).set(STEEL, [1, 1, 1], ON).box(0,
      .029, .001, .007, .007, .018, .001)
  },
  candle(g) {
    g.set(CERAMIC, [.55, .4, .14], A).cyl([0, 0, 0], [0, .002, 0], .008, .008, 14).set(CERAMIC, [.8, .76, .62], A).cyl([
      0,
      .002,
      0
    ], [0, .022, 0], .0032, .0032, 10).set(CERAMIC, [.8, .45, .05], A).blob(0, .0275, 0, .0018, .005, .0018, 8, 0)
  }
}

const HAT = {
  cap(g, c) {
    g.set(CERAMIC, c, A).blob(0, .049, -.001, .0375, .026, .0375, 18, 0).box(0, .049, .037, .036, .0035, .022, .0016)
  },
  peak(g, c) {
    g.set(CERAMIC, c, A).cyl([0, .052, 0], [0, .064, 0], .034, .037, 22).cyl([0, .064, 0], [0, .07, 0], .0415, .038, 22)
      .set(CERAMIC, [.03, .03, .03], A).cyl([0, .05, 0], [0, .055, 0], .0352, .0352, 22, false).box(0, .05, .036, .038,
        .003, .018, .0014).set(CERAMIC, [.6, .42, .08], A).blob(0, .061, .0355, .005, .005, .002, 8, 0)
  },
  toque(g, c) {
    g.set(CERAMIC, c, A).cyl([0, .053, 0], [0, .072, 0], .031, .031, 22)
    for (let i = 0; i < 6; i++) {
      g.blob(Math.cos(i / 6 * TAU) * .017, .08, Math.sin(i / 6 * TAU) * .017, .018, .014, .018, 12, 0)
    }
    g.blob(0, .086, 0, .02, .013, .02, 12, 0)
  },
  brim(g, c) {
    g.set(CERAMIC, c, A).lathe(0, 0, 0, [[0, .049], [.056, .044], [.057, .046], [.034, .053], [.03, .07], [.02, .077], [
      0,
      .078
    ]], 26).set(CERAMIC, [.2, .1, .05], A).cyl([0, .053, 0], [0, .059, 0], .0345, .033, 26, false)
  },
  bun(g, c, h) {
    g.set(CERAMIC, h, A).blob(0, .043, -.006, .038, .032, .034, 16, 0).blob(0, .076, -.014, .014, .013, .014, 12, 0)
  },
  visor(g, c, h) {
    g.set(CERAMIC, h, A).blob(0, .042, -.006, .0375, .032, .034, 16, 0).push().move(0, .074, .02).rotX(-.75).set(
      CERAMIC,
      c,
      A
    ).box(0, 0, 0, .05, .056, .008, .003).set(CERAMIC, [.03, .16, .06], A).box(0, .006, .0045, .032, .016, .002, .0005)
    g.pop()
    g.set(CERAMIC, c, A).cyl([0, .054, 0], [0, .059, 0], .0365, .0355, 20, false)
  },
  flat(g, c) {
    g.set(CERAMIC, c, A).cyl([0, .052, 0], [0, .062, 0], .033, .034, 20).blob(0, .064, 0, .037, .009, .037, 16, 0)
  },
  scarf(g, c) {
    g.set(CERAMIC, c, A).blob(0, .044, -.005, .0385, .032, .035, 18, 0).blob(0, .07, .02, .006, .005, .005, 8, 0).box(
      .011,
      .073,
      .02,
      .014,
      .007,
      .003,
      .001
    ).box(-.011, .073, .02, .014, .007, .003, .001)
  },
  beret(g, c) {
    g.set(CERAMIC, c, A).push().move(.005, .064, -.004).rotZ(-.25).blob(0, 0, 0, .043, .012, .04, 18, 0).cyl([0, .01,
      0], [0, .017, 0], .0015, .0012, 6)
    g.pop()
  },
  helmet(g, c) {
    g.set(CERAMIC, c, A).lathe(0, 0, 0, [[0, .05], [.045, .049], [.0455, .052], [.039, .056], [.034, .07], [.02, .082],
      [0, .085]], 24).box(0, .076, 0, .008, .02, .05, .003)
  },
  topper(g, c) {
    g.set(CERAMIC, c, A).lathe(0, 0, 0, [[0, .053], [.044, .053], [.045, .056], [.028, .057], [.029, .1], [0, .1]], 24)
      .set(CERAMIC, [.3, .3, .32], A).cyl([0, .057, 0], [0, .064, 0], .0287, .0289, 24, false)
  },
  nightcap(g, c) {
    g.set(CERAMIC, [.75, .74, .7], A).cyl([0, .05, 0], [0, .057, 0], .037, .036, 22).set(CERAMIC, c, A).tube([[0, .055,
      0], [0, .075, -.002], [.012, .092, -.006], [.032, .092, -.01], [.044, .076, -.012]],
      t => .034 * (1 - t) ** .8 + .004, 14, true).set(CERAMIC, [.75, .74, .7], A).blob(.046, .071, -.012, .008, .008,
        .008, 10, 0)
  }
}

export const bobbleBody = (g, n) => {
  const [, c, , , hold] = TRADE[n / 5 | 0]
  const skin = SKIN[(n * 7 + (n / 5 | 0)) % 5]
  const proud = n % 5 === 4
  const mad = n % 5 === 2
  g.set(CERAMIC, [.045, .04, .04], A).lathe(0, 0, 0, [[0, 0], [.036, 0], [.037, .002], [.037, .007], [.034, .0095], [0,
    .0095]], 26)
  g.set(CERAMIC, [.05, .045, .04], A)
  for (const s of [-1, 1]) g.blob(s * .011, .013, .006, .0085, .006, .013, 12, 0)
  g.set(CERAMIC, c.map(v => v * .55), A)
  for (const s of [-1, 1]) {
    g.cyl([s * .0095, .014, 0], [s * .009, .034, 0], .0082, .009, 12)
  }
  g.set(CERAMIC, c, A).lathe(0, 0, 0, [[0, .031], [.0185, .032], [.0205, .038], [.0195, .054], [.0125, .066], [.005,
    .069], [0, .069]], 20)
  g.set(CERAMIC, [.6, .44, .12], A)
  for (const y of [.042, .05, .058]) {
    g.blob(0, y, .0197 - Math.max(0, y - .05) * .35, .0014, .0014, .0012, 6, 0)
  }
  for (const s of [-1, 1]) {
    const H = s > 0 ? [.029, .041, .02] : proud || mad ? [-.021, .037, .009] : [-.026, .033, .008]
    g.set(CERAMIC, c, A).tube([[s * .015, .061, 0], [s * (s < 0 && (proud || mad) ? .034 : .026), .051, .002], H],
      .0058, 9, true).set(CERAMIC, skin, A).blob(...H, .0062, .0062, .0062, 10, 0)
  }
  g.push().move(.029, .044, .025)
  HOLD[hold](g)
  g.pop()
  g.set(STEEL, [1.3, 1.3, 1.3], ON).tube(
    Array.from({ length: 33 },
      (_, i) => [Math.cos(i * .785) * .0052, .067 + i / 32 * .0185, Math.sin(i * .785) * .0052]),
    .0009,
    5
  )
}

export const bobbleHead = (g, n) => { // y = 0 is the neck
  const [, , hat, hc] = TRADE[n / 5 | 0]
  const m = n % 5
  const skin = SKIN[(n * 7 + (n / 5 | 0)) % 5]
  const hair = HAIR[(n * 3 + (n / 5 | 0) * 2) % 5]
  const dark = [.02, .015, .015]
  g.set(CERAMIC, skin, A).blob(0, .034, 0, .036, .0345, .034, 24, 0).blob(0, .03, .0345, .0055, .005, .006, 10, 0)
  for (const s of [-1, 1]) g.blob(s * .0355, .032, -.001, .005, .008, .006, 10, 0)
  if (hat) HAT[hat](g, hc, hair)
  if (hat !== 'bun' && hat !== 'visor' && hat !== 'scarf') {
    g.set(CERAMIC, hair, A).blob(0, hat ? .036 : .043, -.007, .0372, hat ? .029 : .032, .0325, 18, 0)
  }
  for (const s of [-1, 1]) {
    const x = s * .0125
    const z = .0305
    if (m === 1) {
      g.set(CERAMIC, dark, A).tube([[x - .006, .038, z], [x, .0355, z + .0025], [x + .006, .038, z]], .0011, 5, true)
    } else {g.set(CERAMIC, [.85, .85, .82], A).blob(x, .039, z - .001, .0066, .0076 * (m === 2 ? .8 : 1), .0035, 12, 0)
        .set(CERAMIC, dark, A).blob(x - s * (m === 2 ? .0015 : 0), .039 - (m === 3 ? -.002 : 0), z + .0022, .0029,
          .0034, .0014, 8, 0)}
    const inn = { 0: .0515, 1: .0475, 2: .0445, 3: .0535, 4: .0505 }[m]
    const out = { 0: .0505, 1: .0465, 2: .052, 3: .0475, 4: .0525 }[m]
    g.set(CERAMIC, hair, A).tube([[s * .0055, inn, .0322], [s * .0125, (inn + out) / 2 + .0008, .0315], [s * .0195, out,
      .0277]], .0016, 6, true)
  }
  const w = .012
  const b = { 0: -.006, 1: 0, 2: .004, 3: .003, 4: -.0035 }[m]
  const y = .0175
  if (m === 1) {
    g.set(CERAMIC, [.25, .05, .05], A).blob(0, .0165, .0302, .0045, .0055, .002, 10, 0)
  } else {
    g.set(CERAMIC, m === 0 ? [.4, .06, .05] : dark, A).tube(
      [-1, -.5, 0, .5, 1].map(
        t => [t * w, y + b * (1 - t * t) - (m === 0 ? -.002 : 0),
          .0325 - t * t * .0045 - (y + b * (1 - t * t) < .015 ? .0025 : 0)]
      ),
      m === 0 ? .0019 : .0013,
      6,
      true
    )
  }
}

const css = c => '#' + c.map(v => Math.round(255 * Math.min(1, v ** .45)).toString(16).padStart(2, '0')).join('')

const HATS = {
  cap: 'M9 17Q9 5 20 5Q31 5 31 17L38 18L31 20L9 19Z',
  peak: 'M8 12Q20 1 32 12L30 18L34 20H6L10 18Z',
  toque: 'M11 18V10Q6 3 14 3Q20 -1 26 3Q34 3 29 10V18Z',
  brim: 'M2 19Q9 16 11 14Q12 5 20 5Q28 5 29 14Q31 16 38 19Z',
  visor: 'M8 14L11 2H29L32 14Z',
  flat: 'M9 17Q7 9 20 9Q33 9 31 17Z',
  scarf: 'M8 20Q7 6 20 6L26 2L25 7Q33 9 32 20Q20 12 8 20Z',
  beret: 'M8 16Q8 7 24 5Q37 6 33 15Q20 12 8 16Z',
  helmet: 'M5 18Q8 16 9 14Q10 4 20 4Q30 4 31 14Q32 16 35 18Z',
  topper: 'M6 16H11V0H29V16H34V18H6Z',
  nightcap: 'M8 18Q10 6 22 4Q34 4 37 15L33 16Q30 10 28 12L32 18Z',
  bun: 'M8 20Q7 9 16 7Q15 1 20 1Q25 1 24 7Q33 9 32 20Q20 10 8 20Z',
  hair: 'M8 20Q7 7 20 7Q33 7 32 20Q28 12 20 13Q12 12 8 20Z'
}

export function portrait(n, had) { // 40 x 44
  const [, c, hat, hc] = TRADE[n / 5 | 0]
  const m = n % 5
  const skin = css(SKIN[(n * 7 + (n / 5 | 0)) % 5])
  const hair = css(HAIR[(n * 3 + (n / 5 | 0) * 2) % 5])
  const K = '#181512'
  const H = HATS[hat || 'hair']
  const hf = hc ? css(hc) : hair
  if (!had) {
    return `<svg viewBox="0 0 40 44" aria-hidden="true" fill="#4a504a"><path d="M9 44Q10 33 20 33Q30 33 31 44Z"/><circle cx="20" cy="22" r="12.5"/><path d="${H}"/></svg>`
  }
  const eyes = [14.5, 25.5].map((x, i) =>
    m === 1
      ? `<path d="M${x - 3} 21Q${x} 23.5 ${x + 3} 21" fill="none" stroke="${K}" stroke-width="1.3"/>`
      : `<ellipse cx="${x}" cy="21.5" rx="2.7" ry="${m === 2 ? 2.2 : 3}" fill="#f4f1e6"/><circle cx="${x}" cy="${
        m === 3 ? 20.7 : 21.7
      }" r="1.4" fill="${K}"/>`
  ).join('')
  const a = [17, 18, 19.5, 15.8, 17.2][m]
  const b = [17.4, 18.4, 16.3, 18.2, 16.2][m]
  return `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M9 44Q10 33 20 33Q30 33 31 44Z" fill="${
    css(c)
  }"/><circle cx="20" cy="22" r="12.5" fill="${skin}"/><path d="${H}" fill="${hf}"/>${eyes}<path d="M11 ${b}L17.5 ${a}M29 ${b}L22.5 ${a}" stroke="${hair}" stroke-width="1.5"/>${
    m === 1
      ? `<ellipse cx="20" cy="29" rx="1.8" ry="2.2" fill="#5a2320"/>`
      : `<path d="M15.5 28.5Q20 ${
        28.5 + [5, 0, -3.5, -2.5, 3][m]
      } 24.5 28.5" fill="none" stroke="${K}" stroke-width="1.4"/>`
  }</svg>`
}
