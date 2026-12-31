// Canvas-drawn atlas: 16 CRT screens (rows 0-3) and 16 paper/gauge/sign cells (rows 4-7).
import { drawPrint } from './prints.js'
import { GLYPHS } from '../ship/signs.js'
import { Dice } from '../lib/chance.js'

export function drawAtlas() {
  const cv = document.createElement('canvas')
  cv.width = 1024
  cv.height = 2560
  const x = cv.getContext('2d')
  const r = new Dice(77)
  x.fillStyle = '#000'
  x.fillRect(0, 0, 1024, 2560)
  const W = ['PRESSURE', 'COOLANT', 'SCRUBBER', 'BUS A', 'BUS B', 'DECK SEAL', 'RECLAIM', 'BIOMASS', 'CREW', 'DRIVE',
    'NAV', 'HULL TEMP', 'O2 PART', 'CO2 PPM']
  const S = ['NOMINAL', 'FAULT', 'OFFLINE', 'LOW', 'NO CARRIER', '-- --', 'OVERGROWN?', 'MANUAL']
  for (let i = 1; i < 16; i++) {
    x.save()
    x.translate((i % 4) * 256, (i / 4 | 0) * 256)
    x.beginPath()
    x.rect(0, 0, 256, 256)
    x.clip()
    x.fillStyle = x.strokeStyle = '#fff'
    x.font = 'bold 15px monospace'
    const k = i % 6
    x.fillRect(12, 12, 232, 20)
    x.fillStyle = '#000'
    x.fillText(['EREBOS LSS-4', 'SHIPNET', 'POWER RING', 'DECK MAP', 'LOG', 'CARRIER'][k], 18, 27)
    x.fillStyle = '#ddd'
    if (k === 0 || k === 2) {
      for (let j = 0; j < 11; j++) {
        x.fillText(r.pick(W), 14, 54 + j * 18)
        x.fillText(r.pick(S), 134, 54 + j * 18)
      }
    } else if (k === 1) {
      x.lineWidth = 2
      for (let g = 0; g < 3; g++) {
        x.strokeRect(14, 44 + g * 68, 228, 58)
        x.beginPath()
        let y = 30
        for (let q = 0; q < 228; q += 4) {
          y += r.r(-7, 7)
          y = Math.max(6, Math.min(52, y))
          q ? x.lineTo(14 + q, 44 + g * 68 + y) : x.moveTo(14, 44 + g * 68 + y)
        }
        x.stroke()
      }
    } else if (k === 3) {
      x.lineWidth = 2
      for (let q = 0; q < 26; q++) {
        const a = 14 + r.i(0, 13) * 16
        const b = 44 + r.i(0, 11) * 16
        x.strokeRect(a, b, r.i(1, 3) * 16, r.i(1, 3) * 16)
      }
      x.fillRect(118, 140, 9, 9)
    } else if (k === 4) {
      for (let j = 0; j < 11; j++) {
        let s = ''
        for (let q = r.i(8, 24); q--;) {
          s += r.chance(.18) ? ' ' : String.fromCharCode(97 + r.i(0, 25))
        }
        x.fillText('> ' + s, 14, 54 + j * 18)
      }
    } else {
      x.font = 'bold 26px monospace'
      x.fillText('ARE YOU', 60, 116)
      x.fillText('STILL THERE', 34, 146)
      x.font = 'bold 15px monospace'
      x.fillText('[Y/N] _', 92, 186)
    }
    x.restore()
  }
  for (let i = 0; i < 16; i++) {
    x.save()
    x.translate((i % 4) * 256, (4 + (i / 4 | 0)) * 256)
    x.beginPath()
    x.rect(0, 0, 256, 256)
    x.clip()
    x.fillStyle = '#e9e2cf'
    x.fillRect(0, 0, 256, 256)
    if (i < 3) {
      x.fillStyle = '#333'
      x.font = 'bold 14px monospace'
      x.fillText(['MAINTENANCE ORDER', 'PERSONAL', 'RATION CARD'][i], 20, 34)
      for (let j = 0; j < 12; j++) {
        let q = 20
        while (q < 220) {
          const w = r.r(6, 34)
          x.fillRect(q, 54 + j * 15, w, i === 1 ? 2 + r.f() * 2 : 5)
          q += w + 6
          if (r.chance(.08)) break
        }
      }
    }
    if (i === 3) {
      x.translate(128, 128)
      x.strokeStyle = '#111'
      x.lineWidth = 5
      for (let a = -4; a <= 4; a++) {
        x.save()
        x.rotate(a * .55)
        x.beginPath()
        x.moveTo(0, -108)
        x.lineTo(0, -86)
        x.stroke()
        x.restore()
      }
      x.rotate(1.1)
      x.strokeStyle = '#b32215'
      x.beginPath()
      x.moveTo(0, 14)
      x.lineTo(0, -92)
      x.stroke()
    }
    if (i > 7) {
      drawPrint(x, i, r)
    } else if (i >= 4) {
      const [bg, fg, t] =
        [['#d9a520', '#111', 'CAUTION'], ['#a32018', '#eee', 'SEAL IN'], ['#2a5a48', '#eee', 'EREBOS'], ['#ddd6c0',
          '#222', 'DECK']][i % 4]
      x.fillStyle = bg
      x.fillRect(0, 0, 256, 256)
      x.fillStyle = fg
      x.font = 'bold 46px sans-serif'
      x.fillText(t, 14, 110)
      x.font = '22px sans-serif'
      x.fillText('KEEP CLEAR OF', 16, 160)
      x.fillText('PRESSURE DOOR', 16, 190)
      x.fillRect(14, 215, 228, 12)
    }
    x.restore()
  }
  // sign lettering
  x.fillStyle = x.strokeStyle = '#fff'
  x.textAlign = 'center'
  x.textBaseline = 'alphabetic'
  x.lineJoin = 'miter'
  for (let i = 0; i < GLYPHS.length; i++) {
    const ch = GLYPHS[i]
    const a = '←→↑↓'.indexOf(ch)
    x.save()
    x.translate((i % 16) * 64 + 32, 2048 + (i >> 4) * 128 + 64)
    if (a >= 0) {
      x.rotate([-1.5708, 1.5708, 0, 3.1416][a])
      x.lineWidth = 10
      x.beginPath()
      x.moveTo(0, 28)
      x.lineTo(0, -22)
      x.moveTo(-20, -2)
      x.lineTo(0, -24)
      x.lineTo(20, -2)
      x.stroke()
    } else {
      x.font = '700 92px "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif'
      const m = Math.max(1, x.measureText(ch).width)
      x.scale(Math.min(1, 52 / m), 1)
      x.fillText(ch, 0, 33)
    }
    x.restore()
  }
  return cv
}
