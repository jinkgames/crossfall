import * as T from 'three'
import { group, rod, box, vec, mesh } from './world.js'
import { oval, footShadow } from './models.js'
import { pin, join, hoop, circle, brass, parchment, gold, ink } from './felt.js'
import { pip, moth } from './letters.js'
import { courier } from './courier.js'
import { dispatches } from './dispatches.js'

const { smoothstep } = T.MathUtils
const blue = 0x12376b,
  azure = 0x275585,
  steel = 0x564a58,
  wood = 0x59303d,
  wine = 0x942939,
  red = 0xef5134,
  teal = 0x178885
const sides = [-1, 1]
const radius = 0.488,
  height = radius - 0.518,
  rail = 0.731

function driver(parent, z) {
  const wheel = group()
  rod(wheel, vec(-rail, 0, 0), vec(rail, 0, 0), 0.114, steel, 0.114, 12)
  for (const s of sides) {
    const rim = group(wheel)
    rim.position.x = s * rail
    rim.rotation.y = (s * Math.PI) / 2
    hoop(rim, 0, 0, 0, radius - 0.057, 0.063, ink, false, 32)
    hoop(rim, 0, 0, 0.04, radius - 0.071, 0.04, brass, false, 32)
    rod(rim, vec(0, 0, -0.051), vec(0, 0, 0.087), 0.124, wine, 0.122, 16)
    oval(rim, 0, 0, 0.092, 0.087, 0.087, 0.036, gold)
    for (let i = 0; i < 10; i++) {
      const spoke = group(rim)
      spoke.rotation.z = (i * circle) / 10
      box(spoke, 0, 0.25, 0, 0.043, 0.318, 0.053, red)
    }
  }
  return join(wheel, parent, 0, height, z)
}

function plough(g) {
  box(g, 0, 0.329, -3.183, 2.226, 0.361, 0.285, wine, true)
  box(g, 0, 0.503, -3.29, 2.23, 0.072, 0.111, brass)
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.136
    rod(
      g,
      vec(x * 0.84, 0.229, -3.256),
      vec(x, -0.352, -3.816 + 0.33 * Math.abs(x)),
      0.049,
      red,
      0.043,
      7,
    )
  }
  for (const s of sides) {
    rod(g, vec(0, -0.357, -3.816), vec(1.023 * s, -0.357, -3.473), 0.061, wine, 0.061, 8)
    rod(g, vec(0.789 * s, 0.389, -3.283), vec(0.789 * s, 0.389, -3.549), 0.091, steel, 0.124, 12)
    oval(g, 0.789 * s, 0.389, -3.552, 0.137, 0.137, 0.058, ink)
  }
}

