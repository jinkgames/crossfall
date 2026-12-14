// Colored multi-bounce GI volume (36x48x12 RGBA8) aligned with renderer.wasm's
// 48m x 64m x 12m world bounds. Zero bytes on disk; baked in ~3 ms per arena.
import * as T from 'three'

const X = 36,
  Z = 48,
  Y = 12,
  P = X * Z,
  N = P * Y

const emptyData = new Uint8Array([0, 0, 0, 0])
const emptyTex = new T.Data3DTexture(emptyData, 1, 1, 1)
emptyTex.format = T.RGBAFormat
emptyTex.type = T.UnsignedByteType
emptyTex.needsUpdate = true

export const radianceVolume = { value: emptyTex }
export const playerWorldPos = { value: new T.Vector3() }

const clampI = (v, max) => (v < 0 ? 0 : v >= max ? max - 1 : v)
const idx = (x, y, z) => (y * Z + z) * X + x

function addEmitter(buf, occ, wx, wy, wz, r, g, b, radius) {
  const cx = ((wx + 24) / 48) * X - 0.5
  const cz = ((wz + 32) / 64) * Z - 0.5
  const cy = (wy / 12) * Y - 0.5
  const rx = Math.ceil((radius / 48) * X)
  const rz = Math.ceil((radius / 64) * Z)
  const ry = Math.ceil((radius / 12) * Y)
  const x0 = Math.max(0, Math.floor(cx - rx)),
    x1 = Math.min(X - 1, Math.ceil(cx + rx))
  const z0 = Math.max(0, Math.floor(cz - rz)),
    z1 = Math.min(Z - 1, Math.ceil(cz + rz))
  const y0 = Math.max(0, Math.floor(cy - ry)),
    y1 = Math.min(Y - 1, Math.ceil(cy + ry))
  const invR2 = 1 / Math.max(0.25, radius * radius)
  for (let y = y0; y <= y1; y++) {
    const dy = ((y + 0.5) / Y) * 12 - wy
    for (let z = z0; z <= z1; z++) {
      const dz = ((z + 0.5) / Z) * 64 - 32 - wz
      for (let x = x0; x <= x1; x++) {
        const dx = ((x + 0.5) / X) * 48 - 24 - wx
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 > radius * radius) continue
        const i = idx(x, y, z)
        if (occ[i]) continue
        const w = 1 / (1 + d2 * invR2 * 3.8)
        const fall = Math.max(0, 1 - Math.sqrt(d2) / radius)
        const k = w * fall
        const o = i * 3
        buf[o] += r * k
        buf[o + 1] += g * k
        buf[o + 2] += b * k
      }
    }
  }
}

// Sample the Rosewater stained-glass canvas down to a tiny grid for authentic
// colored skylight & floor bounce seeding.
function sampleRoseWindow(glassTex) {
  const img = glassTex?.image
  if (!img || !img.width || !img.height || typeof document === 'undefined') return null
  try {
    const gw = 20,
      gh = 30
    const c = document.createElement('canvas')
    c.width = gw
    c.height = gh
    const ctx = c.getContext('2d')
    if (!ctx?.drawImage || !ctx?.getImageData) return null
    ctx.drawImage(img, 0, 0, gw, gh)
    const pixels = ctx.getImageData(0, 0, gw, gh)?.data
    if (!(pixels instanceof Uint8ClampedArray || pixels instanceof Uint8Array) || pixels.length < gw * gh * 4)
      return null
    return { w: gw, h: gh, data: pixels }
  } catch {
    return null
  }
}

