// Which numbers does this device draw faster with, 16-bit or 32-bit? A Mali phone saves a third of its time with 16, an
// Intel laptop loses some, and nobody can tell from outside. So once per
// device, while a menu is up, the surface shader of the other kind is made too, and the same view is drawn with both by
// turns. The faster one is remembered and used from the next start.
// ?half=1 or ?half=0 still decides by hand
// raise it when the surface shader has changed so much that every device should try again
const V = 1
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
  constructor(R, store) {
    const i = R.dev.adapterInfo || {}
    this.R = R
    this.store = store
    this.key = [V, i.vendor, i.architecture].join()
    this.need = R.dev.features.has('shader-f16') && picked(store)?.key !== this.key
  }

  // free: may the test go on (a menu is up)? hold(on): the game stops drawing while a time is taken. Broken off, it
  // goes on from there the next time
  async run(free, hold) {
    const R = this.R
    const d = R.dev
    const m = R.mat
    const mine = m.ways[0]
    const now = R.half
    const A = this.A ||= []
    const O = this.O ||= []
    const sleep = ms => new Promise(ok => setTimeout(ok, ms))
    let over = true
    try {
      if (!free()) {
        over = false
        return null
      }
      const other = this.other ||= R.otherHalf()
      await other.pipeline.done
      if (!other.ready) throw new Error('the other shader could not be made')
      await sleep(200)
      const time = async (way, n) => {
        await d.queue.onSubmittedWorkDone()
        m.ways[0] = way
        const t = performance.now()
        for (let i = 0; i < n; i++) {
          const enc = d.createCommandEncoder()
          R.picture.paint(enc)
          R.picture.slots.send()
          d.queue.submit([enc.finish()])
        }
        m.ways[0] = mine
        await d.queue.onSubmittedWorkDone()
        return (performance.now() - t) / n
      }
      // the first round each time only finds out how much is drawn in a twentieth of a second
      let n = 0
      while (A.length < ROUNDS) {
        // the menu goes on in between
        if (!free()) {
          over = false
          return null
        }
        hold(true)
        const f = A.length % 2 > 0
        const x = await time(f ? other : mine, n || 2)
        const y = await time(f ? mine : other, n || 2)
        hold(false)
        await sleep(60)
        if (n) {
          A.push(f ? y : x)
          O.push(f ? x : y)
        } else {
          n = Math.max(1, Math.min(12, Math.round(50 / Math.max(1, Math.min(x, y)))))
        }
      }
      const med = a => [...a].sort((x, y) => x - y)[a.length >> 1]
      const q = med(O.map((o, i) => o / A[i]))
      const better = O.filter((o, i) => o < A[i]).length >= ROUNDS - 1
      const half = q < CLEAR && better ? !now : now
      const out = { key: this.key, half: +half, ms: +med(A).toFixed(1), other: +med(O).toFixed(1), was: +now }
      this.store.set('erebos.pick', JSON.stringify(out))
      return out
    } finally {
      hold(false)
      if (over) this.need = false
    }
  }
}
