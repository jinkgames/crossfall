import * as T from 'three'
import { group, rod, vec } from './world.js'
import { loft, oval, footShadow } from './models.js'
import { brass, parchment, curve, join, hoop, pin, gold, ink } from './felt.js'

const pi = Math.PI
export function dew(parent, index, floor) {
  const g = group()
  loft(
    g,
    [
      [-0.25, 0, 0, 0.034, 0.034],
      [-0.217, 0, 0, 0.122, 0.122],
      [-0.12, 0, 0, 0.191, 0.191],
      [0.01, 0, 0, 0.192, 0.192],
      [0.115, 0, 0, 0.141, 0.141],
      [0.236, 0, 0, 0.068, 0.068],
      [0.363, 0, 0, 0, 0],
    ],
    0x46dfed,
    17,
  )
  oval(g, 0.099, -0.027, -0.153, 0.045, 0.078, 0.025, 0xecfffe)
  pin(g, -0.057, -0.111, -0.175, 0.071, 0xeeffec)
  hoop(g, 0, -0.117, 0, 0.284, 0.015, gold, true).rotation.y = 0.21
  for (let i = 0; i < 4; i++) {
    const a = i * pi * 0.5
    oval(g, 0.284 * Math.sin(a), -0.117, 0.284 * Math.cos(a), 0.031, 0.031, 0.031, brass)
  }
  join(g, parent)
  return {
    root: g,
    move(t, at) {
      at.copy(floor)
      at.y += 1.311 + 0.185 * Math.sin(t * 2.43 + index * 1.31)
      g.position.copy(at)
      g.rotation.x = 0.176 * Math.sin(t * 2.89)
      g.rotation.z = 0.182 * Math.cos(t * 2.341)
      g.rotation.y = 0.81 * Math.cos(t * 2.186)
    },
  }
}

// Roots grow first, then the petals unfold in two overlapping whorls.
// Set the same pose on re-entry from a later postmark.
export function lily(parent, index, floor) {
  const g = group()
  const jade = 0x2e8b59
  const color = [0xf56c68, 0xa967da, 0xff8b28][index % 3]
  const inside = [0xffc2b7, 0xe1b4ff, 0xffe47f][index % 3]
  loft(
    g,
    [
      [0, 0, 0, 0.224, 0.224],
      [0.123, 0, 0, 0.254, 0.254],
      [0.31, 0, 0, 0.289, 0.289],
      [0.345, 0, 0, 0.341, 0.341],
      [0.428, 0, 0, 0.328, 0.328],
      [0.431, 0, 0, 0.024, 0.024],
    ],
    0x197581,
    16,
  )
  for (const [y, r] of [
    [0.06, 0.244],
    [0.375, 0.34],
    [0.422, 0.331],
  ])
    hoop(g, 0, y, 0, r, 0.014, brass, true)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    pin(g, 0.275 * Math.sin(a), 0.207, 0.275 * Math.cos(a), 0.082, gold, a)
  }
  oval(g, 0, 0.43, 0, 0.289, 0.05, 0.289, 0x61342b)
  join(g, parent, floor.x, floor.y, floor.z)
  footShadow(g).position.y = 0.012
  const stem = group()
  curve(stem, 0.04, jade, [0, 0, 0], [-0.094, 0.39, -0.038], [0, 0.86, 0])
  for (let i = 0; i < 5; i++) {
    const a = 2.36 * i + index
    const leaf = group(stem)
    leaf.position.set(-0.053, 0.088 + i * 0.109, 0)
    leaf.rotation.y = a
    oval(leaf, 0.207, 0, 0, 0.283, 0.047, 0.128, i % 2 ? 0xa8cb32 : 0x42ac62).rotation.z = 0.365
    rod(leaf, vec(0.002, -0.04, 0), vec(0.435, 0.129, 0), 0.014, 0xd9df6d, 0.007, 6)
  }
  join(stem, g, 0, 0.436, 0)
  const bloom = group(stem),
    petals = []
  for (let i = 0; i < 10; i++) {
    const petal = group()
    const inner = i % 2
    const size = inner ? 0.87 : 1
    oval(petal, 0, 0.267 * size, 0, 0.165 * size, 0.269 * size, 0.061, inner ? inside : color)
    oval(petal, 0, 0.217 * size, -0.047, 0.109 * size, 0.225 * size, 0.025, inner ? parchment : inside)
    const a = (pi * i) / 5
    const r = inner ? 0.107 : 0.14
    join(petal, bloom, r * Math.sin(a), 0, r * Math.cos(a))
    petal.rotation.order = 'YXZ'
    petal.rotation.y = a
    petals.push(petal)
  }
  const heart = group()
  oval(heart, 0, 0.039, 0, 0.182, 0.188, 0.182, brass)
  for (let i = 0; i < 8; i++) {
    const a = pi * i * 0.25
    oval(heart, 0.12 * Math.sin(a), 0.181, 0.12 * Math.cos(a), 0.041, 0.048, 0.041, 0xffefab)
  }
  join(heart, bloom)
  function grow(v) {
    const k = T.MathUtils.smoothstep(v, 0, 0.731)
    stem.scale.y = 0.372 + 0.71 * k
    bloom.position.y = 0.838
    bloom.scale.setScalar(0.521 + 0.537 * k)
    bloom.rotation.x = 0.154 + 0.209 * k
    for (let i = 0; i < petals.length; i++) {
      const j = i % 2
      petals[i].rotation.x =
        -0.192 + (1.68 - 0.433 * j) * T.MathUtils.smoothstep(v, 0.27 + 0.22 * j, 0.796 + 0.194 * j)
    }
  }
  grow(0)
  return {
    root: g,
    grow,
    move(t, at) {
      at.copy(floor)
      at.y += 0.52 + stem.scale.y * 0.974
      bloom.rotation.z = 0.135 * Math.sin(1.831 * t + index)
    },
  }
}

