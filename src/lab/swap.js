// Changes a shader piece by piece: [what is there, what takes its place]. Each piece must be there exactly once, or a
// change would be lost in silence
export function swap(code, pieces) {
  for (const [from, to] of pieces) {
    const count = code.split(from).length - 1
    if (count !== 1) throw new Error(`found ${count} times in the shader: ${from.trim().slice(0, 70)}`)
    code = code.replace(from, () => to)
  }
  return code
}
