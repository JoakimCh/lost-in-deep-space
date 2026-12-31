// Does the ship come out exactly as before? For work on the code that should change nothing: a fingerprint of every
// shape, use, lamp and thing.
//   node tools/same.mjs keep [0 to 8]   remember how every ninth room is now, beginning at that one (.bench/same.json)
//   node tools/same.mjs [0 to 8]        compare them with that. A quarter of a minute
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { buildRoom, holeSize } from '../src/ship/rooms.js'
import { doorGeo } from '../src/ship/doors.js'
import { doorsOf } from '../src/ship/layout.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { planShip } from '../src/plan/planner.js'

const FILE = new URL('../.bench/same.json', import.meta.url)
const num = new Float64Array(1)
const bits = new Uint32Array(num.buffer)
const mix = (h, v) => Math.imul(h ^ v, 16777619) ^ h >>> 13

function print(h, v, seen = new Set()) { // of anything: numbers to the last digit, lists, shapes
  if (typeof v === 'number') {
    num[0] = v
    return mix(mix(h, bits[0]), bits[1])
  }
  if (typeof v === 'string') {
    for (let i = 0; i < v.length; i++) h = mix(h, v.charCodeAt(i))
    return h
  }
  if (!v || typeof v !== 'object') return mix(h, v === true ? 1 : v === null ? 2 : 3)
  if (seen.has(v)) return mix(h, 5)
  seen.add(v)
  if (ArrayBuffer.isView(v)) {
    const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength)
    for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619)
    return h ^ h >>> 13
  }
  if (v instanceof Map || v instanceof Set) v = [...v]
  if (Array.isArray(v)) {
    for (const q of v) h = print(h, q, seen)
    return mix(h, v.length)
  }
  for (const k of Object.keys(v).sort()) {
    if (typeof v[k] !== 'function') h = print(print(h, k, seen), v[k], seen)
  }
  return h
}

// the room's own record points at its neighbours, and those at theirs
const run = (step, from, part = 0, parts = 1) => {
  usePlan(planShip())
  const out = {}
  const no = o => {
    const { room, ...rest } = o || {}
    return rest
  }
  allRooms().forEach((r, i) => {
    if (i % step === from && (i / step | 0) % parts === part) {
      for (const [n, d, l] of [['', 1, 0], [' low', .4, 2]]) {
        out[r.id + n] = [r.type, print(print(7, no(buildRoom(r, d, false, l))), doorsOf(r).filter(k =>
          k.from[0] === r.cx || i % 5 === 0
        ).map(k => {
          const [w, h] = holeSize(k.kind, k.big)
          return doorGeo({ ...k, width: w, height: h, sig: '10', seed: r.seed + 9 }, l)
        }))]
      }
    }
  })
  return out
}

if (!isMainThread) {
  parentPort.postMessage(run(...workerData))
} else {
  const keep = process.argv[2] === 'keep'
  const from = +process.argv[keep ? 3 : 2] || 0
  const n = Math.max(1, Math.min(7, availableParallelism() - 1))
  const now = Object.assign({}, ...await Promise.all(Array.from({ length: n }, (_, i) =>
    new Promise((ok, no) =>
      new Worker(new URL(import.meta.url), { workerData: [9, from, i, n] }).on('message', ok).on('error', no)
    ))))
  const kept = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}
  if (keep) {
    mkdirSync(new URL('../.bench/', import.meta.url), { recursive: true })
    writeFileSync(FILE, JSON.stringify({ ...kept, ...now }))
    console.log(Object.keys(now).length + ' kept')
  } else {
    const known = Object.keys(now).filter(k =>
      kept[k]
    )
    const bad = known.filter(k =>
      kept[k][1] !== now[k][1]
    )
    const T = {}
    for (const k of bad) (T[now[k][0]] ||= []).push(k)
    console.log(
      `${known.length} compared, ${bad.length} differ${known.length ? '' : ': nothing was kept of this ninth'}`
    )
    for (const t in T) console.log(t, T[t].length, 'e.g.', T[t].slice(0, 3).join(' | '))
    process.exitCode = bad.length || !known.length ? 1 : 0
  }
}
