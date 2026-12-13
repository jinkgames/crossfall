import * as T from 'three'
import { box, group, rod, vec } from './world.js'
import { oval, loft } from './models.js'
import { join, pin, hoop, parchment, brass, gold } from './felt.js'
import * as fx from './audio.js'

const coral = 0xf35435,
  dark = 0x163149,
  marine = 0x207a87,
  blue = 0x2976bb,
  cherry = 0x833430
const pi = Math.PI

export function scallop(parent, index, floor) {
  const g = group()
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * 0.212
    oval(
      g,
      0.177 * Math.sin(a),
      0.181 * Math.cos(a),
      0,
      0.055,
      0.171,
      0.024,
      i % 2 ? coral : 0xffad7b,
    ).rotation.z = -a
  }
  for (const s of [-1, 1]) oval(g, s * 0.065, 0.013, 0.007, 0.082, 0.049, 0.023, 0xe67454)
  oval(g, 0, 0.093, 0.059, 0.093, 0.085, 0.074, 0x7cdeed)
  pin(g, 0, 0.088, 0.135, 0.071, parchment)
  hoop(g, 0, 0.172, 0, 0.413, 0.014, gold)
  join(g, parent)
  return {
    root: g,
    move(t, at) {
      at.copy(floor)
      at.y += 1.17 + 0.174 * Math.cos(t * 2.726 + index)
      g.position.copy(at)
      g.rotation.y = 0.62 * Math.sin(t * 1.763)
      g.rotation.z = 0.231 * Math.sin(t * 1.911)
    },
  }
}
function tower(g, x, z) {
  const dock = group(g)
  dock.position.set(x, 0, z)
  rod(dock, vec(0, 0, 0), vec(0, 0.091, 0), 0.376, dark, 0.333, 12)
  for (let i = 0; i < 3; i++) {
    const y = 0.096 + 0.124 * i,
      r = 0.244 - 0.0263 * i
    rod(dock, vec(0, y, 0), vec(0, y + 0.124, 0), r, i % 2 ? coral : parchment, r - 0.025, 16)
  }
  rod(dock, vec(0, 0.46, 0), vec(0, 0.492, 0), 0.24, cherry, 0.24, 17)
  rod(dock, vec(0, 0.489, 0), vec(0, 0.703, 0), 0.119, gold, 0.119, 12)
  rod(dock, vec(0, 0.706, 0), vec(0, 0.816, 0), 0.214, coral, 0.036, 14)
  oval(dock, 0, 0.819, 0, 0.033, 0.043, 0.033, brass)
  for (const s of [-1, 1])
    for (const v of [-1, 1])
      rod(dock, vec(0.113 * s, 0.46, 0.113 * v), vec(0.113 * s, 0.709, 0.113 * v), 0.017, dark, 0.018, 6)
}
function boat(parent, x, z) {
  const g = group()
  loft(
    g,
    [
      [0.028, 0, 0, 0.093, 0.223],
      [0.133, 0, 0, 0.18, 0.314],
      [0.182, 0, 0, 0.194, 0.322],
    ],
    coral,
    14,
  )
  oval(g, 0, 0.201, 0, 0.193, 0.047, 0.311, parchment)
  rod(g, vec(0, 0.201, 0), vec(0, 0.739, 0), 0.016, dark, 0.016, 8)
  for (const s of [-1, 1]) {
    const sail = group(g)
    loft(
      sail,
      [
        [0.261, 0, 0.146 * s, 0.016, 0.128],
        [0.283, -0.013, 0.154 * s, 0.028, 0.134],
        [0.484, -0.04, 0.093 * s, 0.026, 0.081],
        [0.698, 0, 0.017 * s, 0.015, 0.013],
      ],
      s === 1 ? blue : parchment,
      11,
    )
  }
  box(g, 0, 0.708, 0.101, 0.023, 0.096, 0.182, coral)
  return join(g, parent, x, 0, z)
}
function pier(g) {
  box(g, 0, 0.81, 0, 4.51, 0.172, 2.61, dark, true)
  box(g, 0, 0.889, 0, 4.48, 0.087, 2.58, brass, true)
  box(g, 0, 0.934, 0, 4.347, 0.079, 2.493, marine)
  for (let i = 0; i < 80; i++) {
    const x = -2.02 + ((i * 73) % 211) * 0.019
    const z = -1.107 + ((i * i * 41) % 191) * 0.0115
    box(g, x, 0.976, z, 0.087 + (i % 6) * 0.021, 0.009, 0.014, i % 3 ? 0x75c8bb : 0x1b616e)
  }
  for (const s of [-1, 1]) {
    box(g, 0, 0.984, s * 1.256, 4.46, 0.073, 0.073, gold)
    box(g, s * 2.193, 0.984, 0, 0.073, 0.075, 2.53, gold)
    for (const v of [-1, 1]) {
      const x = 1.94 * s,
        z = 0.976 * v
      rod(g, vec(x, 0, z), vec(x, 0.77, z), 0.088, cherry, 0.141, 10)
      box(g, x, 0.106, z, 0.231, 0.114, 0.231, brass)
      rod(g, vec(x, 0.54, z), vec(x * 0.779, 0.77, z), 0.041, cherry, 0.05, 6)
      oval(g, 2.193 * s, 1.038, 1.253 * v, 0.036, 0.036, 0.036, brass)
    }
  }
  const top = group(g)
  top.position.y = 0.978
  tower(top, -1.713, 0.613)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      oval(
        top,
        s * (1.634 + j * 0.145),
        0.014,
        -0.825 + 0.154 * Math.sin(j),
        0.146,
        0.064,
        0.209,
        0x116274,
      )
  }
}

