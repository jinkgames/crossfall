import { group, vec, rod } from './world.js'
import { loft, oval } from './models.js'
import { blink, brass, circle, curve, eyes, hoop, join, parchment, gold, pin } from './felt.js'

const plum = 0x593972,
  dusk = 0x342459,
  iris = 0x8855b5,
  lilac = 0xbe93e8,
  quill = 0x6856a9,
  cream = 0xffe9b7,
  cheek = 0xf99883,
  orange = 0xf78024,
  teal = 0x11bea9

function watch(g) {
  hoop(g, 0, -0.113, -0.025, 0.096, 0.014, brass)
  oval(g, 0, -0.113, -0.019, 0.089, 0.089, 0.018, dusk)
  hoop(g, 0, 0, 0, 0.023, 0.009, gold)
  for (let i = 0; i < 12; i++) {
    const a = (circle * i) / 12
    oval(g, 0.075 * Math.sin(a), -0.113 + 0.075 * Math.cos(a), -0.031, 0.006, 0.006, 0.005, gold)
  }
  const base = vec(0, -0.113, -0.039)
  rod(g, base, vec(-0.064, -0.127, -0.039), 0.005, parchment)
  rod(g, base, vec(-0.033, -0.14, -0.039), 0.007, gold)
  oval(g, 0, -0.113, -0.046, 0.011, 0.011, 0.006, teal)
}

function face(g) {
  oval(g, 0, 0.044, 0, 0.421, 0.388, 0.354, quill)
  oval(g, 0, -0.081, -0.094, 0.396, 0.256, 0.311, cream)
  for (const s of [-1, 1]) {
    const fan = group(g)
    fan.position.set(0.254 * s, 0.259, 0)
    fan.rotation.z = -0.881 * s
    loft(
      fan,
      [
        [-0.068, 0, 0, 0.122, 0.094],
        [0.12, 0.04 * s, 0.016, 0.1, 0.064],
        [0.228, 0, 0.037, 0.057, 0.035],
        [0.289, -0.026 * s, 0.05, 0.004, 0.004],
      ],
      quill,
      14,
    )
    oval(fan, 0.034 * s, 0.12, -0.041, 0.064, 0.104, 0.03, lilac)
    oval(g, 0.183 * s, 0.004, -0.163, 0.236, 0.251, 0.23, cream)
    oval(g, 0.171 * s, 0.034, -0.26, 0.207, 0.18, 0.137, parchment)
    oval(g, 0.217 * s, -0.126, -0.365, 0.049, 0.023, 0.013, cheek).rotation.y = -s * 0.433
    // Brows rise into two soft heart-shaped tufts.
    oval(g, 0.114 * s, 0.232, -0.267, 0.057, 0.105, 0.037, lilac).rotation.z = -0.742 * s
    oval(g, 0.222 * s, 0.254, -0.198, 0.065, 0.111, 0.05, lilac).rotation.z = -0.859 * s
    const ring = group(g)
    ring.position.set(0.17 * s, 0.04, -0.441)
    ring.rotation.y = -s * 0.255
    hoop(ring, 0, 0, 0, 0.152, 0.016, brass)
    hoop(ring, 0, 0, -0.011, 0.151, 0.006, gold)
    oval(ring, s * 0.154, 0, 0, 0.029, 0.023, 0.025, gold)
    rod(ring, vec(s * 0.154, 0, 0), vec(0.171 * s, 0, 0.274), 0.011, brass)
    pin(ring, s * 0.106, 0.111, -0.026, 0.042, gold)
  }
  curve(g, 0.012, brass, [-0.024, 0.05, -0.477], [0, 0.069, -0.475], [0.024, 0.05, -0.477])
  loft(
    g,
    [
      [-0.117, 0, -0.482, 0.004, 0.007],
      [-0.062, 0, -0.445, 0.052, 0.059],
      [-0.018, 0, -0.418, 0.069, 0.062],
      [0.015, 0, -0.394, 0.014, 0.039],
    ],
    orange,
    11,
  )
  // An observatory dome fastened with a compass rose.
  const cap = group(g)
  cap.position.set(0, 0.327, -0.043)
  oval(cap, 0, 0, 0, 0.298, 0.168, 0.281, dusk)
  hoop(cap, 0, 0.04, 0, 0.295, 0.021, brass, true).scale.y = 0.943
  for (let i = 0; i < 8; i++) {
    const a = (i * circle) / 8
    const ray = group(cap)
    ray.rotation.y = a
    curve(ray, 0.009, gold, [0, 0.041, -0.28], [0, 0.116, -0.211], [0, 0.161, -0.097], [0, 0.167, 0])
  }
  hoop(cap, 0, 0.266, 0, 0.096, 0.012, gold)
  pin(cap, 0, 0.266, 0, 0.077, brass)
  oval(cap, 0, 0.168, 0, 0.047, 0.045, 0.047, teal)
}

