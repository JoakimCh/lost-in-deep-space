// What people printed and hung up: eight sheets, drawn for a square and hung three wide to four high, so lettering is
// set a little broad.
const NARROW = '"Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif'
const SERIF = 'Georgia,"Times New Roman",serif'

export function drawPrint(pen, i, dice) { // pen: canvas context moved to the sheet, 256 x 256
  const mid = (text, y, font, width = 236) => {
    pen.font = font
    const stretch = Math.min(1.3, width / Math.max(1, pen.measureText(text).width))
    pen.save()
    pen.translate(128, y)
    pen.scale(stretch, 1)
    pen.textAlign = 'center'
    pen.fillText(text, 0, 0)
    pen.restore()
  }
  const fill = fillStyle => {
    pen.fillStyle = fillStyle
    pen.fillRect(0, 0, 256, 256)
  }
  const ell = (x, y, radiusX, radiusY) => {
    pen.beginPath()
    pen.ellipse(x, y, radiusX, radiusY, 0, 0, 7)
    pen.fill()
  }
  if (i === 8) {
    fill('#e4dcc4')
    pen.fillStyle = '#1c1a17'
    mid('THE EREBOS EVENING', 30, `700 25px ${SERIF}`)
    pen.fillRect(10, 38, 236, 2)
    mid('BEANS: BEST YEAR YET', 66, `700 24px ${NARROW}`)
    pen.fillStyle = '#6d675a'
    pen.fillRect(12, 78, 128, 84)
    pen.fillStyle = '#cfc7b0'
    ell(56, 108, 13, 15)
    ell(92, 104, 13, 15)
    pen.fillRect(38, 124, 34, 38)
    pen.fillStyle = '#2b2823'
    pen.fillRect(76, 120, 34, 42)
    pen.fillStyle = '#403c34'
    for (const [x, y, rows] of [[150, 80, 14], [12, 172, 12], [92, 172, 12], [172, 172, 12]]) {
      for (let j = 0; j < rows; j++) {
        if (y + j * 6.2 < 248) {
          pen.fillRect(x, y + j * 6.2,
            (x === 150 ? 94 : 72) * (j % 5 === 4 ? dice.between(.3, .8) : dice.between(.92, 1)), 2.6)
        }
      }
    }
  }
  if (i === 9) {
    fill('#efe7cf')
    pen.fillStyle = '#1d1b18'
    mid('HAVE YOU SEEN HIM?', 36, `700 27px ${NARROW}`)
    pen.fillStyle = '#b86a2c'
    ell(128, 118, 50, 46)
    for (const side of [-1, 1]) {
      pen.beginPath()
      pen.moveTo(128 + side * 48, 104)
      pen.lineTo(128 + side * 42, 52)
      pen.lineTo(128 + side * 12, 78)
      pen.fill()
    }
    pen.strokeStyle = '#7a3f16'
    pen.lineWidth = 5
    for (const place of [-16, 0, 16]) {
      pen.beginPath()
      pen.moveTo(128 + place, 76)
      pen.lineTo(128 + place * .7, 94)
      pen.stroke()
    }
    pen.fillStyle = '#e9e2a0'
    ell(108, 114, 11, 9)
    ell(148, 114, 11, 9)
    pen.fillStyle = '#15120f'
    ell(108, 114, 3.4, 8)
    ell(148, 114, 3.4, 8)
    pen.beginPath()
    pen.moveTo(121, 130)
    pen.lineTo(135, 130)
    pen.lineTo(128, 138)
    pen.fill()
    pen.strokeStyle = '#1d1b18'
    pen.lineWidth = 1.6
    for (const side of [-1, 1]) {
      for (const place of [-7, 0, 7]) {
        pen.beginPath()
        pen.moveTo(128 + side * 16, 136 + place * .4)
        pen.lineTo(128 + side * 66, 130 + place * 1.8)
        pen.stroke()
      }
    }
    pen.fillStyle = '#1d1b18'
    mid('ANSWERS TO BISCUIT', 196, `700 22px ${NARROW}`)
    mid('OR TO A TIN BEING OPENED', 219, `400 17px ${NARROW}`)
    mid('LEAVE WORD AT THE LAUNDRY', 241, `400 17px ${NARROW}`)
  }
  if (i === 10) {
    const linearGradient = pen.createLinearGradient(0, 0, 0, 256)
    linearGradient.addColorStop(0, '#1e2f4a')
    linearGradient.addColorStop(.5, '#c8572a')
    linearGradient.addColorStop(.62, '#f0b04a')
    linearGradient.addColorStop(.63, '#20303a')
    linearGradient.addColorStop(1, '#0c1216')
    pen.fillStyle = linearGradient
    pen.fillRect(0, 0, 256, 256)
    pen.fillStyle = '#ffe2a0'
    ell(128, 132, 36, 34)
    pen.fillStyle = '#20303a'
    pen.fillRect(0, 160, 256, 96)
    pen.fillStyle = '#e0913c'
    for (let j = 0; j < 8; j++) pen.fillRect(128 - 30 + j * 3, 166 + j * 8, 60 - j * 6, 2.5)
    pen.fillStyle = '#0b0d0f'
    pen.fillRect(168, 128, 5, 34)
    ell(170, 124, 5, 6)
    pen.fillRect(180, 134, 4, 28)
    ell(182, 131, 4, 5)
    pen.fillStyle = '#fbeccb'
    mid('THE LAST SUMMER', 40, `700 34px ${SERIF}`)
    mid('A PICTURE FROM HOME', 62, `400 16px ${NARROW}`)
    mid('TONIGHT  20:00', 246, `700 18px ${NARROW}`, 200)
  }
  if (i === 11) {
    fill('#a33a24')
    pen.strokeStyle = '#2a120c'
    pen.lineWidth = 2
    pen.beginPath()
    pen.moveTo(0, 88)
    pen.quadraticCurveTo(64, 122, 128, 92)
    pen.quadraticCurveTo(192, 122, 256, 88)
    pen.stroke()
    pen.fillStyle = '#ffd98a'
    for (let j = 0; j < 9; j++) {
      const u = j / 8
      const y = 92 + 13 * Math.abs(Math.sin(u * 6.283))
      ell(8 + u * 240, y + 9, 7, 9)
    }
    pen.fillStyle = '#f4e3c0'
    mid('HARVEST DANCE', 44, `700 36px ${NARROW}`)
    mid('MESS HALL, AFTER THE LATE WATCH', 68, `400 17px ${NARROW}`)
    pen.fillStyle = '#2a120c'
    ell(104, 140, 11, 13)
    ell(150, 144, 11, 13)
    pen.beginPath()
    pen.moveTo(94, 154)
    pen.lineTo(116, 154)
    pen.lineTo(121, 222)
    pen.lineTo(88, 222)
    pen.fill()
    pen.fillStyle = '#f0b04a'
    pen.beginPath()
    pen.moveTo(142, 158)
    pen.lineTo(160, 158)
    pen.lineTo(184, 222)
    pen.lineTo(130, 222)
    pen.fill()
    pen.strokeStyle = '#2a120c'
    pen.lineWidth = 6
    pen.beginPath()
    pen.moveTo(112, 162)
    pen.lineTo(130, 176)
    pen.lineTo(147, 164)
    pen.stroke()
    pen.fillStyle = '#f4e3c0'
    mid('BRING YOUR OWN CUP', 245, `700 18px ${NARROW}`, 210)
  }
  if (i === 12) {
    fill('#e3dfd0')
    pen.fillStyle = '#1b3a4a'
    pen.fillRect(0, 0, 256, 44)
    pen.fillStyle = '#efe9d6'
    mid('EREBOS TRANSIT', 31, `700 28px ${NARROW}`)
    pen.fillStyle = '#26241f'
    pen.font = `700 15px ${NARROW}`
    pen.textAlign = 'left'
    ;['TO THE BOW', 'TO THE STERN'].forEach((value, index) => pen.fillText(value, 16 + index * 122, 66))
    pen.font = '14px monospace'
    for (let index = 0; index < 2; index++) {
      for (let j = 0; j < 9; j++) {
        pen.fillText(
          `${String(5 + j * 2).padStart(2, '0')}:${String((j * 17 + index * 23) % 60).padStart(2, '0')}  ${
            String(6 + j * 2).padStart(2, '0')
          }:${String((j * 11 + index * 31) % 60).padStart(2, '0')}`,
          16 + index * 122,
          86 + j * 16.5
        )
      }
    }
    pen.fillRect(126, 54, 1.5, 172)
    pen.fillStyle = '#a32018'
    mid('LET THE CHILDREN SIT BY THE WINDOW', 246, `700 15px ${NARROW}`)
  }
  if (i === 13) {
    const linearGradient = pen.createLinearGradient(0, 0, 0, 200)
    linearGradient.addColorStop(0, '#0f1c33')
    linearGradient.addColorStop(1, '#7ba38f')
    pen.fillStyle = linearGradient
    pen.fillRect(0, 0, 256, 256)
    pen.fillStyle = '#e8d9b0'
    ell(188, 66, 27, 26)
    pen.fillStyle = '#c9b98e'
    ell(181, 60, 6, 5)
    ell(196, 74, 8, 6)
    pen.fillStyle = '#4f7a63'
    pen.beginPath()
    pen.moveTo(0, 172)
    pen.lineTo(54, 116)
    pen.lineTo(98, 160)
    pen.lineTo(150, 104)
    pen.lineTo(256, 176)
    pen.lineTo(256, 256)
    pen.lineTo(0, 256)
    pen.fill()
    pen.fillStyle = '#2d5140'
    pen.beginPath()
    pen.moveTo(0, 196)
    pen.quadraticCurveTo(120, 150, 256, 200)
    pen.lineTo(256, 256)
    pen.lineTo(0, 256)
    pen.fill()
    pen.fillStyle = '#f0e6c8'
    pen.fillRect(118, 162, 3, 12)
    ell(119.5, 159, 3, 3.6)
    pen.fillRect(127, 166, 3, 9)
    ell(128.5, 163.500, 2.6, 3)
    mid('THEY WILL WALK HERE', 222, `700 25px ${NARROW}`)
    mid('WE CARRY THEM', 245, `400 19px ${NARROW}`, 190)
  }
  if (i === 14) {
    fill('#cfe0dc')
    pen.fillStyle = '#1f6f86'
    pen.beginPath()
    pen.moveTo(128, 44)
    pen.bezierCurveTo(140, 86, 176, 112, 176, 144)
    pen.arc(128, 144, 48, 0, Math.PI)
    pen.bezierCurveTo(80, 112, 116, 86, 128, 44)
    pen.fill()
    pen.strokeStyle = '#cfe0dc'
    pen.lineWidth = 6
    pen.beginPath()
    pen.arc(128, 142, 26, .5, 5.2)
    pen.stroke()
    pen.fillStyle = '#cfe0dc'
    pen.beginPath()
    pen.moveTo(132, 108)
    pen.lineTo(152, 118)
    pen.lineTo(136, 132)
    pen.fill()
    pen.fillStyle = '#17343d'
    mid('EVERY DROP COMES BACK', 32, `700 25px ${NARROW}`)
    mid('SO WILL YOU. GOOD NIGHT.', 234, `400 20px ${NARROW}`)
  }
  if (i === 15) {
    fill('#f3eedd')
    pen.lineCap = 'round'
    const line = (strokeStyle, lineWidth, ...points) => {
      pen.strokeStyle = strokeStyle
      pen.lineWidth = lineWidth
      pen.beginPath()
      points.forEach(([x, y], index) =>
        pen[index ? 'lineTo' : 'moveTo'](x + dice.between(-1.5, 1.5), y + dice.between(-1.5, 1.5))
      )
      pen.stroke()
    }
    for (let index = 0; index < 26; index++) {
      line('#5f9a3e', 5, [6 + index * 9.6, 236], [10 + index * 9.6, 214 + dice.between(-6, 6)])
    }
    pen.fillStyle = '#f0b21c'
    ell(42, 46, 21, 20)
    for (let index = 0; index < 9; index++) {
      line('#f0b21c', 4, [42 + Math.cos(index * .7) * 28, 46 + Math.sin(index * .7) * 27], [
        42 + Math.cos(index * .7) * 40,
        46 + Math.sin(index * .7) * 39
      ])
    }
    line('#b5442c', 5, [142, 214], [142, 152], [214, 152], [214, 214], [142, 214])
    line('#7a3a8a', 5, [132, 154], [178, 108], [224, 154])
    line('#333', 4, [170, 214], [170, 184], [188, 184], [188, 214])
    for (const [x, tall, strokeStyle] of [[52, 58, '#2b5fa8'], [82, 52, '#b5442c'], [108, 32, '#2f8a58']]) {
      const y = 214
      line(strokeStyle, 5, [x, y - tall * .38], [x, y - tall * .75])
      line(strokeStyle, 4, [x - 9, y], [x, y - tall * .38], [x + 9, y])
      line(strokeStyle, 4, [x - 12, y - tall * .55], [x + 12, y - tall * .55])
      pen.strokeStyle = '#333'
      pen.lineWidth = 3
      pen.beginPath()
      pen.arc(x, y - tall * .9, 7, 0, 7)
      pen.stroke()
    }
    pen.fillStyle = '#5a5a5a'
    pen.font = '700 21px "Comic Sans MS","Chalkboard SE",cursive'
    pen.textAlign = 'left'
    pen.fillText('when we get there', 74, 66)
  }
}
