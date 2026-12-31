// The games people had on their home computers. The list of names is whoever sat here; his goes in if he beats them.
import { BLACK, BRIGHT, DIM, TEXT, RED, YELLOW, GREEN, CYAN, PINK, BLUE, ROWS, WIDE } from './screen.js'
import { SHORT } from '../ship/names.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('screens')
const TOP = { snake: [46, 1], blocks: [5200, 10], lander: [900, 10], bricks: [640, 10] } // the best, and in what steps

function table(save, game, sid) {
  const dice = diceFor('game table', sid, game.length)
  const [best, step] = TOP[game]
  const list = [1, .72, .5, .3].map(
    share => [dice.pick(SHORT), Math.round(best * share * dice.between(.85, 1) / step) * step]
  )
  const mine = save.scores?.[game]?.[sid]
  if (mine) list.push(['YOU', mine])
  return list.sort((a, b) => b[1] - a[1]).slice(0, 5)
}

function keep(save, game, sid, score) {
  const mine = (save.scores ||= {})[game] ||= {}
  if (score > (mine[sid] || 0)) mine[sid] = score
}

// the list, over the game that has ended
function over(screen, computer, game, score, words = 'GAME OVER') {
  const left = Math.floor(screen.columns / 2) - 10
  for (let row = 8; row < 22; row++) screen.bar(row, TEXT, BLACK, left, left + 20)
  screen.box(left, 8, 20, 14, BRIGHT)
  screen.middle(10, words, BRIGHT)
  screen.middle(11, String(score), YELLOW)
  table(computer.save, game, computer.sid).forEach(([name, value], i) => {
    screen.print(left + 3, 13 + i, name, name === 'YOU' ? BRIGHT : TEXT)
    screen.right(left + 17, 13 + i, value, name === 'YOU' ? BRIGHT : TEXT)
  })
  screen.button(left + 3, 20, 'ENTER: AGAIN', 'enter', BRIGHT)
}

const WAYS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }
const ARROWS = [['◄', 'left'], ['▲', 'up'], ['▼', 'down'], ['►', 'right']]

export function snake(computer) {
  const { sid, save, audio } = computer
  const across = 38
  const down = 26
  let body
  let way
  let turns
  let food
  let dead
  let due
  let longer
  const put = () => {
    do food = [luck.whole(0, across - 1), luck.whole(0, down - 1)]
    while (body.some(part => part[0] === food[0] && part[1] === food[1]))
  }
  const reset = () => {
    body = [[8, 9], [7, 9], [6, 9], [5, 9]]
    way = [1, 0]
    turns = []
    dead = false
    due = longer = 0
    put()
  }
  reset()
  return { quiet: true, keys: () => dead ? [['AGAIN', 'enter']] : ARROWS, draw(screen, time, dt) {
    if (!dead && (due += dt) > Math.max(.06, .15 - body.length * .0018)) {
      due = 0
      way = turns.shift() || way
      const head = [body[0][0] + way[0], body[0][1] + way[1]]
      if (head[0] < 0 || head[1] < 0 || head[0] >= across || head[1] >= down ||
        body.slice(0, -1).some(part => part[0] === head[0] && part[1] === head[1]))
      {
        dead = true
        keep(save, 'snake', sid, body.length - 4)
        audio.tone(null, .08, .5, 220, 70, 'square', .1)
      } else {
        body.unshift(head)
        if (head[0] === food[0] && head[1] === food[1]) {
          longer += 2
          put()
          audio.beep(990)
        }
        longer ? longer-- : body.pop()
      }
    }
    screen.print(1, 0, 'SNAKE', YELLOW)
    screen.right(39, 0, body.length - 4, BRIGHT)
    for (let row = 1; row < ROWS; row++) {
      for (let column = 0; column < 40; column++) {
        if (row === 1 || row > down + 1 || !column || column === 39)
          screen.put(column, row, 0, BLACK, row > 28 ? BLACK : BLUE)
      }
    }
    body.forEach(([x, y], i) =>
      screen.print(1 + x, 2 + y, i ? '█' : time % 2 < .12 ? '●' : '○', i ? GREEN : BRIGHT, i ? BLACK : GREEN)
    )
    screen.print(1 + food[0], 2 + food[1], '♥', RED)
    if (dead) over(screen, computer, 'snake', body.length - 4)
  }, key(name) {
    if (dead) return (name === 'enter' || name === 'space') && reset()
    const next = WAYS[name]
    const last = turns.at(-1) || way
    // only to the side: never straight on, and never back into himself
    if (next && turns.length < 3 && (next[0] === 0) !== (last[0] === 0)) turns.push(next)
  } }
}

const SHAPES = [[[0, 1], [1, 1], [2, 1], [3, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[
  0,
  0
], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1],
  [2, 1]]]
