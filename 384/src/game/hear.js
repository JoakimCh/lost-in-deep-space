import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('far sounds')
// Useful things can be heard before they are seen. Sound walks through the loaded rooms, door by door, so what reaches
// him comes from the doorway he would
// have to take, fainter with every step of the way and duller through every closed door.
const FAR = 30

// every: seconds between sounds. act(audio, pos, volume): volume is what is left of it. All of it stays under the
// ship's own creaks.
const VOICE = {
  power: { every: 2.1, act: (audio, pos, v) => {
    audio.tone(pos, .3 * v, 1.5, 100, 98, 'triangle', .5, .5)
    audio.tone(pos, .1 * v, 1.4, 200, 197, 'sawtooth', .4, .5)
  } },
  air: { every: 4.6, act: (audio, pos, v) => {
    audio.noise(pos, .3 * v, 1.9, 520, .7, 'bandpass', .7, .8, 900)
    after(() => audio.noise(pos, .22 * v, 1.8, 820, .7, 'bandpass', .7, .5, 380), 2100)
  } },
  pump: { every: 2.7, act: (audio, pos, v) => {
    audio.tone(pos, .38 * v, .42, 74, 52, 'sine', .7, .03)
    after(() => {
      audio.tone(pos, .2 * v, .2, 210, 420, 'sine', .8, .02)
      audio.noise(pos, .14 * v, .4, 480, 1.4, 'lowpass', .7, .05, 260)
    }, 620)
  } },
  heat: { every: 3.4, act: (audio, pos, v) => {
    for (let i = 0; i < 3; i++) {
      after(() => audio.tone(pos, .22 * v, .14, 1500 + i * 210, 1380 + i * 190, 'triangle', .9, .001),
        i * (240 + luck.random() * 420))
    }
    audio.noise(pos, .1 * v, 1.6, 2600, .6, 'bandpass', .5, .5)
  } },
  tap: { every: 1.9, act: (audio, pos, v) => {
    const pitch = 1050 + luck.random() * 240
    audio.tone(pos, .28 * v, .1, pitch, pitch * 1.8, 'sine', 1, .002)
  } },
  sump: { every: 5.2, act: (audio, pos, v) => {
    audio.noise(pos, .3 * v, 1.2, 300, 1, 'lowpass', .8, .3, 170)
    for (let i = 0; i < 3; i++) {
      after(() => audio.tone(pos, .2 * v, .15, 150 + i * 30, 330 + i * 40, 'sine', .8, .02), 500 + i * 210)
    }
  } },
  relay: { every: 5.8, act: (audio, pos, v) => {
    audio.tone(pos, .1 * v, .5, 100, 100, 'sawtooth', .3, .01)
    audio.noise(pos, .2 * v, .05, 3400, 2)
  } },
  terminal: { every: 26, act: (audio, pos, v) => {
    audio.tone(pos, .1 * v, .1, 880, 880, 'square', .5, .004)
    audio.tone(pos, .1 * v, .14, 1175, 1175, 'square', .5, .004, .16)
  } },
  radio: { every: 7.5, act: (audio, pos, v) => {
    audio.noise(pos, .2 * v, 1.7, 2300, 1.2, 'bandpass', .3, .3, 1700)
    audio.tone(pos, .05 * v, .8, 700, 930, 'sine', .3, .2, .4)
  } },
  tram: { every: 11, act: (audio, pos, v) => {
    audio.noise(pos, .34 * v, 1.3, 2900, .6, 'bandpass', .7, .03, 900)
    after(() => audio.tone(pos, .16 * v, .3, 120, 84, 'triangle', .8), 1500)
  } },
  lift: { every: 13, act: (audio, pos, v) => {
    audio.noise(pos, .3 * v, .07, 1500, 1.2)
    audio.tone(pos, .15 * v, 2.6, 58, 61, 'sawtooth', .7, .9)
  } }
}

const kind = use =>
  use.type === 'machine'
    ? use.kind === 'water' ? 'pump' : use.kind
    : use.type === 'water'
    ? 'tap'
    : VOICE[use.type]
    ? use.type
    : null

