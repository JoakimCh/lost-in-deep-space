import { luckOf } from '../lib/chance.js'

const luck = luckOf('dreams')

// What he dreams. Put together from where he has been; each dream comes once. Weather, rooms, people without faces.
// Never a word about why he was left.
const DREAMS = [
  [state => state.felt.pool,
    'You dreamed that the water went on past the end of the pool, and that there was a beach there, with nobody on it but the lifeguard.'],
  [state => state.felt.look_aquarium,
    'You dreamed that you were the one behind the glass. They were very patient with you.'],
  [state => state.felt.ball,
    'You dreamed of a red ball. You threw it, and you caught it, and it took you a long time to notice what was odd about that.'],
  [state => state.felt.tracks, 'You dreamed of small wet feet running down a corridor, and a voice calling: walk!'],
  [state => state.books?.length > 3, 'You dreamed of a shelf with one gap in it. You were the right width.'],
  [state => state.books?.length > 12, 'You dreamed in somebody else’s sentences. The spelling was better than yours.'],
  [state => state.felt.ran > 150, 'You dreamed that you ran, and that the ship ran beside you like a dog.'],
  [state => state.felt.bag > 11, 'You dreamed you were boxing with the dark. It was quite friendly about it.'],
  [state => state.felt.flush, 'You dreamed of a long queue outside a door. Everybody said good morning.'],
  [state => state.felt.tap, 'You dreamed of rain. When you put out your hand, it was exactly as you had been told.'],
  [state => state.felt.switch,
    'You dreamed of a hand on a light switch. You could not see whose. It waited until you had closed your eyes.'],
  [state => state.felt.flood, 'You dreamed that the lower decks were a lake, and that people rowed there on Sundays.'],
  [state => state.felt.nest || state.felt.den,
    'You dreamed that the rats held a meeting about you. The mood was not bad.'],
  [state => state.chalk?.length,
    'You dreamed that you followed your own chalk marks all night, and that they were getting fresher.'],
  [state => state.home,
    'You dreamed of the room you were sleeping in. Everything was the same, except that the table was laid for two.'],
  [state => ['colt', 'beretta', 'mac', 'mp7'].some(value => state.rounds?.[value] !== undefined),
    'You dreamed that you put the gun down somewhere, and could not remember where, and did not mind.'],
  [state => state.dist > 4000, 'You dreamed of a map that was as big as the ship. You had to walk on it to read it.'],
  [state => Object.keys(state.doors).length > 40,
    'You dreamed of a door you had not opened. Behind it was a door you had not opened.'],
  [state => state.hours > 30, 'You dreamed that somebody was combing your hair.'],
  [state => state.hours > 48, 'You dreamed of a kitchen, and a radio, and somebody humming half a tone below it.'],
  [() => true, 'You dreamed of wind. There was nothing else in it, only wind, and it was enough.'],
  [() => true, 'You dreamed that you were late for something. When you woke you were glad, for a moment.'],
  [() => true, 'You did not dream. Or you dreamed of this room, in the dark, for six hours.']
]

export function dream(save) {
  const dreamt = save.dreamt ||= []
  const choices = DREAMS.map((dream, i) => i).filter(i => !dreamt.includes(i) && DREAMS[i][0](save))
  if (!choices.length) return ''
  const i = choices[luck.random() * Math.min(choices.length, 6) | 0]
  dreamt.push(i)
  return DREAMS[i][1]
}
