// Everything that has to be right before a push, in one go: node tools/before-push.mjs
// First what only needs the processor, a few at a time, then the game itself in a browser, one test after the other.
// Checks that look at a share of the rooms take another share every day. About five minutes.
// When nothing but the labs and the notes has changed since what is published, the game is left alone: only the code is
// looked at and the labs are started. Half a minute.
//   node tools/before-push.mjs quick      without the browser. Git runs this by itself before every push
//     (tools/hooks/pre-push), once it has been told to on that computer: git config core.hooksPath tools/hooks
import { execFileSync, spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'

const day = Math.floor(Date.now() / 864e5)

// what the game itself never loads. Materials and their effects it does load (looks/finishes.js)
const LABS =
  /^(src\/(lab\/|material-lab\/(lab|stage)\.js$)|(material|wall|texture)-lab\.html$|docs\/|[A-Z]+\.md$|tools\/(publish|before-push|bench\/labs)\.mjs$|tools\/fields-fine\.txt$|tools\/hooks\/)/
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean)
const changed = [...git('diff', '--name-only', 'origin/main'), ...git('ls-files', '--others', '--exclude-standard')]
const onlyLabs = changed.length > 0 && changed.every(file => LABS.test(file))
if (onlyLabs) console.log('Only the labs have changed: the game is not tested')

const CHECKS = [
  ['the layout of the code', 'dprint', 'check'],
  ['names used but not defined', 'node', 'tools/names.mjs'],
  ['fields nobody gives', 'node', 'tools/fields.mjs'],
  ['names that say nothing', 'node', 'tools/short.mjs']
]
const OF_THE_GAME = [
  ['the files of the rooms', 'node', 'tools/rooms.mjs'],
  ['the ship is the one on the blueprint', 'node', 'tools/ways.mjs'],
  ['nothing stands without its pipe or drain', 'node', 'tools/fit.mjs', day % 5],
  ['phone and computer build the same rooms', 'node', 'tools/dice.mjs', day % 9],
  ['everything can be reached', 'node', 'tools/reach.mjs', (day + 3) % 9],
  ['and on a phone', 'node', 'tools/reach.mjs', (day + 6) % 9, 'low'],
  ['no room is built again in vain', 'node', 'tools/waste.mjs', (day + 1) % 9],
  ['what he can pick up lies on something', 'node', 'tools/loose.mjs', (day + 5) % 9],
  ['ships of every size can be planned', 'node', 'tools/plan.mjs']
]
const LABS_START = ['the labs start', 'node', 'tools/bench/labs.mjs']
const IN_THE_BROWSER = [
  ['the real page: start, sound, menus, his save', 'node', 'tools/bench/check.mjs'],
  ['a sixth of the rooms, everything used', 'node', 'tools/bench/explore.mjs', day % 6],
  LABS_START
]

const wrong = []

const run = ([what, program, ...args]) =>
  new Promise(done => {
    const began = Date.now()
    let said = ''
    const check = spawn(program, args.map(String))
    const finish = good => {
      console.log(good ? 'good ' : 'WRONG', what, `(${Math.round((Date.now() - began) / 1000)} s)`)
      if (!good) wrong.push(`== ${[program, ...args].join(' ')}\n${said.trim().split('\n').slice(-30).join('\n')}`)
      done()
    }
    check.stdout.on('data', text => said += text)
    check.stderr.on('data', text => said += text)
    check.on('error', error => {
      said += error.message
      finish(false)
    })
    // reach.mjs lists what cannot be reached, and is content all the same
    check.on('close',
      code => finish(code === 0 && !(args[0] === 'tools/reach.mjs' && said.trim().split('\n').length > 1)))
  })

const waiting = onlyLabs ? CHECKS : [...CHECKS, ...OF_THE_GAME]
const worker = async () => {
  while (waiting.length) await run(waiting.shift())
}
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker))

if (process.argv[2] !== 'quick') {
  for (const check of onlyLabs ? [LABS_START] : IN_THE_BROWSER) await run(check)
}

console.log(wrong.length ? '\n' + wrong.join('\n\n') : '\nAll good')
process.exit(wrong.length ? 1 : 0)
