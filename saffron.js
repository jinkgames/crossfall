import * as T from 'three'
import { flock } from './coast.js'
import { seedGen } from './terrain.js'
import { foliage } from './flora.js'
import { lightProbe, noiseTexture } from './finish.js'
import { loom } from './loom.js'
import { bake, box, group, mesh } from './world.js'

const fountains = [
  [-0.65, 0.89, 8.6, 3.5],
  [3.47, 1.1, -10.62, 3.6],
]

// Inset enamel tiles. Their wear, contact shade and windblown sand all
// come from the same floor pass, including under players and scenery.
export function mosaic(a, rand) {
  for (const [x, , z] of fountains) {
    a.save()
    a.translate(x, z)
    for (const r of [2.85, 3.42]) {
      a.beginPath()
      a.arc(0, 0, r, 0, 2 * Math.PI)
      a.strokeStyle = '#953e20'
      a.lineWidth = 0.084
      a.stroke()
    }
    for (let j = 0; j < 48; j++) {
      a.rotate(Math.PI / 24)
      if (rand() < 0.053) continue
      a.save()
      a.translate(3.131, 0)
      a.rotate(Math.PI / 4)
      a.fillStyle = j % 2 ? '#b76631' : '#0d5a63'
      a.fillRect(-0.132, -0.132, 0.264, 0.264)
      a.fillStyle = '#ffe6b1'
      a.fillRect(-0.056, -0.056, 0.112, 0.112)
      a.restore()
    }
    a.restore()
  }
  for (const side of [-1, 1]) {
    a.save()
    a.scale(side, side)
    for (const [x, z, w, len] of [
      [-1, 13.36, 2.76, 14.2],
      [10.5, 9.74, 3.21, 4.44],
      [-18.55, 5.71, 3.12, 14.88],
    ]) {
      for (const s of [-1, 1]) {
        const u = x + (s * w) / 2
        a.fillStyle = '#935e3e'
        a.fillRect(u, z, 0.075, len)
        for (let j = 0.04; j < len - 0.16; j += 0.38) {
          if (rand() < 0.094) continue
          a.fillStyle = rand() > 0.26 ? '#1c7171' : '#b5542f'
          a.fillRect(u - 0.28 * s - 0.078, z + j, 0.216, 0.338)
        }
      }
    }
    a.restore()
  }
}

// Ten uneven courses across a five metre tile. Cut the corners independently
// and wrap each course around the edge so there are no long vertical joins.
function stone(rand) {
  const tile = document.createElement('canvas')
  const n = 512
  tile.width = tile.height = n
  const a = tile.getContext('2d')
  a.fillStyle = '#a2907e'
  a.fillRect(0, 0, n, n)
  for (let i = 0; i < 10; i++) {
    const width = n / (5 + (i % 3)),
      height = n / 10
    const offset = -rand() * width
    for (let x = offset; x < n + offset - 0.01; x += width) {
      const y = i * height
      const v = 211 + Math.floor(39 * rand())
      a.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 11) + ')'
      const corner = () => 0.9 + rand() ** 3 * 7
      const lo = corner(),
        hi = corner(),
        end = corner()
      for (const left of [x, x + n]) {
        if (left >= n) continue
        const right = left + width - 1.1,
          bottom = y + height - 1.3
        a.beginPath()
        a.moveTo(left + lo, y)
        a.lineTo(right - hi, y)
        a.lineTo(right, y + hi)
        a.lineTo(right, bottom - end)
        a.lineTo(right - end, bottom)
        a.lineTo(left + lo, bottom)
        a.lineTo(left, bottom - lo)
        a.lineTo(left, y + lo)
        a.closePath()
        a.fill()
        a.save()
        a.clip()
        a.fillStyle = '#63362047'
        a.fillRect(left, bottom - 2.4, width, 3)
        a.fillRect(right - 1, y, 1.5, height)
        a.fillStyle = '#fffbe0b0'
        a.fillRect(left, y, width, 1.6)
        a.restore()
      }
    }
  }
  for (let i = 0; i < 1800; i++) {
    a.fillStyle = i % 2 ? '#fff7e66a' : '#623e2a31'
    a.fillRect(rand() * n, rand() * n, rand() * 4, rand() * 2.5)
  }
  const map = new T.CanvasTexture(tile)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map })
}

