// What is on his mind: short aims that come when they are needed. Shown for a few seconds when they come and when they
// are done, afterwards only in the bag.
// save.goals[id] = 1 while it is open. save.done[id] = how many times it has been done. An aim with again comes back
// whenever it is needed.
import { GUNS } from './arms.js'

const low = (key, a) => save => save[key] < a
const full = (key, a) => save => save[key] > a
const ship = key => ({ when: state => state.ship[key] < 22, done: state => state.ship[key] > 34, again: 1 })

const GOALS = {
  weapon: { say: 'Find something to defend yourself with', when: (save, game) => !save.asleep && game.wakingLine > 3,
    done: state => Object.keys(state.rounds || {}).some(value => GUNS[value]) },
  plan: { say: 'Find a section plan to copy', when: state => state.played > 200,
    done: state => Object.keys(state.plans || {}).length > 0 },
  drink: { say: 'Find something to drink', when: low('water', 62), done: full('water', 78), again: 1 },
  eat: { say: 'Find something to eat', when: low('food', 58), done: full('food', 74), again: 1 },
  warm: { say: 'Get warm', when: low('warmth', 34), done: full('warmth', 58), again: 1 },
  sleep: { say: 'Find a bed', when: low('rest', 32), done: full('rest', 70), again: 1 },
  heal: { say: 'Find a med kit', when: low('health', 40), done: full('health', 62), again: 1 },
  toilet: { say: 'Find a toilet', when: state => Math.max(state.pee || 0, state.poo || 0) > 84,
    done: state => Math.max(state.pee || 0, state.poo || 0) < 60, again: 1 },
  clothes: { say: 'Find clean clothes', when: state => state.soil, done: state => !state.soil, again: 1 },
  shakes: { say: 'Find sedatives, drink water, stay warm',
    when: (save, game) => save.drinking?.bad > 0 && save.drinking.time > 7, done: state => !(state.drinking?.bad > 0),
    again: 1 },
  pills: { say: 'Find antibiotics',
    when: state => state.ill && state.ill.kind !== 'venom' && state.ill.sickness > 24 && !state.ill.back,
    done: state => !state.ill || state.ill.cure || state.ill.kind === 'venom', again: 1 },
  venom: { say: 'Find a med kit, for the venom', when: state => state.ill?.kind === 'venom' && state.ill.sickness > 6,
    done: state => state.ill?.kind !== 'venom' || state.ill.cure, again: 1 },
  air: { say: 'Fit a filter in an air scrubber', ...ship('air') },
  power: { say: 'Fit a fuse in a power regulator', ...ship('power') },
  heat: { say: 'Fit a coil in a heat exchanger', ...ship('heat') },
  pipes: { say: 'Fit a gasket in a water pump', ...ship('water') }
}

export class Goals {
  constructor(game) {
    this.game = game
    this.checkWait = 2
  }

  update(dt) {
    if ((this.checkWait -= dt) > 0) return
    this.checkWait = 1
    const game = this.game
    const save = game.save
    const goals = save.goals ||= {}
    const done = save.done ||= {}
    for (const key in GOALS) {
      const goal = GOALS[key]
      if (goals[key]) {
        if (goal.done(save, game)) {
          delete goals[key]
          done[key] = (done[key] || 0) + 1
          game.ui.goal(goal.say, true)
        }
      } else if ((goal.again || !done[key]) && goal.when(save, game)) {
        if (goal.done(save, game)) {
          done[key] = 1
          continue
        }
        goals[key] = 1
        game.ui.goal(goal.say)
        this.checkWait = 3
        return
      }
    }
  }

  get open() {
    return Object.keys(this.game.save.goals || {}).filter(value => GOALS[value]).map(value => GOALS[value].say)
  }
}
