// Which numbers does this device draw faster with, 16-bit or 32-bit? A Mali phone saves a third of its time with 16, an
// Intel laptop loses some, and nobody can tell from outside. So once per
// device, while a menu is up, the surface shader of the other kind is made too, and the same view is drawn with both by
// turns. The faster one is remembered and used from the next start.
// ?half=1 or ?half=0 still decides by hand
// raise it when the surface shader has changed so much that every device should try again
const VERSION = 1
// the other one has to be at least 4% faster, and in nearly every round: single times jump about
const ROUNDS = 8
const CLEAR = .96

export const picked = store => {
  try {
    return JSON.parse(store.get('erebos.pick'))
  } catch {
    return null
  }
}

export class Pick {
  constructor(renderer, store) {
    const adapterInfo = renderer.device.adapterInfo || {}
    this.renderer = renderer
    this.store = store
    this.key = [VERSION, adapterInfo.vendor, adapterInfo.architecture].join()
    this.need = renderer.device.features.has('shader-f16') && picked(store)?.key !== this.key
  }

  // free: may the test go on (a menu is up)? hold(on): the game stops drawing while a time is taken. Broken off, it
  // goes on from there the next time
  async run(free, hold) {
    const renderer = this.renderer
    const device = renderer.device
    const surface = renderer.surface
    const mine = surface.ways[0]
    const now = renderer.half
    const times = this.A ||= []
    const otherTimes = this.origin ||= []
    const sleep = ms => new Promise(ok => setTimeout(ok, ms))
    let over = true
    try {
      if (!free()) {
        over = false
        return null
      }
      const other = this.other ||= renderer.otherHalf()
      await other.pipeline.done
      if (!other.ready) throw new Error('the other shader could not be made')
      await sleep(200)
      const time = async (way, count) => {
        await device.queue.onSubmittedWorkDone()
        surface.ways[0] = way
        const now = performance.now()
        for (let i = 0; i < count; i++) {
          const enc = device.createCommandEncoder()
          renderer.picture.paint(enc)
          renderer.picture.slots.send()
          device.queue.submit([enc.finish()])
        }
        surface.ways[0] = mine
        await device.queue.onSubmittedWorkDone()
        return (performance.now() - now) / count
      }
      // the first round each time only finds out how much is drawn in a twentieth of a second
      let count = 0
      while (times.length < ROUNDS) {
        // the menu goes on in between
        if (!free()) {
          over = false
          return null
        }
        hold(true)
        const othersTurn = times.length % 2 > 0
        const first = await time(othersTurn ? other : mine, count || 2)
        const second = await time(othersTurn ? mine : other, count || 2)
        hold(false)
        await sleep(60)
        if (count) {
          times.push(othersTurn ? second : first)
          otherTimes.push(othersTurn ? first : second)
        } else {
          count = Math.max(1, Math.min(12, Math.round(50 / Math.max(1, Math.min(first, second)))))
        }
      }
      const med = numbers => [...numbers].sort((numbers, b) => numbers - b)[numbers.length >> 1]
      const ratio = med(otherTimes.map((value, i) => value / times[i]))
      const better = otherTimes.filter((value, i) => value < times[i]).length >= ROUNDS - 1
      const half = ratio < CLEAR && better ? !now : now
      const out = { key: this.key, half: +half, ms: +med(times).toFixed(1), other: +med(otherTimes).toFixed(1),
        was: +now }
      this.store.set('erebos.pick', JSON.stringify(out))
      return out
    } finally {
      hold(false)
      if (over) this.need = false
    }
  }
}
