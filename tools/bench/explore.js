// Runs in the test page (explore.mjs): goes to every kind of room, uses everything in it, presses the buttons that come
// up, fires and strikes. Hands back what went wrong. `part` of `parts`: which share of the rooms.
window.__explore = async (route, part, parts, seconds) => {
  const began = performance.now()
  const late = () => performance.now() - began > seconds * 1000
  const game = G.game
  const { world, player, renderer } = game
  const errors = new Map()
  let used = 0

  const attempt = act => {
    try {
      return act()
    } catch (error) {
      const where = String(error?.stack || error).split('\n').slice(0, 5).join(' ').replace(/http:\/\/[^ ]*\/src\//g,
        '')
      errors.set(where, (errors.get(where) || 0) + 1)
    }
  }
  const walk = await window.__stride(route, true) // the workers are waited for, so nobody meets half a room
  const run = async pictures => {
    for (let i = 0; i < pictures; i++) {
      await walk.wait()
      attempt(() => {
        game.fade = game.fadeTo = 0
        G.frame(1 / 30)
      })
      while (renderer.metering) await new Promise(done => setTimeout(done, 1))
    }
  }
  // what an answer of useOf() or find() lets him do
  const doIt = async offer => {
    const act = offer && Object.values(offer).find(value => typeof value === 'function')
    if (!act) return
    used++
    attempt(act)
    await run(2)
    await closePanels()
  }
  const LEAVE = /erase|delete|reload|begin|new ship|restart|roll|go aboard|load|sound|copy/i
  const KEYS = ['enter', 'right', 'down', 'enter', '1', 'y', '2', 'w', 'back', 'c', 'l', 'enter', '3', 'space']
  const closePanels = async () => {
    // a computer: some keys, and whatever stands on its glass to be tapped
    for (let i = 0; game.computer && i < 30; i++) {
      const buttons = game.computer.screen.buttons
      attempt(() => {
        game.computer.step(.1)
        game.computer?.press(i % 3 === 2 && buttons.length ? buttons[i % buttons.length].key : KEYS[i % KEYS.length])
      })
    }
    game.computer?.leave()
    for (let i = 0; i < 3; i++) {
      const panel = document.querySelector('.panel')
      if (!panel) break
      const buttons = [...panel.querySelectorAll('button:not(.x):not([disabled])')]
        .filter(button => !LEAVE.test(button.textContent))
      for (const button of buttons.slice(0, 5)) {
        attempt(() => button.click())
        if (!panel.isConnected) break
      }
      attempt(() => document.querySelector('.panel .x')?.click())
      await run(1)
    }
    game.paused = game.still = false
  }

  // two rooms of every kind, odd ones and those with a nest counted by themselves
  const kinds = new Map()
  for (const room of G.all()) {
    const kind = [room.type, room.odd, room.den && 'den', room.nest && 'nest', room.pump && 'pump', room.web && 'web']
      .filter(Boolean).join(' ')
    if (!kinds.has(kind)) kinds.set(kind, [])
    kinds.get(kind).push(room)
  }
  const rooms = [...new Set([...kinds.values()].flatMap(list => [list[0], list[list.length >> 1]]))]
    .filter((_, i) => i % parts === part)
  const done = new Set()
  let seen = 0

  for (const room of rooms) {
    if (late()) break
    seen++
    attempt(() => game.goto(room))
    for (let i = 0; i < 120 && (i < 6 || !world.rooms.get(room.id)); i++) {
      await run(1)
      await new Promise(next => setTimeout(next))
    }
    const loaded = world.rooms.get(room.id)
    if (!loaded) {
      errors.set(room.type + ' ' + room.id + ' never came', 1)
      continue
    }
    Object.assign(game.save, { health: 100, food: 60, water: 60 })
    game.save.ship.power = 80
    for (const use of [...loaded.uses]) {
      const name = [room.type, use.kind, use.what, use.label].join()
      if (done.has(name)) continue
      done.add(name)
      await doIt(attempt(() => game.useOf(use)))
      if (game.sit) {
        await run(10)
        await doIt(attempt(() => game.find()))
        game.sit = null
        attempt(() => game.goto(room))
        await run(4)
      }
    }
    for (const yaw of [0, 2.1, 4.2]) {
      player.yaw = yaw
      player.pitch = -.3
      attempt(() => game.find())
    }
    const guns = window.GUNNAMES
    attempt(() => game.arm(guns[seen % guns.length]))
    await run(2)
    for (let i = 0; i < 3; i++) {
      attempt(() => game.arms.shoot())
      attempt(() => game.arms.strike())
      await run(3)
    }
    attempt(() => game.arms.reload())
    await run(8)
  }
  walk.end()
  return { seen, of: rooms.length, used, errors: [...errors] }
}
