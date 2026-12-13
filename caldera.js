import { valley } from './valley.js'
import { stationArt } from './thermal.js'
import * as T from 'three'
import { box, mesh, group } from './world.js'
import { lightBatches } from './districts.js'

const sides = [-1, 1]
const ink = 0x1b313b,
  steel = 0x486370,
  pearl = 0xd9e4df,
  orange = 0xf77627,
  safety = 0xffb532,
  sea = 0x008696
const deck = 3.6
// Caldera. Two opposing sets of stairs feed the service galleries.
// The ground floor goes under all three sections of the steel span.
export function caldera({
  root,
  solid,
  bake,
  block,
  trim,
  overhead,
  wire,
  pipe,
  sign,
  collider,
  cheap,
  concrete,
  steelTex,
  gravel,
  rand,
}) {
  const tint = (base, color, gain = 1.25) => {
    const m = base.clone()
    m.color.set(color).multiplyScalar(gain)
    return m
  }
  const ash = tint(concrete, 0xc1ced0),
    porcelain = tint(concrete, 0xe6eee8, 1.7),
    coolant = tint(concrete, sea, 1.48),
    metal = tint(steelTex, steel, 1.42)
  const lit = [],
    glow = []
  function light(x, y, z, w, h, d, c, r) {
    lit.push([x, y, z, w, h, d, c])
    if (r) glow.push([x, y, z, c, r])
  }
  block(0, -0.32, 0, 44, 0.32, 58, ash, false)
  // The color on each control cabin also appears on the opposite
  // stair landing, so both entrances are recognizable from the bridge.
  const draw = stationArt(solid)
  const turn = (s) => (s === 1 ? 0 : Math.PI)
  const ice = 0x72eeff,
    honey = 0xff9c26
  function cabin(s) {
    const x = 1.4 * s,
      z = 9 * s,
      id = s > 0 ? 0 : 1,
      accent = id ? sea : orange
    block(x, 0, z, 6.8, 3.24, 3.4, coolant)
    for (const [y, w, d, h, c] of [
      [0.13, 6.95, 3.52, 0.26, ink],
      [0.32, 6.94, 3.51, 0.12, pearl],
      [1.42, 6.89, 3.48, 0.16, accent],
      [2.91, 6.95, 3.55, 0.14, ink],
      [3.13, 7.1, 3.67, 0.36, pearl],
      [3.29, 7.22, 3.76, 0.094, steel],
    ])
      trim(x, y, z, w, h, d, c)
    for (const u of sides) {
      const face = z + 1.713 * u
      const back = u !== s
      const mid = x + 0.81 * u
      const bay = x - 2.36 * u
      const a = turn(u)
      trim(mid, 1.995, face, 4.74, 1.89, 0.118, ink)
      draw(back ? 'glass' : 'station', mid, 2.01, face + 0.068 * u, 4.56, 1.67, a, back ? 2.08 : 1.52)
      trim(mid, 1.047, face, 4.86, 0.092, 0.204, pearl)
      trim(mid, 2.946, face + 0.054 * u, 4.86, 0.147, 0.23, ink)
      light(mid, 2.903, face + 0.173 * u, 4.01, 0.057, 0.047, back ? ice : honey, 1.1)
      const w = back ? 1.26 : 1.405,
        h = back ? 2.58 : 2.18
      trim(bay, 1.548, face, w + 0.28, 2.53, 0.078, ink)
      draw(back ? 'door' : 'bay' + id, bay, 1.555, face + 0.047 * u, w, h, a, 1.64)
      draw('hazard', mid + 1.225 * u, 0.671, face + 0.01 * u, 1.747, 0.232, a, 1.46)
      for (const t of sides) {
        const edge = x + 3.315 * t
        trim(edge, 1.58, face, 0.24, 2.54, 0.196, pearl)
        trim(edge, 1.61, face + 0.104 * u, 0.092, 2.23, 0.058, steel)
        trim(edge, 0.516, face + 0.1 * u, 0.254, 0.31, 0.158, accent)
        trim(edge, 2.66, face + 0.1 * u, 0.254, 0.31, 0.158, accent)
      }
      for (const dx of [-1.78, -0.78])
        draw('vent', mid + u * dx, 0.695, face + 0.01 * u, 0.921, 0.515, a)
      const end = x + 3.421 * u,
        angle = Math.PI * u * 0.5
      trim(end, 1.548, z, 0.11, 2.48, 2.74, steel)
      draw('meter', end + 0.071 * u, 1.627, z + u * 0.55, 1.53, 2.13, angle, 2.15)
      draw('gauge', end + 0.071 * u, 2.227, z - u * 0.801, 0.804, 0.804, angle, 1.34)
      draw('vent', end + 0.071 * u, 0.809, z - u * 0.801, 0.812, 0.608, angle)
      trim(end + 0.041 * u, 1.73, z - 0.804 * u, 0.14, 0.14, 0.811, ink)
      light(end + 0.12 * u, 1.73, z - 0.804 * u, 0.05, 0.043, 0.616, ice, 1.49)
    }
    for (let i = 0; i < 4; i++) {
      const px = x + 1.66 - i * 1.113
      trim(px, 3.416, z, 1.017, 0.14, 2.23, steel)
      for (let j = 0; j < 6; j++) trim(px, 3.532, z + 0.83 - 0.34 * j, 0.85, 0.12, 0.14, ink)
    }
  }
  function circuit(s) {
    const x = 4.63 * s,
      z = -0.88 * s
    block(x, deck, z, 1.98, 9.14, 1.77, ink)
    for (const [y, w, h, d, c] of [
      [3.905, 2.07, 0.61, 1.853, steel],
      [4.217, 2.105, 0.137, 1.93, safety],
      [4.75, 2, 0.34, 1.785, pearl],
      [6.537, 2.09, 0.247, 1.85, steel],
      [9.467, 2.08, 0.35, 1.85, steel],
      [9.806, 2.18, 0.35, 1.96, safety],
      [11.361, 1.67, 2.119, 3.23, ink],
      [10.372, 1.82, 0.387, 3.27, steel],
    ])
      trim(x, y, y > 10 ? 0 : z, w, h, d, c)
    for (const u of sides) {
      const face = z + u * 0.917
      const a = turn(u)
      for (const t of sides) {
        trim(x + 0.836 * t, 6.917, face, 0.18, 5.22, 0.16, sea)
        pipe(
          [x + 0.554 * t, 6.66, face],
          [x + 0.554 * t, 9.36, face],
          0.127,
          t < 0 ? orange : steel,
          0.127,
          8,
        )
        for (const y of [6.755, 8.595, 9.197]) trim(x + 0.554 * t, y, face, 0.33, 0.127, 0.294, pearl)
      }
      trim(x, 7.97, face, 0.45, 2.19, 0.26, steel)
      light(x, 7.97, face + u * 0.14, 0.075, 1.94, 0.047, ice, 1.69)
      trim(x, 5.428, face, 1.458, 2.009, 0.097, steel)
      draw('bay' + (s > 0 ? 0 : 1), x, 5.428, face + 0.065 * u, 1.243, 1.771, a, 1.53)
      const side = x + 1.007 * u
      trim(side, 6.92, z, 0.074, 5.22, 1.256, coolant)
      draw('meter', side + 0.051 * u, 5.224, z, 1.148, 1.583, (Math.PI * u) / 2, 1.86)
      for (let i = 0; i < 6; i++) trim(side + 0.02 * u, 7.18 + i * 0.353, z, 0.122, 0.122, 0.91, pearl)
    }
    // At ground level the turbine rests on heat exchangers.
    const px = 5.23 * s
    block(px, 0, 0, 3.08, deck - 0.43, 4.4, coolant)
    trim(px, 0.321, 0, 3.171, 0.64, 4.51, ink)
    trim(px, 0.65, 0, 3.214, 0.108, 4.54, orange)
    for (const u of sides) {
      const a = turn(u),
        face = u * 2.218
      trim(px, 1.907, face, 2.72, 2.18, 0.071, ink)
      draw('vent', px, 1.82, face + 0.056 * u, 2.51, 1.574, a)
      light(px, 2.84, face + 0.096 * u, 2.47, 0.126, 0.04, honey, 1.42)
      const end = px + 1.558 * u
      for (const dz of [-1.132, 0.035, 1.202]) {
        pipe([end, 0.49, dz], [end, 3.17, dz], 0.211, dz < 1 ? steel : orange, 0.211, 9)
        for (const y of [1.219, 2.329]) trim(end, y, dz, 0.481, 0.173, 0.53, pearl)
      }
    }
  }
  function gantry() {
    // An open web truss carries the crane above the impeller.
    for (const s of sides) {
      const z = s * 1.16
      for (const y of [15.9, 17.23]) {
        trim(0, y, z, 44, 0.29, 0.32, steel)
        trim(0, y + 0.155, z, 44, 0.062, 0.379, safety)
      }
      for (let i = -10; i <= 10; i++) {
        trim(i * 2, 16.557, z, 0.17, 1.287, 0.162, ink)
        trim(i * 2 + 1, 16.566, z, 2.34, 0.095, 0.13, pearl).rotation.z = (i % 2 ? 1 : -1) * 0.57
      }
      if (s > 0)
        for (let i = -4; i <= 4; i++) {
          trim(i * 5, 15.997, 0, 0.18, 0.381, 2.51, ink)
        }
      for (const x of [-21.17, 21.17]) {
        trim(x, 10.396, z, 0.721, 11.45, 0.673, steel)
        trim(x, 15, z, 0.864, 1.38, 0.92, orange)
        pipe([x, 11.67, z], [x * 0.8, 15.976, z], 0.192, steel)
      }
    }
    const trolley = -10.63
    trim(trolley, 15.626, 0, 3.38, 1.116, 3.13, orange)
    // The fixed pulley pivots above two cables; shorten both together,
    // keeping the hook in its own rigid, freely hanging assembly.
    const swivel = group(root)
    const lines = group(swivel)
    const load = group(swivel)
    for (const s of sides) {
      draw('hazard', trolley, 15.596, 1.575 * s, 2.83, 0.521, turn(s))
      box(lines, s * 0.484, -0.5, 0, 0.079, 1, 0.079, ink)
    }
    box(load, 0, 0, 0, 1.341, 0.72, 0.81, ink)
    for (const s of sides) {
      box(load, 0, 0, s * 0.408, 1.181, 0.45, 0.037, safety)
      for (let j = -1; j <= 1; j++)
        box(load, 0.307 * j, 0, s * 0.43, 0.144, 0.45, 0.023, ink).rotation.z = 0.27
    }
    box(load, 0, -0.59, 0, 0.52, 0.54, 0.48, steel)
    const hook = mesh(
      new T.TorusGeometry(0.539, 0.136, 6, 15, 4.81),
      new T.MeshStandardMaterial({ color: safety }),
      load,
      0.296,
      -1.179,
      0,
    )
    hook.rotation.z = 2.116
    bake(lines, false)
    bake(load, false)
    swivel.position.set(trolley, 15.381, 0)
    return (time) => {
      const cycle = (time + 11.7) / 17.4,
        step = Math.floor(cycle)
      const u = Math.min(1, (cycle - step) * 11.8)
      const lift = 0.5 - 0.5 * Math.cos(u * Math.PI)
      const length = 4.41 - 1.68 * (step % 2 ? lift : 1 - lift)
      lines.scale.y = length
      load.position.y = -length
      swivel.rotation.z = 0.048 * Math.sin(time * 1.67) * Math.exp(-2.6 * (cycle - step))
      load.rotation.y = 0.116 * Math.sin(time * 0.89)
      root.userData.hoist = step
    }
  }

  function steps(x, s) {
    for (let i = 0; i < 16; i++) {
      const z = (17.2 - (i + 0.5) * 0.45) * s
      const y = (deck * (i + 1)) / 16
      block(x, 0, z, 3.8, y, 0.45, metal)
      trim(x, y - 0.023, z + 0.231 * s, 3.8, 0.07, 0.022, ink)
      trim(x, y - 0.01, z + 0.236 * s, 3.63, 0.035, 0.026, safety)
    }
    for (const t of sides) {
      const edge = x + t * 1.81
      trim(edge, 1.885, 13.6 * s, 0.15, 0.19, 8.05, ink).rotateX(s * Math.atan(0.5))
      trim(edge, 1.998, 13.6 * s, 0.125, 0.047, 8.05, safety).rotateX(s * Math.atan(0.5))

      const angle = s * Math.atan(0.5)
      const top = edge + t * 0.042
      for (let i = 0; i <= 4; i++)
        trim(top, 0.635 + i * 0.88, s * (16.945 - 1.756 * i), 0.078, 0.943, 0.097, ink)
      trim(top, 2.796, s * 13.47, 0.094, 0.094, 7.962, safety).rotateX(angle)
      trim(top, 2.39, s * 13.47, 0.061, 0.057, 7.897, pearl).rotateX(angle)
      const side = edge + t * 0.104
      trim(side, 0.194, 13.41 * s, 0.098, 0.372, 6.711, ink)
      trim(side, 0.397, 13.41 * s, 0.08, 0.063, 6.38, orange)
      trim(side, 1.31, 11.88 * s, 0.064, 0.164, 4.12, steel).rotateX(-angle)
      for (let i = 0; i < 4; i++) {
        const h = 2.822 - 0.672 * i
        trim(side, h * 0.5, (10.324 + 1.344 * i) * s, 0.09, h, 0.129, steel)
      }
      draw('hazard', side + t * 0.052, 1.015, 11.024 * s, 1.086, 0.326, (t * Math.PI) / 2)
    }
  }
  // A small utility room, lit switches and enamel maintenance boxes.
  function switchgear(x, z, y, w, h, d, c) {
    block(x, y, z, w, h, d, c)
    const tall = h > 1.46
    const edge = tall ? pearl : steel
    for (const u of sides) {
      const t = y + h * 0.5,
        face = z + u * (d * 0.5 + 0.023),
        angle = turn(u)
      for (const v of sides) {
        const end = x + v * (w * 0.5 - 0.134)
        trim(end, t, face, 0.188, h - 0.086, 0.104, ink)
        trim(end, t, face + 0.048 * u, 0.066, h * 0.65, 0.043, pearl)
        trim(end, t + h * 0.224, face + 0.078 * u, 0.16, 0.183, 0.045, safety)
        trim(end, t - h * 0.277, face + 0.078 * u, 0.16, 0.145, 0.045, safety)
      }
      trim(x, t, face, w - 0.554, h * 0.768, 0.053, steel)
      const faceID = tall ? 'meter' : 'vent'
      const bw = tall ? (w - 0.791) * 0.55 : w - 0.735
      const px = tall ? x - 0.269 * u : x
      draw(faceID, px, t, face + 0.036 * u, bw, h * 0.625, angle, tall ? 2.1 : 1)
      if (tall) {
        const shift = px + u * (bw * 0.5 + 0.317)
        for (let j = 0; j < 4; j++)
          trim(shift, y + h * 0.32 + j * 0.213, face + 0.047 * u, 0.29, 0.11, 0.06, j ? ink : orange)
        light(shift, y + h * 0.69, face + 0.089 * u, 0.263, 0.067, 0.021, ice, 0.69)
      }
      const cap = x + u * (w * 0.5 + 0.038)
      const side = (u * Math.PI) / 2
      draw('hazard', cap, t - 0.142, z, d * 0.76, 0.213, side)
      trim(cap, t + 0.176, z, 0.057, 0.149, d * 0.49, ink)
      for (const v of sides) trim(cap, t + 0.031, z + v * d * 0.372, 0.071, h * 0.714, 0.089, edge)
    }
    trim(x, y + 0.103, z, w + 0.101, 0.206, d + 0.101, ink)
    trim(x, y + h - 0.086, z, w + 0.149, 0.172, d + 0.132, edge)
    trim(x, y + h - 0.088, z, w + 0.173, 0.039, d + 0.151, c === ink ? orange : ink)
    for (const u of sides) trim(x + u * (w / 2 - 0.19), y + h + 0.031, z, 0.204, 0.076, d + 0.153, ink)
  }
  function control(s) {
    const x = 10.71 * s,
      z = 6.19 * s
    block(x, 0, z, 5.42, deck - 0.43, 3.89, porcelain)
    trim(x, 0.31, z, 5.5, 0.62, 3.96, coolant)
    trim(x, 0.676, z, 5.537, 0.124, 4.035, orange)
    for (const u of sides) {
      const face = z + 1.959 * u
      trim(x, 1.998, face, 5.233, 2.071, 0.122, steel)
      draw('glass', x, 2.008, face + 0.07 * u, 5, 1.868, turn(u), 2.49)
      light(x, 2.989, face + 0.074 * u, 3.466, 0.107, 0.07, ice, 1.32)
      const side = x + 2.727 * u,
        a = (u * Math.PI) / 2
      draw('door', side, 1.39, z - 0.624 * u, 1.347, 2.78, a)
      draw('vent', side, 1.559, z + 0.859 * u, 1.285, 0.792, a)
      light(side, 2.53, z + 0.859 * u, 0.1, 0.079, 1.268, honey, 1.493)
    }
    const px = 12 * s,
      pz = -4.85 * s
    block(px, 0, pz, 4.86, deck - 0.43, 2.16, steel)
    const cx = 8.91 * s,
      cz = 4.5 * s
    block(cx, deck, cz, 2.69, 2.76, 2.1, coolant)
    trim(cx, deck + 0.116, cz, 2.79, 0.23, 2.192, ink)
    trim(cx, deck + 2.746, cz, 2.843, 0.227, 2.278, pearl)
    for (const u of sides) {
      const face = pz + 1.101 * u
      for (const v of [-1, 0, 1]) {
        const center = px + 1.536 * v
        trim(center, 1.593, face, 1.399, 2.953, 0.095, ink)
        draw(
          v ? 'vent' : 'meter',
          center,
          1.819,
          face + u * 0.056,
          1.279,
          v ? 0.833 : 1.962,
          turn(u),
          v ? 1.06 : 2.365,
        )
        if (v) {
          draw('vent', center, 0.852, face + u * 0.056, 1.279, 0.833, turn(u))
          draw('hazard', center, 2.638, face + u * 0.056, 1.04, 0.274, turn(u))
        }
      }
      const end = px + 2.485 * u,
        side = (u * Math.PI) / 2
      trim(end, 1.676, pz, 0.181, 2.918, 1.767, sea)
      draw('bay' + (s < 0 ? 0 : 1), end + u * 0.097, 1.71, pz, 1.579, 2.305, side, 1.34)
      const front = cz + 1.092 * u
      trim(cx, 5.04, front, 2.51, 2.028, 0.109, steel)
      draw(
        u === s ? 'bay' + (s < 0 ? 0 : 1) : 'gauge',
        cx,
        5.04,
        front + 0.066 * u,
        1.532,
        1.807,
        turn(u),
        1.463,
      )
      draw('vent', cx + 1.377 * u, 4.804, cz, 1.705, 1.013, side)
      light(cx + 1.381 * u, 5.807, cz, 0.072, 0.091, 1.111, honey, 1.3)
    }
    switchgear(13.65 * s, -0.5 * s, deck, 1.6, 1.12, 3.1, ink)
    switchgear(11.34 * s, -5.5 * s, deck, 2.15, 1.91, 1.52, steel)
  }
  function guard(x, z, w, across = false) {
    for (const [h, r, c] of [
      [0.08, 0.158, ink],
      [0.558, 0.044, steel],
      [0.973, 0.082, safety],
    ])
      trim(x, deck + h, z, across ? w : 0.077, r, across ? 0.077 : w, c)
    const n = Math.ceil(w / 2.11)
    for (let j = 0; j <= n; j++) {
      const offset = (j / n - 0.5) * w
      trim(x + (across ? offset : 0), deck + 0.548, z + (across ? 0 : offset), 0.09, 0.849, 0.09, steel)
    }
  }
  function landings(s) {
    guard(s * 12.893, 9.91 * s, 2.967, true)
    guard(s * 14.404, 6.724 * s, 6.441)
    guard(s * 14.404, -6.532 * s, 6.705)
    guard(s * 7.596, -4.64 * s, 4.64)
    guard(s * 7.596, 7.74 * s, 3.991)
    guard(s * 9.043, -9.901 * s, 2.964, true)
    guard(s * 5.488, s * 2.137, 3.993, true)
    guard(-s * 2.897, s * 2.137, 2.873, true)
    for (const z of [-7, -2, 2, 7]) {
      const dz = z * s
      trim(s * 11, 3.14, dz, 6.969, 0.14, 0.175, ink)
      light(s * 11, 3.083, dz, 3.116, 0.142, 0.127, ice, 1.48)
    }
    for (const x of [-2.71, 0, 2.71]) {
      trim(x, 3.141, s * 1.96, 2.64, 0.211, 0.437, ink)
      light(x, 3.068, s * 1.96, 2.274, 0.086, 0.197, x === 0 ? ice : honey, 1.442)
    }
  }
  function platform(x, z, w, d) {
    block(x, deck - 0.43, z, w, 0.43, d, metal)
    trim(x, deck - 0.28, z, w + 0.067, 0.22, d + 0.067, ink)
    trim(x, deck - 0.112, z, w + 0.085, 0.087, d + 0.085, safety)
    for (const s of sides) {
      trim(x + s * (w * 0.5 - 0.17), deck + 0.009, z, 0.103, 0.018, d, pearl)
      trim(x, deck + 0.01, z + s * (d * 0.5 - 0.17), w, 0.019, 0.103, pearl)
    }
  }
  // Steam accumulators inside rectangular service cages. The cages
  // protect the curved vessels and give their corners a clear silhouette.
  function accumulator(x, z, w, h) {
    const half = w / 2,
      r = half - 0.188
    const drum = (low, high, base, tip, c) =>
      pipe([x, low, z], [x, high, z], base, c, tip, cheap ? 10 : 16)
    drum(0.155, h - 0.149, r, r, pearl)
    drum(0.066, 0.338, r + 0.036, r + 0.036, steel)
    drum(h - 0.467, h - 0.262, r + 0.029, r + 0.029, orange)
    drum(h - 0.26, h - 0.148, r + 0.063, r + 0.063, steel)
    drum(h - 0.146, h - 0.122, r, r - 0.289, sea)
    drum(0.788, 1.156, r + 0.026, r + 0.026, sea)
    if (!cheap)
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) * Math.PI) / 2,
          px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r
        pipe([px, 0.208, pz], [px, h - 0.222, pz], 0.061, steel, 0.061, 6)
      }
    for (const u of sides) {
      const edge = u * (half - 0.084)
      for (const y of [0.107, h - 0.108]) {
        trim(x, y, z + edge, w, 0.211, 0.17, ink)
        trim(x + edge, y, z, 0.17, 0.211, w, ink)
      }
      const face = x + u * (r + 0.13)
      draw('gauge', face + u * 0.116, 1.63, z, 0.761, 0.761, (u * Math.PI) / 2, 1.53)
      trim(face - u * 0.031, 1.633, z, 0.212, 0.824, 0.824, steel)
      trim(face + u * 0.088, 1.633, z, 0.04, 0.832, 0.832, ink)
      draw('hazard', x, 0.684, z + u * (half - 0.104), 1.638, 0.26, turn(u))
      trim(x, 0.684, z + u * (half - 0.176), 1.747, 0.336, 0.126, ink)
      for (const v of sides) {
        const px = x + edge,
          pz = z + v * (half - 0.092)
        trim(px, h / 2, pz, 0.192, h, 0.192, steel)
        trim(px, h - 0.347, pz, 0.232, 0.528, 0.232, orange)
        trim(px, 0.325, pz, 0.238, 0.413, 0.238, sea)
      }
    }
  }
  function service(s) {
    const x = 16.53 * s,
      z = 16.1 * s
    block(x, 0, z, 3.95, 2.46, 4.6, metal)
    trim(x, 2.425, z, 4.047, 0.159, 4.717, steel)
    trim(x, 0.167, z, 4.024, 0.254, 4.672, ink)
    for (const u of sides) {
      const face = z + 2.336 * u,
        angle = turn(u)
      trim(x, 1.297, face, 3.62, 1.938, 0.093, pearl)
      draw('vent', x, 1.401, face + 0.055 * u, 3.406, 1.69, angle)
      const side = x + u * 2.001
      trim(side, 1.262, z, 0.078, 1.906, 4.355, ink)
      draw('station', side + u * 0.047, 1.278, z, 4.133, 1.412, (u * Math.PI) / 2, 1.335)
      for (const v of sides) {
        trim(x + 1.934 * u, 1.254, z + v * 2.238, 0.183, 2.465, 0.156, orange)
      }
      trim(x, 2.531, z + 1.128 * u, 2.377, 0.08, 1.931, ink)
      for (let i = -4; i <= 4; i++) trim(x + 0.241 * i, 2.596, z + 1.128 * u, 0.137, 0.073, 1.573, steel)
    }
    const bay = 18.53 * s
    collider(bay, 0, 7.1 * s, 3.94, 3.25, 3.9, 'metal')
    accumulator(bay, 7.1 * s, 3.9, 3.25)
    collider(-18.85 * s, 0, 12.9 * s, 3.3, 2.9, 3.72, 'metal')
    accumulator(-18.85 * s, 12.9 * s, 3.3, 2.9)
    for (const v of sides) {
      trim(-18.85 * s, 1.45, 12.9 * s + 1.764 * v, 3.294, 2.9, 0.198, metal)
      draw('vent', -18.85 * s, 1.53, 12.9 * s + 1.876 * v, 2.46, 1.35, turn(v))
      trim(-18.85 * s, 0.283, 12.9 * s + 1.767 * v, 3.331, 0.518, 0.236, steel)
      trim(-18.85 * s, 2.574, 12.9 * s + 1.767 * v, 3.331, 0.293, 0.236, orange)
    }
  }
  function gate(s) {
    const id = s > 0 ? 0 : 1,
      c = id ? sea : orange
    const a = turn(-s)
    block(0, 0, s * 28, 44, 5.16, 1, ash, false)
    for (const [y, h, depth, color] of [
      [0.378, 0.756, 0.34, steel],
      [0.775, 0.077, 0.39, safety],
      [3.831, 0.52, 0.127, c],
      [5.185, 0.22, 0.363, ink],
    ])
      trim(0, y, 27.5 * s, 41.29, h, depth, color)
    for (const u of sides) {
      for (const x of [7.291, 10.91, 14.35, 17.79]) {
        const px = x * u
        const n = x < 8 || x > 17
        trim(px, 2.213, s * 27.422, 3.215, 2.993, 0.158, pearl)
        if (n) {
          draw('door', px, 1.446, 27.267 * s, 1.56, 2.892, a)
          trim(px, 3.131, 27.312 * s, 2.362, 0.239, 0.267, ink)
          light(px, 3.064, 27.167 * s, 1.649, 0.111, 0.074, ice, 1.762)
        } else {
          draw('glass', px, 2.251, 27.303 * s, 3.02, 1.433, a, 1.764)
          trim(px, 1.517, 27.324 * s, 3.182, 0.081, 0.233, steel)
        }
        trim((x + 1.718) * u, 2.656, 27.5 * s, 0.23, 5.31, 0.461, ink)
      }
      trim(5.021 * u, 4.188, s * 28.239, 0.976, 8.37, 1.886, c)
      trim(5.022 * u, 4.24, s * 27.165, 0.272, 8.5, 0.292, pearl)
      const tag = 3.891 * u
      draw('bay' + id, tag, 2.723, 27.211 * s, 1.138, 1.76, a, 1.76)
      for (const i of [-1, 1]) trim(tag + 0.423 * i, 0.574, 27.152 * s, 0.126, 1.15, 0.197, orange)
    }
    block(0, 0, 30.93 * s, 9.11, 8.14, 7.24, porcelain, false)
    trim(0, 8.169, 30.89 * s, 11.31, 0.258, 8.36, ink)
    trim(0, 8.002, 30.89 * s, 11.175, 0.117, 8.107, safety)
    trim(0, 5.936, 27.286 * s, 8.825, 3.652, 0.382, steel)
    draw('station', 0, 6.247, s * 27.064, 7.61, 2.425, a, 1.513)
    trim(0, 4.334, 27.027 * s, 8.964, 0.345, 0.972, ink)
    draw('hazard', 0, 4.342, s * 26.522, 6.416, 0.211, a, 1.628)
    block(0, 0, s * 27.352, 6.357, 4.28, 0.379, metal, false)
    for (let i = 0; i < 16; i++) trim(0, 0.19 + 0.24 * i, 27.131 * s, 6.24, 0.031, 0.094, steel)
    light(0, 4.184, 26.92 * s, 4.412, 0.101, 0.395, honey, 2.43)
    // Each roof leads to its own pair of condenser pipes.
    for (const u of sides) {
      const x = 6.582 * u
      pipe([x, 5.151, 29 * s], [x, 7.236, 29 * s], 0.554, steel)
      pipe([x, 7.236, 29 * s], [x + u * 0.58, 7.823, 29 * s], 0.555, steel)
      pipe([x + 0.58 * u, 7.82, 29 * s], [x + u * 7, 7.82, 29 * s], 0.55, c)
      pipe([x + 6.83 * u, 7.82, 29 * s], [x + u * 7.37, 7.28, 29 * s], 0.55, steel)
      pipe([x + u * 7.37, 7.28, 29 * s], [x + u * 7.37, 4.71, 29 * s], 0.554, steel)
      for (let i = 0; i < 5; i++) {
        const px = x + u * (1.036 + i * 1.359)
        pipe([px, 7.82, 29 * s], [px + 0.149 * u, 7.82, 29 * s], 0.603, ink)
      }
    }
  }
  function wall(s) {
    block(21 * s, 0, 0, 1, 5.16, 55, porcelain, false)
    const a = (-s * Math.PI) / 2
    for (const [y, w, h, c] of [
      [0.378, 0.405, 0.756, steel],
      [0.752, 0.466, 0.067, safety],
      [3.99, 0.101, 0.385, sea],
      [5.147, 0.641, 0.271, steel],
    ])
      trim(s * 20.5, y, 0, w, h, 55, c)
    for (let j = -4; j <= 4; j++) {
      const z = j * 6
      for (const u of sides) {
        trim(20.425 * s, 2.796, z + 2.695 * u, 0.23, 5.447, 0.306, ink)
        trim(20.32 * s, 2.2, z + 2.69 * u, 0.143, 2.512, 0.179, steel)
      }
      if (j === 0 || Math.abs(j) === 4) {
        trim(20.417 * s, 2.584, z, 0.181, 1.966, 4.997, ink)
        draw(j ? 'glass' : 'station', 20.3 * s, 2.54, z, 4.681, 1.672, a, 1.776)
      } else {
        for (const u of sides) draw('vent', 20.469 * s, 2.29, z + 1.249 * u, 2.31, 1.342, a)
      }
      trim(20.237 * s, 4.396, z, 0.718, 0.294, 2.516, ink)
      light(20.206 * s, 4.251, z, 0.517, 0.076, 2.145, ice, 1.63)
    }
    block(23.53 * s, 5.121, 0, 6, 5.632, 15.35, metal, false)
    for (const y of [5.283, 8.163, 10.738]) trim(23.73 * s, y, 0, 6.997, 0.23, 15.926, steel)
    for (const dz of [-5, 0, 5]) {
      draw('glass', 20.503 * s, 6.844, dz, 4.91, 2.174, a, 1.971)
      if (dz) draw('hazard', 20.423 * s, 9.557, dz, 4.72, 0.619, a, 1.313)
    }
    draw('station', 20.376 * s, 9.424, 0, 4.655, 1.779, a, 1.584)
    for (const t of sides) {
      pipe([s * 22, 5, t * 9], [s * 22, 8.375, t * 9], 0.51, orange)
      pipe([s * 22, 8.245, t * 9], [s * 22, 8.245, t * 24.61], 0.46, pearl)
      pipe([s * 22, 8.245, t * 24.44], [s * 22, 5, t * 24.44], 0.479, sea)
      for (let i = 10; i < 24; i += 3) {
        trim(21.97 * s, 7.016, t * i, 1.31, 3.685, 0.277, steel)
        trim(21.97 * s, 8.208, t * i, 1.387, 0.588, 0.366, orange)
      }
    }
  }
  function side(s) {
    gate(s)
    wall(s)
    platform(11 * s, 0, 7, 20)
    steps(9.4 * s, s)
    steps(-12.6 * s, s)
    circuit(s)
    control(s)
    landings(s)
    cabin(s)
    switchgear(-5.23 * s, 14.5 * s, 0, 2.74, 2.18, 1.6, orange)
    switchgear(-5.84 * s, 5.22 * s, 0, 2.02, 1.25, 2.46, orange)
    service(s)
    switchgear(16.1 * s, -1.5 * s, 0, 2.93, 1.32, 3.8, ink)
  }
  platform(0, 0, 15, 4.4)
  for (const s of sides) side(s)
  const lift = gantry()
  for (const s of sides) {
    for (let i = -1; i <= 1; i++) {
      const t = i * 0.38
      wire(
        [s * 20.81, 10.77, -s * (6.44 + t)],
        [s * (5.29 + t), 8.27, -s * 28.46],
        1.725 + 0.308 * i,
        0.026,
      )
      wire(
        [s * 20.79, 10.78, s * (6.42 + t)],
        [s * (13.69 + t), 7.91, s * 28.56],
        1.258 + 0.443 * i,
        0.024,
      )
      wire([s * 20.75, 14.466, t], [s * 5.044, 12.57, t], 2.633 + 0.46 * i, 0.049)
    }
    wire([s * 3.934, 5.14, 27.79], [s * 20.514, 7.664, 16.341], 1.145, 0.021)
  }
  // The shoulder camera can swing up when looking down from a jump.
  // A lower crossbeam keeps it below the spinning assembly.
  overhead(0, 6.828, 0, 7.59, 0.237, 3.396, ink)
  for (const s of sides) {
    trim(0, 6.862, 1.701 * s, 7.513, 0.111, 0.066, safety)
    light(0, 6.711, 1.392 * s, 5.642, 0.083, 0.159, ice, 1.43)
  }
  const spin = turbine({ root, solid, bake, pipe, trim, light, glow, cheap })
  const steam = valley(root, cheap, light)
  lightBatches(root, lit, glow)
  root.userData.foreground = (p, fill) => {
    const x = Math.abs(p.x),
      z = Math.abs(p.z)
    const bottom = p.y < 3.1
    const central = Math.exp(-0.052 * (x * x + z * z))
    const deck = bottom ? Math.exp(-0.162 * (x - 11) ** 2) * Math.min(1, Math.max(0, 10.58 - z)) : 0
    const glow = deck + central
    fill.color.setRGB(0.783 - 0.398 * glow, 0.872 + 0.18 * glow, 1 + 0.463 * glow)
    fill.groundColor.setRGB(0.296 + 0.43 * central, 0.463, 0.494 + 0.257 * glow)
    return 1.58
  }
  return (time) => {
    lift(time)
    spin(time)
    steam(time)
  }
}

