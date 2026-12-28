import * as T from 'three'
import { vec } from './world.js'
import { clamp, lerp, PI, round2 } from './math.js'
import { pathDistance } from './grove.js'
export function movement(sim, footSound) {
  function overlap(b, x, z, r) {
    return x > b.min.x - r && z > b.min.z - r && x < b.max.x + r && z < b.max.z + r
  }
  const stepHeight = 0.265,
    height = 1.78
  // A metre of stairs can include three separate treads. Check the same
  // step clearance as move() at quarter-metre intervals along the climb.
  function connected(a, b) {
    if (a.y > b.y) return connected(b, a)
    if (a.y === b.y)
      return !sim.blocks.some(
        (q) =>
          q.min.y < a.y + 1.8 &&
          q.max.y > a.y + 0.001 &&
          overlap(q, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.32),
      )
    if (b.y - a.y > 4 * stepHeight) return false
    let y = a.y
    for (let t = 0.25; t < 1; t += 0.25) {
      const x = lerp(a.x, b.x, t),
        z = lerp(a.z, b.z, t)
      let floor = 0
      for (const q of sim.blocks)
        if (q.min.y < y + height && q.max.y > floor && overlap(q, x, z, 0.31)) floor = q.max.y
      if (Math.abs(floor - y) > stepHeight) return false
      y = floor
    }
    return Math.abs(b.y - y) <= stepHeight
  }
  // Shortcuts between route nodes need support underfoot, even when
  // a destination is clearly visible across a gap in a balcony.
  function walkable(a, b) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 5))
    let y = a.y
    for (let i = 1; i <= n; i++) {
      const x = lerp(a.x, b.x, i / n),
        z = lerp(a.z, b.z, i / n)
      let floor = 0
      for (const q of sim.blocks) {
        if (q.min.y < y + height && q.max.y > floor && overlap(q, x, z, 0.31)) floor = q.max.y
      }
      if (Math.abs(floor - y) > stepHeight) return false
      y = floor
    }
    return Math.abs(b.y - y) <= stepHeight
  }
  // Beside a stair, the closest cell can be a tread above the player's
  // knees. Start the bird's path at a cell the courier can actually enter.
  function postPath(p, x, z, y) {
    const start = nearest(p.x, p.z, p.y)
    if (walkable(p, start)) return route(p, x, z, y)
    let best = Infinity,
      from
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const n = nearest(p.x + dx, p.z + dz, p.y)
        const d = p.distanceToSquared(n)
        if (d < best && walkable(p, n)) {
          from = n
          best = d
        }
      }
    return from ? route(from, x, z, y).concat(from) : route(p, x, z, y)
  }
  function navigation() {
    sim.grid = []
    for (let z = -27; z <= 27; z++)
      for (let x = -20; x <= 20; x++) {
        // The floor and a walkway above it can both be reachable.
        const local = sim.blocks.filter((b) => overlap(b, x, z, 0.38))
        const surfaces = new Set([0])
        for (const b of local) if (overlap(b, x, z, 0.31)) surfaces.add(b.max.y)
        const cell = []
        for (const y of surfaces) {
          if (
            local.some((b) => b.min.y < y + 1.81 && b.max.y > y + 0.001 && (!y || overlap(b, x, z, 0.31)))
          )
            continue
          const node = { x, y, z, edges: [] }
          for (const index of [sim.grid.length - 1, sim.grid.length - 41]) {
            for (const other of sim.grid[index] || []) {
              if (Math.abs(other.x - x) > 1 || !connected(node, other)) continue
              node.edges.push(other)
              other.edges.push(node)
            }
          }
          cell.push(node)
        }
        sim.grid.push(cell)
      }
    // Discard isolated roofs and the tops of props. All spawns share a floor.
    const start = sim.grid[(24 + 27) * 41 + 20].find((n) => n.y === 0)
    const reachable = new Set([start])
    for (const node of reachable) for (const n of node.edges) reachable.add(n)
    for (let i = 0; i < sim.grid.length; i++) sim.grid[i] = sim.grid[i].filter((n) => reachable.has(n))
  }
  function nearest(x, z, y) {
    const cell = sim.grid[Math.round(clamp(z, -27, 27) + 27) * 41 + Math.round(clamp(x, -20, 20) + 20)]
    for (const n of cell) if (Math.abs(n.y - y) < 0.8) return n
    let best = Infinity,
      g
    for (const group of sim.grid)
      for (const n of group) {
        let v = (n.x - x) ** 2 + (n.z - z) ** 2 + (n.y - y) ** 2
        if (v < best) {
          g = n
          best = v
        }
      }
    return g
  }
  function route(p, x, z, y = 0) {
    let first = nearest(p.x, p.z, p.y),
      end = nearest(x, z, y),
      q = [first],
      path = []
    first.prev = null
    first.tag = q
    for (let i = 0; i < q.length; i++) {
      let cur = q[i]
      if (cur == end) {
        while (cur.prev) {
          path.push(cur)
          cur = cur.prev
        }
        break
      }
      for (let b of cur.edges)
        if (b.tag !== q) {
          q.push(b)
          b.prev = cur
          b.tag = q
        }
    }
    return path
  }
  // Classify the trail and carpet on contact. Keep the same surface on
  // the wire so both clients can use their own interpolated positions.
  function tread({ p, surface }) {
    if (sim.mapID === 10 && p.y < 0.14 && Math.abs(p.x) < 5 && Math.abs(p.z) < 11) return 'wet'
    if (
      sim.mapID === 9 &&
      surface === 'stone' &&
      p.y < 0.1 &&
      Math.max(Math.abs(p.x), Math.abs(p.z)) > 10.26
    )
      return 'carpet'
    return surface === 'grass' && pathDistance(p.x, p.z) < 1.2 ? 'dirt' : surface
  }
  function land(a, speed) {
    if (speed <= 3.8) return
    if (a.anim) {
      a.anim.heelRate -= Math.min(3.3, speed * 0.41)
      a.anim.plant = 'both'
    }
    // Start a new support phase on contact, even after a standing jump.
    a.walk = (Math.round(a.walk / PI) % 2) * PI
    if (
      ((sim.room || sim.story?.duet?.link?.peer) && a === sim.me) ||
      (sim.party && (a === sim.me || (sim.party.host && a.bot)))
    )
      a.impact = { at: round2(sim.time), y: round2(a.p.y), speed: round2(speed), surface: a.surface }
    footSound(a, 0, speed)
  }
  const gravity = 18
  function move(a, dt, x, z) {
    const p = a.p,
      startY = p.y,
      stepping = a.ground > -1 && a.surface !== 'air',
      r = 0.31
    for (let axis of ['x', 'z']) {
      let v = axis == 'x' ? x : z
      if (!v) continue
      p[axis] += v * dt
      let edge = p[axis]
      for (let b of sim.blocks)
        if (overlap(b, p.x, p.z, r) && b.min.y < p.y + height && b.max.y > p.y + 0.001) {
          const stop = v > 0 ? b.min[axis] - r : b.max[axis] + r
          if (a.vy <= 0 && b.max.y <= startY + stepHeight)
            edge = v > 0 ? Math.min(edge, stop) : Math.max(edge, stop)
          else p[axis] = stop
        }
      // A wall can push us off a tread or back under a lintel. Measure
      // the gap at the resolved position before stepping up.
      if (v > 0 ? p[axis] > edge : p[axis] < edge) {
        let floor = p.y,
          ceiling = Infinity
        for (const b of sim.blocks)
          if (overlap(b, p.x, p.z, r)) {
            if (b.min.y >= p.y + height) ceiling = Math.min(ceiling, b.min.y)
            else floor = Math.max(floor, b.max.y)
          }
        if (floor + height <= ceiling) p.y = floor
        else p[axis] = edge
      }
    }
    let old = p.y
    // Integrate the arc over the whole step. Using only the final
    // velocity made the same jump higher at a faster frame rate.
    p.y += (a.vy - 0.5 * gravity * dt) * dt
    a.vy -= gravity * dt
    let floor = 0,
      center = 0,
      ahead = 0,
      surface = 'stone'
    const lead = Math.min(0.06, 0.26 / Math.max(1, Math.hypot(x, z)))
    for (let b of sim.blocks)
      if (overlap(b, p.x, p.z, r)) {
        if (b.max.y <= old + 0.002 && b.max.y > ahead && overlap(b, p.x + x * lead, p.z + z * lead, 0))
          ahead = b.max.y
        if (b.max.y <= old + 0.002 && b.max.y > center && overlap(b, p.x, p.z, 0)) center = b.max.y
        if (b.max.y <= old + 0.002 && b.max.y > floor) {
          floor = b.max.y
          surface = b.surface
        }
        if (old + height <= b.min.y && p.y + height > b.min.y) {
          p.y = b.min.y - height
          a.vy = 0
        }
      }
    if (p.y <= floor + 0.001) {
      a.surface =
        floor === 0 && sim.mapID === 2 ? 'grass' : floor === 0 && sim.mapID === 3 ? 'wet' : surface
      p.y = floor
      if (!stepping) land(a, -a.vy)
      a.ground = 0.115
      a.vy = 0
    } else {
      a.ground -= dt
      // Gravity skips a tread or two on a fast descent. Keep the visible
      // stride going while there is still a stair below us.
      if (!stepping || a.vy > 0 || p.y - floor > 0.46) a.surface = 'air'
    }
    // Follow the center of a stair instead of the leading edge of the
    // collider. Keep the simulation eye and jump window at the physical height.
    let target = 0
    // A descending jump can also settle a step above last frame's feet.
    // Absorb that lift with the same spring, independent of refresh rate.
    if (a.surface !== 'air' && (stepping || old > startY)) {
      a.rise += p.y - startY
      target = p.y - floor
      if (floor - center < 0.27 && Math.abs(center - ahead) < 0.27) target = p.y - lerp(center, ahead, 0.5)
    }
    if (a.rise || a.riseRate || target) {
      spring(a, 'rise', 'riseRate', target, 29, dt)
      if (Math.abs(a.rise) < 0.00001 && Math.abs(a.riseRate) < 0.001) a.rise = a.riseRate = 0
    }
  }
  function eye(a, out = vec()) {
    return out.set(a.p.x, a.p.y + 1.62 - a.low * 0.54, a.p.z)
  }
  const ray = new T.Ray(),
    point = vec(),
    sight = vec(),
    target = vec(),
    padding = vec(),
    clearance = new T.Box3()
  function wall(start, dir, d = 95, margin = 0) {
    ray.set(start, dir)
    for (const b of sim.blocks) {
      const bounds = margin ? clearance.copy(b).expandByScalar(margin) : b
      if (margin && bounds.containsPoint(start)) return 0
      if (ray.intersectBox(bounds, point)) d = Math.min(d, start.distanceTo(point))
    }
    if (dir.y < 0) d = Math.min(d, (margin - start.y) / dir.y)
    return Math.max(0, d)
  }
  function canSee(a, b) {
    const p = eye(a, sight),
      v = eye(b, target).sub(p)
    v.y -= 0.18
    let d = v.length()
    return wall(p, v.normalize(), d) >= d - 0.01
  }
  // Exact critically damped spring, invariant across 30, 60 and 120 Hz.
  function spring(m, name, rate, target, w, dt) {
    const x = m[name] - target,
      c = m[rate] + w * x,
      f = Math.exp(-w * dt)
    m[name] = target + (x + c * dt) * f
    m[rate] = (m[rate] - w * c * dt) * f
  }
  // A glancing ray can first hit very near the player, snapping the
  // camera forward in one frame. Anticipate these corners by measuring
  // clearance along the arm. The exact ray still limits motion.
  function shoulderSpace(origin, axis, distance, margin) {
    // Extra width on a wide monitor needs horizontal clearance. Using the
    // diagonal vertically can engulf the starting point under a low roof.
    padding.set(margin, Math.min(margin, 0.125), margin)
    let free = distance * 1.4,
      safe = distance
    const span = free + padding.length()
    ray.set(origin, axis)
    for (const b of sim.blocks) {
      if (b.distanceToPoint(origin) > span) continue
      clearance.copy(b).expandByVector(padding)
      if (clearance.containsPoint(origin)) return { free: 0, safe: 0 }
      if (ray.intersectBox(clearance, point)) free = Math.min(free, origin.distanceTo(point))
      let gap = Infinity
      for (let t = 0.26; t < safe; t += 0.12) {
        const next = clearance.distanceToPoint(point.copy(origin).addScaledVector(axis, t))
        // The distance to a box cannot decrease again after its minimum.
        if (next >= gap) break
        gap = next
        safe = Math.min(safe, t + 2.28 * gap)
      }
    }
    if (axis.y < 0) free = Math.min(free, (padding.y - origin.y) / axis.y)
    return { free: Math.max(0, free), safe: Math.max(0, safe) }
  }

  return {
    overlap,
    walkable,
    postPath,
    navigation,
    route,
    tread,
    land,
    gravity,
    move,
    eye,
    wall,
    canSee,
    spring,
    shoulderSpace,
  }
}
