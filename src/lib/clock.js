// The game's own time. Whatever happens later in the game waits here and not for the clock of the computer: then it
// comes at the same moment of the same journey, on a slow machine too, and nothing goes off behind a hidden page.
//   after(() => audio.clunk(pos), 300)       in 300 milliseconds. Gives a number to stop() it with
//   clock.now                          seconds since the start
// Only what belongs to the page itself (a line of text that fades, a press of a finger) uses setTimeout.
export const clock = { now: 0 }
let list = []
let count = 0

export function after(act, ms = 0) {
  list.push({ at: clock.now + ms / 1000, order: ++count, act })
  return count
}

export const stop = ticket => {
  list = list.filter(item => item.order !== ticket)
}

export function tick(dt) {
  clock.now += dt
  if (!list.length) return
  const ready = list.filter(due => due.at <= clock.now)
  ready.sort((a, b) => a.at - b.at || a.order - b.order)
  // off the list one by one: whatever goes wrong in one, the others still come, and one can still stop another
  for (const item of ready) {
    if (!list.includes(item)) continue
    list = list.filter(other => other !== item)
    item.act()
  }
}

export const restart = () => {
  list = []
  clock.now = count = 0
}
