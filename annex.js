import { postRoute } from './postal.js'
import { stationery } from './stationery.js'
import { armillary } from './armillary.js'
import { winter } from './winter.js'
import * as T from 'three'
import { lightBatches } from './districts.js'
import { foliage } from './flora.js'

const sides = [-1, 1],
  brass = 0xcf975a,
  iron = 0x253541,
  ivory = 0xefdac1,
  navy = 0x153758
const top = 3.6
// A wool runner wraps the square of stone in the atrium. Use real-world
// distances for the compass and footfalls so the sound changes at the rim.
export function carpet(a, rand) {
  const ink = '#24313d',
    stitch = '#d6a96c',
    teal = '#1b5057',
    light = '#d8cebb'
  const rect = (x, z, w, d, c) => {
    a.fillStyle = c
    a.fillRect(x, z, w, d)
  }
  const line = (w, c, ...pts) => {
    a.strokeStyle = c
    a.lineWidth = w
    a.beginPath()
    for (const p of pts) a.lineTo(...p)
    a.stroke()
  }
  const disk = (r, c) => {
    a.beginPath()
    a.arc(0, 0, r, 0, 2 * Math.PI)
    a.fillStyle = c
    a.fill()
  }
  rect(-21, -28, 42, 56, '#324657')
  // Alternate the weave of neighbouring squares and interrupt it with
  // a broken brass stripe that leads to each conference room.
  for (let i = -17; i < 17; i++)
    for (let j = -23; j < 23; j++) {
      const x = i * 1.25,
        z = j * 1.25
      if (Math.abs(x) < 9 && Math.abs(z) < 9) continue
      const odd = (i + j) % 2
      rect(x, z, 1.241, 1.24, rand() > 0.45 ? '#224454' : '#29485d')
      for (let k = 0; k < 8; k++) {
        const t = k * 0.152
        if (odd) rect(x + t, z, 0.064, 1.24, '#76859354')
        else rect(x, z + t, 1.237, 0.067, '#13273776')
      }
      line(0.033, '#67828985', [x, z + 0.091], [x + 1.16, z + 1.248])
    }
  for (const s of sides) {
    for (const t of [0, 0.172]) {
      rect(-20.5, s * (20.78 + t), 41, 0.073, stitch)
      rect(s * (18.543 + t), -28, 0.073, 56, stitch)
    }
    for (let i = -20; i < 20; i++) {
      rect(i + 0.158, s * 20.515, 0.578, 0.103, '#829589')
      rect(s * 18.213, i + 0.158, 0.124, 0.584, '#829589')
    }
    rect(-9.33, 19.377 * s - 0.735, 18.66, 1.472, s === 1 ? '#1d6170' : '#873e24')
    for (let j = -7; j <= 7; j++) {
      const z = 19.377 * s,
        x = j * 1.179
      line(0.082, stitch, [x - 0.383, z + 0.108 * s], [x, z - 0.123 * s], [x + 0.383, z + 0.108 * s])
    }
  }
  rect(-10.26, -10.26, 20.52, 20.52, ink)
  rect(-10.146, -10.146, 20.292, 20.292, stitch)
  rect(-10, -10, 20, 20, ink)
  for (let i = -8; i < 8; i++)
    for (let j = -8; j < 8; j++) {
      const x = i * 1.24,
        z = j * 1.24
      rect(x, z, 1.2, 1.2, (i + j) % 2 ? '#b8b3aa' : light)
      rect(x - 0.098, z - 0.098, 0.16, 0.16, teal)
    }
  disk(5.895, ink)
  disk(5.78, stitch)
  disk(5.682, ink)
  disk(5.288, stitch)
  disk(5.194, teal)
  disk(4.932, ink)
  disk(4.36, light)
  disk(4.298, ink)
  for (let i = 0; i < 96; i++) {
    a.save()
    a.rotate((i * Math.PI) / 48)
    rect(-0.038, 5.434, 0.076, i % 3 ? 0.158 : 0.24, stitch)
    if (i % 8 === 0) {
      for (const t of sides) {
        a.fillStyle = t === 1 ? stitch : light
        a.beginPath()
        a.moveTo(0, 5.174)
        a.lineTo(0.627 * t, 2.86)
        a.lineTo(0, 2.622)
        a.fill()
      }
    } else if (i % 4 === 0) line(0.077, stitch, [-0.212, 3.252], [0, 3.923], [0.211, 3.252])
    a.restore()
  }
  disk(3.211, stitch)
  disk(3.119, ink)
  disk(2.912, teal)
}

// Shared timing for the carriage lamp and the paper rollers.
function copiers(root) {
  const schedule = (root.userData.copies = [0, 0])
  const lights = new T.InstancedMesh(
    new T.BoxGeometry(0.717, 0.035, 0.046),
    new T.MeshBasicMaterial({ color: new T.Color(0.13, 2.235, 2.611) }),
    2,
  )
  const stage = new T.Matrix4()
  lights.frustumCulled = false
  root.add(lights)
  return (t) => {
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      const tick = t + (i ? 9 : 1)
      const travel = tick % 11
      const p = travel < 1.172 ? travel / 1.172 : Math.max(0, 1 - (travel - 1.172) / 0.813)
      schedule[i] = Math.floor(tick / 11)
      stage.makeTranslation(-16.283 * s, travel < 1.985 ? 1.568 : 1.256, s * (20.129 + p * 0.773 - 0.39))
      lights.setMatrixAt(i, stage)
    }
    lights.instanceMatrix.needsUpdate = true
  }
}