export class Ears {
  constructor(game) {
    this.game = game
    this.time = 0
    this.due = new Map()
    this.list = []
  }

  // Shortest way from him to every loaded room, through the middle of each opening on the way.
  spread() {
    const { world, player } = this.game
    const pos = player.pos
    const out = []
    if (!world.current) return out
    const ways = new Map()
    const reach = new Map([[world.current.id, { distance: 0, volume: 1, pos, via: null }]])
    const open = [world.current.id]
    const done = new Set()
    for (const door of world.doors.values()) {
      if ((door.kind !== 'pane' || door.out) && door.roomA && door.roomB && door.roomA !== door.roomB) {
        for (const [from, to] of [[door.roomA, door.roomB], [door.roomB, door.roomA]]) {
          if (!ways.has(from.id)) ways.set(from.id, [])
          ways.get(from.id).push([to.id, door])
        }
      }
    }
    while (open.length) {
      let doorway = 0
      for (let i = 1; i < open.length; i++) {
        if (reach.get(open[i]).distance < reach.get(open[doorway]).distance) doorway = i
      }
      const id = open.splice(doorway, 1)[0]
      const node = reach.get(id)
      if (done.has(id)) continue
      done.add(id)
      const room = world.rooms.get(id)
      if (room) {
        for (const use of room.uses) {
          const query = kind(use)
          if (!query) continue
          const distance = node.distance +
            Math.hypot(use.worldPos[0] - node.pos[0], use.worldPos[1] - node.pos[1], use.worldPos[2] - node.pos[2])
          if (distance < FAR)
            out.push({ key: id + ':' + use.number, kind: query, distance, volume: node.volume, use, via: node.via })
        }
      }
      for (const [to, way] of ways.get(id) || []) {
        if (done.has(to)) continue
        const pos = [way.pos[0], way.pos[1] + 1.2, way.pos[2]]
        const distance = node.distance + Math.hypot(pos[0] - node.pos[0], pos[1] - node.pos[1], pos[2] - node.pos[2])
        const was = reach.get(to)
        if (distance < FAR && (!was || distance < was.distance)) {
          reach.set(to, { distance, volume: node.volume * (way.leaf && way.opening < .4 ? .5 : .92), pos,
            via: node.via || pos })
          open.push(to)
        }
      }
    }
    // the nearest of each kind
    this.reach = reach
    const best = new Map()
    for (const sound of out.sort((a, b) => a.distance - b.distance)) {
      if (!best.has(sound.kind)) best.set(sound.kind, sound)
    }
    return [...best.values()].slice(0, 5)
  }

  update(dt, quiet) {
    const game = this.game
    const audio = game.audio
    if (!audio.on || quiet) return
    this.time += dt
    if (this.time - (this.at ?? -9) > .7) {
      this.at = this.time
      this.list = this.spread()
    }
    for (const sound of this.list) {
      const voice = VOICE[sound.kind]
      const due = this.due.get(sound.key)
      if (due === undefined || due < this.time - 3) {
        this.due.set(sound.key, this.time + luck.random() * voice.every)
        continue
      }
      if (due > this.time) continue
      this.due.set(sound.key, this.time + voice.every * (.88 + luck.random() * .24))
      const pos = game.player.pos
      const via = sound.via || sound.use.worldPos
      const dx = via[0] - pos[0]
      const dy = via[1] - pos[1]
      const dz = via[2] - pos[2]
      const distance = Math.hypot(dx, dy, dz) || 1
      const nearness = sound.via ? Math.max(sound.distance, 1) / distance : 1
      const fade = Math.min(1, (FAR - sound.distance) / 10)
      const sick = sound.use.type === 'machine' && game.save.ship[{ pump: 'water' }[sound.kind] || sound.kind] < 15
        ? .45
        : 1
      // one at a time
      voice.act(audio, [pos[0] + dx * nearness, pos[1] + dy * nearness, pos[2] + dz * nearness, 1],
        sound.volume * fade * sick * (sound.distance < 4 ? .55 : 1))
      break
    }
    if (this.due.size > 200) this.due.clear()
  }
}
