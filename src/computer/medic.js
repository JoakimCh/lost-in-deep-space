// The doctor in the wall. It asks, he answers, and it looks at him all the while: when the two do not agree, it says so.
import { BLACK, BRIGHT, DIM, TEXT, wrap } from './screen.js'
import { choice, textPage, foot } from './pages.js'
import { ITEMS } from '../game/items.js'
import { give } from '../game/taking.js'
import { SHORT } from '../ship/names.js'
import { diceFor, chanceOf } from '../lib/chance.js'

const ASK = [
  { words: 'ARE YOU COLD?', is: save => save.warmth < 45, yes: 'I THOUGHT SO. YOUR HANDS GAVE IT AWAY.',
    no: 'GOOD. SO THE PIPES ARE GOOD FOR SOMETHING.', lies: 'YOUR FINGERS ARE BLUE. WE SHALL CALL THAT A YES.',
    fine: 'YOU ARE WARMER THAN I AM.' },
  { words: 'HAVE YOU EATEN TODAY?', is: save => save.food > 45, yes: 'IT SHOWS. WELL DONE.',
    no: 'THEN THAT IS THE FIRST THING.', lies: 'YOUR STOMACH SAYS OTHERWISE. I CAN HEAR IT FROM HERE.',
    fine: 'YOU HAVE. YOU FORGOT. THAT HAPPENS.' },
  { words: 'ARE YOU DRINKING ENOUGH?', is: save => save.water > 45, yes: 'KEEP DOING THAT.',
    no: 'WATER. NOT LATER. NOW.', lies: 'YOUR TONGUE IS A CARPET.', fine: 'YOU ARE. MODESTY IS NO SYMPTOM.' },
  { words: 'DO YOU SLEEP?', is: save => save.rest > 45, yes: 'I AM GLAD SOMEBODY DOES.',
    no: 'A BUNK. TWO DOORS SHUT. EIGHT HOURS.', lies: 'YOU HAVE READ THIS LINE THREE TIMES.',
    fine: 'YOU DO. YOU ONLY DO NOT REMEMBER IT.' },
  { words: 'DOES ANYTHING HURT?', is: save => save.health < 70, yes: 'SHOW ME. HM. YES. THAT WOULD.',
    no: 'THAT IS WHAT I LIKE TO HEAR.', lies: 'YOU ARE STANDING CROOKED.', fine: 'IT IS NOTHING. BUT I BELIEVE YOU.' },
  { words: 'IS THERE SOMEBODY WHO LOOKS AFTER YOU?', is: () => null, yes: 'THEN I SHALL NOT WORRY.',
    no: 'I SEE.  ...  YOU MAY COME BACK WHENEVER YOU LIKE.' }
]
const CURE = { gut: ['SOMETHING HE ATE', 'pills'], dirty: ['DIRT IN A WOUND', 'pills'],
  amoeba: ['A SMALL ANIMAL FROM WARM WATER', 'pills'], venom: ['VENOM', 'meds'] }

const heart = (time, rate) => { // one beat of it, as the paper shows it
  const beat = time * rate / 60 % 1
  const bump = (at, wide, high) => high * Math.exp(-(((beat - at) / wide) ** 2))
  return bump(.12, .025, .12) - bump(.2, .009, .15) + bump(.225, .011, 1) - bump(.255, .011, .28) + bump(.42, .045, .24)
}

const rateOf = save =>
  Math.round(62 + (100 - save.rest) * .15 + (save.health < 50 ? 22 : 0) + (save.ill ? 14 : 0) +
    (save.drunk || 0) * .2)

// a line that runs across and wipes what it wrote before
function trace(screen, time, rate, y, high) {
  const pen = screen.wipe(20, y - high, 600, high * 1.45)
  const across = time * 150 % 600
  pen.beginPath()
  for (let x = 0; x < 600; x += 2) {
    const ago = (across - x + 600) % 600
    if (ago > 560) {
      pen.stroke()
      pen.beginPath()
      continue
    }
    pen.lineTo(20 + x, y - heart(time - ago / 150 + 99, rate) * high * .85)
  }
  pen.stroke()
  pen.beginPath()
  pen.arc(20 + across, y - heart(time + 99, rate) * high * .85, 4, 0, 7)
  pen.fill()
}

