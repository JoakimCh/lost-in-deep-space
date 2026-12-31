// The computers: what stands on the screen, and what one can ask them.
import { luckOf, diceFor } from '../lib/chance.js'
import { lastLogin, note, map, person } from './lore.js'
import { owner, unitList, callUnit, snake, blocks, letters, patients, trends, beds, dump, chart } from './screens.js'
import { specials } from './term.js'
import { line } from '../ship/sections.js'
import { DECKS } from '../ship/core.js'

const luck = luckOf('game')

export function terminal(game, u) {
  const save = game.save
  const audio = game.audio
  const dice = diceFor('terminal', u.sid)
  if (save.ship.power < 5) return game.ui.say('The glass is cold. There is no power for it.')
  audio.clunk(u.worldPos)
  game.freeze()
  game.ui.onKey = () => audio.beep(660 + luck.random() * 200)
  const room = game.world.current
  const bar = v =>
    '['.padEnd(1 + Math.round(v / 5), '#').padEnd(21, '.') + '] ' + String(Math.round(v)).padStart(3) + '%'
  const head = `EREBOS  LIFE SUPPORT NETWORK 4       NODE ${
    (u.sid % 65536).toString(16).toUpperCase().padStart(4, '0')
  }`
  const crew = 4211
  const day = Math.floor(save.hours / 24) + 1
  const status =
    () => [head, '', 'RING MAIN',
      ...['power', 'air', 'water', 'heat'].map(roll =>
        `  ${roll.toUpperCase().padEnd(7)}${bar(save.ship[roll])}  ${
          save.ship[roll] < 12 ? 'FAILING' : save.ship[roll] < 35 ? 'LOW' : 'HOLDING'
        }`
      ), '', 'Service any unit on the ring to restore it.',
      '  power: fuse    air: filter    water: gasket    heat: coil', '',
      `BIOMASS INDEX  ${(311 + (u.sid % 90)).toFixed(0)}% OF DESIGN`,
      `HULL           ${save.hours % 7 < 3 ? 'SEALED' : 'SEALED (EST.)'}`]
  const login = lastLogin(u.sid)
  if (login.includes('ago   user: ----')) save.hints++
  const sys = u.system || 'ship'
  const hue = u.hue || 'green'
  const own = owner(u.sid)
  const sid = u.sid
  const doors = specials(game, u).filter(spot => spot[0] === 'DOORS')
  const look = [['UNITS', () => unitList(game)], ['CALL UNIT', () => callUnit(game)]]
  const diary = ['LOG', () => {
    const log = note(sid + 1 + (game.logN = (game.logN || 0) + 1) % 3, [], room.type)
    return [`ENTRY  YEAR ${log.year}   ${log.who.toUpperCase()}`, '', log.text]
  }]
  const line = `NODE ${(sid % 65536).toString(16).toUpperCase().padStart(4, '0')}`
  const target = {
    own: [[`PERSONAL MACHINE OF ${own}`, 'PLEASE ASK FIRST', '',
      ['You ask. Nobody minds.', `Last game: ${sid % 5 + 2} hours. It says so with some pride.`,
        'The keys are worn blank on the left side.'][sid % 3], '', 'Ready.'], sid % 2
      ? [['SNAKE', () => snake(game, sid)], ['BLOCKS', () => blocks(game, sid)], ['LETTERS', () => letters(sid, own)],
        diary]
      : [[sid % 3 ? 'BLOCKS' : 'SNAKE', () => (sid % 3 ? blocks : snake)(game, sid)], ['LETTERS',
        () => letters(sid, own)], diary]],
    med: [[`MEDIC 11   ${line}`, '', 'NO ONE IS WAITING.', 'THAT IS GOOD NEWS, USUALLY.', '', 'Ready.'], [[
      'WARD LIST',
      () => patients(sid)
    ], ['EXAMINE ME',
      () => ['HOLD STILL.', '', `  HEALTH     ${bar(save.health)}`, `  WARMTH     ${bar(save.warmth)}`,
        `  FED        ${bar(save.food)}`, `  WATERED    ${bar(save.water)}`, `  RESTED     ${bar(save.rest)}`, '',
        save.rest < 35
          ? 'ADVICE: SLEEP.'
          : save.food < 35
          ? 'ADVICE: EAT SOMETHING WARM.'
          : save.water < 35
          ? 'ADVICE: DRINK.'
          : save.warmth < 35
          ? 'ADVICE: A BLANKET.'
          : 'ADVICE: SPEAK TO SOMEONE.']], ['MONITOR', () => trends(game, sid)], diary]],
    grow: [[`GROW/2   PLANT CARE   ${line}`, '', 'ALL BEDS REPORTING.', '', 'Ready.'], [['BEDS', () => beds(sid)],
      ...look, ...doors]],
    dump: [[`MONITOR 0.9   ${line}`, 'NO USERS. 1 USER.', '', '* '], [['MEMORY', () => dump(game, sid)], ['PROGRAM',
      () => dump(game, sid, 1)], ['TRACES', () => trends(game, sid)], ...doors]],
    trend: [[`TREND RECORDER   ${line}`, '', 'PAPER: ENDLESS', 'INK: ENDLESS', '', 'Ready.'], [['RECORD',
      () => trends(game, sid)], ['STATUS', status], ...look, ...doors]],
    chart: [[`WAYFINDER   ${line}`, '', 'WHERE WOULD YOU LIKE TO GO?', '', 'Ready.'], [['VOYAGE',
      () => chart(game, sid)], ['MAP', () => map(room, game.player.pos)], ...specials(game, { ...u, sid: 0 })]]
  }[sys]
  if (target) return game.ui.terminal(target[0], target[1], () => game.resume(), hue)
  game.ui.terminal([head, '', login, '', 'Ready.'], [['STATUS', status], ['UNITS', () => unitList(game)], ['MAP',
    () => map(room, game.player.pos)], ['LOG', () => {
    const log = note(u.sid + 1 + (game.logN = (game.logN || 0) + 1) % 3, [], room.type)
    return [head, '', `ENTRY  YEAR ${log.year}   ${log.who.toUpperCase()}`, '', log.text]
  }], ...specials(game, u), ['CREW',
    () => [head, '', `MANIFEST        ${crew}`, 'DECEASED        3904', 'IN SUSPENSION    306   (NOT VERIFIED)',
      `AWAKE              ${save.hints > 4 ? 2 : 1}`, '', ...(save.hints > 4
        ? ['Second signature: unregistered.', `Last position:    DECK ${(room.cy + 3) % DECKS}`]
        : [`You are listed as: ${person(diceFor('who slept here', save.bed?.[0] | 0)).toUpperCase()}`])]], ['CALL',
    () => {
      save.sent++
      game.replyT = save.sent > 2 && luck.chance(.5) ? 25 + luck.random() * 60 : 0
      return [head, '', 'OPEN CHANNEL, ALL DECKS', '', '> is anyone there', '', save.sent === 5
        ? '< please keep your lamp off by the big windows. it can see the lamp'
        : save.sent > 5 && save.sent % 4 === 0
        ? '< i liked it better when you hummed'
        : 'NO ANSWER.  CARRIER PRESENT.']
    }]], () => game.resume(), hue)
}
