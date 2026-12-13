import * as T from 'three'
import { box, group, mesh, rod, vec } from './world.js'
import { oval } from './models.js'
import { pin, join, hoop, curve, brass, gold, parchment, ink, blink } from './felt.js'

const cream = 0xfff2c5
const honey = 0xef9c38
const sunset = 0xef4a23
const wax = 0xb32125
const celadon = 0x38c8be
function fold(g, a, b, c, tint) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3))
  geo.computeVertexNormals()
  return mesh(geo, new T.MeshStandardMaterial({ color: tint }), g, 0, 0, 0)
}
function glaze(o, red = 0.079, green = 0.044, blue = 0.019) {
  for (let child of o.children) {
    const m = child.material
    if (!m) continue
    m.roughness = 0.71
    m.emissive.setRGB(red, green, blue)
    m.side = T.DoubleSide
  }
  return o
}
export function envelope(parent, hidden = false) {
  const g = group()
  const ink = hidden ? 0x04346a : wax,
    trim = hidden ? 0x239fe8 : parchment
  box(g, 0, 0, 0, 0.674, 0.413, 0.031, trim, true)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      box(
        g,
        -0.291 + j * 0.053,
        s * 0.18,
        -0.016,
        0.029,
        0.024,
        0.003,
        j % 2 ? 0x246585 : 0xe15336,
      ).rotation.z = -0.3
      box(
        g,
        -0.291 + j * 0.053,
        s * 0.18,
        0.016,
        0.029,
        0.024,
        0.003,
        j % 2 ? 0x246585 : 0xe15336,
      ).rotation.z = 0.3
    }
    rod(g, vec(0.31 * s, -0.159, -0.016), vec(0, 0.033, -0.016), 0.004, brass, 0.004, 6)
  }
  fold(g, [-0.326, 0.168, -0.02], [0.326, 0.168, -0.02], [0, -0.091, -0.026], brass)
  fold(g, [-0.323, 0.176, -0.024], [0.323, 0.176, -0.024], [0, -0.078, -0.03], trim)
  rod(g, vec(0, -0.041, -0.027), vec(0, -0.041, -0.066), 0.078, ink, 0.074, 18)
  hoop(g, 0, -0.041, -0.066, 0.062, 0.005, brass)
  pin(g, 0, -0.04, -0.073, 0.054, gold)
  for (let j = 0; j < 3; j++)
    box(g, -0.027, 0.043 - j * 0.058, 0.019, 0.239 - j * 0.043, 0.01, 0.012, 0xa56750)
  box(g, 0.239, 0.086, 0.016, 0.1, 0.127, 0.009, ink)
  pin(g, 0.239, 0.086, 0.023, 0.051, gold)
  join(g, parent)
  return hidden ? glaze(g, 0.006, 0.132, 0.472) : glaze(g, 0.16, 0.084, 0.029)
}
// Pip's spine and wings use the folds of the paper birds in the atrium.
// The two hinges follow different beats when the bird turns.
export function pip(parent, s) {
  const root = group(parent)
  const body = group()
  const chest = [0, 0.038, -0.123],
    keel = [0, -0.12, 0.004],
    back = [0, 0.12, 0.065],
    tail = [0, 0.143, 0.452]
  const dye = [0xf88326, 0xdf5f27, 0x33b9ac, 0x9d71cf][s.wish]
  const wings = []
  for (const sign of [-1, 1]) {
    const left = [sign * 0.109, 0.032, -0.082],
      right = [sign * 0.094, 0.063, 0.172]
    fold(body, keel, chest, left, cream)
    fold(body, left, right, keel, 0xffcd72)
    fold(body, right, tail, keel, dye)
    fold(body, back, tail, right, gold)
    fold(body, chest, left, back, cream)
    fold(body, left, back, right, gold)
    const g = group()
    const a = [0, 0, -0.118],
      b = [0, 0.028, 0.141],
      h = [sign * 0.182, 0.045, 0.098],
      r = [sign * 0.261, 0.007, 0.224],
      tip = [sign * 0.381, 0.137, 0.027]
    fold(g, b, h, a, brass)
    fold(g, a, tip, h, cream)
    fold(g, h, tip, r, gold)
    fold(g, b, r, h, dye)
    rod(g, vec(...a), vec(...tip), 0.009, 0xffd66c, 0.002, 6)
    wings.push(glaze(join(g, root, 0.079 * sign, 0.03, 0.017)))
  }
  oval(body, 0, 0.052, -0.127, 0.117, 0.13, 0.096, cream)
  oval(body, 0, 0.039, -0.157, 0.119, 0.056, 0.086, dye)
  pin(body, 0, 0.041, -0.243, 0.046, gold)
  glaze(join(body, root))
  const head = group()
  oval(head, 0, 0.018, 0, 0.151, 0.14, 0.146, parchment)
  oval(head, 0, -0.014, -0.013, 0.14, 0.118, 0.142, parchment)
  const tip = [0, -0.046, -0.261],
    upper = [0, 0.005, -0.151]
  for (const side of [-1, 1]) {
    const cheek = [side * 0.042, -0.028, -0.145]
    fold(head, upper, tip, cheek, honey)
    fold(head, [0, -0.071, -0.136], cheek, tip, sunset)
    oval(head, side * 0.092, -0.033, -0.111, 0.024, 0.012, 0.011, 0xef9254)
  }
  // A little conductor's cap, cut from the same stamp as the letter.
  oval(head, 0, 0.144, 0.012, 0.135, 0.043, 0.131, ink).rotation.z = 0.104
  oval(head, 0, 0.159, 0.014, 0.143, 0.049, 0.134, 0x265886).rotation.z = 0.104
  oval(head, -0.004, 0.128, -0.097, 0.115, 0.008, 0.08, brass).rotation.z = 0.104
  pin(head, 0, 0.161, -0.132, 0.033, gold)
  glaze(join(head, root, 0, 0.176, -0.185), 0.059, 0.029, 0.016)
  const gaze = group()
  for (let side of [-1, 1]) {
    oval(gaze, side * 0.079, 0, 0, 0.019, 0.029, 0.013, 0x231630)
    oval(gaze, side * 0.079 + 0.004, 0.009, -0.013, 0.006, 0.007, 0.004, 0xffffff)
  }
  join(gaze, head, 0, 0.009, -0.129)
  const ribbons = []
  for (let s of [-1, 1]) {
    const tail = group()
    fold(tail, [-0.015, 0, 0], [0.014, 0, 0], [0.058 * s, 0, 0.228], dye)
    fold(tail, [0.058 * s, 0, 0.228], [0.014, 0, 0], [0.12 * s, 0.068, 0.293], honey)
    ribbons.push(glaze(join(tail, root, 0.091 * s, 0.071, -0.117)))
  }
  function beat(t, speed = 0, lean = 0, talk = 0) {
    const phase = t * 12.5
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1
      const wave = Math.sin(phase + 0.17 * lean * dir)
      wings[i].rotation.set(
        0.13 + 0.154 * wave,
        0.108 * dir,
        dir * (0.064 + 0.652 * wave + 0.162 * speed),
      )
      ribbons[i].rotation.set(0.05 * Math.sin(t * 6.4) + 0.129, 0.22 * dir, 0.41 * wave)
    }
    head.rotation.x = Math.sin(t * 4.27) * 0.083 + talk * Math.sin(t * 16) * 0.24
    head.rotation.y = 0.26 * Math.sin(t * 1.85) + lean * 0.64
    head.rotation.z = 0.11 * Math.sin(t * 1.23) - lean
    gaze.scale.y = blink(t)
  }
  return {
    root,
    beat,
    preview(t) {
      root.position.y = 0.92
      root.scale.setScalar(1.83)
      beat(t)
    },
  }
}
// Ink moths carry the missing print. They shed their dark wings when
// lit and leave the paper underneath untouched.
export function moth(parent, seed = 0) {
  const root = group(parent)
  const body = group()
  const dark = 0x100d23,
    fur = 0x31234a,
    violet = 0x62397d
  const glow = new T.Color(3.26, 1.754, 0.321)
  const turquoise = new T.Color(0.26, 1.86, 2.22)
  oval(body, 0, -0.026, 0.031, 0.175, 0.249, 0.16, fur)
  oval(body, 0, 0.028, -0.088, 0.177, 0.156, 0.119, dark)
  for (const side of [-1, 1]) {
    curve(
      body,
      0.012,
      violet,
      [0.067 * side, 0.167, -0.056],
      [0.149 * side, 0.353, -0.034],
      [0.239 * side, 0.341, 0.058],
      [0.212 * side, 0.279, 0.058],
    )
    oval(body, 0.212 * side, 0.279, 0.058, 0.024, 0.027, 0.024, glow)
    rod(body, vec(0.081 * side, 0.117, 0.003), vec(0.165 * side, 0.263, 0.004), 0.068, fur, 0.009, 7)
    oval(body, 0.068 * side, -0.144, -0.101, 0.051, 0.074, 0.041, ink)
  }
  for (let i = -1; i <= 1; i++) {
    const x = 0.073 * i
    rod(
      body,
      vec(x, -0.18, 0.061),
      vec(x * 1.32, -0.303 + 0.037 * Math.abs(i), 0.087),
      0.052,
      fur,
      0.014,
      6,
    )
  }
  pin(body, 0, 0.149, -0.166, 0.047, gold)
  join(body, root)
  const eyes = group()
  for (let s of [-1, 1]) {
    const o = oval(eyes, 0.074 * s, 0, 0, 0.041, 0.056, 0.015, glow)
    o.rotation.z = -0.335 * s
    oval(eyes, 0.069 * s, -0.009, -0.014, 0.014, 0.021, 0.012, ink)
    oval(eyes, 0.074 * s + 0.014, 0.021, -0.014, 0.011, 0.012, 0.007, cream)
  }
  join(eyes, root, 0, 0.025, -0.196)
  const wings = [-1, 1].map((s) => {
    const w = group()
    const plumes = [
      [0.241, 0.163, 0.184, 0.301, -0.86],
      [0.217, -0.115, 0.112, 0.201, 0.937],
    ]
    for (const [x, y, width, height, angle] of plumes) {
      const petal = group(w)
      petal.position.set(s * x, y, 0)
      petal.rotation.z = s * angle
      oval(petal, 0, 0, 0, width, height, 0.032, dark)
      oval(petal, 0.006, 0, -0.007, width * 0.87, height * 0.911, 0.028, violet)
      oval(petal, -0.009, 0.029, -0.02, width * 0.712, height * 0.748, 0.032, fur)
      oval(petal, 0, 0.012, -0.032, width * 0.42, height * 0.57, 0.025, dark)
      pin(petal, 0, 0.047, -0.066, 0.44 * width, turquoise)
      // Pip sees the other side when they fly together.
      const rim = hoop(petal, 0, 0, 0.024, width * 0.651, 0.009, brass, false, 15)
      rim.scale.y = 1.461
      pin(petal, 0, 0.019, 0.042, width * 0.557, parchment)
      for (let k = -1; k < 2; k++) {
        const dot = 0.012 + (k ? 0 : 0.004)
        oval(petal, width * 0.39 * k, height * 0.69, -0.032, dot, dot, 0.009, k ? celadon : cream)
      }
    }
    return join(w, root, s * 0.063, 0.049, 0.082)
  })
  const offset = typeof seed === 'number' ? seed * 1.83 : 0
  function beat(t, urgent = 0) {
    const phase = t * 15.4 + offset
    const flap = Math.sin(phase)
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      wings[i].rotation.y = side * (-0.29 + flap * 0.87)
      wings[i].rotation.z = side * (0.11 * flap - 0.089)
    }
    body.rotation.z = 0.056 * Math.sin(phase * 0.49)
    eyes.scale.y = blink(t + offset) * (1 - 0.36 * urgent)
    root.rotation.z = 0.122 * Math.sin(phase * 0.329)
  }
  return {
    root,
    beat,
    preview(t) {
      root.position.y = 1
      root.scale.setScalar(1.54)
      beat(t)
    },
  }
}
export function letterbox(parent) {
  const g = group()
  const red = 0xb83632
  rod(g, vec(0, -1.19, 0), vec(0, -1.1, 0), 0.368, ink, 0.348, 18)
  rod(g, vec(0, -1.1, 0), vec(0, -0.967, 0), 0.284, brass, 0.211, 18)
  rod(g, vec(0, -0.99, 0), vec(0, -0.16, 0), 0.182, red, 0.197, 18)
  rod(g, vec(0, -0.432, 0), vec(0, -0.324, 0), 0.225, ink, 0.241, 18)
  rod(g, vec(0, -0.335, 0), vec(0, -0.279, 0), 0.233, brass, 0.262, 18)
  rod(g, vec(0, -0.283, 0), vec(0, 0.232, 0), 0.242, red, 0.259, 18)
  oval(g, 0, 0.194, 0, 0.277, 0.242, 0.277, red)
  rod(g, vec(0, 0.177, 0), vec(0, 0.215, 0), 0.317, brass, 0.321, 18)
  rod(g, vec(0, 0.215, 0), vec(0, 0.273, 0), 0.331, red, 0.29, 18)
  oval(g, 0, 0.458, 0, 0.047, 0.069, 0.047, brass)
  box(g, 0, 0.101, -0.254, 0.43, 0.107, 0.071, brass, true)
  box(g, 0, 0.098, -0.288, 0.364, 0.069, 0.041, ink, true)
  pin(g, 0, -0.116, -0.245, 0.129, gold)
  for (const s of [-1, 1]) {
    rod(g, vec(s * 0.22, 0.133, 0), vec(s * 0.516, 0.29, 0), 0.076, cream, 0.014, 6)
    rod(g, vec(s * 0.22, 0.12, 0), vec(s * 0.466, 0.178, 0), 0.063, cream, 0.008, 6)
    rod(g, vec(s * 0.22, 0.116, 0), vec(s * 0.416, 0.071, 0), 0.062, cream, 0.009, 6)
  }
  return glaze(join(g, parent), 0.027, 0.007, 0.003)
}
