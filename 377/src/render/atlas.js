// Canvas-drawn atlas: 16 CRT screens (rows 0-3) and 16 paper/gauge/sign cells (rows 4-7).
import { drawPrint } from './prints.js'
import { GLYPHS } from '../ship/signs.js'
import { Dice } from '../lib/chance.js'

export function drawAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 2560
  const pen = canvas.getContext('2d')
  const dice = new Dice(77)
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, 1024, 2560)
  const NAMES = ['PRESSURE', 'COOLANT', 'SCRUBBER', 'BUS A', 'BUS B', 'DECK SEAL', 'RECLAIM', 'BIOMASS', 'CREW',
    'DRIVE', 'NAV', 'HULL TEMP', 'O2 PART', 'CO2 PPM']
  const STATES = ['NOMINAL', 'FAULT', 'OFFLINE', 'LOW', 'NO CARRIER', '-- --', 'OVERGROWN?', 'MANUAL']
  for (let i = 1; i < 16; i++) {
    pen.save()
    pen.translate((i % 4) * 256, (i / 4 | 0) * 256)
    pen.beginPath()
    pen.rect(0, 0, 256, 256)
    pen.clip()
    pen.fillStyle = pen.strokeStyle = '#fff'
    pen.font = 'bold 15px monospace'
    const kind = i % 6
    pen.fillRect(12, 12, 232, 20)
    pen.fillStyle = '#000'
    pen.fillText(['EREBOS LSS-4', 'SHIPNET', 'POWER RING', 'DECK MAP', 'LOG', 'CARRIER'][kind], 18, 27)
    pen.fillStyle = '#ddd'
    if (kind === 0 || kind === 2) {
      for (let j = 0; j < 11; j++) {
        pen.fillText(dice.pick(NAMES), 14, 54 + j * 18)
        pen.fillText(dice.pick(STATES), 134, 54 + j * 18)
      }
    } else if (kind === 1) {
      pen.lineWidth = 2
      for (let step = 0; step < 3; step++) {
        pen.strokeRect(14, 44 + step * 68, 228, 58)
        pen.beginPath()
        let y = 30
        for (let index = 0; index < 228; index += 4) {
          y += dice.between(-7, 7)
          y = Math.max(6, Math.min(52, y))
          index ? pen.lineTo(14 + index, 44 + step * 68 + y) : pen.moveTo(14, 44 + step * 68 + y)
        }
        pen.stroke()
      }
    } else if (kind === 3) {
      pen.lineWidth = 2
      for (let index = 0; index < 26; index++) {
        const left = 14 + dice.whole(0, 13) * 16
        const top = 44 + dice.whole(0, 11) * 16
        pen.strokeRect(left, top, dice.whole(1, 3) * 16, dice.whole(1, 3) * 16)
      }
      pen.fillRect(118, 140, 9, 9)
    } else if (kind === 4) {
      for (let j = 0; j < 11; j++) {
        let text = ''
        for (let index = dice.whole(8, 24); index--;) {
          text += dice.chance(.18) ? ' ' : String.fromCharCode(97 + dice.whole(0, 25))
        }
        pen.fillText('> ' + text, 14, 54 + j * 18)
      }
    } else {
      pen.font = 'bold 26px monospace'
      pen.fillText('ARE YOU', 60, 116)
      pen.fillText('STILL THERE', 34, 146)
      pen.font = 'bold 15px monospace'
      pen.fillText('[Y/N] _', 92, 186)
    }
    pen.restore()
  }
  for (let i = 0; i < 16; i++) {
    pen.save()
    pen.translate((i % 4) * 256, (4 + (i / 4 | 0)) * 256)
    pen.beginPath()
    pen.rect(0, 0, 256, 256)
    pen.clip()
    pen.fillStyle = '#e9e2cf'
    pen.fillRect(0, 0, 256, 256)
    if (i < 3) {
      pen.fillStyle = '#333'
      pen.font = 'bold 14px monospace'
      pen.fillText(['MAINTENANCE ORDER', 'PERSONAL', 'RATION CARD'][i], 20, 34)
      for (let j = 0; j < 12; j++) {
        let penY = 20
        while (penY < 220) {
          const width = dice.between(6, 34)
          pen.fillRect(penY, 54 + j * 15, width, i === 1 ? 2 + dice.random() * 2 : 5)
          penY += width + 6
          if (dice.chance(.08)) break
        }
      }
    }
    if (i === 3) {
      pen.translate(128, 128)
      pen.strokeStyle = '#111'
      pen.lineWidth = 5
      for (let index = -4; index <= 4; index++) {
        pen.save()
        pen.rotate(index * .55)
        pen.beginPath()
        pen.moveTo(0, -108)
        pen.lineTo(0, -86)
        pen.stroke()
        pen.restore()
      }
      pen.rotate(1.1)
      pen.strokeStyle = '#b32215'
      pen.beginPath()
      pen.moveTo(0, 14)
      pen.lineTo(0, -92)
      pen.stroke()
    }
    if (i > 7) {
      drawPrint(pen, i, dice)
    } else if (i >= 4) {
      const [ground, ink, title, ...lines] =
        [['#d9a520', '#111', 'CAUTION', 'KEEP CLEAR OF', 'MOVING DOORS'], ['#a32018', '#eee', 'IN A FIRE',
          'CLOSE THE DOORS', 'CALL THE WATCH'], ['#2a5a48', '#eee', 'EREBOS', 'LEAVE IT AS YOU', 'WISH TO FIND IT'], [
          '#ddd6c0',
          '#222',
          'LIGHTS',
          'OFF WHEN YOU ARE',
          'THE LAST ONE OUT'
        ]][i % 4]
      pen.fillStyle = ground
      pen.fillRect(0, 0, 256, 256)
      pen.fillStyle = ink
      pen.font = 'bold 46px sans-serif'
      pen.fillText(title, 14, 110, 228)
      pen.font = '22px sans-serif'
      lines.forEach((line, row) => pen.fillText(line, 16, 160 + row * 30, 224))
      pen.fillRect(14, 215, 228, 12)
    }
    pen.restore()
  }
  // sign lettering
  pen.fillStyle = pen.strokeStyle = '#fff'
  pen.textAlign = 'center'
  pen.textBaseline = 'alphabetic'
  pen.lineJoin = 'miter'
  for (let i = 0; i < GLYPHS.length; i++) {
    const glyph = GLYPHS[i]
    const arrow = '←→↑↓'.indexOf(glyph)
    pen.save()
    pen.translate((i % 16) * 64 + 32, 2048 + (i >> 4) * 128 + 64)
    if (arrow >= 0) {
      pen.rotate([-1.5708, 1.5708, 0, 3.1416][arrow])
      pen.lineWidth = 10
      pen.beginPath()
      pen.moveTo(0, 28)
      pen.lineTo(0, -22)
      pen.moveTo(-20, -2)
      pen.lineTo(0, -24)
      pen.lineTo(20, -2)
      pen.stroke()
    } else {
      pen.font = '700 92px "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif'
      const width = Math.max(1, pen.measureText(glyph).width)
      pen.scale(Math.min(1, 52 / width), 1)
      pen.fillText(glyph, 0, 33)
    }
    pen.restore()
  }
  return canvas
}