export function ione(parent) {
  const root = group(parent)
  const body = group()
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const x = (0.117 + 0.053 * i) * s
      oval(body, x, 0.068, -0.113, 0.039, 0.061, 0.108, orange)
    }
    oval(body, 0.29 * s, 0.267, 0.231, 0.083, 0.276, 0.067, plum).rotation.z = 0.135 * s
  }
  oval(body, 0, 0.362, 0, 0.314, 0.33, 0.253, iris)
  oval(body, 0, 0.296, -0.135, 0.247, 0.223, 0.14, parchment)
  for (let i = -1; i <= 1; i++)
    oval(body, 0.128 * i, 0.182 + 0.009 * Math.abs(i), -0.255, 0.016, 0.026, 0.011, brass)
  loft(
    body,
    [
      [0.357, 0, 0, 0.339, 0.282],
      [0.396, 0, 0, 0.355, 0.291],
      [0.539, 0, 0, 0.265, 0.236],
      [0.573, 0, 0, 0.236, 0.22],
    ],
    dusk,
    26,
  )
  hoop(body, 0, 0.381, 0, 0.349, 0.013, gold, true).scale.y = 0.862
  for (const s of [-1, 1]) {
    curve(
      body,
      0.007,
      gold,
      [0, 0.401, -0.293],
      [0.119 * s, 0.419, -0.265],
      [0.203 * s, 0.477, -0.178],
      [0.213 * s, 0.534, -0.099],
    )
    pin(body, 0.164 * s, 0.47, -0.233, 0.036, teal)
  }
  oval(body, 0, 0.43, -0.301, 0.043, 0.043, 0.025, brass)
  oval(body, 0, 0.43, -0.318, 0.029, 0.029, 0.02, teal)
  join(body, root)
  const charm = group()
  watch(charm)
  join(charm, body, 0, 0.388, -0.316)
  const head = group()
  face(head)
  join(head, body, 0, 0.833, -0.011)
  const gaze = eyes(head, 0.163, 0.041, -0.396, 0.089, 0x9e4c13)
  const wings = []
  for (const s of [-1, 1]) {
    const wing = group()
    oval(wing, 0, -0.119, 0, 0.112, 0.18, 0.183, quill)
    for (let j = 0; j < 5; j++) {
      const z = (2 - j) * 0.071,
        h = 0.083 + 0.02 * j
      oval(wing, 0.017 * s, -0.169 - 0.024 * j, z, 0.087, h, 0.071, j % 2 ? iris : lilac)
      oval(wing, 0.071 * s, -0.23 - 0.042 * j, z, 0.038, 0.052, 0.027, cream)
    }
    wings.push(join(wing, body, 0.291 * s, 0.498, 0))
  }
  function wake(t, awake = 1) {
    const sleep = 1 - awake
    gaze.scale.y = 0.066 + awake * (blink(t) - 0.066)
    const breath = Math.sin(3.26 * t)
    body.scale.y = 0.926 + 0.074 * awake + 0.023 * breath
    head.rotation.set(
      0.088 * awake - 0.401 * sleep + 0.044 * breath,
      0.276 * Math.sin(t * 1.47) * awake,
      0.098 * sleep + 0.158 * Math.sin(1.78 * t),
    )
    charm.rotation.z = 0.171 * Math.sin(3.16 * t)
    const spread = 0.14 + awake * (0.17 + 0.87 * Math.max(0, Math.sin(t * 1.97)))
    for (let i = 0; i < 2; i++)
      wings[i].rotation.set(0.13 + 0.09 * breath, 0.19 * (i ? 1 : -1), (i ? 1 : -1) * spread)
  }
  return {
    root,
    wake,
    preview(t) {
      root.scale.setScalar(1.197)
      wake(t)
    },
  }
}
