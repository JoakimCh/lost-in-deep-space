// What is printed, screwed and stuck on the front of a computer. The cases themselves: src/ship/screens.js
import { diceFor } from '../lib/chance.js'
import { SHORT } from '../ship/names.js'

export const LIP = .085 // the black slope between glass and case

const NOTES = {
  any: ['ASK FIRST', 'DO NOT TILT', 'TAP HERE\nIF IT STICKS', 'BACK IN\nFIVE MINUTES', 'NO SOUP\nNEAR THIS'],
  own: ['BED BY NINE!', 'MY TURN\nAFTER YOU', 'HIGH SCORE:\nMINE'],
  desk: ['FORM 11\nIN TRAY 2', 'CALL THE\nPLUMBER'],
  grow: ['BEANS\nTHURSDAY', 'BED 4 LIKES\nMUSIC'],
  med: ['SMILE'],
  dump: ['DO NOT\nDUST', 'IT KNOWS'],
  ring: ['LEAVE BUS B\nALONE']
}

// All of that as a picture as wide and high as the case.
// place(x, y): from the middle of the glass, in halves of its height, to dots in the picture
export function decals(body, system, sid, wide, high, glass) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round(1024 * high / wide)
  const pen = canvas.getContext('2d')
  const dice = diceFor('stuck on it', sid)
  const scale = 1024 / wide
  const place = (x, y) => [(x + wide / 2) * scale, (y + 1 + LIP + body.sides[1]) * scale]
  const light = body.tint[0] + body.tint[1] + body.tint[2] > 1.2
  const print = light ? 'rgba(30,34,34,.8)' : 'rgba(215,215,200,.75)'
  const low = 1 + LIP + body.sides[2] * .5
  // the maker's name on a small plate
  const [nameX, nameY] = place(-glass, low)
  pen.font = `700 ${.085 * scale}px system-ui, sans-serif`
  pen.textBaseline = 'middle'
  pen.fillStyle = print
  if ('letterSpacing' in pen) pen.letterSpacing = `${.02 * scale}px`
  pen.fillText(body.make, nameX, nameY)
  const nameWide = pen.measureText(body.make).width
  if ('letterSpacing' in pen) pen.letterSpacing = '0px'
  pen.font = `500 ${.045 * scale}px system-ui, sans-serif`
  pen.fillText(`No. ${body.number}`, nameX + nameWide + .05 * scale, nameY)
  // screws, each turned its own way
  if (body.screws) {
    for (const [side, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const [x0, y0] = place(side * (wide / 2 - .085),
        y < 0 ? .085 - 1 - LIP - body.sides[1] : 1 + LIP + body.sides[2] - .085)
      const radius = .034 * scale
      const shine = pen.createRadialGradient(x0 - radius * .4, y0 - radius * .4, 0, x0, y0, radius)
      shine.addColorStop(0, '#a7aaa2')
      shine.addColorStop(1, '#2d302d')
      pen.fillStyle = shine
      pen.beginPath()
      pen.arc(x0, y0, radius, 0, 7)
      pen.fill()
      pen.save()
      pen.translate(x0, y0)
      pen.rotate(dice.between(0, 3))
      pen.fillStyle = '#0d0f0d'
      pen.fillRect(-radius * .8, -radius * .13, radius * 1.6, radius * .26)
      pen.restore()
    }
  }
  // two knobs with a mark
  const [knobX, knobY] = place(glass - .42, low)
  ;[0, .17].forEach((shift, i) => {
    const x = knobX + shift * scale
    const radius = .058 * scale
    pen.fillStyle = 'rgba(0,0,0,.45)'
    pen.beginPath()
    pen.arc(x, knobY + radius * .22, radius * 1.12, 0, 7)
    pen.fill()
    const shine = pen.createLinearGradient(0, knobY - radius, 0, knobY + radius)
    shine.addColorStop(0, '#55595a')
    shine.addColorStop(1, '#17191a')
    pen.fillStyle = shine
    pen.beginPath()
    pen.arc(x, knobY, radius, 0, 7)
    pen.fill()
    const angle = dice.between(-2.2, 2.2)
    pen.strokeStyle = '#d8d8cc'
    pen.lineWidth = radius * .16
    pen.beginPath()
    pen.moveTo(x + Math.sin(angle) * radius * .3, knobY - Math.cos(angle) * radius * .3)
    pen.lineTo(x + Math.sin(angle) * radius * .85, knobY - Math.cos(angle) * radius * .85)
    pen.stroke()
    pen.fillStyle = print
    pen.font = `600 ${.032 * scale}px system-ui, sans-serif`
    pen.textAlign = 'center'
    pen.fillText(['LIGHT', 'FOCUS'][i], x, knobY + radius * 1.55)
    pen.textAlign = 'left'
  })
  // a yellow note or a strip of tape somebody wrote on
  const words = dice.chance(.5) ? dice.pick([...NOTES[system] || [], ...NOTES.any]) : dice.chance(.4)
    ? dice.pick(SHORT)
    : ''
  if (words) {
    const lines = words.split('\n')
    const tape = lines.length === 1 && words.length < 6
    const wideNote = (tape ? .3 : .42) * scale
    const highNote = tape ? .085 * scale : (.1 + lines.length * .075) * scale
    // on the edge of the case, never on the glass
    const [x0, y0] = tape
      ? place(dice.between(-.5, .1), low)
      : place(dice.between(-.9, .2), -1 - LIP - body.sides[1] * .5)
    pen.save()
    pen.translate(x0, y0)
    pen.rotate(dice.between(-.05, .05))
    if (!tape) pen.scale(.62, .62)
    pen.shadowColor = 'rgba(0,0,0,.55)'
    pen.shadowBlur = 7
    pen.shadowOffsetY = 3
    pen.fillStyle = tape ? '#c9c2a8' : dice.pick(['#c9b65a', '#b9b79c', '#b7a08f'])
    pen.fillRect(-wideNote / 2, -highNote / 2, wideNote, highNote)
    pen.shadowColor = 'transparent'
    pen.fillStyle = '#23211d'
    pen.textAlign = 'center'
    pen.font = `${.062 * scale}px "Segoe Print", "Bradley Hand", "Comic Neue", cursive`
    lines.forEach((line, i) => pen.fillText(line, 0, (i - (lines.length - 1) / 2) * .075 * scale, wideNote * .92))
    pen.restore()
  }
  return canvas
}