const TURNS = [4, 0, 3, 3, 3, 3, 3] // the square each turns in
const PAINT = [CYAN, YELLOW, PINK, BLUE, TEXT, GREEN, RED]

export function blocks(computer) { // things that must be stowed without gaps
  const { sid, save, audio } = computer
  const across = 10
  const down = 22
  let hold
  let now
  let next
  let bag
  let due
  let dead
  let score
  let rows
  const draw = () => {
    if (!bag.length) bag = luck.shuffle([0, 1, 2, 3, 4, 5, 6])
    return bag.pop()
  }
  const fits = (piece, x, y) =>
    piece.every(([dx, dy]) => dx + x >= 0 && dx + x < across && dy + y < down && (dy + y < 0 || !hold[dy + y][dx + x]))
  const take = () => {
    now = { kind: next, piece: SHAPES[next].map(part => [...part]), x: 3, y: 0 }
    next = draw()
    if (!fits(now.piece, now.x, now.y)) {
      dead = true
      keep(save, 'blocks', sid, score)
      audio.tone(null, .08, .7, 180, 60, 'square', .1)
    }
  }
  const reset = () => {
    hold = Array.from({ length: down }, () => Array(across).fill(0))
    bag = []
    next = draw()
    due = score = rows = 0
    dead = false
    take()
  }
  const land = () => {
    for (const [dx, dy] of now.piece) if (dy + now.y >= 0) hold[dy + now.y][dx + now.x] = now.kind + 1
    const left = hold.filter(row => row.some(place => !place))
    const full = down - left.length
    if (full) {
      score += [0, 40, 100, 300, 1200][full] * (1 + Math.floor(rows / 10))
      rows += full
      while (left.length < down) left.unshift(Array(across).fill(0))
      hold = left
      audio.beep(700 + full * 220)
    } else audio.tone(null, .04, .05, 140, 110, 'square', .1)
    take()
  }
  reset()
  const LEFT = 14
  const ROW = 4
  return { quiet: true, keys: () =>
    dead
      ? [['AGAIN', 'enter']]
      : [['◄', 'left'], ['►', 'right'], ['TURN', 'up'], ['▼', 'down'], ['DROP', 'space']], draw(screen, time, dt) {
    if (!dead && (due += dt) > Math.max(.08, .7 - Math.floor(rows / 10) * .07)) {
      due = 0
      fits(now.piece, now.x, now.y + 1) ? now.y++ : land()
    }
    screen.middle(1, 'STOW THE HOLD', YELLOW)
    for (let row = 0; row < down; row++) {
      screen.print(LEFT - 1, ROW + row, '▐', DIM)
      screen.print(LEFT + across, ROW + row, '▌', DIM)
      for (let column = 0; column < across; column++) {
        const kind = hold[row][column]
        screen.print(LEFT + column, ROW + row, kind ? '▓' : '·', kind ? PAINT[kind - 1] : DIM)
      }
    }
    screen.print(LEFT - 1, ROW + down, '▀'.repeat(across + 2), DIM)
    if (!dead) {
      let y = now.y
      while (fits(now.piece, now.x, y + 1)) y++
      for (const [dx, dy] of now.piece) screen.print(LEFT + now.x + dx, ROW + y + dy, '░', DIM)
      for (const [dx, dy] of now.piece) screen.print(LEFT + now.x + dx, ROW + now.y + dy, '█', PAINT[now.kind])
    }
    ;[['SCORE', score], ['ROWS', rows]].forEach(([name, value], i) => {
      screen.print(2, 5 + i * 4, name, DIM)
      screen.print(2, 6 + i * 4, value, BRIGHT)
    })
    screen.print(28, 5, 'NEXT', DIM)
    for (const [dx, dy] of SHAPES[next]) screen.print(28 + dx, 7 + dy, '█', PAINT[next])
    ;['UP TURNS', 'DOWN', 'SPACE DROPS'].forEach((words, i) => screen.print(27, 22 + i, words, DIM))
    if (dead) over(screen, computer, 'blocks', score)
  }, key(name) {
    if (dead) return name === 'enter' && reset()
    if ((name === 'left' || name === 'a') && fits(now.piece, now.x - 1, now.y)) now.x--
    if ((name === 'right' || name === 'd') && fits(now.piece, now.x + 1, now.y)) now.x++
    if (name === 'down' || name === 's') {
      if (fits(now.piece, now.x, now.y + 1)) {
        now.y++
        score++
        due = 0
      } else land()
    }
    if ((name === 'up' || name === 'w') && TURNS[now.kind]) {
      const piece = now.piece.map(([x, y]) => [TURNS[now.kind] - 1 - y, x])
      const shift = [0, -1, 1, -2, 2].find(shift => fits(piece, now.x + shift, now.y))
      if (shift !== undefined) {
        now.piece = piece
        now.x += shift
      }
    }
    if (name === 'space' || name === 'enter') {
      while (fits(now.piece, now.x, now.y + 1)) {
        now.y++
        score += 2
      }
      land()
      due = 0
    }
  } }
}

