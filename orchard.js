import { lightBatches } from './districts.js'
import { packing } from './packing.js'
import { glasshouse } from './glasshouse.js'
import { citrus } from './citrus.js'
import { foliage } from './flora.js'
import { cableway } from './cableway.js'

const sides = [-1, 1],
  rust = 0xa1462b,
  fir = 0x23564c,
  iron = 0x263637,
  cream = 0xefd6a2,
  ochre = 0xffac31
const top = 4.05
export function railbed(a, rand) {
  const paint = (x, z, w, d, c) => {
    a.fillStyle = c
    a.fillRect(x, z, w, d)
  }
  // Pavers at the ends, a diamond of garden tiles in the concourse.
  for (let i = -10; i < 10; i++)
    for (let j = -12; j < 12; j++) {
      const x = 2.19 * i,
        z = 2.38 * j
      paint(x, z, 2.185, 0.056, '#22190e91')
      paint(x, z, 0.041, 2.37, '#241b17ae')
      paint(x + 0.057, z + 0.067, 2.101, 2.28, rand() > 0.48 ? '#8e98712a' : '#3d2b1b18')
    }
  a.save()
  a.beginPath()
  a.rect(-7.66, -7.42, 15.32, 14.84)
  a.clip()
  a.rotate(Math.PI / 4)
  for (let i = -12; i < 12; i++)
    for (let j = -12; j < 12; j++) {
      const x = 0.94 * i,
        z = 0.94 * j
      paint(x, z, 0.9, 0.89, (i + j) % 2 ? '#bcaf87a8' : '#6d8271a8')
      paint(x - 0.077, z - 0.077, 0.135, 0.135, '#303d2cbd')
    }
  a.restore()
  for (const s of sides) {
    for (const dz of [2.47, 7.41]) {
      paint(-7.43, s * dz - 0.121, 14.86, 0.242, '#344e46')
      paint(-7.43, s * dz - 0.05, 14.86, 0.1, '#d2ac55')
      paint(s * dz - 0.117, -7.41, 0.234, 14.81, '#3e574a')
      paint(s * dz - 0.047, -7.41, 0.094, 14.81, '#cb9b57')
    }
    // Laid flush with the floor so none of the ties catch a player.
    const x = s * 12
    paint(x - 1.92, -28, 3.84, 56, '#59544e')
    for (let j = 0; j < 2500; j++)
      paint(
        x - 1.92 + rand() * 3.78,
        rand() * 56 - 28,
        0.07 + rand() * 0.119,
        0.084,
        rand() > 0.57 ? '#bca48069' : '#1c121d6e',
      )
    for (let j = -39; j <= 39; j++) {
      const z = j * 0.711
      paint(x - 1.659, z - 0.13, 3.32, 0.274, '#251b10')
      paint(x - 1.61, z - 0.119, 3.22, 0.219, rand() < 0.3 ? '#594330' : '#523725')
      paint(x - 1.58, z - 0.118, 3.05, 0.041, '#957256')
      for (const t of sides) {
        paint(x + 1.13 * t - 0.234, z - 0.112, 0.46, 0.226, '#241f1e')
        paint(x + 1.267 * t - 0.046, z - 0.05, 0.081, 0.104, '#99918d')
      }
    }
    for (const t of sides) {
      const rail = x + 1.13 * t
      paint(rail - 0.111, -28, 0.238, 56, '#281915')
      paint(rail - 0.066, -28, 0.146, 56, '#838486')
      paint(rail - 0.046, -28, 0.054, 56, '#eed8aa')
      paint(x + 1.943 * t - 0.07, -28, 0.14, 56, '#5d503a')
      for (let j = -32; j < 32; j++) {
        paint(x + 2.124 * t - 0.057, j * 0.84, 0.121, 0.772, '#daa341')
        if (j % 4 === 1) paint(x + 2.271 * t - 0.042, j * 0.84, 0.079, 0.781, '#e4dcc3')
      }
    }
    for (let i = 0; i < 68; i++) {
      const xx = (20.037 - 1.969 * rand()) * s,
        zz = rand() * 55 - 27.5
      for (let j = 0; j < 21; j++)
        paint(xx + rand() - 0.49, zz + rand() - 0.49, 0.128, 0.081, j % 2 ? '#9490438d' : '#38400ca2')
    }
  }
}

