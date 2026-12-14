import { storefronts } from './storefronts.js'
import { scatter } from './scatter.js'
import { coast } from './coast.js'
import { foliage } from './flora.js'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { noiseTexture } from './finish.js'

// Both districts use the same physical scale, but have independent routes.
// All decorative architecture is batched once at level load.
export function district({
  root,
  bake,
  block,
  trim,
  overhead,
  wire,
  pipe,
  crate,
  wood,
  steel,
  sign: label,
  cheap,
  concrete,
  brick,
  gravel,
  rand,
  night,
  collider,
}) {
  // Half widths and deck height of the station at the center of Night Line.
  const bridge = new T.Vector3(5.9, 3.6, 1.92)
  const ink = 0x24303c,
    ochre = 0xf3a53e,
    cream = 0xfce2ae,
    green = 0x168482,
    red = 0xcb4631
  const cyan = 0x6bf6fc,
    amber = 0xffb54a
  const tint = (src, col, k = 1.42) => {
    const m = src.clone()
    m.color.set(col).multiplyScalar(k)
    return m
  }
  const stucco = tint(concrete, night ? 0x67717f : 0xffeace)
  const brickwork = tint(brick, night ? 0x844846 : 0xe47a55)
  const tile = tint(concrete, night ? 0x373b45 : 0xf0c28d)
  const glow = [],
    lit = [],
    fronts = [],
    updates = [],
    fabric = foliage(root)
  function lamp(x, y, z, w, h, d, c, r) {
    lit.push([x, y, z, w, h, d, c])
    if (r) glow.push([x, y, z, c, r])
  }
  function stairs(x, z, dx, dz, n, h, mat) {
    const width = 2.62,
      step = 0.415
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * step
      block(x + t * dx, 0, z + t * dz, dx ? step : width, (h * (i + 1)) / n, dz ? step : width, mat)
      trim(
        x + t * dx,
        (h * (i + 1)) / n,
        z + t * dz,
        dx ? step : width,
        0.023,
        dz ? step : width,
        night ? steel : cream,
      )
    }
    const at = (t) => [x + t * n * step * dx + dz * 1.3, h * t + 0.99, z + t * n * step * dz - dx * 1.3]
    pipe(at(0), at(1), 0.05, night ? ochre : green)
    for (let i = 0; i <= 5; i++) {
      const [u, v, w] = at(i / 5)
      trim(u, v - 0.5, w, 0.061, 1, 0.061, ink)
    }
  }
  function gantry(x, z, w, h, d, mat) {
    block(x, h - 0.33, z, w, 0.33, d, mat)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const a = x + s * (w / 2 - 0.34),
          b = z + t * (d / 2 - 0.34)
        block(a, 0, b, 0.51, h - 0.32, 0.51, mat)
        trim(a, h - 0.54, b, 0.74, 0.41, 0.74, night ? steel : cream)
      }
  }
  // Recessed windows, transoms, individual shutters, sills and roofline.
  function facade(x, z, w, h, s, side, color) {
    const pos = (u, v, p) => (side ? [x - s * p, v, z + u] : [x + u, v, z - s * p])
    const part = (u, v, p, a, b, c, col) => trim(...pos(u, v, p), side ? c : a, b, side ? a : c, col)
    const bays = Math.max(1, Math.floor(w / 2.65))
    for (let row = 0; row < Math.floor((h - 0.85) / 3); row++) {
      const y = row * 3 + 2.12
      part(0, y + 1.24, 0.08, w, 0.13, 0.21, night ? steel : cream)
      for (let i = 0; i < bays; i++) {
        const u = w * ((i + 0.5) / bays - 0.5)
        part(u, y, 0.07, 1.51, 1.94, 0.17, night ? ink : cream)
        part(u, y, 0.175, 1.21, 1.66, 0.095, night ? 0x0a1423 : 0x244359)
        if (night && rand() < 0.31)
          lamp(
            ...pos(u, y, 0.229),
            side ? 0.025 : 1.1,
            1.48,
            side ? 1.1 : 0.025,
            rand() < 0.5 ? 0xdf9450 : 0x5b99ac,
          )
        part(u, y + 0.41, 0.27, 1.28, 0.062, 0.056, color)
        part(u, y, 0.27, 0.06, 1.69, 0.059, color)
        part(u, y - 0.93, 0.21, 1.75, 0.16, 0.52, color)
        if (!night)
          for (let j of [-1, 1]) {
            part(u + j * 0.95, y, 0.14, 0.45, 1.72, 0.13, color)
            for (let k = -2; k <= 2; k++)
              part(u + j * 0.95, y + k * 0.281, 0.229, 0.43, 0.042, 0.045, ink)
          }
      }
    }
    part(0, h, 0.12, w + 0.22, 0.34, 0.5, color)
    part(0, h + 0.23, 0.12, w + 0.41, 0.13, 0.64, night ? ink : cream)
  }
  function kiosk(x, z, s, w, name, c) {
    block(x, 0, z, w, 2.98, 2.66, tint(wood, c))
    trim(x, 3.1, z, w + 0.36, 0.31, 3.08, ink)
    for (let j of [-1, 1]) {
      const p = z + j * 1.36
      trim(x, 1.76, p, w - 0.4, 1.34, 0.14, ink)
      fronts.push({ x, z: p + j * 0.087, w: w - 0.54, j, name })
      trim(x, 1.76, p + j * 0.093, 0.074, 1.21, 0.06, ink)
      label(
        x,
        2.75,
        p + j * 0.098,
        w - 0.3,
        0.54,
        name,
        night ? '#142439' : '#ffdfaa',
        night ? '#ffe392' : '#284548',
        j > 0 ? 0 : Math.PI,
      )
      trim(x, 1.11, p, w + 0.19, 0.088, 0.54, cream)
      if (night) lamp(x, 3.09, p + j * 0.21, w + 0.2, 0.066, 0.074, s > 0 ? cyan : amber, 2.9)
      else
        for (let i = 0; i < 10; i++)
          trim(
            x + w * ((i + 0.5) / 10 - 0.5),
            2.44,
            p + j * 0.43,
            w * 0.1,
            0.093,
            1.04,
            i % 2 ? cream : c,
          ).rotation.x = j * 0.25
    }
  }
  block(0, -0.28, 0, 44, 0.28, 58, night ? tint(gravel, 0x3b4253) : tile, false)
  for (const s of [-1, 1]) {
    for (let t of [-1, 1]) {
      const x = 18 * t,
        z = 12 * s,
        h = t * s > 0 ? 7.5 : 5.7
      block(x, 0, z, 5, h, 9, t * s > 0 ? brickwork : stucco)
      facade(15.5 * t, z, 9, h, t, true, t * s > 0 ? green : 0x3275ad)
      facade(x, 16.5 * s, 5, h, -s, false, steel)
      for (let j of [-1, 1])
        trim(x + 0.48 * j, h * 0.5 + 0.37, z + s * 4.86, 0.078, h + 0.74, 0.081, ochre)
      for (let j = 0.32; j < h + 0.7; j += 0.315) trim(x, j, z + 4.86 * s, 0.98, 0.064, 0.084, ochre)
      if (night) lamp(15.11 * t, h - 0.26, z, 0.13, 0.086, 8.54, s * t > 0 ? cyan : amber, 3.6)
    }
    if (night) {
      // Elevated commuter line. Frame the portals in front of the window sills.
      for (let z of [-10, 10]) {
        trim(s * 19.9, 9.77, z, 0.18, 3.46, 3.26, 0x030610)
        trim(s * 20.34, 11.52, z, 2.3, 0.32, 3.8, steel)
        for (const j of [-1, 1]) {
          trim(s * 20, 9.76, z + j * 1.6, 1.4, 3.42, 0.32, ink)
          lamp(s * 19.28, 10.73, z + j * 1.6, 0.06, 0.34, 0.12, amber, 0.96)
        }
        trim(0, 8.12, z + s * 1.04, 44, 0.48, 0.37, ink)
        trim(0, 8.4, z + s * 0.7, 44, 0.12, 0.09, steel)
        for (let x of [-12, 12]) {
          block(x, 0, z + s * 0.86, 0.55, 8, 0.47, steel)
          pipe([x, 6.5, z + s * 0.86], [x + 2 * s, 8, z + s * 0.86], 0.14, steel)
          lamp(x, 4.6, z + s * 0.86, 0.59, 0.17, 0.52, amber, 1.24)
        }
        if (s > 0) for (let x = -20; x < 21; x += 2) trim(x, 8.05, z, 0.21, 0.19, 2.53, steel)
      }
      block(0, 0, 28 * s, 44, 3, 1, brickwork, false)
      for (let i = -2; i <= 2; i++) {
        let x = i * 9,
          h = 11 + rand() * 19
        block(x, 0, 32 * s, 8.94, h, 6, i % 2 ? brickwork : stucco, false)
        facade(x, 29 * s, 8.94, h, s, false, steel)
        trim(x, h + 1.17, 32 * s, 5, 2.4, 3, ink)
        pipe([x, h, 32 * s], [x, h + 5, 32 * s], 0.068, steel)
        lamp(x, h + 5, 32 * s, 0.17, 0.17, 0.17, 0xff2422, 1.7)
      }
      for (let i = -3; i <= 3; i++) {
        const z = i * 8,
          h = 9 + rand() * 14
        block(24 * s, 0, z, 7, h, 8, i % 2 ? stucco : brickwork, false)
        facade(s * 20.5, z, 8, h, s, true, steel)
        if (i % 2 === 0) {
          for (let j = 0; j < 4; j++) {
            trim(20 * s, 3.8 + j * 2.5, z, 0.96, 0.15, 4.2, ink)
            trim(19.54 * s, 4.57 + j * 2.5, z, 0.07, 0.07, 4.22, steel)
            pipe([19.54 * s, 3.8 + j * 2.5, z - 2], [19.54 * s, 6.3 + j * 2.5, z + 2], 0.083, ink)
          }
        }
      }
      for (let i = -5; i <= 5; i++) {
        const x = s * (26 + rand() * 12),
          z = i * 13,
          h = 17 + rand() * 38
        trim(x, h * 0.5, z, 9, h, 11, ink)
        for (let j = 12; j < h; j += 3) lamp(x - s * 4.55, j, z, 0.04, 0.17, 8, 0x5995ac)
      }
      for (let x of [5.15 * s]) {
        trim(x, 0.012, 0, 0.12, 0.015, 55, ochre)
        trim(x * 1.07, 0.035, 0, 0.17, 0.07, 55, steel)
      }
      for (let i = 0; i < 8; i++) trim(-3.88 + i * 1.1, 0.012, 17.15 * s, 0.54, 0.013, 2.45, 0xc8c5b8)
      const poles = [-21, -6, 6, 21]
      for (const [i, z] of poles.entries()) {
        let x = s * 6.25
        block(x, 0, z, 0.17, 5.43, 0.17, ink)
        pipe([x, 4.8, z], [s * 4.82, 5.47, z], 0.045, steel)
        trim(5.42 * s, 5.5, z, 1.83, 0.084, 0.094, ink)
        trim(4.68 * s, 5.38, z, 0.81, 0.19, 0.41, steel)
        lamp(4.68 * s, 5.27, z, 0.68, 0.091, 0.34, 0xffd391, 4.57)
        if (i) wire([x, 5.42, poles[i - 1]], [x, 5.42, z], 0.56)
      }
      for (const x of [-20.45, 20.45]) {
        trim(x, 9.63, 4 * s, 0.14, 1.78, 0.14, ink)
        trim(x, 10.28, 3.52 * s, 0.16, 0.15, 1.2, ink)
      }
      wire([-20.45, 10.26, 4 * s], [20.45, 10.26, 3 * s], 2.5)
      wire([-20.45, 10.34, 4 * s], [20.45, 10.34, 4 * s], 2.3)
      // Staggered subway entrances, center ticket bridge and offset roof access.
      kiosk(8.96 * s, 15 * s, s, 4.8, s > 0 ? 'NIGHT MART' : 'CAFE 24', s > 0 ? green : red)
      kiosk(-11 * s, 4.4 * s, -s, 4.65, 'TICKETS', 0x445387)
      if (s > 0) gantry(0, 0, bridge.x * 2, bridge.y, bridge.z * 2, stucco)
      stairs(5 * s, 9.39 * s, 0, -s, 18, 3.6, steel)
      for (let j of [-1, 1]) {
        trim(j * 4.85, 5.19, 1.72 * s, 0.145, 3.22, 0.146, ink)
        trim(j * 3.76, 4.12, 1.85 * s, 2.63, 0.99, 0.089, ink)
      }
      overhead(0, 6.9, 1.67 * s, 11.54, 0.32, 0.85, steel)
      // The sign sits above the beam, clear of a jump across the deck.
      for (const x of [-1.92, 1.92]) trim(x, 7.24, s * 1.75, 0.14, 1.04, 0.27, ink)
      overhead(0, 7.55, s * 1.94, 5.18, 1.26, 0.18, ink)
      label(0, 7.55, 2.04 * s, 5.1, 1.18, 'CENTRAL', '#053c4e', '#96fffa', s > 0 ? 0 : Math.PI)
      lamp(0, 6.81, s * 2.13, 11.36, 0.108, 0.085, cyan, 4.1)
      lamp(0, 3.49, s * 1.95, 11.7, 0.069, 0.078, amber, 3.9)
      if (s > 0) for (let i = -2; i <= 2; i++) trim(i * 1.6, 6.78, 0, 0.13, 0.17, 3.33, steel)
      // Concrete planters, ticket barriers and freight
      for (let [x, z, w, d, h] of [
        [-2, 13, 3, 1.25, 1.2],
        [12, 21, 4, 1.41, 1.02],
        [-6, 18, 4, 0.88, 1.1],
        [13, 0, 2.3, 3, 1.2],
        [2, 4.3, 1, 2.4, 1.06],
        [-16, 20, 2, 2, 1.22],
      ]) {
        block(x * s, 0, z * s, w, h, d, concrete)
        trim(x * s, h - 0.21, z * s, w + 0.05, 0.17, d + 0.05, ochre)
        for (let j of [-1, 1])
          trim(x * s + j * w * 0.36, h * 0.5, z * s, 0.071, h + 0.05, d + 0.07, ink)
      }
      crate(-10 * s, 11 * s, 1.6, 2)
      crate(s * 3, 20 * s, 1.04, 1.85)
    } else portSide(s)
  }
  storefronts(root, fronts, night, cheap)
  // Dynamic details are separate from the map's static shadow pass.
  if (night) {
    train(root, updates)
    lightBatches(root, lit, glow)
    weather(root, cheap, updates, bridge)
  } else {
    const boats = coast(root, updates, cheap, trim, pipe, bake)
    seascape(root, updates, cheap, boats)
    updates.push(fabric.build())
  }
  return (t) => {
    for (let f of updates) f(t)
  }

  function portSide(s) {
    // Sandstone quay facing a sheltered channel, with a narrow raised arcade.
    for (let [x, z, w, d] of [
      [s * 20.79, 0, 0.64, 56],
      [0, 27.79 * s, 42, 0.64],
    ]) {
      block(x, 0, z, w, 0.85, d, stucco, false)
      trim(x, 0.9, z, w + 0.08, 0.15, d + 0.08, cream)
    }
    for (let j = -18; j <= 18; j += 4) trim(j, 1.02, s * 27.59, 0.42, 0.35, 0.68, green)
    for (let i = -2; i <= 2; i++) {
      let x = -s * (24 + rand() * 3),
        z = i * 11,
        h = 5 + rand() * 7
      block(x, 0, z, 6, h, 9, i % 2 ? stucco : brickwork, false)
      facade(x + s * 3, z, 9, h, -s, true, i % 2 ? green : 0x255788)
      trim(x, h + 0.4, z, 6.62, 0.68, 9.41, 0xad5030)
      trim(x, h + 1, z, 4.7, 0.6, 7.14, 0xb06138)
      trim(x, h + 1.5, z, 2.5, 0.43, 4.6, 0xc16b44)
    }
    // West and east overlooks are reached by long stairs parallel to the quay.
    gantry(10.5 * s, -2 * s, 5.5, 3, 9.6, stucco)
    stairs(10.5 * s, 8.61 * s, 0, -s, 14, 3, stucco)
    for (let i of [-1, 1]) {
      const x = (10.5 + 2.63 * i) * s
      for (let z = -6.7; z <= 2.6; z += 1.31) trim(x, 3.52, z * s, 0.1, 1.04, 0.1, green)
      for (let k of [0.18, 0.91]) trim(x, 3 + k, -2 * s, 0.12, 0.1, 9.6, green)
    }
    // Two vaulted alley mouths framing the central square.
    const az = s * 10.6,
      ax = -3.3 * s
    for (let t of [-1, 1]) {
      block(ax + t * 3.27, 0, az, 1.72, 5.85, 2.33, brickwork)
      trim(ax + t * 3.27, 2.48, az, 1.94, 0.29, 2.61, cream)
      trim(ax + t * 3.27, 0.26, az, 1.94, 0.52, 2.54, cream)
    }
    block(ax, 4.88, az, 4.82, 0.97, 2.33, brickwork)
    for (let i = 0; i < 21; i++) {
      const a = ((i + 0.5) * Math.PI) / 21
      const x = ax + 2.49 * Math.cos(a),
        y = 2.58 + 2.49 * Math.sin(a)
      trim(x, y, az, 0.54, 0.397, 2.49, i % 2 ? cream : 0xdba46c).rotation.z = a
      const u = ax + 2.38 * Math.cos(a),
        v = 2.58 + 2.38 * Math.sin(a)
      if (v < 4.9) block(u, v, az, 0.37, 4.94 - v, 2.32, stucco, false)
    }
    trim(ax, 5.96, az, 8.62, 0.3, 2.87, cream)
    trim(ax, 6.19, az, 8.84, 0.19, 2.92, 0xbe532a)
    label(
      ax,
      5.49,
      az + s * 1.194,
      3.38,
      0.52,
      'PORTO SOLE',
      '#174873',
      '#ffeac1',
      s > 0 ? 0 : Math.PI,
    )
    // Wires lined with fabric pennants.
    for (let j = 0; j < 2; j++) {
      const z = (12.62 + j * 6.29) * s,
        sag = 2.85
      wire([-19, 7.59, z], [19, 7.59, z + 1.93], sag)
      for (const side of [-1, 1]) {
        const p = side < 0 ? z : z + 1.93
        trim(side * 20.79, 4.32, p, 0.15, 6.88, 0.15, green)
        trim(side * 19.93, 7.59, p, 1.91, 0.14, 0.14, green)
        pipe([side * 20.79, 6.7, p], [side * 19.54, 7.59, p], 0.057, green)
      }
      for (let k = 0; k < 34; k++) {
        const t = (k + 0.5) / 34,
          x = -19 + t * 38,
          y = 7.59 - 4 * sag * t * (1 - t)
        const c = [red, cream, green, ochre, 0x3a6fa6][k % 5]
        fabric.pennant(x, y, z + 1.93 * t, c, (4 * sag * (2 * t - 1)) / 38, 1.93 / 38)
      }
    }
    kiosk(s * 9.4, s * 16.9, s, 4.53, 'MERCATO', red)
    kiosk(-14 * s, 4.21 * s, -s, 4.2, 'LIMONE', green)
    for (let [x, z] of [
      [-11, 19],
      [13.4, 11],
      [-6, 4],
      [4, 13],
      [16.2, 23.7],
    ]) {
      x *= s
      z *= s
      let h = 5.1 + rand() * 2.55
      block(x, 0, z, 1.31, 0.77, 1.31, brickwork)
      trim(x, 0.78, z, 1.41, 0.17, 1.41, cream)
      collider(x, 0, z, 0.35, h, 0.35)
      pipe([x, 0.7, z], [x + 0.26, h, z], 0.21, 0x63412e, 0.121)
      fabric.palm(x + 0.26, h, z, rand)
      for (let j = 0; j < 13; j++) {
        let u = j / 13
        pipe(
          [x + 0.26 * u, 0.7 + (h - 0.7) * u, z],
          [x + 0.26 * u, 0.77 + (h - 0.7) * u, z],
          0.224 - u * 0.071,
          0x856044,
          0.206 - u * 0.07,
        )
      }
    }
    for (let [u, v, h, w] of [
      [-3, 19, 1.15, 2.21],
      [13, 19, 1.7, 1.68],
      [3, 6, 1.4, 1.88],
      [-10, 13, 1.07, 1.77],
      [17, 2, 1.34, 2.41],
      [-4, 1, 1.16, 2.07],
    ])
      crate(u * s, v * s, h, w)
    block(3.3 * s, 0, -2.36 * s, 4.2, 1.18, 1.58, stucco)
    trim(3.3 * s, 1.18, -2.36 * s, 4.32, 0.12, 1.68, cream)
  }
}

