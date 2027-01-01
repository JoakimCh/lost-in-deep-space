// A home computer, as people had them in the cabins: it starts in BASIC, with something already in its memory, and
// loads from tape. What is on the tape differs from one to the next. It really can be programmed, a little.
import { BLACK, BRIGHT, DIM, TEXT, YELLOW, CYAN, PINK, GREEN, RED, BLUE, ROWS } from './screen.js'
import { snake, blocks, lander, bricks } from './games.js'
import { digger } from './digger.js'
import { crates } from './crates.js'
import { hallOfFame } from './scores.js'
import { letters } from './letterbox.js'
import { note } from '../game/lore.js'
import { SHORT } from '../ship/names.js'
import { textPage } from './pages.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('home computers')
const WIDTH = 36 // letters inside the border
const SPACE = 24

export const ownerOf = sid => diceFor('owner', sid).pick(SHORT)

// what may already stand in its memory
const LEFT = [
  name => [[10, `PRINT "${name} IS GREAT"`], [20, 'GOTO 10']],
  () => [[10, 'PRINT "WHAT IS YOUR NAME?"'], [20, 'PRINT "THAT IS A GOOD NAME"'], [30, 'END']],
  () => [[10, 'PRINT 118*365'], [20, 'PRINT "DAYS. THAT IS A LOT OF BREAKFASTS"']],
  name => [[10, 'PRINT "DO NOT TOUCH"'], [20, `PRINT "SIGNED ${name}"`], [30, 'GOTO 10']],
  () => [[10, 'PRINT "  *"'], [20, 'PRINT " ***"'], [30, 'PRINT "*****"'], [40, 'PRINT "  I   A TREE"']]
]

// a sum as one types it: figures, brackets and + - * /. Nothing else
export function sum(words) {
  const parts = words.match(/\d+\.?\d*|[-+*/()]/g) || []
  if (parts.join('') !== words.replace(/\s/g, '')) return null
  let i = 0
  const factor = () => {
    if (parts[i] === '-') return i++, -factor()
    if (parts[i] === '(') {
      i++
      const value = plus()
      i++
      return value
    }
    return parseFloat(parts[i++])
  }
  const times = () => {
    let value = factor()
    while (parts[i] === '*' || parts[i] === '/') value = parts[i++] === '*' ? value * factor() : value / factor()
    return value
  }
  const plus = () => {
    let value = times()
    while (parts[i] === '+' || parts[i] === '-') value = parts[i++] === '+' ? value + times() : value - times()
    return value
  }
  const value = plus()
  return i === parts.length && Number.isFinite(value) ? +value.toFixed(6) : null
}

