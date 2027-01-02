// The letters on the ship's old screens: five dots wide, seven high and one below the line. Drawn here dot by dot, five
// columns to a letter, the lowest bit on top. Twice as large the slanting lines are filled in at the corners, the way the
// chips of such machines did it.
const FIRST = 32
const DOTS =
  `0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649562050 0005030000 001c224100 0041221c00
2a1c7f1c2a 08083e0808 0050300000 0808080808 0060600000 2010080402 3e5149453e 00427f4000 4261514946 2141454b31
1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 0036360000 0056360000 0814224100 1414141414
0041221408 0201510906 3e415d594e 7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e4149497a
7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e
7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 3f4038403f 6314081463 0708700807 6151494543 007f414100
0204081020 0041417f00 0402010204 8080808080 0001020400 2054545478 7f48444438 3844444420 384444487f 3854545418
087e090102 18a4a4a47c 7f08040478 00447d4000 4080847d00 7f10284400 00417f4000 7c04180478 7c08040478 3844444438
fc24242418 18242418fc 7c08040408 4854545420 043f444020 3c4040207c 1c2040201c 3c4030403c 4428102844 1ca0a0a07c
4464544c44 0008364100 00007f0000 0041360800 0804081008`.split(/\s+/)
// signs that are no letters, by the same rule
const SIGNS = { '←': '081c2a0808', '→': '08082a1c08', '↑': '04027f0204', '↓': '10207f2010', '►': '7f3e1c0800',
  '◄': '00081c3e7f', '▲': '60787f7860', '▼': '030f7f0f03', '●': '1c3e3e3e1c', '○': '1c2222221c', '♥': '0e1f3e1f0e',
  '♪': '60603e0204', '°': '0002050200', '·': '0008080000' }
// and those that fill their field from edge to edge: a rule for each dot of eight by eight
const FULL = { '█': () => 1, '■': (x, y) => y > 0 && y < 7 && x < 7, '▫': (x, y) => y > 0 && y < 7 && (x + y) % 3 === 0,
  '▓': (x, y) => (x + y) % 2 || y % 4 === 0, '▒': (x, y) => (x + y) % 2 === 0, '░': (x, y) => (x + 2 * y) % 4 === 0,
  '▀': (x, y) => y < 4, '▄': (x, y) => y > 3, '▌': x => x < 4, '▐': x => x > 3, '─': (x, y) => y === 3,
  '│': x => x === 3, '┌': (x, y) => y === 3 && x > 2 || x === 3 && y > 2,
  '┐': (x, y) => y === 3 && x < 4 || x === 3 && y > 2, '└': (x, y) => y === 3 && x > 2 || x === 3 && y < 4,
  '┘': (x, y) => y === 3 && x < 4 || x === 3 && y < 4, '├': (x, y) => x === 3 || y === 3 && x > 3,
  '┤': (x, y) => x === 3 || y === 3 && x < 3, '┬': (x, y) => y === 3 || x === 3 && y > 3,
  '┴': (x, y) => y === 3 || x === 3 && y < 3, '┼': (x, y) => x === 3 || y === 3, '═': (x, y) => y === 2 || y === 5 }
// letters the machines never had, and what they show in their place
const INSTEAD = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '×': 'x', 'ø': 'o', 'Ø': 'O', 'å': 'a',
  'Å': 'A', 'é': 'e', 'ö': 'o', 'Ö': 'O', 'ä': 'a', 'Ä': 'A', 'ü': 'u', 'æ': 'a', '…': '.' }

const SIGN_LIST = [...Object.keys(SIGNS), ...Object.keys(FULL)]
export const COUNT = DOTS.length + SIGN_LIST.length
const PLACE = new Map(SIGN_LIST.map((sign, i) => [sign, DOTS.length + i]))

// which picture in the row belongs to a letter
export const placeOf = letter => {
  const code = letter.charCodeAt(0) - FIRST
  return code >= 0 && code < DOTS.length ? code : PLACE.get(letter) ?? (INSTEAD[letter] ? placeOf(INSTEAD[letter]) : 31)
}

function dotsOf(place) { // on(column, row): is there a dot
  const sign = place >= DOTS.length ? SIGN_LIST[place - DOTS.length] : null
  if (FULL[sign]) return null
  const columns = (sign ? SIGNS[sign] : DOTS[place]).match(/../g).map(pair => parseInt(pair, 16))
  return (x, y) => x >= 0 && y >= 0 && x < 5 && y < 8 && (columns[x] >> y & 1) === 1
}

// All letters in one row, each `wide` x 16 dots, in one colour. fat: every line twice as thick, as on home computers
export function letterRow(wide, colour, fat) {
  const canvas = document.createElement('canvas')
  canvas.width = wide * COUNT
  canvas.height = 16
  const pen = canvas.getContext('2d')
  pen.fillStyle = colour
  const left = Math.floor((wide - (fat ? 12 : 10)) / 2)
  for (let place = 0; place < COUNT; place++) {
    const x0 = place * wide
    const on = dotsOf(place)
    if (!on) {
      const rule = FULL[SIGN_LIST[place - DOTS.length]]
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          const from = Math.floor(x * wide / 8)
          if (rule(x, y)) pen.fillRect(x0 + from, y * 2, Math.floor((x + 1) * wide / 8) - from, 2)
        }
      }
      continue
    }
    const dot = (x, y) => pen.fillRect(x0 + left + x, y + 1, fat ? 3 : 1, 1)
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 5; x++) {
        if (on(x, y)) {
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(x * 2 + dx, y * 2 + dy)
        }
        // two dots that only touch at a corner: the corner is filled in
        if (on(x, y) && on(x + 1, y + 1) && !on(x + 1, y) && !on(x, y + 1)) {
          dot(x * 2 + 2, y * 2 + 1)
          dot(x * 2 + 1, y * 2 + 2)
        }
        if (on(x + 1, y) && on(x, y + 1) && !on(x, y) && !on(x + 1, y + 1)) {
          dot(x * 2 + 1, y * 2 + 1)
          dot(x * 2 + 2, y * 2 + 2)
        }
      }
    }
  }
  return canvas
}
