// The pictures on the buttons for touch.
export const icon = shapes => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`

export const ICON = {
  hand: icon(
    '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6.500-5.500 6.500S7 18.500 5.300 15l-1.500-3a1.400 1.400 0 0 1 2.400-1.400L8 13"/>'
  ),
  gun: icon('<path d="M3 7h17v4h-8l-1.500 3H8l-1.500 5.500H3L4.500 11H3zM11.500 14l1.500-3"/>'),
  lamp: icon('<path d="M3 9.500h9l3.500-2.500v10L12 14.500H3zM18.500 12H22m-4-5 2.500-2M18 17l2.500 2"/>'),
  jump: icon('<path d="m6 12 6-6 6 6M12 6v9M5 20h14"/>'),
  duck: icon('<path d="m6 7 6 5 6-5M6 13l6 5 6-5"/>')
}