export function lightBatches(root, lit, glow) {
  const o = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), lit.length)
  const matrix = new T.Matrix4()
  lit.forEach(([x, y, z, w, h, d, c], i) => {
    o.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z))
    o.setColorAt(i, new T.Color(c).multiplyScalar(2.7))
  })
  root.add(o)
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
   varying vec2 pos;varying vec3 hue;
   void main(){
     hue=instanceColor;pos=uv-.5;
     vec4 center=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
     center.xy+=pos*instanceMatrix[0][0];center.z+=.22;
     gl_Position=projectionMatrix*center;
   }`,
    fragmentShader: `
   varying vec2 pos;varying vec3 hue;
   void main(){
     float r=dot(pos,pos);
     float falloff=.28*exp(-22.*r)+.5*exp(-184.*r)+.13*exp(-43.*r-2100.*pos.y*pos.y);
     gl_FragColor=vec4(hue,falloff);
   }`,
  })
  const halos = new T.InstancedMesh(new T.PlaneGeometry(), m, glow.length)
  glow.forEach(([x, y, z, c, r], i) => {
    halos.setMatrixAt(i, matrix.makeScale(r, r, r).setPosition(x, y, z))
    halos.setColorAt(i, new T.Color(c))
  })
  root.add(halos)
}
// A single lit carriage skin, including the cab at the right of the atlas.
// Keep the windows luminous, with enough dark framing to survive bloom.
function carriage() {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 256
  const g = canvas.getContext('2d')
  function gradient(y, h, ...colors) {
    const ramp = g.createLinearGradient(0, y, 0, y + h)
    colors.forEach((c, i) => ramp.addColorStop(i / (colors.length - 1), c))
    return ramp
  }
  function rect(x, y, w, h, paint, r = 0) {
    g.fillStyle = paint
    if (!r || !g.roundRect) return g.fillRect(x, y, w, h)
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  rect(0, 0, 1280, 256, gradient(0, 256, '#142035', '#7394a2', '#475d73', '#8695a4', '#1a2d46'))
  rect(0, 20, 1280, 5, '#9cbcc8')
  rect(0, 33, 1280, 139, '#101a2c')
  rect(0, 168, 1280, 6, '#ffd294')
  rect(0, 174, 1280, 20, '#e55d24')
  for (let y = 201; y < 231; y += 8) rect(0, y, 1280, 3, '#253a50')
  rect(0, 235, 1280, 21, '#0f1826')
  for (const x of [14, 382, 521, 662, 1007]) {
    rect(x, 196, 2, 38, '#162338')
    rect(x + 2, 196, 2, 38, '#718594')
  }
  const warm = gradient(50, 109, '#d98d52', '#fff5c8', '#dda875', '#7c5242')
  const cool = gradient(50, 109, '#578b9b', '#d5fff5', '#73afb9', '#284555')
  function glass(x, w, tint) {
    rect(x - 6, 44, w + 12, 120, '#070f1d', 10)
    rect(x, 50, w, 108, tint, 6)
    rect(x + 3, 54, w - 6, 7, '#fff7dc')
    rect(x, 79, w, 4, '#202e42')
    rect(x + w * 0.65, 59, 4, 99, '#435461')
    for (let j = 5; j < w - 25; j += 38) rect(x + j, 128 + (j % 9), 30, 24, '#26374cc9', 6)
  }
  glass(36, 97, cool)
  glass(891, 97, cool)
  for (let i = 0; i < 3; i++) glass(309 + 140 * i, 126, i === 0 ? cool : warm)
  for (const x of [154, 734]) {
    rect(x, 28, 136, 205, '#142338', 5)
    for (const dx of [4, 70]) {
      rect(x + dx, 32, 62, 197, '#606f80')
      glass(x + dx + 9, 44, warm)
      rect(x + dx, 174, 62, 20, '#c64a24')
    }
    rect(x, 230, 136, 5, '#b2bec3')
  }
  for (let x = 40; x < 1000; x += 88) rect(x, 23, 61, 4, '#152940')
  rect(1030, 35, 244, 131, '#080f18')
  rect(1046, 52, 212, 92, gradient(52, 92, '#85a2a4', '#29445b', '#172039'), 10)
  rect(1147, 52, 10, 92, '#0f1826')
  rect(1092, 16, 120, 30, '#090f19')
  g.fillStyle = '#ffc565'
  g.font = 'bold 20px monospace'
  g.fillText('N2 CENTRAL', 1098, 39, 108)
  g.fillText('M', 933, 222)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // Round the sills and taper the nose without a high-poly bevel.
  const geometry = new T.BoxGeometry(1, 1, 1, 3, 7, 3)
  const { position: p, normal: n, uv } = geometry.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const edge = Math.abs(y) > 0.49
    const end = n.getX(i)
    const u = end ? 1152 - 242 * z * end : 512 + 1006 * x * n.getZ(i)
    uv.setXY(i, u / 1280, 0.5 + y * 0.98)
    p.setXYZ(i, x * (9.19 - 0.6 * Math.max(0, y + 0.1)), 0.24 + 2.22 * y, z * (edge ? 1.73 : 2.12))
  }
  return new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ map, color: new T.Color(1.25, 1.25, 1.25) }),
    3,
  )
}
function train(root, updates) {
  const body = new T.Group(),
    cars = carriage()
  root.add(body)
  body.add(cars)
  root.userData.train = body.position
  const parts = [],
    glow = []
  const shift = new T.Matrix4()
  for (let i = 0; i < 3; i++) {
    const x = i * 9.47
    cars.setMatrixAt(i, shift.makeTranslation(x, 0, 0))
    parts.push(
      [x, -0.97, 0, 8.9, 0.2, 1.74, 0x0c101d],
      [x, 1.39, 0, 6.8, 0.16, 1.47, 0x172132],
      [x, 1.48, 0, 3.8, 0.09, 1.22, 0x314056],
    )
    if (i < 2) parts.push([x + 4.735, 0, 0, 0.74, 1.9, 1.7, 0x080c14])
    for (const s of [-1, 1]) {
      parts.push([x + 2.9 * s, -1.11, 0, 1.91, 0.42, 1.64, 0x090f1a])
      for (const k of [-1, 1]) parts.push([x + 2.9 * s, -1.09, k * 0.832, 1.63, 0.16, 0.04, 0x263140])
    }
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? -4.6 : 23.54,
      c = s < 0 ? 0xfff1c2 : 0xff3023
    for (const j of [-1, 1]) {
      parts.push([x, -0.44, j * 0.68, 0.07, 0.15, 0.34, c])
      glow.push([x + s * 0.12, -0.44, j * 0.68, c, s < 0 ? 3.8 : 2.3])
    }
  }
  lightBatches(body, parts, glow)
  updates.push((t) => {
    const p = (t * 0.082) % 1
    body.position.set(43 - 105 * p, 9.78, Math.floor(t * 0.082) % 2 ? 10 : -10)
    // Once the last light clears the portal, both passes can skip the train.
    body.visible = body.position.x < 24.6 && body.position.x > -43.5
  })
}
// Render the mirror before the main view. Interrupting a multisampled
// color and depth pass for the reflection forces an expensive store and reload
// on tile-based GPUs. Keep Three's own reflected camera and oblique clipping.
// margin covers the maximum vertical distortion in the sampling shader.
export function mirrorPlane(root, w, d, y, textureWidth, textureHeight, margin) {
  const plane = new Reflector(new T.PlaneGeometry(w, d), {
    textureWidth,
    textureHeight,
    multisample: 0,
    clipBias: 0.001,
  })
  plane.rotation.x = -Math.PI / 2
  plane.position.y = y
  const target = plane.getRenderTarget()
  target.texture.type = T.UnsignedByteType
  plane.userData.target = target
  const reflect = plane.onBeforeRender.bind(plane)
  plane.onBeforeRender = () => {}
  root.userData.reflect = (renderer, scene, camera, skip = false) => {
    if (skip) return
    camera.updateMatrixWorld()
    plane.updateWorldMatrix(true, false)
    // The mirror flips X, so its vertical texture coordinate still
    // matches the screen. Only rays below the horizon can reach water.
    // Use the higher of the left/right horizon points to allow for roll.
    const m = camera.matrixWorld.elements
    const p = camera.projectionMatrix.elements
    const top =
      m[5] > 0.001 && camera.isPerspectiveCamera
        ? ((m[9] + (Math.abs(m[1]) - m[1] * p[8]) / p[0]) * p[5]) / m[5] - p[9]
        : 1
    if (top < -1.002) return
    const rows = Math.ceil((0.5 + 0.5 * top + margin) * textureHeight) + 1
    target.scissorTest = rows < textureHeight
    target.scissor.set(0, 0, textureWidth, Math.min(rows, textureHeight))
    reflect(renderer, scene, camera)
  }
  root.add(plane)
  return plane
}
function weather(root, cheap, updates, bridge) {
  const mirror = mirrorPlane(root, 44, 58, 0.009, cheap ? 256 : 576, cheap ? 144 : 324, 0.1)
  const mat = mirror.material
  mat.transparent = true
  mat.depthWrite = false
  root.userData.sheltered = (p) => p.y < bridge.y && Math.abs(p.x) < bridge.x && Math.abs(p.z) < bridge.z
  mat.uniforms.roof = { value: bridge }
  mat.uniforms.train = { value: root.userData.train }
  mat.uniforms.grit = { value: noiseTexture() }
  mat.uniforms.clock = { value: 0 }
  if (!cheap) scatter(root, mat.uniforms.clock, mirror)
  mat.vertexShader =
    'varying vec2 asphalt;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { asphalt=position.xy;')
  mat.fragmentShader = `
   varying vec4 vUv;
   varying vec2 asphalt;
   uniform sampler2D tDiffuse,grit;
   uniform vec3 roof,train;
   uniform float clock;
   vec2 splashes(vec2 pt){
     vec2 id=floor(pt);
     vec3 seed=fract(vec3(id.xyx)*vec3(.1031,.11369,.13787));
     seed+=dot(seed,seed.yzx+19.19);
     seed=fract((seed.xxy+seed.yzz)*seed.zyx);
     vec2 v=fract(pt)-(.35+.3*seed.xy);
     float age=fract(clock*(.73+seed.x*.63)+seed.z);
     float r=length(v),edge=r-age*.36;
     float attenuation=1.-smoothstep(.1,.56,age);
     float wave=sin(edge*118.)*exp(-abs(edge)*38.);
     return v/max(r,.01)*wave*attenuation;
   }
   void main(){
     vec4 n=texture2D(grit,asphalt*.118);
     vec4 fine=texture2D(grit,asphalt*.67);
     vec2 edge=abs(asphalt)-roof.xz;
     float openSky=smoothstep(-.24,.14,max(edge.x,edge.y));
     // Standing rainwater puddles vs damp micro-rough asphalt.
     float wetness=n.r+.22*fine.r;
     float carried=mix(.35,1.,smoothstep(-1.3,.18,max(edge.x,edge.y)));
     float wet=smoothstep(.44,.70,wetness)*carried;
     float puddle=smoothstep(.57,.73,wetness)*openSky;
     vec3 worldPt=vec3(asphalt.x,.009,-asphalt.y);
     vec3 eye=normalize(cameraPosition-worldPt);
     float dist=length(cameraPosition-worldPt);
     float distAtten=1./(1.+dist*.045);
     float fresnel=.12+.88*pow(1.-max(eye.y,0.),3.6);
     vec2 ripple=texture2D(grit,asphalt*.31+vec2(.024,-.037)*clock).ba-.5;
     vec2 bend=(.46*ripple+.54*(fine.ba-.5)+.38*(n.ba-.5))*(.032-.024*puddle)*distAtten;
     float local=1.-smoothstep(.028,.21,length(fwidth(asphalt)));
     vec2 impact=vec2(0.);
     if(local>.001 && openSky>0.){
       impact=openSky*(splashes(asphalt*1.64)+splashes(asphalt*2.71+vec2(.15,.71)));
       bend+=impact*local*.019*(.38+.62*wet);
     }
     vec2 baseUV=clamp(vUv.xy/vUv.w+bend,.002,.998);
     float spread=mix(.009,.0018,puddle)*distAtten;
     vec3 col=texture2D(tDiffuse,baseUV).rgb*.36;
     col+=texture2D(tDiffuse,clamp(baseUV+vec2(spread,0.),.002,.998)).rgb*.16;
     col+=texture2D(tDiffuse,clamp(baseUV-vec2(spread,0.),.002,.998)).rgb*.16;
     col+=texture2D(tDiffuse,clamp(baseUV+vec2(0.,spread*1.4),.002,.998)).rgb*.16;
     col+=texture2D(tDiffuse,clamp(baseUV-vec2(0.,spread*1.4),.002,.998)).rgb*.16;
     // Crisp puddle specular sparkle from neon & amber streetlamps
     float glint=pow(max(0.,1.-length(bend*38.)),6.)*puddle*fresnel;
     // The cab lights reach the street just ahead of the leading car.
     vec2 beam=vec2(asphalt.x-train.x+8.,-asphalt.y-train.z)*vec2(.24,.33);
     float pool=openSky*max(0.,1.-.35*dot(beam,beam));
     vec3 light=vec3(.31,.20,.085)*pool*pool;
     vec3 refl=col*(.62+.72*fresnel)*(1.+glint*.25);
     float alpha=clamp((.12+.44*wet+.28*puddle)*(.55+.62*fresnel),.08,.86);
     gl_FragColor=vec4(refl+light+local*abs(impact.y)*vec3(.12,.21,.29)*(.5+.5*puddle),alpha);
     #include <colorspace_fragment>
   }`
  const count = cheap ? 630 : 2000
  const p = [],
    g = new T.BufferGeometry()
  for (let i = 0; i < count; i++) {
    let x = Math.random() * 44 - 22,
      y = Math.random() * 16,
      z = Math.random() * 58 - 29
    p.push(x, y, z, x, y, z)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const rain = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: { clock: mat.uniforms.clock, roof: mat.uniforms.roof },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;uniform vec3 roof;varying float a;
    void main(){float f=mod(float(gl_VertexID),2.);vec3 pt=position;
    pt.y=mod(pt.y-clock*(11.+fract(pt.x)*3.),16.);
    pt.x+=.16*pt.y;pt.xy+=vec2(.043,.28)*f;
    vec4 v=modelViewMatrix*vec4(pt,1.);
    a=(1.-f)*.36*(1.-smoothstep(3.,24.,-v.z))*smoothstep(.15,1.,-v.z);
    if(pt.y<roof.y && all(lessThan(abs(pt.xz),roof.xz))) a=0.;
    gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float a;void main(){gl_FragColor=vec4(.64,.79,1.,a);}`,
    }),
  )
  rain.frustumCulled = false
  root.add(rain)
  updates.push((t) => {
    mat.uniforms.clock.value = t
  })
}
function seascape(root, updates, cheap, boats) {
  // Reflect the harbour in a second, smaller view. The Fresnel term
  // transitions from transparent teal shallows to reflected sky at grazing angles.
  const water = mirrorPlane(root, 225, 225, -1.37, cheap ? 192 : 512, cheap ? 108 : 288, 0.18)
  const sea = water.material
  sea.uniforms.clock = { value: 0 }
  sea.uniforms.boats = { value: boats }
  sea.uniforms.mooring = { value: root.userData.buoys[0] }
  sea.uniforms.foam = { value: noiseTexture() }
  sea.vertexShader =
    'varying vec3 point;\n' +
    sea.vertexShader.replace(
      'void main() {',
      'void main() { point=(modelMatrix*vec4(position,1.)).xyz;',
    )
  sea.fragmentShader = `
    varying vec4 vUv;varying vec3 point;
    uniform sampler2D foam,tDiffuse;uniform float clock;
    uniform vec3 mooring;
    uniform vec4 boats[${boats.length}];
    void main(){
      vec2 uv=point.xz;
      vec4 a=texture2D(foam,uv*vec2(.032,.14)+clock*vec2(.017,-.055));
      vec4 b=texture2D(foam,uv.yx*vec2(.056,.19)-clock*vec2(.017,.036));
      vec4 c=texture2D(foam,uv*vec2(.12,.35)-clock*.036);
      // A broad swell carries the short chop, broken by the lee of each hull.
      float tide=uv.y*1.37+.38*sin(uv.x*.72+clock*.53)+a.r*1.16+clock*1.73;
      vec2 ripple=a.ba+b.ab+.46*c.ba-1.23;
      float hull=length(uv-sign(uv.y)*mooring.xz)-.82;
      for(int i=0;i<${boats.length};i++){
        vec4 boat=boats[i];
        float co=boat.z,si=boat.w;
        vec2 delta=mat2(co,si,-si,co)*(uv-boat.xy);
        hull=min(hull,length(delta*vec2(.23,1.))-.72);
      }
      float wake=(1.-smoothstep(.0,1.02,hull))*sin(hull*16.-clock*4.6+2.8*b.r);
      vec3 V=normalize(cameraPosition-point);
      vec3 N=normalize(vec3(ripple.x*.31,1.,ripple.y*.46+.082*cos(tide)+wake*.13));
      vec2 p=vUv.xy/vUv.w+vec2(.106,.175)*N.xz;
      vec3 reflection=texture2D(tDiffuse,clamp(p,.001,.999)).rgb;
      float fresnel=.115+.84*pow(1.-max(0.,dot(V,N)),4.);
      vec3 water=mix(vec3(.003,.071,.107),vec3(.019,.41,.43),smoothstep(.18,.87,.56*a.r+.44*b.r));
      vec2 shore=vec2(uv.x+10.*sign(uv.y),abs(uv.y)-44.);
      float d=length(shore*vec2(.73,1.))-7.55+1.47*(a.r-.54)+.62*(b.r-.52);
      float beach=1.-smoothstep(.24,3.24,d);
      float breaker=.5+.5*cos(d*4.+3.18*clock+5.6*b.r+4.*c.r);
      float crest=.38+.19*sin(tide)+.43*a.r+.13*c.r;
      float lace=smoothstep(.42,.81,c.r+.3*a.r+.15*c.g);
      float foaminess=lace*max(.46*smoothstep(.88,1.03,crest),
        max(.67*beach*smoothstep(.39,1.,breaker),.57*max(0.,wake)));
      vec3 sun=normalize(vec3(-28.,37.,-17.));
      float glint=pow(max(0.,dot(reflect(-V,N),sun)),144.);
      vec3 color=mix(water,reflection,fresnel);
      color*=.38+.62*smoothstep(-.19,.66,hull);
      color*=1.-beach*.23;
      color+=vec3(.73,.88,.87)*foaminess+vec3(6.,5.2,3.2)*glint;
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  updates.push((t) => {
    sea.uniforms.clock.value = t
  })
}
