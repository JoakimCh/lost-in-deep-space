// Runs in the test page (fight.mjs): finds surfaces that lie so close together that the graphics chip cannot tell which
// one is in front. Everything is painted in one flat colour for each material and tint, without light. Then he turns by
// a third of a dot at a time. Whatever is really in front then moves by a third of a dot at most, so a dot may only take
// on a colour that stood right beside it. Where a whole patch of dots takes on another one, two surfaces fight.
const FLAT = 'return vec4f(o.mat.x * 10., o.color.r * 2. + o.mat.w * 3., o.color.g * 2. + o.color.b, 1.);'
const TURNS = 4
const DIFFERENT = .06
const EDGE = 6 // dots along the rim of the picture, where things come into view

window.__fight = async () => {
  const { renderer, player } = G
  const { device, picture, camera, surface } = renderer
  const { Target, readBack } = await import('/src/lib/gpu.js')
  const { fromHalf, Quat } = await import('/src/lib/maths.js')
  const { find } = G.game.impacts
  const HALVES = Float32Array.from({ length: 65536 }, (_, bits) => fromHalf(bits))
  const { samples } = renderer.target
  const target = new Target(device, { depth: renderer.target.depth, samples, usage: GPUTextureUsage.COPY_SRC })
  const flat = surface.way('back', { name: 'flat', code: surface.options.code, dot: FLAT })
  while (!flat.ready) await new Promise(done => setTimeout(done, 30))

  // the scene in flat colours, as numbers: three for each dot
  const paint = async () => {
    const was = [surface.ways[0], surface.full, surface.hole]
    const { width, height } = renderer.target.texture
    target.resize(width, height)
    renderer.scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    renderer.look(renderer.eyes.scene, camera)
    const look = picture.look
    picture.look = function(...given) {
      look.apply(this, given)
      this.clear.length = 0
    }
    surface.ways[0] = flat
    surface.full = surface.hole = null
    const enc = device.createCommandEncoder()
    picture.paint(enc, target)
    picture.slots.send()
    device.queue.submit([enc.finish()])
    delete picture.look
    ;[surface.ways[0], surface.full, surface.hole] = was
    return new Uint16Array((await readBack(device, target.texture, 8)).buffer)
  }

  // which dots show a colour that was nowhere near before
  const changed = (before, now, width, height) => {
    const out = new Uint8Array(width * height)
    for (let y = EDGE; y < height - EDGE; y++) {
      for (let x = EDGE; x < width - EDGE; x++) {
        const at = y * width + x
        if (before[at * 4] === now[at * 4] && before[at * 4 + 1] === now[at * 4 + 1] &&
          before[at * 4 + 2] === now[at * 4 + 2]) continue
        for (let part = 0; part < 3; part++) {
          let low = 9
          let high = -9
          for (let dy = -width; dy <= width; dy += width) {
            for (let dx = -1; dx < 2; dx++) {
              const near = HALVES[before[(at + dy + dx) * 4 + part]]
              if (near < low) low = near
              if (near > high) high = near
            }
          }
          const here = HALVES[now[at * 4 + part]]
          if (here < low - DIFFERENT || here > high + DIFFERENT) out[at] = 1
        }
      }
    }
    return out
  }

  // Stands as the game has him now, and turns. Hands back how many dots jump, and where the thickest patches are
  return async () => {
    await device.queue.onSubmittedWorkDone()
    const { width, height } = renderer.target.texture
    const step = camera.fov * Math.PI / 180 / height / 3
    const { x, y, z, w } = camera.quaternion
    const total = new Uint8Array(width * height)
    let before = await paint()
    for (let turn = 1; turn <= TURNS; turn++) {
      camera.quaternion.set(x, y, z, w)
      camera.quaternion.multiply(new Quat(step * turn * .3, step * turn * .5, 0, 1))
      const now = await paint()
      const jumps = changed(before, now, width, height)
      // a thin rail that comes and goes between the dots is no fight: only patches three dots wide count
      for (let i = width * EDGE; i < total.length - width * EDGE; i++) {
        if (!jumps[i]) continue
        let all = true
        for (let dy = -width; dy <= width && all; dy += width) {
          all = !!(jumps[i + dy - 1] && jumps[i + dy] && jumps[i + dy + 1])
        }
        if (all) total[i] = 1
      }
      before = now
    }
    camera.quaternion.set(x, y, z, w)
    camera.updateMatrixWorld()

    let count = 0
    const patches = new Map()
    total.forEach((jumps, i) => {
      if (!jumps) return
      count++
      const key = (i % width >> 5) + ',' + ((i / width | 0) >> 5)
      const patch = patches.get(key) || [0, i % width, i / width | 0]
      patch[0]++
      patches.set(key, patch)
    })
    const worst = [...patches.values()].sort((one, other) => other[0] - one[0]).slice(0, 6)
    const high = Math.tan(camera.fov * Math.PI / 360)
    const parts = camera.matrixWorld.elements
    const from = [0, 1, 2].map(i => parts[12 + i] + renderer.origin[i])
    return { count, marked: total, width, height, spots: worst.map(([dots, across, down]) => {
      const right = ((across + .5) / width * 2 - 1) * high * camera.aspect
      const up = (1 - (down + .5) / height * 2) * high
      const long = Math.hypot(right, up, 1)
      const way = [0, 1, 2].map(i => (parts[i] * right + parts[4 + i] * up - parts[8 + i]) / long)
      const hit = find.call(G.game.impacts, from, way, 60)
      return hit &&
        { dots, room: hit.loaded.room.id, type: hit.loaded.room.type, on: !!hit.on, away: hit.distance,
          pos: hit.pos.map((v, i) => v - hit.loaded.origin[i]) }
    }).filter(Boolean) }
  }
}