// Saffron. The waterworks overlook two markets. Opposite stairways
// climb past the arches onto the channel, leaving both outer lanes open.
export function saffron({
  root,
  solid,
  block,
  trim,
  overhead,
  wire,
  pipe,
  crate,
  wood,
  sign,
  collider,
  cheap,
  gravel,
  rand,
}) {
  const tint = (base, color, gain = 1.45) => {
    const m = base.clone()
    m.color.set(color).multiplyScalar(gain)
    return m
  }
  const limestone = tint(stone(rand), 0xffd59d, 1.07),
    ochre = tint(limestone, 0xe8a263, 1.1),
    sand = tint(limestone, 0xe7c498, 0.97),
    adobe = tint(gravel, 0xffab6c, 1.92),
    cream = 0xffdfaa,
    terrace = 0xc78752,
    teal = 0x167579,
    blue = 0x125568,
    timber = 0x65362a,
    ink = 0x282329,
    clay = 0xc7492d,
    gold = 0xffae37,
    fabric = foliage(root, true)
  const leaves = seedGen(1548)
  const palm = (x, z, h, ground = 0) => {
    pipe([x, ground, z], [x + 0.26, h, z], 0.195, timber, 0.109)
    for (let i = ground + 0.3; i < h; i += cheap ? 0.5 : 0.29)
      pipe(
        [x + (0.26 * i) / h, i, z],
        [x + (0.26 * i) / h, i + 0.09, z],
        0.218 - i * 0.012,
        0x8d593a,
        0.173 - i * 0.011,
        8,
        true,
      )
    fabric.palm(x + 0.26, h, z, leaves, cheap ? 12 : 24)
  }
  function agave(x, z) {
    for (let i = 0; i < (cheap ? 9 : 17); i++) {
      const a = 2.4 * i,
        u = i / (cheap ? 9 : 17)
      const h = 0.58 - u * 0.31 + leaves() * 0.123,
        len = 0.07 + u * 0.4,
        w = 0.086
      const col = new T.Color([0x497445, 0x468356, 0x95b53f][i % 3])
      const edge = col.clone().multiplyScalar(1.43)
      const at = (l, v, r) => [
        x + l * Math.sin(a) + v * Math.cos(a),
        0.871 + r,
        z + l * Math.cos(a) - v * Math.sin(a),
      ]
      const start = fabric.vertex(at(0, 0, 0), col.clone().multiplyScalar(0.46), 0)
      const left = fabric.vertex(at(0.32 * len, -w, h * 0.61), edge, 0.009)
      const right = fabric.vertex(at(0.32 * len, w, h * 0.61), edge, 0.009)
      const rib = fabric.vertex(at(0.33 * len, 0, h * 0.647), col, 0.011)
      const tip = fabric.vertex(at(len, 0, h), edge, 0.028)
      fabric.face(start, left, rib)
      fabric.face(start, rib, right)
      fabric.face(left, tip, rib)
      fabric.face(right, rib, tip)
    }
  }
  // A low, trailing mass of bougainvillea. Let the bracts flutter much
  // more than the green leaves at the base of each stem.
  function blossoms(x, y, z, angle, hue) {
    const dx = Math.cos(angle),
      dz = -Math.sin(angle)
    for (let i = 0; i < 17; i++) {
      const u = i * 0.152 - 1.23
      const length = 1.28 + leaves() * 1.63 - Math.abs(u) * 0.71
      const n = (cheap ? 12 : 23) * length
      for (let j = 0; j < n; j++) {
        const t = j / n,
          w = 0.06 + 0.18 * (1 - t)
        const a = leaves() * Math.PI * 2,
          b = i * 3 + j * 1.26
        const l = u + 0.35 * t * Math.cos(i) + leaves() * w,
          v = 0.138 + w * leaves() - 0.12 * t
        const px = x + l * dx - v * dz,
          py = y - t * length + leaves() * 0.21,
          pz = z + l * dz + v * dx
        const pink = leaves() < 0.26 + 0.173 * Math.sin(t * 9 + i)
        const col = new T.Color(pink ? hue : 0x446e25).multiplyScalar(
          0.48 + leaves() * (pink ? 1.85 : 1.23),
        )
        const span = (0.099 + 0.164 * leaves()) * (pink ? 0.75 : 1) * (cheap ? 1.31 : 1)
        const sway = 0.008 + t * (pink ? 0.052 : 0.022)
        const leaf = (r, s, k) =>
          fabric.vertex(
            [px + r * Math.sin(a) + s * Math.cos(a), py + k, pz + r * Math.cos(a) - s * Math.sin(a)],
            col,
            sway,
          )
        const base = leaf(0, 0, 0),
          tip = leaf(span, 0, Math.cos(b) * 0.14)
        fabric.face(base, leaf(span * 0.47, -span * 0.46, 0.059), tip)
        fabric.face(base, tip, leaf(span * 0.41, span * 0.41, 0.042))
      }
    }
  }
  function planter(x, z, h) {
    block(x, 0, z, 1.92, 0.85, 1.92, limestone)
    trim(x, 0.79, z, 2, 0.11, 2, teal)
    trim(x, 0.872, z, 1.68, 0.08, 1.68, timber)
    collider(x + 0.094, 0.85, z, 0.38, h - 0.85, 0.38, 'wood')
    palm(x, z, h, 0.82)
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7
      agave(x + 0.592 * Math.cos(a), z + 0.592 * Math.sin(a))
    }
    if (!cheap)
      for (let i = 0; i < 49; i++) {
        const a = leaves() * 6.28,
          d = 1.18 + leaves() * 1.96
        const hue = new T.Color([0x906933, 0xb89942, 0x8d6b3b, 0xaf5335][i % 4])
        fabric.litter(
          x + d * Math.cos(a),
          0.011,
          z + d * Math.sin(a),
          leaves() * 6.28,
          0.086 + leaves() * 0.18,
          0.02 + leaves() * 0.03,
          hue,
        )
      }
  }
  // Masonry rings use a shared wedge shape. The underside of each ring
  // meets the supports above head height.
  const depth = 3.44,
    mid = -1.25,
    top = 4.5
  function arch(x) {
    const N = 15
    for (let i = 0; i < N; i++) {
      const a = (i * Math.PI) / N,
        b = ((i + 1) * Math.PI) / N
      const p = (angle, r, dy) => [x + r * Math.cos(angle), 2.16 + dy * Math.sin(angle)]
      const [x0, y0] = p(a, 2.86, 1.74),
        [x1, y1] = p(b, 2.86, 1.74)
      const c = i === 7 ? 0xf8c382 : i % 2 ? 0xeab57c : 0xf8cb94
      const geo = new T.BoxGeometry()
      const v = geo.attributes.position
      for (let j = 0; j < v.count; j++) {
        const hi = v.getX(j) > 0
        v.setXYZ(j, hi ? x0 : x1, v.getY(j) > 0 ? 4.04 : hi ? y0 : y1, mid + v.getZ(j) * depth)
      }
      geo.computeVertexNormals()
      mesh(geo, new T.MeshStandardMaterial({ color: c }), solid, 0, 0, 0)
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) * Math.PI) / N
        const dx = Math.cos(a) * 3.04,
          dy = Math.sin(a) * 1.91
        const stone = trim(
          x + dx,
          2.16 + dy,
          mid + side * (depth / 2 + 0.042),
          (Math.hypot(Math.sin(a) * 3.04, Math.cos(a) * 1.91) * Math.PI) / N - 0.019,
          i === 7 ? 0.51 : 0.38,
          0.16,
          i === 7 ? cream : i % 2 ? 0xd09255 : 0xf6be79,
        )
        stone.rotation.z = Math.atan2(-1.91 * Math.cos(a), 3.04 * Math.sin(a))
      }
    }
  }
  const domeCap = new T.CircleGeometry(1, 16, 0, Math.PI)
  const rim = new T.RingGeometry(0.85, 1, 16, 1, 0, Math.PI)
  const inlay = new T.RingGeometry(0.958, 1, 16, 1, 0, Math.PI)
  const ember = new T.MeshStandardMaterial({ color: new T.Color(2.9, 1.1, 0.18) })
  const brass = 0xd79137,
    glaze = 0x219595
  function facade(x, z, w, h, a, color, label) {
    const co = Math.cos(a),
      si = Math.sin(a)
    const at = (u, y, v) => [x + u * co + v * si, y, z - u * si + v * co]
    function bar(u, y, v, b, c, d, t) {
      const o = trim(...at(u, y, v), b, c, d, t)
      o.rotation.y = a
      return o
    }
    function round(g, u, y, v, r, t) {
      const o = mesh(g, new T.MeshStandardMaterial({ color: t }), solid, ...at(u, y, v))
      o.scale.setScalar(r)
      o.rotation.y = a
    }
    bar(0, 0.32, 0.008, w, 0.64, 0.106, terrace)
    bar(0, 0.66, 0.035, w, 0.069, 0.17, cream)
    bar(0, h - 0.48, 0.035, w, 0.15, 0.088, color)
    // The projecting roof is high enough to pass with the chase camera.
    const n = Math.max(1, Math.floor(w / 2.22))
    for (let i = 0; i < n; i++) {
      const u = w * ((i + 0.5) / n - 0.5),
        y = h - 1.84
      const shutter = rand() < 0.62
      bar(u, y, 0.055, 1.15, 1.42, 0.15, cream)
      bar(u, y, 0.136, 0.96, 1.29, 0.048, ink)
      bar(u, y - 0.74, 0.145, 1.37, 0.119, 0.37, timber)
      if (shutter) {
        bar(u, y, 0.169, 0.88, 1.21, 0.05, color)
        for (const v of [-0.39, 0, 0.39]) bar(u + v, y, 0.195, 0.065, 1.21, 0.06, timber)
        if (!cheap) for (let j = -4; j <= 4; j++) bar(u, y + 0.116 * j, 0.194, 0.85, 0.046, 0.025, blue)
      } else {
        round(domeCap, u, y + 0.59, 0.172, 0.542, ink)
        round(rim, u, y + 0.59, 0.185, 0.572, cream)
        for (const v of [-1, 1]) {
          bar(u + v * 0.65, y, 0.109, 0.33, 1.28, 0.15, color)
          bar(u + v * 0.154, y, 0.184, 0.052, 1.29, 0.072, timber)
        }
        for (const v of [-0.32, 0.28]) bar(u, y + v, 0.164, 0.98, 0.067, 0.088, timber)
      }
      for (const v of [-0.48, 0.48]) bar(u + v, h - 0.26, 0.162, 0.184, 0.166, 0.43, timber)
    }
    if (w < 4.7 || h < 5.35) return
    if (!label && Math.abs(a) === Math.PI * 0.5) {
      for (let j = 0; j < n; j++) {
        const u = w * ((j + 0.5) / n - 0.5)
        bar(u, 2.11, 0.032, 1.31, 1.43, 0.131, timber)
        bar(u, 2.11, 0.117, 1.111, 1.18, 0.082, ink)
        bar(u, 1.43, 0.17, 1.44, 0.112, 0.33, cream)
        for (const side of [-1, 1]) {
          bar(u + side * 0.332, 2.12, 0.19, 0.44, 1.13, 0.076, color)
          for (const v of [-0.34, 0.34])
            bar(u + side * 0.332, 2.11 + v, 0.235, 0.439, 0.069, 0.044, timber)
        }
      }
      return
    }
    const d = w > 7 ? (rand() - 0.5) * w * 0.56 : 0
    // Double doors with a shadow reveal and a fanlight above the crossbar.
    const y = 1.93
    round(domeCap, d, y, 0.079, 1.24, cream)
    round(domeCap, d, y, 0.092, 1.102, ink)
    round(inlay, d, y, 0.11, 0.976, brass)
    bar(d, 0.976, 0.077, 2.26, 1.95, 0.08, ink)
    for (const side of [-1, 1]) {
      bar(d + 1.172 * side, y / 2, 0.086, 0.184, y, 0.18, cream)
      bar(d + 1.172 * side, y, 0.123, 0.295, 0.16, 0.26, cream)
      bar(d + 0.51 * side, 0.968, 0.12, 0.994, 1.9, 0.08, color)
      bar(d + 0.51 * side, 1.34, 0.17, 0.79, 0.829, 0.046, blue)
      bar(d + 0.51 * side, 0.46, 0.17, 0.79, 0.63, 0.046, timber)
      if (!cheap)
        for (let j = 1; j < 5; j++) {
          const angle = Math.PI * (0.5 + (side * j) / 9)
          bar(
            d + 0.49 * Math.cos(angle),
            y + 0.49 * Math.sin(angle),
            0.121,
            0.96,
            0.037,
            0.031,
            brass,
          ).rotateZ(angle)
          const corner = (j - 0.5) * Math.PI * 0.5
          bar(
            d + side * 0.51 + 0.129 * Math.cos(corner),
            1.34 + 0.129 * Math.sin(corner),
            0.199,
            0.036,
            0.257,
            0.038,
            brass,
          ).rotateZ(corner)
        }
      bar(d + 0.189 * side, 0.981, 0.205, 0.109, 0.18, 0.048, brass)
    }
    bar(d, y, 0.161, 2.16, 0.108, 0.083, timber)
    if (label) {
      bar(d, 3.55, 0.163, 3.47, 0.738, 0.222, timber)
      sign(
        ...at(d, 3.55, 0.279),
        3.35,
        0.64,
        label,
        color === teal ? '#094450' : '#8a3125',
        '#ffeab9',
        a,
      )
      for (const v of [-1.682, 1.682]) {
        bar(d + v, 2.61, 0.15, 0.071, 0.096, 0.43, ink)
        const light = (lo, hi, r, t, r2) => pipe(at(d + v, lo, 0.322), at(d + v, hi, 0.322), r, t, r2, 6)
        light(1.968, 2.16, 0.056, brass, 0.18)
        light(2.156, 2.425, 0.158, ember, 0.158)
        light(2.415, 2.65, 0.192, timber, 0.041)
      }
    }
  }
  function house(x, z, w, h, d, stone, color, label) {
    block(x, 0, z, w, h, d, stone)
    trim(x, h - 0.09, z, w + 0.33, 0.18, d + 0.37, cream)
    trim(x, h + 0.076, z, w + 0.51, 0.14, d + 0.57, color)
    trim(x, h + 0.23, z, w + 0.14, 0.18, d + 0.14, terrace)
    for (const side of [-1, 1]) {
      if (Math.abs(z + (d / 2) * side) < 26.5)
        facade(
          x,
          z + (d / 2) * side,
          w,
          h,
          side === 1 ? 0 : Math.PI,
          color,
          Math.sign(z) === side ? label : null,
        )
      if (Math.abs(x + (w / 2) * side) < 20)
        facade(x + (w / 2) * side, z, d, h, side * Math.PI * 0.5, color)
    }
  }

  // The towers give opposite ends distinct silhouettes even from the channel.
  function cupola(x, y, z, r, t) {
    pipe([x, y - 0.42 * r, z], [x, y, z], r * 0.94, cream, r, 20)
    pipe([x, y - 0.17 * r, z], [x, y + 0.03 * r, z], r * 1.05, brass, r * 1.05, 20)
    const profile = []
    for (let i = 0; i <= 12; i++) {
      const a = (Math.PI * 0.5 * i) / 12
      profile.push(new T.Vector2(Math.cos(a) * r, (Math.sin(a) + 0.25 * (i / 12) ** 4) * r))
    }
    mesh(new T.LatheGeometry(profile, 24), new T.MeshStandardMaterial({ color: t }), solid, x, y, z)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      const edge = (k) => [
        x + profile[k].x * Math.cos(a),
        y + profile[k].y,
        z + profile[k].x * Math.sin(a),
      ]
      for (let i = 0; i < 12; i += 3) pipe(edge(i), edge(i + 3), 0.023, brass, 0.024, 5, true)
    }
    pipe([x, y + r, z], [x, y + r * 1.92, z], 0.081, brass, 0.037, 8)
    for (const k of [1.32, 1.56])
      pipe([x, y + r * k, z], [x, y + r * (k + 0.124), z], 0.26, gold, 0.086, 8)
  }
  function lanternTower(x, z, h, r, cap) {
    const shaft = (y, w, c, m) => trim(x, y, z, w * r, c, w * r, m)
    shaft(h / 2, 0.91, h, 0xe5ab6c)
    for (const y of [h - 3.8, h - 0.5]) {
      shaft(y, 1.08, 0.38, cream)
      shaft(y + 0.33, 1.16, 0.27, teal)
      shaft(y + 0.53, 1.21, 0.132, cream)
    }
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const co = Math.cos(a),
        si = Math.sin(a)
      for (let i = -1; i <= 1; i++) {
        const u = i * r * 0.258
        trim(
          x + co * u + si * r * 0.455,
          h - 1.86,
          z - si * u + co * r * 0.455,
          r * 0.147,
          2,
          0.13,
          ink,
        ).rotation.y = a
      }
    }
    if (cap) cupola(x, h + 0.48, z, r * 0.517, cap)
    else {
      for (const dx of [-1, 1])
        for (const dz of [-1, 1])
          trim(x + dx * r * 0.428, h + 0.42, z + dz * r * 0.428, r * 0.153, 1.3, r * 0.153, cream)
    }
  }
  // A broken horizon of stepped clay roofs and eroded tablelands.
  function terracedCity() {
    for (const s of [-1, 1]) {
      for (let k = -4; k <= 4; k++) {
        const w = 6.8 + rand() * 4,
          h = 5.6 + rand() * 6.1,
          x = k * 7.8,
          z = (33 + rand() * 4) * s
        const t = [0xce754a, 0xdef0d9, terrace, cream][(k + 4) % 4]
        trim(x, h / 2, z, w, h, 8, t)
        trim(x, h - 0.16, z, w + 0.42, 0.27, 8.38, timber)
        trim(x, h + 0.09, z, w + 0.31, 0.23, 8.27, cream)
        trim(x, h, z, w * 0.53, 1.8, 5, t)
        for (let j = -2; j <= 2; j++) {
          trim(x + j * 1.12, h - 1.78, z - 4 * s, 0.52, 1.36, 0.12, 0x433239)
          if (!cheap) trim(x + j * 1.12, h - 2.44, z - 4.1 * s, 0.86, 0.124, 0.32, timber)
        }
      }
      for (let k = -3; k <= 3; k++) {
        const x = s * (26 + rand() * 4 + (s < 0 && Math.abs(k) < 2 ? 8 : 0)),
          z = k * 7,
          h = 6 + rand() * 5
        trim(x, h / 2, z, 8, h, 8, k % 2 ? terrace : 0xd8b282)
        trim(x, h, z, 8.13, 0.23, 8.14, cream)
        for (let j = -1; j <= 1; j++) trim(x - s * 4, h - 1.7, z + 1.58 * j, 0.13, 1.32, 0.67, ink)
      }
      for (let j = -2; j <= 2; j++) {
        const h = 11 + rand() * 7,
          x = j * 9 + 3,
          z = s * (45 + 10 * rand())
        trim(x, h / 2, z, 11, h, 9, j % 2 ? 0xc87a4c : 0xd7a56c)
        trim(x, h, z, 11.5, 0.4, 9.5, cream)
        if (j % 2) cupola(x, h + 1.68, z, 3.92, j * s < 0 ? brass : teal)
      }
    }
    lanternTower(-6, -33, 18, 3.68, teal)
    lanternTower(5, 39, 17.7, 3.86, 0xd66629)
    lanternTower(-11, 32.7, 13, 3.12)
    lanternTower(10, -32.7, 14, 3.45)
    lanternTower(27, 9, 14.5, 3.96, 0x3caca3)
    lanternTower(-26, 13.7, 15.7, 3.64)
    lanternTower(-27, -12.5, 12, 3.22, brass)
    lanternTower(27, -18, 15.2, 3.56)
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9 + 0.12,
        r = 78 + rand() * 14,
        h = 17 + rand() * 17 + 3 * Math.sin(a * 6)
      for (let k = 0; k < 7; k++) {
        const t = a + 0.05 * k
        const x = r * Math.cos(t),
          z = r * Math.sin(t),
          y = h + rand() * 2.75
        const w = 3.2 + rand() * 4.4
        pipe([x, -1, z], [x, y * 0.58, z], w * 1.86, 0xc37a57, w, 7, true)
        pipe([x, y * 0.58, z], [x, y, z], w, 0xb36348, w * 0.9, 7, true)
        pipe([x, y - 0.2, z], [x, y + 0.92, z], w * 0.97, 0xee9761, w * 0.78, 7)
      }
    }
  }
  const carpet = loom(solid)
  // Tension the striped awning over its ribs. The front and rear hems
  // move in the same wind as the flags over the alleys.
  function stall(s) {
    const x = -4.88 * s,
      z = 5.24 * s
    const hue = s > 0 ? clay : teal
    const a = s > 0 ? 0 : Math.PI
    block(x, 0, z, 6.6, 1.07, 1.66, wood)
    block(x, 1.07, 5.99 * s, 6.6, 1.47, 0.16, wood)
    block(x, 3.41, z, 6.97, 0.26, 2.68, wood)
    for (const side of [-1, 1]) overhead(x, 3.384, z + side * 1.31, 7.04, 0.163, 0.116, timber)
    for (const v of [-3.17, -1.05, 1.05, 3.17]) {
      trim(x + v, 1.83, 6.013 * s, 0.169, 3.66, 0.206, timber)
      trim(x + v, 2.465, 6.11 * s, 0.21, 0.116, 0.27, brass)
      trim(x + v, 3.382, z, 0.12, 0.15, 2.86, timber)
      trim(x + v, 1.075, 4.43 * s, 0.131, 2.15, 0.14, timber)
    }
    trim(x, 1.055, z, 6.72, 0.131, 1.73, timber)
    trim(x, 2.54, 6.046 * s, 6.79, 0.122, 0.229, timber)
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 2.107,
        id = (j + 2 - s) % 4
      carpet(u, 1.41, 6.188 * s, 1.87, 2.14 + 0.28 * rand(), a, id)
      carpet(u, 1.847, 5.81 * s, 1.9, 1.39, a + Math.PI, (id + 1) % 4)
      for (let k = -4; k <= 4; k++) trim(u + k * 0.193, 0.275, 6.178 * s, 0.045, 0.15, 0.083, cream)
    }
    for (let i = 0; i < 16; i++) {
      const col = new T.Color(i % 4 === 0 ? cream : i % 4 === 1 ? hue : i % 4 === 2 ? hue : gold)
      for (const side of [-1, 1]) {
        let prev
        for (let u = 0; u <= 4; u++) {
          const f = u / 4,
            x1 = x - 3.56 + 0.445 * (i + f)
          const y = 3.446 - 0.071 * Math.sin(Math.PI * f)
          const k = fabric.vertex([x1, 3.73, side * 1.42 + z], col, 0)
          fabric.vertex([x1, y, side * (1.44 + 0.071 * Math.sin(f * 3.1416)) + z], col, 0.048)
          fabric.vertex(
            [x1, y - 0.077, side * (1.463 + 0.071 * Math.sin(f * 3.1416)) + z],
            new T.Color(cream),
            0.06,
          )
          if (u) {
            for (const n of [0, 1]) {
              fabric.face(prev + n, prev + n + 1, k + n)
              fabric.face(k + n, prev + n + 1, k + n + 1)
            }
          }
          prev = k
        }
      }
      trim(
        x - 3.56 + 0.445 * (i + 0.5),
        3.69,
        z,
        0.445,
        0.058,
        2.84,
        i % 4 === 0 ? cream : i % 4 === 3 ? gold : hue,
      )
    }
    for (let k = -2; k <= 2; k++) {
      const t = k * 1.15
      const v = x + t
      const c = [clay, gold, hue, cream, clay][k + 2]
      trim(v, 0.62, 4.383 * s, 1.11, 0.77, 0.124, c)
      trim(v, 0.285, 4.321 * s, 1.11, 0.064, 0.048, cream)
      pipe([v, 1.09, 4.9 * s], [v, 1.255, 4.9 * s], 0.23, timber, 0.384, 10)
      pipe([v, 1.231, 4.9 * s], [v, 1.273, 4.9 * s], 0.402, brass, 0.397, 10)
      pipe([v, 1.26, 4.9 * s], [v, 1.36 + 0.1 * rand(), 4.9 * s], 0.358, c, 0.06, 10)
    }
  }
  function flags(x, y, z, endX, endY, endZ, sag) {
    const dx = endX - x,
      dy = endY - y,
      dz = endZ - z
    wire([x, y, z], [endX, endY, endZ], sag, 0.026)
    const n = Math.floor(Math.abs(dx))
    for (let i = 1; i < n; i++) {
      const t = i / n
      fabric.pennant(
        x + dx * t,
        y + dy * t - 4 * sag * t * (1 - t),
        z + dz * t,
        [clay, gold, teal, cream, blue][i % 5],
        (dy - 4 * sag * (1 - 2 * t)) / dx,
        dz / dx,
      )
    }
  }
  // The mill sits beyond the west wall. Only the wheel turns. Bake its
  // paddles and spokes as one object before placing it on the static axle.
  function mill() {
    const wheel = group(root),
      x = -23.71,
      y = 6.61,
      r = 5.33
    const seg = 32,
      step = (2 * Math.PI) / seg
    for (let i = 0; i < seg; i++) {
      const a = i * step,
        co = Math.cos(a),
        si = Math.sin(a)
      function spar(v, d, w, h, l, c) {
        box(wheel, v, d * co, d * si, w, h, l, c).rotation.x = a
      }
      spar(0, r + 0.09, 1.74, 0.49, 0.152, i % 2 ? 0x824423 : timber)
      for (const side of [-1, 1]) {
        spar(0.766 * side, r - 0.22, 0.158, 0.37, 1.025, timber)
        spar(0.864 * side, r - 0.29, 0.082, 0.14, 1.021, 0xb78149)
        if (i % 2 === 0) {
          spar(0.69 * side, r * 0.5, 0.21, r - 0.42, 0.211, 0x8d492b)
          spar(0.93 * side, r - 0.22, 0.09, 0.18, 0.17, brass)
        }
      }
    }
    for (const k of [-1, 1]) box(wheel, k * 0.73, 0, 0, 0.38, 1.43, 1.43, brass)
    bake(wheel)
    for (const o of wheel.children) o.castShadow = false
    wheel.position.set(x, y, mid)
    pipe([x - 2.04, y, mid], [x + 2.06, y, mid], 0.405, timber, 0.42, 14)
    for (const side of [-1, 1]) {
      const u = x + 1.53 * side
      for (const k of [-1, 1]) pipe([u, 0, mid + 1.41 * k], [u, y, mid], 0.27, timber, 0.23, 7)
      trim(u, y - 0.37, mid, 0.64, 0.43, 2.05, brass)
      trim(u, y * 0.48, mid, 0.56, 0.29, 2.5, timber)
    }
    // Brass edging on the channel along the aqueduct.
    trim(0, top + 0.009, mid, 41, 0.021, 0.46, teal)
    for (const k of [-1, 1]) trim(0, top + 0.024, mid + 0.221 * k, 41, 0.04, 0.074, brass)
    for (let u = -20; u <= 20; u += 0.64) trim(u, top + 0.022, mid, 0.088, 0.03, 0.41, ink)
    return wheel
  }
  function curtain(s) {
    // Glazed base course, short projections and patterned screens keep the
    // narrow passages open while breaking up the long stretches of plaster.
    const dye = s < 0 ? teal : clay
    trim(s * 20.49, 0.58, 0, 0.067, 1.16, 55.03, dye)
    trim(s * 20.45, 1.18, 0, 0.164, 0.138, 55.03, cream)
    trim(s * 20.46, 4.95, 0, 0.14, 0.181, 55.03, timber)
    trim(0, 0.55, 27.474 * s, 41, 1.1, 0.136, s > 0 ? teal : clay)
    trim(0, 1.11, 27.439 * s, 41, 0.114, 0.186, cream)
    for (let k = -4; k <= 4; k++) {
      const u = k * 4.85
      trim(u, 2.29, 27.48 * s, 0.43, 4.58, 0.323, terrace)
      trim(u, 4.3, 27.39 * s, 0.587, 0.3, 0.47, cream)
      trim(u, 4.86, 27.95 * s, 1.38, 0.53, 1.15, limestone)
      if (k % 2) {
        const x = u + 2.45
        trim(x, 2.776, 27.42 * s, 2.88, 1.77, 0.24, timber)
        const l = s > 0 ? 0 : 1
        for (const n of [-1, 0, 1])
          carpet(x + n * 0.911, 2.74, 27.234 * s, 0.843, 1.65, s < 0 ? 0 : Math.PI, (2 + n + l) % 4)
      }
    }
    for (const z of [-25, -20, -15, -10, -5, 3.2, 8.2, 13.2, 18.2, 23.2]) {
      trim(20.47 * s, 2.68, z, 0.26, 5.31, 0.332, terrace)
      trim(20.41 * s, 4.79, z, 0.32, 0.24, 0.536, cream)
      trim(20.93 * s, 5.62, z, 1.18, 0.581, 1.62, terrace)
      const t = z + 2.45
      if ((t > -5 && t < 3) || (t * s > 4 && t * s < 11)) continue
      trim(20.447 * s, 2.95, t, 0.122, 2.14, 2.93, cream)
      trim(20.378 * s, 2.96, t, 0.061, 1.84, 2.69, ink)
      trim(20.327 * s, 2.07, t, 0.278, 0.131, 3.11, timber)
      for (let j = -4; j <= 4; j++) trim(20.32 * s, 2.96, t + j * 0.286, 0.102, 1.93, 0.13, timber)
      for (let j = -2; j <= 2; j++) trim(20.311 * s, 2.97 + j * 0.327, t, 0.109, 0.071, 2.68, timber)
    }
    const x = 20.452 * s
    for (const v of [-1, 1]) {
      trim(20.87 * s, 3.77, mid + v * 2.6, 1.05, 7.54, 0.741, cream)
      trim(20.866 * s, 7.33, mid + v * 2.6, 1.27, 0.35, 0.96, dye)
      trim(20.866 * s, 7.79, mid + v * 2.6, 1.23, 0.55, 0.85, terrace)
    }
    trim(x, 2.067, mid, 0.31, 0.765, 4.18, ink)
    sign(
      20.291 * s,
      2.067,
      mid,
      4.03,
      0.672,
      s < 0 ? 'MILL COURT' : 'EAST CANAL',
      '#143d44',
      '#ffe1a7',
      (-s * Math.PI) / 2,
    )
    for (let k = -5; k <= 5; k++) {
      trim(x, 1.38, mid + k * 0.37, 0.21, 2.74, 0.34, timber)
      trim(x, 6.07, mid + k * 0.37, 0.126, 1.82, 0.106, timber)
    }
    for (const v of [0.5, 2.46, 5.64, 6.91])
      trim(20.38 * s, v, mid, 0.2, 0.14, 4.53, v > 4 ? timber : brass)
  }
  block(0, -0.34, 0, 44, 0.34, 58, sand, false)
  for (const s of [-1, 1]) {
    block(0, 0, s * 28, 44, 4.55, 1, limestone, false)
    block(21 * s, 0, 0, 1, 5.2, 56, adobe, false)
    trim(0, 4.62, s * 28, 44, 0.17, 1.24, terrace)
    trim(21 * s, 5.26, 0, 1.21, 0.18, 56, terrace)
    curtain(s)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 7
    if (Math.abs(i) < 3) {
      block(x, 0, mid, 1.32, 4.15, depth, ochre)
      block(x, 0, mid, 1.68, 0.54, depth + 0.28, limestone)
      trim(x, 2.11, mid, 1.72, 0.18, depth + 0.27, cream)
      trim(x, 1.93, mid, 1.48, 0.14, depth + 0.16, terrace)
    }
    // Follow the haunches over the high part of a jump. The crown
    // shares the deck slab and the piers already cover the lower curve.
    collider(x, 2.69, mid, 1.79, 1.21, depth)
    collider(x, 3.17, mid, 2.64, 0.73, depth)
    collider(x, 3.68, mid, 4.21, 0.22, depth)
    if (i < 3) arch(x + 3.5)
  }
  block(0, 3.9, mid, 41.1, 0.6, 3.9, limestone)
  for (const s of [-1, 1]) {
    trim(0, 4.29, mid + s * 1.954, 41.1, 0.14, 0.063, teal)
    trim(0, 4.46, mid + s * 1.957, 41.1, 0.16, 0.12, cream)
    for (let i = 0; i < 18; i++) {
      const z = mid + s * (1.95 + 0.25 + i * 0.5),
        h = (18 - i) * 0.25
      block(10.5 * s, 0, z, 3.1, h, 0.5, limestone)
      trim(10.5 * s, h - 0.046, z + s * 0.25, 3.13, 0.082, 0.1, i % 3 === 0 ? teal : terrace)
    }
    for (let x of [-17, -12, -7, 0, 5, 16]) {
      const w = x === 0 ? 3 : x === 16 ? 4 : 3.1
      block(x * s, top, mid + 1.6 * s, w, 0.82, 0.59, ochre)
      trim(x * s, top + 0.84, mid + 1.6 * s, w + 0.09, 0.098, 0.66, cream)
    }
    house(
      -6.1 * s,
      -17 * s,
      6.3,
      6.55,
      5.55,
      adobe,
      s > 0 ? clay : teal,
      s > 0 ? 'SUN VAULT' : 'BLUE LOOM',
    )
    house(-17 * s, -17.8 * s, 7, 6.6, 6.3, limestone, s > 0 ? teal : clay)
    house(13.85 * s, -11.47 * s, 5.1, 7.62, 10, ochre, s > 0 ? clay : teal)
    house(18.7 * s, 7.48 * s, 3.6, 5.75, 6.25, adobe, s > 0 ? teal : clay)
    // Move from the arcades to street level through the spice stalls.
    stall(s)
    const a = s > 0 ? 0 : Math.PI
    const bloom = s > 0 ? 0xf92667 : 0xf15c37
    blossoms(-11.05 * s, 7.99, 14.47 * s, (s * Math.PI) / 2, bloom)
    blossoms(4.55 * s, 6.84, 20.04 * s, a, bloom)
    blossoms(16.71 * s, 6.16, 8.07 * s, (-s * Math.PI) / 2, bloom)
    blossoms(12.44 * s, 4.88, 27.133 * s, a + Math.PI, bloom)
    blossoms(-20.124 * s, 5.91, 16.68 * s, (s * Math.PI) / 2, bloom)
    blossoms(-20.158 * s, 5.83, 4.54 * s, (s * Math.PI) / 2, bloom)
    flags(-11.31 * s, 6.55, 14.83 * s, 3.01 * s, 6.39, 16.86 * s, 1.39)
    flags(9.23 * s, 6.21, 18.06 * s, 20.55 * s, 5.16, 22 * s, 0.96)
    wire([-11.41 * s, 6.16, 10 * s], [3.51 * s, 5.84, 14.3 * s], 0.98)
    wire([-11.42 * s, 5.82, 10 * s], [3.51 * s, 5.79, 14.3 * s], 1.24)
    trim(-11.15 * s, 5.92, 9.24 * s, 0.31, 0.144, 2.11, timber)
    trim(2.78 * s, 4.99, 16.9 * s, 0.39, 0.144, 1.91, timber)
    carpet(-11.08 * s, 4.21, 9.24 * s, 1.81, 3.52, (s * Math.PI) / 2, s === 1 ? 1 : 0)
    carpet(2.69 * s, 3.6, 16.9 * s, 1.57, 2.81, (-s * Math.PI) / 2, s === 1 ? 3 : 2)
    block(2.24 * s, 0, 20 * s, 2.42, 1.17, 1.62, limestone)
    trim(2.24 * s, 1.114, 20 * s, 2.47, 0.112, 1.77, s > 0 ? teal : clay)
    trim(2.24 * s, 1.186, 20 * s, 2.51, 0.084, 1.81, cream)
    trim(2.24 * s, 1.117, 20.921 * s, 1.21, 0.104, 0.117, timber)
    carpet(2.24 * s, 0.661, 20.93 * s, 1.05, 1.0, s > 0 ? 0 : Math.PI, s > 0 ? 0 : 1)
    crate(-10.8 * s, 18.9 * s, 1.88, 1.86)
    crate(-9.1 * s, 18.94 * s, 0.91, 1.45)
    crate(14.2 * s, 3.2 * s, 2.13, 1.84)
    crate(14.2 * s, 5.13 * s, 1.04, 1.84)
    planter(12.4 * s, 15.45 * s, 7.35)
    planter(-14.79 * s, 7.55 * s, 6.23)
    planter(-4.85 * s, 16.38 * s, 6.7)
    planter(-18.65 * s, -5.38 * s, 7.92)
    planter(18.84 * s, 22.15 * s, 6.66)
    for (const x of [-10, 0, 12]) palm(x, 0.1 + 33 * s, 8 + 4 * rand())
  }
  terracedCity()
  const pools = (root.userData.fountains = fountains)
  for (const [x, y, z, w] of pools) {
    block(x, 0, z, w, y - 0.08, w, limestone, false)
    collider(x, 0, z, w, y, w, 'wet')
    trim(x, y - 0.24, z, w + 0.02, 0.237, w + 0.02, teal)
    trim(x, y - 0.156, z, w + 0.061, 0.045, w + 0.061, brass)
    trim(x, 0.126, z, w + 0.14, 0.246, w + 0.14, terrace)
    for (const side of [-1, 1]) {
      const d = (w / 2 - 0.076) * side
      trim(x, y + 0.025, z + d, w + 0.13, 0.101, 0.269, cream)
      trim(x + d, y + 0.025, z, 0.269, 0.101, w - 0.412, cream)
      for (let j = -5; j <= 5; j++) {
        trim(
          x + 0.289 * j,
          y - 0.243,
          z + w * 0.507 * side,
          0.103,
          0.103,
          0.058,
          j % 2 ? glaze : cream,
        ).rotation.z = Math.PI / 4
        trim(
          x + w * 0.507 * side,
          y - 0.243,
          z + 0.289 * j,
          0.058,
          0.103,
          0.103,
          j % 2 ? glaze : cream,
        ).rotation.x = Math.PI / 4
      }
    }
    pipe([x, y - 0.068, z], [x, y + 0.1, z], 0.174, brass, 0.079, 12)
  }
  const doves = flock(root, cheap, true)
  const wheel = mill()
  root.userData.wheel = wheel.position
  const clock = springs(root, pools, cheap, rand)
  const flutter = fabric.build()
  return (t, p) => {
    doves(t)
    wheel.rotation.x = -t * 0.137
    root.userData.paddle = Math.floor((-wheel.rotation.x * 16) / Math.PI)
    clock.value = t
    flutter(t, p)
  }
}