function greens({ root, pipe, cheap, rand, collider }) {
  const plants = foliage(root, true)
  const { vertex, face } = plants
  const glaze = 0x184a48
  function plant(x, y, z, r, floor = false) {
    const h = r * 1.347
    const pot = (a, b, base, lip, c) =>
      pipe([x, y + a * h, z], [x, y + b * h, z], base * r, c, lip * r, cheap ? 8 : 14)
    if (floor) collider(x, y, z, 1.83 * r, h, 1.83 * r)
    pot(0, 0.955, 0.7, 0.957, glaze)
    pot(0.081, 0.133, 0.773, 0.783, brass)
    pot(0.836, 0.922, 0.977, 0.999, brass)
    pot(0.922, 1, 0.999, 1, glaze)
    pot(1, 1.011, 0.897, 0.897, 0x2d1d17)
    for (let i = 0; i < (cheap ? 9 : 16); i++) {
      const a = i * 2.4,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const size = r * (2.8 + 2.28 * rand())
      const width = r * (0.236 + 0.187 * rand())
      const c = new T.Color(i % 2 ? 0x23553a : 0x537e39).multiplyScalar(0.81 + rand() * 0.496)
      const tip = c.clone().multiplyScalar(1.924)
      const stretch = 0.27 + 0.712 * rand()
      const n = cheap ? 4 : 7
      for (let j = 0; j <= n; j++) {
        const p = j / n
        const span = size * stretch * p ** 1.29 * 0.674
        const high = size * (1.038 * p - 0.821 * p ** 2.458 * stretch)
        const wide = width * (0.14 + 0.88 * Math.sin(p * Math.PI)) * (j === n ? 0.067 : 1)
        const pt = (s, l, shade) =>
          vertex(
            [
              x + dx * span + s * dz * wide,
              y + h * (0.988 + rand() * 0.012) + high + l * wide,
              z + dz * span - s * dx * wide,
            ],
            shade,
            p * r * 0.041,
          )
        const k = pt(-1, -0.477, c)
        pt(0, 0, tip)
        pt(1, -0.334, c)
        if (j) {
          face(k - 3, k - 2, k)
          face(k - 2, k + 1, k)
          face(k - 2, k - 1, k + 2)
          face(k + 2, k + 1, k - 2)
        }
      }
    }
  }
  for (const s of sides) {
    for (const t of sides) plant(19.642 * s, 0.01, 26.593 * t, 0.628, true)
    plant(11.162 * s, 0.012, 9.201 * s, 0.483, true)
    plant(-7.187 * s, 2.526, 15.912 * s, 0.243)
    plant(14.263 * s, 2.491, 16.862 * s, 0.254)
    plant(-17.924 * s, 1.817, 13.614 * s, 0.241)
    plant(7.178 * s, 4.843, 2.844 * s, 0.166)
  }
  return plants.build()
}

