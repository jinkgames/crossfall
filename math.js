export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  lerp = (x, y, k) => x + (y - x) * k,
  sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI
export const round2 = (x) => Math.round(x * 100) / 100
export function yawDelta(from, to) {
  const turn = to - from
  return Math.abs(turn) <= PI ? turn : Math.atan2(sin(turn), cos(turn))
}