export function home(computer) {
  const { sid, audio } = computer
  const name = ownerOf(sid)
  const dice = diceFor('home computer', sid)
  const paper = dice.pick([BLACK, BLUE, BLACK])
  const border = dice.pick([BLUE, CYAN, PINK, GREEN])
  const all = { SNAKE: () => snake(computer), STOW: () => blocks(computer), LANDER: () => lander(computer),
    BRICKS: () => bricks(computer), DIGGER: () => digger(computer), CRATES: () => crates(computer),
    PIANO: () => piano(computer), LETTERS: () => letters(computer, name), DIARY: () => diary(computer) }
  // three games, and one thing or two that are none
  const tape = [...dice.shuffle(['SNAKE', 'STOW', 'LANDER', 'BRICKS', 'DIGGER', 'CRATES']).slice(0, 3),
    ...dice.shuffle(['PIANO', 'LETTERS', 'DIARY']).slice(0, 1 + sid % 2)]
  const lines = [`**** ${computer.body.make.slice(0, 10)} BASIC 2 ****`, '',
    ` 64K SYSTEM   ${38000 + sid % 911} BYTES FREE`, '', 'READY.']
  let program = new Map(dice.pick(LEFT)(name))
  let typed = ''
  let ghost = ''
  let due = 0
  let loading = null
  let running = null
  const say = (...more) => {
    for (const line of more) {
      const words = String(line)
      for (let i = 0; i < Math.max(1, words.length); i += WIDTH) lines.push(words.slice(i, i + WIDTH))
    }
    lines.splice(0, lines.length - 60)
  }
  const print = rest => {
    const words = /^"([^"]*)"?$/.exec(rest.trim())
    const value = words ? words[1] : rest.trim() ? sum(rest) : ''
    if (value === null) return false
    say(value)
    return true
  }
  // one line of a program. Gives the number to go on with, 'end', or nothing
  const doLine = words => {
    const [, order, rest] = /^([A-Z?]+)\s*(.*)$/.exec(words.trim()) || []
    if (order === 'PRINT' || order === '?') return print(rest) ? undefined : 'error'
    if (order === 'GOTO') return +rest
    if (order === 'END' || order === 'STOP') return 'end'
    if (order === 'REM') return undefined
    return 'error'
  }
  const order = words => {
    say(words)
    const numbered = /^(\d{1,4})\s*(.*)$/.exec(words)
    if (numbered) {
      if (numbered[2]) program.set(+numbered[1], numbered[2])
      else program.delete(+numbered[1])
      return
    }
    const load = /^LOAD\s*"?([A-Z]*)/.exec(words)
    if (load) {
      const wanted = load[1] || tape[0]
      say('', 'PRESS PLAY ON TAPE', 'OK')
      loading = { name: wanted, time: 0, there: tape.includes(wanted), said: 0 }
      return
    }
    if (words === 'LIST') {
      say(...[...program].sort((a, b) => a[0] - b[0]).map(([number, line]) => `${number} ${line}`), 'READY.')
    } else if (words === 'RUN') {
      const numbers = [...program.keys()].sort((a, b) => a - b)
      running = { numbers, at: 0 }
    } else if (words === 'NEW') {
      program = new Map()
      say('READY.')
    } else if (words === 'SCORES') {
      say('READY.')
      computer.open(hallOfFame())
    } else if (words === 'TAPE') {
      say(`ON THIS TAPE:`, ...tape.map(key => `  "${key}"`), 'READY.')
    } else if (words) {
      const result = doLine(words)
      say(result === 'error' ? '?SYNTAX  ERROR' : '', 'READY.')
    }
  }
  return { types: true, keys: () => running ? [['STOP', 'back']] : [['ENTER', 'enter']], draw(screen, time, dt) {
    const ink = paper === BLACK ? TEXT : BRIGHT
    if (ghost && (due -= dt) < 0) {
      typed += ghost[0]
      ghost = ghost.slice(1)
      due = .04
      computer.click(.7)
      if (!ghost) {
        order(typed)
        typed = ''
      }
    }
    if (running && (due -= dt) < 0) {
      due = .06
      const number = running.numbers[running.at]
      const result = number === undefined ? 'end' : doLine(program.get(number))
      if (result === 'end' || result === 'error') {
        say(result === 'error' ? `?SYNTAX  ERROR IN ${number}` : '', 'READY.')
        running = null
      } else if (typeof result === 'number') {
        running.at = running.numbers.indexOf(result)
        if (running.at < 0) {
          say(`?UNDEF'D STATEMENT  ERROR IN ${number}`, 'READY.')
          running = null
        }
      } else running.at++
    }
    if (loading) {
      const { name, there } = loading
      loading.time += dt
      const steps = [[.5, `SEARCHING FOR ${name}`], [1.4, there ? `FOUND ${name}` : ''], [1.6, there ? 'LOADING' : '']]
      while (loading.said < steps.length && loading.time > steps[loading.said][0]) say(steps[loading.said++][1])
      if ((due -= dt) < 0) { // what a tape sounds like
        due = .05
        const high = loading.time < 1.4 ? 1200 : luck.pick([1200, 2400, 1800, 900])
        audio.tone(null, .022, .06, high, high, 'square', .1)
      }
      if (loading.time > (there ? 3.6 : 2.4)) {
        loading = null
        say(there ? 'READY.' : '?FILE NOT FOUND  ERROR', there ? 'RUN' : 'READY.')
        if (there) {
          computer.open(all[name]())
          say('READY.')
          return
        }
      }
    }
    for (let row = 0; row < ROWS; row++) { // the border, and the stripes that run over it while a tape is read
      const stripe = loading && loading.time > .5 ? luck.pick([RED, YELLOW, BLUE, CYAN, PINK, GREEN]) : border
      const inside = row > 1 && row < ROWS - 2
      for (let column = 0; column < screen.columns; column++) {
        if (!inside || column < 2 || column >= screen.columns - 2) screen.put(column, row, 0, BLACK, stripe)
        else screen.put(column, row, 0, ink, paper)
      }
    }
    const shown = lines.slice(-(SPACE - 3))
    shown.forEach((line, i) => screen.print(2, 2 + i, line, ink, paper))
    const row = 2 + shown.length
    if (!loading && !running) {
      screen.print(2, row, typed, ink, paper)
      if (time % .9 < .5) screen.print(2 + typed.length, row, '█', ink, paper)
    }
    // what a visitor may want to press
    let column = 2
    let line = ROWS - 4
    for (const words of running ? ['STOP'] : ['LIST', 'RUN', 'SCORES', ...tape]) {
      if (column + words.length > screen.columns - 2) {
        column = 2
        line++
      }
      screen.button(column, line, words, ':' + words, paper === BLACK ? YELLOW : CYAN, paper)
      column += words.length + 1
    }
  }, key(name) {
    if (running) {
      if (name === 'back' || name === ':STOP' || name === 'enter') {
        say('BREAK', 'READY.')
        running = null
        return true
      }
      return
    }
    if (loading || ghost) return
    if (name[0] === ':' && name.length > 1) {
      const words = name.slice(1)
      typed = ''
      ghost = tape.includes(words) ? `LOAD "${words}"` : words
    } else if (name === 'enter') {
      const words = typed
      typed = ''
      order(words)
    } else if (name === 'delete') typed = typed.slice(0, -1)
    else if (name === 'space') typed += ' '
    else if (name.length === 1 && typed.length < 70) typed += name.toUpperCase()
  } }
}

