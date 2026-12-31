// The shots. Each is worked out once, sample by sample, and then only played: harder than anything put together from
// parts while he shoots, and far less work on a phone.
// Four things on top of each other: the crack (the air), the body (the gas), the thump in the chest, and what the place
// sends back at once. Pushed until they fold over. After that the
// slide or the bolt, which is iron and quieter.
const VOICES = {
  // big and slow: a door slammed in a cellar
  colt: { thump: [140, 46, .09, 1.05], crack: [.0035, .8], body: [3400, 240, .055, 1.7], tail: [620, .2, .3],
    drive: 3.4, iron: [[.034, 1450, .1], [.098, 2150, .13]], len: .95, loud: .84 },
  // sharper, over sooner
  beretta: { thump: [178, 55, .075, .8], crack: [.0028, 1.35], body: [5600, 420, .038, 1.6], tail: [980, .16, .25],
    drive: 3.2, iron: [[.026, 2300, .09], [.074, 3100, .12]], len: .8, loud: .94 },
  // a sewing machine full of gravel
  mac: { thump: [150, 62, .045, .75], crack: [.0022, .9], body: [3000, 600, .026, 1.8], tail: [760, .075, .22],
    drive: 4.4, iron: [[.018, 980, .2], [.04, 1500, .22]], len: .42, loud: .9 },
  // small fast rounds: all crack
  mp7: { thump: [215, 78, .04, .62], crack: [.0024, 1.6], body: [7600, 700, .026, 1.35], tail: [1500, .085, .2],
    drive: 3, iron: [[.022, 3300, .06], [.05, 2600, .08]], len: .42, loud: .98 }
}

export function shot(k, n, rate) { // n: which of its three takes
  const V = VOICES[k]
  const N = V.len * rate | 0
  const d = new Float32Array(N)
  let s = 7919 * (n + 1) + k.length * 104729 + k.charCodeAt(0) * 31
  const rnd = () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 2147483648 - 1)
  const w = 1 + (n - 1) * .05
  const [f0, f1, tt, tv] = V.thump
  const [ct, cv] = V.crack
  const [b0, b1, bt, bv] = V.body
  const [lf, lt, lv] = V.tail
  const lp = f => 1 - Math.exp(-2 * Math.PI * f / rate)
  let ph = 0
  let a = 0
  let b = 0
  let c = 0
  let e = 0
  let prev = 0
  let top = 0
  for (let i = 0; i < N; i++) {
    const t = i / rate
    const x = rnd()
    const hi = x - prev
    prev = x
    ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / .028)) * w / rate
    const q = lp((b1 + (b0 - b1) * Math.exp(-t / (bt * .7))) * w)
    a += (x - a) * q
    b += (a - b) * q
    const r = lp(lf * (.45 + .55 * Math.exp(-t / lt)))
    c += (x - c) * r
    e += (c - e) * r
    const on = Math.min(1, t / .0004)
    const late = Math.min(1, Math.max(0, (t - .006) / .012))
    d[i] = Math.tanh(
      on * V.drive *
        (Math.sin(ph) * tv * Math.exp(-t / tt) + hi * cv * .5 * Math.exp(-t / ct) + b * bv * 1.5 * Math.exp(-t / bt) +
          e * lv * 5 * late * Math.exp(-t / lt))
    )
    top = Math.max(top, Math.abs(d[i]))
  }
  for (const [at, f, v] of V.iron) {
    for (let i = 0, o = (at * (1 + (n - 1) * .08)) * rate | 0, M = .05 * rate | 0; i < M && o + i < N; i++) {
      const t = i / rate
      d[o + i] += v * Math.exp(-t / .009) *
        (Math.sin(2 * Math.PI * f * t) + .6 * Math.sin(2 * Math.PI * f * 1.73 * t) + .7 * rnd()) *
        Math.min(1, t / .0005)
    }
  }
  const end = .03 * rate | 0
  for (let i = 0; i < N; i++) d[i] = d[i] / top * V.loud * Math.min(1, (N - i) / end)
  return d
}