// A horizontal ray reflected in a diagonal mirror becomes vertical.
// Trace from the lantern to the next aligned object or the water's edge.
// The same intersections place the visible beam and decide the rescue.
const start = [1, 1, -1, -1]
const lantern = [-1.713, 0.613],
  ferry = [1.67, 0.613]
const mounts = [
  [-0.817, 0.613],
  [-0.817, -0.617],
  [0.809, -0.617],
  [0.809, 0.613],
]
const waypoints = mounts.concat([ferry])
function trace(mirrors) {
  let [x, z] = lantern,
    dx = 1,
    dz = 0,
    last = -1
  const path = [lantern]
  for (let i = 0; i <= mounts.length; i++) {
    let hit = -1,
      dist = dx ? 2.129 - dx * x : 1.198 - dz * z
    waypoints.forEach(([a, b], n) => {
      const d = (a - x) * dx + (b - z) * dz
      if (d > 0 && d < dist && (a - x) * dz === (b - z) * dx) {
        hit = n
        dist = d
      }
    })
    x += dist * dx
    z += dist * dz
    if (hit < 0) {
      path.push([x, z])
      break
    }
    path.push(waypoints[hit])
    if (hit === mounts.length) return { path, lit: true, last: hit }
    // A wrong fourth turn sends the light back to mirror one.
    // Keep the hint on the bend that sent it back.
    if (path.indexOf(waypoints[hit]) !== path.length - 1) break
    last = hit
    const sign = mirrors[hit]
    ;[dx, dz] = [dz * sign, dx * sign]
    ;[x, z] = waypoints[hit]
  }
  return { path, lit: false, last }
}

