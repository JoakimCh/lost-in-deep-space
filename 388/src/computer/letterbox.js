// Letters people sent each other from cabin to cabin.
import { BLACK, BRIGHT, DIM, TEXT } from './screen.js'
import { choice, textPage } from './pages.js'
import { SHORT } from '../ship/names.js'
import { diceFor } from '../lib/chance.js'

const LETTERS = ['Your turn to do the dishes. It was your turn yesterday too.',
  'I moved the plant to where it can see out.', 'Dad says the game is a waste of power. Dad is in third place.',
  'If you read this I have gone to look at the river again.',
  'Happy birthday! The cake is in the mess hall. Most of it.',
  'The little robot was in here again. I gave it your sock.', 'I think the sky moved today. Nobody believes me.',
  'Can you teach me the song before Friday?', 'You left your boots in our shower. The cat has moved in.',
  'Mum says yes. She says it in the voice that means no, but she said it.',
  'I have finished the book. I am not going to tell you. You will cry on page 200.']

export function letters(computer, name) {
  const dice = diceFor('message', computer.sid)
  const list = dice.shuffle([...LETTERS]).slice(0, 4).map(words => ({ from: dice.pick(SHORT), words }))
  const read = new Set()
  return choice(computer, { row: 7, wide: 30, column: 4, gap: 2, draw(screen) {
    screen.bar(1, BLACK, TEXT)
    screen.print(3, 1, `POST FOR ${name}`, BLACK, TEXT)
    screen.print(4, 4, `${list.length - read.size} NOT OPENED`, DIM)
    screen.print(4, 26, 'NOBODY WILL KNOW. WELL. YOU WILL.', DIM)
    list.forEach((_, i) => read.has(i) || screen.print(1, 7 + i * 2, '●', BRIGHT))
  }, entries: list.map((letter, i) => [`FROM ${letter.from}`, () => {
    read.add(i)
    computer.open(
      textPage([letter.words, '', `   ${letter.from}`], { title: `FROM ${letter.from} TO ${name}`, speed: 45 })
    )
  }]) })
}