// Cross the freight shed through the wagon, along its roof from the
// loading balcony, or through the overgrown conservatory at track level.
export function orchard({
  root,
  solid,
  block,
  trim,
  wire,
  pipe,
  container,
  crate,
  wood,
  steelTex,
  sign,
  collider,
  cheap,
  concrete,
  gravel,
  brick,
  rand,
}) {
  const tint = (base, c, gain = 1.46) => {
    const m = base.clone()
    m.color.set(c).multiplyScalar(gain)
    return m
  }
  const stone = tint(concrete, 0xc1ad8f),
    masonry = tint(brick, 0xc67047, 1.64),
    painted = tint(concrete, fir, 1.76),
    boards = tint(wood, 0xf4ce96, 1.54)
  const plants = foliage(root, true)
  const draw = packing(solid)
  const plank = tint(gravel, 0x908f82)
  block(0, -0.25, 0, 44, 0.25, 58, plank, false)
  const lit = [],
    halos = []
  function bulb(x, y, z, w, h, d, color = 0xffbc54, r = 1.28) {
    lit.push([x, y, z, w, h, d, color])
    if (r) halos.push([x, y, z, color, r])
  }
  function flight(x, z, s, w, side = false, high = false) {
    const n = high ? 18 : 5
    const h = high ? top : 1
    for (let i = 0; i < n; i++) {
      const p = s * (i + 0.5) * 0.45,
        y = (h * (i + 1)) / n
      block(x - (side ? p : 0), 0, z - (side ? 0 : p), side ? 0.45 : w, y, side ? w : 0.45, boards)
      const end = p - s * 0.233
      trim(
        x - (side ? end : 0),
        y - 0.041,
        z - (side ? 0 : end),
        side ? 0.039 : w,
        0.083,
        side ? w : 0.039,
        iron,
      )
      if (i === 0 || i === n - 1 || (high && i % 3 === 1))
        trim(
          x - (side ? end : 0),
          y - 0.003,
          z - (side ? 0 : end),
          side ? 0.073 : w,
          0.019,
          side ? w : 0.073,
          ochre,
        )
    }
    const span = n * 0.45,
      angle = Math.atan(h / span)
    for (const t of sides) {
      const dx = x + (side ? -s * span * 0.5 : t * (w * 0.5 - 0.064)),
        dz = z + (side ? t * (w * 0.5 - 0.064) : -s * span * 0.5)
      const length = Math.hypot(h, span)
      const slope = (base, width, height, c) => {
        const b = trim(dx, base, dz, side ? length : width, height, side ? width : length, c)
        if (side) b.rotation.z = -s * angle
        else b.rotation.x = s * angle
      }
      slope(h / 2 + 0.1, 0.151, 0.142, high ? fir : cream)
      if (high) {
        slope(h / 2 + 0.994, 0.1, 0.1, cream)
        slope(h / 2 + 0.566, 0.071, 0.081, iron)
        trim(dx, 0.335, dz, 0.157, 0.421, 7.548, masonry)
        for (let i = 0; i < 6; i++)
          trim(dx, 0.65 + i * 0.753, dz + s * (3.749 - i * 1.516), 0.092, 1.051, 0.093, fir)
        trim(dx + t * 0.048, 1.421, dz - 0.94 * s, 0.126, 0.245, 5.54, fir).rotation.x = s * angle
      }
    }
  }
  const soot = 0x332a21
  function wheel(x, y, z, u) {
    const cap = (a, b, r, c) => pipe([x + u * a, y, z], [x + u * b, y, z], r, c, r, cheap ? 7 : 12)
    cap(-0.072, 0.129, 0.442, iron)
    cap(0.13, 0.142, 0.352, 0x8d7560)
    cap(0.146, 0.182, 0.218, iron)
    cap(0.184, 0.211, 0.087, 0xaf7147)
  }
  function wagon(s) {
    const x = s * 12
    const c = tint(steelTex, s > 0 ? rust : fir, 1.966),
      rail = s > 0 ? 0x883421 : 0x184745
    const mark = 'side' + (s > 0 ? 0 : 1)
    block(x, 0, 0, 4.1, 1, 15.4, boards)
    block(x, top - 0.33, 0, 4.1, 0.33, 15.4, c)
    trim(x, 0.386, 0, 4.121, 0.749, 15.373, soot)
    trim(x, 0.842, 0, 4.212, 0.232, 15.525, iron)
    trim(x, 3.841, 0, 4.241, 0.224, 15.531, iron)
    for (let j = 0; j < 22; j++) {
      const z = -7.23 + 0.688 * j
      trim(x, top + 0.023, z, 3.85, 0.046, 0.083, rail)
    }
    for (const u of sides) {
      flight(x, 9.95 * u, u, 3.59)
      flight(x + 4.3 * u, 0, u, 3.1, true)
      const edge = x + u * 2.05
      const a = (u * Math.PI) / 2,
        end = u * 7.72
      trim(x, 3.701, end, 4.161, 0.241, 0.241, rail)
      trim(x, 3.716, end + u * 0.128, 3.616, 0.044, 0.051, cream)
      sign(
        x,
        3.86,
        end + u * 0.175,
        2.651,
        0.356,
        s === 1 ? 'E1     CITRUS' : 'W2     EXPRESS',
        '#26362f',
        '#ffe0a4',
        face(u),
      )
      trim(x, 3.69, u * 6.72, 1.985, 0.113, 0.287, iron)
      bulb(x, 3.614, u * 6.72, 1.644, 0.056, 0.161)
      trim(x + u * 1.815, 1.024, 0, 0.071, 0.046, 15.1, ochre)
      trim(x + u * 1.979, 3.811, 0, 0.246, 0.192, 4.059, rail)
      bulb(edge + 0.088 * u, 3.851, 0, 0.072, 0.077, 2.52, 0xffb23e, 1.726)
      for (const v of sides) {
        const z = v * 4.825
        block(x + u * 1.964, 1, z, 0.172, top - 1.33, 5.75, c)
        for (const off of [2.039, 6.254, 7.616]) {
          trim(edge, 2.375, off * v, 0.191, 2.771, 0.192, iron)
          trim(edge + 0.104 * u, 2.375, off * v, 0.044, 2.447, 0.083, cream)
        }
        for (const y of [1.12, 2.994, 3.572]) trim(edge, y, z, 0.123, 0.146, 5.713, rail)
        const name = v === s ? mark : 'marque'
        trim(edge + u * 0.037, 2.101, 3.665 * v, 0.138, 1.78, 1.979, iron)
        draw(name, edge + 0.119 * u, 2.108, 3.665 * v, 1.683, 1.659, a, 1.292)
        draw('car', edge + u * 0.018, 2.501, 5.371 * v, 1.283, 0.73, a, 1.422)
        const inboard = x + u * 1.859
        draw(
          v === s ? 'orchard' : 'window',
          inboard,
          2.695,
          z,
          2.969,
          1.279,
          -a,
          v === s ? 1.782 : 2.255,
        )
        trim(inboard, 1.856, z, 0.073, 0.119, 5.442, cream)
        for (const t of [-1, 0, 1])
          trim(edge + 0.002 * u, 2.325, v * (6.916 + t * 0.365), 0.152, 2.563, 0.116, rail)
        trim(edge + u * 0.048, 2.361, 6.915 * v, 0.109, 0.135, 2.58, iron).rotation.x = -v * 1.064
        for (const dz of [4.19, 5.391]) wheel(edge, 0.444, v * dz, u)
        trim(edge + 0.15 * u, 0.479, 4.8 * v, 0.101, 0.117, 1.78, soot)
        trim(edge + 0.115 * u, 1.112, 2.426 * v, 0.092, 0.091, 0.36, cream)
        trim(edge + 0.114 * u, 1.112, 5.686 * v, 0.092, 0.091, 0.36, cream)
        if (u === -s || v === s) {
          const dz = 7.417 * v
          trim(x + 1.851 * u, 3.139, dz, 0.104, 0.29, 0.336, iron)
          bulb(x + 1.774 * u, 3.139, dz, 0.075, 0.154, 0.218, 0xff8b41, 0.616)
        }
      }
    }
    for (const u of sides) {
      trim(x + u * 0.997, 3.683, 0, 1.79, 0.071, 0.323, iron)
      bulb(x + u * 0.997, 3.627, 0, 1.681, 0.049, 0.172, 0xffc862, 1.39)
    }
    // Shift the loads to opposite corners, leaving a diagonal aisle.
    for (const u of sides) crate(x + u * 1.05, 4.671 * u, 1.12, 1.639, 1)
    crate(x - 0.79 * s, -3.266 * s, 1.112, 1.6, top)
  }
  function platform(s) {
    const x = s * 18.36
    flight(x, 18.1 * s, s, 3.85, false, true)
    block(x, top - 0.365, 1.91 * s, 4.25, 0.365, 16.18, boards)
    block(15.1425 * s, top - 0.365, -4.189 * s, 2.185, 0.365, 4.003, boards)
    block(17.883 * s, 0, 5.77 * s, 3.3, top - 0.365, 3.61, masonry)
    block(17.4 * s, 0, -4.89 * s, 2.37, top - 0.365, 2.3, stone)
    block(16.921 * s, top, 4.6 * s, 1.32, 1.19, 3.411, masonry)
    crate(s * 18.78, -2.72 * s, 1.44, 1.72, top)
    const edge = 16.247 * s
    for (const y of [3.745, 3.999]) {
      trim(edge, y, s * 1.907, 0.124, 0.091, 16.21, iron)
      for (const z of [-6.184, -2.196]) trim(15.14 * s, y, z * s, 2.31, 0.085, 0.081, iron)
    }
    for (let i = 0; i < 9; i++) trim(x, 3.622, s * (9.816 - 1.963 * i), 4.216, 0.164, 0.16, fir)
    // Highlight the crossover with a broken yellow line.
    for (let j = 0; j < 8; j++)
      for (const i of [0, 1])
        trim(
          s * (16.021 - 0.246 * j),
          4.066,
          s * (-5.992 + 3.612 * i),
          0.139,
          0.026,
          0.221,
          ochre,
        ).rotation.y = 0.37
    trim(edge, 4.052, 3.852 * s, 0.099, 0.105, 11.99, ochre)
    trim(16.91 * s, 5.261, 4.599 * s, 1.471, 0.136, 3.542, stone)
    for (const u of sides) {
      draw('orchard', 16.921 * s + 0.682 * u, 4.651, 4.6 * s, 2.423, 0.885, (u * Math.PI) / 2, 1.26)
      const front = 5.77 * s + 1.84 * u
      trim(17.895 * s, 0.244, front, 3.373, 0.472, 0.153, stone)
      trim(17.895 * s, 2.931, front, 3.46, 0.224, 0.357, fir)
      draw('window', 17.895 * s, 1.905, front + 0.044 * u, 2.974, 1.524, face(u), 1.656)
      draw('door', 17.468 * s, 1.275, -4.889 * s + 1.178 * u, 1.359, 2.549, face(u), 1.382)
    }
    const a = (-s * Math.PI) / 2
    for (const z of [7.48, 4.05, -3.784, -5.896]) {
      trim(edge, 1.84, z * s, 0.166, 3.64, 0.173, fir)
      trim(edge, 0.28, z * s, 0.286, 0.56, 0.276, iron)
      trim(edge, 3.295, z * s, 0.213, 0.386, 0.211, cream)
    }
    draw('door', 16.204 * s, 1.321, 5.762 * s, 1.379, 2.642, a, 1.791)
    draw('side' + (s > 0 ? 0 : 1), 16.18 * s, 1.916, -4.899 * s, 1.811, 1.811, a, 1.349)
    for (const z of [5.77, -4.9]) {
      trim(16.011 * s, 2.989, z * s, 0.546, 0.12, 1.818, iron)
      bulb(15.911 * s, 2.884, z * s, 0.185, 0.093, 1.54)
    }
    trim(17.446 * s, 3.544, 0, 0.423, 0.16, 3.025, iron)
    bulb(17.444 * s, 3.424, 0, 0.227, 0.099, 2.512, 0xffdfa1)
    for (const z of [3.123, 4.417, 5.91])
      for (let j = 0; j < 3; j++) plants.ivy(16.126 * s, 5.338, (z + 0.089 * j) * s, j + 2, 4 + j * 2)
    // The reverse approach terminates at a little dispatch office.
    const dz = -15.647 * s,
      dx = 17.641 * s
    block(dx, 0, dz, 5.718, 2.42, 3.114, painted)
    trim(dx, 2.43, dz, 5.903, 0.134, 3.263, cream)
    trim(dx, 2.337, dz, 5.969, 0.099, 3.377, iron)
    for (const z of [-1, 1]) {
      draw('window', dx - s * 0.962, 1.319, dz + z * 1.576, 3.193, 1.519, face(z), 2.11)
      draw('door', dx + s * 1.664, 1.129, dz + z * 1.574, 1.253, 2.258, face(z), 1.737)
      trim(dx - s * 0.963, 0.535, dz + z * 1.599, 3.496, 0.114, 0.148, stone)
      for (const i of [-1, 1]) trim(dx + 2.732 * i, 1.216, dz + 1.556 * z, 0.184, 2.367, 0.127, cream)
    }
    draw('orchard', 14.757 * s, 1.231, dz, 2.519, 1.139, a, 1.394)
    for (let j = 0; j < 6; j++) plants.ivy(14.68 * s, 2.488, dz + (1.249 - j * 0.097) * s, j * 2, 3 + j)
  }
  function planter() {
    block(0, 0, 0, 4.39, 1.88, 4.39, stone)
    collider(0, 1.88, 0, 1.58, 5.594, 1.58, 'wood')
    for (const [y, w, h, c] of [
      [0.139, 4.565, 0.276, iron],
      [0.319, 4.506, 0.134, cream],
      [1.608, 4.412, 0.114, fir],
      [1.736, 4.562, 0.144, iron],
      [1.856, 4.625, 0.103, cream],
      [1.94, 4.399, 0.078, 0x566331],
    ])
      trim(0, y, 0, w, h, w, c)
    for (const s of sides) {
      draw('orchard', 0, 0.984, s * 2.21, 2.186, 1.071, face(s), 1.28)
      draw('shed', 2.208 * s, 0.984, 0, 2.364, 1.051, (s * Math.PI) / 2, 1.26)
      for (const t of sides) {
        trim(2.122 * t, 0.969, 2.125 * s, 0.24, 1.486, 0.24, fir)
        for (const u of [1.458, 1.829]) {
          trim(u * t, 0.964, 2.208 * s, 0.193, 0.894, 0.077, cream)
          trim(2.21 * t, 0.964, u * s, 0.072, 0.894, 0.19, cream)
        }
        for (let i = 0; i < 3; i++) {
          plants.ivy((1.336 + i * 0.249) * s, 1.964, 2.312 * t, i, 5 + i * 3)
          plants.ivy(2.308 * t, 1.97, (1.136 + i * 0.336) * s, i + 1, 5 + i * 2)
        }
      }
    }
  }
  const face = (s) => (s > 0 ? 0 : Math.PI)
  function brickwork(s) {
    const x = 6.41 * s,
      z = 7.4 * s,
      u = -5.731 * s
    block(x, 0, z, 2.991, 3.638, 1.18, masonry)
    block(u, 0, z, 4.53, 2.87, 1.18, masonry)
    for (const [center, w, h] of [
      [x, 3, 3.64],
      [u, 4.53, 2.87],
    ]) {
      trim(center, 0.23, z, w + 0.13, 0.46, 1.287, stone)
      trim(center, h, z, w + 0.174, 0.213, 1.352, cream)
      trim(center, h - 0.196, z, w + 0.082, 0.219, 1.271, fir)
      for (const t of sides) {
        trim(center + t * (w / 2 - 0.192), h * 0.51, z, 0.317, h, 1.308, stone)
        trim(center + t * (w / 2 - 0.187), h - 0.382, z, 0.472, 0.138, 1.385, cream)
      }
    }
    for (const t of sides) {
      const back = t !== s,
        mark = z + 0.614 * t
      const px = x - 0.208 * s
      trim(px, 1.989, mark, 2.061, 2.312, 0.116, iron)
      draw(
        back ? 'side' + (s > 0 ? 0 : 1) : 'marque',
        px,
        2.02,
        mark + 0.071 * t,
        1.94,
        2.079,
        face(t),
        1.416,
      )
      trim(u, 1.545, mark, 3.389, 1.82, 0.091, iron)
      draw(
        back ? 'window' : 'shed',
        u,
        1.559,
        mark + 0.058 * t,
        3.248,
        1.643,
        face(t),
        back ? 1.82 : 1.356,
      )
      trim(u, 0.574, mark, 3.62, 0.112, 0.256, cream)
      trim(u, 2.483, mark + 0.019 * t, 3.659, 0.148, 0.22, fir)
      for (let j = 0; j < 4; j++)
        plants.ivy(u + (j - 1.5) * 0.155, 2.881, mark + 0.109 * t, 2 * j, 4 + j)
      for (let j = 0; j < 4; j++)
        plants.ivy(px + (0.477 + 0.116 * j) * s, 3.641, mark + 0.108 * t, 2 * j, 9 - j)
    }
    block(-7.34 * s, 0, 3.746 * s, 1.071, 2.1, 2.65, painted)
    trim(-7.34 * s, 2.112, 3.746 * s, 1.203, 0.155, 2.761, stone)
    for (const t of sides)
      draw('window', -7.34 * s + 0.558 * t, 1.173, 3.746 * s, 2.233, 1.202, (t * Math.PI) / 2, 1.87)
    for (const u of sides) collider(s * 7.659, 0, 7.4 * u, 0.679, 6.37, 0.806, 'metal')
    const bed = 4.521 * s,
      bz = -2.635 * s
    block(bed, 0, bz, 1.785, 1.083, 2.911, painted)
    trim(bed, 0.14, bz, 1.87, 0.273, 3.03, masonry)
    trim(bed, 1.036, bz, 1.899, 0.186, 3.02, cream)
    trim(bed, 1.134, bz, 1.796, 0.057, 2.937, 0x5b572f)
    for (const t of sides) draw('orchard', bed + t * 0.904, 0.606, bz, 1.53, 0.573, (t * Math.PI) / 2)
  }
  // The packing houses wrap the field. Keep a high transom on the
  // loading side so it is still a distinct facade when seen from above.
  function workshops(s) {
    const x = 21 * s,
      a = (-s * Math.PI) / 2
    block(x, 0, 0, 1, 7.486, 55, painted, false)
    block(x, 0, 0, 1.087, 1.298, 55, masonry, false)
    for (const [y, h, w, c] of [
      [0.116, 0.222, 1.222, iron],
      [1.309, 0.146, 1.24, cream],
      [4.46, 0.124, 1.277, iron],
      [7.225, 0.321, 1.24, iron],
      [7.468, 0.126, 1.43, ochre],
    ])
      trim(x, y, 0, w, h, 55, c)
    for (let i = -4; i <= 4; i++) {
      const z = i * 6.089 * s
      if (Math.abs(i) !== 2) {
        draw('window', 20.468 * s, 5.781, z, 5.573, 2.521, a, 1.51 + rand() * 0.77)
        trim(20.406 * s, 5.641, z, 0.097, 2.636, 0.111, cream)
      }
      const p = z + 2.993 * s
      trim(20.453 * s, 3.674, p, 0.221, 7.337, 0.32, masonry)
      trim(20.42 * s, 1.206, p, 0.203, 2.411, 0.394, iron)
      if (i !== 1 && i !== 2) {
        const plaque = i === -4 || i === 3 ? 'orchard' : i === 0 || i === -2 ? 'door' : 'window'
        if (plaque === 'door') {
          draw(plaque, 20.443 * s, 1.567, z - s * 0.914, 1.633, 3.136, a, 1.618)
          draw('car', 20.444 * s, 2.062, z + s * 0.963, 1.519, 0.872, a, 1.262)
        } else {
          draw(plaque, 20.444 * s, 2.798, z, 4.776, 2.377, a, 1.648)
          trim(20.428 * s, 1.57, z, 0.251, 0.181, 5.02, stone)
        }
        if (i % 3 === 0)
          for (let j = 0; j < 4; j++) plants.ivy(20.289 * s, 4.524, p - s * (0.194 * j + 0.55), j + 1, 6)
      }
    }
    for (const t of sides) {
      const z = 12.215 * t
      // Cable sheds hide the instant when a suspended crate turns round.
      block(23.46 * s, 7.447, z, 5.82, 8.511, 5.89, masonry, false)
      draw('orchard', 20.509 * s, 8.946, z, 5.041, 2.261, a, 1.46)
      trim(20.48 * s, 12.798, z, 0.294, 4.29, 3.65, iron)
      trim(20.287 * s, 12.692, z, 0.127, 4.134, 3.308, 0x101513)
      for (const u of sides) {
        trim(20.198 * s, 12.78, z + 1.677 * u, 0.454, 4.337, 0.233, ochre)
        bulb(19.931 * s, 11.066, z + 1.666 * u, 0.15, 0.225, 0.18, 0xff8313, 0.921)
        trim(20.532 * s, 11.696, z + 2.82 * u, 0.378, 8.267, 0.423, stone)
        draw('window', 23.427 * s, 13.722, z + 2.964 * u, 4.833, 2.301, face(u), 1.735)
        draw('side' + (s > 0 ? 0 : 1), 23.427 * s, 9.917, z + 2.975 * u, 3.287, 3.218, face(u), 1.535)
      }
      trim(23.428 * s, 15.346, z, 6.211, 0.317, 6.237, cream)
      trim(23.428 * s, 15.991, z, 6.951, 0.314, 6.936, fir)
      trim(23.428 * s, 16.322, z, 6.517, 0.382, 6.521, iron)
      // Spear of oxidised copper on the roof.
      pipe([23.426 * s, 16.507, z], [23.426 * s, 18.129, z], 0.122, iron, 0.047, 7)
      wire([23.426 * s, 17.923, z], [12 * t, 7.981, 28 * t], 1.84, 0.021)
    }
    wire([23.426 * s, 17.89, -12.215], [23.426 * s, 17.89, 12.215], 1.472, 0.027)
  }
  function gates(s) {
    const z = 28 * s,
      a = face(-s)
    block(0, 0, z, 44, 5.42, 1, masonry, false)
    trim(0, 0.38, z, 42, 0.767, 1.226, stone)
    trim(0, 5.148, z, 42, 0.285, 1.212, iron)
    trim(0, 5.426, z, 42, 0.206, 1.391, cream)
    for (const t of sides) {
      const x = t * 12
      block(x, 0, z, 7.37, 7.915, 1.057, painted, false)
      trim(x, 2.676, s * 27.416, 6.524, 5.356, 0.125, iron)
      for (let j = 0; j < 24; j++)
        trim(x, 0.25 + 0.202 * j, 27.281 * s, 6.198, 0.189, 0.177, j % 4 ? 0x454f49 : 0x5e685d)
      for (const u of sides) {
        trim(x + u * 3.431, 3.86, 27.41 * s, 0.438, 7.86, 0.448, stone)
        trim(x + u * 3.436, 1.439, 27.162 * s, 0.382, 2.878, 0.079, iron)
        for (let j = 0; j < 5; j++)
          trim(x + u * 3.43, 0.45 + j * 0.481, 27.111 * s, 0.407, 0.181, 0.029, ochre).rotation.z =
            0.434 * u
      }
      trim(x, 5.253, 27.338 * s, 6.343, 0.178, 0.687, iron)
      bulb(x, 5.14, s * 27.115, 4.116, 0.077, 0.23, 0xffc76d, 2.33)
      draw('window', x, 6.454, 27.422 * s, 5.979, 1.79, a, 1.58)
      trim(x, 7.863, z, 7.729, 0.291, 1.568, iron)
      draw('side' + (t > 0 ? 0 : 1), x, 2.475, s * 27.166, 2.911, 2.91, a, 1.513)
      const cap = t * 18.69
      draw('window', cap, 2.871, 27.449 * s, 4.416, 2.01, a, 1.754)
      draw('door', t * 6.319, 1.519, 27.335 * s, 1.552, 3.038, a, 1.68)
      trim(t * 6.319, 3.227, 27.323 * s, 2.189, 0.16, 0.746, fir)
      bulb(t * 6.32, 3.123, 27.019 * s, 1.618, 0.086, 0.143, 0xffb96b)
      for (const X of [4.953, 7.938, 16.123, 20.242]) {
        trim(t * X, 2.591, 27.476 * s, 0.32, 5.271, 0.327, stone)
        trim(t * X, 5.33, 27.467 * s, 0.519, 0.421, 0.498, iron)
      }
      for (let j = 0; j < 3; j++) plants.ivy(t * (4.632 + j * 0.111), 5.467, 27.288 * s, j + 1, 5)
    }
    trim(0, 2.873, 27.482 * s, 9.011, 4.242, 0.123, fir)
    draw('shed', 0, 2.848, 27.391 * s, 8.594, 4.017, a, 1.574)
    trim(0, 0.755, 27.296 * s, 9.108, 0.17, 0.309, cream)
    trim(0, 4.984, 27.329 * s, 9.084, 0.165, 0.46, iron)
    for (const t of sides) {
      const x = t * 3.543
      trim(x, 5.31, 27.105 * s, 0.123, 0.139, 0.922, iron)
      trim(x, 5.181, 26.754 * s, 0.877, 0.159, 0.398, fir)
      bulb(x, 5.062, s * 26.755, 0.778, 0.092, 0.252, 0xffd993)
    }
    wire([-12, 7.92, z], [12, 7.92, z], 1.676, 0.036)
  }
  // Riveted water tower above the gate, with radial roof ribs.
  function tank(s) {
    const x = -s * 12,
      z = 32.42 * s
    const bar = (a, b, r, c) => pipe(a, b, r, c, r, 5)
    const drum = (y, h, r, end, c) => pipe([x, y, z], [x, y + h, z], r, c, end, cheap ? 13 : 24)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        b = a + Math.PI / 3
      const corner = (t, y, r) => [x + r * Math.sin(t), y, z + r * Math.cos(t)]
      bar(corner(a, 3, 3.126), corner(a, 11, 2.343), 0.182, iron)
      bar(corner(a, 7, 2.713), corner(b, 11, 2.343), 0.107, iron)
      bar(corner(a, 7, 2.713), corner(b, 7, 2.713), 0.095, iron)
      bar(corner(a, 10, 2.41), corner(a, 12.29, 3.17), 0.077, iron)
      bar(corner(a, 15.212, 3.114), corner(a, 16.957, 0.29), 0.045, ochre)
    }
    drum(10.66, 0.36, 2.964, 2.964, iron)
    drum(11, 4.1, 2.752, 2.752, s > 0 ? rust : fir)
    for (const y of [11.19, 11.686, 14.47, 14.942]) drum(y, 0.121, 2.814, 2.814, iron)
    drum(12.477, 1.39, 2.77, 2.77, cream)
    drum(15.034, 0.231, 3.13, 3.13, iron)
    drum(15.261, 1.67, 3.117, 0.296, fir)
    drum(16.87, 0.328, 0.311, 0.331, ochre)
    for (const u of sides) trim(x + 0.476 * u, 11.183, z - 2.888 * s, 0.097, 8.191, 0.086, iron)
    for (let j = 0; j < 18; j++) trim(x, 7.442 + j * 0.439, z - 2.904 * s, 1.087, 0.097, 0.087, iron)
    draw('orchard', x, 13.162, z - 2.835 * s, 2.629, 1.241, face(-s), 1.489)
    wire([x - 2, 11, z], [23.42 * -s, 13.349, s * 12.12], 2.532, 0.041)
  }
  function market(s) {
    const x = 3.529 * s,
      z = 13.212 * s
    block(x, 0, z, 4.1, 1.147, 1.93, boards)
    for (const u of sides) {
      const edge = z + 0.984 * u
      // A folded striped skirt around a stall made from packing cases.
      for (let i = -6; i <= 6; i++) {
        const j = i + 6,
          dx = x + 0.312 * i,
          c = j % 2 ? cream : s > 0 ? rust : fir
        const y = 0.985 + 0.043 * Math.sin(i)
        trim(dx, y, edge, 0.314, 0.429, 0.055, c)
        trim(dx, y - 0.193, edge + 0.012 * u, 0.314, 0.034, 0.064, j % 2 ? ochre : cream)
        trim(dx, 1.154, z, 0.314, 0.031, 1.949, c)
      }
      trim(x, 0.131, edge, 4.064, 0.209, 0.071, iron)
      draw('orchard', x, 0.493, edge + 0.041 * u, 1.711, 0.613, face(u), 1.354)
      for (const t of sides) {
        trim(x + 1.779 * t, 0.49, edge, 0.144, 0.772, 0.074, stone)
        trim(x + 1.206 * t, 0.536, edge, 0.799, 0.113, 0.064, cream).rotation.z = 0.692 * t
      }
      draw('car', x + 2.067 * u, 0.539, z, 1.113, 0.576, (u * Math.PI) / 2, 1.371)
    }
    for (let i = -1; i <= 1; i++) {
      const dx = x + 1.211 * i
      trim(dx, 1.186, z, 1.183, 0.06, 1.579, iron)
      for (const t of sides) {
        trim(dx + 0.548 * t, 1.303, z, 0.064, 0.251, 1.594, boards)
        trim(dx, 1.257, z + 0.761 * t, 1.165, 0.118, 0.077, boards)
        trim(dx, 1.396, z + 0.761 * t, 1.165, 0.076, 0.077, boards)
        for (const u of sides) trim(dx + 0.458 * t, 1.312, z + 0.79 * u, 0.097, 0.267, 0.044, ochre)
      }
    }
    const cold = -5.136 * s,
      door = 15.27 * s
    container(cold, door, true, s > 0 ? 0x397478 : 0xc35b2b, 0, 'C I T R U S')
    for (const u of sides) {
      draw('marque', cold - 1.912 * s, 1.351, door + 1.381 * u, 1.62, 1.62, face(u), 1.218)
      draw('car', cold + 1.923 * s, 0.781, door + 1.373 * u, 1.238, 0.686, face(u), 1.29)
      for (let j = 0; j < 4; j++)
        plants.ivy(cold + (2.657 - 0.15 * j) * s, 2.719, door + 1.387 * u, 2 * j, 4 + j)
    }
    crate(7.515 * s, 17.632 * s, 1.18, 2.283)
    crate(7.443 * s, 11.131 * s, 2.09, 2.296)
  }
  planter()
  const breeze = citrus(root, solid, pipe, cheap, plants)
  for (const s of sides) {
    wagon(s)
    platform(s)
    workshops(s)
    gates(s)
    tank(s)
    brickwork(s)
    market(s)
  }
  const hands = glasshouse(root, solid, trim, pipe, plants, rand, cheap)
  lightBatches(root, lit, halos)
  const carry = cableway(root, wire, cheap)
  const swing = plants.build()
  root.userData.foreground = (p, fill) => {
    const shade =
      Math.exp(-0.207 * (Math.abs(p.x) - 12) ** 2) *
      Math.max(0, Math.min(1, 8.32 - Math.abs(p.z), 3.966 - p.y))
    fill.color.setRGB(0.991, 0.938 - 0.18 * shade, 0.881 - 0.298 * shade)
    fill.groundColor.setRGB(0.368 + 0.244 * shade, 0.481 - 0.156 * shade, 0.273 - 0.067 * shade)
    return 1.496 - 0.252 * shade
  }
  return (time, p) => {
    hands(time)
    carry(time)
    breeze.value = time
    swing(time, p)
  }
}
