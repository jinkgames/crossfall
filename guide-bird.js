import * as T from 'three'
import { vec } from './world.js'

// A bird can see the goal through two floors of glass. The player
// needs the stairs. Follow the route in walking order and only cut a
// corner when there is room at shoulder height.
export function postRoute(me, route, wall, walkable) {
  const here = vec(),
    to = vec(),
    turn = vec(),
    bird = vec()
  const trail = []
  const waypoint = vec(),
    perch = vec()
  let next = 0,
    line = true,
    last,
    first = true,
    reveal = 0,
    seek = 0
  function rebuild(p, goal) {
    const { x, y, z } = goal
    trail.length = 0
    // A step off a wagon is fine when the goal is on the ground.
    // Never take that shortcut across a gap on the way up.
    if (y + 0.7 < p.y && p.distanceToSquared(goal) < 121 && walkable(p, goal, true)) {
      waypoint.copy(goal)
      trail.push(goal)
      return
    }
    const way = route(p, x, z, y)
    for (let i = way.length - 1; i >= 0; i--) {
      const node = way[i]
      if (trail.length > 12) break
      trail.push(vec(node.x, node.y, node.z))
    }
    waypoint.copy(goal)
    if (!trail.length) return
    for (let i = Math.min(trail.length - 1, 6); i >= 0; i--) {
      if (i && !walkable(p, trail[i])) continue
      waypoint.copy(trail[i])
      break
    }
  }
  return {
    bird,
    turn,
    trail,
    get visible() {
      return line
    },
    get guiding() {
      return reveal
    },
    guide(quiet) {
      reveal = 6
      seek = quiet ? 0 : 0.71
    },
    release() {
      seek = 0
    },
    follow(target, dt, smooth) {
      here.copy(me.p)
      here.y += 1.43 - me.low * 0.51
      const point = target.at
      const d = to.subVectors(point, here).length()
      line = wall(here, to.normalize(), d) >= d - 0.037
      const direct = line && d <= target.range
      reveal = Math.max(0, reveal - dt)
      next -= dt
      if (next <= 0 || target !== last) {
        rebuild(me.p, target.floor)
        next = 0.138
        last = target
      }
      turn.copy(point)
      if (!direct && trail.length) {
        turn.copy(waypoint)
        turn.y += 1.31
      }
      if (seek > 0) {
        seek = Math.max(0, seek - dt)
        to.subVectors(turn, here)
        const yaw = Math.atan2(-to.x, -to.z)
        const pitch = T.MathUtils.clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)) - 0.104, -0.62, 0.55)
        const diff = yaw - me.yaw
        const k = 1 - Math.exp(-dt * 8.2)
        me.yaw += T.MathUtils.clamp(Math.atan2(Math.sin(diff), Math.cos(diff)) * k, -dt * 6, dt * 6)
        me.pitch += (pitch - me.pitch) * k
      }
      // Aim for a perch on the near side of the next landmark so
      // Pip doesn't cover a seal the player wants to illuminate.
      const ray = to.subVectors(turn, here)
      const near = ray.length()
      ray.normalize()
      const forward = Math.min(3.51, Math.max(0.49, near - 0.85))
      const offset = near < 3 ? 0.95 : 0.67
      perch.copy(here).addScaledVector(ray, forward)
      perch.y += 0.29
      perch.x -= ray.z * offset
      perch.z += ray.x * offset
      const v = to.subVectors(perch, here)
      const limit = Math.max(0, wall(here, v.normalize(), 4, 0.13) - 0.081)
      if (here.distanceTo(perch) > limit) perch.copy(here).addScaledVector(v, limit)
      if (first || !smooth) bird.copy(perch)
      else
        bird.lerp(
          perch,
          Math.min(1 - Math.exp(-dt * 4.36), (dt * 8.52) / Math.max(0.01, bird.distanceTo(perch))),
        )
      first = false
      return d
    },
  }
}