// A matched pair of swept impellers share one shaft and one draw.
// Twist increases towards the tip. The curved edge catches the moving sun.
function impeller(cheap) {
  const positions = [],
    colors = [],
    uv = [],
    index = []
  const slices = cheap ? 4 : 7
  const stems = [
    [0, 0.94, 1.07, 1.16],
    [0.48, 1.08, 1.09, 1.17],
    [1, 0.86, 0.86, 1.11],
  ]
  for (let i = 0; i <= slices; i++) {
    const t = i / slices
    const r = 0.86 + t * 2.43
    for (const [k, red, g, b] of stems) {
      const a = 0.35 * t * t - 0.04 * t + (0.29 - 0.082 * t) * k
      positions.push(
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.27 * (1 - k) + 0.305 * t * (1 - k) + 0.084 * Math.sin(k * Math.PI) - 0.282 * t,
      )
      colors.push(
        red * (k === 1 ? 0.41 : 1.36),
        g * (k === 1 ? 0.59 : 1.36),
        b * (k === 1 ? 0.67 : 1.36),
      )
      uv.push(t, k)
      if (i && k < 1) {
        const j = positions.length / 3 - 1
        index.push(j - 3, j, j + 1, j - 3, j + 1, j - 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', positions, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, size))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

function turbine({ root, solid, bake, pipe, trim, light, glow, cheap }) {
  const h = 10.92,
    samples = cheap ? 40 : 72,
    pi = Math.PI
  const fan = group(root),
    tubes = group(root)
  const alloy = (color) => new T.MeshStandardMaterial({ color })
  const lamp = alloy(0xffb027)
  lamp.color.multiplyScalar(4.8)
  const ring = (r, t, z, c, host = solid, segments = samples) => {
    const geometry = new T.TorusGeometry(r, t, cheap ? 5 : 8, segments)
    return mesh(geometry, c.isMaterial ? c : alloy(c), host, 0, h, z)
  }
  pipe([0, h, -1.13], [0, h, 1.13], 4.15, steel, 4.15, samples)
  const vane = impeller(cheap)
  const pin = new T.CylinderGeometry(0.073, 0.073, 0.114, 6)
  const brass = alloy(safety)
  const blade = alloy(ink)
  for (const s of sides) {
    const drum = (start, end, r, R, c) => pipe([0, h, s * start], [0, h, s * end], r, c, R, samples)
    drum(1.125, 1.32, 4.225, 4.14, sea)
    drum(1.32, 1.42, 4.14, 3.97, pearl)
    drum(1.42, 1.54, 3.98, 3.53, steel)
    drum(1.54, 1.59, 3.52, 3.35, 0x081925)
    ring(4.21, 0.051, s * 0.98, orange)
    ring(4.15, 0.081, s * 0.43, ink)
    ring(3.88, 0.083, s * 1.48, pearl)
    ring(3.592, 0.063, s * 1.56, lamp, tubes)
    ring(3.363, 0.086, s * 1.68, ink)
    const rotor = group(fan)
    if (s < 0) rotor.rotation.y = pi
    rotor.position.z = s * 1.81
    for (let i = 0; i < 18; i++) {
      const a = (i * pi) / 9
      mesh(vane, blade, rotor, 0, 0, 0).rotation.z = a
      const x = Math.cos(a),
        y = Math.sin(a)
      mesh(pin, brass, solid, x * 3.724, h + y * 3.724, s * 1.55).rotation.x = pi / 2
      trim(x * 4.17, h + y * 4.17, s * 0.625, 0.165, 0.61, 0.475, sea).rotation.z = a
      if (i % 3 === 0) glow.push([x * 3.58, h + y * 3.58, s * 1.62, 0xff831c, 2.72])
    }
    const cap = (y, r, R, d, c) => {
      const geo = new T.CylinderGeometry(R, r, d, cheap ? 18 : 32)
      mesh(geo, alloy(c), rotor, 0, 0, y).rotation.x = pi / 2
    }
    cap(0.145, 1.23, 1.14, 0.47, ink)
    cap(0.401, 1.17, 1.13, 0.12, safety)
    cap(0.523, 1.13, 0.872, 0.16, orange)
    cap(0.65, 0.873, 0.62, 0.113, pearl)
    cap(0.755, 0.62, 0.38, 0.142, steel)
    cap(0.861, 0.32, 0.32, 0.085, safety)
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3
      mesh(pin, blade, rotor, 0.936 * Math.cos(a), 0.936 * Math.sin(a), 0.568).rotation.x = pi / 2
    }
    for (const z of [-1, 1]) {
      const x = 4.66 * s
      trim(x, 11.95, z * 1.46, 1.14, 2.1, 0.29, sea)
      trim(x, 12.85, z * 1.47, 1.21, 0.22, 0.41, pearl)
      light(x, 12.156, z * 1.63, 0.87, 0.14, 0.105, 0xfcb048, 1.68)
      pipe([x, 12.86, z * 0.88], [x + s * 2, 15.81, z * 0.88], 0.16, steel)
    }
  }
  bake(fan, false)
  const blades = fan.children[0]
  blades.receiveShadow = true
  blades.material.roughness = 0.48
  fan.position.y = h
  bake(tubes, false)
  const band = tubes.children[0]
  band.material = new T.MeshBasicMaterial({ vertexColors: true })
  return (time) => {
    fan.rotation.z = -time * 1.27
    root.userData.blade = fan.rotation.z * 18
  }
}
