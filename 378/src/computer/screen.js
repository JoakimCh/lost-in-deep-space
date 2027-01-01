// What a computer shows, before it reaches the glass: 640 x 480 dots with letters in fields of 12 or 16 by 16.
// A program writes the whole page anew in every picture, and only the fields that have changed are painted:
//   screen.print(2, 4, 'HELLO', BRIGHT)     column, row, words, ink, paper
//   screen.button(2, 6, 'STATUS', '1')      the same, and a tap on it is as good as pressing that key
//   screen.pen                              for drawings, once screen.wipe(...) has cleared the space for them
import { letterRow, placeOf } from './letters.js'

export const WIDE = 640
export const HIGH = 480
export const ROWS = 30

// inks. On a tube of one colour they are shades of it
export const BLACK = 0
export const BLUE = 1
export const RED = 2
export const PINK = 3
export const GREEN = 4
export const CYAN = 5
export const YELLOW = 6
export const BRIGHT = 7
export const DIM = 8
export const TEXT = 9
const COLOURS = ['#000', '#2a3bc4', '#f2453c', '#e45fe0', '#45d95a', '#56dcea', '#f4e45a', '#fff', '#777c84', '#c9ccd2']
const SHADES = ['#000', '#6a6a6a', '#8c8c8c', '#9a9a9a', '#bdbdbd', '#cfcfcf', '#e6e6e6', '#fff', '#5e5e5e', '#b4b4b4']

