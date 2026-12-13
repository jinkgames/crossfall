import { box, group, rod, vec } from './world.js'
import { loft, oval } from './models.js'
import { hoop, curve, eyes, blink, join, gold, ink, brass, cord, parchment } from './felt.js'

const biscuit = 0xe09c67,
  cream = 0xffe5b9,
  pink = 0xf39087,
  night = 0x22557b,
  sky = 0x4980a7,
  copper = 0xd36b38
export function bram(parent) {
  const root = group(parent)
  const coat = group()
  for (const i of [-1, 1]) {
    oval(coat, 0.168 * i, 0.088, -0.057, 0.141, 0.094, 0.201, cream)
    for (let j = 0; j < 3; j++)
      oval(coat, i * 0.17 + 0.056 * (j - 1), 0.101, -0.202, 0.046, 0.058, 0.067, parchment)
  }
  oval(coat, 0, 0.31, 0.012, 0.312, 0.271, 0.287, biscuit)
  oval(coat, 0, 0.269, 0.248, 0.151, 0.158, 0.178, parchment)
  loft(
    coat,
    [
      [0.279, 0, 0, 0.333, 0.31],
      [0.398, 0, 0, 0.326, 0.292],
      [0.543, 0, 0, 0.295, 0.243],
      [0.644, 0, 0, 0.207, 0.173],
    ],
    night,
    25,
  )
  loft(
    coat,
    [
      [0.261, 0, 0, 0.34, 0.317],
      [0.289, 0, 0, 0.34, 0.318],
    ],
    brass,
    25,
  )
  loft(
    coat,
    [
      [0.571, 0, 0, 0.298, 0.268],
      [0.648, 0, 0, 0.211, 0.213],
      [0.667, 0, 0, 0.172, 0.172],
    ],
    sky,
    20,
  )
  for (let i = 0; i < 3; i++) {
    const y = 0.327 + 0.087 * i,
      z = -0.308 + i * 0.02
    for (let k of [-1, 1]) oval(coat, k * 0.084, y, z, 0.025, 0.022, 0.019, gold)
    curve(coat, 0.009, brass, [-0.084, y, z], [0, y - 0.023, z - 0.017], [0.084, y, z])
  }
  for (const side of [-1, 1]) {
    const tie = oval(coat, side * 0.074, 0.595, -0.253, 0.102, 0.055, 0.041, 0xc03a2f)
    tie.rotation.z = side * 0.267
  }
  oval(coat, 0, 0.59, -0.28, 0.05, 0.052, 0.03, copper)
  join(coat, root)
  const head = group()
  oval(head, 0, 0.204, -0.059, 0.399, 0.359, 0.353, biscuit)
  for (let s of [-1, 1]) {
    oval(head, s * 0.113, 0.074, -0.221, 0.233, 0.152, 0.195, cream)
    oval(head, s * 0.144, 0.316, -0.357, 0.07, 0.018, 0.023, cord).rotation.z = -s * 0.27
    for (let i = 0; i < 3; i++) {
      const q = i - 1
      curve(
        head,
        0.004,
        cream,
        [0.223 * s, 0.095 + q * 0.034, -0.366],
        [0.34 * s, 0.11 + q * 0.05, -0.324],
        [0.495 * s, 0.123 + q * 0.074, -0.275],
      )
    }
    oval(head, s * 0.261, 0.111, -0.349, 0.054, 0.024, 0.014, pink)
    hoop(head, 0.151 * s, 0.201, -0.421, 0.122, 0.013, brass).rotation.y = -s * 0.22
    curve(
      head,
      0.009,
      brass,
      [s * 0.266, 0.202, -0.399],
      [s * 0.342, 0.224, -0.269],
      [s * 0.397, 0.266, 0.019],
    )
  }
  curve(head, 0.011, gold, [-0.031, 0.221, -0.441], [0, 0.23, -0.448], [0.031, 0.221, -0.441])
  oval(head, 0, 0.097, -0.418, 0.054, 0.034, 0.03, 0x622c32)
  oval(head, 0.016, 0.112, -0.443, 0.014, 0.008, 0.006, pink)
  for (let s of [-1, 1])
    curve(
      head,
      0.006,
      cord,
      [0, 0.074, -0.426],
      [s * 0.011, 0.04, -0.421],
      [s * 0.048, 0.027, -0.412],
      [s * 0.082, 0.043, -0.414],
    )
  // Letter carrier's cap with a tiny winged stamp.
  const cap = group(head)
  cap.position.set(0.026, 0.467, -0.158)
  cap.rotation.set(0.123, 0, -0.113)
  oval(cap, 0, 0.012, 0, 0.274, 0.066, 0.231, ink)
  oval(cap, 0, -0.012, -0.167, 0.249, 0.016, 0.127, brass)
  oval(cap, 0, 0.087, -0.011, 0.297, 0.097, 0.264, night)
  rod(cap, vec(0, 0.063, -0.241), vec(0, 0.063, -0.287), 0.072, brass, 0.073, 18)
  box(cap, 0, 0.069, -0.291, 0.092, 0.066, 0.014, parchment)
  curve(cap, 0.009, copper, [-0.044, 0.099, -0.301], [0, 0.069, -0.301], [0.044, 0.099, -0.301])
  join(head, coat, 0, 0.637, 0)
  const gaze = eyes(head, 0.142, 0.217, -0.38, 0.051, 0x805048)
  const ears = [],
    paws = []
  for (const s of [-1, 1]) {
    const ear = group()
    oval(ear, 0, 0.21, 0, 0.124, 0.369, 0.086, biscuit)
    oval(ear, 0, 0.233, -0.046, 0.089, 0.289, 0.049, pink)
    oval(ear, 0, 0.244, -0.079, 0.036, 0.182, 0.021, 0xcc7064)
    join(ear, head, s * 0.191, 0.457, 0.044)
    ears.push(ear)
    const paw = group()
    oval(paw, 0, -0.06, 0, 0.126, 0.158, 0.119, night)
    rod(paw, vec(0, -0.202, 0), vec(0, -0.152, 0), 0.111, gold, 0.114, 16)
    oval(paw, 0, -0.251, 0, 0.1, 0.114, 0.1, cream)
    join(paw, coat, s * 0.264, 0.526, -0.032)
    paws.push(paw)
  }
  function wake(t, awake = 1) {
    const asleep = 1 - awake
    const ease = 0.5 + 0.5 * Math.sin(t * 2.77)
    gaze.scale.y = 0.06 + awake * (blink(t) - 0.06)
    head.rotation.x = -0.56 * asleep + 0.108 * awake + Math.sin(t * 2.891) * 0.075
    head.rotation.z = 0.078 * Math.cos(t * 2) + 0.157 * asleep
    head.rotation.y = 0.13 * Math.sin(t * 2.62)
    coat.scale.y = 0.91 + 0.09 * awake + 0.031 * ease
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      ears[i].rotation.z = -s * (0.38 + asleep * 0.89 + 0.13 * Math.cos(t * 2.48 + i))
      ears[i].rotation.x = -0.14 + 0.158 * Math.sin(t * 3 + i)
      const hello = awake * Math.max(0, Math.sin(t * 1.55)) ** 2 * (i ? 1 : 0)
      paws[i].rotation.set(
        0.51 + asleep * 0.51 + 0.054 * ease,
        0,
        s * (0.317 + hello * (1.81 + 0.27 * Math.sin(t * 14))),
      )
    }
  }
  return {
    root,
    wake,
    preview(t) {
      root.scale.setScalar(1.21)
      wake(t)
    },
  }
}
