import { caldera } from './caldera.js'
import { flow } from './thermal.js'
import { orchard, railbed } from './orchard.js'
import { rosewater, tesserae, illuminate } from './rosewater.js'
import { annex, carpet } from './annex.js'
import { meridian } from './almanac.js'
import { vesper } from './vesper.js'
import { mosaic, saffron } from './saffron.js'
import { cables } from './cables.js'
import { signage } from './signage.js'
import { spillway } from './spillway.js'
import { markings, workshop } from './foundry.js'
import { freight, panels } from './cargo.js'
import { district } from './districts.js'
import { grove, forestFloor } from './grove.js'
import { finish, noiseTiles, derivePBRMaps } from './finish.js'
import { landscape, seedGen, treeTiles } from './terrain.js'
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const vec = (x, y, z) => new T.Vector3(x, y, z)
export const group = (p) => {
  let g = new T.Group()
  p?.add(g)
  return g
}
export function mesh(g, m, p, x, y, z) {
  let o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  p.add(o)
  return o
}
const unit = new T.BoxGeometry(),
  // Index the shared bevel once. Each baked piece then transforms 92
  // unique vertices while preserving the UV seams and hard normals.
  bevel = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 1, 0.12), 1e-7)
const materials = {}
export function box(p, x, y, z, w, h, d, c, b = false) {
  let o = mesh(
    b ? bevel : unit,
    c.isMaterial ? c : (materials[c] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.72 })),
    p,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function rod(p, a, b, r, c, r2 = r, n = 10, openEnded = false) {
  let v = b.clone().sub(a),
    mid = a.clone().lerp(b, 0.5),
    o = mesh(
      new T.CylinderGeometry(r2, r, v.length(), n, 1, openEnded),
      c.isMaterial ? c : (materials[c] ??= new T.MeshStandardMaterial({ color: c })),
      p,
      ...mid.toArray(),
    )
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return o
}
// Bake static parts into pre-sized buffers. Preserve the index and the true distance
// to each panel edge even on atlas tiles with shifted or repeated texture UVs.
export function bake(root, lit = true, edges = lit) {
  const groups = new Map()
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh) return
    const key = o.material.map ?? null
    if (!groups.has(key)) groups.set(key, { parts: [], vertices: 0, indices: 0 })
    const batch = groups.get(key),
      g = o.geometry,
      n = g.attributes.position.count
    batch.parts.push(o)
    batch.vertices += n
    batch.indices += g.index?.count ?? n
  })
  root.clear()
  const normalMatrix = new T.Matrix3(),
    p = vec(),
    n = vec()
  for (const [map, { parts, vertices, indices }] of groups) {
    const geo = new T.BufferGeometry()
    const make = (name, size) => {
      const data = new Float32Array(vertices * size)
      geo.setAttribute(name, new T.BufferAttribute(data, size))
      return data
    }
    const pos = make('position', 3),
      normal = make('normal', 3),
      uv = make('uv', 2),
      color = make('color', 3)
    const skin = root.userData.rigged ? make('armIndex', 1) : null
    const edge = edges ? make('margin', 4) : null
    const crevice = edges ? make('crevice', 1) : null
    // Spatial hash of substantial neighbor AABBs for fast baked vertex AO (<2ms/arena).
    const gridW = 16,
      gridH = 16,
      cells = crevice ? Array.from({ length: gridW * gridH }, () => []) : null
    const boxes = crevice ? [] : null
    if (crevice) {
      const b = new T.Box3()
      for (let pi = 0; pi < parts.length; pi++) {
        const part = parts[pi]
        const g = part.geometry
        if (!g.boundingBox) g.computeBoundingBox()
        b.copy(g.boundingBox).applyMatrix4(part.matrixWorld)
        const sx = b.max.x - b.min.x,
          sy = b.max.y - b.min.y,
          sz = b.max.z - b.min.z
        // Skip tiny trim slivers so only real structural masses cast architectural crevice AO.
        if ((sx > 0.22) + (sy > 0.22) + (sz > 0.22) < 2) continue
        const rec = {
          pi,
          minX: b.min.x,
          minY: b.min.y,
          minZ: b.min.z,
          maxX: b.max.x,
          maxY: b.max.y,
          maxZ: b.max.z,
        }
        boxes.push(rec)
        const gx0 = Math.max(0, Math.min(gridW - 1, Math.floor(((b.min.x - 0.65 + 32) / 64) * gridW)))
        const gx1 = Math.max(0, Math.min(gridW - 1, Math.floor(((b.max.x + 0.65 + 32) / 64) * gridW)))
        const gz0 = Math.max(0, Math.min(gridH - 1, Math.floor(((b.min.z - 0.65 + 40) / 80) * gridH)))
        const gz1 = Math.max(0, Math.min(gridH - 1, Math.floor(((b.max.z + 0.65 + 40) / 80) * gridH)))
        for (let gz = gz0; gz <= gz1; gz++)
          for (let gx = gx0; gx <= gx1; gx++) cells[gz * gridW + gx].push(rec)
      }
    }
    const index = vertices >= 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
    let base = 0,
      cursor = 0
    for (let pi = 0; pi < parts.length; pi++) {
      const part = parts[pi]
      const g = part.geometry,
        a = g.attributes,
        src = g.index?.array,
        len = a.position.count
      const panel = edge && g.type === 'BoxGeometry'
      normalMatrix.getNormalMatrix(part.matrixWorld)
      if (skin) skin.fill(part.userData.arm || 0, base, base + len)
      if (a.uv) uv.set(a.uv.array, base * 2)
      if (a.color) color.set(a.color.array, base * 3)
      for (let i = 0; i < len; i++) {
        const at = base + i
        p.fromBufferAttribute(a.position, i)
        n.fromBufferAttribute(a.normal, i)
        if (edge) {
          if (panel) {
            const w = n.x ? part.scale.z : part.scale.x,
              h = n.y ? part.scale.z : part.scale.y
            const u = n.x ? p.z : p.x,
              v = n.y ? p.z : p.y
            edge[4 * at] = (0.5 + u) * w
            edge[4 * at + 1] = (0.5 - u) * w
            edge[4 * at + 2] = (0.5 + v) * h
            edge[4 * at + 3] = (0.5 - v) * h
          } else edge.fill(1, 4 * at, 4 * at + 4)
        }
        p.applyMatrix4(part.matrixWorld).toArray(pos, at * 3)
        n.applyNormalMatrix(normalMatrix).normalize().toArray(normal, at * 3)
        if (crevice) {
          let ao = 0
          const wx = p.x,
            wy = p.y,
            wz = p.z
          const nx = n.x,
            ny = n.y,
            nz = n.z
          // Floor-joint grounding (y ~= 0) & underside overhang occlusion
          if (wy > -0.02 && wy < 0.52 && Math.abs(ny) < 0.72) {
            const t = 1 - wy / 0.52
            ao += t * t * 0.46
          }
          if (ny < -0.3) ao += -ny * 0.28
          // Architectural neighbor crevice AO
          const px = wx + nx * 0.14,
            py = wy + ny * 0.14,
            pz = wz + nz * 0.14
          const gx = Math.max(0, Math.min(gridW - 1, Math.floor(((px + 32) / 64) * gridW)))
          const gz = Math.max(0, Math.min(gridH - 1, Math.floor(((pz + 40) / 80) * gridH)))
          const bucket = cells[gz * gridW + gx]
          for (let k = 0; k < bucket.length; k++) {
            const rec = bucket[k]
            if (rec.pi === pi) continue
            const dx = px < rec.minX ? rec.minX - px : px > rec.maxX ? px - rec.maxX : 0
            const dy = py < rec.minY ? rec.minY - py : py > rec.maxY ? py - rec.maxY : 0
            const dz = pz < rec.minZ ? rec.minZ - pz : pz > rec.maxZ ? pz - rec.maxZ : 0
            const d2 = dx * dx + dy * dy + dz * dz
            if (d2 < 0.34) {
              ao += (1 - Math.sqrt(d2) / 0.583) * 0.44
              if (ao >= 0.84) break
            }
          }
          crevice[at] = ao > 0.84 ? 0.84 : ao
        }
        if (!a.color) part.material.color.toArray(color, at * 3)
      }
      if (src) for (let i = 0; i < src.length; i++) index[cursor++] = base + src[i]
      else for (let i = 0; i < len; i++) index[cursor++] = base + i
      base += len
    }
    geo.setIndex(new T.BufferAttribute(index, 1))
    const m = map ? parts[0].material.clone() : new T.MeshStandardMaterial({ roughness: 0.84 })
    m.vertexColors = true
    m.color.set(0xffffff)
    if (lit) finish(m, 'world')
    const o = mesh(geo, m, root, 0, 0, 0)
    o.receiveShadow = o.castShadow = lit
  }
  return root
}
function surface(base, kind) {
  let c = document.createElement('canvas')
  c.width = c.height = 512
  let ctx = c.getContext('2d')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)
  for (let size = 128; size >= 1; size /= 2) {
    let n = document.createElement('canvas')
    n.width = n.height = 512 / size
    let a = n.getContext('2d'),
      data = a.createImageData(n.width, n.width)
    for (let j = 0; j < data.data.length; j += 4) {
      let v = Math.random() * 255
      data.data[j] = data.data[j + 1] = data.data[j + 2] = v
      data.data[j + 3] = 255
    }
    a.putImageData(data, 0, 0)
    ctx.globalAlpha =
      size == 1 ? (kind == 1 ? 0.175 : kind === 3 ? 0.064 : 0.19) : kind === 3 ? 0.053 : 0.085
    ctx.drawImage(n, 0, 0, 512, 512)
  }
  ctx.globalAlpha = 1
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 ? '#fff6dc27' : '#19151033'
    ctx.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 4, Math.random() * 3)
  }
  if (kind == 0) {
    for (let i = 0; i < 512; i += 128) {
      ctx.fillStyle = '#181a1e55'
      ctx.fillRect(i, 0, 2, 512)
      ctx.fillStyle = '#fff6'
      ctx.fillRect(i + 2, 0, 1, 512)
      for (let j = 0; j < 512; j += 256) {
        ctx.fillStyle = '#0005'
        ctx.fillRect(i, j, 128, 2)
        for (let dx of [14, 114])
          for (let dy of [20, 126, 236]) {
            ctx.beginPath()
            ctx.arc(i + dx, j + dy, 2.5, 0, 7)
            ctx.fill()
          }
      }
    }
    for (let i = 0; i < 190; i++) {
      ctx.fillStyle = '#37271a0b'
      ctx.fillRect(Math.random() * 512, (i % 2) * 256, Math.random() * 10, Math.random() * 146)
    }
  }
  if (kind == 3) {
    // Wandering fibre, knots and end splits break up the board pattern.
    for (let j = 0; j < 16; j++) {
      const knot = 10 + Math.random() * 485
      for (let u = 1; u < 32; u += 0.62) {
        ctx.strokeStyle = Math.random() < 0.56 ? '#31190433' : '#ffdfac30'
        ctx.lineWidth = 0.32 + Math.random() * 0.86
        ctx.beginPath()
        for (let y = 0; y < 514; y += 6) {
          const k = (y - knot) * 0.047
          let x =
            u +
            Math.sin(y * 0.067 + j) * 0.57 +
            0.5 * Math.sin(y * 0.18 + u) +
            6 * Math.exp(-k * k) * Math.sin((u - 16) * 0.19)
          ctx.lineTo(j * 32 + x, y)
        }
        ctx.stroke()
      }
      ctx.fillStyle = '#28120777'
      ctx.beginPath()
      ctx.ellipse(j * 32 + 16, knot, 3.7, 10, 0.22, 0, 6.284)
      ctx.fill()
    }
    for (let i = 0; i < 1700; i++) {
      ctx.fillStyle = randTint()
      ctx.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 3, Math.random() * 117)
    }
    function randTint() {
      return Math.random() < 0.6 ? '#2516111b' : '#ffe2b917'
    }
    for (let i = 0; i < 512; i += 32) {
      ctx.fillStyle = '#160c0755'
      ctx.fillRect(i, 0, 2, 512)
      ctx.fillStyle = '#ffffea66'
      ctx.fillRect(i + 2, 0, 1, 512)
    }
  }
  if (kind == 4)
    for (let y = 0; y < 512; y += 16) {
      for (let x = y % 32 == 0 ? -24 : 0; x < 512; x += 48) {
        ctx.fillStyle = '#1008001b'
        ctx.fillRect(x, y, 47, 15)
        ctx.fillStyle = 'rgba(73,46,32,' + Math.random() * 0.28 + ')'
        ctx.fillRect(x + 1, y + 1, 45, 13)
        ctx.fillStyle = '#302b2850'
        ctx.fillRect(x, y, 48, 1)
        ctx.fillRect(x, y, 1, 16)
      }
    }
  if (kind == 2)
    for (let i = 0; i < 512; i += 22) {
      ctx.fillStyle = '#130f0e40'
      ctx.fillRect(i, 0, 6, 512)
      ctx.fillStyle = '#fff3'
      ctx.fillRect(i + 6, 0, 3, 512)
    }
  let map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  // Derive matching procedural Sobel normalMap + roughnessMap at startup (0 bytes on disk).
  const pbrParams =
    kind === 2
      ? { strength: 3.4, roughMin: 0.36, roughMax: 0.72 }
      : kind === 3
        ? { strength: 3.1, roughMin: 0.5, roughMax: 0.94 }
        : kind === 4
          ? { strength: 3.6, roughMin: 0.58, roughMax: 0.98 }
          : kind === 0
            ? { strength: 2.5, roughMin: 0.56, roughMax: 0.94 }
            : { strength: 2.8, roughMin: 0.52, roughMax: 0.92 }
  const derived = derivePBRMaps(c, pbrParams)
  const opts = { map }
  if (derived) {
    opts.normalMap = derived.normalMap
    opts.normalScale = new T.Vector2(kind === 2 || kind === 4 ? 0.95 : 0.78, kind === 2 || kind === 4 ? 0.95 : 0.78)
    opts.roughnessMap = derived.roughnessMap
  }
  return new T.MeshStandardMaterial(opts)
}
let concrete, gravel, siding, wood, brick, steelTex, cargo
// Prepare the selected arena one tile or strip per menu frame. If Play
// comes first, world() completes only that arena’s missing surfaces.
function* sharedTiles() {
  wood = surface('#977a56', 3)
  yield
  cargo = yield* freight()
  yield
  yield* noiseTiles
  yield
}
function* cityTiles() {
  concrete = surface('#d3cdc0', 0)
  yield
  gravel = surface('#bbb7aa', 1)
  yield
  brick = surface('#b1a59a', 4)
  yield
}
function* factoryTiles() {
  siding = surface('#b4b4ad', 2)
  yield
  steelTex = surface('#9e9c94', 2)
}
const shared = sharedTiles(),
  trail = forestFloor(),
  masonry = cityTiles(),
  industrial = factoryTiles()