function diary(computer) {
  const log = note(computer.sid + 5, [], 'quarters')
  return textPage([`YEAR ${log.year}`, '', log.text, '', 'THE REST IS PRIVATE. SO WAS THIS.'], {
    title: `DIARY OF ${log.who.toUpperCase()}`,
    speed: 60
  })
}

// The bottom row of letters plays. It remembers the last few notes and plays them back
const SCALE = 'zxcvbnm,'
const NOTES = [60, 62, 64, 65, 67, 69, 71, 72]

function piano(computer) {
  const { audio } = computer
  const played = []
  const lit = NOTES.map(() => 0)
  let back = null
  const play = i => {
    lit[i] = 1
    const pitch = 440 * 2 ** ((NOTES[i] - 69) / 12)
    audio.tone(null, .06, .45, pitch, pitch, 'square', .3)
    audio.tone(null, .03, .6, pitch / 2, pitch / 2, 'triangle', .3)
  }
  return { quiet: true, keys: [...NOTES.map((_, i) => [String(i + 1), String(i + 1)]), ['AGAIN', 'enter']],
    draw(screen, time, dt) {
      screen.middle(2, 'PIANO', BRIGHT)
      screen.middle(4, 'KEYS 1 TO 8, OR Z TO ,', DIM)
      screen.button(8, 25, 'ENTER PLAYS IT AGAIN', 'enter')
      screen.print(2, ROWS - 2, played.slice(-16).map(note => 'CDEFGABC'[note.i]).join(' '), YELLOW)
      NOTES.forEach((_, i) => screen.area(4 + i * 4, 8, 4, 14, String(i + 1)))
      if (back) {
        back.time += dt
        while (back.at < played.length && back.time > played[back.at].time) play(played[back.at++].i)
        if (back.at >= played.length) back = null
      }
      screen.flush()
      const pen = screen.wipe(64, 112, 512, 240)
      NOTES.forEach((_, i) => {
        lit[i] = Math.max(0, lit[i] - dt * 2.4)
        pen.globalAlpha = .3 + lit[i] * .7
        pen.fillRect(68 + i * 64, 116 + lit[i] * 6, 56, 228)
      })
      pen.globalAlpha = 1
      pen.fillStyle = '#000'
      for (const i of [0, 1, 3, 4, 5]) pen.fillRect(108 + i * 64, 116, 40, 130)
    }, key(name) {
    if (name === 'enter' && played.length) {
      const start = played[0].time
      for (const note of played) note.time -= start
      back = { time: -.2, at: 0 }
      return
    }
    const i = /^[1-8]$/.test(name) ? name - 1 : SCALE.indexOf(name)
    if (i < 0 || name.length !== 1) return
    play(i)
    const last = played.at(-1)
    const gap = last ? Math.min(1.2, computer.time - last.at) : 0
    played.push({ i, at: computer.time, time: last ? last.time + gap : 0 })
    if (played.length > 48) played.shift()
  } }
}
