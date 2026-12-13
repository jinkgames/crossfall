import { group, rod, vec } from './world.js'
import { loft, oval } from './models.js'
import { blink, brass, curve, eyes, hoop, join, parchment, gold, cord, pin } from './felt.js'

const fur = 0xcf6535,
  amber = 0xee8647,
  mouse = 0x442938,
  pink = 0xff9074,
  pine = 0x176856,
  bark = 0x7f3a26

function twig(g, s, points, r) {
  let a = points[0]
  for (let i = 1; i < points.length; i++) {
    let b = points[i]
    const start = r * (1 - (0.63 * (i - 1)) / (points.length - 1))
    const end = r * (1 - (0.63 * i) / (points.length - 1))
    const p = vec(s * a[0], a[1], a[2])
    const q = vec(s * b[0], b[1], b[2])
    rod(g, p, q, start, bark, end, 9)
    oval(g, q.x, q.y, q.z, end, end, end, bark)
    a = b
  }
}
export function laurel(parent) {
  const root = group(parent),
    body = group()
  for (let s of [-1, 1]) {
    const x = 0.109 * s
    oval(body, x, 0.071, -0.062, 0.081, 0.068, 0.126, mouse)
    rod(body, vec(x, 0.088, -0.014), vec(x, 0.394, 0), 0.069, amber, 0.09, 10)
    rod(body, vec(x, 0.108, -0.019), vec(x, 0.147, -0.022), 0.073, parchment, 0.073, 10)
  }
  loft(
    body,
    [
      [0.25, 0, 0, 0.253, 0.228],
      [0.307, 0, 0, 0.247, 0.213],
      [0.485, 0, 0, 0.204, 0.178],
      [0.625, 0, 0, 0.179, 0.173],
      [0.695, 0, 0, 0.14, 0.134],
    ],
    pine,
    22,
  )
  hoop(body, 0, 0.269, 0, 0.254, 0.015, gold, true).scale.y = 0.941
  for (let i = 0; i < 13; i++) {
    const a = 0.483 * i
    oval(
      body,
      0.199 * Math.sin(a),
      0.572 - 0.02 * Math.cos(i * 2),
      0.171 * Math.cos(a),
      0.096,
      0.072,
      0.079,
      0x2b966e,
    )
  }
  oval(body, 0, 0.61, -0.034, 0.209, 0.134, 0.19, parchment)
  hoop(body, 0, 0.636, 0, 0.19, 0.06, 0x9d2921, true)
  for (let s of [-1, 1]) {
    const ribbon = oval(body, s * 0.071, 0.551, -0.256, 0.092, 0.045, 0.032, 0xb4322d)
    ribbon.rotation.z = s * 0.322
  }
  for (let i = 0; i < 2; i++) oval(body, 0, 0.32 + 0.077 * i, -0.213, 0.018, 0.018, 0.022, gold)
  oval(body, 0, 0.537, -0.286, 0.054, 0.055, 0.037, brass)
  hoop(body, 0, 0.536, -0.29, 0.054, 0.007, gold)
  pin(body, 0, 0.536, -0.323, 0.039, parchment)
  oval(body, 0, 0.339, 0.239, 0.099, 0.133, 0.112, parchment).rotation.x = -0.389
  join(body, root)
  const head = group()
  oval(head, 0, 0.211, -0.025, 0.348, 0.324, 0.303, fur)
  oval(head, 0, 0.133, -0.211, 0.303, 0.146, 0.16, parchment)
  for (const s of [-1, 1]) {
    oval(head, s * 0.153, 0.281, -0.283, 0.059, 0.012, 0.021, cord).rotation.z = -s * 0.287
    oval(head, s * 0.208, 0.095, -0.315, 0.041, 0.017, 0.016, pink).rotation.y = -s * 0.48
    oval(head, s * 0.057, 0.061, -0.277, 0.085, 0.051, 0.082, parchment)
    for (let i = 0; i < 3; i++) {
      const x = s * (0.142 + i * 0.044)
      oval(head, x, 0.391 - i * 0.04, -0.222 + i * 0.009, 0.018, 0.024, 0.025, parchment)
    }
  }
  oval(head, 0, 0.08, -0.305, 0.133, 0.108, 0.123, parchment)
  oval(head, 0, 0.139, -0.398, 0.079, 0.048, 0.043, mouse)
  oval(head, 0.019, 0.156, -0.437, 0.031, 0.009, 0.006, 0xc18e80)
  curve(head, 0.008, cord, [-0.052, 0.071, -0.422], [0, 0.053, -0.426], [0.051, 0.071, -0.416])
  for (const s of [-1, 1]) {
    twig(
      head,
      s,
      [
        [0.133, 0.43, 0.009],
        [0.217, 0.591, 0],
        [0.329, 0.677, 0.024],
        [0.378, 0.809, 0.034],
        [0.347, 0.885, 0.059],
      ],
      0.048,
    )
    twig(
      head,
      s,
      [
        [0.219, 0.577, 0.01],
        [0.174, 0.681, -0.026],
        [0.17, 0.773, -0.032],
      ],
      0.034,
    )
    twig(
      head,
      s,
      [
        [0.334, 0.701, 0.018],
        [0.484, 0.749, 0.015],
        [0.55, 0.83, 0.041],
      ],
      0.037,
    )
    oval(head, s * 0.366, 0.826, 0.018, 0.079, 0.032, 0.033, 0x78a934).rotation.z = s * 0.287
    oval(head, s * 0.522, 0.787, 0.034, 0.034, 0.079, 0.03, 0xa4c849).rotation.z = -s * 1.06
  }
  for (let j = 0; j < 4; j++)
    oval(head, (j - 1.5) * 0.076, 0.468, -0.123, 0.061, 0.06, 0.134, amber).rotation.z = -0.37
  join(head, body, 0, 0.663, -0.003)
  const gaze = eyes(head, 0.151, 0.179, -0.343, 0.061, 0x246050)
  const ears = [],
    arms = []
  for (const s of [-1, 1]) {
    const ear = group()
    loft(
      ear,
      [
        [0, 0, 0, 0.061, 0.058],
        [0.127, 0, 0, 0.109, 0.079],
        [0.207, 0, 0, 0.074, 0.052],
        [0.329, 0, 0, 0.003, 0.003],
      ],
      fur,
      16,
    )
    oval(ear, 0, 0.134, -0.051, 0.072, 0.124, 0.037, pink)
    oval(ear, 0, 0.125, -0.074, 0.046, 0.082, 0.024, 0x9e3d38)
    ears.push(join(ear, head, 0.261 * s, 0.303, -0.001))
    const arm = group()
    oval(arm, 0, -0.115, 0, 0.081, 0.129, 0.086, pine)
    oval(arm, 0, -0.24, 0, 0.066, 0.068, 0.073, mouse)
    rod(arm, vec(0, -0.206, 0), vec(0, -0.166, 0), 0.078, parchment, 0.077, 12)
    arms.push(join(arm, body, 0.191 * s, 0.527, -0.01))
  }
  const pendant = group()
  hoop(pendant, 0, -0.084, 0, 0.041, 0.008, brass)
  oval(pendant, 0, -0.163, 0, 0.069, 0.065, 0.067, brass)
  hoop(pendant, 0, -0.159, 0, 0.064, 0.008, gold, true)
  pin(pendant, 0, -0.153, -0.069, 0.043, parchment)
  join(pendant, head, -0.427, 0.742, -0.027)
  function wake(t, awake = 1) {
    const sleep = 1 - awake
    const nod = 0.5 + 0.5 * Math.sin(t * 3.8)
    gaze.scale.y = 0.05 + awake * (blink(t) - 0.05)
    body.scale.y = 0.91 + 0.087 * awake + 0.038 * nod
    head.rotation.x = -0.443 * sleep + 0.129 * awake + 0.087 * nod
    head.rotation.y = 0.183 * Math.sin(t * 1.64)
    head.rotation.z = 0.087 * Math.sin(t * 2.23) + 0.154 * sleep
    pendant.rotation.x = -head.rotation.x
    pendant.rotation.z = 0.237 * Math.sin(t * 4.3) - head.rotation.z
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      ears[i].rotation.z = -s * (1.104 + 0.734 * sleep + 0.151 * Math.sin(t * 4.3 + i))
      arms[i].rotation.set(
        0.371 + 0.462 * sleep + 0.28 * nod,
        0,
        s * (0.286 + awake * Math.max(0, Math.sin(t * 2 + i)) * 0.96),
      )
    }
  }
  return {
    root,
    wake,
    preview(t) {
      root.scale.setScalar(1.17)
      wake(t)
    },
  }
}
