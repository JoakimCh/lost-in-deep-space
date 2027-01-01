// A computer that was off. He presses the key and it starts (what it shows then: src/computer/startup.js).
// Once started it stays on (save.booted[room] = [use numbers]). One in six gives up the first time and gets through on
// the second try.
import { MATERIAL } from '../ship/geo.js'
import { numberOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { useComputer } from '../computer/index.js'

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
    // the simple ones always start; one in six of the others gives up the first time
    u.stuck = !['own', 'chart', 'trend', 'med', 'grow'].includes(u.system) && numberOf('stuck', u.sid | 0) % 6 === 0 &&
      !u.tried
    u.tried = 1
    audio.tone(u.worldPos, .05, 2.6, 90, 420, 'sawtooth', .3, .8)
    after(() => audio.beep(880), 500)
    useComputer(game, u, { starting: true, begun: () => {
      this.on(u.room, u)
      ;((save.booted ||= {})[u.room.id] ||= []).push(u.number)
      audio.beep(1175)
    } })
  }
}
