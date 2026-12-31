// What is on his mind: short aims that come when they are needed. Shown for a few seconds when they come and when they
// are done, afterwards only in the bag.
// save.goals[id] = 1 while it is open. save.done[id] = how many times it has been done. An aim with again comes back
// whenever it is needed.
import { GUNS } from './arms.js'

const low = (k, a) => s => s[k] < a
const full = (k, a) => s => s[k] > a
const ship = k => ({ when: s => s.ship[k] < 22, done: s => s.ship[k] > 34, again: 1 })

const GOALS = {
  weapon: { say: 'Find something to defend yourself with', when: (s, g) => !s.asleep && g.wl > 3,
    done: s => Object.keys(s.mag || {}).some(k => GUNS[k]) },
  plan: { say: 'Find a section plan to copy', when: s => s.played > 200,
    done: s => Object.keys(s.plans || {}).length > 0 },
  drink: { say: 'Find something to drink', when: low('water', 62), done: full('water', 78), again: 1 },
  eat: { say: 'Find something to eat', when: low('food', 58), done: full('food', 74), again: 1 },
  warm: { say: 'Get warm', when: low('warmth', 34), done: full('warmth', 58), again: 1 },
  sleep: { say: 'Find a bed', when: low('rest', 32), done: full('rest', 70), again: 1 },
  heal: { say: 'Find a med kit', when: low('health', 40), done: full('health', 62), again: 1 },
  toilet: { say: 'Find a toilet', when: s => Math.max(s.pee || 0, s.poo || 0) > 84,
    done: s => Math.max(s.pee || 0, s.poo || 0) < 60, again: 1 },
  clothes: { say: 'Find clean clothes', when: s => s.soil, done: s => !s.soil, again: 1 },
  shakes: { say: 'Find sedatives, drink water, stay warm', when: (s, g) => s.dr?.bad > 0 && s.dr.t > 7,
    done: s => !(s.dr?.bad > 0), again: 1 },
  pills: { say: 'Find antibiotics', when: s => s.ill && s.ill.k !== 'venom' && s.ill.v > 24 && !s.ill.back,
    done: s => !s.ill || s.ill.cure || s.ill.k === 'venom', again: 1 },
  venom: { say: 'Find a med kit, for the venom', when: s => s.ill?.k === 'venom' && s.ill.v > 6,
    done: s => s.ill?.k !== 'venom' || s.ill.cure, again: 1 },
  air: { say: 'Fit a filter in an air scrubber', ...ship('air') },
  power: { say: 'Fit a fuse in a power regulator', ...ship('power') },
  heat: { say: 'Fit a coil in a heat exchanger', ...ship('heat') },
  pipes: { say: 'Fit a gasket in a water pump', ...ship('water') }
}

export class Goals {
  constructor(game) {
    this.g = game
    this.T = 2
  }

  update(dt) {
    if ((this.T -= dt) > 0) return
    this.T = 1
    const g = this.g
    const s = g.save
    const S = s.goals ||= {}
    const D = s.done ||= {}
    for (const k in GOALS) {
      const G = GOALS[k]
      if (S[k]) {
        if (G.done(s, g)) {
          delete S[k]
          D[k] = (D[k] || 0) + 1
          g.ui.goal(G.say, true)
        }
      } else if ((G.again || !D[k]) && G.when(s, g)) {
        if (G.done(s, g)) {
          D[k] = 1
          continue
        }
        S[k] = 1
        g.ui.goal(G.say)
        this.T = 3
        return
      }
    }
  }

  get open() {
    return Object.keys(this.g.save.goals || {}).filter(k => GOALS[k]).map(k => GOALS[k].say)
  }
}
