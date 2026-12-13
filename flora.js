import * as T from 'three'
import { noiseTexture, visibility } from './finish.js'
// Batch flexible surfaces in a single draw call per material. Per-vertex
// weights pin leaf bases and fabric seams in place, even in strong gusts.
export function foliage(root, shade = false) {
  const xyz = [],
    rgb = [],
    weight = [],
    tri = [],
    time = { value: 0 },
    visitor = { value: new T.Vector3(0, 100, 0) }
  const vertex = (p, c, w) => {
    xyz.push(p[0], p[1], p[2])
    rgb.push(c.r, c.g, c.b)
    weight.push(w)
    return weight.length - 1
  }
  function face(a, b, c) {
    tri.push(a, b, c)
  }
  function build() {
    const g = new T.BufferGeometry()
    for (const [k, a, n] of [
      ['position', xyz, 3],
      ['color', rgb, 3],
      ['swing', weight, 1],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, n))
    g.setIndex(tri)
    g.computeVertexNormals()
    const m = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
    })
    m.customProgramCacheKey = () => (shade ? 'fronds' : 'pasture')
    m.onBeforeCompile = (shader) => {
      shader.uniforms.season = time
      shader.uniforms.visitor = visitor
      shader.vertexShader =
        'uniform vec3 visitor;uniform float season;attribute float swing;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      float d=dot(position.xz,vec2(.71,.42));
      float gust=sin(d+season*1.91)+.42*sin(d*2.21+season*3.5);
      transformed.xz+=swing*vec2(gust,.39*sin(season*1.5+d*2.4));
      // Bend only the free tips near a foot, keeping roots pinned.
      vec2 away=position.xz-visitor.xz;
      float d2=dot(away,away);
      if(d2<.55 && visitor.y<.49){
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
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nsite=position;',
          )
        shader.fragmentShader =
          'varying vec3 site;uniform sampler2D patina;uniform highp sampler3D bounce;\n' +
          shader.fragmentShader
            .replace(
              '#include <opaque_fragment>',
              `
            vec2 uv=site.xz*.071;
            float broken=texture2D(patina,uv).r+texture2D(patina,uv*3.1).r*.54;
            float light=smoothstep(.59,.87,broken);
            vec2 occlusion=texture(bounce,vec3(.5+site.x/48.,.5+site.z/64.,.02)).rg;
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
    const o = new T.Mesh(g, m)
    o.castShadow = shade
    o.receiveShadow = true
    root.add(o)
    return (t, player) => {
      if (player) visitor.value.copy(player)
      time.value = t
    }
  }
  function pennant(x, y, z, c) {
    const col = new T.Color(c)
    let last
    for (let j = 0; j <= 5; j++) {
      const u = j / 5,
        center = x + 0.14 * u * u,
        w = 0.43 * (1 - u),
        v = y - 0.86 * u,
        h = z + 0.31 * u * u + 0.057 * Math.sin(u * 6 + x)
      const a = vertex([center - w, v - 0.015 * w, h - 0.05 * w], col, u * u * 0.095)
      const b = vertex([center + w, v + 0.015 * w, h + 0.05 * w], col, u * u * 0.095)
      if (j) {
        face(last, last + 1, a)
        face(last + 1, b, a)
      }
      last = a
    }
  }
  function palm(x, y, z, rng) {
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
      for (let i = 0; i < 24; i++) {
        let t = i / 24,
          b = t + 0.042,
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
  return { build, vertex, face, palm, pennant }
}

export function meadow(root, r, cheap, distance) {
  const { build, vertex, face } = foliage(root)
  for (let patch = 0; patch < (cheap ? 2300 : 4180); patch++) {
    const x = r() * 41 - 20.5,
      z = r() * 55 - 27.5,
      d = distance(x, z)
    if (d < 0.76 + r() * 0.86) continue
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
      const type = new T.Color(fern ? 0x62772b : 0x506f36).multiplyScalar(light)
      const shadow = type.clone().multiplyScalar(0.28)
      const tip = new T.Color(fern ? 0xbb8338 : 0x98ab56).multiplyScalar(light)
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
        let c = vertex(at(0), shadow, 0)
        const slices = fern && !cheap ? 5 : 2
        for (let j = 0; j < slices; j++) {
          let v = (j + 1) / slices,
            mid = v - 0.6 / slices,
            w = (0.18 + 0.045 * r()) * h * (1 - mid * 0.52)
          const next = vertex(at(v), j === slices - 1 ? tip : type, h * v * 0.098)
          for (let dir of [-1, 1]) {
            const side = vertex(at(mid + 0.032, dir * w, -w * 0.3), type, h * mid * 0.098)
            face(c, side, next)
            face(side, next, vertex(at(v + 0.034, dir * w * 0.49, -w * 0.23), tip, h * v * 0.098))
          }
          c = next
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
    const wood = new T.Color([0x60412a, 0x8c653b, 0xb69347, 0x604420][i % 4]).multiplyScalar(
      0.5 + r() * 0.71,
    )
    const bright = wood.clone().multiplyScalar(1.55)
    const dx = Math.cos(a),
      dz = Math.sin(a),
      w = 0.012 + r() * 0.032,
      l = 0.038 + r() * 0.103
    const p = vertex([x, 0.022, z], wood, 0)
    vertex([x + dx * l * 0.6 - dz * w, 0.034, z + dz * l * 0.6 + dx * w], bright, 0)
    vertex([x + dx * l, 0.019, z + dz * l], wood, 0)
    vertex([x + dx * l * 0.55 + dz * w, 0.023, z + dz * l * 0.55 - dx * w], wood, 0)
    face(p, p + 1, p + 2)
    face(p, p + 2, p + 3)
  }
  return build()
}
