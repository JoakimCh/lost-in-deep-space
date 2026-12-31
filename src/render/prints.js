// What people printed and hung up: eight sheets, drawn for a square and hung three wide to four high, so lettering is
// set a little broad.
const F = '"Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif'
const S = 'Georgia,"Times New Roman",serif'

export function drawPrint(x, i, r) { // x: canvas context moved to the sheet, 256 x 256
  const mid = (t, y, font, w = 236) => {
    x.font = font
    const k = Math.min(1.3, w / Math.max(1, x.measureText(t).width))
    x.save()
    x.translate(128, y)
    x.scale(k, 1)
    x.textAlign = 'center'
    x.fillText(t, 0, 0)
    x.restore()
  }
  const bg = c => {
    x.fillStyle = c
    x.fillRect(0, 0, 256, 256)
  }
  const ell = (a, b, c, d) => {
    x.beginPath()
    x.ellipse(a, b, c, d, 0, 0, 7)
    x.fill()
  }
  if (i === 8) {
    bg('#e4dcc4')
    x.fillStyle = '#1c1a17'
    mid('THE EREBOS EVENING', 30, `700 25px ${S}`)
    x.fillRect(10, 38, 236, 2)
    mid('BEANS: BEST YEAR YET', 66, `700 24px ${F}`)
    x.fillStyle = '#6d675a'
    x.fillRect(12, 78, 128, 84)
    x.fillStyle = '#cfc7b0'
    ell(56, 108, 13, 15)
    ell(92, 104, 13, 15)
    x.fillRect(38, 124, 34, 38)
    x.fillStyle = '#2b2823'
    x.fillRect(76, 120, 34, 42)
    x.fillStyle = '#403c34'
    for (const [a, b, n] of [[150, 80, 14], [12, 172, 12], [92, 172, 12], [172, 172, 12]]) {
      for (let j = 0; j < n; j++) {
        if (b + j * 6.2 < 248) {
          x.fillRect(a, b + j * 6.2, (a === 150 ? 94 : 72) * (j % 5 === 4 ? r.r(.3, .8) : r.r(.92, 1)), 2.6)
        }
      }
    }
  }
  if (i === 9) {
    bg('#efe7cf')
    x.fillStyle = '#1d1b18'
    mid('HAVE YOU SEEN HIM?', 36, `700 27px ${F}`)
    x.fillStyle = '#b86a2c'
    ell(128, 118, 50, 46)
    for (const s of [-1, 1]) {
      x.beginPath()
      x.moveTo(128 + s * 48, 104)
      x.lineTo(128 + s * 42, 52)
      x.lineTo(128 + s * 12, 78)
      x.fill()
    }
    x.strokeStyle = '#7a3f16'
    x.lineWidth = 5
    for (const a of [-16, 0, 16]) {
      x.beginPath()
      x.moveTo(128 + a, 76)
      x.lineTo(128 + a * .7, 94)
      x.stroke()
    }
    x.fillStyle = '#e9e2a0'
    ell(108, 114, 11, 9)
    ell(148, 114, 11, 9)
    x.fillStyle = '#15120f'
    ell(108, 114, 3.4, 8)
    ell(148, 114, 3.4, 8)
    x.beginPath()
    x.moveTo(121, 130)
    x.lineTo(135, 130)
    x.lineTo(128, 138)
    x.fill()
    x.strokeStyle = '#1d1b18'
    x.lineWidth = 1.6
    for (const s of [-1, 1]) {
      for (const a of [-7, 0, 7]) {
        x.beginPath()
        x.moveTo(128 + s * 16, 136 + a * .4)
        x.lineTo(128 + s * 66, 130 + a * 1.8)
        x.stroke()
      }
    }
    x.fillStyle = '#1d1b18'
    mid('ANSWERS TO BISCUIT', 196, `700 22px ${F}`)
    mid('OR TO A TIN BEING OPENED', 219, `400 17px ${F}`)
    mid('LEAVE WORD AT THE LAUNDRY', 241, `400 17px ${F}`)
  }
  if (i === 10) {
    const g = x.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#1e2f4a')
    g.addColorStop(.5, '#c8572a')
    g.addColorStop(.62, '#f0b04a')
    g.addColorStop(.63, '#20303a')
    g.addColorStop(1, '#0c1216')
    x.fillStyle = g
    x.fillRect(0, 0, 256, 256)
    x.fillStyle = '#ffe2a0'
    ell(128, 132, 36, 34)
    x.fillStyle = '#20303a'
    x.fillRect(0, 160, 256, 96)
    x.fillStyle = '#e0913c'
    for (let j = 0; j < 8; j++) x.fillRect(128 - 30 + j * 3, 166 + j * 8, 60 - j * 6, 2.5)
    x.fillStyle = '#0b0d0f'
    x.fillRect(168, 128, 5, 34)
    ell(170, 124, 5, 6)
    x.fillRect(180, 134, 4, 28)
    ell(182, 131, 4, 5)
    x.fillStyle = '#fbeccb'
    mid('THE LAST SUMMER', 40, `700 34px ${S}`)
    mid('A PICTURE FROM HOME', 62, `400 16px ${F}`)
    mid('TONIGHT  20:00', 246, `700 18px ${F}`, 200)
  }
  if (i === 11) {
    bg('#a33a24')
    x.strokeStyle = '#2a120c'
    x.lineWidth = 2
    x.beginPath()
    x.moveTo(0, 88)
    x.quadraticCurveTo(64, 122, 128, 92)
    x.quadraticCurveTo(192, 122, 256, 88)
    x.stroke()
    x.fillStyle = '#ffd98a'
    for (let j = 0; j < 9; j++) {
      const u = j / 8
      const y = 92 + 13 * Math.abs(Math.sin(u * 6.283))
      ell(8 + u * 240, y + 9, 7, 9)
    }
    x.fillStyle = '#f4e3c0'
    mid('HARVEST DANCE', 44, `700 36px ${F}`)
    mid('MESS HALL, AFTER THE LATE WATCH', 68, `400 17px ${F}`)
    x.fillStyle = '#2a120c'
    ell(104, 140, 11, 13)
    ell(150, 144, 11, 13)
    x.beginPath()
    x.moveTo(94, 154)
    x.lineTo(116, 154)
    x.lineTo(121, 222)
    x.lineTo(88, 222)
    x.fill()
    x.fillStyle = '#f0b04a'
    x.beginPath()
    x.moveTo(142, 158)
    x.lineTo(160, 158)
    x.lineTo(184, 222)
    x.lineTo(130, 222)
    x.fill()
    x.strokeStyle = '#2a120c'
    x.lineWidth = 6
    x.beginPath()
    x.moveTo(112, 162)
    x.lineTo(130, 176)
    x.lineTo(147, 164)
    x.stroke()
    x.fillStyle = '#f4e3c0'
    mid('BRING YOUR OWN CUP', 245, `700 18px ${F}`, 210)
  }
  if (i === 12) {
    bg('#e3dfd0')
    x.fillStyle = '#1b3a4a'
    x.fillRect(0, 0, 256, 44)
    x.fillStyle = '#efe9d6'
    mid('EREBOS TRANSIT', 31, `700 28px ${F}`)
    x.fillStyle = '#26241f'
    x.font = `700 15px ${F}`
    x.textAlign = 'left'
    ;['TO THE BOW', 'TO THE STERN'].forEach((t, k) => x.fillText(t, 16 + k * 122, 66))
    x.font = '14px monospace'
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < 9; j++) {
        x.fillText(
          `${String(5 + j * 2).padStart(2, '0')}:${String((j * 17 + k * 23) % 60).padStart(2, '0')}  ${
            String(6 + j * 2).padStart(2, '0')
          }:${String((j * 11 + k * 31) % 60).padStart(2, '0')}`,
          16 + k * 122,
          86 + j * 16.5
        )
      }
    }
    x.fillRect(126, 54, 1.5, 172)
    x.fillStyle = '#a32018'
    mid('LET THE CHILDREN SIT BY THE WINDOW', 246, `700 15px ${F}`)
  }
  if (i === 13) {
    const g = x.createLinearGradient(0, 0, 0, 200)
    g.addColorStop(0, '#0f1c33')
    g.addColorStop(1, '#7ba38f')
    x.fillStyle = g
    x.fillRect(0, 0, 256, 256)
    x.fillStyle = '#e8d9b0'
    ell(188, 66, 27, 26)
    x.fillStyle = '#c9b98e'
    ell(181, 60, 6, 5)
    ell(196, 74, 8, 6)
    x.fillStyle = '#4f7a63'
    x.beginPath()
    x.moveTo(0, 172)
    x.lineTo(54, 116)
    x.lineTo(98, 160)
    x.lineTo(150, 104)
    x.lineTo(256, 176)
    x.lineTo(256, 256)
    x.lineTo(0, 256)
    x.fill()
    x.fillStyle = '#2d5140'
    x.beginPath()
    x.moveTo(0, 196)
    x.quadraticCurveTo(120, 150, 256, 200)
    x.lineTo(256, 256)
    x.lineTo(0, 256)
    x.fill()
    x.fillStyle = '#f0e6c8'
    x.fillRect(118, 162, 3, 12)
    ell(119.5, 159, 3, 3.6)
    x.fillRect(127, 166, 3, 9)
    ell(128.5, 163.500, 2.6, 3)
    mid('THEY WILL WALK HERE', 222, `700 25px ${F}`)
    mid('WE CARRY THEM', 245, `400 19px ${F}`, 190)
  }
  if (i === 14) {
    bg('#cfe0dc')
    x.fillStyle = '#1f6f86'
    x.beginPath()
    x.moveTo(128, 44)
    x.bezierCurveTo(140, 86, 176, 112, 176, 144)
    x.arc(128, 144, 48, 0, Math.PI)
    x.bezierCurveTo(80, 112, 116, 86, 128, 44)
    x.fill()
    x.strokeStyle = '#cfe0dc'
    x.lineWidth = 6
    x.beginPath()
    x.arc(128, 142, 26, .5, 5.2)
    x.stroke()
    x.fillStyle = '#cfe0dc'
    x.beginPath()
    x.moveTo(132, 108)
    x.lineTo(152, 118)
    x.lineTo(136, 132)
    x.fill()
    x.fillStyle = '#17343d'
    mid('EVERY DROP COMES BACK', 32, `700 25px ${F}`)
    mid('SO WILL YOU. GOOD NIGHT.', 234, `400 20px ${F}`)
  }
  if (i === 15) {
    bg('#f3eedd')
    x.lineCap = 'round'
    const ln = (c, w, ...p) => {
      x.strokeStyle = c
      x.lineWidth = w
      x.beginPath()
      p.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](a + r.r(-1.5, 1.5), b + r.r(-1.5, 1.5)))
      x.stroke()
    }
    for (let k = 0; k < 26; k++) {
      ln('#5f9a3e', 5, [6 + k * 9.6, 236], [10 + k * 9.6, 214 + r.r(-6, 6)])
    }
    x.fillStyle = '#f0b21c'
    ell(42, 46, 21, 20)
    for (let k = 0; k < 9; k++) {
      ln('#f0b21c', 4, [42 + Math.cos(k * .7) * 28, 46 + Math.sin(k * .7) * 27], [42 + Math.cos(k * .7) * 40,
        46 + Math.sin(k * .7) * 39])
    }
    ln('#b5442c', 5, [142, 214], [142, 152], [214, 152], [214, 214], [142, 214])
    ln('#7a3a8a', 5, [132, 154], [178, 108], [224, 154])
    ln('#333', 4, [170, 214], [170, 184], [188, 184], [188, 214])
    for (const [a, h, c] of [[52, 58, '#2b5fa8'], [82, 52, '#b5442c'], [108, 32, '#2f8a58']]) {
      const y = 214
      ln(c, 5, [a, y - h * .38], [a, y - h * .75])
      ln(c, 4, [a - 9, y], [a, y - h * .38], [a + 9, y])
      ln(c, 4, [a - 12, y - h * .55], [a + 12, y - h * .55])
      x.strokeStyle = '#333'
      x.lineWidth = 3
      x.beginPath()
      x.arc(a, y - h * .9, 7, 0, 7)
      x.stroke()
    }
    x.fillStyle = '#5a5a5a'
    x.font = '700 21px "Comic Sans MS","Chalkboard SE",cursive'
    x.textAlign = 'left'
    x.fillText('when we get there', 74, 66)
  }
}
