import * as T from 'three'
import { group, mesh, rod, vec } from './world.js'
import { oval } from './models.js'
import { pin, join, curve, ink, brass, gold, parchment, circle } from './felt.js'
import { seedGen } from './terrain.js'

const { smoothstep } = T.MathUtils

// The wish that went into Pip’s pocket when the book opened.
export function vision(scene, wish) {
  const dream = group(scene)
  const play = wish === 1 ? flock(dream) : wish === 2 ? woods(dream) : comet(dream)
  return (show, k) => {
    dream.visible = show
    if (show) play(k)
  }
}
function goose(parent) {
  const body = group()
  const blue = 0xbaddf4
  oval(body, 0, 0, 0, 0.236, 0.222, 0.597, parchment)
  oval(body, 0, 0.014, 0.452, 0.168, 0.114, 0.322, blue)
  curve(
    body,
    0.094,
    parchment,
    [0, 0.01, -0.323],
    [0, 0.057, -0.609],
    [0, 0.234, -0.936],
    [0, 0.238, -1.136],
  )
  oval(body, 0, 0.24, -1.146, 0.118, 0.129, 0.184, parchment)
  oval(body, 0, 0.208, -1.337, 0.097, 0.053, 0.123, brass)
  for (const s of [-1, 1]) {
    oval(body, s * 0.104, 0.269, -1.172, 0.016, 0.025, 0.023, ink)
    rod(body, vec(s * 0.089, -0.101, 0.28), vec(s * 0.12, -0.123, 0.624), 0.023, brass, 0.031, 7)
    oval(body, s * 0.121, -0.126, 0.622, 0.061, 0.017, 0.081, brass)
  }
  join(body, parent)
  const pair = []
  for (const s of [-1, 1]) {
    const shoulder = group()
    oval(shoulder, 0.331 * s, 0, 0, 0.421, 0.096, 0.279, parchment)
    join(shoulder, body, s * 0.161, 0.007, -0.054)
    const hand = group()
    for (let i = 0; i < 7; i++) {
      const x = 0.471 - i * 0.068
      const y = 0.264 - i * 0.094
      const z = i * 0.091 - 0.087
      const tip = oval(hand, x * s, 0.01, z, y + 0.284, 0.041, 0.103, i % 2 ? blue : parchment)
      tip.rotation.y = -s * (0.229 + i * 0.133)
    }
    join(hand, shoulder, 0.612 * s, 0, 0)
    pair.push({ shoulder, hand, s })
  }
  return { body, pair }
}
function flock(parent) {
  const leader = goose(parent)
  const members = [leader]
  for (let i = 0; i < 6; i++) {
    const body = leader.body.clone()
    parent.add(body)
    const pair = sides(body)
    members.push({ body, pair })
  }
  function sides(body) {
    return body.children
      .filter((o) => o.isGroup)
      .map((shoulder, i) => ({
        shoulder,
        hand: shoulder.children.find((o) => o.isGroup),
        s: i ? 1 : -1,
      }))
  }
  return (k) => {
    const beat = k * 31
    for (const [i, { body, pair }] of members.entries()) {
      const s = i === 0 ? 0 : i % 2 ? 1 : -1
      const n = Math.ceil(i / 2)
      const a = beat - i * 1.06
      body.position.set(
        -2.67 + 3.36 * k + s * n * 3.79,
        5.378 + 0.184 * Math.sin(a) + 1.66 * Math.sin(k * 3.14) + n * 0.39,
        16.317 - k * 8.548 + n * 1.257,
      )
      body.rotation.set(0.131 * Math.cos(k * Math.PI), -0.139, 0.099 * Math.sin(k * 5))
      body.scale.setScalar(1.327 - 0.067 * n)
      for (const w of pair) {
        w.shoulder.rotation.z = w.s * (0.187 + 0.639 * Math.sin(a))
        w.hand.rotation.z = w.s * (-0.174 + 0.389 * Math.sin(a - 0.78))
      }
    }
  }
}

