import * as T from 'three'
import { noiseTexture, visibility } from './finish.js'
// Batch flexible surfaces by material and area. Per-vertex
// weights pin leaf bases and fabric seams in place, even in strong gusts.
export function foliage(root, shade = false) {
  const cells = []
  let cell
  function region(key = 0) {
    cell = cells[key] ??= { xyz: [], rgba: [], tri: [] }
  }
  region()
  const half = T.DataUtils.toHalfFloat
  const time = { value: 0 },
    visitor = { value: new T.Vector3(0, 100, 0) }
  const vertex = (p, c, w) => {
    const { xyz, rgba } = cell
    xyz.push(p[0], p[1], p[2])
    // Store the wind weight alongside linear HDR color. Leave positions
    // at full precision so the edges of thin blades meet as they bend.
    rgba.push(half(c.r), half(c.g), half(c.b), half(w))
    return xyz.length / 3 - 1
  }
  function face(a, b, c) {
    cell.tri.push(a, b, c)
  }
  function build() {
    const m = new T.MeshLambertMaterial({
      flatShading: !shade,
      vertexColors: true,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
    })
    m.customProgramCacheKey = () => (shade ? 'fronds' : 'pasture')
    m.onBeforeCompile = (shader) => {
      shader.uniforms.season = time
      shader.uniforms.visitor = visitor
      shader.vertexShader =
        'uniform vec3 visitor;uniform float season;\n' +
        shader.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.);').replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float swing=color.a;
      float d=dot(position.xz,vec2(.71,.42));
      float gust=sin(d+season*1.91)+.42*sin(d*2.21+season*3.5);
      transformed.xz+=swing*vec2(gust,.39*sin(season*1.5+d*2.4));
      // Bend only the free tips near a foot, keeping roots pinned.
      vec2 away=position.xz-visitor.xz;
      float d2=dot(away,away);
      if(d2<.55 && visitor.y<.49 && position.y<.84){
        float push=(1.-smoothstep(.04,.55,d2))*(1.-smoothstep(.04,.49,visitor.y));
        transformed.xz+=away*swing*push*9.;
        transformed.y-=swing*push*3.76;
      }
    `,
        )
      if (!shade) {
        shader.uniforms.patina = { value: noiseTexture() }
        shader.uniforms.bounce = visibility
        shader.vertexShader =
          'varying vec3 site;\n' +
          shader.vertexShader
            .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nsite=position;')
        shader.fragmentShader =
          'varying vec3 site;uniform sampler2D patina;uniform highp sampler3D bounce;\n' +
          shader.fragmentShader
            .replace(
              '#include <opaque_fragment>',
              `
            vec2 uv=site.xz*.071;
            float broken=texture2D(patina,uv).r+texture2D(patina,uv*3.1).r*.54;
            float light=smoothstep(.59,.87,broken);
            vec2 occlusion=texture(bounce,vec3(.5+site.x/48.,.5+site.z/64.,max(.02,site.y/12.))).rg;
            outgoingLight*=1.-min(.81,occlusion.x*1.6+occlusion.y*.5);
            outgoingLight*=mix(vec3(.36,.51,.55),vec3(1.32,1.15,.87),light);
            outgoingLight+=diffuseColor.rgb*light*.23*smoothstep(.14,.4,site.y);
            #include <opaque_fragment>
          `,
            )
            .replace(
              '#include <normal_fragment_begin>',
              `
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(-.18,1.,-.21)+normal*.16);
    `,
            )
      }
    }
    for (const part of cells) {
      if (!part?.tri.length) continue
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(part.xyz, 3))
      g.setAttribute('color', new T.Float16BufferAttribute(part.rgba, 4))
      g.setIndex(part.tri)
      if (shade) g.computeVertexNormals()
      g.computeBoundingSphere()
      g.boundingSphere.radius += 0.72 // allow for gusts and foot contact
      const o = new T.Mesh(g, m)
      o.renderOrder = 1 // let walls and trunks fill depth first
      o.castShadow = shade
      o.receiveShadow = true
      root.add(o)
    }
    // The callbacks outlive construction, so drop the original arrays.
    cells.length = 0
    cell = null
    return (t, player) => {
      if (player) visitor.value.copy(player)
      time.value = t
    }
  }
  // The hem follows the local slope of the rope. Only the fabric below it
  // can lift in the sea breeze, with a soft fold rolling down the middle.
  function pennant(x, y, z, c, dy, dz) {
    const col = new T.Color(c),
      hem = col.clone().multiplyScalar(0.58),
      crease = col.clone().multiplyScalar(1.16)
    let last
    for (const u of [0, 0.045, 0.24, 0.43, 0.62, 0.81, 1]) {
      const center = x + 0.14 * u * u,
        w = 0.43 * (1 - u),
        v = y - 0.86 * u,
        h = z + 0.31 * u * u + 0.057 * Math.sin(u * 6 + x) * Math.min(1, u * 3),
        sway = u * u * 0.095
      const a = vertex([center - w, v - w * dy, h - w * dz], u ? col : hem, sway)
      vertex(
        [center, v, h + 0.065 * Math.sin(Math.PI * u)],
        u ? crease : hem,
        sway * (1 + 0.34 * (1 - u)),
      )
      vertex([center + w, v + w * dy, h + w * dz], u ? col : hem, sway)
      if (u)
        for (const k of [0, 1]) {
          face(last + k, last + k + 1, a + k)
          if (u < 1) face(last + k + 1, a + k + 1, a + k)
        }
      last = a
    }
  }
  // A dry blade curls up at the shoulders with a crease along the midrib.
  function litter(x, y, z, a, length, w, color) {
    const dx = Math.cos(a),
      dz = Math.sin(a)
    const at = (u, side, rise) => [
      x + dx * length * u - dz * w * side,
      y + rise,
      z + dz * length * u + dx * w * side,
    ]
    const bright = color.clone().multiplyScalar(1.53)
    const p = vertex(at(0, 0, 0.004), color, 0)
    vertex(at(0.48, 0, 0), color, 0)
    vertex(at(1, -0.18, 0.008), bright, 0)
    vertex(at(0.39, 1, 0.36 * w), bright, 0)
    vertex(at(0.61, -0.87, 0.25 * w), color, 0)
    face(p, p + 3, p + 1)
    face(p + 1, p + 3, p + 2)
    face(p, p + 1, p + 4)
    face(p + 1, p + 2, p + 4)
  }
  function ivy(x, y, z, phase, n) {
    const bark = new T.Color(0x443725)
    const tones = [0x56642d, 0x829441, 0xac6330, 0x697e38].map((c) => new T.Color(c))
    let last
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        angle = t * 8.7 + phase
      const X = x + 0.09 * Math.sin(angle),
        Y = y - 0.96 * t,
        Z = z + 0.09 * Math.cos(angle)
      const base = vertex([X - 0.008, Y, Z - 0.008], bark, 0)
      vertex([X + 0.008, Y, Z + 0.008], bark, 0)
      if (i) {
        face(last, last + 1, base)
        face(base, last + 1, base + 1)
      }
      last = base
      const a = angle + (i % 2 ? 1.06 : -1.06),
        dx = Math.sin(a),
        dz = Math.cos(a)
      const size = 0.14 + 0.052 * Math.sin(a * 2.6)
      const c = tones[(i + phase) % tones.length]
      const at = (u, sag, side, tint) =>
        vertex(
          [X + size * (u * dx + side * dz), Y - size * sag, Z + size * (u * dz - side * dx)],
          c.clone().multiplyScalar(tint),
          u * 0.01,
        )
      const rib = at(0.56, 0.32, 0, 1.82),
        tip = at(0.87, 1.04, 0, 0.82)
      for (const s of [-1, 1]) {
        const lobe = at(0.3, 0.05, 0.39 * s, 0.65)
        const edge = at(0.51, 0.39, 0.32 * s, 0.92)
        const spur = at(0.65, 0.54, 0.56 * s, 0.72)
        const fold = at(0.76, 0.64, 0.24 * s, 1.1)
        face(base, lobe, rib)
        face(lobe, edge, rib)
        face(edge, spur, fold)
        face(edge, fold, rib)
        face(fold, tip, rib)
      }
    }
  }
  function palm(x, y, z, rng, steps = 24) {
    for (let j = 0; j < 19; j++) {
      const a = j * 2.399,
        dx = Math.cos(a),
        dz = Math.sin(a),
        span = 1.7 + rng() * 1.53,
        fall = j * 0.161 - 1.38
      const color = new T.Color([0x517038, 0x8da73c, 0x527e32, 0x6f9539][j % 4]).multiplyScalar(
        0.57 + j * 0.03,
      )
      const at = (t, l = 0, f = 0) => [
        x + span * dx * t - l * dz,
        y + Math.sin(t * 3.06) * 1.05 + t * fall - f,
        z + span * dz * t + l * dx,
      ]
      for (let i = 0; i < steps; i++) {
        let t = i / steps,
          b = (i + 1) / steps,
          col = color.clone().multiplyScalar(0.77 + 0.35 * rng())
        let left = vertex(at(t, -0.034), col, t * 0.068),
          right = vertex(at(t, 0.034), col, t * 0.068),
          end = vertex(at(b, 0.028), col, b * 0.068)
        face(left, right, end)
        face(left, vertex(at(b, -0.028), col, b * 0.068), end)
        for (let s of [-1, 1]) {
          let w = s * (0.28 + 0.24 * rng()) * Math.sin(Math.PI * t) ** 0.56,
            k = t + 0.08 + 0.052 * rng(),
            f = 0.13 + 0.17 * rng()
          let mid = vertex(at((k + t) * 0.5, w * 0.57, f * 0.29), col, t * 0.085)
          let tip = vertex(at(k, w, f), col, k * 0.12)
          let start = s > 0 ? right : left,
            next = s > 0 ? end : end + 1
          face(start, mid, next)
          face(mid, tip, next)
        }
      }
    }
  }
  return { build, vertex, face, palm, pennant, ivy, litter, region }
}

export function meadow({ build, vertex, face, litter, region }, r, cheap, distance, covered) {
  // Each patch stays in one region. The smaller buffers fit 16-bit
  // indices, and Three can skip whole sections behind the camera.
  const n = cheap ? 2 : 3
  const area = (x, z) => region(1 + Math.floor((x / 42 + 0.5) * n) + n * Math.floor((z / 56 + 0.5) * n))
  for (let patch = 0; patch < (cheap ? 2300 : 4180); patch++) {
    const x = r() * 41 - 20.5,
      z = r() * 55 - 27.5,
      d = distance(x, z)
    if (d < 0.76 + r() * 0.86 || covered(x, z)) continue
    area(x, z)
    const light = 0.76 + 0.23 * Math.sin(x * 1.84 + z * 0.7) * Math.cos(z * 1.41) + 0.28 * r()
    const base =
      (0.09 + r() * 0.32) *
      Math.min(1, d * 0.51) *
      (0.86 + 0.24 * Math.sin(x * 1.75 + z * 0.4) * Math.sin(z * 0.81) + 0.093 * Math.cos(z * 2.13 - x))
    const color = new T.Color(
      [0x637935, 0x99903d, 0x888133, 0x527730, 0x9a9e45, 0x8e702e][Math.floor(r() * 6)],
    )
    // A low rosette and red-tipped bracken interrupt the upright grasses.
    const cluster = r()
    if (cluster < 0.24) {
      const fern = cluster < 0.096
      const type = new T.Color(fern ? 0x697537 : 0x4c683c).multiplyScalar(light)
      const shadow = type.clone().multiplyScalar(0.28)
      const tip = new T.Color(fern ? 0xb27e40 : 0x849547).multiplyScalar(light)
      const start = r() * 6.28
      for (let k = 0; k < (cheap ? 4 : 8); k++) {
        const a = start + 2.4 * k,
          dx = Math.cos(a),
          dz = Math.sin(a)
        const h = (0.14 + base) * (0.7 + r() * 0.64),
          span = h * (0.54 + r() * 0.73)
        const at = (u, offset = 0, fold = 0) => [
          x + dx * span * u - dz * offset,
          h * (1.82 * u - 1.31 * u * u) + fold,
          z + dz * span * u + dx * offset,
        ]
        // Bracken has separate pointed leaflets. The broader leaves share
        // both sides of the same rib, without gaps through the middle.
        const segments = fern && !cheap ? 5 : 3
        const width = (0.105 + 0.048 * r()) * h
        const lit = type.clone().multiplyScalar(1.38)
        let center = vertex(at(0), shadow, 0),
          left = center,
          right = center
        for (let j = 1; j <= segments; j++) {
          const v = j / segments,
            swing = h * v * 0.098
          const end = vertex(at(v), j === segments ? tip : lit, swing)
          if (fern) {
            const w = width * (1.27 - 0.86 * v)
            for (const s of [-1, 1]) {
              const side = vertex(at(v - 0.22 / segments, s * w * 0.7, -w * 0.25), type, swing)
              const point = vertex(at(v + 0.32 / segments, s * w, -w * 0.32), tip, swing)
              face(center, side, end)
              face(side, point, end)
            }
          } else {
            const w = width * (j === 1 ? 0.86 : 1)
            const a = j === segments ? end : vertex(at(v - 0.06, -w, -w * 0.36), type, swing)
            const b = j === segments ? end : vertex(at(v + 0.024, w, -w * 0.42), type, swing)
            if (j > 1) {
              face(left, center, end)
              face(center, right, end)
            }
            if (j < segments) {
              face(left, end, a)
              face(end, right, b)
            }
            left = a
            right = b
          }
          center = end
        }
      }
    }
    for (let j = 0; j < (cheap ? 10 : 17); j++) {
      let X = x + r() * 0.87 - 0.435,
        Z = z + r() * 0.87 - 0.435,
        h = base * (0.48 + 0.85 * r()),
        a = r() * 6.283
      let dx = Math.cos(a),
        dz = Math.sin(a),
        w = 0.0038 + r() * 0.016,
        l = h * (0.23 + r() * 1.01)
      const stem = color.clone().multiplyScalar(0.21 * light)
      const mid = color.clone().multiplyScalar(light * (0.55 + 0.5 * r()))
      const tip = mid.clone().multiplyScalar(1.17 + r() * 0.64)
      const p = vertex([X - dz * w, -0.019, Z + dx * w], stem, 0)
      vertex([X + dz * w, -0.019, Z - dx * w], stem, 0)
      vertex(
        [X + dx * l * 0.28 - dz * w * 0.69, h * 0.61, Z + dz * l * 0.28 + dx * w * 0.69],
        mid,
        0.034 * h,
      )
      vertex(
        [X + dx * l * 0.28 + dz * w * 0.69, h * 0.61, Z + dz * l * 0.28 - dx * w * 0.69],
        mid,
        0.034 * h,
      )
      vertex([X + dx * l, h, Z + dz * l], tip, 0.16 * h)
      face(p, p + 1, p + 2)
      face(p + 1, p + 3, p + 2)
      face(p + 2, p + 3, p + 4)
    }
    if (r() > 0.83) {
      const col = new T.Color(r() < 0.36 ? 0xfff7c9 : 0xffbf34).multiplyScalar(1.65)
      for (let j = 0; j < 5; j++) {
        let X = x + r() * 0.45 - 0.22,
          Z = z + r() * 0.45 - 0.22,
          h = base * (1.06 + r() * 0.46)
        let top = vertex([X, h, Z], new T.Color(0xe28027), 0.14 * h)
        face(top, vertex([X - 0.01, 0, Z], color, 0), vertex([X + 0.01, 0, Z + 0.01], color, 0))
        for (let k = 0; k < 5; k++) {
          let a = k * 1.257,
            b = a + 0.97,
            q = 0.014 + r() * 0.029
          face(
            top,
            vertex([X + q * Math.cos(a), h + 0.024, Z + q * Math.sin(a)], col, 0.14 * h),
            vertex([X + q * Math.cos(b), h + 0.012, Z + q * Math.sin(b)], col, 0.14 * h),
          )
        }
      }
    }
  }
  // Wind-scattered leaves and splinters sit just above the trail.
  for (let i = 0; i < (cheap ? 1400 : 4800); i++) {
    const x = r() * 40 - 20,
      z = r() * 55 - 27.5,
      a = r() * 6.28
    if (covered(x, z)) continue
    area(x, z)
    const wood = new T.Color([0x60412a, 0x94683b, 0xb68741, 0x604420][i % 4]).multiplyScalar(
      0.5 + r() * 0.71,
    )
    litter(x, 0.011, z, a, 0.038 + r() * 0.103, 0.009 + r() * 0.025, wood)
  }
  return build()
}
