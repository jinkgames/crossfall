import * as T from 'three'
import { group, rod, mesh, vec } from './world.js'
import { loft, oval } from './models.js'
import { blink, brass, curve, eyes, gold, join, parchment, pin } from './felt.js'

const berry = 0x4d2b42,
  mink = 0x713f42,
  peach = 0xffad71,
  marmalade = 0xff8118,
  plum = 0x47243d,
  sage = 0x327169,
  lime = 0x94ce43,
  pink = 0xe97569

function wing(root, s) {
  const g = group()
  const shape = new T.Shape()
  shape.moveTo(0, 0.064)
  shape.quadraticCurveTo(0.272 * s, 0.51, 0.445 * s, 0.456)
  shape.quadraticCurveTo(0.789 * s, 0.392, 0.904 * s, -0.05)
  shape.quadraticCurveTo(0.67 * s, 0.076, 0.593 * s, -0.153)
  shape.quadraticCurveTo(0.406 * s, 0.031, 0.323 * s, -0.217)
  shape.quadraticCurveTo(0.152 * s, -0.07, 0, -0.227)
  shape.closePath()
  mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.018,
      bevelSize: 0.012,
      bevelThickness: 0.009,
      bevelSegments: 1,
      curveSegments: 6,
    }),
    new T.MeshStandardMaterial({ color: 0xa94555 }),
    g,
    0,
    0,
    0,
  )
  const tip = [s * 0.45, 0.452, 0]
  curve(g, 0.029, berry, [0, 0, 0], tip, [s * 0.73, 0.28, 0], [s * 0.901, -0.05, 0])
  for (const [x, y] of [
    [0.595, -0.15],
    [0.321, -0.217],
    [0, -0.227],
  ]) {
    curve(g, 0.016, plum, tip, [(s * (0.45 + x)) / 2, 0.214, -0.03], [s * x, y, -0.009])
  }
  oval(g, 0.439 * s, 0.463, 0, 0.057, 0.052, 0.05, mink)
  rod(g, vec(s * 0.438, 0.481, 0), vec(s * 0.46, 0.568, 0), 0.03, parchment, 0.002, 7)
  pin(g, 0.189 * s, 0.036, -0.033, 0.057, gold)
  return join(g, root, 0.119 * s, 0.497, 0.089)
}
export function fig(parent) {
  const root = group(parent),
    flit = group(root),
    body = group()
  oval(body, 0, 0.35, 0, 0.282, 0.323, 0.211, berry)
  loft(
    body,
    [
      [0.173, 0, 0, 0.246, 0.208],
      [0.309, 0, 0, 0.28, 0.23],
      [0.52, 0, 0, 0.221, 0.19],
    ],
    sage,
    22,
  )
  hoopStitch(body)
  for (const s of [-1, 1]) {
    oval(body, s * 0.117, 0.099, -0.066, 0.079, 0.089, 0.108, plum)
    for (let j = 0; j < 3; j++)
      oval(body, s * (0.079 + 0.037 * j), 0.076, -0.159, 0.024, 0.038, 0.035, mink)
    rod(body, vec(0.112 * s, 0.361, -0.196), vec(s * 0.165, 0.527, -0.146), 0.031, 0xc58551, 0.033, 7)
    oval(body, s * 0.109, 0.36, -0.222, 0.033, 0.033, 0.019, brass)
    oval(body, s * 0.112, 0.526, -0.094, 0.181, 0.093, 0.155, peach).rotation.z = s * 0.426
  }
  oval(body, 0, 0.48, -0.141, 0.093, 0.106, 0.134, peach)
  oval(body, 0, 0.278, -0.221, 0.091, 0.071, 0.021, 0x22574c)
  pin(body, 0, 0.278, -0.25, 0.044, gold)
  join(body, flit)
  const head = group()
  oval(head, 0, 0.188, 0, 0.387, 0.318, 0.336, berry)
  for (const s of [-1, 1]) {
    oval(head, s * 0.148, 0.162, -0.201, 0.205, 0.189, 0.142, mink)
    oval(head, s * 0.148, 0.243, -0.327, 0.063, 0.017, 0.028, peach).rotation.z = -s * 0.191
    oval(head, s * 0.237, 0.076, -0.31, 0.049, 0.021, 0.014, pink)
    oval(head, s * 0.045, 0.092, -0.317, 0.102, 0.079, 0.084, peach)
    rod(head, vec(s * 0.059, 0.042, -0.377), vec(s * 0.056, -0.011, -0.368), 0.022, parchment, 0.002, 7)
    curve(head, 0.009, plum, [0, 0.086, -0.402], [s * 0.03, 0.059, -0.396], [s * 0.085, 0.063, -0.397])
  }
  oval(head, 0, 0.127, -0.396, 0.064, 0.04, 0.028, plum)
  oval(head, 0.017, 0.144, -0.424, 0.014, 0.007, 0.003, pink)
  loft(
    head,
    [
      [0.43, 0, -0.048, 0.208, 0.217],
      [0.493, 0, -0.056, 0.249, 0.223],
      [0.557, 0, -0.07, 0.245, 0.216],
      [0.621, 0, -0.078, 0.16, 0.144],
      [0.642, 0, -0.08, 0.064, 0.077],
      [0.636, 0, -0.08, 0, 0],
    ],
    marmalade,
    25,
  )
  for (let i = -1; i < 2; i++)
    curve(
      head,
      0.0044,
      brass,
      ...[
        [0.44, 0.22],
        [0.495, 0.25],
        [0.555, 0.247],
        [0.62, 0.16],
        [0.64, 0.073],
      ].map(([y, d]) => [
        d * Math.sin(i * 0.89),
        y,
        -0.053 - (y - 0.44) * 0.125 - d * 0.913 * Math.cos(i * 0.89),
      ]),
    )
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    oval(
      head,
      0.141 + 0.049 * Math.sin(a),
      0.516 + 0.049 * Math.cos(a),
      -0.25 + 0.021 * Math.sin(a),
      0.032,
      0.047,
      0.023,
      parchment,
    ).rotation.z = -a
  }
  oval(head, 0.141, 0.516, -0.279, 0.033, 0.035, 0.019, brass)
  curve(head, 0.02, sage, [0, 0.582, -0.08], [0.012, 0.653, -0.083], [0.087, 0.711, -0.092])
  oval(head, -0.094, 0.65, -0.07, 0.131, 0.045, 0.058, lime).rotation.z = -0.291
  join(head, flit, 0, 0.532, 0)
  const gaze = eyes(head, 0.151, 0.154, -0.336, 0.069, 0xbe5721)
  const ears = [],
    wings = []
  for (const s of [-1, 1]) {
    const g = group()
    oval(g, 0, 0.13, 0, 0.147, 0.251, 0.081, berry)
    oval(g, 0, 0.14, -0.032, 0.106, 0.189, 0.064, pink)
    oval(g, -s * 0.022, 0.065, -0.048, 0.054, 0.092, 0.065, 0xaf5254)
    ears.push(join(g, head, s * 0.263, 0.323, 0.017))
    wings.push(wing(flit, s))
  }
  function wake(t, awake = 1) {
    const beat = Math.sin(t * 11.32)
    flit.position.y = 0.177 * awake + 0.072 * awake * Math.sin(t * 5.66)
    flit.rotation.x = 0.16 * (1 - awake) + 0.063 * beat * awake
    gaze.scale.y = 0.073 + awake * (blink(t) - 0.073)
    head.rotation.x = -0.41 + 0.53 * awake + 0.065 * Math.sin(2.67 * t)
    head.rotation.z = 0.13 * Math.sin(t * 1.67) + 0.207 * (1 - awake)
    head.rotation.y = 0.134 * awake * Math.cos(t * 2.21)
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      ears[i].rotation.z = -s * (0.59 + 0.162 * Math.sin(t * 4.03 + i) + 0.57 * (1 - awake))
      wings[i].rotation.set(
        0.171,
        s * (1.24 * (1 - awake) - 0.161 + 0.582 * awake * beat),
        s * (-1.18 * (1 - awake) + 0.422 * Math.sin(11.32 * t + 0.53) * awake),
        'ZXY',
      )
    }
  }
  return {
    root,
    wake,
    preview(t) {
      root.scale.setScalar(1.11)
      wake(t)
    },
  }
}
function hoopStitch(g) {
  const p = []
  for (let i = -6; i <= 6; i++)
    p.push([0.262 * Math.sin(0.239 * i), 0.233, -0.226 * Math.cos(0.239 * i)])
  curve(g, 0.009, 0x8fceb1, ...p)
}
