// The information screens for everybody: pages with a number, sent round and round. He types three figures and waits
// until his page comes by. Some numbers are on no list.
import { BLACK, BLUE, RED, PINK, GREEN, CYAN, YELLOW, BRIGHT, DIM, TEXT, ROWS, WIDE, wrap } from './screen.js'
import { nearest, sectionOf } from './facts.js'
import { map, person } from '../game/lore.js'
import { sectionName } from '../ship/plan.js'
import { SHORT } from '../ship/names.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('wayfinder')
const YEAR = 181 // 118 years after everybody was let out in the year 63

const title = (screen, words, ink, paper) => {
  for (const row of [3, 4, 5]) screen.bar(row, ink, paper, 1, screen.columns - 1)
  screen.print(3, 4, words, ink, paper)
}
const lines = (screen, row, list, ink = TEXT) => {
  for (const words of list) for (const line of wrap(words, screen.columns - 4)) screen.print(2, row++, line, ink)
  return row
}

// the way so far, among stars nobody ever visited
function voyage(screen, time) {
  const dice = diceFor('stars', 9)
  const stars = Array.from({ length: 110 },
    () => [dice.between(-1, 1), dice.between(-.6, .6), dice.between(-1, 1), dice.random()])
  const points = Array.from({ length: 40 },
    (_, i) => [-.8 + i / 39 * 1.6, Math.sin(i / 13) * .16 - .05, Math.cos(i / 9.75) * .2])
  screen.flush()
  const pen = screen.wipe(16, 104, 608, 264)
  const cosine = Math.cos(time * .12)
  const sine = Math.sin(time * .12)
  const place = ([x, y, z]) => {
    const far = x * sine + z * cosine + 2.4
    return [WIDE / 2 + (x * cosine - z * sine) / far * 560, 236 + (y + far * .06 - .14) / far * 480, far]
  }
  pen.save()
  pen.beginPath()
  pen.rect(16, 104, 608, 264)
  pen.clip()
  for (const star of stars) {
    const [x, y, far] = place(star)
    pen.globalAlpha = Math.max(.15, 1.1 - (far - 1.4) * .5)
    const size = star[3] > .9 ? 4 : 2
    pen.fillRect(x - size / 2, y - size / 2, size, size)
  }
  for (const [from, to, strong] of [[0, 27, 1], [27, 39, .4]]) {
    pen.globalAlpha = strong
    pen.strokeStyle = screen.inks[strong < 1 ? CYAN : YELLOW]
    pen.setLineDash(strong < 1 ? [4, 6] : [])
    pen.beginPath()
    for (let i = from; i <= to; i++) pen.lineTo(...place(points[i]).slice(0, 2))
    pen.stroke()
  }
  pen.setLineDash([])
  pen.globalAlpha = 1
  for (const [i, name] of [[2, 'HOME'], [27, 'YOU ARE HERE'], [39, 'THERE']]) {
    const [x, y] = place(points[i])
    const size = i === 27 ? 6 + Math.sin(time * 4) * 2 : 4
    pen.strokeRect(x - size, y - size, size * 2, size * 2)
    screen.letter(name, x + 12, y - 20, BRIGHT, .75)
  }
  pen.restore()
}

const DISHES = ['BEAN SOUP', 'WHITE BEAN SOUP', 'RED BEAN SOUP', 'BREAD, YESTERDAY’S', 'POTATOES, THREE WAYS',
  'CARP IN DILL', 'ALGAE LOAF', 'NOODLES', 'DUMPLINGS, WHILE THEY LAST', 'SOMETHING WITH TOMATO']

