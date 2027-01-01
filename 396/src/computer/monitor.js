// A machine's own memory, laid open: rows of figures he can walk through. Now and then somebody has left words in it.
// One stretch of it is locked; the lock says how warm he is, and behind it lies the plan of the section or a note.
import { BLACK, BRIGHT, DIM, TEXT } from './screen.js'
import { hex, sectionOf } from './facts.js'
import { textPage, foot } from './pages.js'
import { sectionName } from '../ship/plan.js'
import { note } from '../game/lore.js'
import { diceFor, chanceOf } from '../lib/chance.js'

const BYTES = 8
const SHOWN = 20
const SAYINGS = ['ARE YOU AWAKE   ', 'STILL COUNTING  ', 'NOBODY READS    ', 'LEFT THE LAMP ON', 'HE IS SLOWER NOW',
  'ONE MORE WINTER ', 'GOOD MORNING    ', 'IDA WAS HERE    ', 'WASH THE CUPS   ']
const ORDERS = ['MOV', 'ADD', 'SUB', 'JNZ', 'JMP', 'CMP', 'LDA', 'STA', 'CALL', 'RET', 'NOP', 'XOR']
const NAMES = ['wait', 'tend', 'count', 'breathe', 'keep_warm', 'listen', 'still_here']
const ASIDES = ['; do not touch', '; why does this work', '; T. says it is fine', '; ask Ida', '; 88,412 left',
  '; it asked me to']

// sixteen bytes that are always the same at the same place
function bytesAt(sid, address) {
  const dice = diceFor('memory', sid, address >> 4)
  if (dice.random() < .06) return [...dice.pick(SAYINGS)].map(letter => letter.charCodeAt(0))
  const empty = dice.random() < .18
  return Array.from({ length: 16 }, () => empty || dice.random() < .25 ? 0 : dice.whole(0, 255))
}

function orderAt(sid, address) {
  const dice = diceFor('orders', sid, address)
  if (dice.random() < .1) return [`${dice.pick(NAMES)}:`, '']
  const order = dice.pick(ORDERS)
  const place = () => dice.random() < .5 ? `R${dice.whole(0, 7)}` : `#${hex(dice.whole(0, 255), 2)}`
  const rest = order === 'RET' || order === 'NOP' ? '' : order[0] === 'J' || order === 'CALL'
    ? dice.pick(NAMES)
    : `R${dice.whole(0, 7)}, ${place()}`
  return [`  ${order.padEnd(6)}${rest}`, dice.random() < .08 ? dice.pick(ASIDES) : '']
}

export function monitor(computer) {
  const { sid, save, audio } = computer
  const start = diceFor('typed', sid).whole(0, 3000) * 16
  let address = start
  let orders = false
  let runs = false
  let due = 0
  let changed = new Map() // what he has written over
  const open = (save.cracked ||= {})[sid]
  const byteAt = place => changed.get(place) ?? bytesAt(sid, place & ~15)[place & 15]
  return {
    keys: [['▲', 'up'], ['▼', 'down'], ['◄', 'left'], ['►', 'right'], ['+', '+'], ['CODE', 'c'], ['RUN', 'r'], ['LOCK',
      'l']],
    draw(screen, time, dt) {
      if (runs && (due -= dt) < 0) {
        due = .09
        address = address + 1 & 0xffff
        if (address % 7 === 0) audio.noise(null, .014, .012, 2200, 4, 'bandpass', .1)
      }
      screen.bar(0, BLACK, TEXT)
      screen.print(1, 0, `MONITOR 0.9   NODE ${hex(sid % 65536)}   NO USERS. 1 USER.`, BLACK, TEXT)
      if (orders) {
        for (let i = 0; i < SHOWN; i++) {
          const here = address + i - 6 & 0xffff
          const [order, aside] = orderAt(sid, here)
          const on = i === 6
          if (on) screen.bar(2 + i, BLACK, BRIGHT)
          screen.print(1, 2 + i, hex(here), on ? BLACK : DIM, on ? BRIGHT : BLACK)
          screen.print(8, 2 + i, order, on ? BLACK : TEXT, on ? BRIGHT : BLACK)
          screen.print(30, 2 + i, aside, on ? BLACK : DIM, on ? BRIGHT : BLACK)
        }
      } else {
        const top = (Math.floor(address / BYTES) - 8) * BYTES
        for (let i = 0; i < SHOWN; i++) {
          const from = top + i * BYTES & 0xffff
          screen.print(1, 2 + i, hex(from), DIM)
          for (let j = 0; j < BYTES; j++) {
            const place = from + j & 0xffff
            const value = byteAt(place)
            const on = place === address
            const ink = changed.has(place) ? BRIGHT : value ? TEXT : DIM
            screen.print(7 + j * 3 + (j > 3 ? 1 : 0), 2 + i, hex(value, 2), on ? BLACK : ink, on ? BRIGHT : BLACK)
            screen.print(35 + j, 2 + i, value > 32 && value < 127 ? String.fromCharCode(value) : '·',
              on ? BLACK : value > 32 && value < 127 ? BRIGHT : DIM, on ? BRIGHT : BLACK)
            screen.area(7 + j * 3, 2 + i, 2, 1, '@' + place)
          }
        }
      }
      screen.print(1, 23, '─'.repeat(screen.columns - 2), DIM)
      screen.button(1, 24, 'ARROWS WALK   + - WRITE', '+', DIM)
      screen.button(28, 24, orders ? 'C  FIGURES' : 'C  CODE', 'c')
      screen.button(40, 24, runs ? 'R  HOLD' : 'R  RUN', 'r')
      screen.button(1, 26, open || save.cracked[sid] ? ' L  THE OPEN FILE ' : ' L  A LOCKED FILE ', 'l', BLACK, TEXT)
      if (runs && time % .6 < .3) screen.right(screen.columns - 1, 26, 'RUNNING', BRIGHT)
      foot(screen, 'ESC  LEAVE IT ALONE')
    },
    key(name) {
      const step = { up: -BYTES, down: BYTES, left: -1, right: 1 }[name]
      if (step) address = address + (orders ? Math.sign(step) : step) & 0xffff
      if (name[0] === '@') address = +name.slice(1)
      if (name === '+' || name === '-' || name === '=') {
        changed.set(address, byteAt(address) + (name === '-' ? 255 : 1) & 255)
        if (changed.size === 64) changed = new Map() // somebody puts it back
      }
      if (name === 'c') orders = !orders
      if (name === 'r') runs = !runs
      if (name === 'l') computer.open(save.cracked[sid] ? opened(computer) : lock(computer))
    }
  }
}

