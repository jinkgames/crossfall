import { group, rod, vec } from './world.js'
import { loft, oval } from './models.js'
import { blink, curve, eyes, brass, hoop, join, parchment, gold, pin } from './felt.js'
const fur = 0x874032,
  toffee = 0xbf7244,
  nose = 0x341c2b,
  navy = 0x14304a,
  oilskin = 0xffb12c,
  cream = 0xffd296,
  coral = 0xe45534,
  water = 0x55d5d5

function cap(g) {
  const c = group(g)
  c.position.set(0.079, 0.477, -0.051)
  c.rotation.z = -0.118
  loft(
    c,
    [
      [-0.027, 0, 0, 0.244, 0.21],
      [0.038, 0, 0, 0.301, 0.261],
      [0.133, 0, 0, 0.251, 0.22],
      [0.156, 0, 0, 0.184, 0.186],
    ],
    0xfff8e5,
    22,
  )
  loft(
    c,
    [
      [-0.047, 0, 0, 0.245, 0.22],
      [0.041, 0, 0, 0.296, 0.26],
    ],
    navy,
    22,
  )
  hoop(c, 0, 0.02, 0, 0.279, 0.014, brass, true).scale.y = 0.918
  const anchor = group(c)
  anchor.position.set(0, 0.094, -0.248)
  anchor.rotation.x = -0.18
  oval(anchor, 0, 0, 0, 0.061, 0.062, 0.031, navy)
  hoop(anchor, 0, 0.022, -0.031, 0.013, 0.005, brass)
  curve(anchor, 0.005, brass, [-0.03, -0.007, -0.029], [0, -0.036, -0.029], [0.03, -0.007, -0.029])
  rod(anchor, vec(0, -0.035, -0.029), vec(0, 0.011, -0.029), 0.006, brass, 0.006, 6)
}
export function moss(parent) {
  const root = group(parent),
    coat = group()
  oval(coat, 0, 0.246, 0.04, 0.325, 0.227, 0.307, fur)
  for (const s of [-1, 1]) {
    const paw = group(coat)
    paw.position.set(s * 0.222, 0.094, -0.139)
    paw.rotation.y = -s * 0.42
    oval(paw, 0, 0, 0, 0.11, 0.096, 0.176, fur)
    for (let i = -1; i < 2; i++) oval(paw, 0.058 * i, 0.014, -0.13, 0.05, 0.066, 0.061, toffee)
  }
  loft(
    coat,
    [
      [0.241, 0, 0, 0.347, 0.299],
      [0.326, 0, 0, 0.34, 0.286],
      [0.481, 0, 0, 0.303, 0.241],
      [0.633, 0, 0, 0.203, 0.181],
    ],
    oilskin,
    24,
  )
  for (const s of [-1, 1]) {
    oval(coat, s * 0.115, 0.561, -0.131, 0.185, 0.084, 0.16, 0xef7c19).rotation.z = s * 0.292
    oval(coat, s * 0.118, 0.594, -0.121, 0.168, 0.064, 0.141, oilskin).rotation.z = s * 0.212
  }
  for (let i = 0; i < 3; i++) {
    oval(coat, 0, 0.317 + i * 0.069, -0.288 + i * 0.019, 0.021, 0.021, 0.023, navy)
    oval(coat, 0, 0.321 + i * 0.069, -0.303 + i * 0.019, 0.012, 0.012, 0.009, gold)
  }
  hoop(coat, 0, 0.309, 0, 0.34, 0.013, navy, true).scale.y = 0.858
  hoop(coat, 0, 0.627, 0, 0.231, 0.041, navy, true)
  join(coat, root)
  const head = group()
  oval(head, 0, 0.208, -0.022, 0.421, 0.338, 0.377, fur)
  oval(head, 0, 0.148, -0.155, 0.379, 0.244, 0.281, toffee)
  for (const s of [-1, 1]) {
    oval(head, s * 0.369, 0.297, -0.021, 0.118, 0.117, 0.071, fur)
    oval(head, s * 0.386, 0.303, -0.063, 0.07, 0.08, 0.047, cream)
    oval(head, s * 0.133, 0.056, -0.295, 0.164, 0.118, 0.147, cream)
    oval(head, s * 0.121, 0.078, -0.382, 0.14, 0.094, 0.083, parchment)
    oval(head, s * 0.169, 0.281, -0.362, 0.061, 0.014, 0.021, fur).rotation.set(0, -s * 0.47, s * 0.23)
    for (let j = -1; j < 2; j++) {
      const y = 0.09 + 0.043 * j
      oval(head, s * (0.136 + j * 0.036), y, -0.465, 0.009, 0.01, 0.007, toffee)
      curve(
        head,
        0.0045,
        parchment,
        [s * 0.207, y, -0.434],
        [s * 0.36, y + 0.019 * j, -0.427],
        [s * (0.53 - 0.03 * j), y + 0.055 * j, -0.414],
      )
    }
    curve(head, 0.01, nose, [0, 0.079, -0.464], [s * 0.027, 0.037, -0.469], [s * 0.061, 0.065, -0.467])
  }
  oval(head, 0, 0.124, -0.439, 0.091, 0.054, 0.059, nose)
  oval(head, 0.032, 0.143, -0.492, 0.023, 0.011, 0.006, 0xf2adb1)
  cap(head)
  join(head, coat, 0, 0.58, 0.008)
  const gaze = eyes(head, 0.163, 0.196, -0.4, 0.056, 0x256e72)
  const arms = group()
  for (const s of [-1, 1]) {
    const q = group(arms)
    q.position.set(0.272 * s, 0.447, -0.168)
    q.rotation.y = s * 0.473
    oval(q, 0, 0, 0, 0.098, 0.098, 0.143, oilskin)
    rod(q, vec(0, 0, -0.094), vec(0, 0, -0.131), 0.099, navy, 0.098, 11)
    oval(q, 0, 0, -0.178, 0.087, 0.091, 0.087, fur)
  }
  for (let j = -3; j <= 3; j++) {
    const a = 0.293 * j
    oval(
      arms,
      0.096 * Math.sin(a),
      0.45 + 0.068 * Math.cos(a),
      -0.404,
      0.047,
      0.094,
      0.041,
      j % 2 ? 0xff9c71 : coral,
    ).rotation.z = -a
  }
  oval(arms, 0, 0.419, -0.455, 0.054, 0.056, 0.053, water)
  pin(arms, 0, 0.428, -0.509, 0.032, parchment)
  join(arms, coat)
  const tail = group()
  curve(tail, 0.085, fur, [0, 0, 0], [0.284, -0.033, 0.062], [0.516, 0, -0.056], [0.579, 0.078, -0.158])
  oval(tail, 0.568, 0.096, -0.174, 0.091, 0.119, 0.091, toffee)
  join(tail, coat, 0.056, 0.124, 0.211)
  function wake(t, awake = 1) {
    const sleep = 1 - awake
    const bob = Math.cos(3.72 * t)
    gaze.scale.y = 0.065 + awake * (blink(t) - 0.065)
    head.rotation.set(
      -0.431 * sleep + 0.117 * awake - 0.054 * bob,
      0.124 * Math.sin(t * 1.69),
      0.099 * Math.cos(1.99 * t) + 0.133 * sleep,
    )
    coat.scale.y = 0.917 + 0.083 * awake + 0.028 * bob
    arms.position.y = -0.11 * sleep - 0.059 - 0.047 * bob * awake
    arms.rotation.z = 0.088 * Math.sin(3.28 * t)
    tail.rotation.z = 0.316 * awake * (1 + Math.sin(6.81 * t))
  }
  return {
    root,
    wake,
    preview(t) {
      root.scale.setScalar(1.28)
      wake(t)
    },
  }
}