export class Screen {
  // wide: 12 gives 53 letters to a line, 16 gives 40
  constructor({ wide = 12, fat = false, colour = false }) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = WIDE
    this.canvas.height = HIGH
    // it stays with the processor. Fetched back from the graphics chip for every picture it cost 7 to 16 ms
    this.pen = this.canvas.getContext('2d', { willReadFrequently: true })
    this.touched = [0, HIGH] // the rows painted since they were last sent
    this.wide = wide
    this.columns = Math.floor(WIDE / wide)
    this.left = Math.floor((WIDE - this.columns * wide) / 2)
    this.inks = colour ? COLOURS : SHADES
    this.rows = this.inks.map(ink => letterRow(wide, ink, fat))
    const fields = this.columns * ROWS
    this.now = new Uint16Array(fields) // letter and inks in one number
    this.shown = new Uint16Array(fields).fill(65535)
    this.buttons = []
    this.limit = Infinity
    this.under = null
  }

  begin() {
    this.now.fill(0)
    this.buttons.length = 0
    this.limit = Infinity
    this.edge = null
  }

  put(column, row, place, ink, paper) {
    if (column < 0 || row < 0 || column >= this.columns || row >= ROWS) return
    this.now[row * this.columns + column] = place + 1 | ink << 8 | paper << 12
  }

  print(column, row, words, ink = TEXT, paper = BLACK) {
    for (const letter of String(words)) {
      if (this.limit <= 0) return
      if (letter !== ' ' && --this.limit <= 0) this.edge = [column, row]
      this.put(column++, row, placeOf(letter), ink, paper)
    }
  }

  middle(row, words, ink, paper) {
    this.print(Math.floor((this.columns - words.length) / 2), row, words, ink, paper)
  }

  right(column, row, words, ink, paper) { // ends at that column
    this.print(column - String(words).length, row, words, ink, paper)
  }

  bar(row, ink, paper, from = 0, to = this.columns) { // a stripe to write on
    for (let column = from; column < to; column++) this.put(column, row, 0, ink, paper)
  }

  button(column, row, words, key, ink = TEXT, paper = BLACK, tall = 1) {
    const button = { column, row, wide: words.length, tall, key }
    this.buttons.push(button)
    const over = this.under && this.hit(button, ...this.under)
    this.print(column, row, words, over ? BLACK : ink, over ? BRIGHT : paper)
  }

  area(column, row, wide, tall, key) { // a place to tap without words of its own
    this.buttons.push({ column, row, wide, tall, key })
  }

  hit({ column, row, wide, tall }, x, y) {
    const at = (x - this.left) / this.wide
    return at >= column - .5 && at < column + wide + .5 && y / 16 >= row - .25 && y / 16 < row + tall + .25
  }

  keyAt(x, y) {
    return this.buttons.findLast(button => this.hit(button, x, y))?.key
  }

  box(column, row, wide, tall, ink = DIM) {
    const line = '─'.repeat(wide - 2)
    this.print(column, row, `┌${line}┐`, ink)
    for (let i = 1; i < tall - 1; i++) {
      this.print(column, row + i, '│', ink)
      this.print(column + wide - 1, row + i, '│', ink)
    }
    this.print(column, row + tall - 1, `└${line}┘`, ink)
  }

  // 0 to 1 as a row of blocks
  meter(column, row, wide, share, ink = TEXT) {
    const full = Math.round(Math.max(0, Math.min(1, share)) * wide)
    this.print(column, row, '■'.repeat(full), ink)
    this.print(column + full, row, '▫'.repeat(wide - full), DIM)
  }

  // lines broken where words end
  paragraph(column, row, words, wide = this.columns - column * 2, ink = TEXT) {
    for (const line of wrap(words, wide)) this.print(column, row++, line, ink)
    return row
  }

  touch(y, height) {
    this.touched = [Math.max(0, Math.min(this.touched[0], y)), Math.min(HIGH, Math.max(this.touched[1], y + height))]
  }

  // the dots of those rows, for the graphics chip: { y, height, data }, or nothing
  taken() {
    const [y, end] = this.touched
    if (end <= y) return null
    this.touched = [HIGH, 0]
    return { y, height: end - y, data: this.pen.getImageData(0, y, WIDE, end - y).data }
  }

  // paints what has changed. A program that draws calls it itself, once its letters stand, and draws after that
  flush() {
    this.flushed = true
    const { pen, wide, left, columns } = this
    for (let i = 0; i < this.now.length; i++) {
      const field = this.now[i]
      if (field === this.shown[i]) continue
      this.shown[i] = field
      this.touch(Math.floor(i / columns) * 16, 16)
      const x = left + i % columns * wide
      const y = Math.floor(i / columns) * 16
      pen.fillStyle = this.inks[field >> 12]
      pen.fillRect(x, y, wide, 16)
      const place = (field & 255) - 1
      if (place > 0) pen.drawImage(this.rows[field >> 8 & 15], place * wide, 0, wide, 16, x, y, wide, 16)
    }
  }

  // clears a space for a drawing and gives the pen, set to the machine's own ink. The fields below are painted again
  // when letters come back
  wipe(x = 0, y = 0, width = WIDE, height = HIGH) {
    const { pen, columns } = this
    this.touch(y, height)
    for (let row = Math.floor(y / 16); row < Math.min(ROWS, Math.ceil((y + height) / 16)); row++) {
      const from = Math.max(0, Math.floor((x - this.left) / this.wide))
      const to = Math.min(columns, Math.ceil((x + width - this.left) / this.wide))
      this.shown.fill(65535, row * columns + from, row * columns + to)
    }
    pen.globalAlpha = 1
    pen.fillStyle = '#000'
    pen.fillRect(x, y, width, height)
    pen.fillStyle = pen.strokeStyle = this.inks[BRIGHT]
    pen.lineWidth = 2
    pen.lineJoin = 'round'
    return pen
  }

  letter(words, x, y, ink = TEXT, size = 1) { // words in a drawing, at any place
    const row = this.rows[ink]
    for (const letter of String(words)) {
      this.pen.drawImage(row, placeOf(letter) * this.wide, 0, this.wide, 16, x, y, this.wide * size, 16 * size)
      x += this.wide * size
    }
  }
}

export function wrap(words, wide) {
  const lines = []
  for (const part of String(words).split('\n')) {
    let line = /^ */.exec(part)[0]
    let empty = true
    for (const word of part.slice(line.length).split(/(?<=\S) /)) {
      if (!empty && line.length + word.length + 1 > wide) {
        lines.push(line)
        line = word
      } else line += (empty ? '' : ' ') + word
      empty = false
    }
    lines.push(line)
  }
  return lines
}
