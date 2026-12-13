import * as T from 'three'
import { branches, leafFall } from './grove.js'
import { seedGen } from './terrain.js'
import { mesh } from './world.js'

const tau = 2 * Math.PI
// The old tree is the reason the roof has an opening in it. Coarse
// furrows grow into raised roots and divide into seven major branches.
export function citrus(root, solid, pipe, cheap, plants) {
  const rng = seedGen(4027)
  const sprays = [],
    fall = []
  const { vertex, face } = plants
  const lime = new T.Color(0x94b634),
    deep = new T.Color(0x375221),
    orange = new T.Color(0xfc7909).multiplyScalar(1.83)
  const leaf = (x, y, z, a, size, col) => {
    const d = Math.sin(a),
      t = Math.cos(a),
      rise = (rng() - 0.52) * size
    const at = (length, shift, v, c, bend) =>
      vertex(
        [
          x + size * (d * length + t * shift),
          y + rise * length + size * v,
          z + size * (t * length - d * shift),
        ],
        c,
        bend,
      )
    const k = at(0, 0, 0, deep, 0)
    at(0.53, 0.228, 0.08, col, 0.033)
    at(0.515, 0, 0.147, col.clone().multiplyScalar(1.26), 0.023)
    at(0.424, -0.216, 0.091, col, 0.033)
    at(1, 0.14, -0.16, col, 0.046)
    face(k, k + 1, k + 2)
    face(k, k + 2, k + 3)
    face(k + 1, k + 4, k + 2)
    face(k + 2, k + 4, k + 3)
  }
  const orb = new T.IcosahedronGeometry(1, cheap ? 0 : 1)
  const peel = new T.MeshStandardMaterial({ color: orange })
  function fruit(x, y, z, r) {
    const fruit = mesh(orb, peel, solid, x, y, z)
    fruit.scale.set(r, r * 1.12, r)
    fruit.rotation.y = r * 34
    pipe([x, y + r * 0.89, z], [x + 0.047, y + r * 1.85, z + 0.024], 0.019, 0x5b471b, 0.023, 4, true)
    const a = rng() * tau
    leaf(x, y + r, z, a, 0.27, lime)
    leaf(x, y + r, z, a + 2.78, 0.32, deep)
  }
  // Taper each ring unevenly. Bark fissures continue across ring seams.
  const sides = cheap ? 14 : 24
  const ridges = Array.from({ length: sides }, (_, i) => 0.78 + 0.17 * rng() + 0.111 * (i % 2))
  for (let k = 0; k < 9; k++) {
    const y = 1.79 + k * 0.693
    const x = 0.244 * Math.sin((2 * k) / 3),
      z = 0.212 * Math.cos(k * 0.817)
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides + 0.084 * Math.sin(k * 0.61)
      const r = ridges[i] * (0.97 - 0.069 * k + 0.732 * Math.exp(-1.25 * k))
      const tone = new T.Color(i % 2 ? 0x56351d : 0x382619).multiplyScalar(1.14 + rng() * 0.68)
      const ix = vertex([x + Math.cos(a) * r, y, z + Math.sin(a) * r], tone, 0)
      if (k > 0) {
        const j = ix + (i === 0 ? sides - 1 : -1)
        face(ix, j, ix - sides)
        face(j, j - sides, ix - sides)
      }
    }
  }
  // Consecutive rings follow the curve. Keep bark grooves on the
  // same generator as they wind around the fork.
  function limb(a, points, radii, n = cheap ? 5 : 7) {
    const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const count = cheap ? 4 : 7
    const axis = new T.Vector3(-Math.sin(a), 0, Math.cos(a))
    const seed = rng() * 3
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        segment = Math.min(radii.length - 2, Math.floor(t * (radii.length - 1)))
      const r = T.MathUtils.lerp(radii[segment], radii[segment + 1], t * (radii.length - 1) - segment)
      const p = line.getPoint(t),
        d = line.getTangent(t)
      const u = new T.Vector3().crossVectors(d, axis).normalize()
      const v = new T.Vector3().crossVectors(d, u).normalize()
      for (let k = 0; k < n; k++) {
        const angle = (k * tau) / n + seed + 0.327 * t
        const radius = r * (0.942 + 0.085 * Math.cos(4 * angle) + rng() * 0.091)
        const point = p
          .clone()
          .addScaledVector(u, radius * Math.cos(angle))
          .addScaledVector(v, radius * Math.sin(angle))
        const color = new T.Color(k % 3 === 0 ? 0x422715 : 0x5d3820).multiplyScalar(
          0.717 + rng() * 0.68 + t * 0.207,
        )
        const index = vertex(point.toArray(), color, 0)
        if (j) {
          const left = index + (k === 0 ? n - 1 : -1)
          face(index - n, index, left)
          face(left, left - n, index - n)
        }
      }
    }
  }
  const core = (t) => [0.244 * Math.sin((2 * t) / 3), 1.79 + t * 0.693, 0.212 * Math.cos(t * 0.817)]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau
    const q = (r, y, d = 0) => [r * Math.cos(a + d), y, r * Math.sin(a + d)]
    limb(
      a,
      [core(2.1), q(0.85, 2.39), q(1.374, 2.036, 0.16), q(1.856, 1.846, 0.27)],
      [0.424, 0.313, 0.171, 0.042],
      6,
    )
    if (i < 7) plants.ivy(q(0.809, 0)[0], 3.235, q(0.809, 0)[2], i, 8)
  }
  function crown(x, y, z, size, fruits) {
    const n = cheap ? 3 : 5
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + rng() * 0.412
      const k = rng()
      const u = x + Math.sin(a) * size * 0.23,
        v = z + Math.cos(a) * size * 0.23
      const elevation = y + size * (0.37 * k - 0.13)
      const tint = new T.Color(0.49, 1.025, 0.734).multiplyScalar(0.697 + k * 0.625)
      sprays.push([
        u,
        elevation,
        v,
        size * (0.78 + rng() * 0.43),
        size * (0.69 + rng() * 0.295),
        a,
        rng() * 1.72 - 0.87,
        tint,
      ])
      if (j === 0)
        sprays.push([u, elevation - 0.219, v, size * 1.3, size * 0.91, a + 1.212, -1.19, tint])
      if (fruits && j < 2) {
        const py = elevation - 0.247 * size
        const r = 0.127 + 0.084 * rng()
        pipe([u + 0.047, py + r * 1.657, v], [x, y, z], 0.037, 0x50321e, 0.061, 5, true)
        fruit(u, py, v, r)
      }
      if (j === 0) fall.push([x, y - 0.9, z])
    }
  }
  for (let i = 0; i < 7; i++) {
    const base = 3.049 + 0.48 * i,
      a = i * 2.396
    const branch = (r, h, twist = 0) => [Math.cos(a + twist) * r, base + h, Math.sin(a + twist) * r]
    const v = branch(1.446, 0.948, 0.22)
    const bend = branch(2.431, 1.17, 0.085)
    limb(
      a,
      [core((base - 1.79) / 0.693), branch(0.889, 0.421, 0.213), v, bend, branch(2.72, 1.44, 0.09)],
      [0.48, 0.456, 0.344, 0.277, 0.13],
      cheap ? 7 : 11,
    )
    for (const s of [-1, 1]) {
      const elbow = branch(3.762, 2.466 + rng(), s * 0.328)
      const tip = branch(4.942 + rng() * 0.738, 2.69 + rng() * 0.87, s * 0.547)
      limb(
        a,
        [
          branch(2.27, 1.141, 0.094),
          branch(2.992, 1.751, s * 0.139),
          elbow,
          branch(4.48, tip[1] - base - 0.146, s * 0.47),
          tip,
        ],
        [0.264, 0.214, 0.157, 0.085, 0.012],
      )
      crown(...tip, 3.137 + rng(), i % 2 === 1)
      if (i % 2 === 0 && s === 1) crown(...elbow, 3.671, true)
      if (!cheap || s === -1) {
        const w = branch(4.146, 2.063 + rng() * 0.29, s * 0.214)
        limb(a, [elbow, branch(4.091, 2.511, s * 0.28), w], [0.095, 0.068, 0.029], 4)
        for (let j = 0; j < 10; j++)
          leaf(
            w[0] + 0.145 * rng(),
            w[1] + 0.22 * rng(),
            w[2] - 0.274 * rng(),
            j * 2.146,
            0.344 + rng() * 0.374,
            j % 3 ? lime : deep,
          )
        fruit(w[0], w[1] - 0.17, w[2], 0.116 + rng() * 0.067)
      }
    }
    crown(...branch(1.641, 4.931), 4.128, false)
  }
  crown(0, 10.8, 0, 5.921, false)
  // New growth close to the viewer shows the shape of individual leaves.
  for (let i = 0; i < (cheap ? 21 : 49); i++) {
    const a = i * 2.4
    const x = Math.cos(a) * (1.77 + rng() * 0.14),
      z = Math.sin(a) * (1.793 + rng() * 0.14)
    for (let j = 0; j < 6; j++)
      leaf(x, 1.957 + rng() * 0.16, z, a + 2.36 * j, 0.299 + rng() * 0.387, j % 2 ? lime : deep)
  }
  // The packing house sorts each crop into three shallow trays. Scatter
  // bruised fruit around the feet of the stalls, with folded fallen leaves.
  const crop = new T.IcosahedronGeometry(1, cheap ? 0 : 1)
  crop.attributes.normal.copy(crop.attributes.position)
  const hues = [0xe15808, 0xbf3111, 0xf08d0b, 0x7ca326, 0xcc931a].map(
    (c) => new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(1.187) }),
  )
  const pick = (x, y, z, r, i) => {
    const o = mesh(crop, hues[i], solid, x, y, z)
    o.scale.set(r * 1.05, r, r)
    o.rotation.z = rng() * 2.4
  }
  const withered = [0x977527, 0xc69944, 0x817329, 0x677112, 0x6a7728, 0x92592a].map(
    (c) => new T.Color(c),
  )
  const litter = (x, y, z, n, span = 1) => {
    for (let i = 0; i < n; i++) {
      const a = rng() * tau,
        d = span * Math.sqrt(rng())
      plants.litter(
        x + Math.cos(a) * d,
        y + 0.019 + rng() * 0.013,
        z + Math.sin(a) * d,
        a + d,
        0.142 + rng() * 0.189,
        0.041 + rng() * 0.067,
        withered[i % withered.length],
      )
    }
  }
  for (const s of [-1, 1]) {
    const x = 3.529 * s,
      z = 13.212 * s
    for (let i = -1; i <= 1; i++) {
      const dx = x + 1.211 * i
      for (let j = -1; j <= 1; j++)
        for (let k = -2; k <= 2; k++) {
          const px = dx + j * 0.303 + 0.071 * rng(),
            pz = z + 0.277 * k + 0.041 * rng()
          const y = 1.374 + 0.09 * rng() - 0.033 * Math.abs(j)
          pick(px, y, pz, 0.129 + 0.034 * rng(), i + 1 + (rng() > 0.182 ? 0 : 1))
          if (k === 0 || j === 0) leaf(px, y + 0.138, pz, rng() * tau, 0.224, j === 1 ? lime : deep)
        }
      if (!cheap)
        for (const u of [-1, 1])
          for (const v of [-1, 1])
            pick(dx + 0.159 * u, 1.529, z + 0.196 * v, 0.126, i + 1 + (u > 0 ? 0 : 2))
    }
    for (const t of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const px = x + 2.126 * t + 0.476 * t * rng(),
          pz = z + (j - 0.2) * 0.364 * s
        const r = 0.088 + 0.048 * rng()
        pick(px, r, pz, r, j)
        leaf(px, r * 1.78, pz, j, 0.276, deep)
      }
      litter(x, 0, z + 1.183 * t, 19, 2.243)
      litter(-5.136 * s + 2.011 * t, 0, 16.762 * s, 12, 1.06)
      litter(7.792 * s, 0, 7.489 * t, 24, 1.951)
      litter(7.253 * s, 0, 19 * t, 20, 1.939)
      litter(2.728 * s, 0, 2.914 * t, 39, 2.418)
      litter(s * 12, 1, t * 2, 10, 1.17)
      litter(18.342 * s, 4.05, 4.266 * t, 10, 1.54)
    }
    litter(-5.136 * s, 2.65, 15.27 * s, 22, 1.219)
    // Ferns on the bedding walls leave a clear view down the lane.
    const bed = 4.521 * s,
      bz = -2.635 * s
    for (let j = 0; j < (cheap ? 10 : 23); j++) {
      const px = bed + 1.258 * (rng() - 0.5),
        pz = bz + 2.491 * (rng() - 0.5)
      for (let i = 0; i < 6; i++) {
        const a = i * 2.43 + j
        const a0 = 0.184 + 0.214 * rng()
        const h = 1.183 + 0.147 * rng(),
          tx = px + Math.sin(a) * a0,
          tz = pz + Math.cos(a) * a0
        const k = vertex([px, 1.142, pz], deep, 0)
        vertex([tx, h + 0.036, tz], deep, 0.032)
        vertex([px + 0.62 * (tx - px), h + 0.115, pz + 0.62 * (tz - pz)], lime, 0.036)
        face(k, k + 1, k + 2)
        leaf(tx, h + 0.059, tz, a, 0.139 + 0.137 * rng(), i % 2 ? deep : lime)
      }
    }
  }
  orchards(sprays, solid, pipe, cheap)
  const breeze = branches(root, sprays, true)
  if (!cheap) leafFall(root, breeze, fall, [0xffecd9, 0xffeeb0, 0xf9ddb0, 0xb8c445, 0xe3a921])
  return breeze
}
// Tree belts follow the property lines. Use the existing leaf batch so
// the foreground tree and the windbreaks move with one wind clock.
function orchards(sprays, solid, pipe, cheap) {
  const rand = seedGen(941)
  const trunk = 0x46391a
  for (const s of [-1, 1]) {
    for (let i = 0; i < (cheap ? 17 : 28); i++) {
      const row = i % 2 === 0
      const x = row ? -36 + 72 * rand() : s * (24.5 + 9.14 * rand()),
        z = row ? s * (32.5 + 8.17 * rand()) : -33 + 66 * rand()
      const h = 6.56 + 7.611 * rand(),
        spread = rand() > 0.4
      const w = spread ? 7.73 + rand() * 2.934 : 4.148 + rand() * 1.17
      const hue = new T.Color(spread ? 0x98ac74 : 0x629057).multiplyScalar(0.942 + 1.184 * rand())
      pipe([x, 2, z], [x, h + 2, z], 0.422, trunk, 0.119, 6, true)
      for (let j = 0; j < (spread ? 4 : 3); j++) {
        const a = j * 2.437 + i
        const d = spread ? 1.798 : 0.629
        sprays.push([
          x + d * Math.sin(a),
          h + 0.985 * rand(),
          z + d * Math.cos(a),
          w,
          spread ? 0.825 * w : 11.52,
          a,
          rand() * 0.41 - 0.24,
          hue,
        ])
      }
    }
  }
  // A backdrop of grassy, terraced hills remains visible in the gaps.
  const steps = cheap ? 93 : 163
  const pos = [],
    colors = [],
    index = []
  const leaf = new T.Color(0x688245),
    rock = new T.Color(0x426452),
    c = new T.Color()
  for (let j = 0; j < steps; j++) {
    const a = (j / steps) * tau
    const peak =
      21 +
      3.75 * Math.sin(3 * a) -
      7.12 * Math.sin(a * 5) +
      1.41 * Math.sin(a * 9) +
      2.14 * Math.cos(a * 18)
    for (let i = 0; i < 6; i++) {
      const r = 46.92 + i * 7.33 + rand() * 1.68 + 2.646 * Math.cos(a * 8)
      const phi = a + i * 0.016
      const y = (i / 5) ** 0.69 * peak + rand() * 1.268 + Math.sin(i * 2.871) * 1.151 - 1.73
      pos.push(Math.cos(phi) * r, y, Math.sin(phi) * r)
      c.copy(leaf)
        .lerp(rock, 0.129 * i + rand() * 0.294)
        .multiplyScalar(0.641 + rand() * 0.719)
      colors.push(c.r, c.g, c.b)
      if (i < 5) {
        const k = j * 6 + i,
          n = ((j + 1) % steps) * 6 + i
        index.push(k, n, k + 1, n, n + 1, k + 1)
      }
    }
  }
  const field = new T.BufferGeometry()
  field.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  field.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  field.setIndex(index)
  field.computeVertexNormals()
  mesh(field, new T.MeshStandardMaterial(), solid, 0, 0, 0)
}
