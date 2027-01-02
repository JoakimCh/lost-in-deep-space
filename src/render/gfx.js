// Everything about the picture that can be turned up or down, one setting at a time. The presets are only lists of
// choices. What a choice means is a few numbers, put together into renderer.tier (tune),
// and the rest of the game asks for those by name and never for the preset. `live`: takes effect at once, the others
// when the game starts. To add one: a line in DIALS, a choice in every preset
export const DIALS = [
  {
    key: 'sharp',
    title: 'Sharpness',
    live: 1,
    say: 'How many dots are drawn before the picture is stretched to the screen. Counts more than anything else.',
    of: { 30: ['30%', { scale: .3 }], 40: ['40%', { scale: .4 }], 50: ['50%', { scale: .5 }],
      62: ['62%', { scale: .62 }], 80: ['80%', { scale: .8 }], 100: ['100%', { scale: 1 }] }
  },
  { key: 'auto', title: 'When it runs slowly', live: 1,
    say: 'Whether the game may lower the sharpness by itself to keep the picture moving.',
    of: { on: ['Lower the sharpness', { auto: 1 }], off: ['Keep it', { auto: 0 }] } },
  {
    key: 'edge',
    title: 'Edges',
    say:
      'Rough shows stairs along every slanting line. Softened blurs them a little afterwards. Calm does so more, with less sharpening: fewer dots flicker when you turn, but the picture is slightly softer. Smooth is best, and heavy work for old devices.',
    of: { off: ['Rough', { msaa: 0, soft: 0 }], soft: ['Softened', { msaa: 0, soft: 1 }],
      calm: ['Calm', { msaa: 0, soft: 2 }], on: ['Smooth', { msaa: 4, soft: 0 }] }
  },
  {
    key: 'last',
    title: 'Finished picture',
    live: 1,
    say:
      'With less than full sharpness the finished picture is made a little larger than what was drawn, which smooths slanting lines. Dot for dot is crisper and a little faster, but slanting lines get rougher.',
    of: { more: ['A little larger', { over: 1.15 }], same: ['Dot for dot', { over: 1 }] }
  },
  {
    key: 'surf',
    title: 'Surfaces',
    say:
      'Fine adds scratches, threads and pores close up, relief, and reflections in what is shiny. Simple leaves out the thinnest layers of dirt and the shine of lamps on things.',
    of: { simple: ['Simple', { fine: 0, bare: 1, close: 8 }], plain: ['Ordinary', { fine: 0, bare: 0, close: 8 }],
      fine: ['Fine', { fine: 1, bare: 0, close: 512 }], deep: ['Fine and deep', { fine: 2, bare: 0, close: 512 }] }
  },
  { key: 'made', title: 'Materials',
    say: 'New is being tried out: every surface is made from a clean material, and wear, rust and moss come on top.',
    of: { old: ['As before', { finished: 0 }], new: ['New', { finished: 1 }] } },
  { key: 'tex', title: 'Textures', say: 'Size of the pictures on walls, floors and things.',
    of: { 256: ['Small', { tex: 256 }], 512: ['Medium', { tex: 512 }], 1024: ['Large', { tex: 1024 }] } },
  { key: 'slant', title: 'Textures at a slant', say: 'How clear a floor stays far ahead.',
    of: { 1: ['Blurred', { aniso: [1, 1] }], 2: ['Fair', { aniso: [2, 1] }], 4: ['Good', { aniso: [4, 2] }],
      8: ['Better', { aniso: [8, 2] }], 9: ['Best', { aniso: [8, 8] }] } },
  {
    key: 'lights',
    title: 'Lights at once',
    live: 1,
    say: 'How many lamps and small glows light up what is around them. The rest only colour the air.',
    of: {
      2: ['2', { all: 2, glows: 0, reach: 6 }],
      3: ['3', { all: 3, glows: 1, reach: 9 }],
      4: ['4', { all: 4, glows: 1, reach: 9 }],
      5: ['5', { all: 5, glows: 1, reach: 16 }],
      7: ['7', { all: 7, glows: 2, reach: 16 }],
      10: ['10', { all: 10, glows: 3, reach: 16 }],
      14: ['14', { all: 14, glows: 6, reach: 28 }],
      20: ['20', { all: 20, glows: 9, reach: 28 }]
    }
  },
  { key: 'beam', title: 'Shadows from the flashlight',
    say: 'Everything he points at has to be drawn once more for them.',
    of: { off: ['None', { shadow: 0 }], 512: ['Soft', { shadow: 512 }], 1024: ['Sharp', { shadow: 1024 }],
      1536: ['Very sharp', { shadow: 1536 }] } },
  { key: 'shade', title: 'Shadows from lamps', say: 'How exact the edge of a lamp’s shadow is.',
    of: { coarse: ['Coarse', { cells: [64, 24, 64] }], fine: ['Fine', { cells: [96, 32, 96] }] } },
  {
    key: 'bounce',
    title: 'Light from the walls',
    live: 1,
    say: 'How soon the light that walls and floors give back follows when a lamp goes on or a door opens.',
    of: { slow: ['Slowly', { slices: 48, warm: 2 }], calm: ['Calmly', { slices: 16, warm: 3 }],
      quick: ['Quickly', { slices: 16, warm: 6 }], fast: ['At once', { slices: 8, warm: 6 }] }
  },
  { key: 'rays', title: 'Evenness of that light', say: 'With fewer rays it takes longer to settle.',
    of: { 6: ['Low', { rays: 6 }], 8: ['Fair', { rays: 8 }], 12: ['Good', { rays: 12 }], 16: ['Best', { rays: 16 }] } },
  { key: 'fog', title: 'Haze', say: 'How finely the haze in the air is worked out.',
    of: { rough: ['Rough', { fog: [32, 18, 16] }], coarse: ['Coarse', { fog: [48, 27, 24] }],
      good: ['Good', { fog: [80, 45, 32] }], fine: ['Fine', { fog: [128, 72, 48] }] } },
  { key: 'glow', title: 'Glow round lamps', live: 1, say: '',
    of: { off: ['Off', { glow: 0 }], on: ['On', { glow: 1 }] } },
  { key: 'view', title: 'The view outside', say: 'Size of the painted view beyond the windows.',
    of: { 512: ['Small', { far: 512 }], 1024: ['Medium', { far: 1024 }], 1536: ['Large', { far: 1536 }],
      2048: ['Very large', { far: 2048 }] } },
  { key: 'paint', title: 'How fast that view is painted', live: 1,
    say: 'Slowly means it lags behind a little while you walk along it.',
    of: { quarter: ['Very slowly', { tpf: .25 }], half: ['Slowly', { tpf: .5 }], 1: ['Calmly', { tpf: 1 }],
      2: ['Quickly', { tpf: 2 }], 4: ['At once', { tpf: 4 }] } },
  { key: 'shape', title: 'Shapes', say: 'Round things rounder, and rims on small ones. Nothing is left out.',
    of: { simplest: ['Simplest', { low: 2 }], simple: ['Simple', { low: 1 }], full: ['Full', { low: 0 }] } },
  { key: 'plants', title: 'Plants', say: 'How thickly they grow.',
    of: { 20: ['Few', { density: .2 }], 45: ['Some', { density: .45 }], 80: ['Many', { density: .8 }],
      100: ['All', { density: 1 }] } },
  { key: 'life', title: 'Small animals and rain',
    say: 'How many insects, rats, birds and drops there are. Nothing that is dangerous.',
    of: { few: ['Few', { life: 0 }], some: ['Some', { life: 1 }], many: ['Many', { life: 2 }],
      most: ['Most', { life: 3 }] } },
  { key: 'ahead', title: 'How far ahead the ship is loaded', live: 1, say: 'Beyond that a corridor ends in haze.',
    of: { near: ['24 m', { deep: 2, hall: 24, side: .6, rooms: 22 }],
      mid: ['32 m', { deep: 3, hall: 32, side: .8, rooms: 34 }],
      far: ['44 m', { deep: 4, hall: 44, side: 1, rooms: 70 }] } }
]