// Four signs out of six. After each try it says how many are right, and how many are right in the wrong place
const SIGNS = '♥♪█▲●○'
const TRIES = 8

function lock(computer) {
  const { sid, save, audio, room } = computer
  const dice = diceFor('lock', sid, save.locked = (save.locked || 0) + 1)
  const secret = Array.from({ length: 4 }, () => dice.whole(0, 5))
  const tries = []
  let now = [0, 1, 2, 3]
  let at = 0
  let end = ''
  const judge = () => {
    const right = now.filter((sign, i) => sign === secret[i]).length
    const same = [0, 1, 2, 3, 4, 5].reduce(
      (sum, sign) => sum + Math.min(now.filter(one => one === sign).length, secret.filter(one => one === sign).length),
      0
    )
    tries.push([[...now], right, same - right])
    if (right === 4) {
      end = 'open'
      save.cracked[sid] = 1
      if (chanceOf('locked file', sid) < .5) save.plans[sectionOf(room).join()] = 1
      audio.beep(990)
      audio.tone(null, .05, .3, 1320, 1320, 'square', .3, .01, .1)
    } else if (tries.length === TRIES) {
      end = 'shut'
      audio.beep(180)
    } else audio.beep(520)
  }
  return { keys: () =>
    end
      ? [['GO ON', 'enter']]
      : [['◄', 'left'], ['▲', 'up'], ['▼', 'down'], ['►', 'right'], ['TRY', 'enter']], draw(screen, time) {
    screen.bar(0, BLACK, TEXT)
    screen.print(1, 0, 'A LOCKED FILE', BLACK, TEXT)
    screen.print(3, 2, 'FOUR SIGNS. IT TELLS YOU HOW WARM YOU ARE:', DIM)
    screen.print(3, 3, '● RIGHT   ○ RIGHT, BUT ELSEWHERE', DIM)
    for (let i = 0; i < TRIES; i++) {
      const row = 5 + i * 2
      screen.print(3, row, String(i + 1), DIM)
      const [signs, right, near] = tries[i] || []
      const here = i === tries.length && !end
      const shown = signs || (here ? now : null)
      for (let j = 0; j < 4; j++) {
        const on = here && j === at
        screen.button(8 + j * 4, row, ` ${shown ? SIGNS[shown[j]] : '·'} `, here ? '#' + j : '',
          on ? BLACK : shown ? BRIGHT : DIM, on ? BRIGHT : BLACK)
      }
      if (signs) screen.print(28, row, '●'.repeat(right) + '○'.repeat(near) + '·'.repeat(4 - right - near), BRIGHT)
    }
    if (end === 'open') screen.button(3, 23, ' IT OPENS. ENTER READS IT ', 'enter', BLACK, BRIGHT)
    else if (end) {
      screen.print(3, 22, `IT WAS ${secret.map(sign => SIGNS[sign]).join(' ')}   IT CHANGES EVERY TIME.`, BRIGHT)
      screen.button(3, 24, ' ENTER  AGAIN ', 'enter', BLACK, TEXT)
    } else if (time % 1 < .6) screen.print(3, 23, 'UP AND DOWN CHANGE A SIGN, ENTER TRIES', TEXT)
    foot(screen)
  }, key(name) {
    if (end)
      return (name === 'enter' || name === 'space') && computer.swap(end === 'open' ? opened(computer) : lock(computer))
    if (name === 'left') at = (at + 3) % 4
    if (name === 'right') at = (at + 1) % 4
    if (name === 'up') now[at] = (now[at] + 1) % 6
    if (name === 'down') now[at] = (now[at] + 5) % 6
    if (name[0] === '#') {
      if (at === +name[1]) now[at] = (now[at] + 1) % 6
      at = +name[1]
    }
    if (name === 'enter') judge()
  } }
}

function opened(computer) {
  const { sid, save, room } = computer
  const section = sectionOf(room)
  if (save.plans[section.join()] && chanceOf('locked file', sid) < .5) {
    return textPage([`PLAN OF ${sectionName(...section).toUpperCase()}, AS BUILT.`, '',
      'IT IS ON YOUR MAP NOW. THE NAMES YOU WILL HAVE TO FIND OUT YOURSELF.'], { title: 'SECTION.PLN', speed: 60 })
  }
  const log = note(sid + 77, save.read || [], room.type)
  return textPage([`YEAR ${log.year}. ${log.who.toUpperCase()}.`, '', log.text, '',
    'THE LOCK WAS PROBABLY FOR A SISTER.'], { title: 'PRIVATE.TXT', speed: 60 })
}
