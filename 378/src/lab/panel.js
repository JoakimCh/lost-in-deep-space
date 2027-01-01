// What the pages of the texture lab are made of: a panel of buttons, lists and sliders beside the picture
export const CSS = `
  body { overflow: hidden; margin: 0; background: #000 }
  #c { position: fixed; inset: 0; width: 100%; height: 100%; touch-action: none }
  #lab, #lab-switch { color: #e8e2d0; font: 15px/1.4 "Roboto Condensed", system-ui, sans-serif }
  #lab { position: fixed; inset: 0 0 0 auto; width: 340px; box-sizing: border-box; overflow: auto; padding: 14px;
    background: rgba(5, 6, 5, .88); touch-action: pan-y }
  #lab h2 { font-size: 13px; font-weight: 400; color: #b5b1a2; margin: 16px 0 6px }
  #lab h2:first-child { margin-top: 0 }
  #lab p { margin: 6px 0 0; color: #b5b1a2; font-size: 13px }
  #lab .row { display: flex; flex-wrap: wrap; gap: 6px }
  #lab select, #lab button, #lab-switch button { font: inherit; color: #e8e2d0; background: #141713;
    border: 1px solid #5d6153; padding: 7px 10px; min-height: 38px }
  #lab select { width: 100% }
  #lab button:disabled { opacity: .5 }
  #lab button[aria-pressed=true], #lab-switch button[aria-pressed=true] { background: #e8e2d0; color: #141713 }
  #lab button i { display: inline-block; width: 11px; height: 11px; margin-right: 7px; border: 1px solid #5d6153;
    vertical-align: -1px }
  #lab label { display: block; margin-top: 6px }
  #lab label span { float: right; font-variant-numeric: tabular-nums }
  #lab input[type=range] { display: block; width: 100%; height: 26px; margin: 0; accent-color: #e8e2d0 }
  #lab .ticks { position: relative; height: 8px; margin: -4px 8px 6px }
  #lab .ticks i { position: absolute; width: 1px; height: 8px; background: #e8e2d0 }
  #lab input[type=color] { width: 60px; height: 38px; padding: 2px; background: #141713; border: 1px solid #5d6153 }
  #lab a { color: #e8e2d0 }
  #lab table { border-collapse: collapse; width: 100%; margin-top: 8px; font-variant-numeric: tabular-nums }
  #lab td, #lab th { padding: 3px 0 3px 8px; text-align: right; font-weight: 400; font-size: 13px }
  #lab th { color: #b5b1a2 }
  #lab td:first-child, #lab th:first-child { text-align: left; padding-left: 0 }
  #lab-switch { position: fixed; top: max(10px, env(safe-area-inset-top)); left: 12px; display: flex }
  #lab-switch button { font-size: 16px; min-height: 44px; padding: 8px 16px }
  #lab-switch span { align-self: center; margin-left: 12px; font-size: 13px; text-shadow: 0 0 3px #000 }
  #lab-over { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none }
  #lab-labels span { position: fixed; transform: translate(-50%, 2px); color: #e8e2d0; pointer-events: none;
    font: 12px "Roboto Condensed", system-ui, sans-serif; text-shadow: 0 0 3px #000, 0 0 3px #000; white-space: nowrap }
  @media (max-width: 760px) {
    #lab { inset: auto 0 0 0; width: auto; height: 46% }
    #lab-switch button { font-size: 14px; padding: 6px 10px }
    #lab-labels, #lab-switch span { display: none }
  }
`

export const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props)
  element.append(...children)
  return element
}

// tint: a small square of that colour in front of the words
export const button = (textContent, onclick, pressed, tint) => {
  const element = make('button', { onclick })
  if (tint) {
    const shade = tint.map(value => Math.round(Math.min(1, value * .55) * 255)).join()
    element.append(make('i', { style: `background: rgb(${shade})` }))
  }
  element.append(textContent)
  if (pressed !== undefined) element.setAttribute('aria-pressed', pressed)
  return element
}
// list: { key: words }
export const select = (label, list, value, onchange) => {
  const element = make('select', { ariaLabel: label, onchange: () => onchange(element.value) },
    ...Object.entries(list).map(([key, text]) =>
      make('option', { value: key, textContent: text, selected: key === value })
    ))
  return element
}
export const row = (...children) => make('div', { className: 'row' }, ...children)
export const title = textContent => make('h2', { textContent })
export const note = textContent => make('p', { textContent })

// show: how the number is written behind the words
export const slider = (words, value, [from, to], change, show = value => value.toFixed(2)) => {
  const shown = make('span', { textContent: show(value) })
  const element = make('input', { type: 'range', min: from, max: to, step: 'any', oninput: () => {
    shown.textContent = show(+element.value)
    change(+element.value)
  } })
  element.value = value // only now: before it knows its ends it would cut the number short
  return make('label', {}, words, shown, element)
}

// Where a point (measured from renderer.origin) falls in the picture: x and y from 0 to 1, and how far ahead it lies
export function inPicture({ projectionMatrix, matrixWorldInverse }, point) {
  const through = ({ elements }, point) =>
    [0, 1, 2, 3].map(i => point.reduce((sum, value, column) => sum + elements[column * 4 + i] * value, 0))
  const [x, y, , ahead] = through(projectionMatrix, through(matrixWorldInverse, [...point, 1]))
  return [x / ahead * .5 + .5, .5 - y / ahead * .5, ahead]
}
