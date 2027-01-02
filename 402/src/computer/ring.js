// The desk from which the ring main is kept in balance: four tanks and the pipe that joins them. He can move what is
// left from one to the other, which costs a little on the way. Behind it the grid and the cameras.
import { BLACK, BRIGHT, DIM, TEXT } from './screen.js'
import { SYSTEMS, word, broken, heldDoors, release } from './facts.js'
import { textPage, foot } from './pages.js'
import { cameras } from './camera.js'

const MOVED = 10
const ARRIVES = 7
const LEAST = 12

export function ring(computer) {
  const { save, audio, game, room } = computer
  let at = 0
  let from = -1
  let flow = null // { from, to, time }
  let says = 'CHOOSE WHERE TO TAKE FROM'
  const pick = i => {
    at = i
    if (from < 0) {
      if (save.ship[SYSTEMS[i]] < LEAST + MOVED) {
        audio.beep(220)
        says = `${SYSTEMS[i].toUpperCase()} HAS NOTHING TO SPARE`
        return
      }
      from = i
      says = `FROM ${SYSTEMS[i].toUpperCase()} TO ...?`
      audio.beep(660)
    } else if (from === i) {
      from = -1
      says = 'CHOOSE WHERE TO TAKE FROM'
    } else {
      save.ship[SYSTEMS[from]] -= MOVED
      save.ship[SYSTEMS[i]] = Math.min(100, save.ship[SYSTEMS[i]] + ARRIVES)
      flow = { from, to: i, time: 0 }
      says = `${MOVED} LEFT ${SYSTEMS[from].toUpperCase()}, ${ARRIVES} REACHED ${SYSTEMS[i].toUpperCase()}`
      from = -1
      audio.clunk(null)
      audio.noise(null, .12, 1.4, 260, .8, 'lowpass', .4, .3, 420)
    }
  }
  const grid = () => {
    const list = broken(room, game.player.pos)
    computer.open(textPage(list.length
      ? [`${list.length} PARTS DO NOT ANSWER. NEAREST FIRST.`, '',
        ...list.slice(0, 16).flatMap(part => [`${part.name.padEnd(22)}${part.fault}`, `    ${part.way}`])]
      : ['EVERY BOX AND BOARD ANSWERS.'], { title: 'DISTRIBUTION GRID', speed: 900 }))
  }
  const doors = () => {
    const held = heldDoors(room, save)
    if (!held.length) return says = 'NO BULKHEAD IS HELD IN THIS SECTION'
    if (save.ship.power < 12) return says = 'NOT ENOUGH POWER TO MOVE A BULKHEAD'
    const { name, number } = release(game, held[0])
    says = `BULKHEAD RELEASED: ${name} ${number}`
  }
  return { keys: [['◄', 'left'], ['►', 'right'], ['MOVE', 'enter'], ['GRID', 'g'], ['CAMERAS', 'c'], ['DOORS', 'd']],
    draw(screen, time, dt) {
      const wide = screen.columns
      screen.bar(0, BLACK, TEXT)
      screen.print(1, 0, 'RING MAIN  SUPERVISOR', BLACK, TEXT)
      screen.right(wide - 1, 0, time % 1 < .5 ? 'LIVE ●' : 'LIVE  ', BLACK, TEXT)
      SYSTEMS.forEach((name, i) => {
        const left = 3 + i * 12
        const value = save.ship[name]
        const on = i === at
        screen.button(left, 3, ` ${name.toUpperCase()} `.padEnd(9), String(i + 1), on ? BLACK : BRIGHT,
          on ? BRIGHT : BLACK)
        screen.area(left, 4, 9, 14, String(i + 1))
        screen.print(left, 18, `${String(Math.round(value)).padStart(3)}%`, BRIGHT)
        if (value >= 12 || time % .8 < .5) screen.print(left, 19, word(value), value < 35 ? BRIGHT : DIM)
        if (from === i) screen.print(left, 20, '▲ FROM', BRIGHT)
      })
      screen.middle(23, says, BRIGHT)
      screen.button(3, 25, 'ARROWS OR 1-4 CHOOSE, ENTER MOVES', 'enter', DIM)
      screen.button(3, 26, 'G GRID', 'g')
      screen.button(15, 26, 'C CAMERAS', 'c')
      screen.button(30, 26, 'D DOORS', 'd')
      foot(screen, 'ESC  LEAVE THE DESK')
      screen.flush()
      const pen = screen.wipe(36, 72, 580, 208)
      SYSTEMS.forEach((name, i) => {
        const x = 40 + i * 144
        const level = save.ship[name] / 100
        const top = 78 + (1 - level) * 150
        pen.globalAlpha = .75
        pen.strokeRect(x, 76, 104, 154)
        pen.globalAlpha = i === from ? .75 : .38
        for (let y = 228; y > top; y -= 6) pen.fillRect(x + 4, y - 3, 96, 3)
        pen.globalAlpha = 1
        // the surface is never quite still
        pen.beginPath()
        for (let step = 0; step <= 12; step++) {
          pen.lineTo(x + 3 + step * 8.2, top + Math.sin(time * 2.2 + step * .8 + i) * 2)
        }
        pen.stroke()
        pen.globalAlpha = .45
        for (let mark = 1; mark < 4; mark++) pen.fillRect(x + 104, 76 + mark * 38.5, 7, 2)
        pen.strokeRect(x + 46, 230, 12, 24)
      })
      pen.globalAlpha = .75
      pen.strokeRect(40, 254, 536, 14)
      pen.globalAlpha = 1
      if (flow) {
        flow.time += dt
        const start = 92 + flow.from * 144
        const end = 92 + flow.to * 144
        for (let i = 0; i < 9; i++) {
          const share = Math.max(0, Math.min(1, flow.time * .8 - i * .06))
          if (share > 0 && share < 1) pen.fillRect(start + (end - start) * share - 5, 257, 10, 8)
        }
        if (flow.time > 2.2) flow = null
      }
    }, key(name) {
    if (name === 'left') at = (at + 3) % 4
    if (name === 'right') at = (at + 1) % 4
    if (name === 'enter' || name === 'space') pick(at)
    if (/^[1-4]$/.test(name)) pick(name - 1)
    if (name === 'g') grid()
    if (name === 'c') computer.open(cameras(computer))
    if (name === 'd') doors()
  } }
}
