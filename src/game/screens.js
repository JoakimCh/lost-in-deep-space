// What runs on the ship's computers. No two were set up by the same person: which system a machine has comes from where
// it stands (sysOf in ship/screens.js).
// The live ones draw on a canvas above the buttons; the rest is text.
import { DECK } from '../ship/core.js'
import { layout } from '../ship/layout.js'
import { ROOMNAME, sectionName } from '../ship/plan.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('screens')
const NAMES = ['IDA', 'TOMAS', 'MIA', 'OLE', 'PRIYA', 'JON', 'ANA', 'SAM', 'LIV', 'KIM', 'EVA', 'PER', 'NOA', 'BEN']
const W = 640
const H = 400
const FONT = 'ui-monospace,Menlo,Consolas,monospace'
const PHOS = { green: '#8dffb0', amber: '#ffc163', white: '#d5e9ff' }

// a canvas program. step(x, dt, t) draws; key(name) hears left, right, up, down, go. It stops when the canvas is taken
// away
function app(ui, step, key, pad) {
  const el = ui.crt
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  cv.className = 'cam'
  el.querySelector('pre').before(cv)
  const x = cv.getContext('2d')
  let last = performance.now()
  let t0 = last
  const K = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', Space: 'go', Enter: 'go' }
  const on = e => {
    if (!cv.isConnected) return removeEventListener('keydown', on, true)
    if (K[e.code] && key) {
      e.preventDefault()
      e.stopPropagation()
      key(K[e.code])
    }
  }
  if (key) {
    addEventListener('keydown', on, true)
    document.activeElement?.blur?.()
    let a = null
    cv.style.touchAction = 'none'
    cv.onpointerdown = e => {
      a = [e.clientX, e.clientY, 0]
    }
    cv.onpointermove = e => {
      if (!a) return
      const dx = e.clientX - a[0]
      const dy = e.clientY - a[1]
      if (Math.hypot(dx, dy) > 22) {
        key(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up')
        a = [e.clientX, e.clientY, 1]
      }
    }
    cv.onpointerup = () => {
      if (a && !a[2]) key('go')
      a = null
    }
    if (ui.touch) {
      const row = document.createElement('div')
      row.className = 'row pad'
      for (const [s, k] of pad) {
        const b = document.createElement('button')
        b.textContent = s
        b.onpointerdown = e => {
          e.preventDefault()
          key(k)
        }
        row.append(b)
      }
      el.querySelector('pre').after(row)
    }
  }
  const run = now => {
    if (!cv.isConnected) return
    requestAnimationFrame(run)
    const dt = Math.min(.1, (now - last) / 1000)
    last = now
    x.fillStyle = '#010402'
    x.fillRect(0, 0, W, H)
    x.fillStyle = x.strokeStyle = PHOS[el.dataset.hue] || PHOS.green
    x.font = `16px ${FONT}`
    x.textAlign = 'left'
    x.globalAlpha = 1
    x.lineWidth = 1.5
    step(x, dt, (now - t0) / 1000)
  }
  requestAnimationFrame(run)
  return null
}

const mid = (x, s, y, px = 16) => {
  x.font = `${px}px ${FONT}`
  x.textAlign = 'center'
  x.fillText(s, W / 2, y)
  x.textAlign = 'left'
}

// ---- the games. The list of names is whoever sat here; yours goes in if you beat them
function table(save, game, sid) {
  const r = diceFor('game table', sid, game.length)
  const top = game === 'snake' ? 46 : 5200
  const L = []
  for (let i = 0; i < 4; i++) {
    L.push([r.pick(NAMES),
      Math.round(top * [1, .72, .5, .3][i] * r.r(.85, 1) / (game === 'snake' ? 1 : 10)) * (game === 'snake' ? 1 : 10)])
  }
  const me = save.scores?.[game]?.[sid]
  if (me) L.push(['YOU', me])
  return L.sort((a, b) => b[1] - a[1]).slice(0, 5)
}

function keep(save, game, sid, n) {
  const S = ((save.scores ||= {})[game] ||= {})
  if (n > (S[sid] || 0)) S[sid] = n
}

function over(x, save, game, sid, n) {
  x.fillStyle = '#010402'
  x.globalAlpha = .86
  x.fillRect(W / 2 - 130, 62, 260, 280)
  x.globalAlpha = 1
  x.strokeRect(W / 2 - 130, 62, 260, 280)
  x.fillStyle = x.strokeStyle
  mid(x, 'GAME OVER', 98, 22)
  mid(x, String(n), 128, 20)
  table(save, game, sid).forEach(([w, v], i) => {
    x.font = `16px ${FONT}`
    x.fillText(w, W / 2 - 80, 170 + i * 24)
    x.textAlign = 'right'
    x.fillText(String(v), W / 2 + 80, 170 + i * 24)
    x.textAlign = 'left'
  })
  mid(x, 'ENTER OR TAP TO PLAY AGAIN', 324, 13)
}

export function snake(game, sid) {
  const N = 32
  const M = 18
  const C = 20
  const s = game.save
  const A = game.audio
  let S
  let dir
  let turns
  let food
  let dead
  let acc
  let grow
  const put = () => {
    do food = [luck.f() * N | 0, luck.f() * M | 0]
    while (S.some(q => q[0] === food[0] && q[1] === food[1]))
  }
  const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }
  const reset = () => {
    S = [[8, 9], [7, 9], [6, 9], [5, 9]]
    dir = [1, 0]
    turns = []
    dead = 0
    acc = 0
    grow = 0
    put()
  }
  reset()
  return app(game.ui, (x, dt) => {
    if (!dead && (acc += dt) > Math.max(.065, .15 - S.length * .0018)) {
      acc = 0
      const n = turns.shift()
      if (n) dir = n
      const h = [S[0][0] + dir[0], S[0][1] + dir[1]]
      if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= M || S.slice(0, -1).some(q => q[0] === h[0] && q[1] === h[1])) {
        dead = 1
        keep(s, 'snake', sid, S.length - 4)
        A.buzz?.()
        A.tone(null, .08, .5, 220, 70, 'square', .1)
      } else {
        S.unshift(h)
        if (h[0] === food[0] && h[1] === food[1]) {
          grow += 2
          put()
          A.beep(990)
        }
        if (grow) {
          grow--
        } else {
          S.pop()
        }
      }
    }
    x.strokeRect(.5, 20.5, N * C - 1, M * C - 1)
    S.forEach((q, i) => {
      x.globalAlpha = Math.max(.45, 1 - i * .02)
      x.fillRect(q[0] * C + 1.5, 20 + q[1] * C + 1.5, C - 3, C - 3)
    })
    x.globalAlpha = 1
    x.beginPath()
    x.arc(food[0] * C + C / 2, 20 + food[1] * C + C / 2, 6, 0, 7)
    x.fill()
    x.fillText('SNAKE', 4, 15)
    x.textAlign = 'right'
    x.fillText(String(S.length - 4), W - 4, 15)
    x.textAlign = 'left'
    if (dead) over(x, s, 'snake', sid, S.length - 4)
  }, k => {
    if (k === 'go') return dead && reset()
    const n = D[k]
    const l = turns[turns.length - 1] || dir
    if (n[0] !== -l[0] || n[1] !== -l[1]) {
      if (turns.length < 3 && (n[0] !== l[0] || n[1] !== l[1])) turns.push(n)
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
  const N = 10
  const M = 20
  const C = 18
  const X0 = 230
  const Y0 = 22
  const s = game.save
  const A = game.audio
  let B
  let P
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
  const fits = (c, x, y) => c.every(([a, b]) => a + x >= 0 && a + x < N && b + y < M && (b + y < 0 || !B[b + y][a + x]))
  const take = () => {
    P = { k: next, c: SHAPES[next].map(q => [...q]), x: 3, y: 0 }
    next = draw()
    if (!fits(P.c, P.x, P.y)) {
      dead = 1
      keep(s, 'blocks', sid, score)
      A.tone(null, .08, .7, 180, 60, 'square', .1)
    }
  }
  const reset = () => {
    B = Array.from({ length: M }, () => Array(N).fill(0))
    bag = []
    next = draw()
    acc = 0
    dead = 0
    score = 0
    lines = 0
    take()
  }
  const land = () => {
    for (const [a, b] of P.c) {
      if (b + P.y >= 0) B[b + P.y][a + P.x] = P.k + 1
    }
    const K = B.filter(r => r.some(v => !v))
    const n = M - K.length
    if (n) {
      score += [0, 40, 100, 300, 1200][n] * (1 + (lines / 10 | 0))
      lines += n
      while (K.length < M) K.unshift(Array(N).fill(0))
      B = K
      A.beep(700 + n * 220)
    } else {
      A.tone(null, .04, .05, 140, 110, 'square', .1)
    }
    take()
  }
  reset()
  const cell = (x, k, a, b, q = 1) => {
    x.globalAlpha = q
    x.strokeRect(X0 + a * C + 1.5, Y0 + b * C + 1.5, C - 3, C - 3)
    x.globalAlpha = q * [.95, .2, .6, .35, .75, .12, .5][k]
    x.fillRect(X0 + a * C + 3, Y0 + b * C + 3, C - 6, C - 6)
    x.globalAlpha = 1
  }
  return app(game.ui, (x, dt) => {
    if (!dead && (acc += dt) > Math.max(.08, .7 - (lines / 10 | 0) * .07)) {
      acc = 0
      if (fits(P.c, P.x, P.y + 1)) {
        P.y++
      } else {
        land()
      }
    }
    x.strokeRect(X0 - 2, Y0 - 2, N * C + 4, M * C + 4)
    B.forEach((r, b) => r.forEach((v, a) => v && cell(x, v - 1, a, b)))
    let g = P.y
    while (fits(P.c, P.x, g + 1)) g++
    if (!dead) {
      for (const [a, b] of P.c) {
        x.globalAlpha = .25
        x.strokeRect(X0 + (a + P.x) * C + 1.5, Y0 + (b + g) * C + 1.5, C - 3, C - 3)
      }
      for (const [a, b] of P.c) cell(x, P.k, a + P.x, b + P.y)
    }
    x.fillText('STOW THE HOLD', 24, 40)
    x.fillText('SCORE', 24, 90)
    x.fillText(String(score), 24, 112)
    x.fillText('ROWS', 24, 150)
    x.fillText(String(lines), 24, 172)
    x.fillText('NEXT', 470, 40)
    for (const [a, b] of SHAPES[next]) cell(x, next, a + 13.4, b + 2)
    x.globalAlpha = .6
    x.font = `13px ${FONT}`
    ;['UP TURNS', 'DOWN HURRIES', 'SPACE DROPS'].forEach((t, i) => x.fillText(t, 24, 330 + i * 18))
    x.globalAlpha = 1
    if (dead) over(x, s, 'blocks', sid, score)
  }, k => {
    if (dead) return k === 'go' && reset()
    if (k === 'left' && fits(P.c, P.x - 1, P.y)) P.x--
    if (k === 'right' && fits(P.c, P.x + 1, P.y)) P.x++
    if (k === 'down') {
      if (fits(P.c, P.x, P.y + 1)) {
        P.y++
        score++
        acc = 0
      } else {
        land()
      }
    }
    if (k === 'up' && SIZE[P.k]) {
      const c = P.c.map(([a, b]) => [SIZE[P.k] - 1 - b, a])
      for (const d of [0, -1, 1, -2, 2]) {
        if (fits(c, P.x + d, P.y)) {
          P.c = c
          P.x += d
          break
        }
      }
    }
    if (k === 'go') {
      while (fits(P.c, P.x, P.y + 1)) {
        P.y++
        score += 2
      }
      land()
      acc = 0
    }
  }, [['←', 'left'], ['→', 'right'], ['TURN', 'up'], ['↓', 'down'], ['DROP', 'go']])
}

// ---- machines talking to themselves
const HEX = '0123456789ABCDEF'
const OP = ['MOV', 'ADD', 'SUB', 'JNZ', 'JMP', 'CMP', 'LDA', 'STA', 'CALL', 'RET', 'NOP', 'XOR', 'SHL', 'PUSH', 'POP',
  'TEST']
const SAY = ['ARE YOU AWAKE   ', 'STILL COUNTING  ', 'NOBODY READS    ', 'LEFT THE LAMP ON', 'HE IS SLOWER NOW',
  'ONE MORE WINTER ', 'DO NOT WAKE HIM ', 'GOOD MORNING    ']

export function dump(game, sid, asm) {
  const r = diceFor('typed', sid)
  const L = []
  let ad = r.i(0, 60000) * 16
  let acc = 0
  let held = 0
  const line = () => {
    ad += asm ? r.i(1, 4) : 16
    const h = n => ad.toString(16).toUpperCase().padStart(6, '0').slice(-n)
    if (asm) {
      if (r.f() < .1) {
        return [`${h(6)}`, `${r.pick(['wait', 'tend', 'count', 'breathe', 'keep_warm', 'listen', 'still_here'])}:`, '']
      }
      const o = r.pick(OP)
      const R = () => 'R' + r.i(0, 7)
      const im = () => '#' + HEX[r.i(0, 15)] + HEX[r.i(0, 15)]
      return [h(6), '    ' + o.padEnd(6) + (o === 'RET' || o === 'NOP'
        ? ''
        : o[0] === 'J' || o === 'CALL'
        ? r.pick(['wait', 'tend', 'count', 'breathe', 'keep_warm', 'listen'])
        : R() + ', ' + r.pick([R, im])()), r.f() < .06
        ? r.pick(['; do not touch', '; why does this work', '; T. says it is fine', '; ask Ida', '; 88,412 left',
          '; it asked me to'])
        : '']
    }
    const s = r.f() < .045 ? r.pick(SAY) : null
    const b = Array.from({ length: 16 }, (_, i) => s ? s.charCodeAt(i) : r.f() < .3 ? 0 : r.i(0, 255))
    return [h(6), b.map(v => v.toString(16).toUpperCase().padStart(2, '0')).join(' '),
      b.map(v => v > 32 && v < 127 ? String.fromCharCode(v) : '.').join('')]
  }
  for (let i = 0; i < 20; i++) L.push(line())
  return app(game.ui, (x, dt) => {
    if (!held && (acc += dt) > .13) {
      acc = 0
      L.shift()
      L.push(line())
    }
    x.font = `${asm ? 16 : 12.5}px ${FONT}`
    L.forEach((l, i) => {
      const y = 18 + i * 19
      x.globalAlpha = .5
      x.fillText(l[0], 8, y)
      x.globalAlpha = asm && i === 9 ? 1 : .85
      if (asm && i === 9) x.fillText('>', 78, y)
      x.fillText(l[1], asm ? 96 : 66, y)
      x.globalAlpha = .7
      x.fillText(l[2], asm ? 380 : 496, y)
    })
    x.globalAlpha = 1
  }, () => {
    held = !held
  }, [['HOLD / RUN', 'go']])
}

export function trends(game, sid) { // four pens on endless paper. The last one is you
  const r = diceFor('charts', sid)
  const ch = ['AIR FLOW', 'LOAD', 'COOLANT', 'BUS B', 'CORE TEMP', 'PRESSURE', 'NOISE', 'TIDE'].sort(() => r.f() - .5)
    .slice(0, 3).map((n, i) => ({ n, a: r.r(.3, 1.4), b: r.r(2, 6), p: r.r(0, 9), j: r.r(.02, .3) }))
  const D = [[], [], [], []]
  const near = Math.round(game.pl.p[1] / DECK)
  let acc = 0
  let tt = r.r(0, 900)
  let beat = 0
  for (let i = 0; i < 300; i++) {
    tt += .05
    ch.forEach((c, j) => D[j].push(Math.sin(tt * c.a + c.p) * .55 + Math.sin(tt * c.b) * .2 + (r.f() - .5) * c.j))
    D[3].push(i > 262 && i < 281 && i % 9 < 2 ? .8 : i > 60 && i < 130 && i % 8 < 2 ? .45 : 0)
  }
  // somebody walks past. You are sitting still
  return app(game.ui, (x, dt, t) => {
    acc += dt
    while (acc > .05) {
      acc -= .05
      tt += .05
      ch.forEach((c, j) => {
        D[j].push(Math.sin(tt * c.a + c.p) * .55 + Math.sin(tt * c.b) * .2 + (luck.f() - .5) * c.j)
        D[j].shift()
      })
      if (t > 9 && luck.chance(.002)) beat = 60
      beat--
      D[3].push(beat > 0 && beat % 10 < 2 ? .35 + (60 - beat) * .008 : 0)
      D[3].shift()
    }
    for (let j = 0; j < 4; j++) {
      const y = 52 + j * 96
      x.globalAlpha = .16
      for (let q = -40; q <= 40; q += 20) x.strokeRect(0, y + q, W, .1)
      x.globalAlpha = 1
      x.beginPath()
      D[j].forEach((v, i) => x.lineTo(i * 2.14, y - v * 36))
      x.stroke()
      x.font = `13px ${FONT}`
      x.fillText(j < 3 ? ch[j].n : `FOOTFALL, DECK ${near}`, 6, y - 34)
      x.textAlign = 'right'
      x.fillText(j < 3 ? (50 + D[j][299] * 30).toFixed(1) : '1 REGISTERED', W - 6, y - 34)
      x.textAlign = 'left'
    }
    x.globalAlpha = .12
    for (let i = 0; i < 9; i++) x.strokeRect(W - (t * 43 + i * 80) % 720, 0, .1, H)
    x.globalAlpha = 1
  })
}

export function chart(game, sid) { // the road so far, among stars nobody ever visited
  const r = diceFor('stars', 9)
  const S = Array.from({ length: 130 }, () => [r.r(-1, 1), r.r(-.6, .6), r.r(-1, 1), r.f()])
  const P = Array.from({ length: 40 }, (_, i) => {
    const q = i / 39
    return [-.8 + q * 1.6, Math.sin(q * 3) * .16 - .05, Math.cos(q * 4) * .2]
  })
  const N = [[2, 'HOME'], [27, 'YOU ARE HERE'], [39, 'THERE']]
  return app(game.ui, (x, dt, t) => {
    const a = t * .12
    const c = Math.cos(a)
    const s = Math.sin(a)
    const V = p => {
      const X = p[0] * c - p[2] * s
      const Z = p[0] * s + p[2] * c + 2.4
      return [W / 2 + X / Z * 560, H / 2 + (p[1] + Z * .06 - .14) / Z * 560, Z]
    }
    x.globalAlpha = .13
    for (let i = -5; i <= 5; i++) {
      for (const f of [q => [i / 5, .5, q], q => [q, .5, i / 5]]) {
        const A = V(f(-1))
        const B = V(f(1))
        x.beginPath()
        x.moveTo(A[0], A[1])
        x.lineTo(B[0], B[1])
        x.stroke()
      }
    }
    for (const q of S) {
      const v = V(q)
      x.globalAlpha = Math.max(.15, 1.1 - (v[2] - 1.4) * .5)
      const z = q[3] > .9 ? 3.4 : 1.6
      x.fillRect(v[0] - z / 2, v[1] - z / 2, z, z)
      if (q[3] > .95) {
        x.globalAlpha *= .3
        x.beginPath()
        x.moveTo(v[0], v[1])
        const g = V([q[0], .5, q[2]])
        x.lineTo(g[0], g[1])
        x.stroke()
      }
    }
    for (const [i0, i1, al] of [[0, 27, 1], [27, 39, .35]]) {
      x.globalAlpha = al
      x.setLineDash(al < 1 ? [4, 6] : [])
      x.beginPath()
      for (let i = i0; i <= i1; i++) {
        const v = V(P[i])
        x.lineTo(v[0], v[1])
      }
      x.stroke()
    }
    x.setLineDash([])
    x.globalAlpha = 1
    x.font = `13px ${FONT}`
    for (const [i, n] of N) {
      const v = V(P[i])
      const k = i === 27 ? 6 + Math.sin(t * 4) * 2 : 4
      x.strokeRect(v[0] - k, v[1] - k, k * 2, k * 2)
      x.fillText(n, v[0] + 12, v[1] - 6)
    }
    x.fillText('DISTANCE COVERED  68%', 8, 20)
    x.fillText('ARRIVAL  ' + (t % 7 < 3.5 ? 'ON TIME' : 'RECALCULATING'), 8, 38)
  })
}

// ---- pages of text
const units = (game, sec) => game.robots.homes.filter(h => h.d.id.split(',').slice(0, 3).join() === sec)

export function unitList(game) { // which robots live near here, and what they say they are doing
  const sec = game.w.cur.id.split(',').slice(0, 3).join()
  const L = units(game, sec)
  return ['MAINTENANCE UNITS, THIS SECTION', '', ...(L.length
    ? L.slice(0, 9).map(h =>
      `  ${h.tag || 'M--'}   ${(h.kind === 'water' ? 'GARDENER' : 'SCRUBBER').padEnd(10)}${
        (ROOMNAME[h.d.room.type] || 'STREET').padEnd(16)
      }${h.bot ? { out: 'LEAVING', work: 'WORKING', pour: 'WATERING', in: 'RETURNING' }[h.bot.st] : 'CHARGING'}`
    )
    : ['  NONE LISTED']), '', 'WELDERS DO NOT REPORT. THEY WERE NEVER ASKED TO.']
}

export function callUnit(game) {
  const P = game.pl.p
  const h =
    units(game, game.w.cur.id.split(',').slice(0, 3).join()).filter(h => !h.bot).sort((a, b) =>
      Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) - Math.hypot(b.p[0] - P[0], b.p[2] - P[2])
    )[0]
  if (!h) return ['NO UNIT IS FREE.', '', 'THEY WORK EVEN WHEN NOBODY LOOKS.']
  h.t = 0
  h.fresh = false
  return [`UNIT ${h.tag || 'M--'} IS ON ITS WAY OUT.`, '', `  ${ROOMNAME[h.d.room.type] || 'STREET'}, THIS SECTION`, '',
    'IT DOES NOT KNOW WHO CALLED. IT IS GLAD ANYWAY.']
}

export function beds(sid) {
  const r = diceFor('plants', sid)
  const P = ['BEAN', 'FERN', 'TOMATO', 'IVY', 'BASIL', 'LEMON', 'UNKNOWN', 'MINT', 'ORCHID', 'POTATO']
  return ['PLANT              WATER   LIGHT   MOOD', '',
    ...Array.from({ length: 9 },
      (_, i) =>
        `  ${(r.pick(P) + ' ' + (i + 1)).padEnd(16)}${String(r.i(40, 99)).padStart(3)}%    ${
          String(r.i(20, 99)).padStart(3)
        }%    ${
          r.pick(['CONTENT', 'CONTENT', 'THIRSTY', 'LEANING LEFT', 'TOO HAPPY', 'HAS LEFT ITS POT', 'SINGING?',
            'RESTING'])
        }`), '', 'LAST WATERED: THIS MORNING, BY A UNIT.', 'LAST TALKED TO: 31,204 DAYS AGO.']
}

export function patients(sid) {
  const r = diceFor('log', sid)
  return ['WARD LIST', '',
    ...Array.from({ length: 7 },
      () =>
        `  BED ${String(r.i(1, 40)).padStart(2)}   ${r.pick(NAMES).padEnd(9)}YEAR ${r.i(40, 90)}   ${
          r.pick(['SENT HOME', 'SENT HOME', 'COUGH', 'BROKEN WRIST. PROUD OF IT', 'A GIRL. 3.4 KG. BOTH WELL',
            'CANNOT SLEEP', 'SLEEPS TOO WELL', 'HOMESICK, NEVER HAD ONE'])
        }`), '', 'WAITING ROOM: 1']
}

export function letters(sid, name) {
  const r = diceFor('message', sid)
  const T = ['Your turn to do the dishes. It was your turn yesterday too.',
    'I moved the plant to where it can see out.', 'Dad says the game is a waste of power. Dad is in third place.',
    'If you read this I have gone to look at the river again.',
    'Happy birthday! The cake is in the mess hall. Most of it.',
    'The little robot was in here again. I gave it your sock.', 'I think the sky moved today. Nobody believes me.',
    'Can you teach me the song before Friday?']
  const a = r.shuffle([...T]).slice(0, 3)
  return [`${a.length} LETTERS FOR ${name}`, '', ...a.flatMap(t => [`FROM ${r.pick(NAMES)}`, '  ' + t, ''])]
}

export const owner = sid => diceFor('owner', sid).pick(NAMES)
export { sectionName, layout }
