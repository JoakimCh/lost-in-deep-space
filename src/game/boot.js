// A computer that was off. He presses the key and it starts the way such things always have: a page and a half about
// itself, and then a prompt.
// Once started it stays on (save.booted[room] = [use numbers]). One in six gives up the first time and gets through on
// the second try.
import { M } from '../ship/geo.js'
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
  const r = diceFor('start-up', u.sid | 0)
  const L = []
  let t = 0
  const k = (s, d = r.r(.002, .09)) => {
    t += d
    L.push([`[${t.toFixed(6).padStart(12)}] ${s}`, d > .2 ? 14 : 2])
  }
  const ok = (s, w = 5) => L.push([`[  OK  ] ${s}`, w])
  const mem = r.pick([16, 32, 64]) * 1024
  k('erebos 4.2.19-ring (built year 3, gcc on node 0001)', 0)
  k(`Command line: root=/dev/sda1 ro quiet=no node=${(u.sid % 65536).toString(16).padStart(4, '0')}`, 0)
  k('CPU0: 66.6 MHz, 1 core. That is enough.')
  k(`Memory: ${mem - 1188}K/${mem}K available`)
  k('Calibrating delay loop... 33.28 BogoMIPS')
  const D = DEV.slice()
  for (let i = 0; i < 5; i++) k(D.splice(r.i(0, D.length - 1), 1)[0])
  k('sda: 540 MB, spinning up', .1)
  k('sda: ready. Bearings noisy', r.r(1.2, 2.1))
  k('sda1: was not shut down properly, checking', .1)
  const n = r.i(900, 4200)
  const bad = r.i(1, 9)
  if (u.stuck) {
    k(`sda1: read error, sector ${n}`, .7)
    k(`sda1: read error, sector ${n}`, .7)
    k('Kernel panic: no root file system', .05)
    k('---[ switch it off and on again ]---', 0)
    return { L, bad: true }
  }
  k(`sda1: ${n} files, ${bad} of them older than the ship. Clean`, .8)
  k('Mounted root. Freeing 212K of memory nobody needs', .06)
  L.push(['', 2], [`Last boot was ${days + r.i(2000, 30000)} days ago.`, 12], ['', 2])
  ok('Mounted /home.')
  ok('Started System Clock.')
  ok('Reached target Ring Main.', 9)
  for (const j of JOBS[u.sys] || JOBS.ship) ok(`Started ${j}.`, 7)
  L.push(
    r.f() < .5
      ? ['[FAILED] Failed to start Mail. 0 of 4211 mailboxes answered.', 14]
      : ['[ WARN ] Users logged in elsewhere: 1', 14]
  )
  ok('Reached target Multi-User. Users: 1.', 10)
  return { L }
}

export class Boots {
  constructor(game) {
    this.g = game
    game.w.listeners.push((e, d) => {
      if (e === 'load') {
        for (const n of game.save.booted?.[d.id] || []) {
          if (d.uses[n]?.dark) this.on(d, d.uses[n])
        }
      }
    })
  }

  on(d, u) {
    u.dark = 0
    game: {
      const F = d.frag
      if (!F) break game
      const W = 11
      const c = q => [0, 1, 2].map(i => (F[q + 5 + i] + F[q + 8 + i]) / 2 + d.org[i])
      let best = -1
      let m = .7
      for (let q = 0; q < F.length; q += W) {
        if (F[q] === M.SCREEN && !d.gone?.has(q)) {
          const s = Math.hypot(...c(q).map((v, i) => v - u.w[i]))
          if (s < m) {
            m = s
            best = q
          }
        }
      }
      if (best < 0) break game
      const [g, , n0] = this.g.parts.meshOf(d, best)
      const a = g.attributes.mat
      for (let n = F[best + 3] - n0; n < F[best + 4] - n0; n++) a.array[n * 4 + 3] = u.pic || 1
      a.touch()
    }
  }

  start(u) {
    const g = this.g
    const s = g.save
    const A = g.audio
    if (s.ship.power < 5) {
      return g.ui.say('You press the key. The ring main has nothing to give it.')
    }
    u.stuck = numberOf('stuck', u.sid | 0) % 6 === 0 && !u.tried
    u.tried = 1
    const { L, bad } = bootText(u, Math.floor(s.hours / 24))
    A.clunk(u.w)
    A.tone(u.w, .05, 2.6, 90, 420, 'sawtooth', .3, .8)
    after(() => A.beep(880), 500)
    g.freeze()
    g.ui.boot(L, u.hue || 'green', () => {
      if (luck.chance(.3)) A.noise(null, .035, .03, 1900 + luck.f() * 900, 3, 'bandpass', .1)
    }, () => {
      if (bad) return
      this.on(u.room, u)
      ;((s.booted ||= {})[u.room.id] ||= []).push(u.n)
      A.beep(1175)
      g.terminal(u)
    }, () => g.resume())
  }
}