// Two broad public stairs face the entrances. The shorter route to
// the reading gallery starts at the riverside windows on either flank.
export function annex({
  root,
  solid,
  block,
  trim,
  overhead,
  pipe,
  wood,
  sign,
  collider,
  cheap,
  concrete,
  gravel,
  rand,
}) {
  const tint = (base, c, gain = 1.53) => {
    const m = base.clone()
    m.color.set(c).multiplyScalar(gain)
    return m
  }
  const stone = tint(concrete, 0xc8bcac),
    oak = tint(wood, 0xdeb588),
    walnut = tint(wood, 0x895747),
    ink = tint(concrete, 0x27434d),
    marble = tint(concrete, 0xe9ddca)
  block(0, -0.25, 0, 44, 0.25, 58, tint(gravel, 0x556566), false)
  const glints = [],
    lights = []
  function lamp(x, y, z, w, h, d, c = 0xffc26e, r = 0) {
    lights.push([x, y, z, w, h, d, c])
    if (r) glints.push([x, y, z, c, r])
  }
  function ceiling() {
    for (const s of sides) {
      trim(0, 10.08, s * 18.139, 41.517, 0.437, 18.973, marble)
      trim(s * 14.611, 10.08, 0, 12.12, 0.437, 17.32, marble)
      trim(0, 9.593, 27.323 * s, 41.18, 0.614, 0.615, walnut)
      for (const axis of [true, false]) {
        const ring = (x, y, w, h, d, c) =>
          trim(axis ? x * s : 0, y, axis ? 0 : x * s, axis ? w : d, h, axis ? d : w, c)
        ring(8.74, 9.659, 0.568, 0.693, 18.041, ink)
        ring(8.658, 9.289, 0.623, 0.104, 17.947, brass)
        ring(8.691, 10.184, 0.47, 0.52, 17.853, iron)
        ring(8.473, 10.559, 0.21, 0.25, 17.153, brass)
        lamp(
          axis ? s * 8.326 : 0,
          9.517,
          axis ? 0 : s * 8.326,
          axis ? 0.082 : 16.812,
          0.163,
          axis ? 16.812 : 0.082,
          0xffc777,
        )
      }
      for (const x of [6.571, 13.14, 19.719]) {
        for (const t of sides) {
          const z = x < 8 ? 18.17 : 13.719
          trim(x * s, 9.666, t * z, 0.296, 0.479, x < 8 ? 18.62 : 27.47, walnut)
          trim(x * s, 9.383, t * z, 0.241, 0.094, x < 8 ? 18.678 : 27.479, brass)
        }
      }
      for (const z of [3.122, 9.369, 15.614, 21.87]) {
        const w = z < 9 ? 12.05 : 41.14
        for (const x of z < 9 ? [-14.58, 14.58] : [0]) {
          trim(x, 9.633, s * z, w, 0.408, 0.238, walnut)
          trim(x, 9.401, s * z, w, 0.082, 0.214, brass)
        }
      }
      for (const x of [0, 3.294, 9.833, 16.431]) {
        for (const z of [0, 6.241, 12.488, 18.738, 24.976]) {
          if ((x < 9 && z < 12) || (x === 0 && z !== 24.976) || (!z && !x)) continue
          for (const t of z === 0 || x === 0 ? [1] : sides) {
            const dx = x * s,
              dz = z * s * t
            trim(dx, 9.691, dz, 1.002, 0.284, 2.926, iron)
            trim(dx, 9.529, dz, 0.921, 0.099, 2.751, brass)
            lamp(dx, 9.473, dz, 0.731, 0.037, 2.462, x > 10 ? 0xffdfb4 : 0xffcd93, 1.651)
          }
        }
      }
    }
    // Curved metal ribs slope up from the transom to a round crown.
    const n = cheap ? 12 : 20
    const spot = (i, t) => {
      const a = (i * Math.PI * 2) / n + Math.PI / 4
      const outer = 8.578 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))
      const r = outer + (1.766 - outer) * t
      return [r * Math.sin(a), 10.52 + 3.726 * Math.sin(t * 1.571), r * Math.cos(a)]
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 6; j++) {
        const p = spot(i, j / 6)
        pipe(p, spot(i, (j + 1) / 6), 0.096, iron, 0.081, 5, true)
        if (j % 2 === 0) pipe(p, spot(i + 1, j / 6), 0.063, brass, 0.061, 5, true)
      }
    }
    pipe([0, 14.048, 0], [0, 14.224, 0], 1.929, iron, 1.882, n)
    pipe([0, 13.991, 0], [0, 14.088, 0], 1.92, brass, 1.918, n)
    pipe([0, 13.913, 0], [0, 14.034, 0], 1.323, iron, 1.48, n)
  }
  const draw = stationery(solid)
  const angle = (s) => (s > 0 ? 0 : Math.PI)
  // Place trim in front of a vertical panel independent of which way it
  // faces. Wood and brass edges should catch the light even at an angle.
  function frame(id, x, y, z, w, h, a, level = 1.39, lit = false) {
    const dx = Math.sin(a),
      dz = Math.cos(a)
    const bar = (i, j, d, width, height, depth, c) => {
      const o = trim(x + dz * i + dx * d, y + j, z - dx * i + dz * d, width, height, depth, c)
      o.rotation.y = a
    }
    bar(0, 0, 0.028, w + 0.126, h + 0.137, 0.072, iron)
    for (const s of sides) {
      bar((w + 0.071) * 0.5 * s, 0, 0.076, 0.053, h + 0.109, 0.041, brass)
      bar(0, (h + 0.05) * 0.5 * s, 0.076, w + 0.099, 0.061, 0.036, brass)
    }
    draw(id, x + dx * 0.078, y, z + dz * 0.078, w, h, a, level)
    if (lit) {
      bar(0, h * 0.5 + 0.173, 0.14, w * 0.79, 0.116, 0.249, iron)
      const l = w * 0.712
      lamp(
        x + dx * 0.206,
        y + h * 0.5 + 0.106,
        z + dz * 0.206,
        l * Math.abs(dz) + 0.079,
        0.039,
        0.071 + l * Math.abs(dx),
        0xffd295,
        1.47,
      )
    }
  }
  // Fit a pair of deep cases to a wall or an island, leaving the same
  // in-world step and collision surfaces as the solid partitions.
  function cabinet(x, y, z, w, h, d, mode = 'books') {
    const wide = w > d
    const span = wide ? w : d,
      depth = wide ? d : w
    const strips = h > 1.66 ? 2 : 1
    block(x, y, z, w, h, d, walnut)
    trim(x, y + 0.133, z, w + 0.067, 0.249, d + 0.062, iron)
    trim(x, y + h - 0.062, z, w + 0.143, 0.146, d + 0.147, oak)
    trim(x, y + h - 0.157, z, w + 0.134, 0.052, d + 0.136, brass)
    for (const u of sides) {
      const a = wide ? angle(u) : (u * Math.PI) / 2
      const dx = wide ? 0 : u,
        dz = wide ? u : 0
      const face = (i, j, off, width, height, thick, c) => {
        const b = trim(x + dz * i + dx * off, y + j, z - dx * i + dz * off, width, height, thick, c)
        b.rotation.y = a
      }
      const groups = span > 3.27 ? 2 : 1
      const bay = (span - 0.186) / groups,
        tall = (h - 0.428) / strips
      for (let i = 0; i < groups; i++) {
        const shift = (i - (groups - 1) / 2) * bay
        for (let j = 0; j < strips; j++) {
          const row = 0.249 + tall * (j + 0.5)
          const tile = mode === 'both' ? ((i + j) % 2 ? 'pigeonholes' : 'books') : mode
          const off = depth * 0.5 + 0.014
          // The spines have no lettering. Offset and turn individual
          // rows to avoid printing the same book in every bay.
          const panel = draw(
            tile,
            x + dz * shift + dx * off,
            y + row,
            z - dx * shift + dz * off,
            bay - 0.086,
            tall - 0.062,
            a,
            1.673,
          )
          const uv = panel.geometry.attributes.uv
          const left = uv.getX(0),
            right = uv.getX(1)
          const cut = tile === 'books' ? rand() * 0.194 : 0
          const flip = (i + 2 * j + (u === 1 ? 1 : 0)) % 3 === 1
          const start = left + (right - left) * cut * rand()
          const end = start + (right - left) * (1 - cut)
          for (let k = 0; k < 4; k++) uv.setX(k, !!(k % 2) === flip ? start : end)
          face(shift, row - tall * 0.5, off, bay, 0.082, 0.107, oak)
          for (let k = 1; k < (tile === 'books' ? 3 : 4); k++) {
            const shelf = row + (tall - 0.062) * (k / (tile === 'books' ? 3 : 4) - 0.5)
            face(shift, shelf, off, bay - 0.068, 0.024, 0.061, walnut)
          }
          if (tile === 'books') {
            const px = shift + (rand() - 0.5) * (bay - 0.945)
            const line = 0.312 * tall
            const base = row - tall * 0.5 + 0.051 + ((i + j) % 3) * line
            for (let k = 0; k < (cheap ? 3 : 6); k++) {
              const h = line * (0.592 + 0.34 * rand()),
                c = [navy, brass, 0x823d24, 0x4c725d][(k + j + i) % 4]
              const u = px + k * 0.098 - 0.239
              face(u, base + h * 0.5, off + 0.052, 0.088, h, 0.103, c)
              face(u, base + 0.694 * h, off + 0.109, 0.051, 0.033, 0.017, ivory)
            }
          } else {
            const t = (tall - 0.071) * 0.25,
              dx = (bay - 0.095) / 6
            const panel = shift + dx * (Math.floor(i * 0.5 + j * 0.92 + rand() * 3) - 2.5)
            face(panel, row + 0.49 * t, off + 0.036, 0.944 * dx, 0.916 * t, 0.083, oak)
            face(panel, row + 0.477 * t, off + 0.089, 0.528 * dx, 0.213 * t, 0.051, brass)
          }
        }
      }
      for (let i = 0; i <= groups; i++) {
        const p = (i - groups / 2) * bay
        face(p, 0.516 * h, depth * 0.5, 0.123, h - 0.19, 0.167, oak)
        face(p, 0.526 * h, depth * 0.5 + 0.088, 0.044, h - 0.39, 0.032, brass)
      }
      if (h > 1.61) {
        const px = x + dz * span * 0.5,
          pz = z + dx * span * 0.5
        frame(
          'stamp',
          px,
          y + 0.528 * h,
          pz,
          depth * 0.751,
          depth * 0.378,
          wide ? (u * Math.PI) / 2 : angle(u),
          1.437,
        )
      }
    }
  }
  function accent(x, z, s) {
    for (const [y, w, h, c] of [
      [0.23, 0.801, 0.459, iron],
      [0.512, 0.864, 0.11, brass],
      [2.862, 0.746, 0.216, iron],
      [3.067, 0.845, 0.16, brass],
      [3.249, 0.891, 0.168, iron],
      [3.684, 0.857, 0.178, brass],
      [4.482, 0.784, 1.44, ink],
      [5.25, 0.833, 0.113, brass],
      [9, 0.747, 0.368, iron],
      [9.271, 0.889, 0.186, brass],
      [9.526, 1.01, 0.321, walnut],
    ])
      trim(x, y, z, w, h, w, c)
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2,
        dx = Math.sin(a),
        dz = Math.cos(a)
      for (const t of sides) {
        trim(
          x + 0.34 * dx + 0.246 * t * dz,
          7.186,
          z + 0.34 * dz + 0.246 * t * dx,
          0.047,
          3.618,
          0.047,
          brass,
        )
      }
      const b = trim(x + dx * 0.395, 4.591, z + dz * 0.395, 0.229, 1.112, 0.165, iron)
      b.rotation.y = a
      lamp(
        x + dx * 0.483,
        4.613,
        z + dz * 0.483,
        0.073 + 0.069 * Math.abs(dz),
        0.896,
        0.071 + 0.074 * Math.abs(dx),
        s > 0 ? 0x93deff : 0xff9c53,
        0.991,
      )
    }
  }
  function stairs(x, z, s, side = false) {
    const width = 3.58,
      trimX = side ? 1 : 0,
      trimZ = 1 - trimX
    const accent = s === 1 ? 0x216b70 : 0x9b432d
    const at = (i, y, j, w, h, d, c) => {
      return trim(
        x - s * i * trimX + j * trimZ,
        y,
        z - s * i * trimZ + j * trimX,
        side ? d : w,
        h,
        side ? w : d,
        c,
      )
    }
    const along = (y, j, d, w, h, c) => {
      const b = at(3.68, y, j, w, h, d, c)
      const tilt = Math.atan(top / 7.36)
      if (side) b.rotation.z = -s * tilt
      else b.rotation.x = s * tilt
    }
    for (let i = 0; i < 16; i++) {
      const y = (i + 1) * 0.225,
        p = (i + 0.5) * 0.46
      block(x - s * p * trimX, 0, z - s * p * trimZ, side ? 0.46 : width, y, side ? width : 0.46, oak)
      at(p, y + 0.009, 0, 2.389, 0.021, 0.461, accent)
      at(p - 0.217, y - 0.083, 0, 2.389, 0.172, 0.046, accent)
      at(p - 0.221, y, 0.0, 3.44, 0.041, 0.067, brass)
      for (const u of sides) at(p, y + 0.023, 1.124 * u, 0.061, 0.016, 0.426, ivory)
      if (i % 4 === 1)
        for (const u of sides) {
          const X = x - s * (p - 0.258) * trimX + 1.423 * u * trimZ,
            Z = z - s * (p - 0.258) * trimZ + 1.423 * u * trimX
          lamp(X, y - 0.101, Z, side ? 0.046 : 0.308, 0.046, side ? 0.308 : 0.044, 0xffc370, 0.57)
        }
    }
    for (const u of sides) {
      const j = u * 1.714
      along(1.911, j, 8.16, 0.206, 0.156, walnut)
      along(2.875, j, 8.313, 0.12, 0.118, brass)
      along(2.811, j, 8.239, 0.066, 0.073, iron)
      along(2.047, j, 8.179, 0.066, 0.063, brass)
      for (let k = 0; k <= 10; k++) {
        const i = 0.129 + k * 0.707
        const y = (i * top) / 7.36
        at(i, y + 0.58, j, 0.058, 0.969, 0.059, iron)
        if (k % 5 === 0) {
          at(i, y + 0.522, j, 0.133, 1.054, 0.127, brass)
          at(i, y + 0.432, j, 0.153, 0.71, 0.151, ink)
          at(i, y + 0.93, j, 0.194, 0.091, 0.206, brass)
        }
      }
      // Veneer, skirting and a secondary rail down the exposed outside.
      at(3.692, 0.198, 1.802 * u, 0.068, 0.391, 6.936, walnut)
      for (let i = 0; i < 7; i++) {
        const p = 1.022 + i * 0.933,
          h = (p - 0.368) * 0.494
        at(p, h * 0.5, u * 1.809, 0.05, h, 0.89, ink)
        at(p - 0.396, h * 0.5, u * 1.848, 0.029, h, 0.049, brass)
      }
    }
  }
  function gallery(s) {
    // A square ring leaves a sightline through to the hanging sculpture.
    block(8.31 * s, 3.25, 0, 3.9, 0.35, 20.52, oak)
    block(0, 3.25, 8.31 * s, 12.72, 0.35, 3.9, oak)
    stairs(4.319 * s, 17.62 * s, s)
    stairs(17.62 * s, -4.716 * s, s, true)
    for (const t of sides) {
      block(6.584 * s, 0, 6.584 * t, 0.676, 9.994, 0.676, marble)
      accent(6.584 * s, 6.584 * t, t)
    }
    cabinet(7.061 * s, top, 1.788 * s, 1.341, 1.219, 3.073)
    cabinet(-3.241 * s, top, 9.582 * s, 4.548, 1.99, 1.244, 'pigeonholes')
    cabinet(9.577 * s, top, 5.441 * s, 1.233, 2.331, 3.441)
    for (const t of sides) {
      const edge = t === 1 ? 10.263 : 6.36,
        w = t === 1 ? 20.512 : 12.802
      for (const [y, thickness, h, c] of [
        [3.292, 0.11, 0.188, iron],
        [3.45, 0.124, 0.091, oak],
        [3.529, 0.123, 0.065, brass],
      ]) {
        trim(0, y, edge * s, w, h, thickness, c)
        trim(edge * s, y, 0, thickness, h, w, c)
      }
      // Narrow, flush strips along the margins keep the centre clear
      // when a jumping player looks down from the shoulder camera.
      for (const edge of [6.847, 9.77]) {
        trim(edge * s, 3.229, 3.147 * t, 0.29, 0.043, 3.936, iron)
        lamp(edge * s, 3.192, 3.147 * t, 0.102, 0.032, 3.732, 0xffca82)
        trim(3.168 * t, 3.223, edge * s, 4.148, 0.048, 0.284, iron)
        lamp(3.168 * t, 3.186, edge * s, 3.811, 0.037, 0.103, 0xffca82)
      }
    }
    // Brass nosings and recessed lights finish the underside of the ring.
    for (const x of [-5.926, 5.926]) {
      trim(x, 3.233, s * 8.293, 0.226, 0.157, 3.77, walnut)
      trim(s * 8.293, 3.233, x, 3.77, 0.157, 0.226, walnut)
    }
    sign(
      0,
      3.413,
      6.253 * s,
      3.266,
      0.47,
      s > 0 ? 'A   /   ARRIVALS' : 'B   /   DEPARTURES',
      s > 0 ? '#103d4a' : '#943f2c',
      '#ffe1a2',
      angle(-s),
    )
    frame('stamp', 8.53 * s, 3.426, 10.268 * s, 0.981, 0.373, angle(s), 1.277)
  }
  // Small desk props share the printed atlas and the static batch.
  function paper(item, x, y, z, w, d, a = 0) {
    const o = draw(item, x, y, z, w, d, 0, 1.169)
    o.rotation.set(-Math.PI / 2, a, 0, 'YXZ')
    return o
  }
  function packet(x, y, z, s, w = 0.524, h = 0.377) {
    trim(x, y + h * 0.5, z, w, h, w * 0.88, 0xb47a4a)
    for (const t of sides) {
      trim(x + w * t * 0.351, y + h + 0.011, z, 0.021, 0.022, w * 0.884, ivory)
      trim(x + w * t * 0.351, y + h * 0.5, z + s * w * 0.445, 0.02, h, 0.017, ivory)
    }
    trim(x, y + h + 0.014, z, w, 0.019, 0.023, iron)
    draw('stamp', x, y + h * 0.493, z + s * (w * 0.44 + 0.012), 0.56 * w, 0.288 * w, angle(s), 1.14)
  }
  function cup(x, y, z) {
    const c = rand() > 0.5 ? navy : ivory
    const shape = (a, b, r, t, c) => pipe([x, y + a, z], [x, y + b, z], r, c, t, 9)
    shape(0, 0.192, 0.076, 0.092, c)
    shape(0.185, 0.201, 0.099, 0.099, ivory)
    shape(0.201, 0.204, 0.085, 0.085, 0x472112)
    for (const h of [0.05, 0.154]) trim(x + 0.116, y + h, z, 0.071, 0.026, 0.027, c)
    trim(x + 0.146, y + 0.104, z, 0.023, 0.099, 0.027, c)
  }
  function chair(x, z, u) {
    trim(x, 0.52, z, 0.532, 0.122, 0.608, ink)
    trim(x + 0.227 * u, 0.793, z, 0.113, 0.518, 0.544, 0x253e55).rotation.z = -0.107 * u
    trim(x + 0.23 * u, 0.993, z, 0.124, 0.114, 0.571, iron)
    trim(x, 0.286, z, 0.08, 0.404, 0.08, iron)
    for (const t of sides) {
      trim(x, 0.12, z, 0.759, 0.058, 0.08, iron).rotation.y = t * 0.785
      trim(x - 0.033 * u, 0.69, z + 0.27 * t, 0.327, 0.061, 0.069, iron)
      trim(x + 0.124 * u, 0.612, z + 0.27 * t, 0.052, 0.141, 0.053, iron)
      for (const v of sides) trim(x + v * 0.251, 0.065, z + 0.251 * t, 0.095, 0.108, 0.082, iron)
    }
  }
  function terminal(x, y, z, a) {
    const dx = Math.sin(a),
      dz = Math.cos(a)
    const part = (i, j, v, w, h, d, c) => {
      const p = trim(x + dx * v + dz * i, y + j, z + dz * v - dx * i, w, h, d, c)
      p.rotation.y = a
    }
    part(0, 0.041, 0, 0.28, 0.082, 0.229, iron)
    part(0, 0.177, 0, 0.109, 0.238, 0.071, iron)
    part(0, 0.337, 0, 0.887, 0.507, 0.104, 0x10212b)
    part(0, 0.319, -0.063, 0.317, 0.152, 0.073, iron)
    part(0, 0.413, -0.059, 0.177, 0.049, 0.032, ivory)
    draw('monitor', x + 0.062 * dx, y + 0.357, z + 0.062 * dz, 0.821, 0.413, a, 3.448)
    const w = 0.109,
      h = 0.127
    lamp(x + dz * w + dx * 0.063, y + h, z - dx * w + dz * 0.063, 0.039, 0.016, 0.031, 0x4ff5bc, 0.203)
    part(0, 0.018, 0.393, 0.521, 0.036, 0.209, iron)
    paper('keys', x + dx * 0.393, y + 0.039, z + dz * 0.393, 0.202, 0.516, a + Math.PI * 0.5)
    part(0.398, 0.022, 0.409, 0.073, 0.04, 0.112, iron)
  }
  function suiteTable(s) {
    const x = 15.37 * s,
      z = 5.805 * s
    // Paired dispatch desks. Keep chairs tucked under the top inside
    // its footprint and use a separate low divider down the middle.
    collider(x, 0, z, 3.37, 0.919, 5.434, 'wood')
    trim(x, 0.836, z, 2.659, 0.166, 5.434, oak)
    trim(x, 0.742, z, 2.696, 0.038, 5.462, brass)
    trim(x, 0.374, z, 0.912, 0.745, 5.129, walnut)
    block(x, 0.919, z, 0.613, 0.559, 4.443, ink)
    trim(x, 1.466, z, 0.672, 0.079, 4.447, brass)
    for (const t of sides) {
      const c = x + 1.102 * t
      trim(c, 0.388, z, 0.116, 0.782, 5.324, walnut)
      trim(c, 0.748, z, 0.144, 0.172, 5.391, oak)
      for (const k of sides) {
        const edge = z + 2.474 * k
        trim(x, 0.412, edge, 2.489, 0.752, 0.178, walnut)
        trim(x, 0.076, edge, 2.554, 0.126, 0.202, iron)
        const dz = z + k * 1.271
        terminal(x + 0.399 * t, 0.919, dz, (t * Math.PI) / 2)
        chair(x + 1.484 * t, dz, t)
        paper('letter', x + 0.913 * t, 0.935, dz + 0.691 * k, 0.247, 0.396, t * 1.48 + 0.34 * k)
        if (t === k) cup(x + 0.679 * t, 0.925, dz - 0.644 * k)
      }
      packet(x + 0.804 * t, 0.922, z, t, 0.45, 0.288)
    }
  }
  function service(s) {
    const x = -1.276 * s,
      z = 14.443 * s
    block(x, 0, z, 3.841, 1.218, 1.723, ink)
    trim(x, 0.17, z, 3.931, 0.331, 1.784, walnut)
    trim(x, 0.332, z, 3.938, 0.069, 1.809, brass)
    trim(x, 1.19, z, 4, 0.124, 1.864, oak)
    trim(x, 1.124, z, 3.939, 0.059, 1.828, brass)
    for (const t of sides) {
      frame('morrow', x, 0.751, z + 0.864 * t, 1.161, 0.551, angle(t), 1.594)
      for (let j = 0; j < 4; j++)
        for (const k of sides)
          trim(x + k * (0.97 + j * 0.237), 0.718, z + t * 0.874, 0.092, 0.743, 0.086, walnut)
      for (const d of [-0.79, 0, 0.79]) trim(x + t * 1.926, 0.715, z + d, 0.079, 0.741, 0.077, brass)
    }
    terminal(x + 0.689 * s, 1.252, z + 0.315 * s, angle(-s))
    packet(x - 1.412 * s, 1.252, z, s, 0.583)
    packet(x - 0.844 * s, 1.252, z + 0.164 * s, s, 0.431, 0.257)
    packet(x - 1.38 * s, 1.63, z, s, 0.391, 0.196)
    cup(x + 0.052 * s, 1.252, z - 0.281 * s)
    for (let i = 0; i < 4; i++)
      paper(
        'letter',
        x + s * (1.404 + i * 0.072),
        1.268 + i * 0.008,
        z - 0.08 * s,
        0.296,
        0.513,
        i * 0.144,
      )
    // Floor-standing copier with feeder tray and a row of paper drawers.
    const px = -16.283 * s,
      pz = 20.129 * s
    block(px, 0, pz, 1.766, 1.362, 1.458, stone)
    trim(px, 0.132, pz, 1.834, 0.249, 1.516, iron)
    trim(px, 1.245, pz, 1.886, 0.282, 1.477, iron)
    trim(px, 1.401, pz, 1.863, 0.107, 1.569, ivory)
    for (let j = 0; j < 3; j++) {
      const h = 0.377 + j * 0.283
      trim(px, h, pz + 0.743 * s, 1.635, 0.273, 0.074, 0xbbc2bd)
      trim(px, h + 0.039, pz + 0.784 * s, 0.484, 0.079, 0.036, iron)
    }
    draw('monitor', px + s * 0.409, 1.236, pz + 0.758 * s, 0.471, 0.186, angle(s), 3.64)
    trim(px, 1.485, pz, 1.476, 0.067, 0.896, iron)
    paper('letter', px, 1.539, pz, 0.536, 0.788)
    trim(px - 0.711 * s, 1.624, pz, 0.348, 0.287, 1.164, stone)
    for (let i = 0; i < 4; i++)
      lamp(
        px + s * (-0.693 + i * 0.115),
        1.247,
        pz + s * 0.769,
        0.068,
        0.056,
        0.024,
        i === 1 ? 0x276367 : 0x4adbb2,
      )
  }
  function suite(s) {
    // Conference table and presentation wall.
    block(10.188 * s, 0, 5.631 * s, 0.44, 3.25, 9.35, ink)
    block(13.147 * s, 0, 10.17 * s, 6.328, 7.54, 0.442, marble)
    suiteTable(s)
    block(17.84 * s, 0, 0.372 * s, 5.381, 3.672, 0.532, ink)
    cabinet(11.136 * s, 0, -9.454 * s, 3.016, 2.418, 1.548, 'pigeonholes')
    // Low filing islands form a second, ground-level crossing.
    cabinet(4.417 * s, 0, 0.54 * s, 2.343, 1.313, 3.67, 'both')
    block(7.843 * s, 0, -5.391 * s, 2.087, 3.25, 0.984, marble)
    cabinet(-3.634 * s, 0, 9.312 * s, 5.312, 3.25, 1.596, 'both')
    for (const t of sides) {
      frame(
        t === s ? 'morrow' : 'flights',
        13.144 * s,
        5.198,
        10.17 * s + 0.226 * t,
        5.788,
        2.817,
        angle(t),
        1.759,
        true,
      )
      frame(
        t === s ? 'chart' : 'poster' + (s > 0 ? 0 : 1),
        13.178 * s,
        1.831,
        10.17 * s + 0.225 * t,
        t === s ? 4.591 : 1.443,
        t === s ? 2.266 : 2.735,
        angle(t),
        1.73,
        true,
      )
    }
  }
  function foyer(s) {
    cabinet(-9.2 * s, 0, 15.952 * s, 5.168, 2.511, 1.943)
    cabinet(-16.695 * s, 0, 13.515 * s, 3.649, 1.8, 2.171, 'pigeonholes')
    cabinet(12.037 * s, 0, 16.896 * s, 5.427, 2.477, 1.632, 'both')
    service(s)
  }
  function lifts(s) {
    const face = angle(-s),
      z = 27.5 * s
    const paint = s > 0 ? 0x1e5962 : 0x843623
    const call = s === 1 ? '#103947' : '#722f26'
    trim(0, 4.932, 28 * s, 42, 9.864, 1, stone)
    trim(0, 3.826, 27.46 * s, 41, 0.286, 0.306, iron)
    trim(0, 3.936, 27.464 * s, 41, 0.076, 0.362, brass)
    trim(0, 0.386, 27.479 * s, 41, 0.766, 0.129, walnut)
    trim(0, 0.771, 27.434 * s, 41, 0.092, 0.153, brass)
    trim(0, 6.561, 27.438 * s, 16.287, 5.124, 0.172, ink)
    trim(0, 2.099, 27.429 * s, 9.573, 3.203, 0.263, oak)
    frame('morrow', 0, 6.692, 27.337 * s, 8.421, 4.132, face, 1.485, true)
    sign(
      0,
      2.597,
      27.259 * s,
      8.124,
      1.262,
      s > 0 ? 'A    /    ARRIVALS' : 'B    /    DEPARTURES',
      call,
      '#ffe0ad',
      face,
    )
    sign(0, 1.289, 27.257 * s, 5.492, 0.693, 'ANNEX    •    L E V E L    7', call, '#ffdc91', face)
    for (const t of sides) {
      for (const corner of [4.844, 8.186, 16.339, 20.361]) {
        const px = t * corner
        trim(px, 4.594, z, 0.429, 9.188, 0.35, walnut)
        trim(px, 4.664, z - 0.175 * s, 0.115, 9.132, 0.041, brass)
        trim(px, 0.551, z, 0.487, 1.092, 0.413, iron)
        trim(px, 3.851, z, 0.547, 0.396, 0.473, brass)
      }
      for (let j = 0; j < 7; j++)
        trim(t * (5.046 + j * 0.431), 6.561, 27.327 * s, 0.097, 4.969, 0.091, paint)
      const x = t * 12.232
      trim(x, 6.651, 27.468 * s, 7.729, 4.926, 0.133, walnut)
      frame(t === s ? 'flights' : 'chart', x, 6.486, 27.37 * s, 6.553, 3.228, face, 1.884, true)
      frame('poster' + (t === s ? 1 : 0), t * 6.464, 1.882, 27.466 * s, 1.487, 2.862, face, 1.693, true)
      frame('poster' + (s === t ? 0 : 1), t * 18.333, 2.337, 27.464 * s, 1.38, 2.662, face, 1.756, true)
      sign(t * 18.335, 6.335, 27.433 * s, 2.611, 2.922, s > 0 ? 'A' : 'B', call, '#ffe9b2', face)
      for (const j of sides) {
        const dx = x + j * 1.931
        trim(dx, 1.79, z, 3.437, 3.581, 0.178, paint)
        trim(dx, 1.588, z - 0.124 * s, 2.549, 3.18, 0.086, iron)
        for (const k of sides) {
          trim(dx + k * 0.572, 1.517, z - 0.172 * s, 1.106, 3.051, 0.043, 0x838281)
          trim(dx + k * 0.116, 1.572, z - 0.211 * s, 0.038, 2.867, 0.034, brass)
          trim(dx + k * 1.307, 1.608, z - 0.133 * s, 0.171, 3.213, 0.198, brass)
          trim(dx + k * 1.524, 1.571, z - 0.117 * s, 0.185, 0.526, 0.076, iron)
          lamp(dx + k * 1.524, 1.641, z - 0.173 * s, 0.084, 0.081, 0.032, 0xffc17a)
        }
        trim(dx, 3.158, z - 0.111 * s, 2.713, 0.139, 0.308, brass)
        trim(dx, 3.419, z - 0.176 * s, 1.027, 0.357, 0.123, iron)
        sign(dx, 3.423, z - 0.249 * s, 0.639, 0.27, '07', '#1c3043', '#ffcc6b', face)
        lamp(dx, 3.06, z - 0.201 * s, 2.267, 0.054, 0.084, 0xffca81, 1.56)
      }
    }
  }
  function paneling(s) {
    // Break up the interior partitions with timber skirting, a dado
    // and a lit nameplate on each approach to the river rooms.
    const x = 10.188 * s,
      z = 5.631 * s
    for (const [y, h, c] of [
      [0.212, 0.424, walnut],
      [0.456, 0.062, brass],
      [2.931, 0.176, oak],
      [3.172, 0.137, iron],
    ]) {
      trim(x, y, z, 0.572, h, 9.381, c)
      trim(7.843 * s, y, -5.391 * s, 2.131, h, 1.062, c)
      trim(13.147 * s, y, 10.17 * s, 6.357, h, 0.556, c)
      trim(17.84 * s, y, 0.372 * s, 5.395, h, 0.624, c)
    }
    const wall = 17.84 * s
    trim(wall, 3.692, 0.372 * s, 5.387, 0.221, 0.758, walnut)
    lamp(wall, 3.716, 0.75 * s, 4.87, 0.079, 0.037, 0x90caff)
    frame('flights', wall, 1.648, 0.655 * s, 4.08, 1.987, angle(s), 2.817, true)
    frame('chart', wall, 1.66, 0.083 * s, 4.101, 2.004, angle(-s), 1.708, true)
    for (const t of sides) {
      const a = (t * Math.PI) / 2
      const f = x + t * 0.236
      frame(t === s ? 'chart' : 'morrow', f, 1.652, z, 4.383, 2.178, a, 1.63, true)
      for (const u of sides)
        frame('poster' + (s === u ? 1 : 0), f, 1.624, z + u * 3.363, 1.118, 2.136, a, 1.694)
      frame(
        'poster' + (s === t ? 1 : 0),
        7.843 * s,
        1.669,
        -5.391 * s + 0.511 * t,
        1.108,
        2.203,
        angle(t),
        1.54,
      )
      trim(13.178 * s + t * 2.124, 1.598, 9.926 * s, 0.288, 2.45, 0.13, walnut)
      lamp(13.178 * s + t * 2.124, 1.72, 9.841 * s, 0.102, 1.711, 0.056, 0xffbb65, 1.055)
      trim(13.148 * s + t * 2.987, 3.748, 10.17 * s, 0.35, 7.489, 0.579, walnut)
    }
    for (let i = 0; i < 3; i++) {
      trim(13.146 * s, 7.238 + i * 0.169, 10.17 * s, 6.533, 0.146, 0.626, i === 1 ? brass : ink)
      trim(10.187 * s, 3.328 + i * 0.516, z, 0.331, 0.072, 9.369, brass)
    }
    for (const t of [-1, 0, 1]) trim(x, 3.882, z + t * 4.559, 0.194, 1.24, 0.184, walnut)
    sign(
      x - s * 0.349,
      2.978,
      z,
      3.412,
      0.55,
      s > 0 ? '01   /   DISPATCH' : '02   /   ROUTES',
      '#18334b',
      '#ffdfab',
      (-s * Math.PI) / 2,
    )
    sign(
      x + s * 0.349,
      2.978,
      z,
      3.412,
      0.55,
      s > 0 ? 'NORTH   DESK' : 'SOUTH   DESK',
      '#18334b',
      '#ffdfab',
      (s * Math.PI) / 2,
    )
  }
  function windows(s) {
    const x = s * 20.81
    trim(x, 0.37, 0, 0.73, 0.74, 55, ink)
    trim(s * 20.563, 0.744, 0, 0.528, 0.104, 55, ivory)
    trim(s * 20.563, 0.64, 0, 0.296, 0.052, 55, brass)
    trim(s * 20.532, 5.218, 0, 0.278, 0.238, 55, iron)
    trim(s * 20.421, 5.173, 0, 0.14, 0.055, 55, brass)
    for (let i = -10; i <= 10; i++) {
      const z = 2.5 * i
      trim(s * 20.528, 5.217, z, 0.23, 9.516, i % 2 ? 0.098 : 0.164, iron)
      if (i % 2 === 0) {
        trim(20.457 * s, 5.218, z, 0.149, 9.516, 0.174, iron)
        trim(20.374 * s, 5.217, z, 0.036, 9.515, 0.081, brass)
      }
    }
  }
  const miniature = postRoute({ root, solid, collider, trim, pipe, lamp, cheap, overhead, sign, paper })
  for (const s of sides) {
    gallery(s)
    suite(s)
    paneling(s)
    lifts(s)
    foyer(s)
    windows(s)
  }
  ceiling()
  const spin = armillary({ root, solid, cheap, pipe, lamp })
  lightBatches(root, lights, glints)
  root.userData.foreground = (p, fill) => {
    const cold = T.MathUtils.smoothstep(Math.abs(p.x), 10.47, 20.5)
    const atrium = Math.exp(-0.015 * (p.x * p.x + p.z * p.z))
    const shade =
      (p.y < 3.66 ? 1 : 0) * Math.exp(-0.33 * (Math.max(Math.abs(p.x), Math.abs(p.z)) - 8.31) ** 2)
    fill.color.setRGB(
      1.112 - 0.338 * cold + 0.176 * shade,
      0.839 + 0.059 * cold,
      0.691 + 0.477 * cold - 0.132 * shade,
    )
    fill.groundColor.setRGB(
      0.497 + 0.149 * atrium - 0.266 * cold,
      0.352 + 0.132 * atrium,
      0.229 + 0.264 * cold,
    )
    return 1.026 + 1.228 * atrium + 0.584 * cold
  }
  const grow = greens({ root, pipe, cheap, rand, collider })
  const scan = copiers(root)
  const snow = winter(root, cheap)
  return (t, player) => {
    snow.value = t
    spin(t)
    miniature(t)
    grow(t, player)
    scan(t)
  }
}
