// The ship's own network: a command line. No two nodes have the same programs, and what is missing here may run on
// another one.
import { BLACK, BRIGHT, DIM, TEXT, ROWS, wrap } from './screen.js'
import { hex, SYSTEMS, word, nearest, units, DOING, callUnit, heldDoors, release, broken } from './facts.js'
import { cameras } from './camera.js'
import { note, map, person, lastLogin } from '../game/lore.js'
import { ROOMNAME } from '../ship/plan.js'
import { DECKS } from '../ship/core.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('ship console')
const CREW = 4211

const bar = value => '■'.repeat(Math.round(value / 5)).padEnd(20, '▫')

const COMMANDS = {
  STATUS: ['the four systems', (
    { save, sid }
  ) => ['RING MAIN',
    ...SYSTEMS.map(name =>
      `  ${name.toUpperCase().padEnd(7)}${bar(save.ship[name])} ${String(Math.round(save.ship[name])).padStart(3)}% ${
        word(save.ship[name])
      }`
    ), '', 'SERVICE ANY UNIT ON THE RING TO RESTORE IT:', '  POWER FUSE   AIR FILTER   WATER GASKET   HEAT COIL', '',
    `BIOMASS  ${311 + sid % 90}% OF DESIGN`, `HULL     ${save.hours % 7 < 3 ? 'SEALED' : 'SEALED (EST.)'}`]],
  MAP: ['this section', ({ room, game }) => map(room, game.player.pos)],
  FIND: ['the nearest of each', (
    { room, game }
  ) => ['NEAREST OF EACH, FROM THIS NODE',
    ...nearest(room, game.player.pos).map(([name, way]) => `  ${name.padEnd(10)}${way}`)]],
  FAULTS: ['what is dark, and where', ({ room, game }) => {
    const list = broken(room, game.player.pos)
    return list.length
      ? [`${list.length} PARTS OF THE GRID DO NOT ANSWER. NEAREST:`,
        ...list.slice(0, 6).flatMap(part => [`  ${part.name}  ${part.fault}`, `      ${part.way}`])]
      : ['EVERY BOX AND BOARD ANSWERS. THIS HAS NOT HAPPENED BEFORE.']
  }],
  UNITS: ['robots of this section', ({ room, game }) => {
    const list = units(game, room)
    return ['MAINTENANCE UNITS, THIS SECTION', ...(list.length
      ? list.slice(0, 9).map(home =>
        `  ${home.tag || 'M--'}  ${(home.kind === 'water' ? 'GARDENER' : 'SCRUBBER').padEnd(10)}${
          (ROOMNAME[home.loaded.room.type] || 'STREET').slice(0, 15).padEnd(16)
        }${home.bot ? DOING[home.bot.state] || 'OUT' : 'CHARGING'}`
      )
      : ['  NONE LISTED']), 'WELDERS DO NOT REPORT. THEY WERE NEVER ASKED TO.']
  }],
  CALL: ['a robot, to come out', ({ room, game }) => {
    const unit = callUnit(game, room)
    return unit
      ? [`UNIT ${unit[0]} IS ON ITS WAY OUT OF ${unit[1]}.`, 'IT DOES NOT KNOW WHO CALLED. IT IS GLAD ANYWAY.']
      : ['NO UNIT IS FREE.', 'THEY WORK EVEN WHEN NOBODY LOOKS.']
  }],
  LOG: ['somebody’s words', ({ sid, game, room }) => {
    const log = note(sid + 1 + (game.logN = (game.logN || 0) + 1) % 3, [], room.type)
    return [`ENTRY  YEAR ${log.year}  ${log.who.toUpperCase()}`, log.text]
  }],
  CREW: ['who is aboard', (
    { save, room }
  ) => [`MANIFEST        ${CREW}`, 'DECEASED        3904', 'IN SUSPENSION    306   (NOT VERIFIED)',
    `AWAKE              ${save.hints > 4 ? 2 : 1}`, ...(save.hints > 4
      ? ['SECOND SIGNATURE: UNREGISTERED.', `LAST POSITION: DECK ${(room.cy + 3) % DECKS}`]
      : [`YOU ARE LISTED AS ${person(diceFor('who slept here', save.bed?.[0] | 0)).toUpperCase()}`])]],
  HAIL: ['all decks', ({ save, game }) => {
    save.sent++
    game.replyT = save.sent > 2 && luck.chance(.5) ? 25 + luck.random() * 60 : 0
    return ['OPEN CHANNEL, ALL DECKS', '> is anyone there', save.sent === 5
      ? '< please keep your lamp off by the big windows. it can see the lamp'
      : save.sent > 5 && save.sent % 4 === 0
      ? '< i liked it better when you hummed'
      : 'NO ANSWER.  CARRIER PRESENT.']
  }],
  CAMERA: ['look elsewhere', computer => {
    computer.open(cameras(computer))
    return ['CHANNEL CLOSED.']
  }],
  DOORS: ['what is held shut', ({ room, save, game }) => {
    const held = heldDoors(room, save)
    if (!held.length) return ['ALL BULKHEADS IN THIS SECTION ANSWER.']
    if (save.ship.power < 12) return ['BULKHEAD HELD CLOSED.', 'NOT ENOUGH POWER ON THE RING TO MOVE IT.']
    const { name, number, year } = release(game, held[0])
    return ['BULKHEAD RELEASED.', `  ${name} ${number}, THIS SECTION. CLOSED SINCE YEAR ${year}.`,
      ...(held.length > 1 ? [`${held.length - 1} MORE HELD CLOSED.`] : [])]
  }]
}

