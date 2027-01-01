// The catalogue of a library: drawers of titles, by letter. A few books can be read on the glass; the others are on
// loan, and have been for some time.
import { BLACK, BRIGHT, DIM, TEXT } from './screen.js'
import { textPage, foot } from './pages.js'
import { BOOKS } from '../game/books.js'
import { person } from '../game/lore.js'
import { diceFor } from '../lib/chance.js'

const SHOWN = 17

export function catalogue(computer) {
  const { sid, save, audio } = computer
  const list = BOOKS.map(([title, author, words], i) => {
    const dice = diceFor('on loan', sid, i)
    return { i, title, author, words, loan: dice.chance(.55) ? [person(dice).toUpperCase(), dice.whole(41, 62)] : null }
  }).sort((a, b) => a.title.replace(/^(THE|A|ON) /, '') < b.title.replace(/^(THE|A|ON) /, '') ? -1 : 1)
  let at = 0
  let says = ''
  const pick = () => {
    const book = list[at]
    if (book.loan) {
      says = `ON LOAN TO ${book.loan[0]}, DUE YEAR ${book.loan[1]}.`
      return audio.beep(300)
    }
    if (!(save.books ||= []).includes(book.i)) save.books.push(book.i)
    audio.noise(null, .08, .35, 1800, .7, 'bandpass', .3, .08, 900)
    computer.open(
      textPage([book.author.toUpperCase(), '', book.words, '', '', 'PAGE 1 OF 1 THAT CAN STILL BE READ.'], {
        title: book.title,
        speed: 55
      })
    )
  }
  return { types: true, keys: [['▲', 'up'], ['▼', 'down'], ['READ', 'enter']], draw(screen) {
    const wide = screen.columns
    screen.bar(0, BLACK, TEXT)
    screen.print(2, 0, 'CATALOGUE', BLACK, TEXT)
    screen.right(wide - 2, 0,
      `${list.filter(book => !book.loan).length} IN, ${list.filter(book => book.loan).length} OUT`, BLACK, TEXT)
    const top = Math.max(0, Math.min(at - 6, list.length - SHOWN))
    list.slice(top, top + SHOWN).forEach((book, i) => {
      const on = top + i === at
      const read = save.books?.includes(book.i)
      const line = `${read ? '●' : ' '} ${book.title.slice(0, wide - 10)}`.padEnd(wide - 6)
      screen.button(2, 2 + i, line, '#' + (top + i), on ? BLACK : book.loan ? DIM : TEXT, on ? BRIGHT : BLACK)
    })
    // where in the drawer he is
    screen.print(wide - 2, 2 + Math.round(at / (list.length - 1) * (SHOWN - 1)), '█', BRIGHT)
    const book = list[at]
    screen.box(2, 20, wide - 4, 6)
    screen.print(4, 21, book.title.slice(0, wide - 8), BRIGHT)
    screen.print(4, 22, book.author.toUpperCase())
    screen.print(4, 24, says || (book.loan ? 'OUT' : 'IN. ENTER READS IT'), book.loan ? DIM : BRIGHT)
    foot(screen, '● READ BEFORE     A LETTER FINDS     ESC  BACK')
  }, key(name) {
    says = ''
    if (name === 'up') at = Math.max(0, at - 1)
    if (name === 'down') at = Math.min(list.length - 1, at + 1)
    if (name[0] === '#') {
      const next = +name.slice(1)
      if (next === at) return pick()
      at = next
    }
    if (name === 'enter') pick()
    if (/^[a-z]$/.test(name)) {
      const found = list.findIndex(book => book.title.replace(/^(THE|A|ON) /, '').startsWith(name.toUpperCase()))
      if (found >= 0) at = found
      else says = 'NOTHING UNDER THAT LETTER.'
    }
  } }
}