function locomotive(g) {
  box(g, 0, 0.501, -0.008, 2.069, 0.209, 6.027, blue, true)
  box(g, 0, 0.38, -0.047, 1.84, 0.267, 6.021, ink, true)
  for (const s of sides) {
    box(g, s * 1.024, 0.469, 0, 0.051, 0.091, 6.056, brass)
    box(g, s * 0.981, 0.64, -1.111, 0.142, 0.124, 3.841, red)
    rod(g, vec(s * 0.791, 1.529, -2.831), vec(s * 0.791, 1.529, 1.35), 0.042, brass, 0.041, 10)
    for (let i = 0; i < 7; i++)
      rod(
        g,
        vec(s * 0.622, 1.529, -2.746 + 0.56 * i),
        vec(s * 0.821, 1.529, -2.746 + 0.56 * i),
        0.036,
        brass,
      )
  }
  plough(g)
  // Blue boiler, copper steam lines, headboard and brass door dogs.
  rod(g, vec(0, 1.321, -3.111), vec(0, 1.321, 1.236), 0.726, blue, 0.726, 32)
  for (const [z, c, w] of [
    [-3.117, ink, 0.079],
    [-2.92, brass, 0.04],
    [-2.619, gold, 0.018],
    [-2.13, brass, 0.037],
    [-0.791, brass, 0.048],
    [0.416, brass, 0.028],
  ]) {
    hoop(g, 0, 1.321, z, 0.736, w, c, false, 36)
  }
  rod(g, vec(0, 1.321, -3.067), vec(0, 1.321, -3.216), 0.708, ink, 0.655, 32)
  hoop(g, 0, 1.321, -3.218, 0.626, 0.041, brass, false, 36)
  hoop(g, 0, 1.321, -3.235, 0.429, 0.014, gold, false, 32)
  for (let i = 0; i < 14; i++) {
    const a = (i * circle) / 14
    oval(g, 0.534 * Math.cos(a), 1.321 + 0.534 * Math.sin(a), -3.216, 0.029, 0.029, 0.026, brass)
  }
  pin(g, 0, 1.321, -3.265, 0.388, gold)
  oval(g, 0, 1.321, -3.317, 0.071, 0.071, 0.036, teal)
  // Chimney, steam dome and whistle.
  for (const [h, y, a, b, c] of [
    [0.182, 1.964, 0.381, 0.289, brass],
    [0.384, 2.106, 0.253, 0.224, ink],
    [0.486, 2.463, 0.236, 0.473, blue],
    [0.084, 2.902, 0.461, 0.487, brass],
    [0.11, 2.986, 0.458, 0.446, ink],
  ]) {
    rod(g, vec(0, y, -2.305), vec(0, y + h, -2.305), a, c, b, 26)
  }
  for (const z of [-1.281, -0.243]) {
    const r = z < -1 ? 0.246 : 0.354
    rod(g, vec(0, 1.936, z), vec(0, 2.263, z), r, 0xb5562c, r, 20)
    oval(g, 0, 2.24, z, r, r * 0.671, r, brass)
    hoop(g, 0, 2.138, z, r, 0.024, gold, true)
  }
  for (let i = 0; i < 2; i++) {
    const x = -0.486 + i * 0.197
    rod(g, vec(x, 1.756, 0.283), vec(x, 2.449 + 0.227 * i, 0.283), 0.062, brass, 0.064, 12)
    rod(g, vec(x, 2.214, 0.283), vec(x, 2.355, 0.283), 0.095, ink, 0.092, 12)
  }
  for (let s of sides) {
    rod(g, vec(s * 0.543, 1.689, 0.75), vec(s * 0.543, 1.689, -1.434), 0.051, brass)
    rod(g, vec(s * 0.543, 1.689, -1.434), vec(s * 0.699, 0.451, -1.846), 0.051, brass)
    // Front corner lamps.
    rod(g, vec(s * 0.827, 0.882, -2.759), vec(s * 0.827, 0.882, -3.052), 0.147, ink, 0.147, 15)
    hoop(g, s * 0.827, 0.882, -3.061, 0.134, 0.032, brass)
    oval(g, s * 0.827, 0.882, -3.066, 0.119, 0.119, 0.054, gold)
  }
  box(g, 0, 2.18, -2.997, 0.342, 0.522, 0.331, ink, true)
  rod(g, vec(0, 2.297, -3.339), vec(0, 2.297, -2.764), 0.247, blue, 0.244, 22)
  hoop(g, 0, 2.297, -3.344, 0.249, 0.037, brass)

  // The conductor looks out through a brass-trimmed windscreen.
  box(g, 0, 1.161, 1.931, 2.069, 1.149, 2.113, blue, true)
  for (const s of sides) {
    box(g, 0, 1.771, 1.932 + s * 1.065, 2.189, 0.121, 0.142, brass)
    box(g, s * 1.062, 1.771, 1.931, 0.119, 0.121, 2.188, brass)
    for (const t of sides) {
      box(g, s * 0.982, 2.382, 1.932 + t * 0.986, 0.161, 1.181, 0.159, blue, true)
      box(g, s * 1.041, 2.382, 1.932 + t * 1.027, 0.036, 1.181, 0.054, brass)
    }
    const plate = group(g)
    plate.position.set(s * 1.041, 1.24, 1.948)
    plate.rotation.y = (s * Math.PI) / 2
    hoop(plate, 0, 0, 0, 0.272, 0.016, brass)
    pin(plate, 0, 0, 0, 0.204, gold)
    for (const d of [-1, 1]) {
      box(plate, d * 0.59, 0, 0, 0.47, 0.061, 0.022, brass)
      box(plate, d * 0.528, -0.119, 0, 0.276, 0.025, 0.023, gold)
    }
  }
  box(g, 0, 2.988, 1.957, 2.411, 0.277, 2.53, blue, true)
  box(g, 0, 2.858, 1.942, 2.427, 0.072, 2.574, brass, true)
  box(g, 0, 3.161, 1.934, 1.469, 0.178, 1.852, azure, true)
  box(g, 0, 1.061, 3.25, 0.36, 0.297, 0.89, ink)
}