// number: [name on the list or null, what it looks like]
function pagesFor(computer) {
  const { room, sid, game, save } = computer
  const dice = diceFor('pages', sid)
  const news = dice.shuffle(['TRAM 2 RUNS AGAIN. TRAM 2 HAS STOPPED.', 'LOST: ONE GLOVE. FOUND: ELEVEN GLOVES.',
    'THE CHOIR SEEKS A BASS. ANY BASS.', 'WATER ON DECK 3 IS BROWN BUT HONEST.', 'SCHOOL 4B WINS THE PAPER BOAT RACE.',
    'CINEMA: PROJECTIONIST ASLEEP, SHOW GOES ON.', 'PLEASE DO NOT FEED THE GARDENER UNITS.']).slice(0, 3)
  const pages = {
    100: [null, (screen, time) => {
      title(screen, 'S H I P T E X T', BRIGHT, BLUE)
      Object.entries(pages).filter(([, [name]]) => name).forEach(([number, [name]], i) => {
        screen.button(3, 8 + i * 2, name.padEnd(24, '.'), 'p' + number, [CYAN, GREEN, YELLOW, PINK][i % 4])
        screen.button(29, 8 + i * 2, number, 'p' + number, BRIGHT)
      })
      if (time % 2 < 1.5) screen.print(3, 25, 'TYPE THE NUMBER OF A PAGE', BRIGHT)
    }],
    110: ['HEADLINES', screen => {
      title(screen, 'HEADLINES', BRIGHT, RED)
      news.forEach((words, i) => {
        screen.print(2, 8 + i * 4, String(i + 1), YELLOW)
        wrap(words, 34).forEach((line, j) => screen.print(4, 8 + i * 4 + j, line, i ? TEXT : BRIGHT))
      })
      screen.print(2, 22, 'LAST CHANGED IN YEAR 62', DIM)
    }],
    200: ['WHERE IS THE NEAREST ...', screen => {
      title(screen, 'FROM WHERE YOU STAND', BLACK, GREEN)
      nearest(room, game.player.pos).slice(0, 9).forEach(([name, way], i) => {
        screen.print(2, 7 + i * 2, name, YELLOW)
        screen.print(12, 7 + i * 2, way, BRIGHT)
      })
      screen.print(2, 26, 'STBD: RIGHT HAND, FACING THE BOW', DIM)
    }],
    210: ['PLAN OF THIS SECTION', screen => {
      title(screen, sectionName(...sectionOf(room)).toUpperCase().slice(0, 32), BLACK, CYAN)
      map(room, game.player.pos).slice(2).forEach((line, i) =>
        [...line].forEach((letter, j) =>
          screen.print(1 + j, 7 + i, letter, letter === '@' ? BRIGHT : letter === '.' ? DIM : /[UEA!]/.test(letter)
            ? YELLOW
            : /[MGK]/.test(letter)
            ? GREEN
            : CYAN)
        )
      )
    }],
    300: ['THE VOYAGE', (screen, time) => {
      title(screen, 'WHERE WE ARE', BRIGHT, BLUE)
      screen.print(2, 24, 'DISTANCE COVERED  68%', YELLOW)
      screen.print(2, 25, `ARRIVAL  ${time % 7 < 3.5 ? 'ON TIME' : 'RECALCULATING'}`, CYAN)
      voyage(screen, time)
    }],
    400: ['ON THE STOVE TODAY', screen => {
      title(screen, 'MESS HALLS', BLACK, YELLOW)
      const dishes = diceFor('dishes', Math.floor(save.hours / 24) + sid).shuffle([...DISHES])
      ;['MESS HALL', 'GALLEY, AFT', 'SCHOOL'].forEach((name, i) => {
        screen.print(2, 8 + i * 4, name, YELLOW)
        screen.print(4, 9 + i * 4, dishes[i * 2], BRIGHT)
        screen.print(4, 10 + i * 4, dishes[i * 2 + 1])
      })
      screen.print(2, 23, 'BRING YOUR OWN SPOON.', DIM)
    }],
    500: ['LETTERS TO THE EDITOR', screen => {
      title(screen, 'YOU WRITE, WE PRINT', BLACK, PINK)
      let row = 7
      for (const words of dice.shuffle(LETTERS).slice(0, 3)) {
        row = lines(screen, row, [words], TEXT)
        screen.right(37, row, diceFor('writer', row, sid).pick(SHORT), CYAN)
        row += 2
      }
    }],
    600: ['LOST AND FOUND', screen => {
      title(screen, 'LOST AND FOUND', BLACK, CYAN)
      lines(screen, 8, ['FOUND: A KEY. IT FITS NOTHING. PLEASE STOP TRYING.', '',
        'LOST: GREY CAT, ANSWERS TO NOTHING. SHE IS NOT LOST. SHE HAS MOVED.', '',
        'FOUND: ONE TOOTH, SMALL. OWNER HAS A NEW ONE.', '', `LOST: MY PLACE IN THE BOOK. ${dice.pick(SHORT)}.`])
    }],
    // on no list
    118: [null, screen => {
      title(screen, 'PAGE 118', BRIGHT, BLACK)
      lines(screen, 9, ['THIS PAGE IS RESERVED.', '', 'RESERVED IN YEAR 63.', '', 'THANK YOU FOR YOUR PATIENCE.'])
    }],
    777: [null, (screen, time) => {
      for (let i = 0; i < 9; i++) screen.middle(8 + i, 'THANK YOU FOR PLAYING', 1 + Math.floor(time * 6 + i) % 7)
      screen.middle(20, 'NOBODY HAS EVER WON', DIM)
    }],
    888: [null, (screen, time) => { // words for those who hear badly
      const said = ['[ HUM ]', '[ A PIPE KNOCKS ]', '[ HUM ]', '[ BREATHING ]', '[ DRIP ]', '[ HUM ]',
        '[ SOMEBODY SITS DOWN ]', '[ HUM ]']
      const now = said[Math.floor(time / 4) % said.length]
      screen.middle(23, ` ${now} `, YELLOW, BLACK)
      screen.middle(12, 'SUBTITLES', DIM)
      if (now.includes('SITS') && !computer.heard) {
        computer.heard = 1
        save.hints++
      }
    }]
  }
  return pages
}

