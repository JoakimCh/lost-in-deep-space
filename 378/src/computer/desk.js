// An office machine: a card for everybody who ever lived aboard, and a sheet of paper that stays in it. Whoever writes
// something on the sheet may find, much later, that he was not the last one to use it.
import { BLACK, BRIGHT, DIM, TEXT, ROWS, wrap } from './screen.js'
import { choice, foot } from './pages.js'
import { person } from '../game/lore.js'
import { ON_LISTS } from '../ship/names.js'
import { diceFor } from '../lib/chance.js'

const JOBS = ['PLUMBER', 'TEACHER', 'BAKER', 'LAMP TECHNICIAN', 'NURSE', 'TRAM DRIVER', 'GARDENER', 'WELDER', 'COOK',
  'LIBRARIAN', 'CLOCKMAKER', 'PUPIL', 'PUPIL', 'RETIRED', 'POSTMASTER', 'TAILOR', 'POTTER', 'PROJECTIONIST']
const REMARKS = ['BORROWED A LADDER. HAS TWO NOW.', 'SINGS. PLEASE DO NOT PLACE NEXT TO 114.', 'ALLERGIC TO CARP.',
  'ASKED FOR A WINDOW. GOT A POSTER OF ONE.', 'KEEPS A CAT. THE CAT IS NOT REGISTERED.', 'NEVER LATE. NEVER EARLY.',
  'OWES THE LIBRARY ONE BOOK SINCE YEAR 44.', 'WOULD LIKE TO BE CALLED CAPTAIN.', 'HAS CHANGED CABINS 9 TIMES.',
  'MAKES THE GOOD SOUP.', 'FORM 11 MISSING. FORM 12 ALSO MISSING.', 'WINS EVERY YEAR. NOBODY SAYS AT WHAT.']
const ANSWERS = ['seen.', 'yes.', 'the kettle on this deck still works', 'you type loudly', 'thank you. i will.',
  'it was like this when i came', 'third drawer. sorry']
const CARDS = 60
const WAIT = 5 // hours before somebody has been here

const cardOf = i => {
  const dice = diceFor('card', i)
  const name = person(dice).toUpperCase().split(' ')
  const born = dice.whole(1, 58)
  return { name: `${name[1]}, ${name[0]}`, job: born > 48 ? 'PUPIL' : dice.pick(JOBS), born,
    cabin: `${dice.whole(1, 6)}-${dice.whole(100, 420)}`, remark: dice.pick(REMARKS) }
}

export const desk = computer =>
  choice(computer, { row: 9, wide: 32, column: 10, gap: 3, draw(screen) {
    screen.box(4, 2, screen.columns - 8, 5)
    screen.middle(4, `OFFICE SYSTEM   DESK OF ${diceFor('desk', computer.sid).pick(ON_LISTS)}`, BRIGHT)
    screen.middle(24, 'TODAY: 0 MEETINGS. ENJOY IT.', DIM)
    foot(screen, 'ESC  GO HOME EARLY')
  }, entries: () => [['CARD FILE', () =>
    computer.open(cards(computer)), 'F'], ['SHEET OF PAPER', () =>
    computer.open(paper(computer)), waiting(computer) ? 'NEW' : 'P'], ['IN TRAY', () =>
    computer.open(tray(computer)), '3']] })

function cards(computer) {
  const all = Array.from({ length: CARDS }, (_, i) => cardOf(i)).sort((a, b) => a.name < b.name ? -1 : 1)
  let typed = ''
  let at = 0
  let turn = 0
  const list = () => all.filter(card => card.name.startsWith(typed))
  return { types: true, keys: [['▲', 'up'], ['▼', 'down']], draw(screen, time, dt) {
    const found = list()
    const card = found[at]
    turn = Math.max(0, turn - dt * 5)
    screen.bar(0, BLACK, TEXT)
    screen.print(2, 0, `CARD FILE   ${found.length} OF ${CREW} SHOWN`, BLACK, TEXT)
    screen.print(2, 2, `NAME BEGINS WITH: ${typed}`, BRIGHT)
    if (time % 1 < .5) screen.print(20 + typed.length, 2, '█', BRIGHT)
    const top = Math.max(0, Math.min(at - 4, found.length - 9))
    found.slice(top, top + 9).forEach((one, i) => {
      const on = top + i === at
      screen.button(2, 4 + i, ` ${one.name.padEnd(24)}`, '#' + (top + i), on ? BLACK : TEXT, on ? BRIGHT : BLACK)
    })
    if (!found.length) screen.print(2, 5, 'NOBODY OF THAT NAME. NOT YET, AT LEAST.', DIM)
    if (!card) return foot(screen)
    const shift = Math.round(turn * 3) // the next card slides up
    for (let back = 2; back > 0; back--) screen.box(4 + back * 2, 15 - back, 44, 11, DIM)
    for (let row = 0; row < 11; row++) screen.bar(15 + row, TEXT, BLACK, 4, 48)
    screen.box(4, 15 + shift, 44, 11 - shift, BRIGHT)
    ;[['NAME', card.name], ['WORK', card.job], ['BORN', `YEAR ${card.born}, ABOARD`], ['CABIN', card.cabin]].forEach((
      [name, value],
      i
    ) => {
      screen.print(6, 16 + shift + i, name, DIM)
      screen.print(14, 16 + shift + i, value, BRIGHT)
    })
    wrap(card.remark, 38).forEach((line, i) => screen.print(6, 21 + shift + i, line))
    if (!shift) screen.print(6, 24, 'DISCHARGED YEAR 63', DIM)
    foot(screen, 'TYPE A NAME, OR ARROWS       ESC  BACK')
  }, key(name) {
    const count = list().length
    const was = at
    if (name === 'up') at = Math.max(0, at - 1)
    else if (name === 'down') at = Math.min(count - 1, at + 1)
    else if (name[0] === '#') at = +name.slice(1)
    else if (name === 'delete') typed = typed.slice(0, -1)
    else if (/^[a-z]$/.test(name) && typed.length < 12) {
      typed += name.toUpperCase()
      at = 0
    }
    at = Math.max(0, Math.min(at, list().length - 1))
    if (at !== was || /^[a-z]$/.test(name)) turn = 1
  } }
}