export const PRESETS = {
  old: ['Old phone or tablet', { sharp: 40, auto: 'on', edge: 'soft', last: 'more', surf: 'simple', made: 'old',
    tex: 512, slant: 2, lights: 5, beam: 'off', shade: 'coarse', bounce: 'slow', rays: 6, fog: 'rough', glow: 'on',
    view: 512, paint: 'quarter', shape: 'simplest', plants: 20, life: 'few', ahead: 'near' }],
  low: ['Phone', { sharp: 62, auto: 'on', edge: 'on', last: 'more', surf: 'plain', made: 'old', tex: 512, slant: 4,
    lights: 5, beam: 512, shade: 'coarse', bounce: 'calm', rays: 8, fog: 'coarse', glow: 'on', view: 1024, paint: 1,
    shape: 'simple', plants: 45, life: 'some', ahead: 'mid' }],
  medium: ['Laptop', { sharp: 80, auto: 'on', edge: 'on', last: 'more', surf: 'fine', made: 'old', tex: 1024, slant: 8,
    lights: 7, beam: 1024, shade: 'fine', bounce: 'quick', rays: 12, fog: 'good', glow: 'on', view: 1536, paint: 2,
    shape: 'full', plants: 80, life: 'many', ahead: 'far' }],
  high: ['Desktop', { sharp: 100, auto: 'on', edge: 'on', last: 'more', surf: 'deep', made: 'old', tex: 1024, slant: 9,
    lights: 10, beam: 1536, shade: 'fine', bounce: 'fast', rays: 16, fog: 'fine', glow: 'on', view: 2048, paint: 4,
    shape: 'full', plants: 100, life: 'most', ahead: 'far' }]
}

// A choice of settings: { base: preset, set: { what differs from it } }
export class Gfx {
  constructor(base, set = {}) {
    this.base = PRESETS[base] ? base : 'low'
    this.set = {}
    for (const dial of DIALS) {
      if (set[dial.key] !== undefined && dial.of[set[dial.key]]) this.put(dial.key, set[dial.key])
    }
  }

  get(key) {
    return String(this.set[key] ?? PRESETS[this.base][1][key])
  }

  put(key, choice) {
    if (String(choice) === String(PRESETS[this.base][1][key])) {
      delete this.set[key]
    } else {
      this.set[key] = String(choice)
    }
  }

  get own() {
    return Object.keys(this.set).length
  }

  numbers() {
    const tier = {}
    for (const dial of DIALS) Object.assign(tier, dial.of[this.get(dial.key)][1])
    tier.lamps = tier.all - tier.glows
    return tier
  }

  // for ?gfx=old,edge:off and for telling somebody
  toString() {
    return this.base + Object.entries(this.set).map(([key, v]) => `,${key}:${v}`).join('')
  }

  static read(text, base) {
    if (!text) return new Gfx(base)
    const [first, ...rest] = text.split(',')
    return new Gfx(PRESETS[first] ? first : base,
      Object.fromEntries((PRESETS[first] ? rest : [first, ...rest]).map(x => x.split(':'))))
  }
}