export function lander(computer) { // set a small ship down in a dock, gently
  const { sid, save, audio } = computer
  let ground
  let dock
  let craft
  let end
  let score = 0
  let level = 1
  let burning = { up: 0, left: 0, right: 0 } // seconds left
  const reset = () => {
    ground = Array.from({ length: 33 }, (_, i) => 330 + Math.sin(i * .7 + level) * 26 + luck.random() * 46)
    dock = luck.whole(4, 26)
    ground[dock] = ground[dock + 1] = ground[dock + 2] = 372 - luck.random() * 60
    craft = { x: 60 + luck.random() * 500, y: 60, vx: (luck.random() - .5) * 40, vy: 0, fuel: 100 }
    end = ''
  }
  reset()
  const burn = { up: 'up', w: 'up', space: 'up', left: 'left', a: 'left', right: 'right', d: 'right' }
  return { quiet: true, keys: () => end ? [['GO ON', 'enter']] : [['◄', 'left'], ['BURN', 'up'], ['►', 'right']],
    draw(screen, _, dt) {
      if (!end) {
        const pull = 16 + level * 3
        craft.vy += pull * dt
        for (const side of ['up', 'left', 'right']) {
          if (burning[side] <= 0 || craft.fuel <= 0) continue
          burning[side] -= dt
          craft.fuel -= dt * (side === 'up' ? 11 : 5)
          if (side === 'up') craft.vy -= 58 * dt
          else craft.vx += (side === 'left' ? -34 : 34) * dt
        }
        craft.x += craft.vx * dt
        craft.y += craft.vy * dt
        if (craft.x < 10 || craft.x > WIDE - 10) craft.vx *= -.5
        craft.x = Math.max(10, Math.min(WIDE - 10, craft.x))
        const at = craft.x / 20
        const i = Math.floor(at)
        const floor = ground[i] + (ground[i + 1] - ground[i]) * (at - i)
        if (craft.y + 12 > floor) {
          const soft = craft.vy < 24 && Math.abs(craft.vx) < 14 && at > dock && at < dock + 2
          if (soft) {
            score += Math.round((60 + craft.fuel) / 10) * 10
            end = 'docked'
            audio.beep(1040)
          } else {
            end = 'broken'
            keep(save, 'lander', sid, score)
            audio.noise(null, .16, .6, 300, .7, 'lowpass', .3, .01, 80)
          }
        }
      }
      screen.print(1, 0, 'LANDER', YELLOW)
      screen.print(10, 0, `DOCK ${level}`)
      screen.right(39, 0, score, BRIGHT)
      screen.print(1, 2, 'FUEL', DIM)
      screen.meter(6, 2, 14, craft.fuel / 100, craft.fuel < 25 ? RED : GREEN)
      screen.print(23, 2, 'DOWN', DIM)
      screen.print(28, 2, craft.vy.toFixed(0), craft.vy < 24 ? GREEN : RED)
      screen.print(32, 2, 'SIDE', DIM)
      screen.right(40, 2, Math.abs(craft.vx).toFixed(0), Math.abs(craft.vx) < 14 ? GREEN : RED)
      if (end === 'docked') {
        screen.middle(12, 'DOCKED. NOBODY SPILLED A DROP.', BRIGHT)
        screen.button(13, 14, ' ENTER: NEXT ', 'enter', BLACK, BRIGHT)
      }
      if (end === 'broken') over(screen, computer, 'lander', score, 'BENT IT')
      screen.flush()
      if (end) return
      const pen = screen.wipe(0, 48, WIDE, 416)
      pen.globalAlpha = .7
      for (let i = 0; i < 40; i++) pen.fillRect(i * 173 % 640, 50 + i * 97 % 260, 2, 2)
      pen.globalAlpha = 1
      pen.strokeStyle = screen.inks[CYAN]
      pen.beginPath()
      ground.forEach((y, i) => pen.lineTo(i * 20, y))
      pen.stroke()
      pen.strokeStyle = screen.inks[YELLOW]
      pen.lineWidth = 5
      pen.beginPath()
      pen.moveTo(dock * 20, ground[dock])
      pen.lineTo(dock * 20 + 40, ground[dock])
      pen.stroke()
      pen.lineWidth = 2
      pen.strokeStyle = screen.inks[BRIGHT]
      const { x, y } = craft
      pen.beginPath()
      for (const [dx, dy] of [[-7, 2], [-5, -8], [5, -8], [7, 2], [-7, 2], [-11, 12]]) pen.lineTo(x + dx, y + dy)
      pen.moveTo(x + 7, y + 2)
      pen.lineTo(x + 11, y + 12)
      pen.stroke()
      pen.strokeStyle = screen.inks[RED]
      pen.beginPath()
      if (burning.up > 0 && craft.fuel > 0) {
        pen.moveTo(x - 4, y + 4)
        pen.lineTo(x, y + 14 + luck.random() * 12)
        pen.lineTo(x + 4, y + 4)
      }
      for (const [side, sign] of [['left', 1], ['right', -1]]) {
        if (burning[side] > 0 && craft.fuel > 0) {
          pen.moveTo(x + sign * 9, y - 3)
          pen.lineTo(x + sign * (15 + luck.random() * 8), y - 3)
        }
      }
      pen.stroke()
    }, key(name) {
    if (end) {
      if (name !== 'enter' && name !== 'space') return
      if (end === 'docked') level++
      else level = 1
      if (end === 'broken') score = 0
      burning = { up: 0, left: 0, right: 0 }
      return reset()
    }
    const side = burn[name]
    if (!side) return
    burning[side] = Math.max(burning[side], .24) // each press is a short burst; held keys repeat
    audio.noise(null, .05, .22, 240, .7, 'lowpass', .2, .01, 120)
  } }
}

