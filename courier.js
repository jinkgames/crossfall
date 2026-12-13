import * as T from 'three'
import { box, group, rod, vec } from './world.js'
import { loft, oval } from './models.js'
import { coats, fabrics, skins, face } from './tailor.js'
import { circle, brass, gold, ink, cord, parchment, join, hoop, pin, curve, blink } from './felt.js'

const leather = 0x8b4935,
  calfskin = 0xb6653c,
  stitch = 0xf4c594,
  sole = 0x321f2c
function boot(g, x) {
  const heel = group()
  loft(
    heel,
    [
      [-0.116, 0, -0.047, 0.083, 0.147],
      [-0.085, 0, -0.049, 0.084, 0.147],
      [-0.07, 0, -0.048, 0.082, 0.146],
    ],
    sole,
    16,
  )
  loft(
    heel,
    [
      [-0.081, 0, -0.048, 0.082, 0.146],
      [-0.071, 0, -0.048, 0.083, 0.146],
    ],
    calfskin,
    16,
  )
  loft(
    heel,
    [
      [-0.072, 0, -0.049, 0.08, 0.143],
      [-0.028, 0, -0.049, 0.081, 0.143],
      [0.006, 0, -0.049, 0.074, 0.133],
      [0.035, 0, -0.019, 0.069, 0.097],
      [0.073, 0, 0, 0.069, 0.078],
    ],
    leather,
    18,
  )
  for (let i = 0; i < 3; i++)
    rod(
      heel,
      vec(-0.037, i * 0.015 - 0.001, -0.175 + i * 0.026),
      vec(0.037, i * 0.015 - 0.001, -0.175 + i * 0.026),
      0.005,
      stitch,
    )
  box(heel, x * 0.071, -0.016, 0.041, 0.022, 0.043, 0.04, brass, true)
  join(heel, g, 0, -0.39)
}
function leg(root, side, s) {
  const [, , dark] = coats[s.coat]
  const thigh = group(),
    calf = group()
  loft(
    thigh,
    [
      [-0.41, 0, 0, 0.071, 0.079],
      [-0.242, 0, 0, 0.09, 0.104],
      [-0.113, 0, 0, 0.103, 0.118],
      [0.023, 0, 0.002, 0.106, 0.117],
    ],
    dark,
  )
  loft(
    calf,
    [
      [-0.37, 0, 0, 0.069, 0.074],
      [-0.267, 0, 0.014, 0.078, 0.085],
      [-0.15, 0, 0.009, 0.089, 0.092],
      [-0.133, 0, 0.006, 0.084, 0.086],
    ],
    leather,
  )
  loft(
    calf,
    [
      [-0.365, 0, 0, 0.071, 0.076],
      [-0.337, 0, 0, 0.071, 0.08],
    ],
    calfskin,
  )
  oval(calf, 0, -0.047, -0.001, 0.079, 0.117, 0.085, dark)
  rod(calf, vec(0, -0.18, 0.008), vec(0, -0.121, 0.008), 0.1, calfskin, 0.104, 18)
  rod(calf, vec(0, -0.147, 0.008), vec(0, -0.133, 0.008), 0.106, brass, 0.106, 18)
  box(calf, side * 0.084, -0.157, 0.002, 0.044, 0.054, 0.054, brass, true)
  for (let i = 0; i < 5; i++)
    oval(calf, 0.052 * side, -0.204 - i * 0.026, -0.061, 0.009, 0.01, 0.01, stitch)
  join(thigh, root, side * 0.115, 0.889, 0.018)
  join(calf, thigh, 0, -0.403)
  boot(calf, side)
  thigh.rotation.y = side * -0.105
  return thigh
}
// A leather dispatch case. Two corners of the letters peek out of
// the gusset and the brass clasps sit proud of the folded flap.
function satchel(g, s) {
  const bag = group(g)
  bag.position.set(-0.052, 1.157, 0.175)
  bag.rotation.set(0.025, -0.127, 0.058)
  const [, accent] = fabrics[s.tint]
  for (let i = 0; i < 3; i++) {
    const letter = group(bag)
    letter.position.set(-0.051 + i * 0.043, 0.093, 0.001 - i * 0.018)
    letter.rotation.z = (i - 1) * 0.245
    box(letter, 0, 0, 0, 0.192, 0.139, 0.011, i === 2 ? 0xfcd2a0 : parchment)
    for (let n = 0; n < 9; n++)
      box(letter, 0.085 - n * 0.021, 0.063, 0.006, 0.013, 0.009, 0.002, n % 2 ? 0x21596c : 0xc7403c)
  }
  box(bag, 0, 0, 0, 0.343, 0.264, 0.133, cord, true)
  box(bag, 0, 0.004, 0.014, 0.351, 0.259, 0.138, leather, true)
  box(bag, 0, -0.028, 0.072, 0.313, 0.179, 0.047, calfskin, true)
  box(bag, 0, 0.045, 0.082, 0.359, 0.143, 0.053, cord, true)
  box(bag, 0, 0.053, 0.09, 0.36, 0.123, 0.052, leather, true)
  for (const n of [-1, 1]) {
    box(bag, n * 0.127, -0.011, 0.106, 0.036, 0.159, 0.035, cord, true)
    box(bag, n * 0.127, -0.026, 0.119, 0.045, 0.043, 0.019, brass, true)
    box(bag, n * 0.127, -0.022, 0.129, 0.031, 0.021, 0.004, ink)
    pin(bag, n * 0.166, 0.144, -0.034, 0.012, brass)
  }
  for (let i = 0; i < 14; i++) box(bag, -0.156 + i * 0.024, 0.007, 0.116, 0.014, 0.003, 0.004, stitch)
  rod(bag, vec(0, 0.048, 0.115), vec(0, 0.048, 0.12), 0.055, brass, 0.051, 22)
  rod(bag, vec(0, 0.048, 0.12), vec(0, 0.048, 0.124), 0.044, accent, 0.044, 22)
  if (s.whale) {
    // Enamel brooch from Saffron. Baked into the existing satchel mesh.
    oval(bag, -0.008, 0.049, 0.128, 0.031, 0.023, 0.008, 0x82ede1)
    oval(bag, -0.011, 0.043, 0.132, 0.027, 0.015, 0.007, parchment)
    oval(bag, -0.008, 0.052, 0.135, 0.03, 0.017, 0.008, 0x2e97b6)
    oval(bag, -0.022, 0.052, 0.143, 0.004, 0.004, 0.002, ink)
    for (const k of [-1, 1])
      oval(bag, 0.028, 0.06 + k * 0.009, 0.128, 0.006, 0.015, 0.005, 0x7de4e1).rotation.z = k * 0.72
  } else pin(bag, 0, 0.048, 0.13, 0.042, parchment)
}
function jacket(parent, s) {
  const g = group()
  const [, base, dark, trim] = coats[s.coat]
  const [, accent, edge] = fabrics[s.tint]
  rod(g, vec(0, 1.356, -0.022), vec(0, 1.568, -0.035), 0.082, skins[s.skin][1], 0.072, 12)
  loft(
    g,
    [
      [0.746, 0, 0.018, 0.258, 0.195],
      [0.896, 0, 0.014, 0.219, 0.169],
      [0.989, 0, 0.012, 0.178, 0.139],
      [1.171, 0, 0.005, 0.19, 0.132],
      [1.278, 0, -0.01, 0.221, 0.146],
      [1.378, 0, -0.014, 0.203, 0.101],
      [1.419, 0, -0.021, 0.081, 0.073],
    ],
    base,
    24,
  )
  loft(
    g,
    [
      [0.731, 0, 0.018, 0.263, 0.208],
      [0.745, 0, 0.018, 0.263, 0.208],
      [0.772, 0, 0.018, 0.256, 0.201],
    ],
    dark,
    24,
  )
  loft(
    g,
    [
      [0.758, 0, 0.018, 0.264, 0.209],
      [0.769, 0, 0.018, 0.263, 0.207],
    ],
    gold,
    24,
  )
  loft(
    g,
    [
      [0.915, 0, 0.014, 0.223, 0.181],
      [0.994, 0, 0.007, 0.216, 0.171],
    ],
    cord,
    20,
  )
  box(g, 0, 0.958, -0.167, 0.091, 0.069, 0.026, brass, true)
  box(g, 0, 0.958, -0.179, 0.064, 0.049, 0.014, cord, true)
  rod(g, vec(-0.043, 0.958, -0.187), vec(0.011, 0.958, -0.187), 0.006, brass)
  // Lapels, double row of buttons, diagonal leather strap.
  for (let side of [-1, 1]) {
    curve(
      g,
      0.01,
      trim,
      [side * 0.06, 1.018, -0.117],
      [side * 0.077, 1.235, -0.141],
      [side * 0.163, 1.332, -0.126],
    )
    for (let i = 0; i < 3; i++)
      oval(g, side * 0.05, 1.043 + i * 0.078, -0.123 - i * 0.009, 0.017, 0.019, 0.013, brass)
    pin(g, side * 0.147, 0.829, -0.128, 0.033, gold, -side * 0.566)
  }
  curve(
    g,
    0.024,
    leather,
    [0.134, 1.365, 0.105],
    [0.143, 1.41, -0.036],
    [0.119, 1.345, -0.114],
    [0.022, 1.21, -0.171],
    [-0.183, 1.048, -0.09],
    [-0.223, 1.02, 0.024],
    [-0.209, 1.084, 0.141],
    [-0.174, 1.14, 0.151],
  )
  box(g, 0.055, 1.25, -0.166, 0.07, 0.077, 0.036, brass, true).rotation.z = -0.662
  box(g, 0.055, 1.25, -0.181, 0.056, 0.061, 0.009, leather).rotation.z = -0.662
  satchel(g, s)
  loft(
    g,
    [
      [1.247, 0, -0.018, 0.288, 0.192],
      [1.272, 0, -0.018, 0.285, 0.189],
      [1.299, 0, -0.022, 0.267, 0.176],
    ],
    dark,
    28,
  )
  loft(
    g,
    [
      [1.247, 0, -0.018, 0.291, 0.195],
      [1.266, 0, -0.018, 0.288, 0.192],
    ],
    gold,
    28,
  )
  loft(
    g,
    [
      [1.285, 0, -0.023, 0.294, 0.188],
      [1.307, 0, -0.025, 0.281, 0.184],
      [1.38, 0, -0.033, 0.241, 0.167],
      [1.42, 0, -0.043, 0.147, 0.124],
    ],
    base,
    24,
  )
  for (let i = 0; i < 3; i++) {
    const band = oval(
      g,
      0,
      1.383 + i * 0.033,
      -0.04,
      0.214 - i * 0.014,
      0.065,
      0.175,
      i === 1 ? edge : accent,
    )
    band.rotation.z = (1 - i) * 0.111
  }
  oval(g, -0.098, 1.388, -0.178, 0.056, 0.061, 0.046, brass)
  oval(g, -0.102, 1.388, -0.211, 0.041, 0.044, 0.023, dark)
  pin(g, -0.102, 1.391, -0.237, 0.038, parchment)
  return join(g, parent)
}