export function moonbee(parent, index, floor) {
  const g = group()
  oval(g, 0, 0, 0, 0.152, 0.153, 0.231, 0xffab20)
  for (let i = 0; i < 2; i++) {
    const z = 0.008 + 0.107 * i
    hoop(g, 0, 0, z, i ? 0.117 : 0.139, 0.024, 0x673249, false, 16)
  }
  for (const s of [-1, 1]) {
    oval(g, s * 0.073, 0.026, -0.194, 0.028, 0.036, 0.027, ink)
    oval(g, s * 0.064, 0.037, -0.215, 0.009, 0.011, 0.011, parchment)
    curve(g, 0.008, ink, [s * 0.026, 0.125, -0.11], [s * 0.047, 0.182, -0.11], [s * 0.1, 0.193, -0.1])
    oval(g, s * 0.1, 0.193, -0.1, 0.019, 0.019, 0.019, 0xffe087)
  }
  curve(g, 0.009, ink, [-0.031, -0.015, -0.225], [0, -0.037, -0.225], [0.031, -0.015, -0.225])
  join(g, parent)
  const wings = group()
  for (const s of [-1, 1]) {
    oval(wings, s * 0.158, 0, 0, 0.173, 0.021, 0.086, 0xd6fcff).rotation.z = s * 0.216
    oval(wings, s * 0.126, -0.026, 0.102, 0.109, 0.017, 0.048, 0x8bdcff)
  }
  join(wings, g, 0, 0.111, 0.007)
  const anchor = vec(),
    swoop = vec()
  const offset = (2 * pi * index) / 5
  const beat = (t) => (wings.scale.y = 0.74 + 2.81 * Math.sin(41 * t + offset))
  return {
    root: g,
    move(t, at) {
      const a = offset + 1.221 * t
      at.copy(floor)
      at.x += 1.042 * Math.sin(a)
      at.z += 0.816 * Math.cos(a)
      at.y += 1.77 + 0.546 * Math.cos(2.01 * a)
      g.position.copy(at)
      g.rotation.y = a + 0.32
      beat(t)
    },
    follow(t, dt, me, awake) {
      const a = offset + t * 1.38
      if (awake) {
        anchor.copy(awake)
        anchor.y += 1.107
      } else {
        anchor.copy(me.p)
        anchor.y += 1.197
      }
      if (awake) {
        const s = index % 2 ? 1 : -1
        swoop.set((1.32 + 0.41 * Math.sin(a)) * s, 0.587 * Math.cos(a), 0.614 * Math.cos(a * 0.92))
      } else swoop.set(1.13 * Math.sin(a), 0.34 * Math.sin(2 * a), 0.93 * Math.cos(a))
      swoop.add(anchor)
      const v = anchor.subVectors(swoop, g.position)
      if (v.lengthSq() > 0.001) g.rotation.y = Math.atan2(-v.x, -v.z)
      if (v.lengthSq() > 115 || !t) g.position.copy(swoop)
      else g.position.lerp(swoop, 1 - Math.exp(-dt * 4.73))
      beat(t)
    },
  }
}

// The box under the conservatory tree is part of the level. Let two
// flowering trails spill over its lip when the swarm reaches Fig.
export function garlands(parent) {
  const vines = []
  for (let s of [-1, 1]) {
    const g = group()
    const points = []
    for (let i = 0; i < 16; i++) {
      const t = i / 15
      const x = s * (0.38 + 0.96 * Math.sin(t * pi * 0.57) + 0.126 * Math.sin(t * 12))
      const y = -1.766 * t * t
      const z = 0.129 * t + 0.042 * Math.cos(t * 9)
      points.push([x, y, z])
      const sign = i % 2 ? -s : s
      const a = sign * 1.79 + s * t
      const leaf = oval(
        g,
        x + 0.154 * Math.sin(a),
        y + 0.15 * Math.cos(a),
        z,
        0.096,
        0.217,
        0.055,
        i % 3 ? 0x43b751 : 0xaada42,
      )
      leaf.rotation.z = -a
      if (i % 3 === 2) {
        for (let j = 0; j < 5; j++) {
          const q = (j * 2 * pi) / 5
          const petal = oval(
            g,
            x + 0.086 * Math.sin(q),
            y + 0.086 * Math.cos(q),
            z + 0.046,
            0.063,
            0.098,
            0.028,
            i % 2 ? 0xffafa5 : 0xfff5df,
          )
          petal.rotation.z = -q
        }
        oval(g, x, y, z + 0.093, 0.071, 0.071, 0.046, brass)
      }
      if (i === 4 || i === 9 || i === 13) {
        oval(g, x - 0.094 * s, y - 0.051, z + 0.09, 0.128, 0.131, 0.136, 0xff7114)
        oval(g, x - 0.111 * s, y + 0.027, z + 0.19, 0.034, 0.023, 0.015, gold)
      }
    }
    curve(g, 0.037, 0x229153, ...points)
    vines.push(join(g, parent, 0, 1.961, 2.359))
  }
  return (t, opened) => {
    for (const [i, vine] of vines.entries()) {
      vine.visible = opened > 0.002
      vine.scale.set(Math.sqrt(opened), opened, opened)
      vine.rotation.x = 0.026 * Math.sin(t * 2.05 + i)
    }
  }
}