// Per-arena sky + sunlit ground bounce palettes [skyRGB, floorBounceRGB]
const PALETTES = [
  // 0: Spillway (industrial sunlit concrete + cool sky)
  [
    [0.24, 0.34, 0.44],
    [0.44, 0.38, 0.3],
  ],
  // 1: Foundry (skylight cool blue + warm furnace floor)
  [
    [0.22, 0.31, 0.4],
    [0.52, 0.34, 0.18],
  ],
  // 2: Alder Mill (crisp mountain sky + golden sunlit dirt & mossy foliage)
  [
    [0.26, 0.38, 0.52],
    [0.58, 0.43, 0.21],
  ],
  // 3: Night Line (deep stormy indigo sky + cool slate rain floor)
  [
    [0.06, 0.11, 0.21],
    [0.07, 0.12, 0.2],
  ],
  // 4: Sunport (bright Mediterranean sky + warm sandstone bounce)
  [
    [0.3, 0.44, 0.58],
    [0.64, 0.46, 0.29],
  ],
  // 5: Saffron (bright noon sky + warm terracotta/ochre desert bounce)
  [
    [0.34, 0.44, 0.52],
    [0.72, 0.48, 0.24],
  ],
  // 6: Vesper (twilight violet-blue sky + dusk coral bounce)
  [
    [0.2, 0.18, 0.34],
    [0.42, 0.24, 0.2],
  ],
  // 7: Caldera (cool geothermal sky + steam cyan/rust bounce)
  [
    [0.22, 0.34, 0.42],
    [0.26, 0.38, 0.44],
  ],
  // 8: Orchard (spring sky + sunlit conservatory foliage bounce)
  [
    [0.28, 0.4, 0.46],
    [0.54, 0.48, 0.24],
  ],
  // 9: Annex (crisp winter skylight + warm wood/carpet floor bounce)
  [
    [0.24, 0.38, 0.54],
    [0.46, 0.33, 0.22],
  ],
  // 10: Rosewater (stained-glass vault + turquoise water & warm marble)
  [
    [0.14, 0.28, 0.32],
    [0.32, 0.54, 0.48],
  ],
]