const LETTERS = ['TO WHOEVER WHISTLES IN CORRIDOR 4 AT NIGHT: YOU ARE GETTING BETTER.',
  'WHY IS THE SOUP ON DECK 2 ALWAYS WARMER?',
  'MY SON IS SEVEN AND WOULD LIKE TO KNOW WHAT IS BEHIND THE LAST DOOR. SO WOULD I.',
  'THE NEW BENCHES ARE TOO LOW. THE OLD BENCHES WERE TOO HIGH. I AM 84 AND I WILL STAND.',
  'PLEASE THANK THE LAMP PEOPLE. NOBODY EVER DOES.', 'I PROPOSE A SECOND THURSDAY.']

export function wayfinder(computer) {
  const { audio } = computer
  const own = pagesFor(computer)
  let typed = ''
  let at = 100
  let since = 0
  let sought = null // { number, time, wait }
  let rolling = 100
  const go = number => {
    typed = ''
    sought = { number, time: 0, wait: own[number] ? .5 + luck.random() * 1.1 : 2.2 }
  }
  const known = Object.keys(own).filter(number => own[number][0] || number === '100').map(Number)
  const beside = step =>
    known[
      (known.indexOf(known.reduce((best, number) => Math.abs(number - at) < Math.abs(best - at) ? number : best)) +
        step + known.length) % known.length
    ]
  return {
    keys: [...'123456789'].map(figure => [figure, figure]).concat([['0', '0'], ['◄', 'left'], ['►', 'right'], ['INDEX',
      'i']]),
    draw(screen, time, dt) {
      if (sought) {
        sought.time += dt
        rolling = 100 + Math.floor(rolling - 100 + 7 + luck.random() * 9) % 800
        if (sought.time > sought.wait) {
          at = sought.number
          since = time
          sought = null
          audio.noise(null, .02, .03, 1800, 3, 'bandpass', .1)
        }
      }
      const wanted = typed ? `P${typed.padEnd(3, '-')}` : `P${sought ? sought.number : at}`
      screen.print(1, 0, wanted, BRIGHT)
      screen.print(8, 0, 'SHIPTEXT', GREEN)
      screen.print(18, 0, String(sought ? rolling : at), BRIGHT)
      screen.right(screen.columns - 1, 0, `YEAR ${YEAR}`, YELLOW)
      if (own[at]) {
        // a page comes line by line
        screen.limit = 120 + (time - since) * 2600
        own[at][1](screen, time - since)
        screen.limit = Infinity
      } else {
        screen.middle(12, `PAGE ${at} IS NOT SENT`, BRIGHT)
        screen.middle(14, `ASK ${person(diceFor('editor', at)).toUpperCase()}`, DIM)
      }
      // four coloured keys, as on the remote controls of the time
      const column = [1, 11, 20, 31]
      ;[['PLAN', 210, RED], ['NEAREST', 200, GREEN], ['VOYAGE', 300, YELLOW], ['INDEX', 100, CYAN]].forEach((
        [words, number, ink],
        i
      ) => screen.button(column[i], ROWS - 1, words, 'p' + number, ink))
      if (!screen.flushed) screen.flush()
    },
    key(name) {
      if (/^\d$/.test(name)) {
        typed += name
        if (typed.length === 3) go(+typed)
        else if (typed === '0') typed = ''
      }
      if (name[0] === 'p' && name.length === 4) go(+name.slice(1))
      if (name === 'left') go(beside(-1))
      if (name === 'right') go(beside(1))
      if (name === 'i' || name === 'enter') go(100)
      if (name === 'delete') typed = typed.slice(0, -1)
    }
  }
}
