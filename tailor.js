import { box, group, rod, vec } from './world.js'
import { loft, oval } from './models.js'
import { portrait } from './portrait.js'
import { circle, pin, hoop, curve, join, brass, gold, parchment } from './felt.js'

export const coats = [
  ['Midnight', 0x204877, 0x11233f, 0x367797],
  ['Carmine', 0xc23c4a, 0x602736, 0xef6b58],
  ['Clover', 0x187569, 0x163e46, 0x62bba0],
  ['Iris', 0x74529d, 0x3a3058, 0xad86d3],
  ['Glacier', 0x99d9e7, 0x285682, 0xddfff6],
  ['Solstice', 0xfadfad, 0x66304a, 0xffb95a],
]
export const fabrics = [
  ['Poppy', 0xf14333, 0xff8736],
  ['Lagoon', 0x1ba8c1, 0x9bece7],
  ['Honey', 0xffb02d, 0xffed8a],
  ['Lilac', 0x9663d1, 0xf1cbfd],
  ['Peony', 0xe25887, 0xffb6c1],
  ['Jade', 0x22ba93, 0x99ffd4],
]
export const dyes = [
  ['Chestnut', 0x5b2d33, 0x8f4c3b],
  ['Raven', 0x201d31, 0x393652],
  ['Honey', 0xcf8039, 0xffc270],
  ['Ginger', 0x9c381f, 0xe36a39],
  ['Blush', 0xb34871, 0xff98a6],
  ['Silver', 0xcac3de, 0xfff8ee],
]
export const skins = [
  ['Porcelain', 0xffe0c5, 0xf79576],
  ['Ivory', 0xffcca1, 0xef815a],
  ['Sand', 0xeeac7a, 0xd96b51],
  ['Bronze', 0xbd714d, 0x994538],
  ['Walnut', 0x8d4a3a, 0x652936],
  ['Umber', 0x5b3029, 0x3b1920],
]
export const styles = ['Bob', 'Curls', 'Twin braids', 'Crop']
export const hats = [
  'Bare',
  'Post cap',
  'Beret',
  'Wing clip',
  'Citrus hood',
  'Antlers',
  'Sea captain',
  'Star reader',
  'Crown',
  'Paper hat',
]
const warm = 0xb45533,
  leaf = 0x338e60
