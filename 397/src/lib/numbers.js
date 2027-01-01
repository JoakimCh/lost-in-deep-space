// Small sums with plain numbers that many files need.
export const TAU = Math.PI * 2 // once round

// kept between two others; between 0 and 1 when nothing is said
export const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value))
// what he and the ship have left of something
export const percent = value => clamp(value, 0, 100)

// 0 before `from`, 1 after `to`, and a soft bend at both ends in between
export const smooth = (from, to, value) => {
  const share = clamp((value - from) / (to - from))
  return share * share * (3 - 2 * share)
}

// the same angle, between minus and plus half a turn
export const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle))

// Two bones between a shoulder and a hand that are `reach` apart: how far along that line the elbow lies, and how far
// out to the side. The knee of a leg is the same
export const elbow = (reach, upper, lower) => {
  const along = (reach * reach + upper * upper - lower * lower) / (2 * reach)
  return [along, Math.sqrt(Math.max(0, upper * upper - along * along))]
}
