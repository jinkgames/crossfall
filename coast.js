import * as T from 'three'
import { noiseTexture } from './finish.js'

// Limestone shelves around the harbour are a continuous eroded surface.
// The same sampled heights anchor the houses, trees, and waterline rocks.
export function coast(root, updates, cheap, trim, pipe) {
  let seed = 8653
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const tau = Math.PI * 2
  const { sin, cos, floor } = Math
  const noise = noiseTexture().image.data
  const sample = (i, j) => noise[4 * ((i & 511) + 512 * (j & 511))] / 255
  const strata = (x, z) => {
    const i = floor(x),
      j = floor(z),
      a = x - i,
      b = z - j
    return (
      (1 - a) * ((1 - b) * sample(i, j) + b * sample(i, j + 1)) +
      a * ((1 - b) * sample(i + 1, j) + b * sample(i + 1, j + 1))
    )
  }
  const trees = []
  const rocks = Array.from({ length: 4 }, () => ({ pos: [], idx: [], shade: [] }))
  function rock(x, z, w, d, h, coarse) {
    const { pos, idx, shade } = rocks[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)]
    const phase = r() * 185
    function height(u, v) {
      const radial = Math.hypot(u, v)
      const cuts = strata(phase + u * 55, v * 52)
      const sharp = strata(phase + u * 135, v * 111)
      const plateau =
        1 - T.MathUtils.smoothstep(radial + 0.32 * (cuts - 0.5) + 0.105 * (sharp - 0.5), 0.48, 0.98)
      const ledge = 0.6 + 0.45 * cuts + 0.39 * (sharp - 0.5) + 0.18 * sin(u * 6 + phase)
      const y = -2.72 + (h + 2.72) * plateau * ledge
      return y + 0.24 * Math.sin(2 * y + 0.55 * u) + 0.21 * Math.cos(1.62 * y + v * 3.8)
    }
    const div = coarse ? 8 : cheap ? 22 : 38
    for (let j = 0; j <= div; j++)
      for (let i = 0; i <= div; i++) {
        const u = (2 * i) / div - 1,
          v = (2 * j) / div - 1
        const k = pos.length / 3
        const t = height(u, v)
        const crag = strata(u * 87 + phase, v * 79) - 0.46
        const wx = x + u * w + 0.28 * sin(t + phase + v) + 1.6 * crag
        const wz = z + v * d + 0.28 * cos(1.82 * t + phase + u) - 1.45 * crag
        pos.push(wx, t, wz)
        let occlusion = 0,
          occluded = 0
        if (!coarse) {
          for (const step of [1.3, 2.8, 5.5, 8.3]) {
            const rise = height(u - (step * 0.757) / w, v - (step * 0.459) / d) - t
            occluded = Math.max(occluded, T.MathUtils.smoothstep(rise, step * 0.6, step * 1.21))
            occlusion += Math.max(0, Math.min(1, rise / (step * 0.94))) * 0.068
          }
        }
        shade.push((1 - occluded * 0.71) * (1 - occlusion))
        if (i && j) {
          const a = k - div - 2,
            b = k - 1,
            d = k - div - 1
          // Keep the entire shoreline, discard faces completely underwater.
          if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], t, pos[d * 3 + 1]) >= -1.37)
            idx.push(a, b, k, a, k, d)
        }
      }
    return (xx, zz) => height((xx - x) / w, (zz - z) / d)
  }
  function villa(x, y, z, k) {
    const w = 2 + r() * 2.5,
      h = 1.93 + r() * 3.2,
      d = 3.3 + r()
    const plaster = [0xe1c593, 0xce7651, 0xf2e2c4, 0xe4ab68, 0xd0b989][k % 5]
    trim(x, y + h * 0.5 - 1.55, z, w, h + 3.1, d, plaster)
    const roof = r() > 0.5 ? 0x9d442e : 0xb85c35
    for (const a of [-1, 1]) {
      trim(x + w * 0.26 * a, y + h + 0.26, z, w * 0.59, 0.18, d + 0.31, roof).rotation.z = -a * 0.39
      for (let row = 0; row < (h > 3 ? 3 : 2); row++) {
        const u = x + w * 0.23 * a,
          v = y + h - 0.87 - row * 1.64
        trim(u, v, z - Math.sign(z) * (d * 0.5 + 0.05), 0.56, 1.01, 0.12, 0x25414a)
        trim(u, v - 0.53, z - Math.sign(z) * (d * 0.5 + 0.09), 0.77, 0.121, 0.21, 0xe3d8b4)
        trim(x + w * 0.51 * a, v, z + d * 0.25, 0.12, 0.93, 0.56, 0x203846)
      }
    }
    trim(x, y + h - 0.07, z, w + 0.12, 0.17, d + 0.17, 0x87442c)
    if (k % 2) trim(x + w * 0.28, y + h + 0.68, z + 0.73, 0.45, 1, 0.41, 0xc6906b)
  }
  for (const s of [-1, 1]) {
    for (const [u, v, w, d, h] of [
      [-49, 82, 32, 19, 19],
      [-20, 85, 23, 19, 11],
      [18, 92, 26, 21, 17],
      [47, 77, 29, 18, 9],
      [65, 64, 17, 21, 14],
      [-73, 57, 22, 20, 7],
      [-31, 69, 12, 11, 5],
      [-46, 67, 10, 8, 6],
      [31, 65, 12, 10, 4],
    ]) {
      const x = s * u,
        z = s * v,
        ground = rock(x, z, w, d, h, false)
      if (w > 19) {
        for (let j = 0; j < 10; j++) {
          const a = x + w * (r() - 0.5),
            b = z - s * (0.15 + r() * 0.36) * d,
            y = ground(a, b)
          if (y > 1) villa(a, y, b, j)
        }
        for (let j = 0; j < 24; j++) {
          const a = x + w * 1.4 * (r() - 0.5),
            b = z - s * r() * 0.69 * d,
            y = ground(a, b)
          if (y > 1) trees.push([a, y - 0.9, b, 1.55 + r() * 1.57, 3.1 + 4.75 * r()])
        }
      }
      for (let j = 0; j < 6; j++) {
        const a = r() * tau,
          b = 3.3 * r() + 1.4
        rock(x + 0.86 * w * cos(a), z + 0.87 * d * sin(a), b, b * 0.87, r() * 3 - 0.6, true)
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = -87 + i * 24,
        z = s * (112 + 7 * sin(i * 0.7))
      rock(x, z, 32 + r() * 13, 22, 13 + r() * 23, cheap)
    }
    const x = 10 * s,
      z = -44 * s
    rock(x, z, 10, 7.4, 1.34, false)
    for (let j = 0; j < 17; j++) {
      const a = (j * tau) / 17
      rock(x + 8.5 * cos(a), z + 6.3 * sin(a), 3.5, 3.1, r() * 1.8 - 0.54, true)
      const at = (ang, y) => [x + 2.58 * cos(ang), y, z + 2.58 * sin(ang)]
      pipe(at(a, 13.9), at(a, 14.91), 0.044, 0x23333d)
      pipe(at(a, 14.91), at(a + tau / 17, 14.91), 0.051, 0x283943)
    }
    for (let j = 0; j < 5; j++) {
      let y = 1.06 + j * 2.35
      trim(x, y, z + s * (2.78 - j * 0.21), 0.69, 1.21, 0.41, 0xeee3c1)
      trim(x, y, z + s * (3.01 - j * 0.21), 0.41, 0.92, 0.13, 0x213947)
    }
  }
  const m = new T.ShaderMaterial({
    uniforms: { grit: { value: noiseTexture() }, t: { value: 0 } },
    vertexShader: `
      attribute float visibility;
      varying vec3 pt,N;varying float exposure;
      void main(){
        pt=position;N=normal;exposure=visibility;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 pt,N;varying float exposure;uniform sampler2D grit;uniform float t;
      void main(){
        vec3 n=normalize(N);
        vec2 uv=vec2(pt.x+.63*pt.z,pt.y+.11*pt.x-.045*pt.z);
        vec4 rock=texture2D(grit,uv*vec2(.12,.071));
        vec4 chips=texture2D(grit,uv*vec2(.39,.25));
        float slate=texture2D(grit,uv*vec2(.037,.73)+.28*rock.r+.18*chips.r).r;
        float fractures=texture2D(grit,uv*vec2(.33,.028)).r;
        float striation=slate+.41*fractures;
        vec3 col=mix(vec3(.088,.072,.058),vec3(.67,.51,.36),smoothstep(.26,.91,striation));
        float seams=smoothstep(.28,.51,fractures+.15*chips.r);
        col*=(.22+rock.r*1.15)*(.54+.46*seams)*(.45+chips.r*.71);
        col=mix(col,vec3(.075,.069,.071),.57*(1.-smoothstep(.12,1.89,pt.y)));
        col*=.38+.62*smoothstep(-1.,3.,pt.y+rock.r);
        float plants=smoothstep(.59,.85,n.y+rock.r*.27-.16*slate)*smoothstep(.3,1.92,pt.y+rock.r);
        col=mix(col,mix(vec3(.026,.054,.026),vec3(.181,.221,.068),smoothstep(.33,.65,rock.r)),plants);
        col*=.52+.48*smoothstep(-1.23,-.13,pt.y+.46*slate);
        float diffuse=max(0.,dot(normalize(n+vec3(rock.ba-.5,.0)*.61),normalize(vec3(-28.,37.,-17.))));
        col*=vec3(.27,.36,.52)+diffuse*vec3(1.44,1.13,.84)*exposure;
        col*=mix(.71,1.,exposure);
        col+=vec3(.44,.52,.51)*(1.-smoothstep(-1.28,-1.05,pt.y+.22*sin(t*2.3+pt.x*1.5)));
        float haze=length(pt-cameraPosition);
        vec3 air=mix(vec3(.285,.37,.458),vec3(.56,.65,.717),smoothstep(55.,129.,haze));
        col=mix(col,air,1.-exp(-haze*haze*.000041));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  for (const { pos, idx, shade } of rocks) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('visibility', new T.Float32BufferAttribute(shade, 1))
    g.setIndex(idx)
    g.computeVertexNormals()
    root.add(new T.Mesh(g, m))
  }
  updates.push((t) => {
    m.uniforms.t.value = t
  })
  // Two intersecting canopies per tree keep a slender, irregular silhouette
  // when seen both from the wall and from the reflected camera.
  const c = document.createElement('canvas')
  c.width = 96
  c.height = 256
  const ctx = c.getContext('2d')
  for (let i = 0; i < 3200; i++) {
    const t = r(),
      w = Math.pow(Math.sin(Math.PI * t), 0.62) * 29 * (0.68 + 0.56 * t),
      dx = w * (r() * 2 - 1)
    const value = 0.21 + 0.64 * r() - (0.16 * dx) / Math.max(0.01, w)
    ctx.fillStyle = 'rgb(' + value * 67 + ',' + value * 87 + ',' + value * 39 + ')'
    ctx.fillRect(48 + dx, 10 + t * 239, 2 + r() * 4, 3 + r() * 8)
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const cluster = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: tex, alphaTest: 0.34, side: T.DoubleSide }),
    trees.length * 2,
  )
  const sprig = new T.Object3D()
  trees.forEach(([x, y, z, w, h], i) => {
    sprig.position.set(x, y + 0.48 * h, z)
    sprig.scale.set(w, h, 1)
    for (let j = 0; j < 2; j++) {
      sprig.rotation.y = i + 1.571 * j
      sprig.updateMatrix()
      cluster.setMatrixAt(i * 2 + j, sprig.matrix)
    }
  })
  root.add(cluster)
  // Curved cloth and pitched hulls catch the sun at different angles.
  const fleet = []
  for (const [x, z, angle, scale] of [
    [-8, 47, 0.29, 0.91],
    [24, 54, -0.23, 0.67],
    [-29, -48, 0.24, 0.71],
    [-10, -60, 0.12, 1.16],
  ]) {
    const group = new T.Group()
    root.add(group)
    const p = [],
      colors = []
    const face = (a, b, c, color) => {
      p.push(...a, ...b, ...c)
      const m = new T.Color(color)
      for (let i = 0; i < 3; i++) colors.push(m.r, m.g, m.b)
    }
    for (const s of [-1, 1]) {
      const point = (u, y) => [
        -3.3 + 6.6 * u,
        y * 0.84 + 0.18 * Math.cos(u * tau),
        s * (0.42 + y * 0.54) * Math.pow(Math.sin(u * Math.PI), 0.69),
      ]
      for (let i = 0; i < 14; i++) {
        const a = i / 14,
          b = a + 1 / 14
        face(point(a, 0), point(b, 0), point(a, 1), 0x165265)
        face(point(b, 0), point(b, 1), point(a, 1), 0x165265)
        face(point(a, 0.81), point(b, 0.81), point(b, 1), 0xffffff)
      }
      const cloth = (a, k) => [
        s * (0.13 + k * (1 - a) * (s < 0 ? 2.34 : 2.82)),
        1.41 + a * (s < 0 ? 5.3 : 6.66),
        Math.sin(k * Math.PI) * (1 - a) * 0.53,
      ]
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 7; j++) {
          const a = i / 7,
            k = j / 7,
            b = a + 1 / 7,
            l = k + 1 / 7
          const color = i === 1 || i === 2 ? (s === -1 ? 0x9c3221 : 0xce5830) : 0xfff8df
          face(cloth(a, k), cloth(b, k), cloth(b, l), color)
          face(cloth(a, k), cloth(a, l), cloth(b, l), color)
        }
    }
    face([-0.058, 0.55, 0], [0.058, 0.55, 0], [0.0, 8.47, 0], 0x192d36)
    const b = new T.BufferGeometry()
    b.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    b.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    b.computeVertexNormals()
    group.add(new T.Mesh(b, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
    group.scale.setScalar(scale)
    fleet.push({ group, x, z, angle })
  }
  updates.push((t) =>
    fleet.forEach(({ group, x, z, angle }) => {
      const phase = x + t * 1.52
      group.position.set(
        x + 3.4 * Math.sin(0.046 * t + x),
        -1.56 + 0.096 * Math.sin(phase),
        z + 0.62 * cos(phase * 0.37),
      )
      group.rotation.set(0.045 * Math.cos(phase), angle, 0.038 * Math.sin(phase + 0.72))
    }),
  )
}
