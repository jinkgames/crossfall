import * as T from 'three'
import { leafEdges, noiseTexture } from './finish.js'

// At the distance of the opposite shore a window is only a few pixels.
// Paint its shadows, shutters and ironwork once, leaving the roof and the
// stepped footprint in 3D where they affect the silhouette.
function facades() {
  const sheet = document.createElement('canvas')
  sheet.width = 512
  sheet.height = 384
  const c = sheet.getContext('2d')
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  for (let i = 0; i < 8; i++) {
    const style = i % 4,
      rows = i < 4 ? 2 : 3
    c.save()
    c.translate(style * 128, i < 4 ? 0 : 192)
    const stucco = ['#e9d29b', '#d77853', '#f7efd8', '#f6b66b'][style]
    const wood = ['#3b6c59', '#39596a', '#357676', '#68362b'][style]
    rect(0, 0, 128, 192, stucco)
    rect(0, 29, 128, 11, '#2c192957')
    rect(0, 29, 128, 5, '#28122056')
    rect(0, 170, 128, 22, '#68533461')
    for (let j = 0; j < rows; j++) {
      const y = 47 + (j * 134) / rows,
        h = 90 / rows
      for (const x of [28, 80]) {
        rect(x - 9, y + 2, 46, h + 6, '#2a141734')
        rect(x - 3, y - 2, 26, h + 4, '#fff5d5')
        rect(x, y, 20, h, '#192b37')
        rect(x + 2, y + 5, 16, h * 0.52, '#476476')
        rect(x + 9, y, 2, h, '#acac93')
        if ((i + j + x) % 3 !== 0) {
          rect(x - 10, y, 7, h, wood)
          rect(x + 23, y, 7, h, wood)
        } else rect(x, y, 20, h * 0.76, wood)
        rect(x - 4, y + h, 29, 3, '#ffffe7')
      }
      if (j === 0 && style !== 0) {
        rect(13, y + h + 4, 102, 10, '#2b18235e')
        rect(10, y + h + 1, 105, 4, '#f8efd2')
        rect(13, y + h - 11, 100, 2, '#253634')
        for (let k = 0; k < 21; k++) rect(13 + 5 * k, y + h - 11, 1.5, 12, '#243234')
      }
    }
    c.restore()
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ map })
}

