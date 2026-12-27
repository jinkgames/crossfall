import * as T from 'three'
import { vec } from './world.js'
import { clamp, lerp, sin, cos } from './math.js'
export function actorAnimation(sim, { human, local, eye, wall, spring }) {
  // Anticipate cover over the last part of a stride. Keep the elbows
  // behind a low rail and let the arms hang close at a full-height wall.
  function coverPose(a, m, dt) {
    const smooth = T.MathUtils.smoothstep
    const c = cos(m.yaw),
      s = sin(m.yaw)
    const sighted = human(a) || sim.room || a.target
    const origin = eye(a)
    origin.y -= a.rise
    let rail = 0,
      high = 0,
      side = 0
    for (const { min, max } of sim.blocks) {
      const top = max.y - origin.y
      if (min.y > origin.y + 0.53 || top < -0.68) continue
      const dx = a.p.x - clamp(a.p.x, min.x, max.x)
      if (Math.abs(dx) > 1.23) continue
      const dz = a.p.z - clamp(a.p.z, min.z, max.z)
      if (Math.abs(dz) > 1.23) continue
      const gap = Math.hypot(dx, dz)
      if (!gap) continue
      const ahead = (dx * s + dz * c) / gap
      if (ahead < -0.52) continue
      const facing = smooth(ahead, -0.12, 0.82)
      const away =
        ((dx * c - dz * s) / gap) *
        smooth(ahead, -0.52, 0) *
        (1 - smooth(gap, 0.32, 0.58)) *
        smooth(top, -0.64, -0.32)
      if (Math.abs(away) > Math.abs(side)) side = away
      if (top > -0.18) {
        high = Math.max(high, facing * (1 - smooth(gap, 0.45, 0.66 + facing * 0.57)))
      }
      if (top <= 0 && (top <= -0.18 || sighted)) {
        const height = smooth(top, -0.68, -0.44) + smooth(top, -0.4, -0.08)
        rail = Math.max(rail, facing * height * (1 - smooth(gap, 0.33, 0.58 + 0.21 * height)))
      }
    }
    // A player peeking around a corner still has a clear view.
    if (high && sighted) {
      const forward = vec(-s * cos(m.pitch), sin(m.pitch), -c * cos(m.pitch))
      high *= 1 - smooth(wall(origin, forward, 1.32), 0.83, 1.32)
    }
    const blend = 1 - Math.exp(-dt * 19)
    // Lean bystanders away from the wall. Keep the viewed player centered
    // so a sleeve cannot swing across the reticle in portrait orientation.
    m.wallLean = a === sim.focus ? 0 : lerp(m.wallLean, side, blend)
    m.brace += clamp((rail - m.brace) * blend, -dt * 5.5, dt * 5.5)
    m.standOff += clamp((high - m.standOff) * blend, -dt * 4.8, dt * 4.8)
  }
  // Integrate presentation once per display frame. Input, collisions and hit
  // tests keep their exact simulation orientation even during a fast turn.
  function animateActor(a, dt) {
    const m = (a.anim ??= {
      yaw: a.yaw,
      pitch: a.pitch,
      low: a.low,
      x: a.p.x,
      z: a.p.z,
      lean: 0,
      drive: 0,
      velocity: 0,
      air: 0,
      breath: 0,
      roll: 0,
      rollRate: 0,
      lift: 0,
      liftRate: 0,
      priorVelocity: 0,
      heel: 0,
      heelRate: 0,
      descent: 0,
      downhill: 0,
      turn: 0,
      brace: 0,
      standOff: 0,
      wallLean: 0,
    })
    const gap = Math.atan2(sin(a.yaw - m.yaw), cos(a.yaw - m.yaw))
    const alpha = 1 - Math.exp(-dt * 14)
    m.turn = lerp(m.turn, clamp(gap, -0.46, 0.46), alpha)
    // A new waypoint can reverse a bot's heading in one simulation tick.
    // Turn the visible actor and its spectator camera together.
    let turn = Infinity
    if (!human(a) && !sim.room) {
      // Keep the last pose for the brief flash even when the next target
      // is selected in the same display frame.
      const hold = a.pulse > 0.55 && (!a.target || a.wait > 0.3)
      turn = hold ? 0 : dt * (a.target ? 8.1 : 4.4) * (0.31 + 1.5 * Math.abs(m.turn))
    }
    m.yaw += clamp(gap * (1 - Math.exp(-dt * (local(a) ? 28 : 15))), -turn, turn)
    m.pitch += clamp((a.pitch - m.pitch) * alpha, -turn, turn)
    m.low = lerp(m.low, a.low, 1 - Math.exp(-dt * 34))
    const dx = (a.p.x - m.x) / dt,
      dz = (a.p.z - m.z) / dt
    const speed = Math.max(1.1, Math.hypot(dx, dz))
    m.lean = lerp(m.lean, clamp((dx * cos(m.yaw) - dz * sin(m.yaw)) / speed, -1, 1), alpha)
    m.drive = lerp(m.drive, clamp(-(dz * cos(m.yaw) + dx * sin(m.yaw)) / speed, -1, 1), alpha)
    m.velocity = lerp(m.velocity, a.hp ? a.speed : 0, alpha)
    m.air = lerp(m.air, a.surface === 'air' ? 1 : 0, alpha)
    m.descent = Math.max(0, -a.vy)
    m.downhill = lerp(m.downhill, clamp(a.riseRate, 0, 1), 1 - Math.exp(-dt * 28))
    const inertia = clamp((m.velocity - m.priorVelocity) / dt, -15, 15)
    m.priorVelocity = m.velocity
    spring(m, 'lift', 'liftRate', inertia * m.drive * 0.0015, 14, dt)
    spring(m, 'roll', 'rollRate', m.lean * 0.022 + m.turn * 0.099, 13, dt)
    spring(m, 'heel', 'heelRate', 0, 15, dt)
    m.breath += dt * (2.33 + (100 - a.energy) * 0.022)
    if (a.hp) coverPose(a, m, dt)
    m.x = a.p.x
    m.z = a.p.z
  }
  // Find room for the final step away from cover. Arms extend furthest
  // ahead of the player, the bent knee behind. Check the opposite wall
  // before applying the offset to the render rig only.
  function stepClear(a) {
    const { x, y, z } = a.p,
      backX = sin(a.anim.yaw),
      backZ = cos(a.anim.yaw)
    const away = vec()
    let shift = 0
    for (const { min, max } of sim.blocks) {
      if (max.y < y + 0.29 || min.y > y + 1.48) continue
      const dx = x - clamp(x, min.x, max.x),
        dz = z - clamp(z, min.z, max.z)
      const gap = Math.hypot(dx, dz)
      if (!gap || gap > 1) continue
      const facing = (dx * backX + dz * backZ) / gap
      const span = 0.453 + (facing > 0 ? 0.45 : -0.29) * facing
      if (span - gap > shift) {
        shift = span - gap
        away.set(dx / gap, 0, dz / gap)
      }
    }
    if (shift) away.multiplyScalar(wall(vec(x, y + 0.65, z), away, shift, 0.28))
    return away
  }
  return { animateActor, stepClear }
}
