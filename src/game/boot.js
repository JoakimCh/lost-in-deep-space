// A computer that was off. He presses the key and it starts the way such things always have: a page and a half about
// itself, and then a prompt.
// Once started it stays on (save.booted[room] = [use numbers]). One in six gives up the first time and gets through on
// the second try.
import { MATERIAL } from '../ship/geo.js'
import { diceFor, numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('boot')

const DEV = ['ttyS0: serial, 9600 baud, nobody listening', 'fd0: drive empty', 'kbd0: 101 keys, 3 of them stuck',
  'mouse0: not found (did a cat take it?)', 'snd0: one small loudspeaker', 'rtc0: clock is 41 years slow, corrected',
  'lp0: out of paper', 'eth0: link up, 10 Mbit, ring main', 'cam0: looking at a wall',
  'therm0: board at 14 degrees, warming']

const JOBS = {
  ship: ['Life Support Monitor', 'Bulkhead Control'],
  own: ['Letters', 'Games'],
  med: ['Ward List', 'Suspension Monitor'],
  grow: ['Grow Bed Timers', 'Lamp Schedule'],
  dump: ['Memory Watch', 'Node Exchange'],
  trend: ['Trend Recorder', 'Pen Motors'],
  chart: ['Star Catalogue', 'Deck Plans']
}

function bootText(u, days) {
  const dice = diceFor('start-up', u.sid | 0)
  const lines = []
  let time = 0
  const log = (text, distance = dice.between(.002, .09)) => {
    time += distance
    lines.push([`[${time.toFixed(6).padStart(12)}] ${text}`, distance > .2 ? 14 : 2])
  }
  const good = (text, width = 5) => lines.push([`[  OK  ] ${text}`, width])
  const mem = dice.pick([16, 32, 64]) * 1024
  log('erebos 4.2.19-ring (built year 3, gcc on node 0001)', 0)
  log(`Command line: root=/dev/sda1 ro quiet=no node=${(u.sid % 65536).toString(16).padStart(4, '0')}`, 0)
  log('CPU0: 66.6 MHz, 1 core. That is enough.')
  log(`Memory: ${mem - 1188}K/${mem}K available`)
  log('Calibrating delay loop... 33.28 BogoMIPS')
  const dev = DEV.slice()
  for (let i = 0; i < 5; i++) log(dev.splice(dice.whole(0, dev.length - 1), 1)[0])
  log('sda: 540 MB, spinning up', .1)
  log('sda: ready. Bearings noisy', dice.between(1.2, 2.1))
  log('sda1: was not shut down properly, checking', .1)
  const number = dice.whole(900, 4200)
  const bad = dice.whole(1, 9)
  if (u.stuck) {
    log(`sda1: read error, sector ${number}`, .7)
    log(`sda1: read error, sector ${number}`, .7)
    log('Kernel panic: no root file system', .05)
    log('---[ switch it off and on again ]---', 0)
    return { lines, bad: true }
  }
  log(`sda1: ${number} files, ${bad} of them older than the ship. Clean`, .8)
  log('Mounted root. Freeing 212K of memory nobody needs', .06)
  lines.push(['', 2], [`Last boot was ${days + dice.whole(2000, 30000)} days ago.`, 12], ['', 2])
  good('Mounted /home.')
  good('Started System Clock.')
  good('Reached target Ring Main.', 9)
  for (const j of JOBS[u.system] || JOBS.ship) good(`Started ${j}.`, 7)
  lines.push(
    dice.random() < .5
      ? ['[FAILED] Failed to start Mail. 0 of 4211 mailboxes answered.', 14]
      : ['[ WARN ] Users logged in elsewhere: 1', 14]
  )
  good('Reached target Multi-User. Users: 1.', 10)
  return { lines }
}

export class Boots {
  constructor(game) {
    this.game = game
    game.world.listeners.push((event, loaded) => {
      if (event === 'load') {
        for (const number of game.save.booted?.[loaded.id] || []) {
          if (loaded.uses[number]?.dark) this.on(loaded, loaded.uses[number])
        }
      }
    })
  }

  on(loaded, u) {
    u.dark = 0
    game: {
      const frag = loaded.frag
      if (!frag) break game
      const width = 11
      const centerOf = corner =>
        [0, 1, 2].map(i => (frag[corner + 5 + i] + frag[corner + 8 + i]) / 2 + loaded.origin[i])
      let best = -1
      let nearest = .7
      for (let corner = 0; corner < frag.length; corner += width) {
        if (frag[corner] === MATERIAL.SCREEN && !loaded.gone?.has(corner)) {
          const distance = Math.hypot(...centerOf(corner).map((v, i) => v - u.worldPos[i]))
          if (distance < nearest) {
            nearest = distance
            best = corner
          }
        }
      }
      if (best < 0) break game
      const [shape, , firstVertex] = this.game.parts.meshOf(loaded, best)
      const mat = shape.attributes.mat
      for (let index = frag[best + 3] - firstVertex; index < frag[best + 4] - firstVertex; index++)
        mat.array[index * 4 + 3] = u.pic || 1
      mat.touch()
    }
  }

  start(u) {
    const game = this.game
    const save = game.save
    const audio = game.audio
    if (save.ship.power < 5) {
      return game.ui.say('You press the key. The ring main has nothing to give it.')
    }
    u.stuck = numberOf('stuck', u.sid | 0) % 6 === 0 && !u.tried
    u.tried = 1
    const { lines, bad } = bootText(u, Math.floor(save.hours / 24))
    audio.clunk(u.worldPos)
    audio.tone(u.worldPos, .05, 2.6, 90, 420, 'sawtooth', .3, .8)
    after(() => audio.beep(880), 500)
    game.freeze()
    game.ui.boot(lines, u.hue || 'green', () => {
      if (luck.chance(.3)) audio.noise(null, .035, .03, 1900 + luck.random() * 900, 3, 'bandpass', .1)
    }, () => {
      if (bad) return
      this.on(u.room, u)
      ;((save.booted ||= {})[u.room.id] ||= []).push(u.number)
      audio.beep(1175)
      game.terminal(u)
    }, () => game.resume())
  }
}
