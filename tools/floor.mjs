// The floor plan of one room from its colliders, in the terminal: node tools/floor.mjs 5,51,-4,31
// # is something solid, + is too close to it to stand, . is free. One sign is 20 cm.
const R = '../src/ship/'
const { layout } = await import(R + 'layout.js')
const { buildRoom } = await import(R + 'rooms.js')
const id = process.argv[2]
const q = id.split(',').map(Number)
const r = layout(q[0], q[1], q[2]).rooms.find(r => r.id === id)
const d = buildRoom(r, 1)
const C = d.colliders
const [W, , D] = d.size
const s = .2
const rows = []

for (let z = s / 2; z < D; z += s) {
  let l = ''
  for (let x = s / 2; x < W; x += s) {
    let c = '.'
    for (let i = 0; i < C.length; i += 6) {
      if (C[i + 4] < .42 || C[i + 1] > 1.2) continue
      const dx = Math.max(C[i] - x, 0, x - C[i + 3])
      const dz = Math.max(C[i + 2] - z, 0, z - C[i + 5])
      const h = Math.hypot(dx, dz)
      if (h === 0) {
        c = '#'
        break
      }
      if (h < .27) c = '+'
    }
    l += c
  }
  rows.push(l)
}

console.log(rows.join('\n'))
const { doorsOf } = await import(R + 'layout.js')

console.log(
  doorsOf(r).map(d =>
    [d.kind, d.from.map((v, i) => v - [r.cx, r.cy, r.cz][i]), d.to.map((v, i) => v - [r.cx, r.cy, r.cz][i])].join(' ')
  )
)