export function medic(computer) {
  const { sid, save, audio } = computer
  let beat = 0
  return choice(computer, { row: 14, wide: 36, column: 8, gap: 2, draw(screen, time, dt) {
    const rate = rateOf(save)
    beat += dt * rate / 60
    if (beat > 1) {
      beat -= 1
      audio.tone(null, .015, .05, 940, 940, 'sine', .1)
    }
    screen.bar(0, BLACK, BRIGHT)
    screen.print(2, 0, 'MEDIC 11', BLACK, BRIGHT)
    screen.right(screen.columns - 2, 0, `HEART ${rate}`, BLACK, BRIGHT)
    screen.middle(11, 'NO ONE IS WAITING. THAT IS GOOD NEWS, USUALLY.', TEXT)
    foot(screen, 'ESC  LEAVE')
  }, picture: (screen, time) => trace(screen, time, rateOf(save), 110, 74),
    entries: [['EXAMINE ME', () => computer.open(examine(computer))], ['WARD LIST',
      () => computer.open(textPage(patients(sid), { title: 'WARD LIST', speed: 700 }))], ['WHAT TO DO ABOUT',
      () => computer.open(advice(computer))]] })
}

function examine(computer) {
  const { save, sid, audio } = computer
  const dice = diceFor('questions', sid + Math.floor(save.hours))
  const questions = [...dice.shuffle(ASK.slice(0, 5)).slice(0, 3), ASK[5]]
  let at = -1
  let answer = ''
  let since = 0
  const next = now => {
    at++
    answer = ''
    since = now
    if (at >= questions.length) computer.swap(result(computer))
  }
  const reply = yes => {
    if (at < 0) return yes ? next(computer.time) : computer.back()
    if (answer) return next(computer.time)
    const question = questions[at]
    const truth = question.is(save)
    answer = truth === null || truth === yes
      ? yes ? question.yes : question.no
      : question.words.startsWith('ARE YOU COLD') || question.words.startsWith('DOES')
      ? yes ? question.fine : question.lies
      : yes
      ? question.lies
      : question.fine
    since = computer.time
    audio.beep(740)
  }
  return { keys: () => answer ? [['GO ON', 'enter']] : [['YES', 'y'], ['NO', 'n']], draw(screen, time) {
    screen.bar(0, BLACK, BRIGHT)
    screen.print(2, 0, 'MEDIC 11   EXAMINATION', BLACK, BRIGHT)
    const wide = screen.columns - 8
    screen.limit = (computer.time - since) * 40
    const words = at < 0 ? 'GOOD DAY. PLEASE STAND STILL AND BE HONEST. SHALL WE BEGIN?' : questions[at].words
    if (at >= 0) screen.print(4, 5, `${at + 1} OF ${questions.length}`, DIM)
    if (!answer) {
      wrap(words, wide).forEach((line, i) => screen.print(4, 8 + i, line, BRIGHT))
    } else {
      screen.limit = Infinity
      screen.print(4, 8, words, DIM)
      screen.limit = (computer.time - since) * 40
      wrap(answer, wide).forEach((line, i) => screen.print(4, 11 + i, line, BRIGHT))
    }
    screen.limit = Infinity
    if (answer) screen.button(4, 17, ' GO ON ', 'enter', BLACK, BRIGHT)
    else {
      screen.button(4, 17, ' Y  YES ', 'y', BLACK, BRIGHT)
      screen.button(16, 17, ' N  NO ', 'n', BLACK, BRIGHT)
    }
    foot(screen)
  }, key(name) {
    if (name === 'y' || name === 'enter' && at < 0) reply(true)
    else if (name === 'n') reply(false)
    else if ((name === 'enter' || name === 'space') && answer) next(computer.time)
  } }
}