export function bakeRadiance(blocks, arena = 0, levelRoot = null) {
  const occ = new Uint8Array(N)
  for (const b of blocks) {
    const l = b.min,
      h = b.max
    const x0 = clampI(Math.floor(((l.x + 24) / 48) * X + 0.25), X)
    const x1 = Math.min(X, Math.ceil(((h.x + 24) / 48) * X - 0.25))
    const z0 = clampI(Math.floor(((l.z + 32) / 64) * Z + 0.25), Z)
    const z1 = Math.min(Z, Math.ceil(((h.z + 32) / 64) * Z - 0.25))
    const y0 = clampI(Math.floor((l.y / 12) * Y + 0.25), Y)
    const y1 = Math.min(Y, Math.ceil((h.y / 12) * Y - 0.25))
    for (let y = y0; y < y1; y++)
      for (let z = z0; z < z1; z++)
        for (let x = x0; x < x1; x++) occ[idx(x, y, z)] = 1
  }

  let cur = new Float32Array(N * 3)
  let next = new Float32Array(N * 3)
  const skyVis = new Float32Array(N)

  const [sky, floor] = PALETTES[arena] || PALETTES[0]

  // Pass 0: Downward sky/sunlight visibility & sunlit floor bounce injection
  for (let z = 0; z < Z; z++) {
    const wz = ((z + 0.5) / Z) * 64 - 32
    for (let x = 0; x < X; x++) {
      const wx = ((x + 0.5) / X) * 48 - 24
      let vis = 1.0
      for (let y = Y - 1; y >= 0; y--) {
        const i = idx(x, y, z)
        if (occ[i]) {
          // Top face of a solid exposed to sky injects sunlit bounce into cell above
          if (y + 1 < Y && !occ[i + P] && vis > 0.15) {
            const o = (i + P) * 3
            cur[o] += floor[0] * vis * 0.65
            cur[o + 1] += floor[1] * vis * 0.65
            cur[o + 2] += floor[2] * vis * 0.65
          }
          vis *= 0.14
          continue
        }
        skyVis[i] = vis
        const o = i * 3
        const alt = (y + 0.5) / Y
        // Ambient sky contribution increases subtly with height
        const sk = vis * (0.42 + 0.58 * alt)
        cur[o] += sky[0] * sk
        cur[o + 1] += sky[1] * sk
        cur[o + 2] += sky[2] * sk
        // Sunlit ground plane (y === 0) bounces warm/colored light upward
        if (y === 0) {
          let fr = floor[0],
            fg = floor[1],
            fb = floor[2]
          if (arena === 2) {
            // Alder Mill: warm sunlit golden dirt along central path, mossy green on flanks
            const bend = 3 * Math.sin(wz * 0.21)
            const onPath = Math.max(0, 1 - Math.abs(wx - bend) / 4.2)
            fr = 0.26 + onPath * 0.52
            fg = 0.44 + onPath * 0.14
            fb = 0.15 + onPath * 0.08
          }
          cur[o] += fr * vis * 0.85
          cur[o + 1] += fg * vis * 0.85
          cur[o + 2] += fb * vis * 0.85
        }
      }
    }
  }

  // Arena-specific colored practical lamps & stained-glass/water bounce emitters
  if (arena === 10) {
    // Rosewater: project actual stained-glass skylight colors + turquoise pool upward bounce + golden sconces
    const glass = sampleRoseWindow(levelRoot?.userData?.roseWindow)
    for (let z = 0; z < Z; z++) {
      const wz = ((z + 0.5) / Z) * 64 - 32
      for (let x = 0; x < X; x++) {
        const wx = ((x + 0.5) / X) * 48 - 24
        const inPool = Math.abs(wx) < 5.3 && Math.abs(wz) < 11.3
        for (let y = 0; y < Y; y++) {
          const i = idx(x, y, z)
          if (occ[i]) continue
          const wy = ((y + 0.5) / Y) * 12
          const o = i * 3
          // Project along Rosewater sun angle (0.32, 1.0, -0.19) to skylight roof at y = 11.85
          const sx = wx + 0.32 * (11.85 - wy)
          const sz = wz - 0.19 * (11.85 - wy)
          if (Math.abs(sx) < 10 && Math.abs(sz) < 15) {
            let gr = 0.42,
              gg = 0.82,
              gb = 0.86
            if (glass) {
              const gx = clampI(Math.floor(((sx + 10) / 20) * glass.w), glass.w)
              const gz = clampI(Math.floor(((sz + 15) / 30) * glass.h), glass.h)
              const p = (gz * glass.w + gx) * 4
              // Linearize stained glass RGB
              gr = (glass.data[p] / 255) ** 2.0
              gg = (glass.data[p + 1] / 255) ** 2.0
              gb = (glass.data[p + 2] / 255) ** 2.0
            }
            const shaftW = y < 2 ? 0.92 : 0.32 + 0.25 * (wy / 12)
            cur[o] += gr * shaftW
            cur[o + 1] += gg * shaftW
            cur[o + 2] += gb * shaftW
          }
          // Turquoise bathhouse pool caustic bounce radiating upward onto colonnade & arches
          if (inPool && y <= 3) {
            const k = (1 - y / 4) * 0.72
            cur[o] += 0.08 * k
            cur[o + 1] += 0.68 * k
            cur[o + 2] += 0.64 * k
          }
        }
      }
    }
    // Warm gilded wall sconces along the colonnade bays
    for (const s of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        addEmitter(cur, occ, 9.03 * s, 4.0, i * 7, 1.35, 0.78, 0.26, 6.2)
      }
      // Luminous teal fountain pearls at north & south ends of the pool
      addEmitter(cur, occ, 0, 3.1, 12.9 * s, 0.32, 0.95, 0.88, 5.2)
    }
  } else if (arena === 3) {
    // Night Line: cyan CENTRAL station canopy, warm amber bridge underside, streetlamps & neon storefronts
    for (const s of [-1, 1]) {
      // Cyan CENTRAL station canopy strips
      for (const x of [-4, 0, 4]) {
        addEmitter(cur, occ, x, 6.8, 2.2 * s, 0.16, 1.45, 1.65, 8.2)
        // Warm amber bridge underside strip
        addEmitter(cur, occ, x, 3.3, 1.9 * s, 1.35, 0.68, 0.18, 6.4)
      }
      // Warm amber streetlamps along both sides of the rainy avenue
      for (const z of [-21, -6, 6, 21]) {
        addEmitter(cur, occ, 4.68 * s, 5.1, z, 1.45, 0.84, 0.32, 7.6)
      }
      // Elevated rail portal amber beacons
      for (const z of [-10, 10]) {
        addEmitter(cur, occ, 12 * s, 4.6, z + s * 0.86, 1.1, 0.6, 0.2, 5.8)
      }
      // Neon kiosks: NIGHT MART (cyan-emerald), CAFE 24 (warm coral-amber), TICKETS (cool blue/amber)
      addEmitter(
        cur,
        occ,
        8.96 * s,
        2.6,
        15 * s,
        s > 0 ? 0.18 : 1.32,
        s > 0 ? 1.15 : 0.62,
        s > 0 ? 1.25 : 0.24,
        6.5,
      )
      addEmitter(cur, occ, -11 * s, 2.6, 4.4 * s, 0.32, 0.85, 1.25, 5.8)
      // Flank building neon trim bars
      for (const t of [-1, 1]) {
        const cyanSide = s * t > 0
        addEmitter(
          cur,
          occ,
          14.8 * t,
          s * t > 0 ? 7.0 : 5.3,
          12 * s,
          cyanSide ? 0.18 : 1.28,
          cyanSide ? 1.05 : 0.64,
          cyanSide ? 1.32 : 0.22,
          7.2,
        )
      }
    }
  } else if (arena === 2) {
    // Alder Mill: warm autumn maple/birch canopy bounce + golden clearing pockets
    for (const [x, y, z, r, g, b, rad] of [
      [-8, 5.5, 10, 0.72, 0.44, 0.12, 8.5],
      [9, 6.0, 11, 0.68, 0.52, 0.14, 8.5],
      [-7, 5.5, -10, 0.74, 0.42, 0.14, 8.5],
      [8, 5.5, -9, 0.65, 0.54, 0.16, 8.5],
      [0, 2.4, 0, 0.62, 0.46, 0.22, 7.5],
      [0, 1.5, 16, 0.66, 0.48, 0.22, 8.0],
      [0, 1.5, -16, 0.66, 0.48, 0.22, 8.0],
    ]) {
      addEmitter(cur, occ, x, y, z, r, g, b, rad)
    }
  } else if (arena === 1) {
    // Foundry: warm furnace lanterns along flanks + cool daylight clerestory shafts
    for (const s of [-1, 1]) {
      for (let z = -18; z <= 18; z += 12) {
        addEmitter(cur, occ, 12 * s, 4.2, z, 1.22, 0.64, 0.2, 7.4)
      }
    }
  } else if (arena === 6) {
    // Vesper: warm coral-amber lantern vs sapphire-blue mirrored lantern
    for (const s of [-1, 1]) {
      addEmitter(
        cur,
        occ,
        4.46 * s,
        2.7,
        4.2 * s,
        s < 0 ? 0.16 : 1.25,
        s < 0 ? 0.65 : 0.48,
        s < 0 ? 1.32 : 0.18,
        7.5,
      )
      addEmitter(cur, occ, -2 * s, 2.2, 14.15 * s, 1.2, 0.52, 0.16, 6.8)
    }
  } else if (arena === 7) {
    // Caldera: ice-blue turbine rails + warm orange steam exits
    addEmitter(cur, occ, 0, 5.8, 0, 0.16, 0.88, 1.32, 9.0)
    for (const s of [-1, 1]) {
      addEmitter(cur, occ, 11 * s, 3.2, 4.5 * s, 0.16, 0.84, 1.25, 7.0)
      addEmitter(cur, occ, 0, 2.8, 12 * s, 1.15, 0.48, 0.12, 6.5)
    }
  } else if (arena === 9) {
    // Annex: icy blue riverside glazing + warm recessed amber coffers
    for (const s of [-1, 1]) {
      addEmitter(cur, occ, 16 * s, 4.5, 0, 0.25, 0.62, 1.18, 9.5)
      addEmitter(cur, occ, 0, 5.5, 10 * s, 1.05, 0.62, 0.26, 8.0)
    }
  } else if (arena === 4 || arena === 5) {
    // Sunport & Saffron: turquoise harbour/oasis water bounce + warm sunlit sandstone
    for (const s of [-1, 1]) {
      addEmitter(cur, occ, 0, 2.0, 25 * s, 0.2, 0.65, 0.72, 9.0)
      addEmitter(cur, occ, 10 * s, 2.5, 0, 0.78, 0.54, 0.26, 8.5)
    }
  }

  // Pass 1 & 2: Two occlusion-aware 3D diffuse multi-bounce propagation passes
  for (let bounce = 0; bounce < 2; bounce++) {
    const retain = bounce === 0 ? 0.42 : 0.36
    const spread = bounce === 0 ? 0.58 : 0.62
    for (let y = 0; y < Y; y++) {
      const ym = y > 0 ? -P : 0,
        yp = y + 1 < Y ? P : 0
      for (let z = 0; z < Z; z++) {
        const zm = z > 0 ? -X : 0,
          zp = z + 1 < Z ? X : 0
        for (let x = 0; x < X; x++) {
          const i = idx(x, y, z)
          const o = i * 3
          if (occ[i]) {
            // Solid voxels store average of adjacent open faces so trilinear filtering
            // near walls/floors never bleeds black into lit surfaces!
            let sr = 0,
              sg = 0,
              sb = 0,
              w = 0
            const xm = x > 0 ? -1 : 0,
              xp = x + 1 < X ? 1 : 0
            const offs = [xm, xp, zm, zp, ym, yp]
            for (let k = 0; k < 6; k++) {
              const ni = i + offs[k]
              if (ni === i || occ[ni]) continue
              const no = ni * 3
              sr += cur[no]
              sg += cur[no + 1]
              sb += cur[no + 2]
              w++
            }
            if (w > 0) {
              const inv = 0.72 / w
              next[o] = sr * inv
              next[o + 1] = sg * inv
              next[o + 2] = sb * inv
            } else {
              next[o] = next[o + 1] = next[o + 2] = 0
            }
            continue
          }
          let sr = 0,
            sg = 0,
            sb = 0,
            w = 0
          const xm = x > 0 ? -1 : 0,
            xp = x + 1 < X ? 1 : 0
          const offs = [xm, xp, zm, zp, ym, yp]
          for (let k = 0; k < 6; k++) {
            const ni = i + offs[k]
            if (ni === i || occ[ni]) continue
            // Slight upward bounce bias from lower cells (floor/water bounce!)
            const kw = k === 4 ? 1.35 : 1.0
            const no = ni * 3
            sr += cur[no] * kw
            sg += cur[no + 1] * kw
            sb += cur[no + 2] * kw
            w += kw
          }
          if (w > 0) {
            const inv = spread / w
            next[o] = cur[o] * retain + sr * inv
            next[o + 1] = cur[o + 1] * retain + sg * inv
            next[o + 2] = cur[o + 2] * retain + sb * inv
          } else {
            next[o] = cur[o]
            next[o + 1] = cur[o + 1]
            next[o + 2] = cur[o + 2]
          }
        }
      }
    }
    const swap = cur
    cur = next
    next = swap
  }

  // Pack sqrt-encoded HDR radiance (range 0..2.4) into RGBA8 Data3DTexture
  const data = new Uint8Array(N * 4)
  const invMax = 1 / 2.4
  for (let i = 0; i < N; i++) {
    const o = i * 3,
      d = i * 4
    data[d] = Math.min(255, Math.max(0, Math.round(Math.sqrt(Math.max(0, cur[o] * invMax)) * 255)))
    data[d + 1] = Math.min(255, Math.max(0, Math.round(Math.sqrt(Math.max(0, cur[o + 1] * invMax)) * 255)))
    data[d + 2] = Math.min(255, Math.max(0, Math.round(Math.sqrt(Math.max(0, cur[o + 2] * invMax)) * 255)))
    data[d + 3] = occ[i] ? 64 : Math.min(255, Math.round((0.35 + 0.65 * skyVis[i]) * 255))
  }

  const tex = new T.Data3DTexture(data, X, Z, Y)
  tex.format = T.RGBAFormat
  tex.type = T.UnsignedByteType
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  if (radianceVolume.value && radianceVolume.value !== emptyTex) radianceVolume.value.dispose()
  radianceVolume.value = tex
  return tex
}