export function harbour(parent, index, floor) {
  const table = group()
  pier(table)
  join(table, parent, floor.x, floor.y, floor.z)
  const g = group(table)
  g.position.y = 0.976
  const ship = boat(g, ...ferry)
  ship.rotation.y = -1.148
  ship.scale.setScalar(1.251)
  const mirrors = mounts.map(([x, z]) => {
    const plinth = group()
    rod(plinth, vec(0, 0, 0), vec(0, 0.112, 0), 0.334, dark, 0.311, 18)
    rod(plinth, vec(0, 0.112, 0), vec(0, 0.141, 0), 0.316, brass, 0.317, 18)
    rod(plinth, vec(0, 0.141, 0), vec(0, 0.426, 0), 0.042, coral, 0.041, 8)
    for (let j = 0; j < 8; j++) {
      const a = pi * j * 0.25
      oval(plinth, 0.27 * Math.cos(a), 0.151, 0.27 * Math.sin(a), 0.016, 0.016, 0.016, parchment)
    }
    join(plinth, g, x, 0, z)
    const body = group()
    box(body, 0, 0.528, 0, 0.596, 0.357, 0.061, 0x9ceeff)
    box(body, 0, 0.716, 0, 0.662, 0.073, 0.108, parchment, true)
    box(body, 0, 0.342, 0, 0.674, 0.033, 0.083, brass, true)
    for (let s of [-1, 1]) {
      box(body, 0.318 * s, 0.529, 0, 0.048, 0.401, 0.109, gold)
      oval(body, 0.318 * s, 0.711, 0, 0.058, 0.06, 0.061, coral)
    }
    return join(body, g, x, 0, z)
  })
  const beam = new T.MeshBasicMaterial({ color: 0xfffbc2, toneMapped: false })
  const rails = []
  for (let i = 0; i < waypoints.length; i++) {
    const ray = rod(g, vec(0, 0, 0), vec(0, 1, 0), 0.039, beam, 0.039, 7)
    const mist = rod(
      g,
      vec(0, -0.5, 0),
      vec(0, 0.5, 0),
      0.07,
      new T.MeshBasicMaterial({
        color: 0xffde42,
        transparent: true,
        opacity: 0.229,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
      0.07,
      8,
    )
    ray.add(mist)
    rails.push(ray)
  }
  const star = group()
  pin(star, 0, 0, 0, 0.164, 0xffe196)
  join(star, g)
  star.children[0].material.emissive.setRGB(1.31, 0.646, 0.091)
  star.rotation.x = -1.123
  const switches = start.slice()
  let state
  function aim() {
    state = trace(switches)
    const points = state.path
    for (let i = 0; i < rails.length; i++) {
      const rail = rails[i]
      rail.visible = i + 1 < points.length
      if (!rail.visible) continue
      const [x, z] = points[i],
        [a, b] = points[i + 1]
      rail.position.set(0.5 * (x + a), 0.558, 0.5 * (z + b))
      rail.quaternion.setFromUnitVectors(vec(0, 1, 0), vec(a - x, 0, b - z).normalize())
      rail.scale.y = Math.hypot(x - a, z - b)
    }
    star.position.set(points.at(-1)[0], state.lit ? 0.893 : 0.637, points.at(-1)[1])
    ship.children[0].material.emissive.setRGB(...(state.lit ? [0.256, 0.144, 0.032] : [0, 0, 0]))
    mirrors.forEach((mesh, i) => (mesh.rotation.y = (-switches[i] * pi) / 4))
    return state
  }
  function rock(t) {
    ship.position.y = 0.041 + 0.047 * Math.sin(2.568 * t)
    ship.rotation.z = 0.127 * Math.sin(2.684 * t) + 0.272
    star.rotation.z = 2 * t
    star.scale.setScalar((state.lit ? 2.08 : 1) + 0.127 * Math.sin(t * 7.64))
  }
  aim()
  return {
    root: table,
    mirrors,
    switches,
    aim,
    rock,
    move(t) {
      rock(t)
    },
    grow() {
      switches.splice(0, 4, -1, -1, 1, 1)
      aim()
    },
    follow(t) {
      rock(t)
    },
  }
}

export function playHarbour({ actor, root, exit, done, reduced }) {
  root.className = 'tide'
  const numbers = [1, 2, 3, 4]
  root.innerHTML = `<div class="musicSlip"><small>MOSS’S LIGHTHOUSE</small><strong aria-live="polite"></strong></div>
  <div class="responses">
    <div class="chords">${numbers.map((i) => `<button data-note="${i}" aria-label="Turn mirror ${i}"><small>${i}</small><span></span></button>`).join('')}</div>
    <div class="helpers"><button id="beacon">Hint</button><button id="resetLight">Start over</button></div>
    <button class="solved" hidden>Back to the quay</button>
  </div>
  ${numbers.map((i) => `<button class="mirror" tabindex="-1" aria-hidden="true"><span>${i}</span></button>`).join('')}`
  const get = (s) => root.querySelector(s)
  const label = get('strong'),
    back = get('.solved')
  const controls = [...root.querySelectorAll('[data-note]')]
  const taps = [...root.querySelectorAll('.mirror')]
  const { switches, mirrors } = actor
  let state = actor.aim(),
    time = 0
  function show() {
    label.textContent = state.lit ? 'A safe way home.' : 'Turn the mirrors to light the boat'
    for (const [i, b] of controls.entries()) {
      const slope = switches[i] < 0 ? '╱' : '╲'
      b.lastElementChild.textContent = slope
      b.setAttribute('aria-label', `Turn mirror ${i + 1}, sloping ${switches[i] < 0 ? 'up' : 'down'}`)
      b.classList.remove('struck')
      taps[i].classList.remove('struck')
    }
  }
  for (const [i, b] of controls.entries()) {
    b.onclick = taps[i].onclick = () => {
      if (state.lit) return
      switches[i] *= -1
      state = actor.aim()
      fx.tone(349 + i * 73, 0.128, 0.086)
      show()
      if (state.lit) {
        for (const e of [...taps, get('.chords'), get('.helpers')]) e.hidden = true
        back.hidden = false
        done()
        back.focus({ preventScroll: true })
      }
    }
  }
  get('#beacon').onclick = () => {
    label.textContent = 'Turn mirror ' + (state.last + 1) + ' where the light slips away'
    controls[state.last].classList.add('struck')
    taps[state.last].classList.add('struck')
  }
  get('#resetLight').onclick = () => {
    switches.splice(0, 4, ...start)
    state = actor.aim()
    show()
  }
  back.onclick = exit
  show()
  const point = vec()
  let width = 0,
    height = 0
  return {
    update(dt) {
      if (!reduced.matches) time += dt
      actor.rock(time)
    },
    camera(cam) {
      const p = actor.root.position
      cam.position.set(p.x, p.y + 6.53, p.z + 2.22)
      cam.lookAt(p.x, p.y + 1.32, p.z)
      cam.fov = (Math.atan(Math.max(2.612, 2.64 / cam.aspect) / 5.664) * 360) / pi
      cam.updateProjectionMatrix()
      if (state.lit || (width === innerWidth && height === innerHeight)) return
      width = innerWidth
      height = innerHeight
      cam.updateMatrixWorld()
      const rect = root.getBoundingClientRect()
      for (const [i, mirror] of mirrors.entries()) {
        mirror.getWorldPosition(point)
        point.y += 0.528
        point.project(cam)
        const s = taps[i].style
        s.left = (0.5 + point.x * 0.5) * width - rect.left + 'px'
        s.top = (0.5 - point.y * 0.5) * height - rect.top + 'px'
      }
    },
  }
}

// The same little fleet that was folded into the captain’s chart now
// swims in the air over the seawall. Each fish pivots at the tail joint.
export function shoal(parent, home) {
  const fish = []
  for (let i = 0; i < 8; i++) {
    const hull = group()
    const c = [0x239cbb, coral, 0xff9427, 0x188ba8][(i + (i >> 2)) % 4]
    oval(hull, 0, 0, 0, 0.248, 0.117, 0.078, c)
    oval(hull, -0.01, -0.045, 0, 0.2, 0.077, 0.078, parchment)
    oval(hull, -0.043, 0.083, 0, 0.098, 0.061, 0.032, c).rotation.z = 0.318
    for (const s of [-1, 1]) {
      oval(hull, 0.018, -0.026, 0.095 * s, 0.104, 0.035, 0.009, brass).rotation.y = 0.524 * s
      oval(hull, 0.125, 0.044, 0.063 * s, 0.031, 0.034, 0.018, dark)
      oval(hull, 0.118, 0.052, 0.081 * s, 0.011, 0.011, 0.006, parchment)
      oval(hull, -0.086, 0.016, 0.077 * s, 0.024, 0.071, 0.007, gold).rotation.z = 0.197
    }
    const body = join(hull, parent)
    const fin = group()
    for (const s of [-1, 1])
      oval(fin, -0.07, 0.053 * s, 0, 0.105, 0.045, 0.03, c).rotation.z = -0.637 * s
    fish.push({ body, tail: join(fin, body, -0.213, 0, 0) })
  }
  return (t, k) => {
    for (let i = 0; i < fish.length; i++) {
      const { body, tail } = fish[i]
      const j = i % 4,
        s = i < 4 ? 1 : -1
      const a = 2.98 * t + 3.84 * j + s * 1.24
      const lift = T.MathUtils.smoothstep(k, 0.095 * j, 0.715 + 0.095 * j)
      body.visible = lift > 0
      if (!body.visible) continue
      const arc = 0.57 * Math.sin(1.43 * t + i)
      body.position.set(
        home[0] + s * (1.186 + 0.59 * j + 0.372 * arc),
        home[1] + lift * (1.417 + 0.337 * (j % 2) + 0.211 * Math.sin(a)),
        home[2] + 0.683 + arc,
      )
      body.rotation.set(
        0.36 * arc,
        (s < 0 ? 0 : pi) + 0.39 * Math.sin(1.43 * t + i),
        0.286 * Math.cos(a),
      )
      body.scale.setScalar(lift * (0.73 + 0.354 * (j % 2)))
      tail.rotation.y = 0.617 * Math.sin(9.44 * t + i)
    }
  }
}