// Limestone shelves around the harbour are a continuous eroded surface.
// The same sampled heights anchor the houses, trees, and waterline rocks.
export function coast(root, updates, cheap, trim, pipe, bake) {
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
  const trees = [],
    homes = []
  const rocks = Array.from({ length: 4 }, () => ({ pos: [], idx: [], shade: [] }))
  function rock(x, z, w, d, h, coarse) {
    const { pos, idx, shade } = rocks[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)]
    const phase = r() * 185,
      start = shade.length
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
    // The crags displace vertices horizontally as well as vertically.
    // Anchor to the finished ledge and shade the stone below each foot.
    return (u, v, house) => {
      const i = Math.round(((u + 1) * div) / 2),
        j = Math.round(((v + 1) * div) / 2),
        span = div + 1
      const at = 3 * (start + j * span + i)
      const px = pos[at],
        py = pos[at + 1],
        pz = pos[at + 2]
      if (py <= 1) return
      const width = house ? 3.2 : 1.65
      const depth = house ? Math.round(div / d) : 1
      const drop =
        py -
        Math.min(
          pos[at - 2],
          pos[at + 4],
          pos[at - depth * span * 3 + 1],
          pos[at + depth * span * 3 + 1],
        )
      if (house) {
        if (drop > 3 || homes.some(([x, z]) => Math.abs(px - x) < 4.5 && Math.abs(pz - z) < 4.2)) return
        homes.push([px, pz])
        villa(px, py, pz, house - 1)
      } else {
        if (drop > 2.43 || homes.some(([x, z]) => Math.abs(px - x) < 2.3 && Math.abs(pz - z) < 2.3))
          return
        trees.push([px, py - 0.39, pz, 1.55 + r() * 1.57, 3.1 + 4.75 * r()])
      }
      for (let row = -3; row <= 5; row++)
        for (let col = -3; col <= 4; col++) {
          if (i + col < 0 || j + row < 0 || i + col > div || j + row > div) continue
          const k = start + (j + row) * (div + 1) + i + col
          const dx = pos[k * 3] - px - 1.02,
            dz = pos[k * 3 + 2] - pz - 0.63
          const dist = dx * dx + dz * dz
          shade[k] *= 0.44 + 0.56 * T.MathUtils.smoothstep(dist, 0.26, width * width * 2.4)
        }
    }
  }
  const walls = facades()
  const footing = new T.BoxGeometry()
  const bottom = footing.attributes.position
  for (let j = 0; j < bottom.count; j++) {
    if (bottom.getY(j) < 0) bottom.setXYZ(j, bottom.getX(j) * 1.25, -0.5, bottom.getZ(j) * 1.25)
  }
  footing.computeVertexNormals()
  function villa(x, y, z, k) {
    const w = 2 + r() * 2.5,
      h = 1.93 + r() * 3.2,
      d = 3.3 + r()
    const roof = r() > 0.5 ? 0x9d442e : 0xb85c35
    const height = h + 0.7
    const shell = trim(x, y + h - height / 2, z, w, height, d, walls)
    const g = new T.BoxGeometry(1, 1, 1, 2)
    shell.geometry = g
    const { uv, position } = g.attributes
    const style = k % 4
    const rise = Math.tan(0.39) * 0.5 * w
    for (let i = 0; i < position.count; i++) {
      const peak = position.getY(i) > 0 && position.getX(i) === 0
      if (peak) position.setY(i, 0.5 + rise / height)
      uv.setXY(
        i,
        (128 * style + 3 + 122 * uv.getX(i)) / 512,
        1 - ((h > 3 ? 192 : 0) + (peak ? 3 : 188 - 158 * uv.getY(i))) / 384,
      )
    }
    g.computeVertexNormals()
    // Stepped masonry footings tie the downhill side to the limestone.
    const base = trim(x, y - 2.25, z, w + 0.42, 3.18, d + 0.51, 0x635b52)
    base.geometry = footing
    trim(x, y - 0.62, z, w + 0.54, 0.25, d + 0.66, 0xc8b393)
    for (const a of [-1, 1]) {
      trim(x + w * 0.26 * a, y + h + rise * 0.48, z, w * 0.59, 0.18, d + 0.38, roof).rotation.z =
        -a * 0.39
    }
    trim(x, y + h - 0.07, z, w + 0.12, 0.17, d + 0.17, 0x87442c)
    if (k % 2) {
      const offset = x + w * 0.28
      trim(offset, y + h + 0.58, z + 0.73, 0.45, 1.15, 0.41, 0xc6906b)
      trim(offset, y + h + 1.13, z + 0.73, 0.57, 0.13, 0.52, 0x823c2a)
    }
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
        for (let j = 1; j <= 16; j++) ground(r() - 0.5, -s * (0.13 + r() * 0.38), j)
        for (let j = 0; j < 26; j++) ground(1.4 * (r() - 0.5), -s * r() * 0.69, 0)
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
    }
    lighthouse(root, updates, trim, pipe, x, z, s)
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
        vec3 slope=normalize(cross(dFdx(pt),dFdy(pt)));
        vec3 n=normalize(mix(N,slope,.27));
        vec2 uv=vec2(pt.x+.63*pt.z,pt.y+.11*pt.x-.045*pt.z);
        vec4 grain=texture2D(grit,uv*vec2(.031,.048));
        uv+=vec2(grain.r*1.17,grain.r*.76+.23*sin(pt.x*.56));
        vec4 rock=texture2D(grit,uv*vec2(.12,.071));
        vec4 chips=texture2D(grit,uv*vec2(.39,.25));
        float slate=texture2D(grit,uv*vec2(.037,.43)+.23*rock.r+.28*chips.r).r;
        float fractures=texture2D(grit,uv*vec2(.13,.028)+.18*rock.r).r;
        float striation=slate*.67+.34*fractures+.4*grain.r;
        vec3 col=mix(vec3(.088,.072,.058),vec3(.67,.51,.36),smoothstep(.26,.91,striation));
        float seams=smoothstep(.28,.51,fractures+.15*chips.r);
        col*=(.22+rock.r*1.15)*(.54+.46*seams)*(.45+chips.r*.71);
        col=mix(col,vec3(.075,.069,.071),.57*(1.-smoothstep(.12,1.89,pt.y)));
        col*=.38+.62*smoothstep(-1.,3.,pt.y+rock.r);
        float plants=smoothstep(.43,.71,n.y+rock.r*.48-.34*slate+.35*(grain.r-.6))*smoothstep(.3,1.92,pt.y+rock.r);
        col=mix(col,mix(vec3(.019,.047,.016),vec3(.174,.24,.059),smoothstep(.33,.68,rock.r)),plants);
        float fissure=abs(fractures+.14*chips.r-.52);
        col*=.64+.4*smoothstep(.0,.087,fissure);
        col*=.66+.43*smoothstep(.25,.61,fractures+.18*slate-.12*grain.r);
        col*=.52+.48*smoothstep(-1.23,-.13,pt.y+.46*slate);
        float diffuse=max(0.,dot(normalize(n+vec3(rock.ba-.5,.0)*.61),normalize(vec3(-28.,37.,-17.))));
        col*=vec3(.27,.36,.52)+diffuse*vec3(1.44,1.13,.84)*exposure;
        col*=mix(.45,1.,exposure);
        float wash=pt.y+1.36-.17*sin(t*2.3+pt.x*1.2+pt.z*.62+2.*grain.r);
        float bubbles=texture2D(grit,pt.xz*.36+vec2(t*.093,.11*t)).r;
        col*=.54+.46*smoothstep(.06,.98,wash+.43*chips.r);
        col+=vec3(.31,.44,.48)*(1.-smoothstep(.02,.28,wash+.42*chips.r-.38*bubbles))*smoothstep(.32,.77,bubbles+.13*slate);
        float haze=length(pt-cameraPosition);
        vec3 air=mix(vec3(.285,.37,.458),vec3(.56,.65,.717),smoothstep(55.,129.,haze));
        col=mix(col,air,1.-exp(-haze*haze*.000035));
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
  // Keep the animated tide from retaining the four source meshes.
  rocks.length = 0
  updates.push((t) => {
    m.uniforms.t.value = t
  })
  // Two intersecting canopies per tree keep a slender, irregular silhouette
  // when seen both from the wall and from the reflected camera.
  const c = document.createElement('canvas')
  c.width = 96
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#392d24'
  ctx.fillRect(46, 196, 5, 60)
  for (let i = 0; i < 3200; i++) {
    const t = r(),
      w =
        Math.pow(Math.sin(Math.PI * t), 0.5) *
        (27 + 3.2 * sin(t * 41) + 2.5 * cos(t * 117)) *
        (0.6 + 0.72 * t),
      dx = w * (r() * 2 - 1)
    const value =
      0.11 +
      0.71 * r() -
      (0.33 * dx) / Math.max(0.01, w) +
      0.33 * (1 - t) +
      0.13 * sin(42 * t + dx * 0.11)
    ctx.fillStyle = 'rgb(' + value * 87 + ',' + value * 113 + ',' + value * 48 + ')'
    ctx.fillRect(48 + dx, 10 + t * 239, 2 + r() * 4, 3 + r() * 8)
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const cluster = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: tex, alphaTest: 0.34, side: T.DoubleSide }),
    trees.length * 2,
  )
  cluster.material.alphaToCoverage = true
  cluster.material.onBeforeCompile = leafEdges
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
    [-28, 49, 0.29, 0.91],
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
        face(point(a, 0), point(b, 0), point(a, 0.81), 0x165265)
        face(point(b, 0), point(b, 0.81), point(a, 0.81), 0x165265)
        face(point(a, 0.81), point(b, 0.81), point(b, 1), 0xffe7cc)
        face(point(a, 0.81), point(b, 1), point(a, 1), 0xffe7cc)
        face(point(a, 1), point(b, 1), [0, 0.78, 0], 0x91684e)
      }
      const cloth = (a, k) => [
        s * (0.13 + k * (1 - a) * (s < 0 ? 2.34 : 2.82)),
        1.41 + a * (s < 0 ? 5.3 : 6.66),
        Math.sin(k * Math.PI) * (1 - a) * 0.53,
      ]
      // Each sail tapers to a single point. One strip per fabric colour.
      const edges = [0, 1 / 7, 3 / 7, 1]
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 9; j++) {
          const a = edges[i],
            b = edges[i + 1],
            k = j / 9,
            l = (j + 1) / 9
          const color = i === 1 ? (s === -1 ? 0x9c3221 : 0xce5830) : 0xfff8df
          if (b < 1) face(cloth(a, k), cloth(b, k), cloth(b, l), color)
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
    fleet.push({
      group,
      x,
      z,
      angle,
      berth: new T.Vector4(0, 0, cos(angle) / scale, sin(angle) / scale),
    })
  }
  updates.push((t) =>
    fleet.forEach(({ group, x, z, angle, berth }) => {
      const phase = x + t * 1.52
      group.position.set(
        x + 3.4 * Math.sin(0.046 * t + x),
        -1.56 + 0.096 * Math.sin(phase),
        z + 0.62 * cos(phase * 0.37),
      )
      berth.x = group.position.x
      berth.y = group.position.z
      group.rotation.set(0.045 * Math.cos(phase), angle, 0.038 * Math.sin(phase + 0.72))
    }),
  )
  bellBuoys(root, updates, pipe, bake)
  updates.push(flock(root, cheap))
  return fleet.map((b) => b.berth)
}