const CREW = 4211

const sheetOf = ({ save, sid }) => (save.sheets ||= {})[sid]
const waiting = computer => {
  const sheet = sheetOf(computer)
  return sheet && !sheet.answer && computer.save.hours - sheet.hour > WAIT
}

function paper(computer) {
  const { save, sid, audio } = computer
  let sheet = sheetOf(computer)
  if (waiting(computer)) { // never said who
    sheet.answer = diceFor('answer', sid, Math.floor(sheet.hour)).pick(ANSWERS)
    save.hints++
  }
  const before = diceFor('sheet', sid).pick(['Monday: soup. Tuesday: soup.', 'asdf jkl; asdf jkl;',
    'Dear Sir or Madam, or whoever empties the bin,', 'THINGS TO DO  1. make list  2.'])
  let typed = ''
  const lines = () => [before, '', ...(sheet?.lines || [])]
  return { types: true, keys: [['ENTER', 'enter']], draw(screen, time) {
    for (let row = 1; row < ROWS - 3; row++) { // the paper, with holes at its edges
      screen.put(3, row, 0, BLACK, BLACK)
      if (row % 2) {
        screen.print(1, row, '○', DIM)
        screen.print(screen.columns - 2, row, '○', DIM)
      }
    }
    let row = 3
    for (const line of lines()) for (const part of wrap(line, 44)) screen.print(4, row++, part, TEXT)
    if (sheet?.answer) {
      row++
      screen.print(4, row++, sheet.answer, BRIGHT)
      row++
    }
    const room = (sheet?.lines.length || 0) < 6
    if (room) {
      const parts = wrap(typed, 44)
      parts.forEach((part, i) => screen.print(4, row + i, part, BRIGHT))
      if (time % 1 < .55)
        screen.print(4 + parts.at(-1).length + (typed.endsWith(' ') ? 1 : 0), row + parts.length - 1, '_', BRIGHT)
    }
    foot(screen, room ? 'ENTER PUTS IT ON PAPER       ESC  BACK' : 'THE SHEET IS FULL            ESC  BACK')
  }, key(name) {
    if ((sheet?.lines.length || 0) >= 6) return
    if (name === 'enter') {
      if (!typed.trim()) return
      sheet = save.sheets[sid] ||= { lines: [], hour: 0 }
      sheet.lines.push(typed.trim())
      sheet.hour = save.hours
      typed = ''
      audio.beep(1500)
      audio.noise(null, .06, .2, 900, 1.2, 'bandpass', .2)
    } else if (name === 'delete') typed = typed.slice(0, -1)
    else if (name === 'space') typed += ' '
    else if (name.length === 1 && typed.length < 120) typed += name
  } }
}

const FORMS = ['REQUEST FOR A NEW CHAIR. THE OLD ONE TURNS LEFT ONLY.',
  'MINUTES OF THE MEETING ABOUT MEETINGS. IT WAS AGREED TO MEET.', 'COMPLAINT: THE CORRIDOR IS TOO LONG.',
  'APPLICATION FOR ONE (1) PLANT. APPROVED. APPROVED. APPROVED.',
  'LEAVE OF ABSENCE, TWO DAYS. REASON: “I WANT TO LOOK OUT OF A WINDOW.”']

function tray(computer) { // forms that wait for a signature. He may give it
  const { save, sid, audio } = computer
  const dice = diceFor('in tray', sid)
  const forms = dice.shuffle([...FORMS]).slice(0, 3)
  const signed = (save.signed ||= {})[sid] ||= {}
  let at = 0
  return { keys: [['YES', 'y'], ['NO', 'n'], ['NEXT', 'right']], draw(screen, time) {
    screen.bar(0, BLACK, TEXT)
    screen.print(2, 0, `IN TRAY   ${at + 1} OF ${forms.length}   WAITING 118 YEARS`, BLACK, TEXT)
    screen.box(4, 4, screen.columns - 8, 15, TEXT)
    screen.print(7, 6, `FORM ${11 + at}`, DIM)
    wrap(forms[at], 38).forEach((line, i) => screen.print(7, 9 + i, line, BRIGHT))
    const mark = signed[at]
    if (mark) screen.print(26, 15, mark === 'y' ? '██ GRANTED ██' : '██ REFUSED ██', time % 9 < 8.8 ? BRIGHT : DIM)
    else {
      screen.button(7, 15, ' Y  GRANT ', 'y', BLACK, TEXT)
      screen.button(20, 15, ' N  REFUSE ', 'n', BLACK, TEXT)
    }
    screen.button(4, 22, 'NEXT FORM ►', 'right')
    if (forms.every((_, i) => signed[i])) screen.print(4, 25, 'TRAY EMPTY. SOMEWHERE A CLERK SLEEPS BETTER.', DIM)
    foot(screen)
  }, key(name) {
    if (name === 'right' || name === 'enter' || name === 'down') at = (at + 1) % forms.length
    if (name === 'left' || name === 'up') at = (at + forms.length - 1) % forms.length
    if ((name === 'y' || name === 'n') && !signed[at]) {
      signed[at] = name
      audio.thud(null)
    }
  } }
}