export function warmWorld(arena) {
  if (!shared.next().done) return true
  if ((arena === 0 || arena === 2) && !treeTiles.next().done) return true
  if (arena === 2) return !trail.next().done
  if (!masonry.next().done) return true
  return (arena < 2 || arena === 7 || arena === 8) && !industrial.next().done
}
export function world(scene, arena, cheap = false) {
  while (warmWorld(arena)) {}
  const indoor = arena === 1
  const floorArt = [null, markings, null, null, null, mosaic, meridian, flow, railbed, carpet, tesserae][
    arena
  ]
  let pavement
  const spans = []
  function wire(a, b, sag, r = 0.018) {
    spans.push([a, b, sag, r])
  }
  const boards = []
  function sign(x, y, z, w, h, text, bg, fg, angle = 0) {
    boards.push({ x, y, z, w, h, text, bg, fg, angle })
  }
  let animate
  let root = group(scene),
    solid = group(root),
    vil = group(root),
    blocks = [],
    rand = seedGen(1833)
  const steel = 0x43545b,
    light = 0xcfd1c5,
    orange = 0xd86129,
    yellow = indoor ? 0xce8526 : 0xffab2f,
    ink = 0x273842,
    blue = 0x417383
  function collider(x, y, z, w, h, d, surface = 'stone') {
    const bounds = new T.Box3(vec(x - w / 2, y, z - d / 2), vec(x + w / 2, y + h, z + d / 2))
    bounds.surface = surface
    blocks.push(bounds)
  }
  // All layouts use the same playable footprint. Continue the perimeter
  // above roofs and bridges even where the scenery ends in a low parapet.
  for (const s of [-1, 1]) {
    const material = arena === 2 ? 'wood' : 'stone'
    collider(0, 0, s * 28, 44, 16, 1, material)
    collider(s * 21, 0, 0, 1, 16, 56, material)
  }
  function block(x, y, z, w, h, d, c = concrete, collision = true) {
    let o = box(solid, x, y + h / 2, z, w, h, d, c)
    if (c.isMaterial) {
      if (y < 0 && y + h === 0) pavement = c.map
      o.geometry = unit.clone()
      let { uv, normal } = o.geometry.attributes
      const phase = Math.abs(Math.sin(x * 9.31 + y * 1.51 + z * 6.72))
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          phase + (uv.getX(i) * (normal.getX(i) ? d : w)) / 5,
          (uv.getY(i) * (normal.getY(i) ? d : h)) / 5,
        )
    }
    if (collision) {
      const surface =
        c === wood || c.map === cargo.map || c.map === wood.map
          ? 'wood'
          : typeof c === 'number' || (steelTex && c.map === steelTex.map)
            ? 'metal'
            : 'stone'
      collider(x, y, z, w, h, d, surface)
    }
    return o
  }
  let trim = (...a) => box(solid, ...a)
  // Overhead trim can catch the shoulder camera without affecting movement
  // or sight lines. Measure it after the roofs have been pitched.
  const overhangs = []
  function overhead(...args) {
    const part = trim(...args)
    overhangs.push(part)
    return part
  }
  let pipe = (a, b, r, c, r2 = r, sides, openEnded) =>
    rod(solid, vec(...a), vec(...b), r, c, r2, sides, openEnded)
  function line(a, b, r, c) {
    rod(vil, vec(...a), vec(...b), r, c, r, 6)
  }
  function crate(x, z, h = 1.08, w = 1.65, y = 0) {
    const shell = cargo.clone()
    const aging = 0.5 + 0.5 * Math.sin(x * 53.16 + y * 18.39 + z * 9.11)
    const variant = Math.floor(aging * 2.99)
    const frame = indoor
      ? [0x766548, 0x646550, 0x867254][variant]
      : [0x9d7951, 0x966d48, 0xad8757][variant]
    shell.color.set(
      indoor ? [0xc8c6af, 0x9dbbad, 0xe3d5b9][variant] : [0xf3e5c0, 0xddddd5, 0xedcaa9][variant],
    )
    panels(block(x, y, z, w, h, w, shell), variant)
    for (let i of [-1, 1]) {
      for (let v of [-0.29, 0.29]) {
        trim(x + i * (w * 0.5 + 0.024), y + h * 0.5, z + w * v, 0.033, h, 0.052, ink)
        if (i === 1) trim(x + w * v, y + h + 0.015, z, 0.052, 0.03, w, ink)
      }
    }
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        for (let offset of [0.15, h - 0.15])
          trim(
            x + a * (w * 0.5 - 0.06),
            y + offset,
            z + b * (w / 2 + 0.025),
            0.065,
            0.065,
            0.025,
            steel,
          )
        trim(x + a * w * 0.5, y + 0.17, z + b * (w / 2 - 0.12), 0.06, 0.22, 0.27, steel)
      }

    for (let s of [-1, 1]) {
      for (let t of [-1, 1])
        trim(x + s * (w / 2 - 0.06), y + h / 2, z + t * (w / 2 - 0.06), 0.16, h, 0.16, frame)
      for (let i of [0.08, h - 0.08]) {
        trim(x, y + i, z + (s * w) / 2, w, 0.12, 0.06, frame)
        trim(x + (s * w) / 2, y + i, z, 0.06, 0.12, w, frame)
      }
      if (variant !== 1)
        trim(
          x,
          y + h / 2,
          z + s * (w / 2 + 0.022),
          Math.hypot(w - 0.1, h - 0.25),
          0.165,
          0.072,
          frame,
        ).rotation.z = s * Math.atan2(h - 0.25, w - 0.1)
      if (variant === 1)
        for (let j of [-1, 1]) {
          trim(x + j * w * 0.29, y + h * 0.5, z + s * (w / 2 + 0.037), 0.049, h, 0.024, 0x35403f)
          trim(x + j * w * 0.29, y + h * 0.36, z + s * (w / 2 + 0.052), 0.09, 0.105, 0.024, 0x898176)
        }
      const labelZ = z + s * (w / 2 + 0.072)
      trim(x + 0.24, y + h * 0.66, labelZ, 0.35, 0.23, 0.024, 0xd9d3b5)
      for (let j = 0; j < 15; j++) {
        const black = 0x383832
        trim(
          x + 0.103 + j * 0.012,
          y + h * 0.66 + 0.025,
          labelZ + s * 0.014,
          0.003 + ((j * 7) % 5) * 0.002,
          0.105,
          0.004,
          black,
        )
      }
      trim(x + 0.34, y + h * 0.66 + 0.024, labelZ + s * 0.014, 0.077, 0.098, 0.006, 0xbd542e)
      for (let j = 0; j < 2; j++)
        trim(
          x + 0.21,
          y + h * 0.66 - 0.05 - 0.024 * j,
          labelZ + s * 0.014,
          0.221 - 0.046 * j,
          0.014,
          0.005,
          ink,
        )
      for (let j of [-1, 1])
        for (let t of [0.09, h - 0.09]) {
          trim(x + j * (w * 0.5 - 0.091), y + t, z + s * (w * 0.5 + 0.039), 0.17, 0.13, 0.039, steel)
          trim(x + j * (w * 0.5 - 0.091), y + t, z + s * (w * 0.5 + 0.064), 0.05, 0.05, 0.014, ink)
        }
    }
  }
  function container(x, z, wide, c, y = 0, label) {
    let w = wide ? 6.1 : 2.6,
      d = wide ? 2.6 : 6.1
    let mat = steelTex.clone()
    mat.color.set(c).multiplyScalar(2.1)
    block(x, y, z, w, 2.65, d, mat)
    for (let s of [-1, 1]) {
      for (let t of [-1, 1])
        trim(x + s * (w / 2 - 0.06), y + 1.325, z + t * (d / 2 - 0.06), 0.18, 2.65, 0.18, steel)
      for (let i of [0.07, 2.58]) {
        trim(x, y + i, z + (s * d) / 2, w, 0.12, 0.09, c)
        trim(x + (s * w) / 2, y + i, z, 0.09, 0.12, d, c)
      }
      for (let i = -2.72; i < 2.9; i += 0.32)
        trim(
          x + (wide ? i : (s * w) / 2),
          y + 1.31,
          z + (wide ? (s * d) / 2 : i),
          wide ? 0.14 : 0.08,
          2.4,
          wide ? 0.08 : 0.14,
          c,
        )
      for (let i of [-0.85, -0.31, 0.31, 0.85])
        trim(
          x + (wide ? (s * w) / 2 : i),
          y + 1.33,
          z + (wide ? i : (s * d) / 2),
          0.07,
          2.45,
          0.07,
          light,
        )
    }
    const cargo = Math.abs(Math.round(x * 31 + z * 53)) % 3
    const tag = ['//   APEX', 'N  ·  06', 'ION   73'][cargo]
    sign(
      x,
      y + 1.86,
      z + d / 2 + 0.07,
      wide ? 2.2 : 1.3,
      0.58,
      label ?? tag,
      cargo === 1 ? '#db9c3f' : '#e4dfce',
      '#203342',
    )
    for (let s of [-1, 1]) {
      for (let j of [-1, 1]) {
        trim(
          x + (wide ? s * w * 0.5 : j * 0.92),
          y + 2.34,
          z + (wide ? j * 0.92 : s * d * 0.5),
          0.28,
          0.12,
          0.28,
          0xe99930,
        )
        trim(
          x + (wide ? s * w * 0.5 : j * 0.92),
          y + 0.32,
          z + (wide ? j * 0.92 : s * d * 0.5),
          0.26,
          0.14,
          0.26,
          0xcbd4ca,
        )
      }
      for (let j = 0; j < 4; j++)
        trim(
          x + (wide ? s * w * 0.5 : j * 0.18 - 0.3),
          y + 0.84,
          z + (wide ? j * 0.18 - 0.3 : s * d * 0.5),
          0.13,
          0.08,
          0.13,
          0xb8b5aa,
        )
    }
  }
  function rail(x, z, w, y = 3, axis = 0) {
    for (let h of [0.52, 1]) trim(x, y + h, z, axis ? 0.07 : w, 0.07, axis ? w : 0.07, yellow)
    for (let i = -w / 2; i <= w / 2 + 0.01; i += w / Math.ceil(w / 2))
      trim(x + (axis ? 0 : i), y + 0.5, z + (axis ? i : 0), 0.075, 1, 0.075, yellow)
  }
  const site = {
    root,
    solid,
    bake,
    block,
    trim,
    overhead,
    wire,
    pipe,
    crate,
    container,
    wood,
    steel,
    sign,
    blocks,
    collider,
    cheap,
    steelTex,
    concrete,
    brick,
    gravel,
    rand,
  }
  if (arena === 10) animate = rosewater(site)
  else if (arena === 9) animate = annex(site)
  else if (arena === 8) animate = orchard(site)
  else if (arena === 7) animate = caldera(site)
  else if (arena === 6) animate = vesper(site)
  else if (arena === 5) animate = saffron(site)
  else if (arena >= 3) animate = district({ ...site, night: arena === 3 })
  else if (arena === 2) animate = grove(site)
  else {
    block(0, -0.32, 0, 44, 0.32, 58, gravel, false)
    if (!indoor)
      for (let x of [-17, -9, 9, 17]) {
        for (let z = -24; z <= 24; z += 3) trim(x, 0.004, z, 0.11, 0.008, 1.8, 0xe8bf64)
      }
    for (let s of [-1, 1]) {
      block(0, 0, 28 * s, 44, indoor ? 11 : 4, 1, indoor ? brick : concrete, false)
      block(21 * s, 0, 0, 1, indoor ? 11 : 3.6, 56, indoor ? brick : concrete, false)
      trim(0, 1.22, 27.48 * s, 41, 0.32, 0.05, s > 0 ? blue : orange)
      trim(20.48 * s, 1.24, 0, 0.05, 0.32, 55, s > 0 ? orange : blue)
      for (let i = -18; i <= 18; i += 6) {
        trim(i, 2, 27.4 * s, 0.38, 4, 0.34, steel)
        trim(20.45 * s, 1.88, i, 0.4, 3.76, 0.46, steel)
      }
      // Outer service halls and skylights
      for (let side of [-1, 1]) {
        let x = side * 18,
          z = s * 12,
          height = side * s == 1 ? 7.5 : 5.7
        block(x, 0, z, 5, height, 9)
        for (let j of [-0.49, 0.49])
          trim(x + j, height * 0.5 + 0.34, z + 4.74 * s, 0.089, height + 0.68, 0.089, yellow)
        for (let j = 0.26; j < height + 0.5; j += 0.32)
          trim(x, j, z + 4.74 * s, 1, 0.064, 0.064, yellow)
        for (let i of [-1, 1]) {
          trim(x + 1.98 * i, height + 0.45, z, 0.1, 0.85, 9, steel)
          trim(x + 1.98 * i, height + 0.91, z, 0.14, 0.1, 9, yellow)
        }
        trim(x, height, z, 5.55, 0.26, 9.5, ink)
        trim(x - side * 2.52, 1.44, z, 0.06, 0.4, 9, side * s == 1 ? blue : orange)
        // Weathered roofline, vents and service conduits
        for (let j of [-2.45 * s]) {
          block(x, height, z + j, 3.21, 1.35, 2.6, 0x8b9090)
          for (let n = 0; n < 8; n++)
            trim(x - 1.62 * side, height + 0.25 + n * 0.121, z + j, 0.06, 0.06, 2.15, ink)
          trim(x, height + 1.39, z + j, 3.29, 0.11, 2.7, steel)
        }
        for (let dx of [-1.9, 1.9])
          pipe([x + dx, 0.2, z + 4.58 * s], [x + dx, height, z + 4.58 * s], 0.077, steel)
        for (let j = -3; j <= 3; j++) {
          trim(x - side * 2.52, height - 1.4, z + j, 0.1, 1.5, 0.92, 0x344857)
          trim(x - side * 2.6, height - 1.4, z + j, 0.08, 0.06, 1, steel)
        }
        trim(x, 1.7, z + 4.53 * s, 3.8, 3.4, 0.1, siding)
        for (let y = 0; y < 3.3; y += 0.24) trim(x, y, z + 4.59 * s, 3.8, 0.03, 0.08, steel)
        sign(
          x - side * 1.18,
          4.02,
          z + 4.52 * s,
          1.18,
          0.62,
          side * s == 1 ? 'PUMP 4' : 'BAY 2',
          '#293c41',
          '#f9c761',
          s > 0 ? 0 : Math.PI,
        )
      }
      // A walkable central freight bridge
      let x = s * 8
      block(x, 0, 0, 3.4, 3, 4.2)
      for (let t of [-1, 1]) {
        for (let i = 0; i < 14; i++) {
          let h = (3 * (14 - i)) / 14,
            z = t * (2.31 + i * 0.42)
          block(x, 0, z, 3.1, h, 0.42, steel)
          trim(x, h - 0.04, z + t * 0.21, 3.12, 0.08, 0.03, 0xc39a53)
        }
        pipe([x + s * 1.53, 4, t * 2.1], [x + s * 1.53, 1, t * 8], 0.045, yellow)
        for (let i = 0; i < 4; i++)
          trim(x + s * 1.53, 3.5 - i, t * (2.1 + i * 1.96), 0.08, 1, 0.08, yellow)
      }
      if (!indoor) rail(x + s * 1.62, 0, 4.2, 3, 1)
      rail(2.15 * s, s * 1.34, 4.3)
      trim(0, 2.66, 1.28 * s, 13, 0.38, 0.16, orange)
      // Leave a full walking lane between each barrier and the opposite handrail.
      block(4.65 * s, 2.99, 0.44 * s, 2.1, 1.16, 1.68, steel)
      // Divergent routes off spawn
      container(-6 * s, 16 * s, true, s == 1 ? blue : orange)
      crate(-2.05 * s, 16 * s)
      crate(5.5 * s, 19.2 * s, 1.05, 2.1)
      crate(7.7 * s, 19.2 * s, 2.1, 2.1)
      block(1.5 * s, 0, 12 * s, 5.1, 1.18, 1.12)
      trim(1.5 * s, 1, 12 * s, 5.14, 0.2, 1.16, yellow)
      container(11.85 * s, 11.8 * s, false, 0x496874)
      block(-4.3 * s, 0, 7.4 * s, 3, 4.25, 3.45)
      trim(-4.3 * s, 4.24, 7.4 * s, 3.3, 0.24, 3.75, steel)
      trim(-4.3 * s, 2.95, 7.4 * s, 3.04, 2.38, 3.49, s == 1 ? orange : blue)
      sign(
        -4.3 * s,
        2.98,
        9.16 * s,
        2.5,
        1.9,
        s == 1 ? 'A' : 'B',
        s == 1 ? '#c55223' : '#345963',
        '#efe7d5',
        s == 1 ? 0 : Math.PI,
      )
      crate(3.4 * s, 5.3 * s, 1.82, 1.84)
      crate(1.65 * s, 5.3 * s)
      crate(-13.4 * s, 6 * s, 1.12, 2.2)
      block(-13.4 * s, 0, 8.7 * s, 3.7, 1.04, 0.8)
      if (indoor) {
        crate(14 * s, 1 * s, 2.41, 2.15)
        crate(12 * s, -1.5 * s, 1.05, 2.1)
        container(-13 * s, 18 * s, false, 0x646854)
        crate(1.5 * s, 10.35 * s, 2.1, 1.9)
      } else {
        container(13.8 * s, 0.4 * s, false, s == 1 ? orange : blue)
        crate(18 * s, 1 * s, 1.14, 2.1)
        crate(18 * s, -1.15 * s, 2.28, 2.1)
      }
      // Overhead mains
      for (let i = 0; i < 2; i++) {
        let z = s * (11 + i * 0.95)
        pipe([-21, 5.2, z], [21, 5.2, z], 0.35, i ? steel : 0xc46133)
        for (let j = -18; j <= 18; j += 3) pipe([j, 5.2, z], [j + 0.12, 5.2, z], 0.4, ink)
      }
      for (let i of [-10.2, 10.2]) {
        block(i, 0, s * 11.45, 0.36, 5, 0.48, steel)
        trim(i, 4.72, s * 11.45, 0.62, 0.24, 2.4, ink)
        trim(i, 1.2, s * 11.45, 0.39, 0.45, 0.53, yellow)
      }
      if (indoor) {
        // Two overhead galleries lead from the main bridge to the service roofs
        block(13 * s, 2.73, 0, 7, 0.27, 2.35, steel)
        block(16.9 * s, 2.73, 0, 2.35, 0.27, 14.9, steel)
        for (let t of [-1, 1]) {
          rail(12.64 * s, t * 1.13, 5.9)
          for (let j = 0; j < 5; j++) trim(16.9 * s, 2.66, t * (j * 1.45 + 0.1), 2.45, 0.21, 0.12, ink)
          rail(18 * s, t * 3.6, 7.2, 3, 1)
        }
        crate(-1.2 * s, 17.45 * s, 1.13, 1.85)
        for (let j = 0; j < 9; j++) trim((j - 4) * 4.8, 11.5, s * 16, 1.8, 0.16, 5.4, steel)
        for (let x of [-16, -10, 11, 16]) {
          crate(x, 22 * s, 2.18, 2.15)
          crate(x, 22 * s, 1.1, 2.12, 2.18)
          crate(x + (x < 0 ? 2.15 : -2.15), 22 * s, 1.1, 2.12)
        }
        for (let i = -24; i <= 24; i += 3) {
          for (let y of [8.4, 9.3]) trim(20.28 * s, y, i, 0.14, 0.08, 3, steel)
        }
        for (let i = -24; i <= 24; i += 6) {
          trim(20 * s, 5, i, 0.53, 10, 0.55, ink)
          trim(13 * s, 11, i, 15, 0.3, 5.9, siding)
          trim(0, 10.3, i, 41, 0.45, 0.32, ink)
          trim(0, 8.94, i, 41, 0.17, 0.21, steel)
          for (let j = 0; j < 20; j += 1.6)
            trim(s * (j + 0.7), 9.62, i, 0.13, 2.1, 0.12, steel).rotation.z = j % 3.2 < 1 ? 0.82 : -0.82
        }
      } else {
        // dam buttresses
        for (let i = -6; i <= 6; i++) {
          rand()
          block(i * 7, -3, s * 43, 7, 18, 6, concrete, false)
          for (let j of [-2.25, -0.85, 0.85, 2.25]) {
            box(vil, i * 7 + j, 13.4, s * 39.2, 0.11, 3, 0.13, ink)
            box(vil, i * 7 + j, 16.4, s * 39.9, 0.064, 1.28, 0.064, steel)
          }
          for (let j of [16.2, 16.93]) box(vil, i * 7, j, s * 39.9, 7, 0.09, 0.09, yellow)
          if (i % 3 == 1) {
            for (let j = 0; j < 10; j++)
              box(vil, i * 7, 0.75 + j * 1.15, 39.82 * s, 6.2, 0.34, 0.42, steel)
          }
          box(vil, i * 7, 7, s * 39, 1.7, 18, 2.6, 0xb4b3a9).rotation.x = 0.21 * s
          box(vil, i * 7, 13.1, s * 39.9, 6.1, 3, 1, steel)
          box(vil, i * 7, 16, s * 40, 0.37, 4, 0.37, steel)
          box(vil, i * 7, 17.6, s * 40, 6.95, 0.15, 0.15, yellow)
          if (i % 3 == 0) {
            box(vil, i * 7, 18, s * 42, 5, 6, 6, light)
            box(vil, i * 7, 19.4, s * 38.99, 4.6, 1.1, 0.3, ink)
            box(vil, i * 7, 21, s * 42, 5.6, 0.36, 6.45, steel)
          }
        }
      }
      // Industrial pipe collars, structural braces, lighting poles and insulators
      for (let x of [-10.22, 10.22]) {
        for (let i = 0; i < 4; i++) trim(x, 3.95 + i * 0.17, 11.37 * s, 0.44, 0.065, 0.51, 0x927045)
        for (let j of [-1, 1]) pipe([x, 3.2, 11.5 * s], [x + j * 1.72, 4.86, 11.5 * s], 0.085, steel)
        if (indoor) continue
        box(vil, x, 4.32, s * 26, 0.13, 8.65, 0.15, ink)
        for (let j of [-1, 1]) {
          box(vil, x + j * 0.34, 8.6, s * 26, 0.62, 0.46, 0.38, ink)
          box(vil, x + j * 0.34, 8.59, s * 25.8, 0.53, 0.38, 0.07, 0xffecd1)
        }
      }
      if (indoor) continue
      for (let j = 0; j < 3; j++) {
        const y = 9.9 - j * 0.22,
          z = s * (17 + j * 0.4)
        wire([-20, y, z], [20, y, z], 2, 0.022)
      }
      for (let i of [-1, 1]) {
        line([i * 20, 0, s * 17.45], [i * 20, 10.2, s * 17.45], 0.11, steel)
        for (let j = 0; j < 3; j++)
          line([i * 20, 9.89 - 0.22 * j, s * 16.3], [i * 20, 9.89 - 0.22 * j, s * 18.6], 0.054, ink)
      }
      // Substation towers and hanging cables
      for (let i of [-1, 1]) {
        let x = s * 26,
          z = i * 24
        for (let t of [-1, 1]) {
          line([x + 3 * t, 0, z], [x + 0.45 * t, 20, z], 0.15, steel)
          for (let j = 0; j < 5; j++)
            line(
              [x + (3 - j * 0.51) * t, j * 4, z],
              [x - (2.49 - j * 0.51) * t, j * 4 + 4, z],
              0.08,
              steel,
            )
        }
        for (let h of [14, 17, 20]) {
          line([x - 4, h, z], [x + 4, h, z], 0.15, steel)
          if (s === 1) wire([-26, h, z], [26, h, z], 3.042, 0.028)
        }
      }
    }
    block(0, 2.58, 0, 12.65, 0.42, 2.65, steel)
    for (let x of [-4.9, 4.9]) block(x, 0, 0, 0.46, 2.6, 2.5, ink)
    if (!indoor) {
      landscape(root)
      animate = spillway({ root, trim, pipe, rand, cheap })
    }
  }
  if (indoor) animate = workshop({ root, cheap, pipe, trim, rand, steel, ink, orange })
  // Contact shading and grit at the foot of solids
  let layer = document.createElement('canvas')
  layer.width = floorArt && !cheap ? 1056 : 768
  layer.height = floorArt && !cheap ? 1392 : 1024
  let a = layer.getContext('2d')
  a.scale(layer.width / 44, layer.height / 58)
  a.translate(22, 29)
  floorArt?.(a, rand)
  for (let b of blocks)
    if (b.min.y == 0) {
      for (let i = 1; i <= 12; i++) {
        let h = i * i * 0.006
        a.fillStyle = 'rgba(19,15,13,' + 0.04 * (1 - i / 15) + ')'
        a.fillRect(b.min.x - h, b.min.z - h, b.max.x - b.min.x + h * 2, b.max.z - b.min.z + h * 2)
      }
    }
  for (let j = 0; j < 350; j++) {
    a.save()
    a.translate(rand() * 43 - 21.5, rand() * 57 - 28.5)
    a.rotate(rand() * 6.3)
    a.fillStyle = '#1e130f23'
    for (let i = 0; i < 35; i++) a.fillRect(rand() * 1.8, rand() * 0.53, rand() * 0.125, rand() * 0.15)
    a.restore()
  }
  const floorMap = new T.CanvasTexture(layer)
  if (floorArt) {
    floorMap.colorSpace = T.SRGBColorSpace
    floorMap.anisotropy = 4
  } else {
    const ao = mesh(
      new T.PlaneGeometry(44, 58),
      new T.MeshBasicMaterial({ map: floorMap, transparent: true, depthWrite: false }),
      root,
      0,
      0.014,
      0,
    )
    ao.rotation.x = -Math.PI / 2
  }
  cables(root, spans, arena === 3 ? 0x131b27 : 0x283138)
  const plates = group(root)
  signage(plates, boards, arena)
  bake(plates, false)
  bake(vil, false, true)
  bake(solid, true)
  for (let o of vil.children) {
    if (!arena) o.receiveShadow = o.castShadow = true
    finish(o.material, 'world')
  }
  if (indoor || arena >= 2)
    for (let o of solid.children) {
      const paint = floorArt && o.material.map === pavement ? floorMap : null
      finish(
        o.material,
        [
          '',
          'hall',
          'grove',
          'wet',
          'port',
          'sand',
          'vesper',
          'caldera',
          'orchard',
          'annex',
          'rosewater',
        ][arena],
        paint,
      )
      if (arena === 10) illuminate(o.material, root.userData.roseWindow)
    }
  const ceilings = overhangs.map((o) => new T.Box3().setFromObject(o))
  return { blocks, root, animate, ceilings }
}
export function lighting(s, low) {
  s.fog = new T.FogExp2(0xc7d4d9, 0.0106)
  let sun = new T.DirectionalLight(0xffdfae, 3.34)
  sun.position.set(-28, 41, -17)
  sun.castShadow = true
  let n = low ? 1024 : 2048
  sun.shadow.mapSize.set(n, n)
  Object.assign(sun.shadow.camera, { left: -36, right: 36, bottom: -36, top: 36, near: 1, far: 100 })
  sun.shadow.normalBias = 0.024
  sun.shadow.bias = -0.00019
  sun.shadow.radius = 2
  s.add(sun, new T.HemisphereLight(0xd0e3ff, 0x9d8b79, 1.49))
  return sun
}
