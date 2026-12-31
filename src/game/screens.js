// What runs on the ship's computers. No two were set up by the same person: which system a machine has comes from where
// it stands (sysOf in ship/screens.js).
// The live ones draw on a canvas above the buttons; the rest is text.
import { DECK } from '../ship/core.js'
import { ROOMNAME } from '../ship/plan.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('screens')
const NAMES = ['IDA', 'TOMAS', 'MIA', 'OLE', 'PRIYA', 'JON', 'ANA', 'SAM', 'LIV', 'KIM', 'EVA', 'PER', 'NOA', 'BEN']
const WIDE = 640
const HIGH = 400
const FONT = 'ui-monospace,Menlo,Consolas,monospace'
const PHOS = { green: '#8dffb0', amber: '#ffc163', white: '#d5e9ff' }

// a canvas program. step(x, dt, t) draws; key(name) hears left, right, up, down, go. It stops when the canvas is taken
// away
function app(screen, step, key, pad) {
  const crt = screen.crt
  const canvas = document.createElement('canvas')
  canvas.width = WIDE
  canvas.height = HIGH
  canvas.className = 'cam'
  crt.querySelector('pre').before(canvas)
  const pen = canvas.getContext('2d')
  let last = performance.now()
  let started = last
  const kept = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', Space: 'go', Enter: 'go' }
  const pressed = event => {
    if (!canvas.isConnected) return removeEventListener('keydown', pressed, true)
    if (kept[event.code] && key) {
      event.preventDefault()
      event.stopPropagation()
      key(kept[event.code])
    }
  }
  if (key) {
    addEventListener('keydown', pressed, true)
    document.activeElement?.blur?.()
    let chosen = null
    canvas.style.touchAction = 'none'
    canvas.onpointerdown = event => {
      chosen = [event.clientX, event.clientY, 0]
    }
    canvas.onpointermove = event => {
      if (!chosen) return
      const dx = event.clientX - chosen[0]
      const dy = event.clientY - chosen[1]
      if (Math.hypot(dx, dy) > 22) {
        key(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up')
        chosen = [event.clientX, event.clientY, 1]
      }
    }
    canvas.onpointerup = () => {
      if (chosen && !chosen[2]) key('go')
      chosen = null
    }
    if (screen.touch) {
      const row = document.createElement('div')
      row.className = 'row pad'
      for (const [textContent, name] of pad) {
        const element = document.createElement('button')
        element.textContent = textContent
        element.onpointerdown = event => {
          event.preventDefault()
          key(name)
        }
        row.append(element)
      }
      crt.querySelector('pre').after(row)
    }
  }
  const run = now => {
    if (!canvas.isConnected) return
    requestAnimationFrame(run)
    const dt = Math.min(.1, (now - last) / 1000)
    last = now
    pen.fillStyle = '#010402'
    pen.fillRect(0, 0, WIDE, HIGH)
    pen.fillStyle = pen.strokeStyle = PHOS[crt.dataset.hue] || PHOS.green
    pen.font = `16px ${FONT}`
    pen.textAlign = 'left'
    pen.globalAlpha = 1
    pen.lineWidth = 1.5
    step(pen, dt, (now - started) / 1000)
  }
  requestAnimationFrame(run)
  return null
}

const mid = (pen, text, y, pointX = 16) => {
  pen.font = `${pointX}px ${FONT}`
  pen.textAlign = 'center'
  pen.fillText(text, WIDE / 2, y)
  pen.textAlign = 'left'
}

// ---- the games. The list of names is whoever sat here; yours goes in if you beat them
function table(save, game, sid) {
  const dice = diceFor('game table', sid, game.length)
  const top = game === 'snake' ? 46 : 5200
  const lines = []
  for (let i = 0; i < 4; i++) {
    lines.push([dice.pick(NAMES),
      Math.round(top * [1, .72, .5, .3][i] * dice.between(.85, 1) / (game === 'snake' ? 1 : 10)) *
      (game === 'snake' ? 1 : 10)])
  }
  const me = save.scores?.[game]?.[sid]
  if (me) lines.push(['YOU', me])
  return lines.sort((a, b) => b[1] - a[1]).slice(0, 5)
}

function keep(save, game, sid, otherScore) {
  const score = ((save.scores ||= {})[game] ||= {})
  if (otherScore > (score[sid] || 0)) score[sid] = otherScore
}

function over(pen, save, game, sid, score) {
  pen.fillStyle = '#010402'
  pen.globalAlpha = .86
  pen.fillRect(WIDE / 2 - 130, 62, 260, 280)
  pen.globalAlpha = 1
  pen.strokeRect(WIDE / 2 - 130, 62, 260, 280)
  pen.fillStyle = pen.strokeStyle
  mid(pen, 'GAME OVER', 98, 22)
  mid(pen, String(score), 128, 20)
  table(save, game, sid).forEach(([name, v], i) => {
    pen.font = `16px ${FONT}`
    pen.fillText(name, WIDE / 2 - 80, 170 + i * 24)
    pen.textAlign = 'right'
    pen.fillText(String(v), WIDE / 2 + 80, 170 + i * 24)
    pen.textAlign = 'left'
  })
  mid(pen, 'ENTER OR TAP TO PLAY AGAIN', 324, 13)
}

export function snake(game, sid) {
  const PLACES = 32
  const rows = 18
  const cellSize = 20
  const save = game.save
  const audio = game.audio
  let stars
  let dir
  let turns
  let food
  let dead
  let acc
  let grow
  const put = () => {
    do food = [luck.random() * PLACES | 0, luck.random() * rows | 0]
    while (stars.some(part => part[0] === food[0] && part[1] === food[1]))
  }
  const channels = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
  const reset = () => {
    stars = [[8, 9], [7, 9], [6, 9], [5, 9]]
    dir = [1, 0]
    turns = []
    dead = 0
    acc = 0
    grow = 0
    put()
  }
  reset()
  return app(game.ui, (pen, dt) => {
    if (!dead && (acc += dt) > Math.max(.065, .15 - stars.length * .0018)) {
      acc = 0
      const turn = turns.shift()
      if (turn) dir = turn
      const head = [stars[0][0] + dir[0], stars[0][1] + dir[1]]
      if (head[0] < 0 || head[1] < 0 || head[0] >= PLACES || head[1] >= rows ||
        stars.slice(0, -1).some(part => part[0] === head[0] && part[1] === head[1]))
      {
        dead = 1
        keep(save, 'snake', sid, stars.length - 4)
        audio.tone(null, .08, .5, 220, 70, 'square', .1)
      } else {
        stars.unshift(head)
        if (head[0] === food[0] && head[1] === food[1]) {
          grow += 2
          put()
          audio.beep(990)
        }
        if (grow) {
          grow--
        } else {
          stars.pop()
        }
      }
    }
    pen.strokeRect(.5, 20.5, PLACES * cellSize - 1, rows * cellSize - 1)
    stars.forEach((part, i) => {
      pen.globalAlpha = Math.max(.45, 1 - i * .02)
      pen.fillRect(part[0] * cellSize + 1.5, 20 + part[1] * cellSize + 1.5, cellSize - 3, cellSize - 3)
    })
    pen.globalAlpha = 1
    pen.beginPath()
    pen.arc(food[0] * cellSize + cellSize / 2, 20 + food[1] * cellSize + cellSize / 2, 6, 0, 7)
    pen.fill()
    pen.fillText('SNAKE', 4, 15)
    pen.textAlign = 'right'
    pen.fillText(String(stars.length - 4), WIDE - 4, 15)
    pen.textAlign = 'left'
    if (dead) over(pen, save, 'snake', sid, stars.length - 4)
  }, kind => {
    if (kind === 'go') return dead && reset()
    const name = channels[kind]
    const turn = turns[turns.length - 1] || dir
    if (name[0] !== -turn[0] || name[1] !== -turn[1]) {
      if (turns.length < 3 && (name[0] !== turn[0] || name[1] !== turn[1])) turns.push(name)
    }
  }, [['←', 'left'], ['↑', 'up'], ['↓', 'down'], ['→', 'right'], ['PLAY', 'go']])
}

const SHAPES = [[[0, 1], [1, 1], [2, 1], [3, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[
  0,
  0
], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1],
  [2, 1]]]

const SIZE = [4, 0, 3, 3, 3, 3, 3]

export function blocks(game, sid) { // things that must be stowed without gaps
  const PLACES = 10
  const rows = 20
  const cellSize = 18
  const left = 230
  const top = 22
  const save = game.save
  const audio = game.audio
  let boxes
  let state
  let next
  let bag
  let acc
  let dead
  let score
  let lines
  const draw = () => {
    if (!bag.length) bag = luck.shuffle([0, 1, 2, 3, 4, 5, 6])
    return bag.pop()
  }
  const fits = (piece, x, y) =>
    piece.every(([squareX, squareY]) =>
      squareX + x >= 0 && squareX + x < PLACES && squareY + y < rows &&
      (squareY + y < 0 || !boxes[squareY + y][squareX + x])
    )
  const take = () => {
    state = { kind: next, piece: SHAPES[next].map(share => [...share]), x: 3, y: 0 }
    next = draw()
    if (!fits(state.piece, state.x, state.y)) {
      dead = 1
      keep(save, 'blocks', sid, score)
      audio.tone(null, .08, .7, 180, 60, 'square', .1)
    }
  }
  const reset = () => {
    boxes = Array.from({ length: rows }, () => Array(PLACES).fill(0))
    bag = []
    next = draw()
    acc = 0
    dead = 0
    score = 0
    lines = 0
    take()
  }
  const land = () => {
    for (const [first, amount] of state.piece) {
      if (amount + state.y >= 0) boxes[amount + state.y][first + state.x] = state.kind + 1
    }
    const kept = boxes.filter(row => row.some(v => !v))
    const name = rows - kept.length
    if (name) {
      score += [0, 40, 100, 300, 1200][name] * (1 + (lines / 10 | 0))
      lines += name
      while (kept.length < rows) kept.unshift(Array(PLACES).fill(0))
      boxes = kept
      audio.beep(700 + name * 220)
    } else {
      audio.tone(null, .04, .05, 140, 110, 'square', .1)
    }
    take()
  }
  reset()
  const cell = (pen, kind, column, row, alpha = 1) => {
    pen.globalAlpha = alpha
    pen.strokeRect(left + column * cellSize + 1.5, top + row * cellSize + 1.5, cellSize - 3, cellSize - 3)
    pen.globalAlpha = alpha * [.95, .2, .6, .35, .75, .12, .5][kind]
    pen.fillRect(left + column * cellSize + 3, top + row * cellSize + 3, cellSize - 6, cellSize - 6)
    pen.globalAlpha = 1
  }
  return app(game.ui, (pen, dt) => {
    if (!dead && (acc += dt) > Math.max(.08, .7 - (lines / 10 | 0) * .07)) {
      acc = 0
      if (fits(state.piece, state.x, state.y + 1)) {
        state.y++
      } else {
        land()
      }
    }
    pen.strokeRect(left - 2, top - 2, PLACES * cellSize + 4, rows * cellSize + 4)
    boxes.forEach((row, step) => row.forEach((v, index) => v && cell(pen, v - 1, index, step)))
    let height = state.y
    while (fits(state.piece, state.x, height + 1)) height++
    if (!dead) {
      for (const [first, amount] of state.piece) {
        pen.globalAlpha = .25
        pen.strokeRect(left + (first + state.x) * cellSize + 1.5, top + (amount + height) * cellSize + 1.5,
          cellSize - 3, cellSize - 3)
      }
      for (const [first, amount] of state.piece) cell(pen, state.kind, first + state.x, amount + state.y)
    }
    pen.fillText('STOW THE HOLD', 24, 40)
    pen.fillText('SCORE', 24, 90)
    pen.fillText(String(score), 24, 112)
    pen.fillText('ROWS', 24, 150)
    pen.fillText(String(lines), 24, 172)
    pen.fillText('NEXT', 470, 40)
    for (const [first, amount] of SHAPES[next]) cell(pen, next, first + 13.4, amount + 2)
    pen.globalAlpha = .6
    pen.font = `13px ${FONT}`
    ;['UP TURNS', 'DOWN HURRIES', 'SPACE DROPS'].forEach((value, i) => pen.fillText(value, 24, 330 + i * 18))
    pen.globalAlpha = 1
    if (dead) over(pen, save, 'blocks', sid, score)
  }, kind => {
    if (dead) return kind === 'go' && reset()
    if (kind === 'left' && fits(state.piece, state.x - 1, state.y)) state.x--
    if (kind === 'right' && fits(state.piece, state.x + 1, state.y)) state.x++
    if (kind === 'down') {
      if (fits(state.piece, state.x, state.y + 1)) {
        state.y++
        score++
        acc = 0
      } else {
        land()
      }
    }
    if (kind === 'up' && SIZE[state.kind]) {
      const piece = state.piece.map(([x, y]) => [SIZE[state.kind] - 1 - y, x])
      for (const width of [0, -1, 1, -2, 2]) {
        if (fits(piece, state.x + width, state.y)) {
          state.piece = piece
          state.x += width
          break
        }
      }
    }
    if (kind === 'go') {
      while (fits(state.piece, state.x, state.y + 1)) {
        state.y++
        score += 2
      }
      land()
      acc = 0
    }
  }, [['←', 'left'], ['→', 'right'], ['TURN', 'up'], ['↓', 'down'], ['DROP', 'go']])
}

// ---- machines talking to themselves
const HEX = '0123456789ABCDEF'
const OPCODES = ['MOV', 'ADD', 'SUB', 'JNZ', 'JMP', 'CMP', 'LDA', 'STA', 'CALL', 'RET', 'NOP', 'XOR', 'SHL', 'PUSH',
  'POP', 'TEST']
const SAY = ['ARE YOU AWAKE   ', 'STILL COUNTING  ', 'NOBODY READS    ', 'LEFT THE LAMP ON', 'HE IS SLOWER NOW',
  'ONE MORE WINTER ', 'DO NOT WAKE HIM ', 'GOOD MORNING    ']

export function dump(game, sid, asm) {
  const dice = diceFor('typed', sid)
  const lines = []
  let address = dice.whole(0, 60000) * 16
  let acc = 0
  let held = 0
  const line = () => {
    address += asm ? dice.whole(1, 4) : 16
    const hex = name => address.toString(16).toUpperCase().padStart(6, '0').slice(-name)
    if (asm) {
      if (dice.random() < .1) {
        return [`${hex(6)}`, `${dice.pick(['wait', 'tend', 'count', 'breathe', 'keep_warm', 'listen', 'still_here'])}:`,
          '']
      }
      const opcode = dice.pick(OPCODES)
      const register = () => 'R' + dice.whole(0, 7)
      const immediate = () => '#' + HEX[dice.whole(0, 15)] + HEX[dice.whole(0, 15)]
      return [hex(6), '    ' + opcode.padEnd(6) + (opcode === 'RET' || opcode === 'NOP'
        ? ''
        : opcode[0] === 'J' || opcode === 'CALL'
        ? dice.pick(['wait', 'tend', 'count', 'breathe', 'keep_warm', 'listen'])
        : register() + ', ' + dice.pick([register, immediate])()), dice.random() < .06
        ? dice.pick(['; do not touch', '; why does this work', '; T. says it is fine', '; ask Ida', '; 88,412 left',
          '; it asked me to'])
        : '']
    }
    const text = dice.random() < .045 ? dice.pick(SAY) : null
    const bytes = Array.from({ length: 16 },
      (_, i) => text ? text.charCodeAt(i) : dice.random() < .3 ? 0 : dice.whole(0, 255))
    return [hex(6), bytes.map(v => v.toString(16).toUpperCase().padStart(2, '0')).join(' '),
      bytes.map(v => v > 32 && v < 127 ? String.fromCharCode(v) : '.').join('')]
  }
  for (let i = 0; i < 20; i++) lines.push(line())
  return app(game.ui, (pen, dt) => {
    if (!held && (acc += dt) > .13) {
      acc = 0
      lines.shift()
      lines.push(line())
    }
    pen.font = `${asm ? 16 : 12.5}px ${FONT}`
    lines.forEach((line, i) => {
      const y = 18 + i * 19
      pen.globalAlpha = .5
      pen.fillText(line[0], 8, y)
      pen.globalAlpha = asm && i === 9 ? 1 : .85
      if (asm && i === 9) pen.fillText('>', 78, y)
      pen.fillText(line[1], asm ? 96 : 66, y)
      pen.globalAlpha = .7
      pen.fillText(line[2], asm ? 380 : 496, y)
    })
    pen.globalAlpha = 1
  }, () => {
    held = !held
  }, [['HOLD / RUN', 'go']])
}

export function trends(game, sid) { // four pens on endless paper. The last one is you
  const dice = diceFor('charts', sid)
  const channel = ['AIR FLOW', 'LOAD', 'COOLANT', 'BUS B', 'CORE TEMP', 'PRESSURE', 'NOISE', 'TIDE'].sort(() =>
    dice.random() - .5
  )
    .slice(0, 3).map((name, i) => ({ name, pitch1: dice.between(.3, 1.4), pitch2: dice.between(2, 6),
      phase: dice.between(0, 9), jitter: dice.between(.02, .3) })
    )
  const channels = [[], [], [], []]
  const deck = Math.round(game.player.pos[1] / DECK)
  let acc = 0
  let begun = dice.between(0, 900)
  let beat = 0
  for (let i = 0; i < 300; i++) {
    begun += .05
    channel.forEach((char, index) =>
      channels[index].push(
        Math.sin(begun * char.pitch1 + char.phase) * .55 + Math.sin(begun * char.pitch2) * .2 +
          (dice.random() - .5) * char.jitter
      )
    )
    channels[3].push(i > 262 && i < 281 && i % 9 < 2 ? .8 : i > 60 && i < 130 && i % 8 < 2 ? .45 : 0)
  }
  // somebody walks past. You are sitting still
  return app(game.ui, (pen, dt, time) => {
    acc += dt
    while (acc > .05) {
      acc -= .05
      begun += .05
      channel.forEach((char, index) => {
        channels[index].push(
          Math.sin(begun * char.pitch1 + char.phase) * .55 + Math.sin(begun * char.pitch2) * .2 +
            (luck.random() - .5) * char.jitter
        )
        channels[index].shift()
      })
      if (time > 9 && luck.chance(.002)) beat = 60
      beat--
      channels[3].push(beat > 0 && beat % 10 < 2 ? .35 + (60 - beat) * .008 : 0)
      channels[3].shift()
    }
    for (let j = 0; j < 4; j++) {
      const y = 52 + j * 96
      pen.globalAlpha = .16
      for (let index = -40; index <= 40; index += 20) pen.strokeRect(0, y + index, WIDE, .1)
      pen.globalAlpha = 1
      pen.beginPath()
      channels[j].forEach((v, i) => pen.lineTo(i * 2.14, y - v * 36))
      pen.stroke()
      pen.font = `13px ${FONT}`
      pen.fillText(j < 3 ? channel[j].name : `FOOTFALL, DECK ${deck}`, 6, y - 34)
      pen.textAlign = 'right'
      pen.fillText(j < 3 ? (50 + channels[j][299] * 30).toFixed(1) : '1 REGISTERED', WIDE - 6, y - 34)
      pen.textAlign = 'left'
    }
    pen.globalAlpha = .12
    for (let i = 0; i < 9; i++) pen.strokeRect(WIDE - (time * 43 + i * 80) % 720, 0, .1, HIGH)
    pen.globalAlpha = 1
  })
}

export function chart(game, sid) { // the road so far, among stars nobody ever visited
  const dice = diceFor('stars', 9)
  const stars = Array.from({ length: 130 },
    () => [dice.between(-1, 1), dice.between(-.6, .6), dice.between(-1, 1), dice.random()])
  const points = Array.from({ length: 40 }, (_, i) => {
    const share = i / 39
    return [-.8 + share * 1.6, Math.sin(share * 3) * .16 - .05, Math.cos(share * 4) * .2]
  })
  const PLACES = [[2, 'HOME'], [27, 'YOU ARE HERE'], [39, 'THERE']]
  return app(game.ui, (pen, dt, time) => {
    const chosen = time * .12
    const cosine = Math.cos(chosen)
    const sine = Math.sin(chosen)
    const project = pos => {
      const farX = pos[0] * cosine - pos[2] * sine
      const farZ = pos[0] * sine + pos[2] * cosine + 2.4
      return [WIDE / 2 + farX / farZ * 560, HIGH / 2 + (pos[1] + farZ * .06 - .14) / farZ * 560, farZ]
    }
    pen.globalAlpha = .13
    for (let i = -5; i <= 5; i++) {
      for (const point of [share => [i / 5, .5, share], share => [share, .5, i / 5]]) {
        const start = project(point(-1))
        const end = project(point(1))
        pen.beginPath()
        pen.moveTo(start[0], start[1])
        pen.lineTo(end[0], end[1])
        pen.stroke()
      }
    }
    for (const pos of stars) {
      const v = project(pos)
      pen.globalAlpha = Math.max(.15, 1.1 - (v[2] - 1.4) * .5)
      const z = pos[3] > .9 ? 3.4 : 1.6
      pen.fillRect(v[0] - z / 2, v[1] - z / 2, z, z)
      if (pos[3] > .95) {
        pen.globalAlpha *= .3
        pen.beginPath()
        pen.moveTo(v[0], v[1])
        const point = project([pos[0], .5, pos[2]])
        pen.lineTo(point[0], point[1])
        pen.stroke()
      }
    }
    for (const [index, count, globalAlpha] of [[0, 27, 1], [27, 39, .35]]) {
      pen.globalAlpha = globalAlpha
      pen.setLineDash(globalAlpha < 1 ? [4, 6] : [])
      pen.beginPath()
      for (let i = index; i <= count; i++) {
        const v = project(points[i])
        pen.lineTo(v[0], v[1])
      }
      pen.stroke()
    }
    pen.setLineDash([])
    pen.globalAlpha = 1
    pen.font = `13px ${FONT}`
    for (const [i, name] of PLACES) {
      const v = project(points[i])
      const dotSize = i === 27 ? 6 + Math.sin(time * 4) * 2 : 4
      pen.strokeRect(v[0] - dotSize, v[1] - dotSize, dotSize * 2, dotSize * 2)
      pen.fillText(name, v[0] + 12, v[1] - 6)
    }
    pen.fillText('DISTANCE COVERED  68%', 8, 20)
    pen.fillText('ARRIVAL  ' + (time % 7 < 3.5 ? 'ON TIME' : 'RECALCULATING'), 8, 38)
  })
}

// ---- pages of text
const units = (game, sec) => game.robots.homes.filter(home => home.loaded.id.split(',').slice(0, 3).join() === sec)

export function unitList(game) { // which robots live near here, and what they say they are doing
  const sec = game.world.current.id.split(',').slice(0, 3).join()
  const doors = units(game, sec)
  return ['MAINTENANCE UNITS, THIS SECTION', '', ...(doors.length
    ? doors.slice(0, 9).map(door =>
      `  ${door.tag || 'M--'}   ${(door.kind === 'water' ? 'GARDENER' : 'SCRUBBER').padEnd(10)}${
        (ROOMNAME[door.loaded.room.type] || 'STREET').padEnd(16)
      }${
        door.bot ? { out: 'LEAVING', work: 'WORKING', pour: 'WATERING', in: 'RETURNING' }[door.bot.state] : 'CHARGING'
      }`
    )
    : ['  NONE LISTED']), '', 'WELDERS DO NOT REPORT. THEY WERE NEVER ASKED TO.']
}

export function callUnit(game) {
  const pos = game.player.pos
  const door =
    units(game, game.world.current.id.split(',').slice(0, 3).join()).filter(door => !door.bot).sort((door, other) =>
      Math.hypot(door.pos[0] - pos[0], door.pos[2] - pos[2]) - Math.hypot(other.pos[0] - pos[0], other.pos[2] - pos[2])
    )[0]
  if (!door) return ['NO UNIT IS FREE.', '', 'THEY WORK EVEN WHEN NOBODY LOOKS.']
  door.time = 0
  door.fresh = false
  return [`UNIT ${door.tag || 'M--'} IS ON ITS WAY OUT.`, '',
    `  ${ROOMNAME[door.loaded.room.type] || 'STREET'}, THIS SECTION`, '',
    'IT DOES NOT KNOW WHO CALLED. IT IS GLAD ANYWAY.']
}

export function beds(sid) {
  const dice = diceFor('plants', sid)
  const state = ['BEAN', 'FERN', 'TOMATO', 'IVY', 'BASIL', 'LEMON', 'UNKNOWN', 'MINT', 'ORCHID', 'POTATO']
  return ['PLANT              WATER   LIGHT   MOOD', '',
    ...Array.from({ length: 9 },
      (_, i) =>
        `  ${(dice.pick(state) + ' ' + (i + 1)).padEnd(16)}${String(dice.whole(40, 99)).padStart(3)}%    ${
          String(dice.whole(20, 99)).padStart(3)
        }%    ${
          dice.pick(['CONTENT', 'CONTENT', 'THIRSTY', 'LEANING LEFT', 'TOO HAPPY', 'HAS LEFT ITS POT', 'SINGING?',
            'RESTING'])
        }`), '', 'LAST WATERED: THIS MORNING, BY A UNIT.', 'LAST TALKED TO: 31,204 DAYS AGO.']
}

export function patients(sid) {
  const dice = diceFor('log', sid)
  return ['WARD LIST', '',
    ...Array.from({ length: 7 },
      () =>
        `  BED ${String(dice.whole(1, 40)).padStart(2)}   ${dice.pick(NAMES).padEnd(9)}YEAR ${dice.whole(40, 90)}   ${
          dice.pick(['SENT HOME', 'SENT HOME', 'COUGH', 'BROKEN WRIST. PROUD OF IT', 'A GIRL. 3.4 KG. BOTH WELL',
            'CANNOT SLEEP', 'SLEEPS TOO WELL', 'HOMESICK, NEVER HAD ONE'])
        }`), '', 'WAITING ROOM: 1']
}

export function letters(sid, name) {
  const dice = diceFor('message', sid)
  const NOTES = ['Your turn to do the dishes. It was your turn yesterday too.',
    'I moved the plant to where it can see out.', 'Dad says the game is a waste of power. Dad is in third place.',
    'If you read this I have gone to look at the river again.',
    'Happy birthday! The cake is in the mess hall. Most of it.',
    'The little robot was in here again. I gave it your sock.', 'I think the sky moved today. Nobody believes me.',
    'Can you teach me the song before Friday?']
  const chosen = dice.shuffle([...NOTES]).slice(0, 3)
  return [`${chosen.length} LETTERS FOR ${name}`, '',
    ...chosen.flatMap(item => [`FROM ${dice.pick(NAMES)}`, '  ' + item, ''])]
}

export const owner = sid => diceFor('owner', sid).pick(NAMES)