// The handle stays in the mitten. Gravity, not the wrist, keeps
// the lens upright as the player turns and raises the lamp.
export function lantern(parent) {
  const g = group()
  const amber = new T.MeshStandardMaterial({ color: new T.Color(3.7, 1.73, 0.341) })
  const light = new T.MeshStandardMaterial({ color: new T.Color(5.2, 3.8, 1.69) })
  // Carrying bail, enamel roofs and eight brass mullions.
  hoop(g, 0, -0.087, 0, 0.092, 0.013, brass)
  rod(g, vec(0, -0.174, 0), vec(0, -0.213, 0), 0.046, brass, 0.046, 12)
  rod(g, vec(0, -0.246, 0), vec(0, -0.194, 0), 0.143, ink, 0.053, 8)
  rod(g, vec(0, -0.254, 0), vec(0, -0.236, 0), 0.145, brass, 0.145, 8)
  rod(g, vec(0, -0.428, 0), vec(0, -0.244, 0), 0.111, light, 0.126, 8)
  rod(g, vec(0, -0.424, 0), vec(0, -0.389, 0), 0.115, amber, 0.12, 8)
  rod(g, vec(0, -0.45, 0), vec(0, -0.421, 0), 0.132, brass, 0.132, 8)
  rod(g, vec(0, -0.495, 0), vec(0, -0.449, 0), 0.044, ink, 0.13, 8)
  oval(g, 0, -0.504, 0, 0.028, 0.029, 0.028, brass)
  for (let i = 0; i < 8; i++) {
    const post = group(g)
    post.rotation.y = (circle * i) / 8
    rod(post, vec(0, -0.43, 0.112), vec(0, -0.25, 0.128), 0.009, cord, 0.012, 6)
    const side = group(post)
    side.rotation.y = circle / 16
    pin(side, 0, -0.336, 0.116, 0.047, brass)
    oval(side, 0, -0.34, 0.122, 0.013, 0.016, 0.014, ink)
  }
  return join(g, parent)
}
function sleeve(parent, side, s) {
  const [, base, dark, trim] = coats[s.coat]
  const arm = group(),
    fore = group()
  loft(
    arm,
    [
      [-0.286, 0, 0, 0.058, 0.06],
      [-0.237, 0, 0.008, 0.084, 0.084],
      [-0.119, 0, 0, 0.091, 0.091],
      [-0.064, 0, 0, 0.097, 0.094],
      [0.018, 0, 0, 0.078, 0.066],
      [0.058, 0, 0, 0.04, 0.034],
    ],
    base,
    16,
  )
  rod(arm, vec(0, -0.194, 0.004), vec(0, -0.183, 0.004), 0.091, trim, 0.093, 16)
  oval(fore, 0, 0, 0, 0.075, 0.089, 0.079, base)
  loft(
    fore,
    [
      [-0.242, 0, 0, 0.081, 0.084],
      [-0.175, 0, -0.001, 0.089, 0.088],
      [-0.071, 0, 0.007, 0.083, 0.082],
      [-0.031, 0, 0, 0.079, 0.077],
      [0.012, 0, 0, 0.069, 0.066],
    ],
    base,
    14,
  )
  rod(fore, vec(0, -0.261, 0), vec(0, -0.195, 0), 0.087, dark, 0.097, 14)
  rod(fore, vec(0, -0.236, 0), vec(0, -0.223, 0), 0.097, gold, 0.098, 14)
  oval(fore, side * 0.096, -0.226, 0, 0.014, 0.023, 0.022, brass)
  oval(fore, 0, -0.303, -0.008, 0.065, 0.086, 0.056, cord)
  oval(fore, -side * 0.036, -0.294, -0.056, 0.027, 0.042, 0.024, leather)
  join(arm, parent, side * 0.217, 1.342, 0)
  join(fore, arm, 0, -0.27)
  arm.rotation.z = side * 0.16
  fore.rotation.x = side > 0 ? 1.22 : 0.3
  return { arm, fore }
}
function scarf(parent, s, side) {
  const [, accent, edge] = fabrics[s.tint]
  const g = group(),
    d = side < 0 ? 0.238 : 0.368
  loft(
    g,
    [
      [-d, 0, 0.043, 0.057, 0.012],
      [-d * 0.73, 0, 0.035, 0.066, 0.016],
      [-d * 0.42, 0, 0.015, 0.064, 0.021],
      [0.01, 0, 0.005, 0.054, 0.034],
    ],
    accent,
  )
  for (let y of [0.9, 0.82]) box(g, 0, -d * y, 0.05, 0.12, 0.016, 0.024, edge)
  pin(g, 0, -d * 0.54, 0.044, 0.036, parchment)
  join(g, parent, side * 0.033 + 0.1, 1.427, 0.123)
  g.rotation.order = 'ZXY'
  return g
}