const crown = new T.IcosahedronGeometry(1, 1)
const bud = new T.IcosahedronGeometry(1, 0)
function tree(rand, col) {
  const g = group()
  const leaf = new T.MeshStandardMaterial({ color: col })
  const edge = new T.MeshStandardMaterial({ color: 0xffc453 })
  rod(g, vec(0, 0, 0), vec(0, 8.7, 0), 0.372, 0x623543, 0.084, 10)
  for (let j = -2; j <= 2; j++) {
    const h = 7.09 + (2 - Math.abs(j)) * 0.724 + rand() * 0.94
    const x = j * 0.67,
      z = (rand() - 0.5) * 1.622
    rod(g, vec(0, 3.89, 0), vec(x, h, z), 0.14, 0x60263a, 0.041, 8)
    mesh(crown, leaf, g, x, h, z).scale.set(1.427, 1.621, 1.38)
    for (let q = 0; q < 6; q++) {
      const a = rand() * circle
      const b = rand() * 2 - 1
      const r = Math.sqrt(1 - b * b) * 1.416
      mesh(
        bud,
        q % 3 ? leaf : edge,
        g,
        x + Math.cos(a) * r,
        h + b * 1.373,
        z + Math.sin(a) * r,
      ).scale.set(0.618, 0.786, 0.671)
    }
    pin(g, x, h, z + 1.731, 0.281, gold)
  }
  return join(g).children[0]
}
function woods(parent) {
  const rand = seedGen(521)
  const trees = [0xffb837, 0xd94426, 0xff7342].map((c) => {
    const p = tree(rand, c)
    const grove = new T.InstancedMesh(p.geometry, p.material, 18)
    grove.instanceMatrix.setUsage(T.DynamicDrawUsage)
    grove.frustumCulled = false
    parent.add(grove)
    return grove
  })
  const saplings = []
  for (let i = 0; i < 26; i++)
    for (const s of [-1, 1]) {
      saplings.push({
        x: s * (8.991 + rand() * 1.351),
        z: 19 - i * 4.219 + rand(),
        delay: 0.186 * rand() + i * 0.01,
        variant: (i + (1 + s)) % 3,
        scale: rand() * 0.27 + 0.853,
      })
    }
  const branch = new T.Object3D()
  return (k) => {
    for (const tree of trees) tree.count = 0
    for (const seed of saplings) {
      const z = seed.z + 48 * k
      if (z > 32 || z < -34) continue
      const h = smoothstep(k, seed.delay, seed.delay + 0.319)
      if (h < 0.004) continue
      branch.position.set(seed.x, -2.761, z)
      branch.scale.setScalar(h * seed.scale)
      branch.rotation.z = 0.047 * Math.sin(k * 11 + seed.z)
      branch.updateMatrix()
      const p = trees[seed.variant]
      p.setMatrixAt(p.count++, branch.matrix)
    }
    for (const tree of trees) if (tree.count) tree.instanceMatrix.needsUpdate = true
  }
}
function comet(parent) {
  const star = group()
  pin(star, 0, 0, 0, 1.139, gold)
  join(star, parent)
  star.children[0].material.emissive.setRGB(2.923, 1.277, 0.008)
  star.children[0].material.fog = false
  const tail = []
  const path = new T.CatmullRomCurve3([
    vec(16.1, 14.47, -4),
    vec(6.113, 10.511, 1.681),
    vec(-2.017, 8.178, 6.894),
    vec(-3.388, 6.216, 11.548),
    vec(-1.11, 3.607, 14.271),
    vec(-1.05, 2.183, 14.275),
  ])
  const steps = 160
  for (const c of [0xff3c20, 0xffaa16, 0xfffecc]) {
    const ribbon = mesh(
      new T.TubeGeometry(path, steps, 0.146, 6, false),
      new T.MeshBasicMaterial({ color: c, fog: false }),
      parent,
      0,
      0.31 * (tail.length - 1),
      0,
    )
    tail.push(ribbon)
  }
  const rays = star.children[0]
  const stars = new T.InstancedMesh(rays.geometry, rays.material, 43)
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  stars.frustumCulled = false
  parent.add(stars)
  const spark = new T.Object3D()
  return (k) => {
    const t = 1 - (1 - k) ** 1.51
    path.getPointAt(t, star.position)
    star.rotation.set(0.1, -0.46, t * 6.14)
    star.scale.setScalar(0.287 + 1.211 * (1 - smoothstep(t, 0.461, 0.95)))
    const from = Math.max(0, Math.floor((t - 0.34) * steps))
    const to = Math.floor(t * steps)
    for (const line of tail) {
      line.geometry.setDrawRange(from * 36, (to - from) * 36)
      line.visible = k < 0.96
    }
    stars.count = 0
    for (let i = 0; i < 43; i++) {
      const f = (i * 0.796 + t * 4.241) % 1
      const q = t - 0.282 * f
      const o = spark
      o.visible = q > 0
      if (!o.visible) continue
      path.getPointAt(q, o.position)
      o.position.x += 2.53 * Math.sin(5.311 * i) * f
      o.position.y += 2.167 * Math.cos(3.321 * i) * f
      o.rotation.set(0, -0.383, k * 7.33)
      o.scale.setScalar(0.168 * (1 - f))
      o.updateMatrix()
      stars.setMatrixAt(stars.count++, o.matrix)
    }
    if (stars.count) stars.instanceMatrix.needsUpdate = true
  }
}
