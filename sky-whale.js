import { group, vec, box } from './world.js'
import { oval, loft } from './models.js'
import { blink, brass, curve, eyes, gold, ink, join, parchment, pin } from './felt.js'

const tide = 0x27789d,
  mint = 0x7fe6db,
  deep = 0x21436e,
  poppy = 0xd84037

// Profile stations from the nose to the flukes. The dark back overlaps
// the chin so the smile reads against a pale belly even in silhouette.
function hull(g, color, ...stations) {
  loft(
    g,
    stations.map(([z, y, w, h]) => [z, 0, -y, w, h]),
    color,
    20,
  ).rotation.x = Math.PI / 2
}

export function skyWhale(parent, mother = false) {
  const root = group(parent),
    body = group(),
    fins = []
  const sea = mother ? deep : tide
  hull(
    body,
    sea,
    [-0.81, -0.012, 0.133, 0.109],
    [-0.765, 0.014, 0.282, 0.226],
    [-0.642, 0.021, 0.45, 0.367],
    [-0.45, 0.028, 0.567, 0.46],
    [-0.198, 0.032, 0.616, 0.502],
    [0.099, 0.023, 0.58, 0.458],
    [0.33, 0.014, 0.475, 0.367],
    [0.572, 0, 0.343, 0.254],
    [0.74, -0.024, 0.233, 0.191],
    [0.846, -0.022, 0.167, 0.147],
  )
  hull(
    body,
    parchment,
    [-0.811, -0.102, 0.145, 0.028],
    [-0.787, -0.155, 0.243, 0.075],
    [-0.756, -0.155, 0.309, 0.093],
    [-0.629, -0.196, 0.456, 0.173],
    [-0.448, -0.233, 0.553, 0.222],
    [-0.191, -0.266, 0.596, 0.249],
    [0.09, -0.243, 0.563, 0.225],
    [0.348, -0.19, 0.443, 0.179],
    [0.599, -0.146, 0.28, 0.125],
    [0.805, -0.122, 0.143, 0.056],
  )
  curve(
    body,
    0.014,
    ink,
    [-0.378, -0.061, -0.713],
    [-0.256, -0.122, -0.79],
    [0, -0.158, -0.811],
    [0.256, -0.122, -0.79],
    [0.378, -0.061, -0.713],
  )
  for (let i = -2; i <= 2; i++) {
    const x = 0.105 * i,
      lift = 0.009 * i * i
    curve(
      body,
      0.007,
      0xe3ac76,
      [x, -0.224 + lift, -0.776 + lift],
      [x * 1.3, -0.382 + lift, -0.62 + lift],
      [x * 1.4, -0.511 + lift, -0.254],
      [x * 1.36, -0.455 + lift, 0.158],
    )
  }
  for (const s of [-1, 1]) {
    const cheek = oval(body, s * 0.416, -0.043, -0.687, 0.084, 0.036, 0.025, mother ? mint : 0xfe917a)
    cheek.rotation.y = -s * 0.701
    pin(body, s * 0.593, 0.141, -0.097, 0.076, gold, (s * Math.PI) / 2)
    pin(body, s * 0.543, 0.183, 0.08, 0.039, parchment, (s * Math.PI) / 2)
    for (let i = 0; i < 7; i++) {
      const a = i * 0.22
      oval(
        body,
        s * (0.602 - 0.13 * a * a),
        0.052 + 0.044 * Math.sin(4 * a),
        -0.066 + 0.4 * a,
        0.023,
        i % 2 ? 0.011 : 0.02,
        0.021,
        mint,
      )
    }
  }
  // A ribbon and brass tag, just like the ones tied round the letters.
  hull(
    body,
    mother ? brass : poppy,
    [0.162, 0.023, 0.564, 0.466],
    [0.19, 0.018, 0.575, 0.467],
    [0.309, 0.012, 0.514, 0.407],
    [0.33, 0.014, 0.482, 0.389],
  )
  hull(body, gold, [0.26, 0.017, 0.544, 0.44], [0.277, 0.014, 0.539, 0.43])
  if (!mother) {
    box(body, 0, -0.443, 0.247, 0.204, 0.126, 0.031, gold).rotation.z = 0.18
    pin(body, 0, -0.508, 0.233, 0.046, poppy)
  }
  loft(
    body,
    [
      [0.19, 0, 0.48, 0.082, 0.175],
      [0.335, 0, 0.521, 0.052, 0.1],
      [0.452, 0, 0.602, 0.028, 0.051],
      [0.519, 0, 0.673, 0.012, 0.009],
    ],
    sea,
  )
  // A small crown of foam. The arch is attached to the head, the drops
  // above it travel freely through their own little orbits.
  for (const s of [-1, 1]) {
    curve(
      body,
      0.021,
      mint,
      [0, 0.471, -0.266],
      [0.028 * s, 0.627, -0.284],
      [0.131 * s, 0.698, -0.242],
      [0.192 * s, 0.666, -0.237],
    )
    oval(body, 0.192 * s, 0.656, -0.237, 0.039, 0.064, 0.04, mint).rotation.z = 0.37 * s
  }
  join(body, root)
  const gaze = eyes(body, 0.271, 0.061, -0.764, 0.091, mother ? 0x247080 : 0x5b3347)
  for (const s of [-1, 1]) {
    const fin = group()
    loft(
      fin,
      [
        [0, 0, 0, 0.07, 0.136],
        [0.193, 0, 0.021, 0.092, 0.186],
        [0.387, 0, 0.105, 0.067, 0.16],
        [0.541, 0, 0.202, 0.039, 0.11],
        [0.608, 0, 0.304, 0.007, 0.017],
      ],
      sea,
    )
    curve(fin, 0.014, mint, [0, 0.106, -0.156], [0, 0.313, -0.118], [0, 0.503, 0.06], [0, 0.59, 0.227])
    oval(fin, 0, 0.445, 0.17, 0.077, 0.041, 0.074, mother ? gold : mint)
    fin.rotation.order = 'YXZ'
    fins.push(join(fin, body, s * 0.501, -0.142, -0.121))
  }
  const tail = group()
  hull(
    tail,
    sea,
    [-0.158, 0, 0.221, 0.158],
    [0.06, 0.005, 0.204, 0.168],
    [0.307, 0.018, 0.151, 0.126],
    [0.535, 0.049, 0.123, 0.11],
    [0.663, 0.072, 0.063, 0.046],
  )
  hull(tail, mint, [0.38, 0.021, 0.15, 0.132], [0.417, 0.031, 0.144, 0.131])
  join(tail, body, 0, -0.016, 0.769)
  const fan = group()
  for (const s of [-1, 1]) {
    loft(
      fan,
      [
        [-0.05, 0, 0.023, 0.126, 0.18],
        [0.161, -s * 0.012, 0.044, 0.098, 0.231],
        [0.361, -s * 0.034, 0.139, 0.076, 0.202],
        [0.526, -s * 0.063, 0.273, 0.044, 0.11],
        [0.6, -s * 0.082, 0.408, 0.009, 0.018],
      ],
      sea,
    ).rotation.z = (-s * Math.PI) / 2
    curve(
      fan,
      0.017,
      mint,
      [0.081 * s, 0.043, -0.149],
      [0.302 * s, 0.051, -0.102],
      [0.504 * s, 0.067, 0.119],
      [0.589 * s, 0.081, 0.35],
    )
  }
  join(fan, tail, 0, 0.071, 0.62)
  // Use the same sewn material as the courier. No new shader to link
  // when the first drops break the surface.
  const drops = Array.from({ length: 3 }, (_, i) => {
    const g = group()
    oval(g, 0, 0, 0, 0.027, 1, 0.027, i === 1 ? gold : mint)
    return join(g, body)
  })
  function swim(t, call = 0) {
    const phase = t * (mother ? 1.863 : 3.174)
    body.rotation.x = 0.093 * Math.sin(phase) + call * 0.293
    body.rotation.z = 0.084 * Math.cos(phase * 0.5)
    tail.rotation.x = 0.468 * Math.sin(phase - 1.4)
    fan.rotation.x = 0.412 * Math.sin(phase - 2.83)
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      fins[i].rotation.z = -s * (1.997 + 0.301 * Math.sin(phase - 0.732 + s * 0.42) - call * 0.619)
      fins[i].rotation.y = -s * (0.299 + 0.128 * Math.sin(phase - 1.55))
    }
    gaze.scale.y = blink(t) * (1 - 0.634 * call)
    drops.forEach((drop, i) => {
      const f = (t * 1.05 + i / 3) % 1
      drop.position.set(
        (i - 1) * 0.237 * f,
        0.574 + (0.363 + call * 0.36) * 4 * f * (1 - f),
        -0.292 + 0.12 * f,
      )
      drop.scale.y = 0.037 + 0.029 * Math.abs(2 * f - 1)
    })
  }
  return { root, swim }
}
