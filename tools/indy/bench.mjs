// Would WASM be faster? touch() in JavaScript against the same thing in Indy, with real rooms and the same rays. Every answer must be the same.
//   INDY=/path/to/Indy node tools/indy/bench.mjs      (the newest Indy; it is only used from there, nothing of it is in the game)
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { layout } from '../../src/ship/layout.js'
import { buildRoom } from '../../src/ship/rooms.js'
import { boxesOf, FINE, M } from '../../src/ship/geo.js'
import { touch } from '../../src/game/crawl.js'
if (!process.env.INDY) { console.log('INDY=/path/to/Indy is missing'); process.exit(1) }
const out = mkdtempSync(tmpdir() + '/indy-'), here = new URL('./touch.indy', import.meta.url).pathname; execFileSync('node', ['scripts/indy.mjs', 'build', here, '--out-dir', out], { cwd: process.env.INDY, stdio: ['ignore', 'ignore', 'inherit'] })
const A = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(out + '/touch.wasm')), {}).exports; rmSync(out, { recursive: true })
const SOFT = new Set([M.LEAF, M.WATER, M.GLOW, M.FUR]), rooms = layout(0, 25, 2).rooms.slice(0, 14).map(r => buildRoom(r, .4, false, 2)), med = a => a.sort((x, y) => x - y)[a.length >> 1]; let s = 7, rays = 0, hits = 0, bad = 0, copy = 0; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647
for (const reach of [.055, 1, 5]) { const T = [[], []]; for (const q of rooms) {
  const g = q.geo, B = boxesOf(g), F = boxesOf(g, FINE), nv = g.pos.length / 3, w = g.mat.length / nv, W = Uint8Array.from({ length: nv }, (_, i) => SOFT.has(g.mat[i * w])), d = { mesh: { boxes: B, fine: F, geometry: { index: { array: g.idx }, attributes: { position: { array: g.pos }, mat: { array: g.mat, itemSize: w } } } } }
  let o = 1024; const put = a => { const k = o; o = (o + a.byteLength + 15) & ~15; const need = o - A.memory.buffer.byteLength; if (need > 0) A.memory.grow(Math.ceil(need / 65536)); new Uint8Array(A.memory.buffer).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), k); return k }
  const t0 = performance.now(), n = g.idx.length, p = put(g.pos), x = put(Int32Array.from(g.idx)), sw = put(W), b = put(B), f = put(F); copy += performance.now() - t0
  const Q = Array.from({ length: 1500 }, () => { const z = rnd() * 2 - 1, a = rnd() * 6.283, k = Math.sqrt(1 - z * z); return [[rnd() * q.size[0], rnd() * Math.min(3, q.size[1]), rnd() * q.size[2]], [k * Math.cos(a), z, k * Math.sin(a)]] }), js = ([O, r]) => touch(d, O, r, reach), wasm = ([O, r]) => A.touch(p, x, n, sw, b, B.length, f, F.length, O[0], O[1], O[2], r[0], r[1], r[2], reach)
  for (const y of Q) { const j = js(y), a = wasm(y); rays++; if (j) hits++; if ((j ? j[3] : -1) !== A.hit_index() || j && j[0] !== a) bad++ }
  const t = [[], []]; for (let i = 0; i < 10; i++) for (const m of i % 2 ? [1, 0] : [0, 1]) { const z = performance.now(); for (const y of Q) (m ? wasm : js)(y); t[m].push(performance.now() - z) } t.forEach((v, k) => T[k].push(med(v) / Q.length * 1000)) }
  const [a, b] = T.map(v => v.reduce((a, b) => a + b) / v.length); console.log(`lines of ${reach} m: JavaScript ${a.toFixed(2)}, Indy ${b.toFixed(2)} microseconds each (${(b / a).toFixed(2)} of the time)`) }
console.log(`${rays} lines, ${hits} hits, ${bad} answers differ. Copying a room into its memory: ${(copy / rooms.length / 3).toFixed(2)} ms`); process.exitCode = bad ? 1 : 0
