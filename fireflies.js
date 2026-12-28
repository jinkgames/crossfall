import * as T from 'three'
import { vec } from './world.js'
import { circle } from './felt.js'

const flare = new T.Color(3.34, 1.77, 0.364),
  snow = new T.Color(2.3, 2.22, 1.46),
  sky = new T.Color(0.19, 1.79, 3.2)

// A single instanced draw carries the glowing motes, the trail over
// the stairs, the flying ink and the sparks from the lamp.
export function fireflies(parent) {
  const flock = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ vertexColors: false }),
    384,
  )
  flock.frustumCulled = false
  flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
  flock.count = 0
  parent.add(flock)
  const m = new T.Object3D()
  const flights = []
  const p = vec()
  function add(x, y, z, size, c, long = 1, angle = 0) {
    if (flock.count >= 384) return
    m.position.set(x, y, z)
    m.scale.set(size, size * long, size * 0.77)
    m.rotation.z = angle
    m.updateMatrix()
    flock.setMatrixAt(flock.count, m.matrix)
    flock.setColorAt(flock.count++, c)
  }
  function spray(at, n, range, col) {
    for (let i = 0; i < n && flights.length < 170; i++) {
      const a = (circle * i) / n
      const speed = (0.33 + 0.82 * Math.random()) * range
      flights.push({
        p: at.clone(),
        v: vec(Math.sin(a) * speed, 1 + Math.random() * range, Math.cos(a) * speed),
        t: 0,
        end: 0.72 + 0.78 * Math.random(),
        c: col || (i % 3 === 0 ? snow : flare),
      })
    }
  }
  return {
    visible(on) {
      flock.visible = on
    },
    spray,
    draw({ dt, t, at, path, guide, quiet, player, trail, secret, pulse, cast, steady, full, melody }) {
      flock.count = 0
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]
        f.t += dt
        if (f.t > f.end) {
          flights.splice(i, 1)
          continue
        }
        if (!quiet) {
          f.p.addScaledVector(f.v, dt)
          f.v.y -= dt * 4.12
          f.v.multiplyScalar(Math.exp(-dt * 0.77))
          add(f.p.x, f.p.y, f.p.z, 0.044 * (1 - (f.t / f.end) ** 3), f.c, 2.06, t * 4 + f.end * 21)
        }
      }
      if (at)
        for (let i = 0; i < 12; i++) {
          const a = (circle * i) / 12 + t * 1.93
          const r = 0.543 + 0.073 * Math.sin(2 * a + 0.313 * t)
          add(
            at.x + Math.sin(a) * r,
            at.y - 0.54 + 0.084 * Math.sin(a * 2 + t),
            at.z + Math.cos(a) * r,
            0.017,
            i % 3 ? flare : snow,
            1.7,
          )
        }
      if (secret)
        for (let i = 0; i < 6; i++) {
          const a = (circle * i) / 6 + t * 3
          add(
            secret.x + Math.sin(a) * 0.49,
            secret.y + 0.287 * Math.cos(t * 3 + i),
            secret.z + Math.cos(a) * 0.49,
            0.027,
            sky,
            1.6,
          )
        }
      if (guide)
        for (let i = 0; i < path.length; i++) {
          const n = path[i]
          const peak = Math.max(0.12, Math.cos(3.61 * t - 0.56 * i))
          add(n.x, n.y + 0.14 + peak * 0.12, n.z, 0.051, peak > 0.57 ? snow : flare, 1 + peak * 0.84)
        }
      if (trail)
        for (let i = 0; i < 11; i++) {
          const a = i * 3.32 + t * 7
          add(
            trail.x + Math.sin(a) * 0.31,
            trail.y + 0.26 * Math.cos(a + 5.14 * t),
            trail.z + Math.sin(a * 2) * 0.26,
            0.009 + i * 0.0011,
            i % 3 ? snow : flare,
            1.71,
            t,
          )
        }
      if (!quiet && pulse && cast) {
        const k = 1 - pulse
        for (let i = 0; i < 42; i++) {
          const a = i * 0.62 + t * 9
          const h = Math.min(1, k * 2.71 - i * 0.008)
          if (h <= 0) continue
          p.copy(player).lerp(cast, h)
          const clip = 0.092 + 0.17 * Math.sin(Math.PI * h)
          add(
            p.x + clip * Math.cos(a),
            p.y + 0.41 * Math.sin(Math.PI * h) + clip * 0.88 * Math.sin(a),
            p.z + clip * Math.sin(a),
            0.05 * pulse,
            i % 3 ? flare : snow,
            1.53,
          )
        }
      }
      melody?.(add, t, quiet, flare, sky, snow)
      if (!quiet && steady)
        for (let i = 0; i < (full ? 97 : 46); i++) {
          const a = 2.39996 * i + 0.17 * t
          const h = (i * 0.34 + t * 0.13) % 1
          const radius = 0.879 + 7.26 * ((i * 0.7351) % 1)
          add(
            steady.x + Math.sin(a) * radius,
            steady.y + h * 5 - 0.37,
            steady.z + Math.cos(a) * radius,
            Math.sin(h * Math.PI) * 0.039,
            i % 3 ? flare : snow,
            1.82,
            Math.sin(a + t),
          )
        }
      if (!flock.count) return
      flock.instanceMatrix.needsUpdate = true
      if (flock.instanceColor) flock.instanceColor.needsUpdate = true
    },
  }
}