export function bricks(computer) { // a wall, a ball, and a board to keep it off the floor
  const { sid, save, audio } = computer
  const ACROSS = 10
  let wall
  let ball
  let board = 320
  let aim = 320
  let score
  let lives
  let end
  let waits
  const serve = () => {
    ball = { x: board, y: 380, vx: luck.random() < .5 ? -130 : 130, vy: -210 }
    waits = .8
  }
  const build = () => {
    wall = Array.from({ length: 5 }, () => Array(ACROSS).fill(1))
  }
  const reset = () => {
    build()
    score = 0
    lives = 3
    end = false
    serve()
  }
  reset()
  return { quiet: true, keys: () => end ? [['AGAIN', 'enter']] : [['◄◄', 'left'], ['►►', 'right']], tap(x) {
    aim = x
  }, draw(screen, _, dt) {
    if (!end) {
      board += Math.max(-520 * dt, Math.min(520 * dt, aim - board))
      waits -= dt
      if (waits > 0) ball.x = board
      else {
        ball.x += ball.vx * dt
        ball.y += ball.vy * dt
        if (ball.x < 14 && ball.vx < 0 || ball.x > WIDE - 14 && ball.vx > 0) ball.vx *= -1
        if (ball.y < 60 && ball.vy < 0) ball.vy *= -1
        const row = Math.floor((ball.y - 86) / 22)
        const column = Math.floor((ball.x - 10) / 62)
        if (wall[row]?.[column]) {
          wall[row][column] = 0
          ball.vy *= -1
          score += 10 * (5 - row)
          audio.beep(500 + (5 - row) * 130)
          if (wall.every(line => line.every(brick => !brick))) build()
        }
        if (ball.vy > 0 && ball.y > 392 && ball.y < 412 && Math.abs(ball.x - board) < 48) {
          ball.vy = -Math.min(420, Math.abs(ball.vy) * 1.02)
          ball.vx = (ball.x - board) * 6.5
          audio.beep(330)
        }
        if (ball.y > 440) {
          audio.tone(null, .07, .4, 200, 80, 'square', .1)
          if (--lives) serve()
          else {
            end = true
            keep(save, 'bricks', sid, score)
          }
        }
      }
    }
    screen.print(1, 0, 'BRICKS', YELLOW)
    screen.print(12, 0, '♥'.repeat(lives), RED)
    screen.right(39, 0, score, BRIGHT)
    if (end) over(screen, computer, 'bricks', score)
    screen.flush()
    if (end) return
    const pen = screen.wipe(0, 32, WIDE, 432)
    wall.forEach((line, row) =>
      line.forEach((brick, column) => {
        if (!brick) return
        pen.fillStyle = screen.inks[[RED, PINK, YELLOW, GREEN, CYAN][row]]
        pen.fillRect(12 + column * 62, 88 + row * 22, 58, 18)
      })
    )
    pen.fillStyle = screen.inks[BRIGHT]
    pen.fillRect(board - 44, 404, 88, 9)
    pen.fillRect(ball.x - 5, ball.y - 5, 10, 10)
    pen.fillStyle = screen.inks[BLUE]
    pen.fillRect(0, 36, WIDE, 8)
    pen.fillRect(0, 36, 6, 424)
    pen.fillRect(WIDE - 6, 36, 6, 424)
  }, key(name) {
    if (end) return (name === 'enter' || name === 'space') && reset()
    if (name === 'left' || name === 'a') aim = Math.max(50, Math.min(aim, board) - 70)
    if (name === 'right' || name === 'd') aim = Math.min(WIDE - 50, Math.max(aim, board) + 70)
  } }
}