// The two headlands have matching tapered towers. All the masonry,
// railings and ironwork join the same static batches as the quay.
function lighthouse(root, updates, trim, pipe, x, z, side) {
  const ink = 0x22303b,
    cream = 0xffe9c2,
    red = 0xc7432e
  const course = (lo, hi, bottom, top, color) => pipe([x, lo, z], [x, hi, z], bottom, color, top, 28)
  const radius = (y) => 3.14 - ((y + 3) * 0.21) / 2.35
  course(-1.7, 1.68, 3.28, 3.02, 0x887868)
  course(1.68, 1.93, 3.11, 3, 0xcbb595)
  for (let i = 2; i < 7; i++) {
    const lo = i * 2.35 - 3,
      hi = lo + 2.35
    course(Math.max(1.93, lo), hi, radius(lo), radius(hi), i % 2 ? red : cream)
    // Align the windows and their sills to the sloping wall.
    const yaw = (side > 0 ? 0 : Math.PI) + (i - 4) * 0.52
    const pane = (offset, depth, w, h, d, color) => {
      const y = lo + 1.15 + offset,
        r = radius(y) + depth
      trim(x + Math.sin(yaw) * r, y, z + Math.cos(yaw) * r, w, h, d, color).rotation.set(
        -0.089,
        yaw,
        0,
        'YXZ',
      )
    }
    pane(0, 0.04, 0.82, 1.34, 0.24, 0xe0cfac)
    pane(0, 0.17, 0.59, 1.09, 0.04, 0x1b3540)
    pane(0.12, 0.2, 0.61, 0.066, 0.05, cream)
    pane(-0.65, 0.105, 0.96, 0.15, 0.35, 0xffeacc)
  }
  course(12.99, 13.24, 1.91, 2.07, 0xb5aa91)
  course(13.45, 13.83, 2.28, 2.77, ink)
  course(13.83, 14, 2.78, 2.78, 0x435560)
  course(14, 14.33, 1.68, 1.54, ink)
  const point = (a, h, r) => [x + Math.sin(a) * r, h, z + Math.cos(a) * r]
  const step = Math.PI / 8
  for (let i = 0; i < 16; i++) {
    const a = i * step
    pipe(point(a, 13.96, 2.61), point(a, 14.98, 2.61), 0.041, ink, 0.041, 5)
    for (const y of [14.46, 14.98]) pipe(point(a, y, 2.61), point(a + step, y, 2.61), 0.04, ink, 0.04, 5)
    if (i % 2 === 0) {
      pipe(point(a, 12.85, 1.81), point(a, 13.78, 2.62), 0.092, ink, 0.071, 6)
      trim(...point(a, 15.22, 1.466), 0.102, 2.04, 0.102, ink).rotation.y = a
      pipe(point(a, 16.36, 2.04), point(a, 17.68, 0.43), 0.04, 0x7a372c, 0.033, 5)
    }
  }
  course(16.1, 16.3, 1.64, 2.07, ink)
  course(16.3, 16.41, 2.16, 2.16, 0x882a22)
  course(16.41, 17.77, 2.12, 0.34, red)
  course(17.77, 18.03, 0.34, 0.22, ink)
  pipe([x, 18, z], [x, 19.22, z], 0.067, ink, 0.036, 6)

  // A rotating pair of lenses behind blue glass. Evaluate the highlight
  // from each camera, so the reflection and the direct view agree.
  const clock = { value: 0 }
  const glass = new T.ShaderMaterial({
    uniforms: { clock },
    vertexShader: `
      varying vec3 pane;
      varying vec3 view;
      void main(){
        pane=vec3(normal.xz,position.y);
        view=cameraPosition-modelMatrix[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float clock;
      varying vec3 pane;
      varying vec3 view;
      void main(){
        vec2 dir=normalize(view.xz);
        vec2 n=normalize(pane.xy);
        float edge=1.-max(0.,dot(n,dir));
        float sun=pow(max(0.,dot(reflect(-dir,n),vec2(-.855,-.518))),24.);
        float sky=.08+.36*edge+.12*smoothstep(-.19,.21,pane.z)+sun*.28;
        vec3 color=mix(vec3(.009,.035,.052),vec3(.39,.65,.77),sky);
        float angle=clock*.54-1.31;
        vec2 ray=vec2(sin(angle),cos(angle));
        vec2 right=vec2(dir.y,-dir.x);
        float face=dot(ray,dir);
        float shift=dot(ray,right)*face*.62;
        float x=1.45*dot(n,right)-shift;
        float y=pane.z-.34*normalize(view).y;
        float r=length(vec2(x,y*.79));
        float ridges=.8+.2*cos(r*48.)*(1.-smoothstep(.025,.093,fwidth(r)));
        float beam=pow(abs(face),23.);
        float lamp=(.28+beam*5.9)*ridges*(1.-smoothstep(.07,.64,r));
        color+=vec3(1.,.65,.24)*(lamp+beam*.29*(1.-edge));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const lantern = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 1.81, 24, 1, true), glass)
  lantern.position.set(x, 15.21, z)
  root.add(lantern)
  updates.push((t) => (clock.value = t))
}

// A bronze bell suspended between striped braces. Bake the entire marker
// once and let each mooring rise and roll with its local swell.
function bellBuoys(root, updates, pipe, bake) {
  const red = 0xc53c1e,
    white = 0xf2e6c6,
    iron = 0x253138
  const parts = new T.Group()
  const ring = (lo, hi, bottom, top, c) => parts.add(pipe([0, lo, 0], [0, hi, 0], bottom, c, top, 16))
  ring(-0.52, 0.04, 0.61, 0.82, iron)
  ring(0.04, 0.3, 0.82, 0.82, red)
  ring(0.27, 0.34, 0.85, 0.85, iron)
  ring(0.34, 0.51, 0.8, 0.69, 0xdd4b1e)
  ring(0.51, 0.56, 0.68, 0.63, 0x703526)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const point = (y) => {
        const r = 0.49 - y * 0.117
        return [x * r, y, z * r]
      }
      parts.add(pipe(point(0.52), point(0.85), 0.067, red, 0.058, 6))
      parts.add(pipe(point(0.85), point(1.17), 0.058, white, 0.053, 6))
      parts.add(pipe(point(1.17), point(2.18), 0.053, red, 0.049, 6))
      parts.add(pipe(point(2.18), [0, 2.46, 0], 0.043, iron, 0.04, 6))
    }
  ring(2.1, 2.2, 0.4, 0.4, red)
  ring(2.42, 2.6, 0.104, 0.095, white)
  ring(2.6, 2.67, 0.118, 0.055, iron)
  ring(1.89, 2.1, 0.055, 0.055, iron)
  ring(1.53, 1.92, 0.199, 0.164, 0xbc8737)
  ring(1.37, 1.53, 0.304, 0.199, 0xd49640)
  ring(1.31, 1.38, 0.31, 0.304, 0x835421)
  ring(1.14, 1.31, 0.058, 0.048, iron)
  const model = bake(parts, false).children[0]
  // The markers are on opposite shores. Share the mesh but let each view
  // cull the one behind the camera, including in the water reflection.
  const markers = [model, model.clone()]
  root.add(...markers)
  root.userData.buoys = markers.map(({ position }, i) => {
    const side = i ? -1 : 1
    return position.set(6.7 * side, -1.37, 39 * side)
  })
  updates.push((t) => {
    markers.forEach(({ position: p, rotation }, i) => {
      const swell = p.z * 1.37 + 0.38 * Math.sin(p.x * 0.72 + t * 0.53) + t * 1.73
      p.y = -1.37 + 0.105 * Math.sin(swell)
      rotation.set(0.11 * Math.cos(swell), 0, 0.064 * Math.sin(t * 2.1 + i))
    })
  })
}

// Loose groups circle on offset ellipses. The geometry and
// the stereo call share the lead bird's position, including during a bank.
export function flock(root, cheap, doves = false) {
  const geometry = new T.BufferGeometry(),
    positions = [],
    colors = []
  function face(a, b, c, tint) {
    positions.push(...a, ...b, ...c)
    const color = new T.Color(tint)
    if (doves) color.multiplyScalar(tint === 0xffffff ? 0.68 : 0.275)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }
  for (const s of [-1, 1]) {
    const neck = [0, 0.044, -0.26],
      belly = [0, -0.074, 0.018],
      side = [s * 0.075, 0.025, -0.037],
      tail = [s * 0.087, 0.015, 0.29]
    face(neck, side, belly, 0xffffff)
    face(neck, [0, 0.034, -0.36], side, 0xd99e37)
    face(side, belly, tail, 0xeef0eb)
    face([0, 0.041, -0.13], side, tail, 0x9aafb7)
    face([0, 0.041, -0.13], [0, 0.022, 0.31], tail, 0xf2f2f0)
    const wing = [
      [0.035, 0.018, -0.127, 0.113],
      [0.35, 0.114, -0.124, 0.088],
      [0.58, 0.08, -0.036, 0.11],
      [0.827, -0.034, 0.142, 0.142],
    ]
    for (let j = 1; j < wing.length; j++) {
      const [x, y, z, b] = wing[j - 1],
        [xx, yy, zz, bb] = wing[j]
      const a = [x * s, y, z],
        c = [xx * s, yy, zz],
        d = [x * s, y, b]
      face(a, c, d, j === 3 ? 0x293645 : 0xb2c1c7)
      if (j < 3) face(c, d, [xx * s, yy, bb], 0xf4f5f1)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const clock = { value: 0 }
  const birds = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      uniforms: { clock },
      vertexShader: `
      uniform float clock;
      varying vec3 tint;
      void main(){
        float id=float(gl_InstanceID);
        float span=abs(position.x);
        float flap=smoothstep(.31,.9,sin(clock*1.22+id*2.79));
        float angle=.096*sin(clock*2.7+id)+flap*.68*sin(clock*18.3+id*3.42-span*1.17);
        vec3 p=position;
        float radius=max(0.,span-.091);
        p.y+=radius*sin(angle);
        p.x+=sign(p.x)*radius*(cos(angle)-1.);
        tint=color*(.68+.34*sin(angle));
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`,
    }),
    doves ? (cheap ? 4 : 8) : cheap ? 6 : 12,
  )
  birds.frustumCulled = false
  root.add(birds)
  const leader = (root.userData[doves ? 'dove' : 'gull'] = new T.Vector3())
  const pose = new T.Object3D()
  if (doves) pose.scale.set(0.445, 0.64, 0.62)
  return (t) => {
    clock.value = doves ? t * 1.79 : t
    for (let i = 0; i < birds.count; i++) {
      const group = Math.floor(i / 3),
        slot = i % 3
      const angle =
        t * ((doves ? 0.43 : 0.27) + 0.034 * group) -
        slot * (doves ? 0.123 : 0.216) +
        group * 2.24 -
        0.42
      const x = doves ? 12 + 0.72 * slot : 19 + 2.5 * slot,
        z = doves ? 13 + slot : 15 + slot
      pose.position.set(
        x * Math.sin(angle),
        (doves ? 10.44 + 0.41 * slot : 12.4 + slot * 1.91) + 1.33 * Math.sin(0.67 * t + i),
        z * Math.cos(angle) + (group % 2 ? 1 : -1) * (doves ? 6 : 15),
      )
      if (!i) leader.copy(pose.position)
      pose.rotation.set(
        0.09 * Math.cos(0.67 * t + i),
        Math.atan2(-x * Math.cos(angle), z * Math.sin(angle)),
        0.19 + 0.13 * Math.sin(1.31 * t + i),
        'YXZ',
      )
      pose.updateMatrix()
      birds.setMatrixAt(i, pose.matrix)
    }
    birds.instanceMatrix.needsUpdate = true
  }
}
