// Sitting down at one of the ship's computers. Which system it runs comes from where it stands (sysOf in
// ship/screens.js); each has a file of its own here:
//   ship    a command line             ring    the desk that keeps power, air, water and heat in balance
//   own     a home computer            med     a doctor that asks questions
//   grow    beds of plants             dump    the machine's own memory, and a lock
//   trend   an oscilloscope            chart   pages with numbers, for everybody
//   desk    an office: cards, paper    books   the catalogue of a library
import { Computer } from './computer.js'
import { ship } from './ship.js'
import { ring } from './ring.js'
import { home } from './home.js'
import { medic } from './medic.js'
import { grow } from './grow.js'
import { monitor } from './monitor.js'
import { scope } from './scope.js'
import { wayfinder } from './wayfinder.js'
import { desk } from './desk.js'
import { catalogue } from './books.js'
import { startLines, textStart, testCard, beam, blink } from './startup.js'

const SYSTEMS = { ship, ring, own: home, med: medic, grow, dump: monitor, trend: scope, chart: wayfinder, desk,
  books: catalogue }
const LARGE = { wide: 16, fat: true } // 40 letters to a line instead of 53
const LOOKS = { own: LARGE, chart: LARGE, trend: LARGE }

// starting: it was dark, and he has just pressed the key. begun: called when it has got through
export function useComputer(game, use, { starting, begun } = {}) {
  const system = SYSTEMS[use.system] ? use.system : 'ship'
  game.computer?.leave()
  game.freeze()
  game.audio.clunk(use.worldPos)
  const computer = new Computer(game, { ...use, system, hue: use.hue || 'green' }, LOOKS[system] || {}, () => {
    game.ui.crt = game.ui.crtClose = null
    game.computer = null
    game.resume()
  })
  game.computer = computer
  game.ui.crt = computer.element
  game.ui.crtClose = () => computer.leave()
  const go = () => {
    begun?.()
    computer.swap(SYSTEMS[system](computer))
  }
  if (!starting) computer.open(blink(go))
  else if (system === 'chart') computer.open(testCard(computer, go))
  else if (system === 'trend') computer.open(beam(computer, go))
  else if (system === 'own') computer.open(blink(go, 'MEMORY TEST'))
  else computer.open(textStart(computer, startLines({ ...use, system }, Math.floor(game.save.hours / 24)), go))
  return computer
}
