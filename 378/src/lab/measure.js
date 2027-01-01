// What a system costs on this very device. The same view is drawn with each by turns (A B, then B A), so a device that
// gets warm and slow does so for both. The time is from sending the pictures off until the graphics chip is done.
// The first round is thrown away: it only finds out how many pictures take a twentieth of a second.
const median = numbers => [...numbers].sort((a, b) => a - b)[numbers.length >> 1]

async function time(renderer, count) {
  const { device, picture } = renderer
  await device.queue.onSubmittedWorkDone()
  const began = performance.now()
  for (let i = 0; i < count; i++) {
    const enc = device.createCommandEncoder()
    picture.paint(enc)
    picture.slots.send()
    device.queue.submit([enc.finish()])
  }
  await device.queue.onSubmittedWorkDone()
  return (performance.now() - began) / count
}

// How long one picture of this view takes, and how far the rounds lie apart, in ms
export async function alone(renderer, rounds = 9) {
  const count = Math.max(1, Math.min(200, Math.round(60 / await time(renderer, 3))))
  const times = []
  for (let round = 0; round < rounds; round++) {
    times.push(await time(renderer, count))
    await new Promise(done => setTimeout(done, 30))
  }
  const ms = median(times)
  return { ms, noise: median(times.map(each => Math.abs(each - ms))) }
}

// use(key): switches. Gives { first, second, more: how much longer the second takes, sure, noise }, all in ms.
// noise: how far the rounds lie apart. sure: nearly every round says the same, and it is more than the noise
export async function compare(renderer, use, first, second, rounds = 12) {
  const times = { a: [], b: [] }
  const run = async (which, count) => {
    use(which === 'a' ? first : second)
    return time(renderer, count)
  }
  const once = Math.max(await run('a', 3), await run('b', 3))
  const count = Math.max(1, Math.min(200, Math.round(50 / once)))
  for (let round = 0; round < rounds; round++) {
    for (const which of round % 2 ? 'ba' : 'ab') times[which].push(await run(which, count))
    await new Promise(done => setTimeout(done, 30))
  }
  const gaps = times.b.map((value, i) => value - times.a[i])
  const more = median(gaps)
  const noise = median(gaps.map(gap => Math.abs(gap - more)))
  const agree = gaps.filter(gap => Math.sign(gap) === Math.sign(more)).length
  return { first: median(times.a), second: median(times.b), more, noise,
    sure: agree >= rounds * .85 && Math.abs(more) > noise }
}
