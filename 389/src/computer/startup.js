// What a machine shows while it starts: each kind in its own way. A dark one that he switches on tells a page and a half
// about itself; one that is running already only blinks.
import { BLACK, BRIGHT, DIM, TEXT, ROWS } from './screen.js'
import { hex } from './facts.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('boot')
const DEVICES = ['ttyS0: serial, 9600 baud, nobody listening', 'fd0: drive empty', 'kbd0: 101 keys, 3 of them stuck',
  'mouse0: not found (did a cat take it?)', 'snd0: one small loudspeaker', 'rtc0: 41 years slow, corrected',
  'lp0: out of paper', 'eth0: link up, 10 Mbit, ring main', 'cam0: looking at a wall', 'therm0: 14 degrees, warming']
const JOBS = { ship: ['Life Support Monitor', 'Bulkhead Control'], ring: ['Ring Supervisor', 'Tank Gauges'],
  dump: ['Memory Watch', 'Node Exchange'], desk: ['Card File', 'Coffee Timer'],
  books: ['Card Catalogue', 'Overdue Notices'] }

// [words, how many sixtieths of a second it waits after them]
export function startLines({ sid, system, stuck }, days) {
  const dice = diceFor('start-up', sid | 0)
  const lines = []
  let time = 0
  const log = (words, takes = dice.between(.002, .09)) => {
    time += takes
    lines.push([`[${time.toFixed(4).padStart(8)}] ${words}`, takes > .2 ? 14 : 2])
  }
  const good = (words, wait = 5) => lines.push([`[  OK  ] ${words}`, wait])
  const memory = dice.pick([16, 32, 64]) * 1024
  if (system === 'med') {
    lines.push(['MEDIC 11', 20], ['', 5])
    for (const part of ['EYES', 'EARS', 'THERMOMETER', 'PATIENCE', 'BEDSIDE MANNER']) {
      lines.push([`${part.padEnd(20, '.')} ${part === 'EARS' && sid % 3 === 0 ? 'ONE' : 'GOOD'}`, 14])
    }
    lines.push(['', 4], ['LAST PATIENT: LONG AGO. RECOVERED.', 30])
    return { lines }
  }
  if (system === 'grow') {
    lines.push(['GROW/2', 16], ['', 4])
    for (let i = 1; i < 13; i++)
      lines.push([`BED ${String(i).padStart(2)}  ${dice.pick(['ROOTS', 'ROOTS', 'SOMETHING'])} FOUND`, 5])
    lines.push(['GOOD MORNING, EVERYBODY.', 34])
    return { lines }
  }
  log('erebos 4.2.19-ring (built year 3)', 0)
  log(`root=/dev/sda1 node=${hex(sid % 65536).toLowerCase()}`, 0)
  log('CPU0: 66.6 MHz, 1 core. That is enough.')
  log(`Memory: ${memory - 1188}K/${memory}K available`)
  const devices = DEVICES.slice()
  for (let i = 0; i < 5; i++) log(devices.splice(dice.whole(0, devices.length - 1), 1)[0])
  log('sda: 540 MB, spinning up', .1)
  log('sda: ready. Bearings noisy', dice.between(1.2, 2.1))
  log('sda1: not shut down properly, checking', .1)
  const number = dice.whole(900, 4200)
  if (stuck) {
    log(`sda1: read error, sector ${number}`, .7)
    log(`sda1: read error, sector ${number}`, .7)
    log('Kernel panic: no root file system', .05)
    log('---[ switch it off and on again ]---', 0)
    return { lines, bad: true }
  }
  log(`sda1: ${number} files, ${dice.whole(1, 9)} older than the ship`, .8)
  lines.push(['', 2], [`Last boot was ${days + dice.whole(2000, 30000)} days ago.`, 12], ['', 2])
  good('Started System Clock.')
  good('Reached target Ring Main.', 9)
  for (const job of JOBS[system] || JOBS.ship) good(`Started ${job}.`, 7)
  lines.push(dice.random() < .5
    ? ['[FAILED] Mail. 0 of 4211 mailboxes answered.', 14]
    : ['[ WARN ] Users logged in elsewhere: 1', 14])
  good('Reached target Multi-User. Users: 1.', 10)
  return { lines }
}

// the lines one after the other. Enter or a tap hurries them on
export function textStart(computer, { lines, bad }, then) {
  let shown = 0
  let wait = 20
  let fast = false
  return { quiet: true, keys: [['HURRY', 'enter']], draw(screen, time, dt) {
    wait -= dt * 60 * (fast ? 10 : 1)
    while (wait <= 0 && shown < lines.length) {
      wait += lines[shown++][1] * 2
      if (luck.chance(.3)) computer.audio.noise(null, .035, .03, 1900 + luck.random() * 900, 3, 'bandpass', .1)
    }
    const visible = lines.slice(0, shown).slice(-(ROWS - 2))
    visible.forEach(([words], i) => screen.print(1, 1 + i, words, words.startsWith('[FAILED') ? BRIGHT : TEXT))
    if (time % .6 < .35) screen.print(1, 1 + visible.length, '█', BRIGHT)
    if (shown === lines.length && wait <= 0 && !bad) then()
    screen.area(0, 0, screen.columns, ROWS, 'enter')
  }, key(name) {
    if (name === 'enter' || name === 'space') fast = true
  } }
}

// A test card, for the information screens
export const testCard = (computer, then) => ({ quiet: true, keys: [['HURRY', 'enter']], draw(screen, time) {
  if (time > 2.6) return then()
  screen.middle(27, `SHIPTEXT  NODE ${hex(computer.sid % 65536)}`, BRIGHT)
  screen.flush()
  const pen = screen.wipe(32, 32, 576, 384)
  for (let i = 0; i < 8; i++) {
    pen.fillStyle = screen.inks[[7, 6, 5, 4, 3, 2, 1, 0][i]]
    pen.fillRect(32 + i * 72, 32, 72, 250)
  }
  for (let i = 0; i < 12; i++) {
    pen.fillStyle = `hsl(0 0% ${i * 9}%)`
    pen.fillRect(32 + i * 48, 290, 48, 60)
  }
  pen.strokeStyle = '#fff'
  pen.lineWidth = 4
  pen.beginPath()
  pen.arc(320, 224, 186, 0, 7)
  pen.stroke()
  screen.area(0, 0, screen.columns, ROWS, 'enter')
}, key: () => then() })

// One dot, that grows into a line and then into a ring: a beam that finds its feet
export const beam = (computer, then) => ({ quiet: true, draw(screen, time) {
  if (time > 2.4) return then()
  screen.flush()
  const pen = screen.wipe()
  const grown = Math.min(1, Math.max(0, time - .5))
  const round = Math.min(1, Math.max(0, time - 1.3))
  pen.lineWidth = 3
  pen.beginPath()
  for (let i = 0; i <= 90; i++) {
    const turn = i / 90 * 6.2832
    pen.lineTo(320 + Math.cos(turn) * 200 * grown, 240 + Math.sin(turn) * 200 * grown * round)
  }
  pen.stroke()
  pen.beginPath()
  pen.arc(320, 240, 4, 0, 7)
  pen.fill()
}, key: () => then() })

export const blink = (then, words = '') => ({ quiet: true, draw(screen, time) {
  if (time > .45) return then()
  screen.bar(0, BLACK, BLACK)
  if (time > .2) screen.print(1, 1, words, DIM)
}, key: () => then() })
