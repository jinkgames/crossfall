// A score counts completed stages. Classic also defines the timed Circuit.
export const classic = [2, 4, 6, 5, 7, 3, 8, 9, 1, 0]
export const marathon = [10, 2, 11, 4, 12, 6, 14, 5, 16, 7, 15, 3, 18, 8, 17, 9, 13, 1, 19, 20]
export const course = (mode) => (mode === 2 ? marathon : classic)
export const mode = (value) => (value === 2 || value === 1 ? value : 0)
export const compare = (a, b) => b.k - a.k || a.d - b.d

// Reuse the reachable part of the navigation mesh. A few dozen candidates
// keep line-of-sight checks off the frame loop, even on a busy respawn.
export function starts(grid) {
  return grid.flat().filter((n) => !n.y && Math.abs(n.x) % 6 === 3 && n.z % 6 === 0)
}

export function place(a, people, starts, see, random) {
  let best = -Infinity,
    range = -1,
    farthest,
    spot
  const { x, z } = a.p
  for (const p of starts) {
    let distance = 18
    for (const b of people)
      if (b !== a && b.hp) distance = Math.min(distance, Math.hypot(p.x - b.p.x, p.z - b.p.z))
    if (distance > range) {
      range = distance
      farthest = p
    }
    if (distance < 7) continue
    // Prefer cover over a longer walk. Avoid sending a player right
    // back to their last position, even if the attackers have moved.
    let score = distance + random() * 2
    if (a.d && Math.hypot(p.x - x, p.z - z) < 5) score -= 5
    if (score <= best) continue
    a.p.set(p.x, 0, p.z)
    for (const b of people) {
      if (b !== a && b.hp && see(b, a)) score -= 2.5
      if (score <= best) break
    }
    if (score > best) {
      best = score
      spot = p
    }
  }
  spot ??= farthest
  a.p.set(spot.x, 0, spot.z)
  a.yaw = Math.atan2(spot.x, spot.z)
}

// Both clients choose the same open stretch of floor from the match and
// point number, even if packets arrive at different times.
export function lane(starts, match, round, final, clear) {
  const goal = final ? 6 : [12, 15, 18, 13][round % 4]
  let best = Infinity
  const pairs = []
  for (let i = 0; i < starts.length; i++) {
    const a = starts[i]
    for (let j = i + 1; j < starts.length; j++) {
      const b = starts[j],
        distance = Math.hypot(a.x - b.x, a.z - b.z)
      const delta = Math.abs(distance - goal)
      if (delta > best || !clear(a, b, distance)) continue
      if (delta < best) {
        pairs.length = 0
        best = delta
      }
      pairs.push([a, b])
    }
  }
  return pairs[(round * 13 + match * 7) % pairs.length]
}