// Use the local lighting probe for the two little pools. No extra scene
// renders. The outer jets land on the ring of ripples in the tile shader.
function springs(root, pools, cheap, rand) {
  const clock = { value: 0 }
  const water = new T.ShaderMaterial({
    uniforms: { clock, environment: lightProbe, grain: { value: noiseTexture() } },
    vertexShader: `
      varying vec3 point;
      varying vec2 pool;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        pool=position.xy;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec3 point;
      varying vec2 pool;
      uniform float clock;
      uniform samplerCube environment;
      uniform sampler2D grain;
      void main(){
        vec2 p=point.xz;
        vec2 a=texture2D(grain,p*.36+vec2(.061,.113)*clock).ab;
        vec2 b=texture2D(grain,p.yx*.46-vec2(.095,.014)*clock).ba;
        vec2 offset=vec2(max(abs(pool.x),abs(pool.y)),min(abs(pool.x),abs(pool.y)));
        vec2 hit=offset.x>offset.y*2.414?vec2(.89,0.):vec2(.629);
        float dist=length(offset-hit);
        float phase=dist*36.-clock*12.+2.*a.x;
        vec2 ripple=.29*(a+b-1.)+sin(phase)*.29*pool*exp(-4.2*dist);
        vec3 N=normalize(vec3(ripple.x,1.,ripple.y));
        vec3 V=normalize(cameraPosition-point);
        vec3 ray=reflect(-V,N);
        vec2 cell=abs(fract(pool*6.+ripple*1.6)-.5);
        float grout=smoothstep(.446,.496,max(cell.x,cell.y));
        vec3 bed=mix(vec3(.012,.214,.239),vec3(.12,.71,.624),.58*a.y+.42*grout);
        bed*=.86+.13*cos(phase)+.12*a.x;
        float rim=1.-smoothstep(1.19,1.59,max(abs(pool.x),abs(pool.y)));
        float fresnel=.16+.78*pow(1.-max(0.,dot(N,V)),3.);
        vec3 sheen=textureLod(environment,ray,1.12).rgb;
        float glint=pow(max(0.,dot(normalize(vec3(-28.,43.,-17.)),ray)),133.);
        vec3 color=mix(bed,sheen,fresnel)*(.36+.64*rim);
        color+=vec3(3.7,3.1,2.6)*glint;
        color+=vec3(.74,.96,1.08)*smoothstep(.44,.73,.66*a.y+.34*b.x)*(1.-smoothstep(.038,.187,dist));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const spray = [],
    jets = []
  for (const [x, y, z, w] of pools) {
    const o = mesh(new T.PlaneGeometry(w - 0.31, w - 0.31), water, root, x, y, z)
    o.rotation.x = -Math.PI / 2
    for (let i = 0; i < (cheap ? 414 : 933); i++) {
      const angle = ((i % 9) * Math.PI) / 4 + 0.071 * (rand() - 0.5)
      const inner = i % 9 === 8
      spray.push(x, y, z)
      jets.push(
        angle,
        inner ? 0.16 * rand() : 0.852 + 0.083 * rand(),
        inner ? 0.793 + 0.214 * rand() : 0.547 + 0.063 * rand(),
        rand(),
      )
    }
  }
  // A thin, continuous ribbon carries the core of each stream. Frame its
  // width with the local tangent and the eye, leaving room for stray drops.
  const strips = [],
    sample = [],
    indices = []
  for (const [x, y, z] of pools) {
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      for (let k = 0; k <= 24; k++) {
        const t = k / 24,
          v = strips.length / 3
        if (k) indices.push(v - 2, v - 1, v, v, v - 1, v + 1)
        for (const side of [-1, 1]) {
          strips.push(x + 0.89 * t * Math.cos(a), y + 1.66 * t * (1 - t), z + 0.89 * t * Math.sin(a))
          sample.push(t, side, a)
        }
      }
    }
  }
  const arcs = new T.BufferGeometry()
  arcs.setAttribute('position', new T.Float32BufferAttribute(strips, 3))
  arcs.setAttribute('flow', new T.Float32BufferAttribute(sample, 3))
  arcs.setIndex(indices)
  const stream = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { clock },
    vertexShader: `
      uniform float clock;
      attribute vec3 flow;
      varying vec2 sheet;
      void main(){
        float phase=flow.x*33.-clock*57.+flow.z;
        vec3 along=vec3(.89*cos(flow.z),1.66*(1.-2.*flow.x),.89*sin(flow.z));
        vec3 side=normalize(cross(along,cameraPosition-position));
        vec3 p=position+side*flow.y*(.012+.003*sin(phase));
        sheet=vec2(flow.y,phase);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 sheet;
      void main(){
        float t=smoothstep(.01,.78,abs(sheet.x+.2*sin(sheet.y*.3)));
        float sparkle=smoothstep(.76,.99,cos(sheet.y+3.*sheet.x));
        gl_FragColor=vec4(vec3(.14,.55,.68)+t*.47+sparkle*.82,.51+.43*t);
        #include <colorspace_fragment>
      }`,
  })
  mesh(arcs, stream, root, 0, 0, 0)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(spray, 3))
  geo.setAttribute('jet', new T.Float32BufferAttribute(jets, 4))
  geo.computeBoundingSphere()
  geo.boundingSphere.radius += 2
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock },
    vertexShader: `
      uniform float clock;
      attribute vec4 jet;
      varying float shine;
      void main(){
        float t=fract(jet.w+clock/jet.z);
        vec3 p=position;
        p.xz+=vec2(cos(jet.x),sin(jet.x))*jet.y*t;
        p.y+=4.905*jet.z*jet.z*t*(1.-t);
        shine=.58+.42*sin(jet.w*689.+t*13.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((5.+8.*t)*(.58+shine*.55)/max(.12,-eye.z),.84,5.7);
      }`,
    fragmentShader: `
      varying float shine;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=1.-smoothstep(.02,.25,dot(p,p));
        gl_FragColor=vec4(mix(vec3(.22,.61,.68),vec3(1.81,2.,2.17),shine*shine),a*(.18+.45*shine));
        #include <colorspace_fragment>
      }`,
  })
  root.add(new T.Points(geo, material))
  return clock
}