function chassis(parent) {
  const wheels = [-2.319, -1.235, -0.151, 1.317, 2.421].map((z) => driver(parent, z))
  const bars = group()
  for (const s of sides) {
    const x = s * 0.842
    rod(bars, vec(x, 0, -2.319), vec(x, 0, -0.151), 0.048, brass, 0.048, 10)
    for (let i = 0; i < 3; i++) {
      const z = -2.319 + i * 1.084
      rod(bars, vec(x * 0.962, 0, z), vec(1.112 * x, 0, z), 0.079, steel, 0.08, 10)
      oval(bars, 1.114 * x, 0, z, 0.042, 0.061, 0.061, brass)
    }
  }
  join(bars, parent)
  return (distance) => {
    const spin = -distance / radius
    for (const o of wheels) o.rotation.x = spin
    bars.position.set(0, height + 0.274 * Math.cos(spin), 0.274 * Math.sin(spin))
  }
}
function engine(train, S) {
  const body = group()
  locomotive(body)
  plate(body, train)
  const drive = chassis(train)
  halos(body, [
    [0, 2.297, -3.633, 1.941],
    [-0.827, 0.882, -3.311, 1.039],
    [0.827, 0.882, -3.311, 1.039],
  ])
  const conductor = pip(body, S)
  conductor.root.scale.setScalar(1.39)
  const bulb = new T.MeshBasicMaterial({ color: 0xfff8c4 })
  for (const s of sides) {
    mesh(new T.SphereGeometry(0.115, 12, 9), bulb, body, s * 0.827, 0.882, -3.132)
  }
  mesh(new T.SphereGeometry(0.219, 20, 14), bulb, body, 0, 2.297, -3.396).scale.z = 0.347
  return (distance, t, cue) => {
    drive(distance)
    body.position.y = 0.009 * Math.sin(6.24 * t)
    const talk = smoothstep(cue, 0.028, 0.29) * (1 - smoothstep(cue, 0.84, 1.04))
    conductor.root.position.set(
      -0.23 + 0.196 * Math.cos(t * 1.66),
      2.073 + 0.09 * Math.sin(t * 4.24),
      1.738 + 0.196 * talk,
    )
    conductor.root.rotation.y = 0.55 + 0.975 * talk + 0.18 * Math.sin(t * 2.41)
    conductor.beat(t, 0.31, 0.093 * talk, talk * (1 - smoothstep(cue, 0.54, 0.694)))
  }
}

