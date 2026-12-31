// Is one version really faster than another, or was it luck? Both run by turns, A B B A, so a chip that warms up treats
// them alike. The first run is thrown away.
// Then every way of dealing the results into two heaps is tried: how often would chance alone give this difference?
// (from the voxel engine's tools/duel.mjs)
//   node tools/bench/duel.mjs --ref HEAD                      an earlier commit (A) against the code as it is now (B)
//   node tools/bench/duel.mjs --a medium --b medium,surf:0    two sets of graphics settings, same code
//   --rooms kitchen,corridor,arbor*   (a star: with the flashlight)   --rounds 4   (runs of each; with fewer than 4 it
//     can never be sure)   --tier medium
import { ROOT, B, older, arg, sh, site, open } from './browser.mjs'

const ref = arg('ref')
const tier = arg('tier', 'medium')
const rooms = arg('rooms', 'corridor*,kitchen,utility,arbor').split(',')
const n = +arg('rounds', 4)
const V = { a: { dir: ref ? process.argv.includes('--built') ? B + 'ref' : older(ref) : ROOT, tier: arg('a', tier) },
  b: { dir: ROOT, tier: arg('b', tier) } }

if (!ref && V.a.tier === V.b.tier) {
  console.log('Nothing to compare: give --ref, or --a and --b')
  process.exit(1)
}

const b = await open()
const got = { a: {}, b: {} }

async function run(k) { // milliseconds of graphics for each room
  Object.assign(site, { dir: V[k].dir, tier: 'old&gfx=' + V[k].tier, page: '' })
  await b.go('&test&ship=new', '!!window.G')
  const o = {}
  await b.ev(
    `const g = G.game; g.ui.titleScreen.classList.add('hide'); g.paused = false; g.save.safe = 1; if (g.walkers) g.walkers.look = () => {}; window.idle = () => __T.dev.queue.onSubmittedWorkDone(); window.run = async n => { for (let i = 0; i < n; i++) { g.fade = g.fadeTo = 0; G.frame(.016); if (i % 2) await idle(); await new Promise(r => setTimeout(r)) } }; window.size = s => { G.renderer.scale = s; G.renderer.resize() }; window.full = G.renderer.scale; await run(60); window.home = G.world.current.id.split(',').slice(0, 3).map(Number)`
  )
  for (const q of rooms) {
    const v = await b.ev(
      `const g = G.game, r = await G.find(${
        JSON.stringify(q.replace('*', ''))
      }, home); if (!r) return 0; size(.15); g.goto(r); g.paused = false; g.lampOn = ${
        q.endsWith('*')
      }; g.save.lamp = 100; await run(40); for (let i = 0; i < 150 && (G.world.pending.size || G.world.finished.length || G.world.todo.length || G.world.cold.length || i < 30); i++) await run(4); await run(120); size(full); await run(8); const S = []; for (let i = 0; i < 24; i++) { g.fade = g.fadeTo = 0; __T.begin(); G.frame(.016); S.push((await __T.end()).r.reduce((s, x) => s + x[1], 0)) } return S.sort((x, y) => x - y)[12]`
    )
    if (v) o[q] = v
  }
  return o
}

const mean = a => a.reduce((x, y) => x + y, 0) / a.length

export function chance(A, C) {
  const all = [...A, ...C]
  const N = all.length
  const d = Math.abs(mean(A) - mean(C))
  const sum = all.reduce((x, y) => x + y, 0)
  let ways = 0
  let as = 0
  for (let m = 0; m < 1 << N; m++) {
    let c = 0
    let s = 0
    for (let i = 0; i < N; i++) {
      if (m >> i & 1) {
        c++
        s += all[i]
      }
    }
    if (c !== A.length) continue
    ways++
    if (Math.abs(s / c - (sum - s) / (N - c)) >= d - 1e-9) as++
  }
  return as / ways
}

try {
  await run('a')
  for (let i = 0; i < n * 2; i++) {
    const k = 'abba'[i % 4]
    const o = await run(k)
    for (const q in o) (got[k][q] ||= []).push(o[q])
    console.log(k.toUpperCase(), Object.entries(o).map(([q, v]) => `${q} ${v.toFixed(1)}`).join('  '))
  }
  console.log(`\nA: ${ref || V.a.tier}   B: ${ref ? 'now' : V.b.tier}   graphics ms`)
  const each = k => got[k][rooms[0]].map((_, i) => mean(rooms.filter(q => got[k][q]).map(q => got[k][q][i])))
  for (const q of [...rooms.filter(q => got.a[q] && got.b[q]), 'all']) {
    const A = q === 'all' ? each('a') : got.a[q]
    const C = q === 'all' ? each('b') : got.b[q]
    const p = chance(A, C)
    console.log(q.padEnd(12),
      `A ${mean(A).toFixed(2)}   B ${mean(C).toFixed(2)}   B - A ${(mean(C) - mean(A)).toFixed(2)}  `,
      p < .05 ? 'a real difference' : 'could be luck', `(${Math.round(p * 100)} %)`)
  }
} catch (e) {
  console.log('FAIL', e.message.slice(0, 600))
  process.exitCode = 1
}

await b.close()
process.exit()
