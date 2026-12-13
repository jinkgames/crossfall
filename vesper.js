import * as T from 'three'
import { box, mesh, group } from './world.js'
import { almanac, windows } from './almanac.js'
import { branches } from './grove.js'
import { seedGen } from './terrain.js'
import { foliage } from './flora.js'
import { lightBatches } from './districts.js'

// Two dog-legged galleries lead to the library and the telescope. The
// passages beneath them give the ground routes more than one way out.
export function vesper({
  root,
  solid,
  bake,
  block,
  trim,
  pipe,
  overhead,
  sign,
  wood,
  collider,
  cheap,
  concrete,
  brick,
  gravel,
  rand,
}) {
  const tint = (base, color, gain = 1.16) => {
    const m = base.clone()
    m.color.set(color).multiplyScalar(gain)
    return m
  }
  const marble = tint(concrete, 0xffe3be),
    sandstone = tint(brick, 0xffc9a1, 1.9),
    plaster = tint(gravel, 0xffb686, 1.6),
    blue = tint(concrete, 0x4b83ac),
    ink = 0x162a47,
    gold = 0xe2a953,
    bronze = 0x875637
  const sides = [-1, 1]
  const deck = 3.6
  const lit = [],
    glow = []
  const light = (x, y, z, w, h, d, c, r) => {
    lit.push([x, y, z, w, h, d, c])
    if (r) glow.push([x, y, z, c, r])
  }
  const bead = new T.SphereGeometry(1, cheap ? 6 : 9, cheap ? 4 : 6)
  const ball = new T.SphereGeometry(1, cheap ? 10 : 18, cheap ? 8 : 12)
  const metal = new T.MeshStandardMaterial()
  const shape = (parent, geometry, color, x, y, z) => {
    const skin = metal.clone()
    skin.color.set(color)
    return mesh(geometry, skin, parent, x, y, z)
  }
  const globe = (p, x, y, z, r, c) => {
    const part = shape(p, r > 0.22 ? ball : bead, c, x, y, z)
    part.scale.setScalar(r)
    return part
  }
  const hoop = (p, r, t, c, x = 0, y = 0, z = 0) => {
    return shape(p, new T.TorusGeometry(r, t, cheap ? 5 : 7, cheap ? 40 : 72), c, x, y, z)
  }

  // The meridian stays fixed. The ecliptic and the tilted lunar orbit
  // have separate pivots, each drawn as a single polished brass assembly.
  function orrery() {
    const hub = 8.28
    block(0, 0, 0, 4, 2.14, 4, blue)
    for (const [y, w, h, c] of [
      [0.18, 4.16, 0.36, bronze],
      [0.36, 4.18, 0.068, gold],
      [0.49, 4.07, 0.14, ink],
      [1.89, 4.08, 0.083, gold],
      [2.035, 4.19, 0.2, bronze],
      [2.14, 4.13, 0.04, gold],
    ])
      trim(0, y, 0, w, h, w, c)
    for (const s of sides)
      for (const t of sides) {
        trim(1.942 * s, 1.1, 1.942 * t, 0.23, 1.65, 0.23, bronze)
        trim(2.012 * s, 1.2, 2.012 * t, 0.112, 1.17, 0.112, gold)
        globe(solid, s * 1.7, 2.27, t * 1.7, 0.173, gold)
      }
    for (const s of sides) {
      draw('dial', 0, 1.19, 2.007 * s, 1.233, 1.233, s === 1 ? 0 : Math.PI)
      draw('chart', 2.007 * s, 1.19, 0, 2.755, 1.225, (s * Math.PI) / 2)
      for (const u of sides) draw('tile', 1.225 * u, 1.19, 2.007 * s, 1, 1.23, s === 1 ? 0 : Math.PI)
    }
    const drum = (base, top, r, R, c) => pipe([0, base, 0], [0, top, 0], r, c, R, cheap ? 12 : 24)
    drum(2.16, 2.31, 1.86, 1.79, bronze)
    drum(2.31, 2.39, 1.81, 1.83, gold)
    drum(2.39, 2.8, 1.59, 1.37, ink)
    drum(2.8, 2.93, 1.42, 1.31, gold)
    drum(2.93, 3.52, 1.19, 0.68, bronze)
    drum(3.52, 4.62, 0.68, 0.5, ink)
    drum(4.62, 4.81, 0.56, 0.84, gold)
    drum(4.81, 4.99, 0.84, 0.68, bronze)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        x = Math.cos(a),
        z = Math.sin(a)
      pipe([x * 1.61, 2.39, z * 1.61], [x * 1.39, 2.8, z * 1.39], 0.046, gold, 0.046, 5)
      if (i % 2 === 0)
        pipe([x * 1.19, 2.93, z * 1.19], [x * 0.56, 4.62, z * 0.56], 0.074, gold, 0.042, 5)
    }
    collider(0, 2.14, 0, 2.65, 0.79, 2.65, 'metal')
    collider(0, 2.93, 0, 1.42, 2.08, 1.42, 'metal')
    const frame = group(solid)
    frame.position.y = hub
    frame.rotation.y = -0.49
    hoop(frame, 3.38, 0.122, gold)
    hoop(frame, 3.17, 0.058, bronze)
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24
      const x = Math.sin(a),
        y = Math.cos(a)
      box(frame, x * 3.26, y * 3.26, 0, i % 4 ? 0.047 : 0.123, 0.26, 0.066, gold).rotation.z = -a
      if (i % 4 === 0) globe(frame, x * 3.51, y * 3.51, 0, 0.124, bronze)
    }
    pipe([0, hub + 3.42, 0], [0, hub + 4.31, 0], 0.102, gold, 0.01)
    globe(solid, 0, hub + 3.83, 0, 0.14, gold)
    const ring = (r, tilt, tint) => {
      const axle = group(root)
      const motion = group(axle)
      axle.rotation.x = tilt
      axle.rotation.order = 'YZX'
      hoop(motion, r, 0.053, gold)
      if (r > 2) hoop(motion, r - 0.11, 0.019, bronze)
      const orb = globe(motion, r, 0, 0, r > 2 ? 0.374 : 0.301, tint)
      orb.material.color.multiplyScalar(2.5)
      hoop(motion, r > 2 ? 0.492 : 0.326, 0.034, gold, r, 0, 0).rotation.x = 1
      globe(motion, -r, 0, 0, 0.182, gold)
      globe(motion, 0, r, 0, 0.102, 0xc4e6ff)
      bake(motion, false)
      const m = motion.children[0].material
      m.roughness = 0.29
      m.metalness = 0.39
      m.emissive.set(0x342123)
      axle.position.y = hub
      return { axle, motion }
    }
    const outer = ring(2.68, 1.18, 0x128dbb)
    const inner = ring(1.75, 0.76, 0xe84326)
    inner.axle.rotation.z = 0.83
    const star = globe(root, 0, hub, 0, 0.836, gold)
    star.material = new T.ShaderMaterial({
      vertexShader: `
        varying vec3 n;varying vec3 v;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          n=normalMatrix*normal; v=-p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        varying vec3 n;varying vec3 v;
        void main(){
          float l=clamp(dot(normalize(n),normalize(v)),.0,1.);
          gl_FragColor=vec4(mix(vec3(2.1,.43,.025),vec3(5.8,3.14,.71),l*l),1.);
          #include <colorspace_fragment>
        }`,
    })
    for (const s of sides) glow.push([0, hub, 0.81 * s, 0xffad41, 6.1])
    return (time) => {
      outer.axle.rotation.y = 0.4 + time * 0.132
      outer.motion.rotation.z = 0.28 + time * 0.274
      root.userData.tooth = Math.floor((outer.motion.rotation.z * 24) / Math.PI)
      inner.axle.rotation.y = 2.9 - time * 0.184
      inner.motion.rotation.z = -0.7 - time * 0.42
    }
  }
  const draw = almanac(solid)
  const amber = 0xffad52
  const lamp = (x, y, z, k = 1, hue = amber) => {
    const d = 0.31 * k
    light(x, y, z, d, 0.51 * k, d, hue, 2.8 * k)
    for (const u of sides)
      for (const v of sides) {
        trim(x + d * u * 0.5, y, z + d * v * 0.5, 0.04 * k, 0.51 * k, 0.04 * k, ink)
      }
    for (const u of sides) {
      trim(x, y + u * 0.264 * k, z, 0.45 * k, 0.064 * k, 0.45 * k, bronze)
      trim(x, y + u * 0.227 * k, z, 0.366 * k, 0.037 * k, 0.366 * k, gold)
    }
    pipe([x, y + 0.29 * k, z], [x, y + 0.5 * k, z], 0.31 * k, ink, 0.056 * k, 4).rotation.y = Math.PI / 4
    globe(solid, x, y + 0.51 * k, z, k * 0.052, gold)
  }
  // Narrow alcoves in the catalogue leave the two long sides readable
  // from the stairs. Shelves physically break the face into three bays.
  function bookcase(s) {
    const x = -2 * s,
      z = 13.3 * s
    block(x, 0, z, 6.3, 2.27, 1.3, wood, false)
    collider(x, 0, z, 6.55, 2.675, 1.56, 'wood')
    trim(x, 0.137, z, 6.41, 0.26, 1.42, bronze)
    trim(x, 0.274, z, 6.38, 0.064, 1.47, gold)
    for (const u of [-3.11, -1.05, 1.05, 3.11]) {
      trim(x + u, 1.32, z, 0.116, 2.11, 1.42, ink)
      trim(x + u, 1.16, z, 0.054, 1.7, 1.46, gold)
    }
    for (const t of sides) {
      const a = t === 1 ? 0 : Math.PI
      for (const u of [-2.08, 0, 2.08]) {
        draw(u || s !== t ? 'archive' : 'dial', x + u, 1.248, z + 0.656 * t, 1.98, 1.875, a)
      }
      if (t === s) for (const u of sides) lamp(x + u * 2.91, 2.08, z + 0.852 * t, 0.66)
      else
        for (let j = 1; j < 4; j++) trim(x, 0.315 + j * 0.468, z + t * 0.69, 6.28, 0.044, 0.084, bronze)
      draw('dial', x + t * 3.179, 1.33, z, 1.03, 1.03, (t * Math.PI) / 2)
    }
    for (const [y, w, h, d, c] of [
      [2.244, 6.51, 0.163, 1.52, ink],
      [2.323, 6.62, 0.04, 1.61, gold],
      [2.39, 6.67, 0.102, 1.69, bronze],
    ]) {
      trim(x, y, z, w, h, d, c)
    }
    for (const t of sides) trim(x, 2.536, z + 0.384 * t, 6.54, 0.126, 0.88, ink).rotation.x = 0.32 * t
    trim(x, 2.697, z, 6.7, 0.104, 0.14, gold)
    for (const t of sides) globe(solid, x + t * 3.26, 2.763, z, 0.121, gold)
  }
  function beacon(s) {
    const x = 4.46 * s,
      z = 4.2 * s
    block(x, 0, z, 1.78, 1.83, 1.78, marble)
    trim(x, 0.17, z, 1.92, 0.34, 1.92, ink)
    trim(x, 0.376, z, 1.88, 0.07, 1.88, gold)
    trim(x, 1.69, z, 1.96, 0.152, 1.96, bronze)
    trim(x, 1.814, z, 1.9, 0.11, 1.9, ink)
    for (const u of sides) {
      draw('tile', x, 0.982, z + 0.896 * u, 1.71, 1.04, u === 1 ? 0 : Math.PI)
      draw('tile', x + 0.896 * u, 0.982, z, 1.71, 1.04, (u * Math.PI) / 2)
    }
    pipe([x, 1.868, z], [x, 2.03, z], 0.61, gold, 0.476)
    lamp(x, 2.66, z, 2.1, s === 1 ? 0xffb450 : 0x6bcaff)
    collider(x, 1.83, z, 0.77, 1.48, 0.77, 'metal')
  }
  function coffer(s) {
    const x = 12.9 * s,
      z = 17.2 * s
    block(x, 0, z, 2.7, 1.14, 3.1, wood)
    for (const t of sides) {
      for (const u of sides) {
        trim(x + 1.327 * t, 0.57, z + 1.512 * u, 0.146, 1.163, 0.152, bronze)
        trim(x + 1.295 * t, 0.57, z + 0.878 * u, 0.17, 1.164, 0.101, ink)
      }
      draw('chart', x, 0.61, z + t * 1.558, 1.39, 0.692, t === 1 ? 0 : Math.PI)
      draw('tile', x + 1.363 * t, 0.59, z, 1.45, 0.693, (t * Math.PI) / 2)
    }
    for (const h of [0.11, 1.045]) trim(x, h, z, 2.786, 0.14, 3.175, ink)
    for (const v of [-1.43, -0.827, 0.827, 1.43]) {
      trim(x, 1.143, z + v, 2.68, 0.029, 0.119, gold)
    }
  }
  function steps(x, z, s) {
    for (let i = 0; i < 16; i++) {
      const y = (deck * (i + 1)) / 16
      const v = z - s * (i + 0.5) * 0.45
      block(x, 0, v, 3.8, y, 0.45, marble)
      trim(x, y - 0.068, v + 0.227 * s, 3.8, 0.09, 0.008, ink)
      trim(x, y - 0.036, v + 0.236 * s, 3.8, 0.019, 0.02, gold)
    }
    for (const u of sides) {
      const bar = (dx, y, w, h, c) =>
        trim(x + dx * u, y, z - s * 3.6, w, h, 8.05, c).rotateX(s * Math.atan(0.5))
      bar(1.818, 1.92, 0.214, 0.266, ink)
      bar(1.817, 2.064, 0.071, 0.048, gold)
      const xEdge = x + u * 1.91
      trim(xEdge, 0.112, z - s * 3.62, 0.056, 0.224, 6.96, ink)
      trim(xEdge, 0.245, z - s * 3.72, 0.074, 0.044, 6.75, gold)
      for (const [v, w, h] of [
        [5.591, 2.438, 1.56],
        [3.102, 1.839, 0.62],
      ]) {
        draw('tile', xEdge, 0.413 + h * 0.5, z - v * s, w, h, (u * Math.PI) / 2)
        for (const t of sides) {
          trim(xEdge, 0.413 + h * 0.5, z - s * v + t * w * 0.5, 0.042, h + 0.07, 0.041, bronze)
          trim(xEdge, 0.413 + (1 + t) * h * 0.5, z - v * s, 0.043, 0.04, w, gold)
        }
      }
      trim(xEdge, 1.589, z - 6.948 * s, 0.066, 2.967, 0.111, bronze)
    }
  }
  // A copper observing slit with a brass scope. The turntable and
  // instrument share one pivot, and keep a clear view over the balcony.
  const turrets = []
  function observatory(x, y, z, s) {
    const R = 2.22,
      count = cheap ? 20 : 32,
      skin = s > 0 ? 0x21828b : 0xa25742
    const cup = group(root)
    const cylinder = (g, lo, hi, r, c, R = r) =>
      shape(g, new T.CylinderGeometry(R, r, hi - lo, count), c, 0, (hi + lo) * 0.5, 0)
    cylinder(cup, 0, 0.69, R, ink)
    cylinder(cup, 0.03, 0.17, R + 0.056, bronze)
    cylinder(cup, 0.236, 0.288, R + 0.021, gold)
    cylinder(cup, 0.62, 0.811, R + 0.11, gold, R)
    const dome = group(cup)
    dome.position.y = 0.81
    const open = 0.31
    const start = Math.PI / 2 + open,
      arc = 2 * Math.PI - 2 * open
    const cap = (r, c, from, span) =>
      shape(dome, new T.SphereGeometry(r, count, cheap ? 6 : 10, from, span, 0, Math.PI / 2), c, 0, 0, 0)
    cap(R, skin, start, arc)
    cap(R * 0.866, ink, 0, Math.PI * 2)
    for (let i = 0; i <= 12; i++) {
      const a = start + (i * arc) / 12
      const rim = shape(dome, new T.TorusGeometry(R, 0.044, 5, 13, Math.PI / 2), gold, 0, 0, 0)
      rim.rotation.y = a + Math.PI
    }
    const slit = group(dome)
    slit.rotation.x = -0.31
    const lens = (base, end, r, c, t = r) => {
      const glass = shape(
        slit,
        new T.CylinderGeometry(t, r, end - base, cheap ? 12 : 20),
        c,
        0,
        0,
        (base + end) * 0.5,
      )
      glass.rotation.x = Math.PI / 2
      return glass
    }
    lens(1.51, 3.21, 0.414, bronze, 0.536)
    lens(2.374, 2.555, 0.58, gold)
    lens(2.79, 3.68, 0.584, ink, 0.633)
    lens(3.49, 3.774, 0.725, gold)
    lens(3.77, 3.81, 0.615, ink)
    lens(3.808, 3.842, 0.548, 0x1486a7)
    lens(3.84, 3.884, 0.395, 0x14376b)
    globe(slit, -0.189, 0.213, 3.89, 0.096, 0x8acdf4)
    bake(cup, false)
    const mat = cup.children[0].material
    mat.roughness = 0.39
    mat.metalness = 0.22
    cup.position.set(x, y, z)
    turrets.push([cup, s])
  }
  function cupola(x, y, z, r, color) {
    const n = cheap ? 12 : 20
    const cap = (base, rise, a, b, c) =>
      pipe([x, y + base * r, z], [x, y + (base + rise) * r, z], r * a, c, r * b, n)
    cap(0, 0.51, 1, 1, ink)
    cap(0.065, 0.049, 1.043, 1.056, gold)
    cap(0.405, 0.125, 1.1, 1.02, bronze)
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6
      trim(
        x + r * Math.sin(a),
        y + 0.259 * r,
        z + r * Math.cos(a),
        0.11 * r,
        0.273 * r,
        0.09 * r,
        gold,
      ).rotation.y = a
    }
    shape(
      solid,
      new T.SphereGeometry(r, n, 7, 0, Math.PI * 2, 0, Math.PI / 2),
      color,
      x,
      y + 0.53 * r,
      z,
    )
    cap(1.461, 0.224, 0.326, 0.092, gold)
    cap(1.67, 0.612, 0.052, 0.012, bronze)
    globe(solid, x, y + 1.923 * r, z, r * 0.123, gold)
  }
  // Keep the entrance and lancets in the wall plane. A narrow reveal
  // puts the lower panels in shade without projecting into a stair run.
  function facade(x, z, y, w, height, angle, variant) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const bar = (u, h, v, b, t, d, material) => {
      return trim(x + u * c + v * s, y + h, z - u * s + v * c, b, t, d, material).rotateY(angle)
    }
    const paint = (design, u, h, v, b, t) =>
      draw(design, x + u * c + v * s, y + h, z - u * s + v * c, b, t, angle)
    bar(0, 0.21, 0.015, w, 0.42, 0.132, bronze)
    bar(0, 0.472, 0.041, w, 0.102, 0.129, gold)
    const top = height - 0.116
    bar(0, top, 0.047, w + 0.178, 0.233, 0.269, ink)
    bar(0, top - 0.152, 0.055, w + 0.212, 0.055, 0.308, gold)
    bar(0, top - 0.283, 0.027, w + 0.132, 0.19, 0.166, bronze)
    for (const t of sides) {
      const u = t * (w * 0.5 - 0.152)
      bar(u, height * 0.5, 0.017, 0.294, height, 0.151, ink)
      bar(u, height * 0.5, 0.113, 0.123, height - 0.62, 0.048, bronze)
      bar(u, top - 0.421, 0.088, 0.415, 0.211, 0.225, bronze)
    }
    if (variant === 'door') {
      bar(0, 1.447, 0.058, 1.935, 2.897, 0.161, ink)
      paint('door', 0, 1.394, 0.144, 1.72, 2.77)
      for (const t of sides) bar(t * 0.94, 1.478, 0.125, 0.082, 2.942, 0.088, gold)
      return
    }
    if (variant === 'chart') {
      bar(0, 1.678, 0.055, w - 0.82, 1.83, 0.18, bronze)
      paint('chart', 0, 1.69, 0.15, w - 0.96, 1.667)
      return
    }
    const n = w > 6 ? 3 : w > 3.85 ? 2 : 1
    const width = Math.min(1.124, (w - 0.686) / n - 0.22)
    const rise = Math.min(top - 0.97, width * 2.12)
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) / n - 0.5) * (w - 0.598)
      const base = 0.577 + (height - rise - 0.932) * 0.29
      bar(u, base + 0.5 * rise, 0.049, width + 0.157, rise + 0.16, 0.148, ink)
      bar(u, base - 0.073, 0.099, width + 0.339, 0.164, 0.208, bronze)
      if (variant === 'tile') {
        draw(
          'tile',
          x + u * c + 0.129 * s,
          y + base + 0.5 * rise,
          z - u * s + 0.129 * c,
          rise,
          width,
          angle,
        ).rotateZ(Math.PI / 2)
      } else paint(variant, u, base + 0.5 * rise, 0.129, width, rise)
      if (variant === 'glass')
        glow.push([
          x + u * c + s * 0.15,
          y + base + rise * 0.567,
          z - u * s + c * 0.15,
          0xff8623,
          1.5 * rise,
        ])
    }
  }
  function tower(x, z, w, h, d, base, skin, entrance, roof) {
    block(x, 0, z, w, h, d, base)
    const upper = h > 6
    for (const t of sides) {
      const wall = (t * Math.PI) / 2,
        end = t > 0 ? 0 : Math.PI
      const face = x + t * w * 0.5,
        front = z + t * d * 0.5
      const first = upper ? 3.6 : h
      facade(face, z, 0, d, first, wall, t === entrance && !upper ? 'glass' : 'chart')
      facade(x, front, 0, w, first, end, t === entrance ? 'door' : 'glass')
      if (upper) {
        facade(face, z, 3.6, d, h - 3.6, wall, 'glass')
        facade(x, front, 3.6, w, h - 3.6, end, 'glass')
      }
    }
    overhead(x, h - 0.076, z, w + 0.51, 0.207, d + 0.51, skin)
    overhead(x, h + 0.043, z, w + 0.262, 0.113, d + 0.262, gold)
    roof(x, h + 0.086, z, entrance)
  }
  function library(s) {
    tower(-12.4 * s, 14.15 * s, 5, 7.5, 7.1, sandstone, ink, s, observatory)
    tower(18.05 * s, 2.8 * s, 4.9, 7.3, 5.2, plaster, bronze, -s, (x, y, z) =>
      cupola(x, y, z, 2.04, s > 0 ? 0x207581 : 0x692f3a),
    )
    tower(-7.35 * s, 5.7 * s, 3.3, 3.28, 4.1, plaster, ink, s, (x, y, z) =>
      cupola(x, y, z, 1.14, 0x157c8b),
    )
    for (const t of sides) {
      lamp(-12.4 * s + t * 1.59, 2.099, 17.938 * s, 0.84)
      trim(-12.4 * s + t * 1.59, 2.365, 17.835 * s, 0.124, 0.069, 0.408, bronze)
    }
  }
  function vault(s) {
    // Extrude the same shallow pointed arch through the gallery. Only the
    // haunches get low enough to catch a high jump alongside the walls.
    const x = 13.6 * s,
      z = 0.4 * s
    const opening = new T.Shape()
    opening.moveTo(-2.9, 2.31)
    opening.quadraticCurveTo(-2.47, 2.811, -1.32, 2.95)
    opening.quadraticCurveTo(-0.66, 2.99, 0, 3.12)
    opening.quadraticCurveTo(0.66, 2.99, 1.32, 2.95)
    opening.quadraticCurveTo(2.47, 2.811, 2.9, 2.31)
    opening.lineTo(2.9, 3.16)
    opening.lineTo(-2.9, 3.16)
    opening.closePath()
    const shell = new T.ExtrudeGeometry(opening, { depth: 4.08, curveSegments: 5, bevelEnabled: false })
    shape(solid, shell, 0xc59060, x - 2.04, 0, z).rotation.y = Math.PI / 2
    for (const t of sides) {
      for (const [d, b, h] of [
        [2.69, 0.42, 2.38],
        [2.15, 0.66, 2.72],
        [1.211, 1.21, 2.954],
      ]) {
        collider(x, h, z + d * t, 4.08, 3.16 - h, b)
      }
      const base = z + 2.959 * t
      trim(x, 1.189, base, 4.2, 2.38, 0.319, ink)
      trim(x, 2.311, base, 4.3, 0.184, 0.448, bronze)
      trim(x, 2.401, base, 4.326, 0.065, 0.481, gold)
      for (const u of sides) {
        draw('tile', x + 2.108 * u, 1.213, base, 0.28, 1.17, (u * Math.PI) / 2)
        draw('dial', x + 1.073 * u, 1.35, z + 2.792 * t, 1.58, 1.58, t > 0 ? Math.PI : 0)
      }
    }
    for (const t of sides) {
      light(x + t * 1.13, 3.007, z, 0.16, 0.13, 1.84, 0xffb459, 2.03)
      trim(x + t * 1.13, 3.102, z, 0.265, 0.147, 1.965, ink)
    }
  }
  function parapet(x, z, w, h, d, base) {
    block(x, deck, z, w, h, d, base)
    trim(x, deck + 0.08, z, w + 0.04, 0.157, d + 0.04, ink)
    trim(x, deck + h - 0.135, z, w + 0.086, 0.061, d + 0.086, bronze)
    trim(x, deck + h - 0.04, z, w + 0.15, 0.086, d + 0.15, gold)
    for (const t of sides) {
      const n = Math.ceil(Math.max(w, d) / 1.47),
        step = (Math.max(w, d) - 0.056) / n
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 - n / 2) * step
        if (w > d)
          draw(
            'tile',
            x + u,
            deck + h * 0.5,
            z + (d / 2 + 0.008) * t,
            step - 0.009,
            h - 0.321,
            t === 1 ? 0 : Math.PI,
          )
        else
          draw(
            'tile',
            x + (w / 2 + 0.008) * t,
            deck + h * 0.5,
            z + u,
            step - 0.009,
            h - 0.321,
            (t * Math.PI) / 2,
          )
      }
    }
  }
  function screen(s) {
    const x = 12.05 * s,
      z = 0.38 * s
    block(x, deck, z, 0.9, 2.31, 3.5, blue)
    for (const [h, w, d, c] of [
      [0.145, 1.01, 3.67, ink],
      [2.198, 1.11, 3.73, bronze],
      [2.33, 1.21, 3.83, gold],
    ]) {
      trim(x, deck + h, z, w, 0.123, d, c)
    }
    for (const u of sides) {
      trim(x, deck + 1.139, z + u * 1.71, 1.011, 2.184, 0.166, bronze)
      const outward = u !== s
      const design = outward ? 'dial' : 'chart'
      draw(
        design,
        x + u * 0.457,
        deck + 1.19,
        z,
        outward ? 1.81 : 3.06,
        outward ? 1.81 : 1.59,
        (u * Math.PI) / 2,
      )
      trim(x, deck + 1.11, z + u * 1.8, 0.13, 1.645, 0.021, gold)
    }
  }
  function passage(s) {
    for (const x of [6.18, 14.92]) {
      block(x * s, 0, 7.88 * s, 1, deck - 0.44, 1, sandstone)
      for (const y of [0.186, 2.825]) {
        trim(x * s, y, 7.88 * s, 1.155, 0.33, 1.155, ink)
        trim(x * s, y + 0.171, 7.88 * s, 1.172, 0.082, 1.172, gold)
      }
      for (const t of sides) {
        draw('tile', x * s, 1.51, 7.88 * s + 0.507 * t, 2.14, 0.788, t === 1 ? 0 : Math.PI).rotateZ(
          Math.PI / 2,
        )
        draw('tile', x * s + 0.507 * t, 1.51, 7.88 * s, 2.14, 0.788, (t * Math.PI) / 2).rotateZ(
          Math.PI / 2,
        )
      }
    }
    for (const z of [8.79, 10.38]) {
      trim(10.6 * s, 3.09, z * s, 9.92, 0.139, 0.347, ink)
      light(10.6 * s, 2.994, z * s, 3.33, 0.071, 0.152, 0xffad47, 2.18)
    }
    block(13.6 * s, 0, 5.3 * s, 4, deck - 0.44, 4, plaster)
    block(13.6 * s, 0, -6.55 * s, 4, deck - 0.44, 8.1, sandstone)
    for (const t of sides) {
      const face = 13.6 * s + 2 * t
      facade(face, 5.3 * s, 0, 4, 3.16, (t * Math.PI) / 2, 'chart')
      facade(face, -6.55 * s, 0, 8.1, 3.16, (t * Math.PI) / 2, 'glass')
    }
    vault(s)
  }
  function gallery(s) {
    steps(7.5 * s, 18.5 * s, s)
    steps(16.8 * s, -17.8 * s, -s)
    const slab = (x, z, w, d) => {
      block(x * s, deck - 0.44, z * s, w, 0.44, d, marble)
      trim(x * s, deck - 0.314, z * s, w + 0.059, 0.183, d + 0.059, ink)
      trim(x * s, deck - 0.227, z * s, w + 0.095, 0.041, d + 0.095, gold)
    }
    slab(10.6, 9.3, 10, 4)
    slab(13.6, 0.35, 4, 13.9)
    slab(15.15, -8.6, 7.1, 4)
    passage(s)
    // The high screen faces the opposite balcony. The ends have a view
    // of the court, with room behind the screen to change position.
    screen(s)
    parapet(9.35 * s, 7.56 * s, 5.4, 0.85, 0.52, sandstone)
    parapet(11.87 * s, -5.9 * s, 0.54, 0.9, 5.1, marble)
    parapet(17.5 * s, -6.84 * s, 2.4, 0.78, 0.48, blue)
    parapet(13.9 * s, 11.02 * s, 3.4, 0.96, 0.56, blue)
  }
  function gate(s) {
    const color = s > 0 ? 0x9b4730 : 0x225088
    const front = s > 0 ? Math.PI : 0
    // The two libraries are distinguished by a gilded sun or a blue dial.
    block(0, 0, s * 28, 44, 3.62, 1, sandstone, false)
    block(0, 0, s * 29.28, 9.04, 7.32, 3.58, plaster, false)
    trim(0, 7.29, s * 29.28, 9.62, 0.38, 4.12, ink)
    trim(0, 7.04, s * 29.28, 9.45, 0.163, 3.94, gold)
    for (const t of sides) {
      trim(3.861 * t, 3.72, s * 27.42, 0.71, 7.49, 0.34, ink)
      trim(3.861 * t, 3.676, s * 27.27, 0.45, 7.31, 0.14, color)
      for (const y of [0.33, 4.69, 6.88]) trim(3.861 * t, y, s * 27.33, 0.93, 0.256, 0.52, gold)
      lamp(3.028 * t, 2.19, 27.188 * s, 1.28)
      trim(3.028 * t, 2.65, 27.287 * s, 0.623, 0.096, 0.525, bronze)
      draw('glass', 2.395 * t, 5.5, 27.474 * s, 1.24, 2.35, front)
      draw('dial', 2.885 * t, 1.098, 27.474 * s, 1.07, 1.07, front)
    }
    trim(0, 2.16, 27.458 * s, 3.83, 4.32, 0.178, ink)
    draw('door', 0, 2.125, 27.36 * s, 3.51, 4.25, front)
    draw('dial', 0, 5.96, 27.384 * s, 1.665, 1.665, front)
    for (const t of sides) trim(t * 1.921, 2.177, 27.397 * s, 0.159, 4.36, 0.274, gold)
    trim(0, 4.657, 27.409 * s, 4.546, 0.664, 0.411, ink)
    sign(
      0,
      4.646,
      27.194 * s,
      4.409,
      0.546,
      s > 0 ? 'AMBER LIBRARY' : 'AZURE LIBRARY',
      s > 0 ? '#732d26' : '#10374e',
      '#ffd789',
      front,
    )
    for (const j of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = (7.188 + 5.38 * i) * j
        facade(x, 27.5 * s, 0, 5.38, 3.62, front, i === 1 ? 'door' : 'tile')
      }
    }
  }
  function wall(s) {
    const face = (-s * Math.PI) / 2
    block(21 * s, 0, 0, 1, 2.54, 56, blue, false)
    for (const t of sides) {
      trim(20.519 * s, 0.242, 13.76 * t, 0.252, 0.483, 27.53, bronze)
      trim(20.519 * s, 2.462, 13.76 * t, 0.329, 0.162, 27.53, gold)
      trim(20.519 * s, 2.578, 13.76 * t, 0.386, 0.114, 27.53, ink)
      for (let i = 0; i <= 5; i++) {
        const z = i * 5.375 * t
        if (i || t === s) {
          const tall = i === 1 || i === 5
          const h = tall ? 5.11 : 3.102
          trim(20.578 * s, h * 0.5, z, 0.584, h, 0.75, bronze)
          trim(20.502 * s, h - 0.36, z, 0.596, 0.452, 0.782, ink)
          trim(20.502 * s, h - 0.092, z, 0.625, 0.109, 0.838, gold)
          if (i === 2 || i === 4) lamp(20.4 * s, h + 0.259, z, 1.05)
          if (tall) cupola(20.68 * s, h, z, 0.582, 0x258289)
        }
        if (i < 5) {
          const m = z + 2.69 * t
          draw('tile', 20.493 * s, 1.418, m, 3.895, 1.467, face)
          for (const v of sides) trim(20.478 * s, 1.418, m + v * 1.968, 0.065, 1.579, 0.058, bronze)
        }
      }
    }
    for (const z of [-21.74, 14.3]) {
      block(22.39 * s, 0, z * s, 3.74, 5.38, 5.1, sandstone, false)
      facade(20.5 * s, z * s, 2.585, 5.07, 2.87, face, 'glass')
      trim(22.31 * s, 5.422, z * s, 4.115, 0.261, 5.52, bronze)
    }
  }
  // Cypresses grow outside the walks. A ragged skirt of shoots rides
  // on a tapered core, bending most strongly on the tallest tips.
  const garden = foliage(root, true)
  const sprays = [],
    foliageSeed = seedGen(2785)
  function cypress(x, z, h) {
    const { vertex, face } = garden
    pipe([x, -1.37, z], [x, h * 0.5, z], 0.201, 0x492e27, 0.092, 6)
    const layers = cheap ? 7 : 11,
      n = cheap ? 4 : 6
    const bend = (rand() - 0.5) * h * 0.08
    const color = new T.Color(0x23483e)
    const width = h * (0.083 + 0.041 * rand())
    const angle = rand() * 5
    let prev
    for (let k = 0; k <= layers; k++) {
      const t = k / layers
      const X = x + bend * t * t,
        Y = h * (0.15 + t * 0.85)
      const r = width * Math.pow(Math.sin(t * Math.PI), 0.46) * (1.36 - 0.84 * t)
      const ring = []
      for (let j = 0; j < n; j++) {
        const a = angle + k * 0.64 + (j * 2 * Math.PI) / n
        const u = Math.sin(a) * r,
          v = Math.cos(a) * r
        ring.push(vertex([X + u * 0.62, Y, z + v * 0.62], color, 0.02 * t))
        if (k === 0 || k === layers) continue
        const m = foliageSeed()
        const hue = new T.Color(0.24, 0.473, 1.17).multiplyScalar(
          (0.352 + t * 0.78 + m * 0.761) * (0.84 + 0.222 * Math.sin(a)),
        )
        sprays.push([
          X + u * 0.67,
          Y + h * (0.015 - 0.032 * m),
          z + v * 0.67,
          r * (1.43 + 0.606 * m),
          h * (0.385 - 0.157 * t),
          a + 0.34 * m,
          0.27 - 0.43 * t + 0.114 * m,
          hue,
        ])
      }
      if (prev)
        for (let j = 0; j < n; j++) {
          const l = (j + 1) % n
          face(prev[j], ring[l], ring[j])
          face(prev[j], prev[l], ring[l])
        }
      prev = ring
    }
  }
  function silk(x, y, z, s, t) {
    // The selvedge is pinned to a thin brass crosspiece. More cloth
    // rides free near the tips and on both tails of the swallow cut.
    pipe([x, y - 2.67, z], [x, y + 0.53, z], 0.054, bronze)
    pipe([x - 0.1 * t, y, z], [x + 1.66 * t, y, z], 0.043, gold)
    globe(solid, x, y + 0.53, z, 0.11, gold)
    const { vertex, face } = garden
    const blue = new T.Color(s === 1 ? 0xf05324 : 0x157dab)
    const sun = new T.Color(0xffd472)
    const n = 10
    for (let j = 0; j <= 20; j++) {
      const v = j / 20
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const w = Math.abs(u - 0.5)
        const edge = i === 1 || i === n - 1 || j === 1 || j === 17
        const diamond = Math.abs(w + Math.abs(v - 0.36) * 1.82 - 0.307) < 0.062
        const c = edge || diamond ? sun : blue
        const p = [
          x + t * (0.21 + 1.254 * u + 0.161 * v * v),
          y - 2.903 * v + Math.pow(v, 4) * (0.51 - w),
          z - 0.215 * v * s + Math.sin(u * 9.1 + v * 2.43) * v * 0.154,
        ]
        const k = vertex(p, c.clone().multiplyScalar(0.87 + u * 0.44), 0.147 * v * (0.7 + u * 0.43))
        if (i && j) {
          face(k - n - 2, k - n - 1, k)
          face(k - n - 2, k, k - 1)
        }
      }
    }
  }
  function jasmine(x, y, z, side) {
    const { face, vertex } = garden
    const sea = new T.Color(0x568d51),
      rose = new T.Color(0xf4a4de)
    for (let j = 0; j < 11; j++) {
      const a = x + (j - 5) * 0.153,
        b = z + side * rand() * 0.192
      if (!(j % 3)) garden.ivy(a, y, b, j, cheap ? 5 : 9)
      const len = (0.48 + rand() * 0.72) * (j % 3 ? 1 : 1.38)
      for (let i = 0; i < (cheap ? 13 : 29); i++) {
        const t = rand(),
          angle = rand() * 6.283
        const radius = 0.218 - 0.124 * t,
          r = radius * (0.68 + rand() * 0.644)
        const A = a + 0.082 * Math.sin(5 * t + j)
        const h = y + 0.095 - t * len
        const B = b + side * (Math.cos(3 * t + j) * 0.077 + 0.114)
        const hue = t > 0.38 && rand() < 0.57 ? rose : sea
        const col = hue.clone().multiplyScalar(0.41 + 1.55 * rand())
        const sway = 0.041 * t
        const pt = (u, d, s) =>
          vertex(
            [
              A + r * (u * Math.sin(angle) + s * Math.cos(angle)),
              h - r * d,
              B + r * (u * Math.cos(angle) - s * Math.sin(angle)),
            ],
            col,
            sway + u * 0.041,
          )
        const base = pt(0, 0, 0),
          tip = pt(1.27, 0.87, 0)
        face(base, pt(0.61, 0.186, 0.52), tip)
        face(base, tip, pt(0.51, 0.26, -0.531))
      }
    }
  }
  function gardens() {
    for (const s of sides) {
      for (const [i, z] of [-25, -18.8, -14.2, -5, -2.4, 7.1, 11.1, 17, 20.9, 23.7].entries()) {
        const x = 22.68 + (i % 2) * 2.04 + rand() * 0.719
        cypress(s * x, z * s, 4.71 + rand() * 6.16)
      }
      for (const t of sides) {
        cypress((6.41 + 1.14 * rand()) * t, 30.108 * s, 9.6 + rand() * 3.402)
        cypress((13.5 + 2.51 * rand()) * t, 30.68 * s, 6.2 + rand() * 3.421)
        silk(t * 5.938, 6.407, s * 27.83, s, t)
        jasmine(t * 7.63, 3.68, s * 27.254, -s)
      }
      for (const z of [-24.72, -16.86, -8.908, -1.246, 7.884, 16.908, 24]) {
        for (let j = 0; j < 6; j++)
          garden.ivy(20.255 * s, 2.659 + rand() * 0.087, z * s + 0.16 * j, j, cheap ? 4 : 9)
      }
      silk(-14.426 * s, 8.312, 16.21 * s, s, s)
      jasmine(-13.871 * s, 7.521, 17.978 * s, s)
      jasmine(-11.039 * s, 7.521, 17.978 * s, s)
      jasmine(-6.952 * s, 3.313, 8.011 * s, s)
      jasmine(17.88 * s, 7.414, 5.709 * s, s)
    }
    return garden.build()
  }
  function hillside() {
    const horizon = group(root)
    // The roofs fall away below the overlook. Beyond them two separate
    // ridges follow the skyline, with different amounts of haze.
    for (let layer = 0; layer < 2; layer++) {
      const n = cheap ? 176 : 384
      const pos = [],
        indices = []
      for (let i = 0; i <= n; i++) {
        const a = (2 * Math.PI * i) / n
        const d = 61 + 25 * layer
        const x = Math.sin(a) * d,
          z = Math.cos(a) * d
        const rise =
          11 +
          8 * layer +
          Math.sin(5 * a + layer * 7) * 3.2 +
          Math.sin(9 * a - 0.7) * 1.9 +
          Math.cos(12 * a + layer * 5) * 3.72 +
          Math.cos(23 * a + 1.9) * 1.57
        pos.push(
          x,
          -9,
          z,
          x,
          rise +
            0.87 * rand() +
            0.68 * Math.cos(45 * a + layer * 7.3) +
            0.392 * Math.sin(78 * a) +
            0.39 * Math.cos(112 * a + layer * 5.5),
          z,
        )
        const j = 2 * i
        if (i) indices.push(j - 2, j - 1, j, j - 1, j + 1, j)
      }
      const hills = new T.BufferGeometry()
      hills.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      hills.setIndex(indices)
      hills.computeVertexNormals()
      shape(horizon, hills, layer ? 0x7d557c : 0x544c69, 0, 0, 0)
    }
    // A continuous ground surface closes the view below the parapets.
    box(horizon, 0, -2, 0, 127, 1.38, 127, 0x37283b)
    const houses = windows()
    // The observing terrace sits one level above the town. Show the
    // service lane and shop awnings below players on the upper walk.
    const lane = seedGen(700)
    for (const side of sides) {
      const row = group(horizon)
      row.position.x = 25.5 * side
      row.rotation.y = side > 0 ? 0 : Math.PI
      box(row, -2, -1.11, 0, 4.16, 0.59, 64, 0x594451)
      box(row, 0.23, -1.225, 0, 4.9, 0.47, 67, 0x61515c)
      box(row, -1.87, -0.61, 0, 0.238, 0.63, 61, 0x926e62)
      for (let i = -5; i <= 5; i++) {
        const z = i * 5.61
        const y = 1.04 + lane() * 0.86
        const color = i % 2 ? 0x14667a : 0x933d36
        const shop = box(row, 3.4, y / 2 - 0.6, z, 3.4, y + 1.2, 5.54, houses)
        const { uv } = (shop.geometry = shop.geometry.clone()).attributes
        for (let j = 0; j < uv.count; j++)
          uv.setXY(j, i / 6 + uv.getX(j) * 0.51, (i + uv.getY(j)) * 0.25)
        box(row, 3.4, y + 0.026, z, 3.87, 0.159, 5.64, 0x392c38)
        box(row, 3.4, y + 0.143, z, 3.68, 0.135, 5.56, 0xb06d4d)
        box(row, 3.4, y + 0.274, z, 3.22, 0.236, 5.22, 0x774955)
        if (i % 3) {
          box(row, 1.024, y - 0.33, z, 1.626, 0.116, 4.32, color).rotateZ(0.31)
          box(row, 0.262, y - 0.722, z, 0.096, 0.306, 4.36, color)
          box(row, 0.262, y - 0.831, z, 0.104, 0.045, 4.36, 0xeca260)
          for (const u of sides)
            box(row, 0.303, y * 0.5 - 0.89, z + u * 2.093, 0.091, y + 0.44, 0.089, bronze)
        }
        box(row, 3.13, y + 0.664, z + 0.657, 1.276, 0.847, 1.79, 0x805762)
        box(row, 3.13, y + 1.13, z + 0.657, 1.45, 0.166, 1.92, ink)
        box(row, 2.481, y + 0.722, z + 0.657, 0.076, 0.497, 1.479, 0x27283b)
        if (i % 2 === 0) {
          box(row, -1.762, 0.817, z - 0.414, 0.125, 2.74, 0.125, ink)
          box(row, -1.762, 2.16, z - 0.414, 0.46, 0.608, 0.46, 0xffd275)
          box(row, -1.762, 2.52, z - 0.414, 0.594, 0.114, 0.594, bronze)
        }
      }
    }
    const paint = [0x8e9ebe, 0xb89a95, 0xb397b5, 0xdba696, 0x8a7b8d]
    for (let i = 0; i < 62; i++) {
      const a = i * 2.4
      const w = 3.93 + rand() * 4.52,
        h = 3.39 + rand() * 6.154
      const x = Math.sin(a) * (31 + 16 * rand()),
        z = Math.cos(a) * (37 + 13 * rand())
      const g = group(horizon)
      g.position.set(x, 0, z)
      g.rotation.y = a
      const pane = houses.clone()
      pane.color.set(paint[i % 5])
      const building = box(g, 0, h / 2 - 1, 0, w, h + 2, 4.92, pane)
      const geometry = (building.geometry = building.geometry.clone())
      const { normal, uv } = geometry.attributes
      for (let j = 0; j < uv.count; j++) {
        const u = Math.round((normal.getX(j) ? 4.92 : w) / 1.55) / 6
        uv.setXY(
          j,
          (i % 6) / 6 + uv.getX(j) * u,
          1 - ((1 - uv.getY(j)) * Math.round((h + 2) / 2.69)) / 4,
        )
      }
      box(g, 0, h - 0.245, 0, w + 0.23, 0.155, 5.176, bronze)
      box(g, 0, h - 0.03, 0, w + 0.36, 0.317, 5.33, ink)
      const mast = i % 12 === 2 || i % 17 === 3
      if (mast) {
        const r = 1.15 + rand() * 0.552
        const drum = (y, h, rad, c) => shape(g, new T.CylinderGeometry(rad, rad, h, 10), c, 0, y, 0)
        drum(h + 1.883, 3.76, r, 0x9a7570)
        drum(h + 2.51, 0.414, r * 1.08, ink)
        drum(h + 3.73, 0.284, r * 1.25, bronze)
        for (let k = 0; k < 8; k++) {
          const u = k * Math.PI * 0.25
          box(g, r * Math.cos(u), h + 3.14, r * Math.sin(u), 0.457, 0.664, 0.457, 0x1b3d4a)
        }
        shape(
          g,
          new T.SphereGeometry(r * 1.132, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
          0x206375,
          0,
          h + 3.853,
          0,
        )
        shape(g, new T.CylinderGeometry(0.031, 0.116, 2.32, 5), gold, 0, h + 4.648 + r, 0)
      } else if (i % 3) {
        const t = i % 2 ? 1 : -1
        box(g, 0.193 * w * t, h + 0.616, -0.392, w * 0.49, 1.156, 2.818, 0x87575d)
        box(g, 0.193 * w * t, h + 1.271, -0.392, w * 0.53, 0.196, 3.143, ink)
        box(g, -0.296 * w * t, h + 0.594, 0.368, 0.445, 1.314, 0.676, bronze)
      }
      if (i % 5 === 0) {
        for (const x of [-1, 1]) box(g, x * w * 0.36, h + 1.281, -1.811, 0.082, 2.418, 0.082, bronze)
        for (let j = -1; j <= 1; j++)
          box(
            g,
            j * w * 0.239,
            h + 1.88,
            -1.811,
            0.17 * w,
            0.62 + 0.145 * j,
            0.048,
            j ? 0x267785 : 0xb75a36,
          )
        box(g, 0, h + 2.29, -1.811, w * 0.746, 0.069, 0.069, bronze)
      }
    }
    bake(horizon, false)
  }
  block(0, -0.32, 0, 44, 0.32, 58, concrete, false)
  const orbit = orrery()
  for (const s of sides) {
    gate(s)
    wall(s)
    gallery(s)
    library(s)
    bookcase(s)
    beacon(s)
    coffer(s)
  }
  light(0, 2.12, 0, 3.6, 0.073, 4.19, 0xffa938)
  hillside()
  const flutter = gardens()
  const breeze = branches(root, sprays)
  lightBatches(root, lit, glow)
  // Lanterns that light the tiles should also reach the player's hands.
  // Use the same mirrored pools as the stone shader without extra draws.
  root.userData.foreground = (p, fill) => {
    const x = p.z < 0 ? -p.x : p.x,
      z = Math.abs(p.z)
    const beacon = Math.exp(-0.16 * ((x - 4.46) ** 2 + (z - 4.2) ** 2 + (p.y - 2.66) ** 2))
    const blue = p.z < 0 ? beacon : 0
    const warm =
      beacon -
      blue +
      Math.exp(-0.28 * ((Math.abs(x + 2) - 2.91) ** 2 + (z - 14.15) ** 2 + (p.y - 2.08) ** 2)) +
      0.74 * Math.exp(-0.091 * ((x - 10.62) ** 2 + (z - 9.23) ** 2 + (p.y - 2.87) ** 2)) +
      0.82 * Math.exp(-0.2 * ((Math.abs(x) - 3.03) ** 2 + (z - 27.2) ** 2 + (p.y - 2.25) ** 2)) +
      0.61 * Math.exp(-0.032 * (x * x + z * z))
    fill.color.setRGB(0.27 + warm * 1.22, 0.49 + warm * 0.51 + blue * 0.53, 1 + blue * 0.93)
    fill.groundColor.setRGB(0.86 + warm, 0.28 + 0.47 * warm + 0.57 * blue, 0.147 + 0.81 * blue)
    return 2.26
  }
  return (time, player) => {
    breeze.value = time
    flutter(time, player)
    orbit(time)
    for (const [turntable, s] of turrets) {
      turntable.rotation.y = (s < 0 ? Math.PI : 0) + 0.82 + 0.76 * Math.sin(s * 0.17 * time + 0.58 * s)
    }
  }
}