function carriage(g, n) {
  const lacquer = n === 0 ? teal : blue
  box(g, 0, 0.534, 0, 2.073, 0.39, 5.983, ink)
  box(g, 0, 0.818, 0, 2.149, 0.554, 5.967, wood, true)
  box(g, 0, 1.116, 0, 2.151, 0.218, 5.908, wine)
  // Raise the seats under the smaller passengers. Keep space at
  // the last window for the full-height courier and their boots.
  box(g, 0, 1.171, -1.43, 1.931, 0.179, 2.862, 0x782637, true)
  if (n === 0) box(g, 0, 1.171, 1.43, 1.931, 0.179, 2.862, 0x782637, true)
  else box(g, 0, 1.171, 2.129, 1.931, 0.179, 1.381, 0x782637, true)
  for (const s of sides) {
    const x = s * 1.061
    // Inlaid lower panels, carriage lamps and the outer waist rail.
    box(g, x, 0.894, 0, 0.095, 0.861, 6.013, lacquer)
    for (const y of [0.491, 0.594, 1.281]) {
      box(g, x * 1.054, y, 0, 0.059, 0.041, 6.023, y > 0.5 ? brass : red)
    }
    box(g, x * 1.042, 1.353, 0, 0.186, 0.123, 6.021, wood, true)
    box(g, x * 1.07, 1.393, 0, 0.148, 0.019, 6.027, gold)
    for (const z of [-2.844, 0, 2.844]) {
      box(g, x * 0.968, 2.094, z, 0.18, 1.876, 0.228, wood, true)
      box(g, x * 1.062, 2.174, z, 0.047, 1.656, 0.18, lacquer)
      box(g, x * 1.097, 2.214, z, 0.036, 1.782, 0.036, brass)
      box(g, x * 1.097, 2.926, z, 0.078, 0.217, 0.298, brass)
      box(g, x * 1.116, 1.453, z, 0.074, 0.138, 0.261, brass)
      rod(g, vec(1.243 * s, 2.234, z), vec(1.243 * s, 2.601, z), 0.06, gold, 0.099, 8)
      rod(g, vec(1.243 * s, 2.609, z), vec(1.243 * s, 2.707, z), 0.153, brass, 0.021, 8)
      box(g, s * 1.173, 2.191, z, 0.268, 0.09, 0.209, ink, true)
    }
    for (const direction of sides) {
      const z = direction * 1.422
      const sign = group(g)
      sign.position.set(x * 1.051, 0.929, z)
      sign.rotation.y = (s * Math.PI) / 2
      for (const b of sides) {
        for (let j = 0; j < 3; j++) {
          const w = 0.819 - j * 0.151
          box(sign, b * (0.352 + 0.5 * w), 0.083 - j * 0.079, 0, w, 0.025, 0.042, j === 1 ? gold : brass)
          oval(sign, 1.242 * b, 0.076, 0.009, 0.036, 0.036, 0.019, gold)
        }
        const jamb = group(g)
        jamb.position.set(x, 2.946, z + b * 1.279)
        jamb.rotation.x = b * 0.777
        box(jamb, 0, -0.104, 0, 0.108, 0.592, 0.152, brass)
      }
      hoop(sign, 0, 0, 0, 0.259, 0.023, brass)
      hoop(sign, 0, 0, 0.016, 0.221, 0.008, gold)
      pin(sign, 0, 0, 0.018, 0.15, parchment)
      // Pleats on either side of the two large windows.
      for (const k of sides) {
        for (let j = 0; j < 4; j++) {
          const drop = group(g)
          drop.position.set(x * 0.856, 3.014, z + k * (1.303 - j * 0.062))
          drop.rotation.x = -k * (0.025 + j * 0.034)
          oval(drop, 0, -0.772, 0, 0.067, 0.89, 0.079, j % 2 ? 0x901a39 : 0xbc3431)
        }
        box(g, x * 0.859, 1.789, z + k * 1.271, 0.17, 0.073, 0.22, brass)
      }
    }
    box(g, x, 2.991, 0, 0.188, 0.193, 5.99, lacquer)
    box(g, x * 1.026, 2.899, 0, 0.114, 0.038, 6.003, brass)
    box(g, 0, 2.049, 2.934 * s, 2.073, 1.938, 0.093, wood)
    box(g, 0, 1.953, 3.002 * s, 1.632, 1.718, 0.079, wine)
    box(g, 0, 2.176, 3.052 * s, 1.304, 0.81, 0.043, ink)
    box(g, 0, 0.74, 3.14 * s, 0.61, 0.264, 0.702, ink)
    for (let i = -4; i <= 4; i++) oval(g, x * 1.048, 2.984, i * 0.58, 0.066, 0.026, 0.026, gold)
  }
  box(g, 0, 3.117, 0, 2.36, 0.261, 6.122, lacquer, true)
  box(g, 0, 3.036, 0, 2.396, 0.07, 6.171, brass, true)
  box(g, 0, 3.224, 0, 1.818, 0.207, 5.853, ink, true)
  for (let i = -2; i <= 2; i++) box(g, i * 0.296, 3.334, 0, 0.042, 0.034, 5.68, steel)
}

