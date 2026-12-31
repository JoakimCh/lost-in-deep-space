// Programs that every machine can use: a page of text, a list to choose from.
import { BLACK, BRIGHT, DIM, TEXT, ROWS, wrap } from './screen.js'

// Lines that come over the wire. speed: letters a second. keys as for any program. `below` writes more under them, once
// they stand
export function textPage(lines, { speed = 260, title, below, keys = [], key, onEnd } = {}) {
  let shown = 0
  let top = 0
  let laid
  return { keys: [...keys, ['▲', 'up'], ['▼', 'down']], draw(screen, time) {
    laid ||= lines.flatMap(line => wrap(line, screen.columns - 4))
    const from = title ? 3 : 1
    const space = ROWS - from - 3
    const count = laid.slice(0, top + space).join('').replace(/ /g, '').length
    if (title) {
      screen.bar(0, BLACK, TEXT)
      screen.print(2, 0, title, BLACK, TEXT)
    }
    shown = time * speed
    screen.limit = shown
    laid.slice(top, top + space).forEach((line, i) => screen.print(2, from + i, line))
    if (shown < count && screen.edge) screen.put(...screen.edge, 95, BRIGHT, BLACK)
    screen.limit = Infinity
    if (shown < count) return
    onEnd?.()
    onEnd = null
    below?.(screen, from + Math.min(space, laid.length) + 1, time)
    if (laid.length > space) screen.right(screen.columns - 2, ROWS - 2, top + space < laid.length ? '▼ MORE' : '▲', DIM)
    foot(screen)
  }, key(name) {
    if (name === 'down' && laid && top + ROWS - 6 < laid.length) return top++
    if (name === 'up' && top) return top--
    if (name === 'enter' && shown < 1e4) shown = 1e5
    return key?.(name)
  } }
}

export const foot = (screen, words = 'ESC  BACK') => screen.print(2, ROWS - 1, words, DIM)

// A list with a bar that moves. entries: [[words, act, words at the right], ...]. Figures choose as well. draw writes the
// rest of the page, picture draws on it
export function choice(computer,
  { entries, draw, picture, row = 6, column = 3, wide = 34, numbered = true, on = BRIGHT, gap = 1 })
{
  let at = 0
  const list = () => typeof entries === 'function' ? entries() : entries
  const go = i => {
    at = i
    list()[i]?.[1]?.()
  }
  return { keys: [['▲', 'up'], ['▼', 'down'], ['ENTER', 'enter']], draw(screen, time, dt) {
    draw?.(screen, time, dt)
    list().forEach(([words, , more = ''], i) => {
      const here = i === at
      const line = `${numbered ? (i + 1) + '  ' : ' '}${words}`.padEnd(wide - more.length) + more
      screen.button(column, row + i * gap, line, String(i + 1), here ? BLACK : TEXT, here ? on : BLACK)
    })
    if (picture) {
      screen.flush()
      picture(screen, time, dt)
    }
  }, key(name) {
    const count = list().length
    if (name === 'up') at = (at + count - 1) % count
    if (name === 'down') at = (at + 1) % count
    if (name === 'enter' || name === 'space') go(at)
    if (/^[1-9]$/.test(name) && +name <= count) go(name - 1)
  } }
}
