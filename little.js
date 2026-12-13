import { box, group, rod, vec } from './world.js'
import { loft, oval } from './models.js'
import { blink, brass, circle, hoop, join, parchment, gold, pin } from './felt.js'
import { face, fabrics, coats, skins } from './tailor.js'

const leather = 0x532738,
  heel = 0x301c2a,
  seal = 0xe53c39
function paperHat(parent, accent) {
  const cap = group()
  // Folded newsprint. A band rolls up, hiding the bottom of the triangle.
  const crown = group(cap)
  for (const s of [-1, 1]) {
    const side = group(crown)
    side.position.x = s * 0.109
    loft(
      side,
      [
        [-0.034, 0, 0, 0.17, 0.166],
        [0.051, 0, 0, 0.148, 0.129],
        [0.238, -s * 0.088, 0, 0.022, 0.014],
      ],
      s === 1 ? 0xffefc2 : 0xffdbae,
      4,
    )
    const corner = group(cap)
    corner.position.set(0.267 * s, 0, 0)
    corner.rotation.z = -s * 0.847
    loft(
      corner,
      [
        [-0.057, 0, 0, 0.037, 0.127],
        [0.01, 0, 0, 0.037, 0.148],
        [0.072, 0, 0, 0.009, 0.043],
      ],
      0xffcb77,
      4,
    )
  }
  loft(
    cap,
    [
      [-0.064, 0, 0, 0.259, 0.241],
      [0.037, 0, 0, 0.297, 0.246],
      [0.047, 0, 0, 0.291, 0.234],
    ],
    parchment,
    12,
  )
  hoop(cap, 0, -0.047, 0, 0.263, 0.006, accent, true, 12).scale.y = 0.944
  for (let i = 0; i < 5; i++) {
    box(
      cap,
      -0.126,
      0.019 - i * 0.009,
      -0.214,
      0.072 - (i % 3) * 0.011,
      0.003,
      0.006,
      0x513237,
    ).rotation.y = 0.427
  }
  const badge = group(cap)
  badge.position.set(0.045, 0.013, -0.244)
  oval(badge, 0, 0, 0, 0.05, 0.05, 0.009, seal)
  pin(badge, 0, 0, -0.012, 0.04, gold)
  join(cap, parent, 0, 0.401, -0.008)
  cap.rotation.z = -0.116
}
function legs(root, dark, trim) {
  const pair = group()
  for (const s of [-1, 1]) {
    const g = group(pair)
    g.position.x = 0.083 * s
    g.rotation.y = -0.144 * s
    oval(g, 0, 0.087, -0.046, 0.073, 0.071, 0.116, leather)
    oval(g, 0, 0.046, -0.05, 0.074, 0.044, 0.121, heel)
    oval(g, 0, 0.119, -0.095, 0.06, 0.039, 0.062, leather)
    rod(g, vec(0, 0.123, 0), vec(0, 0.224, 0), 0.062, leather, 0.076, 15)
    rod(g, vec(0, 0.147, 0), vec(0, 0.177, 0), 0.067, brass, 0.072, 15)
    box(g, 0.065 * s, 0.167, -0.028, 0.034, 0.047, 0.035, trim, true)
    rod(g, vec(0, 0.218, 0), vec(0, 0.451, 0), 0.053, dark, 0.076, 15)
    for (let i = 0; i < 3; i++)
      rod(
        g,
        vec(0, 0.22 + i * 0.028, 0),
        vec(0, 0.238 + i * 0.028, 0),
        0.058 + 0.003 * i,
        parchment,
        0.06 + 0.003 * i,
        15,
      )
  }
  join(pair, root)
}
function cape(root, s) {
  const [, coat, dark, cuff] = coats[s.coat],
    [, color, thread] = fabrics[s.tint]
  const g = group()
  loft(
    g,
    [
      [0.325, 0, 0, 0.211, 0.189],
      [0.369, 0, 0, 0.223, 0.197],
      [0.48, 0, 0, 0.173, 0.134],
      [0.625, 0, 0, 0.151, 0.111],
      [0.701, 0, 0, 0.14, 0.123],
    ],
    coat,
    24,
  )
  hoop(g, 0, 0.349, 0, 0.221, 0.009, thread, true).scale.y = 0.881
  hoop(g, 0, 0.385, 0, 0.214, 0.008, brass, true).scale.y = 0.891
  for (let i = 0; i < 12; i++) {
    const a = (i * circle) / 12
    oval(g, 0.211 * Math.sin(a), 0.365, -0.19 * Math.cos(a), 0.009, 0.009, 0.009, gold)
  }
  for (const side of [-1, 1]) {
    oval(g, 0.139 * side, 0.471, -0.087, 0.048, 0.079, 0.026, dark).rotation.y = -0.714 * side
  }
  for (let j = 0; j < 3; j++)
    oval(g, 0, 0.42 + 0.061 * j, -0.171 + 0.023 * j, 0.013, 0.013, 0.011, brass)
  oval(g, 0, 0.678, 0, 0.23, 0.084, 0.193, color)
  hoop(g, 0, 0.663, 0, 0.225, 0.008, thread, true).scale.y = 0.839
  oval(g, 0, 0.716, 0, 0.198, 0.046, 0.161, color)
  oval(g, 0, 0.663, -0.183, 0.043, 0.043, 0.018, gold)
  oval(g, 0, 0.663, -0.191, 0.033, 0.033, 0.017, color)
  pin(g, 0, 0.663, -0.207, 0.021, parchment)
  join(g, root)
  const sleeves = []
  for (const side of [-1, 1]) {
    const arm = group()
    loft(
      arm,
      [
        [-0.234, 0, -0.105, 0.064, 0.066],
        [-0.164, 0, -0.032, 0.053, 0.064],
        [-0.077, 0, 0, 0.077, 0.08],
        [0, 0, 0, 0.069, 0.065],
      ],
      coat,
      14,
    )
    const hand = group(arm)
    hand.position.set(0, -0.23, -0.097)
    hand.rotation.x = 0.971
    rod(hand, vec(0, -0.025, 0), vec(0, 0.029, 0), 0.068, cuff, 0.07, 14)
    hoop(hand, 0, -0.018, 0, 0.069, 0.005, brass, true)
    oval(hand, 0, -0.066, 0, 0.049, 0.067, 0.052, skins[s.skin][1])
    oval(hand, -0.034 * side, -0.055, -0.03, 0.026, 0.034, 0.026, skins[s.skin][1])
    sleeves.push(join(arm, g, 0.17 * side, 0.619, 0))
  }
  return { coat: g, sleeves }
}
export function little(parent, s) {
  const root = group(parent)
  const [, color, thread] = fabrics[s.tint]
  const { coat, sleeves } = cape(root, s)
  legs(root, coats[s.coat][2], thread)
  const { head, gaze } = face(coat, { ...s, hat: 0 }, true)
  paperHat(head, color)
  head.position.set(0, 0.713, -0.013)
  head.scale.setScalar(1.106)
  const letter = group()
  box(letter, 0, 0, 0, 0.226, 0.154, 0.014, parchment)
  for (const s of [-1, 1])
    rod(letter, vec(0, -0.014, -0.009), vec(s * 0.111, 0.075, -0.009), 0.003, 0xcf8256)
  oval(letter, 0, -0.017, -0.012, 0.025, 0.024, 0.008, seal)
  pin(letter, 0, -0.017, -0.02, 0.017, gold)
  join(letter, coat)
  function wake(t, active = 1) {
    const shy = 1 - active
    const breathe = 0.5 + 0.5 * Math.sin(t * 2.411)
    gaze.offset.x = (2 - Math.round(blink(t) * 2 * active)) / 3
    coat.scale.y = 0.957 + 0.044 * active + 0.012 * breathe
    head.rotation.set(
      -0.321 * shy + 0.147 * active + 0.041 * breathe,
      0.071 * Math.sin(t * 1.68),
      -0.11 - 0.06 * Math.sin(t * 1.31),
    )
    sleeves[0].rotation.set(0.666 - 0.171 * active, -0.41, -0.078)
    sleeves[1].rotation.set(0.666 - 0.279 * active, 0.41 - 0.717 * active, 0.078 + 0.341 * active)
    letter.position.set(-0.06 * active, 0.559 - 0.097 * active, -0.334 + 0.058 * active)
    letter.rotation.set(0.13, 0.19 * active, 0.071 - 0.185 * active)
  }
  return {
    root,
    head,
    sleeves,
    letter,
    wake,
    preview(t) {
      root.scale.setScalar(1.374)
      wake(t)
    },
  }
}