// what people type when they are alone with one
const ASIDES = { HELLO: ['HELLO. PLEASE TYPE HELP.'], HI: ['HELLO. PLEASE TYPE HELP.'], WHY: ['NO FAULT CODE ON FILE.'],
  WHO: ['1 USER ON THIS NODE. IT IS YOU.'], THANKS: ['YOU ARE THE FIRST SINCE YEAR 61.'],
  PLEASE: ['THAT WAS NICE. IT CHANGES NOTHING.'], SUDO: ['EVERYBODY HERE IS THE CAPTAIN NOW.'],
  LS: ['THIS IS NOT THAT KIND OF SYSTEM. TYPE HELP.'], DIR: ['THIS IS NOT THAT KIND OF SYSTEM. TYPE HELP.'],
  TIME: ['CLOCK IS SET. NOBODY HAS ASKED FOR IT IN A WHILE.'],
  SING: ['THIS NODE HAS ONE SMALL LOUDSPEAKER AND SOME DIGNITY.'], SLEEP: ['NOT PERMITTED ON DUTY.'],
  HOME: ['YOU ARE IN IT.'] }

export function ship(computer) {
  const { sid, save, room, audio } = computer
  const dice = diceFor('installed', sid)
  const held = heldDoors(room, save).length > 0
  const pool = dice.shuffle(['MAP', 'FIND', 'FAULTS', 'UNITS', 'LOG', 'CREW', 'HAIL', 'CAMERA'])
  const installed = ['STATUS', ...pool.slice(0, 4 + sid % 2), ...(pool.slice(0, 5).includes('UNITS') ? ['CALL'] : []),
    ...(held ? ['DOORS'] : [])]
  const login = lastLogin(sid)
  if (login.includes('ago   user: ----')) save.hints++
  const lines = [] // [words, ink]
  let waiting = []
  let typed = ''
  let ghost = '' // a command he tapped types itself
  let past = []
  let recall = 0
  const say = (...more) => waiting.push(...more)
  say([`EREBOS  LIFE SUPPORT NETWORK 4  NODE ${hex(sid % 65536)}`, BRIGHT], [login, DIM], ['', DIM], [
    'TYPE A COMMAND, OR HELP.',
    TEXT
  ], ['', TEXT])
  const run = words => {
    const name = words.trim().split(' ')[0]
    lines.push([`> ${words}`, BRIGHT])
    if (!name) return
    past.push(words)
    recall = past.length
    if (name === 'HELP' || name === '?') {
      say(['INSTALLED HERE:', TEXT],
        ...installed.map(key => [`  ${key.padEnd(9)}${COMMANDS[key][0].toUpperCase()}`, TEXT]), ['  CLEAR    THE GLASS',
        TEXT], ['  EXIT', TEXT])
    } else if (name === 'EXIT' || name === 'QUIT' || name === 'BYE') return computer.leave()
    else if (name === 'CLEAR' || name === 'CLS') lines.length = 0
    else if (installed.includes(name)) say(...COMMANDS[name][1](computer).map(line => [line, TEXT]))
    else if (COMMANDS[name]) say([`${name} IS NOT INSTALLED ON THIS NODE. ANOTHER ONE MAY HAVE IT.`, DIM])
    else say(...(ASIDES[name] || [`${name.slice(0, 20)}? NOT A COMMAND. TYPE HELP.`]).map(line => [line, DIM]))
    say(['', TEXT])
  }
  let due = 0
  return { types: true, keys: [['HELP', 'help'], ['ENTER', 'enter']], draw(screen, time, dt) {
    const wide = screen.columns - 2
    if (ghost && (due -= dt) < 0) {
      typed += ghost[0]
      ghost = ghost.slice(1)
      due = .035
      computer.click(.7)
      if (!ghost) {
        run(typed)
        typed = ''
      }
    }
    if (waiting.length && (due -= dt) < 0) { // a line at a time, as fast as the wire carries it
      const [words, ink] = waiting.shift()
      for (const line of wrap(words, wide)) lines.push([line, ink])
      due = .012 + words.length * .0009
      if (words && waiting.length % 3 === 0) audio.noise(null, .012, .012, 2600, 4, 'bandpass', .1)
    }
    const space = ROWS - 5
    lines.slice(-space).forEach(([words, ink], i) => screen.print(1, i, words, ink))
    const row = Math.min(lines.length, space)
    if (!waiting.length) {
      screen.print(1, row, `> ${typed}`, BRIGHT)
      if (time % 1 < .55) screen.print(3 + typed.length, row, '█', BRIGHT)
    }
    // what is installed, to tap
    screen.bar(ROWS - 4, DIM, BLACK)
    screen.print(1, ROWS - 4, '─'.repeat(wide), DIM)
    let column = 1
    let line = ROWS - 3
    for (const name of [...installed, 'HELP', 'CLEAR']) {
      if (column + name.length > wide) {
        column = 1
        line++
      }
      screen.button(column, line, name, ':' + name, TEXT)
      column += name.length + 2
    }
  }, key(name) {
    if (ghost || waiting.length > 2) return
    if (name === 'help') name = ':HELP'
    if (name[0] === ':' && name.length > 1) {
      typed = ''
      ghost = name.slice(1)
    } else if (name === 'enter') {
      run(typed)
      typed = ''
    } else if (name === 'delete') {
      typed = typed.slice(0, -1)
    } else if (name === 'up' || name === 'down') {
      recall = Math.max(0, Math.min(past.length, recall + (name === 'up' ? -1 : 1)))
      typed = past[recall] || ''
    } else if (name === 'space') {
      typed += ' '
    } else if (name.length === 1 && typed.length < 34) typed += name.toUpperCase()
  } }
}