const cars = [6.491, 12.84]
export const windows = cars.flatMap((z) => [z - 1.422, z + 1.422])
function coach(train, n) {
  const root = group(train)
  root.position.z = cars[n]
  const body = group()
  carriage(body, n)
  plate(body, root)
  halos(
    body,
    [-2.844, 0, 2.844].map((z) => [-1.333, 2.431, z, 1.022]),
  )
  const wheels = [-2.313, -1.246, 1.246, 2.313].map((z) => driver(root, z))
  return {
    body,
    move(distance, t) {
      for (const rim of wheels) rim.rotation.x = -distance / radius
      body.position.y = 0.014 * Math.sin(5.314 * t + n)
      body.rotation.z = 0.015 * Math.sin(2.767 * t + n)
    },
  }
}
// A trace of the wish lands on the envelope in the last window.
function souvenir(letter, wish) {
  const g = group()
  if (wish === 1) {
    for (const s of sides)
      for (let j = 0; j < 6; j++) {
        const tuft = oval(
          g,
          s * (0.019 - 0.001 * j),
          0.066 + 0.027 * j,
          0,
          0.017,
          0.06 - 0.003 * j,
          0.01,
          s === 1 ? 0xfffaf4 : 0x8ed1ff,
        )
        tuft.rotation.z = -s * (0.458 - 0.031 * j)
      }
    rod(g, vec(0, 0, -0.011), vec(0, 0.213, -0.014), 0.006, brass, 0.001)
  } else if (wish === 2) {
    for (const s of sides) {
      oval(g, s * 0.024, 0.121, 0, 0.04, 0.082, 0.016, s === 1 ? 0xfe661b : 0xffbd32).rotation.z =
        s * 0.3
      for (let i = 0; i < 2; i++) {
        const y = 0.076 + i * 0.046
        rod(g, vec(0, y, -0.016), vec(s * 0.054, y + 0.046, -0.012), 0.004, 0xa03d15, 0.002)
      }
    }
    rod(g, vec(0, 0, -0.015), vec(0, 0.197, -0.018), 0.006, 0xac491e, 0.002)
  } else {
    pin(g, 0, 0.132, 0, 0.127, 0xffc439)
    pin(g, -0.109, 0.214, 0.007, 0.037, parchment)
    pin(g, 0.091, 0.063, 0.009, 0.029, gold)
  }
  join(g, letter, 0.063, 0.044, -0.041)
  if (wish === 3) {
    g.children[0].material.emissive.setRGB(1.795, 0.691, 0.064)
    halos(g, [[0, 0.134, -0.02, 0.557]])
  }
  return (last, k) => {
    g.visible = last
    if (!last) return
    g.position.y = 0.044 + 0.379 * (1 - smoothstep(k, -0.045, 0.34))
    g.rotation.z = (wish === 3 ? 0.179 : 0.42) + 0.189 * Math.sin(8.63 * k) * (1 - k)
    g.rotation.y = -0.166 + 0.391 * Math.sin(7.17 * k)
  }
}
function passengers(cars, S) {
  const seats = dispatches.map((job, i) => {
    const car = cars[i < 4 ? 0 : 1].body
    const friend = job.resident(car, S)
    const left = i % 2 === 0
    const z = (i === 5 ? 1.422 : i % 4 < 2 ? -1.422 : 1.422) + (left ? -0.548 : i === 5 ? 0.442 : 0.552)
    friend.root.position.set(i === 5 ? -0.393 : -0.477, 1.258, z)
    footShadow(car).position.set(-0.477, 1.265, z)
    friend.root.rotation.y = Math.PI * 0.5 + (left ? 0.153 : -0.112)
    friend.root.scale.setScalar([1.003, 0.963, 0.947, 1.071, 1.002, 0.983][i])
    return friend
  })
  const child = seats[5]
  const memento = souvenir(child.letter, S.wish)
  const rider = courier(cars[1].body, S)
  rider.root.scale.setScalar(0.924)
  rider.root.position.set(-0.48, 0.94, 1.003)
  rider.root.rotation.y = 1.661
  const friend = moth(cars[1].body)
  friend.root.position.set(-0.527, 2.119, -0.951)
  friend.root.rotation.y = 1.52
  return (t, shot, k) => {
    for (let i = 0; i < seats.length; i++) seats[i].wake(t + i * 0.668)
    // The child reaches first. The courier hesitates and then takes
    // the offered hand. Keep both sleeves in their final pose from here.
    const reach = shot < 5 ? 0 : shot === 5 ? smoothstep(k, 0.04, 0.269) : 1
    const accept = shot < 5 ? 0 : shot === 5 ? smoothstep(k, 0.272, 0.542) : 1
    const glance = shot === 5 ? smoothstep(k, -0.07, 0.168) * (1 - smoothstep(k, 0.72, 0.981)) : 0
    const down = shot === 7 ? 1 - smoothstep(k, 0.19, 0.64) : 0
    child.head.rotation.y = -0.08 - 0.414 * glance - 0.112 * Math.sin(t * 1.36)
    child.head.rotation.x += 0.092 * glance - 0.421 * down
    child.sleeves[1].rotation.set(0.361 + 0.1 * reach, -0.147, 0.259 + 0.438 * reach)
    rider.preview(t)
    rider.left.arm.rotation.z = -0.168 - 0.37 * accept
    rider.left.arm.rotation.x = 0.086
    rider.head.rotation.y = 0.114 + 0.352 * glance + 0.143 * Math.cos(t * 1.597)
    rider.head.rotation.x -= 0.198 * glance + 0.125 * down
    memento(shot === 7, k)
    friend.beat(t * 0.643)
    friend.root.position.y = 2.113 + 0.166 * Math.cos(4.88 * t)
  }
}
export function express(scene, S) {
  const train = group(scene)
  const drive = engine(train, S)
  const cars = [coach(train, 0), coach(train, 1)]
  const wave = passengers(cars, S)
  const steam = vapour(train)
  return (d, t, shot, k) => {
    drive(d, t, shot === 1 ? k : 0)
    for (const car of cars) car.move(d, t)
    wave(t, shot, k)
    steam(t)
  }
}
// Soft falloff at the lantern, headlights and the carriage sills.
function halos(g, pts) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const pen = c.getContext('2d')
  const sun = pen.createRadialGradient(48, 48, 0, 48, 48, 48)
  sun.addColorStop(0, '#fff9d9')
  sun.addColorStop(0.106, '#ffdb79bb')
  sun.addColorStop(0.31, '#ff9c4096')
  sun.addColorStop(0.61, '#ff88412e')
  sun.addColorStop(1, '#ff701100')
  pen.fillStyle = sun
  pen.fillRect(0, 0, 96, 96)
  const mat = new T.SpriteMaterial({
    map: new T.CanvasTexture(c),
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.84,
  })
  mat.map.colorSpace = T.SRGBColorSpace
  for (const [x, y, z, r] of pts) {
    const sun = new T.Sprite(mat)
    sun.scale.set(r, r, 1)
    sun.position.set(x, y, z)
    g.add(sun)
  }
}
function vapour(parent) {
  // Puffs slow and expand as they drift away from the hot exhaust.
  const steam = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
         varying vec2 point;
         void main(){
           vec4 centre = modelViewMatrix * instanceMatrix[3];
           centre.xy += mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*position.xy;
           point=position.xy;
           gl_Position=projectionMatrix*centre;
         }`,
      fragmentShader: `
         varying vec2 point;
         void main(){
           float d=dot(point,point);
           float alpha=1.-smoothstep(.07,1.,d);
           vec3 sun=mix(vec3(.41,.298,.387),vec3(1.,.82,.605),.5+point.y*.62);
           gl_FragColor=vec4(sun,.246*alpha);
           #include <colorspace_fragment>
         }`,
    }),
    63,
  )
  steam.frustumCulled = false
  steam.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const p = new T.Object3D()
  parent.add(steam)
  return (t) => {
    for (let i = 0; i < steam.count; i++) {
      const j = Math.floor(i / 3)
      const a = (j / 21 + t * 0.594) % 1
      const r = (0.224 + 1.073 * a) * (0.71 + 0.31 * Math.sin(i * 1.24)) * Math.min(1, 7 * (1 - a))
      p.position.set(
        (0.162 + 0.796 * a) * Math.sin(i * 1.51),
        3.082 + 4.61 * a + (0.051 + 0.676 * a) * Math.sin(i * 1.13),
        -2.315 + 12.31 * a * a + 0.34 * a * Math.cos(i * 3.94),
      )
      p.scale.set(r * 1.21, 1.116 * r, 1)
      p.rotation.z = 4.93 * a + i
      p.updateMatrix()
      steam.setMatrixAt(i, p.matrix)
    }
    steam.instanceMatrix.needsUpdate = true
  }
}

// Long highlights from the sky on the boiler and a second, warmer
// reflection where each carriage passes the track lamps.
function polish(s) {
  s.vertexShader =
    'varying vec3 panelPoint;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npanelPoint=position;')
  s.fragmentShader =
    'varying vec3 panelPoint;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 direction=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-direction,normal),viewMatrix);
      float rim=pow(1.-clamp(dot(normal,direction),0.,1.),3.);
      float brass=clamp(1.9*(diffuseColor.r-diffuseColor.b),0.,1.);
      float gleam=exp(-28.*abs(.18-ray.y))+.22*exp(-5.*abs(ray.y+.2));
      float shade=smoothstep(.13,.81,panelPoint.y);
      outgoingLight*=.39+.55*shade;
      outgoingLight+=mix(vec3(.081,.126,.197),vec3(.411,.252,.132),brass)*(rim*.8+gleam);
      outgoingLight+=vec3(.094,.046,.012)*max(0.,ray.y*ray.y-.4);
      #include <opaque_fragment>`,
    )
}
function plate(body, parent) {
  join(body, parent)
  body.children[0].material.onBeforeCompile = polish
}
