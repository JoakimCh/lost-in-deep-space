// Loading and cocking, as a list of moments. Each moment may say how the gun is held (gun: right, up, back, and three
// turns), where the left hand is (hand), where the magazine is (magazine: metres out of the gun, then an offset; null
// when nobody holds one), how far the slide is back (slide) and what happens then (event, heard and acted on by
// arms.js). No two loads need be alike: he may pull the slide or let it go with his thumb, slap twice, scrape past the
// opening, or drop the fresh one.
import { MAG } from '../ship/guns.js'

const LONG = gun => gun === 'mac' || gun === 'mp7'

class Script {
  constructor() {
    this.time = 0
    this.tracks = { gun: [], hand: [], magazine: [], slide: [] }
    this.events = []
  }

  at(dt, changes) {
    this.time += dt
    for (const key in changes) {
      key === 'event' ? this.events.push([this.time, changes.event]) : this.tracks[key].push([this.time, changes[key]])
    }
    return this
  }

  scale(seconds) {
    const scale = seconds / this.time
    for (const key in this.tracks) {
      for (const point of this.tracks[key]) point[0] *= scale
    }
    for (const event of this.events) event[0] *= scale
    this.time = seconds
    return this
  }

  // [before, after, how far between them] of one of the lists
  get(part, time) {
    const track = this.tracks[part]
    if (!track.length) return null
    let i = 0
    while (i < track.length - 1 && track[i + 1][0] <= time) i++
    const from = track[i]
    const to = track[i + 1]
    if (!to) return [from[1], from[1], 0]
    const x = Math.max(0, Math.min(1, (time - from[0]) / Math.max(1e-4, to[0] - from[0])))
    return [from[1], to[1], part === 'slide' ? x : x * x * (3 - 2 * x)]
  }
}

const rest = [0, 0, 0, 0, 0, 0]
const home = gun => LONG(gun) ? 'fore' : 'off'

// how: 'clean', 'twice' (it does not catch, so he hits it again), 'scrape' (misses the opening), 'drop' (loses the
// fresh one and takes another), 'slip' (loses hold of the slide)
// empty: it has to be cocked afterwards. open: the slide stands back
export function loading(gun, seconds, empty, how, thumb, open = empty) {
  const script = new Script()
  const fullLong = MAG[gun].long
  const long = LONG(gun)
  const out = long ? [-.03, .07, -.05, .22, .12, -.42] : [-.06, .085, -.01, .3, .1, -.5]
  const low = [out[0], out[1] - .02, out[2], out[3] - .16, out[4], out[5] + .1]
  const jolt = (pose, y, turn) => [pose[0], pose[1] + y, pose[2], pose[3] + turn, pose[4], pose[5]]
  script.at(0, { gun: rest, hand: home(gun), slide: open ? 1 : 0, magazine: [0, 0, 0, 0] }).at(.2, { gun: out,
    event: 'release', magazine: [0, 0, 0, 0] })
  script.at(.05, { magazine: [fullLong * .5, 0, 0, 0], hand: 'off' }).at(.02, { event: 'fall', magazine: null })
  const fetch = () =>
    script.at(.2, { hand: 'off', gun: low }).at(.02, { magazine: [fullLong + .16, -.12, -.12, .12], hand: 'mag' }).at(
      .27,
      {
        magazine: [fullLong + .035, -.006, 0, .004],
        hand: 'mag',
        gun: out
      }
    )
  fetch()
  if (how === 'drop') {
    script.at(.05, { event: 'lose', magazine: null, hand: 'mag' }).at(.16, { hand: 'gone', gun: jolt(low, -.02, -.1) })
      .at(.2, {
        hand: 'off'
      })
    fetch()
  }
  if (how === 'scrape') {
    script.at(.09, { magazine: [fullLong - .012, .011, 0, -.016], event: 'scrape', gun: jolt(out, .008, .05) }).at(.13,
      {
        magazine: [fullLong + .025, .004, 0, .01],
        gun: out
      }).at(.1, { magazine: [fullLong - .008, -.009, 0, .013], event: 'scrape', gun: jolt(out, .006, .03) }).at(.14, {
        magazine: [fullLong + .02, 0, 0, 0],
        gun: out
      })
  }
  script.at(.07, { magazine: [fullLong * .94, 0, 0, 0] }).at(.11, { magazine: [.018, 0, 0, 0], hand: 'mag' }).at(.05, {
    magazine: [0, 0, 0, 0],
    hand: 'mag',
    event: 'in',
    gun: jolt(out, .012, .05)
  })
  if (how === 'twice') {
    script.at(.12, { magazine: [.011, 0, 0, 0], hand: 'under', gun: out, event: 'loose' }).at(.13, { hand: 'under',
      magazine: [.011, 0, 0, 0] })
      .at(
        .05,
        { hand: 'slap', magazine: [0, 0, 0, 0], event: 'slap', gun: jolt(out, .022, .1) }
      ).at(.1, { hand: 'under', gun: out }).at(.05, { hand: 'slap', event: 'slap', gun: jolt(out, .016, .06) })
  } else {
    script.at(.08, { hand: 'under', gun: out }).at(.05, { hand: 'slap', event: 'slap', gun: jolt(out, .014, .06) })
  }
  if (empty) {
    if (thumb && open && !long) {
      script.at(.12, { hand: 'under', gun: [-.03, .03, .02, .12, .05, -.2], slide: 1 }).at(.1, { slide: 1,
        hand: 'off' }).at(.03, {
          slide: 0,
          event: 'forward',
          gun: [-.03, .024, .01, .04, .05, -.18]
        })
    } else {
      rack(script, long || !open ? 0 : 1, how === 'slip', long)
    }
  }
  // The time asked for is what a clean load takes; whatever goes wrong comes on top
  script.at(.2, { hand: home(gun), gun: rest, slide: 0 })
  return script.scale(seconds * script.time / (empty ? 1.5 : 1.17))
}

function rack(script, open, slip, long) {
  // held out in front, or his glove fills the picture
  const side = long ? -.13 : -.03
  const distance = long ? -.035 : 0
  const hold = [-.05, .035 + distance, .03 + side, .1, .22, -.1]
  const back = [-.05, .04 + distance, .055 + side, .16, .22, -.08]
  script.at(.2, { hand: 'over', gun: hold, slide: open })
  if (slip) {
    script.at(.1, { hand: 'back', slide: Math.max(open, .5), gun: back }).at(.05, { hand: 'off2', slide: open,
      event: 'slip', gun: hold }).at(
        .2,
        {
          hand: 'over',
          slide: open
        }
      )
  }
  script.at(.11, { hand: 'back', slide: 1, gun: back, event: 'back' }).at(.04, { slide: 1 }).at(.035, { slide: 0,
    event: 'forward', gun: [-.05, .03 + distance, .015 + side, .04, .2, -.1] }).at(.03, { hand: 'off2' })
}

// the first time he draws it
export function check(inHand) {
  const script = new Script()
  script.at(0, { gun: rest, hand: home(inHand), slide: 0, magazine: [0, 0, 0, 0] })
  rack(script, 0, false, LONG(inHand))
  return script.at(.22, { hand: home(inHand), gun: rest, slide: 0 })
}
