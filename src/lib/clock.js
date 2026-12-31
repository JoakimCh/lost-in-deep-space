// The game's own time. Whatever happens later in the game waits here and not for the clock of the computer: then it
// comes at the same moment of the same journey, on a slow machine too, and nothing goes off behind a hidden page.
//   after(() => A.clunk(p), 300)       in 300 milliseconds. Gives a number to stop() it with
//   clock.now                          seconds since the start
// Only what belongs to the page itself (a line of text that fades, a press of a finger) uses setTimeout.
export const clock = { now: 0 }
let list = []
let count = 0

export function after(f, ms = 0) {
  list.push({ at: clock.now + ms / 1000, n: ++count, f })
  return count
}

export const stop = n => {
  list = list.filter(q => q.n !== n)
}

export function tick(dt) {
  clock.now += dt
  if (!list.length) return
  const due = list.filter(q => q.at <= clock.now)
  if (!due.length) return
  list = list.filter(q => q.at > clock.now)
  due.sort((a, b) => a.at - b.at || a.n - b.n)
  for (const q of due) q.f()
}

export const restart = () => {
  list = []
  clock.now = count = 0
}
