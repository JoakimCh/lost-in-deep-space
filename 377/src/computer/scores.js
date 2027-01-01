// The best scores of every game. All home computers on the ship share one list, and it outlives him: it is kept with the
// record of his lives, not in the save. What he did in this life stands there as YOU, what an earlier one did as LIFE 1,
// LIFE 2 and so on, among those who sat here before.
import { DIM, GREEN, TEXT, YELLOW } from './screen.js'
import { textPage } from './pages.js'
import { lives, keepLives } from '../game/save.js'
import { SHORT } from '../ship/names.js'
import { diceFor } from '../lib/chance.js'

// the best of those before him, and in what steps one scores
export const GAMES = { SNAKE: [46, 1], STOW: [5200, 10], LANDER: [900, 10], BRICKS: [640, 10], DIGGER: [14500, 50],
  CRATES: [1400, 50] }
const SHOWN = 6
const KEPT = 5 // of his own

export function table(game) {
  const dice = diceFor('game table', game)
  const [best, step] = GAMES[game]
  const { scores, count } = lives()
  const names = dice.shuffle([...SHORT])
  const list = [1, .74, .52, .33, .18].map((share, i) => ({ name: names[i],
    score: Math.max(step, Math.round(best * share * dice.between(.86, 1) / step) * step) })
  )
  for (const { score, life } of scores?.[game] || []) {
    list.push({ name: life === count ? 'YOU' : `LIFE ${life + 1}`, score, own: true })
  }
  return list.sort((a, b) => b.score - a.score).slice(0, SHOWN)
}

// only the best of each life stays
export function keepScore(game, score) {
  if (!(score > 0)) return
  const record = lives()
  const own = [...record.scores?.[game] || []]
  const mine = own.find(entry => entry.life === record.count)
  if (mine) mine.score = Math.max(mine.score, score)
  else own.push({ score, life: record.count })
  own.sort((a, b) => b.score - a.score)
  keepLives({ ...record, scores: { ...record.scores, [game]: own.slice(0, KEPT) } })
}

export function writeTable(screen, game, column, row, wide) {
  table(game).forEach(({ name, score, own }, i) => {
    screen.print(column, row + i, name, own ? GREEN : TEXT)
    screen.right(column + wide, row + i, score, own ? GREEN : TEXT)
  })
}

// all games on one page
export function hallOfFame() {
  return { ...textPage([]), keys: [], draw(screen) {
    screen.middle(1, 'BEST OF THE WHOLE SHIP', YELLOW)
    Object.keys(GAMES).forEach((game, i) => {
      const column = 3 + i % 2 * 19
      const row = 4 + Math.floor(i / 2) * 8
      screen.print(column, row, game, YELLOW)
      writeTable(screen, game, column, row + 1, 15)
    })
    screen.middle(28, 'ALL SETS SHARE THIS LIST', DIM)
  } }
}
