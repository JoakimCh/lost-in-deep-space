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

export function shot(kind, take, rate) { // take: which of its three takes
  const voice = VOICES[kind]
  const count = voice.len * rate | 0
  const samples = new Float32Array(count)
  let seed = 7919 * (take + 1) + kind.length * 104729 + kind.charCodeAt(0) * 31
  const rnd =
    () => (seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0,
      ((seed ^ seed >>> 13) >>> 0) / 2147483648 - 1)
  const pitch = 1 + (take - 1) * .05
  const [freqFrom, freqTo, thumpTime, thumpVolume] = voice.thump
  const [crackTime, crackVolume] = voice.crack
  const [bodyFrom, bodyTo, bodyTime, bodyVolume] = voice.body
  const [tailFreq, tailTime, tailVolume] = voice.tail
  const lowpass = freq => 1 - Math.exp(-2 * Math.PI * freq / rate)
  let phase = 0
  let low1 = 0
  let low2 = 0
  let low3 = 0
  let low4 = 0
  let prev = 0
  let top = 0
  for (let i = 0; i < count; i++) {
    const time = i / rate
    const x = rnd()
    const upper = x - prev
    prev = x
    phase += 2 * Math.PI * (freqTo + (freqFrom - freqTo) * Math.exp(-time / .028)) * pitch / rate
    const body = lowpass((bodyTo + (bodyFrom - bodyTo) * Math.exp(-time / (bodyTime * .7))) * pitch)
    low1 += (x - low1) * body
    low2 += (low1 - low2) * body
    const strength = lowpass(tailFreq * (.45 + .55 * Math.exp(-time / tailTime)))
    low3 += (x - low3) * strength
    low4 += (low3 - low4) * strength
    const on = Math.min(1, time / .0004)
    const late = Math.min(1, Math.max(0, (time - .006) / .012))
    samples[i] = Math.tanh(
      on * voice.drive *
        (Math.sin(phase) * thumpVolume * Math.exp(-time / thumpTime) +
          upper * crackVolume * .5 * Math.exp(-time / crackTime) +
          low2 * bodyVolume * 1.5 * Math.exp(-time / bodyTime) +
          low4 * tailVolume * 5 * late * Math.exp(-time / tailTime))
    )
    top = Math.max(top, Math.abs(samples[i]))
  }
  for (const [at, freq, v] of voice.iron) {
    for (let i = 0, step = (at * (1 + (take - 1) * .08)) * rate | 0, index = .05 * rate | 0;
      i < index && step + i < count; i++)
    {
      const time = i / rate
      samples[step + i] += v * Math.exp(-time / .009) *
        (Math.sin(2 * Math.PI * freq * time) + .6 * Math.sin(2 * Math.PI * freq * 1.73 * time) + .7 * rnd()) *
        Math.min(1, time / .0005)
    }
  }
  const end = .03 * rate | 0
  for (let i = 0; i < count; i++) samples[i] = samples[i] / top * voice.loud * Math.min(1, (count - i) / end)
  return samples
}