export function courier(parent, s) {
  const root = group(parent)
  const body = jacket(root, s)
  const { head, gaze } = face(body, s)
  const legs = [-1, 1].map((side) => leg(root, side, s))
  const [left, right] = [-1, 1].map((side) => sleeve(body, side, s))
  const lanternHook = group(right.fore)
  lanternHook.position.set(-0.015, -0.313, -0.035)
  lanternHook.scale.setScalar(0.83)
  const lamp = lantern(lanternHook)
  const tails = [-1, 1].map((side) => scarf(body, s, side))
  function animate(t, step = 0, speed = 0, rush = 0, action = 0, turn = 0, air = 0) {
    const stride = Math.cos(step - 0.88) * speed
    const sway = Math.sin(t * 2.61) * 0.043
    const rise = action * 0.86 + 0.07 * rush
    gaze.offset.x = ((1 - Math.round(blink(t) * 2) * 0.5) * 2) / 3
    left.arm.rotation.x = sway + 0.36 * stride
    left.fore.rotation.x = 0.234 + 0.19 * speed + sway + 0.38 * air
    right.arm.rotation.x = -0.058 - sway - 0.129 * stride + rise * 0.72
    right.fore.rotation.x = 1.018 + rise * 0.23 + 0.108 * speed
    right.arm.rotation.z = 0.154 + rise * 0.23 + 0.12 * air
    lamp.quaternion
      .copy(body.quaternion)
      .multiply(right.arm.quaternion)
      .multiply(right.fore.quaternion)
      .invert()
    lamp.rotateX(sway + 0.26 * stride - 0.29 * action)
    lamp.rotateZ(turn * 0.54)
    lamp.rotateY(-turn + 0.33 * Math.sin(t * 1.43))
    for (let i = 0; i < tails.length; i++) {
      const tail = tails[i]
      tail.rotation.z = (i ? 1 : -1) * 0.116 + 0.203 + 0.12 * Math.sin(t * 2.7 + i) - turn
      tail.rotation.x =
        -0.69 - speed * 0.614 - 0.089 * stride - 0.21 * rush - 0.133 * Math.sin(t * 3.82 + i) - air * 0.2
    }
  }
  function preview(t, raise = 0) {
    body.position.y = Math.sin(t * 2.62) * 0.009
    body.rotation.y = 0.07 * Math.sin(t * 1.38)
    head.rotation.x = -0.058 + 0.045 * Math.sin(t * 2.31)
    head.rotation.z = 0.074 + 0.05 * Math.sin(t * 1.28)
    head.rotation.y = -0.12 * Math.sin(t * 1.38)
    animate(t, 0, 0, 0, raise)
  }
  const joints = []
  root.traverse((o) => {
    if (o.isMesh) joints.push(o)
  })
  return { root, body, head, legs, joints, animate, preview, lamp, left }
}
// Reuse the same eight-sided lamp in first person. Its pivot is the
// top of the bail even when the wrist is out of frame on a phone.
export function carry(parent, s) {
  const hand = group(parent)
  const arm = group()
  const [, base, dark, trim] = coats[s.coat]
  const sleeve = group(arm)
  sleeve.rotation.z = 0.645
  sleeve.position.set(0.063, -0.025, 0.078)
  sleeve.rotation.x = -0.778
  loft(
    sleeve,
    [
      [-0.752, 0.023, 0, 0.156, 0.161],
      [-0.37, 0.015, 0, 0.123, 0.14],
      [-0.288, 0, 0, 0.127, 0.128],
      [-0.231, 0, 0, 0.133, 0.136],
    ],
    base,
    20,
  )
  rod(sleeve, vec(0, -0.314, 0), vec(0, -0.304, 0), 0.139, trim, 0.14, 24)
  rod(sleeve, vec(0, -0.244, 0), vec(0, -0.211, 0), 0.151, brass, 0.15, 24)
  rod(sleeve, vec(0, -0.216, 0), vec(0, -0.094, 0), 0.147, dark, 0.101, 24)
  rod(sleeve, vec(0, -0.131, 0), vec(0, -0.12, 0), 0.119, gold, 0.122, 24)
  for (let i = 0; i < 18; i++) {
    const a = (circle * i) / 18
    oval(sleeve, Math.sin(a) * 0.136, -0.187, Math.cos(a) * 0.136, 0.007, 0.011, 0.006, stitch)
  }
  pin(sleeve, 0, -0.172, 0.139, 0.047, gold)
  // Wrapped fingers and a separate thumb meet at the brass hoop.
  oval(sleeve, 0, -0.06, 0, 0.088, 0.155, 0.085, cord)
  rod(sleeve, vec(0, -0.06, 0), vec(0, -0.044, 0), 0.089, leather, 0.089, 20)
  oval(arm, 0.037, 0.033, 0.061, 0.108, 0.093, 0.072, cord)
  oval(arm, 0.038, 0.093, 0.047, 0.086, 0.036, 0.054, leather)
  curve(
    arm,
    0.004,
    stitch,
    [-0.028, 0.072, 0.109],
    [0.018, 0.095, 0.119],
    [0.07, 0.091, 0.116],
    [0.108, 0.052, 0.107],
  )
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.042
    oval(arm, x, 0.016 - i * 0.003, -0.02, 0.028, 0.061, 0.046, leather).rotation.x = -0.486
    oval(arm, x, -0.026 - i * 0.002, 0.008, 0.025, 0.027, 0.037, cord)
  }
  oval(arm, -0.048, 0.034, 0.091, 0.032, 0.033, 0.081, leather).rotation.x = -0.77
  join(arm, hand)
  const light = lantern(hand)
  return { hand, light }
}
