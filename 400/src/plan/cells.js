// What a square of the plan can be, the four ways out of it, and the rooms that are for getting about.
export const CELL = 4 // metres
// a square outside the hull; the open space above the floor of a tall room; one inside that nobody has taken yet
export const OUT = -1
export const VOID = -2
export const FREE = -3
// one step along the ship or across it
export const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// the four walls of a square: 0 low x, 1 high x, 2 low z, 3 high z
export const sideOf = (a, b) => a < 0 ? 0 : a > 0 ? 1 : b < 0 ? 2 : 3

export const SHAFTS = ['lift', 'stairs', 'ladder']
// nobody goes through these to get somewhere else
export const PRIVATE = [...SHAFTS, 'tram', 'station', 'airlock', 'pods', 'duct', 'airwell']