function hairdo(g, hair, tone, short) {
  const [, base, light] = dyes[tone]
  // Follow the curve of the brow, leaving the eyes clear at the temples.
  oval(g, 0, 0.231, 0.059, 0.228, 0.248, 0.218, base)
  for (const s of [-1, 1]) {
    oval(g, s * 0.19, 0.258, -0.052, 0.041, 0.115, 0.106, base).rotation.z = s * 0.11
    const side = group(g)
    side.position.set(s * 0.178, 0.205, 0.009)
    side.rotation.y = s * 0.28
    if (hair === 0) {
      oval(side, 0, 0, 0, 0.073, 0.19, 0.141, base).rotation.z = -s * 0.07
      oval(side, s * 0.016, -0.041, -0.044, 0.061, 0.148, 0.079, light).rotation.z = -s * 0.19
      oval(side, -s * 0.013, -0.016, -0.063, 0.061, 0.172, 0.084, base)
      oval(g, 0, 0.116, 0.145, 0.224, 0.165, 0.138, base)
    } else if (hair === 1) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4
        const d = i < 4 ? 0.062 : 0.088
        oval(
          side,
          s * 0.051 * Math.sin(a) + s * 0.022,
          0.164 - i * 0.022,
          0.045 + 0.076 * Math.cos(a),
          d,
          d,
          d,
          base,
        )
      }
      oval(side, s * 0.06, 0.116, -0.082, 0.069, 0.074, 0.074, base)
      oval(side, s * 0.061, 0.099, -0.131, 0.047, 0.035, 0.046, light)
    } else if (hair === 2) {
      oval(side, 0, 0.011, 0, 0.055, 0.123, 0.083, base)
      const plait = group(g)
      if (short) {
        plait.position.set(0, 0.084, 0.039)
        plait.scale.set(1.117, 0.54, 0.926)
      }
      for (let i = 0; i < 8; i++) {
        const r = 0.071 - i * 0.003
        oval(
          plait,
          s * (0.178 + 0.048 * Math.sin(i * 0.6) + 0.022 * (i % 2)),
          0.148 - i * 0.05,
          -0.037 - i * 0.025,
          r,
          0.071,
          r,
          i % 2 ? base : light,
        ).rotation.z = s * (i % 2 ? 0.51 : -0.57)
      }
      oval(plait, s * 0.153, -0.28, -0.247, 0.039, 0.065, 0.041, base)
      rod(plait, vec(s * 0.153, -0.233, -0.232), vec(s * 0.153, -0.21, -0.226), 0.053, brass, 0.052)
    } else {
      for (let i = 0; i < 5; i++)
        oval(
          side,
          s * 0.019,
          0.082 - i * 0.009,
          0.01 + i * 0.029,
          0.047,
          0.069,
          0.097,
          base,
        ).rotation.z = -s * 0.37
    }
  }
  for (let j = 0; j < 5; j++) {
    const i = j - 2
    const x = i * 0.076,
      y = 0.367 + (i === -1 ? 0.037 : 0) - 0.014 * Math.abs(i),
      z = -0.154 + 0.017 * i * i
    const strand = oval(g, x, y, z, 0.084, 0.067, 0.064, base)
    strand.rotation.y = -i * 0.275
    strand.rotation.z = i < 0 ? -0.63 : 0.44
    oval(g, x - 0.009, y + 0.007, z - 0.051, 0.058, 0.012, 0.012, light).rotation.copy(strand.rotation)
  }
}
export function face(parent, s, short = false) {
  const g = group()
  const [, skin, blush] = skins[s.skin]
  const gaze = portrait(g, skin, blush, dyes[s.dye][1])
  oval(g, 0, 0.151, -0.19, 0.014, 0.011, 0.011, skin)
  for (const sgn of [-1, 1]) {
    const x = sgn
    oval(g, 0.189 * x, 0.158, 0, 0.041, 0.057, 0.035, skin)
    oval(g, 0.199 * x, 0.157, -0.024, 0.026, 0.033, 0.017, blush)
    oval(g, 0.207 * x, 0.113, -0.026, 0.016, 0.018, 0.016, gold)
  }
  hairdo(g, s.hair, s.dye, short)
  headwear(g, s)
  join(g, parent, 0, 1.436, -0.049)
  return { head: g, gaze }
}
function wing(g, x, y, z, s, c) {
  const fan = group(g)
  fan.position.set(x, y, z)
  for (let i = 0; i < 3; i++) {
    const a = (0.54 + 0.47 * i) * s,
      r = 0.118 - 0.016 * i
    const part = oval(fan, Math.sin(a) * r * 0.81, Math.cos(a) * r * 0.94, 0, 0.037, r, 0.022, c)
    part.rotation.z = -a
  }
  pin(fan, 0, 0, -0.019, 0.051, gold)
}
function headwear(g, s) {
  const style = s.hat
  if (!style) return
  const hat = group(g)
  const [, base, dark] = coats[s.coat]
  const [, accent] = fabrics[s.tint]
  hat.position.set(0, 0.39, 0.008)
  if (style === 9) return paperHat(hat, accent)
  if (style === 1 || style === 6) {
    const top = style === 6 ? parchment : base
    hat.rotation.z = 0.052
    hat.rotation.x = -0.121
    loft(
      hat,
      [
        [-0.032, 0, -0.004, 0.243, 0.248],
        [0.023, 0, -0.007, 0.266, 0.262],
        [0.049, 0, -0.009, 0.27, 0.265],
        [0.064, 0, -0.014, 0.283, 0.276],
        [0.101, 0, -0.031, 0.283, 0.28],
        [0.146, 0, -0.045, 0.24, 0.236],
        [0.159, 0, -0.043, 0.105, 0.11],
      ],
      top,
      32,
    )
    oval(hat, 0, -0.038, -0.234, 0.213, 0.023, 0.147, dark).rotation.x = -0.109
    oval(hat, 0, -0.046, -0.236, 0.21, 0.02, 0.145, brass).rotation.x = -0.109
    loft(
      hat,
      [
        [-0.036, 0, -0.002, 0.249, 0.252],
        [0.026, 0, -0.007, 0.268, 0.266],
      ],
      dark,
      32,
    )
    hoop(hat, 0, 0.049, -0.012, 0.271, 0.006, brass, true, 32)
    for (const k of [-1, 1]) {
      oval(hat, k * 0.226, 0.001, -0.15, 0.021, 0.022, 0.022, brass)
      curve(
        hat,
        0.0064,
        gold,
        [k * 0.235, 0.001, -0.147],
        [k * 0.191, -0.01, -0.206],
        [k * 0.122, -0.014, -0.248],
        [0, -0.016, -0.27],
      )
      for (let i = 0; i < 3; i++)
        oval(
          hat,
          k * (0.068 + 0.027 * i),
          0.073 + 0.016 * i,
          -0.295 + 0.006 * i,
          0.032,
          0.011,
          0.008,
          gold,
        ).rotation.z = k * 0.19
    }
    oval(hat, 0, 0.08, -0.3, 0.061, 0.061, 0.019, brass)
    oval(hat, 0, 0.081, -0.311, 0.051, 0.05, 0.014, dark)
    pin(hat, 0, 0.082, -0.327, 0.044, style === 6 ? accent : gold)
  } else if (style === 2) {
    hat.rotation.set(-0.23, -0.31, -0.205)
    oval(hat, 0, 0.031, 0, 0.243, 0.061, 0.242, dark)
    oval(hat, 0.022, 0.075, 0, 0.293, 0.109, 0.262, accent)
    oval(hat, 0.006, 0.172, 0, 0.031, 0.031, 0.031, brass)
    pin(hat, 0.171, 0.091, -0.219, 0.059, gold, -0.654)
  } else if (style === 3) {
    wing(hat, 0.19, -0.071, -0.118, 1, parchment)
    oval(hat, 0.19, -0.07, -0.132, 0.037, 0.037, 0.029, accent)
  } else if (style === 4) {
    hat.position.y = 0.28
    oval(hat, 0, 0.002, 0.102, 0.28, 0.297, 0.236, 0xf48624)
    hoop(hat, 0, -0.034, -0.104, 0.265, 0.031, parchment, false, 36).rotation.x = -0.114
    for (const i of [-1, 1])
      oval(hat, 0.056 * i, 0.301, 0.003, 0.046, 0.09, 0.033, leaf).rotation.z = -i * 0.89
    for (const s of [-1, 1]) oval(hat, s * 0.24, 0.021, -0.028, 0.069, 0.137, 0.085, 0xf29019)
  } else if (style === 5 || style === 8) {
    hoop(hat, 0, 0.018, 0, 0.233, 0.016, brass, true)
    if (style === 5) {
      for (let s of [-1, 1]) {
        curve(
          hat,
          0.019,
          0xd4965c,
          [s * 0.162, 0.004, 0],
          [s * 0.242, 0.105, 0],
          [s * 0.253, 0.19, 0.001],
          [s * 0.231, 0.28, 0.027],
        )
        curve(
          hat,
          0.016,
          brass,
          [s * 0.241, 0.115, 0],
          [s * 0.319, 0.157, 0.012],
          [s * 0.336, 0.237, 0.024],
        )
        oval(hat, s * 0.21, 0.048, -0.102, 0.068, 0.056, 0.142, warm).rotation.z = s * 0.67
        oval(hat, s * 0.275, 0.216, 0, 0.029, 0.074, 0.021, leaf).rotation.z = -s * 1.17
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const a = (i * circle) / 12,
          peak = i % 2 ? 0.085 : 0.141
        const point = group(hat)
        point.rotation.y = a
        rod(point, vec(0, 0.005, -0.228), vec(0, peak, -0.273), 0.067, brass, 0.008, 6)
        oval(point, 0, peak, -0.272, 0.018, 0.018, 0.018, parchment)
        oval(point, 0, 0.047, -0.29, 0.018, 0.019, 0.015, accent)
      }
      pin(hat, 0, 0.143, -0.274, 0.047, gold)
    }
  } else {
    hat.rotation.z = -0.147
    loft(
      hat,
      [
        [0, 0, 0, 0.251, 0.267],
        [0.137, 0, 0, 0.194, 0.206],
        [0.314, 0.035, 0.052, 0.078, 0.096],
        [0.419, 0.129, 0.076, 0.04, 0.051],
        [0.403, 0.22, 0.055, 0.024, 0.029],
      ],
      base,
      22,
    )
    oval(hat, 0, 0.005, 0.015, 0.354, 0.032, 0.332, base)
    hoop(hat, 0, 0.005, 0.015, 0.341, 0.013, brass, true).scale.y = 0.955
    pin(hat, 0.241, 0.367, 0.055, 0.057, gold)
    pin(hat, -0.053, 0.183, -0.154, 0.052, parchment)
  }
}

function paperHat(cap, accent) {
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
  oval(badge, 0, 0, 0, 0.05, 0.05, 0.009, 0xe53c39)
  pin(badge, 0, 0, -0.012, 0.04, gold)
  cap.position.set(0, 0.401, -0.008)
  cap.rotation.z = -0.116
}