function result(computer) {
  const { save, sid, game, audio } = computer
  const rows = [['HEALTH', save.health], ['WARMTH', save.warmth], ['FED', save.food], ['WATERED', save.water], [
    'RESTED',
    save.rest
  ]]
  const ill = save.ill && CURE[save.ill.kind]
  const worst = [['rest', 'SLEEP.'], ['food', 'EAT SOMETHING WARM.'], ['water', 'DRINK.'], ['warmth', 'A BLANKET.']]
    .filter(([need]) => save[need] < 40).sort((a, b) => save[a[0]] - save[b[0]])[0]
  // some of these still have something in the drawer, once
  const drawer = (save.drawers ||= {})[sid] === undefined && (ill || save.health < 60) && chanceOf('drawer', sid) < .4
  let given = ''
  let offered = false
  return { keys: drawer ? [['OPEN THE DRAWER', 'enter']] : [], draw(screen, time) {
    screen.bar(0, BLACK, BRIGHT)
    screen.print(2, 0, 'MEDIC 11   FINDINGS', BLACK, BRIGHT)
    rows.forEach(([name, value], i) => {
      const share = Math.min(1, Math.max(0, time * 1.6 - i * .25))
      screen.print(4, 4 + i * 2, name)
      screen.meter(14, 4 + i * 2, 26, value / 100 * share)
      screen.print(42, 4 + i * 2, `${Math.round(value * share)}%`, BRIGHT)
    })
    if (time < 2.2) return
    screen.print(4, 16, 'ILLNESS', DIM)
    screen.print(14, 16, ill ? ill[0] : 'NONE THAT I KNOW', BRIGHT)
    screen.print(4, 18, 'ADVICE', DIM)
    screen.print(14, 18, ill ? `${ITEMS[ill[1]].name.toUpperCase()}. SOON.` : worst ? worst[1] : 'SPEAK TO SOMEONE.',
      BRIGHT)
    if (given) screen.paragraph(4, 22, given, 44, BRIGHT)
    else if (drawer) offered = true
    if (offered && !given) screen.button(4, 22, ' ENTER  OPEN THE DRAWER ', 'enter', BLACK, BRIGHT)
    foot(screen)
  }, key(name) {
    if (name !== 'enter' || !offered || given) return
    const kind = ill ? ill[1] : 'meds'
    save.drawers[sid] = 1
    give(game, kind)
    audio.clunk(null)
    given = `A DRAWER UNDER THE SCREEN SLIDES OPEN. ${ITEMS[kind].name.toUpperCase()}. ONE PER PERSON PER CENTURY.`
  } }
}

export function patients(sid) {
  const dice = diceFor('log', sid)
  return [
    ...Array.from({ length: 9 },
      () =>
        `BED ${String(dice.whole(1, 40)).padStart(2)}  ${dice.pick(SHORT).padEnd(5)}YEAR ${dice.whole(40, 62)}  ${
          dice.pick(['SENT HOME', 'SENT HOME', 'COUGH', 'WRIST. PROUD OF IT', 'A GIRL. BOTH WELL', 'CANNOT SLEEP',
            'SLEEPS TOO WELL', 'HOMESICK, NEVER HAD ONE'])
        }`),
    '',
    'WAITING ROOM: 1'
  ]
}

const ADVICE = [
  ['A COUGH', 'WARM WATER. A DOOR THAT SHUTS. ASK THE AIR PLANT HOW IT IS.'],
  ['A STOMACH ACHE', 'WHAT DID YOU EAT, AND HOW OLD WAS IT? ANTIBIOTICS IF IT DOES NOT PASS. DRINK.'],
  ['A BITE', 'WASH IT. IF YOUR HANDS GO NUMB, THE ANTIVENOM IS IN THE LID OF EVERY MED KIT.'],
  ['COLD FEET', 'DRY SOCKS. WET BOOTS KILL MORE PEOPLE THAN WOLVES, AND WE HAVE NO WOLVES.'],
  ['SHAKING HANDS', 'SEDATIVES FOR TWELVE HOURS. NEVER WITH ALCOHOL. THEN ASK YOURSELF WHY.'],
  ['TALKING TO ONESELF', 'NO TREATMENT NEEDED. LISTEN POLITELY.'],
  ['SADNESS', 'A GARDEN. TWICE A DAY. SIT DOWN WHILE YOU ARE THERE.']
]

const advice = computer =>
  choice(computer, { row: 5, wide: 34, column: 4, gap: 2, draw(screen) {
    screen.bar(0, BLACK, BRIGHT)
    screen.print(2, 0, 'WHAT TO DO ABOUT ...', BLACK, BRIGHT)
    foot(screen)
  }, entries: ADVICE.map((
    [name, words]
  ) => [name, () => computer.open(textPage([words], { title: name, speed: 60 }))]) })
