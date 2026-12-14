import { scatter } from './scatter.js'
import { receive } from './sun.js'
import { foliage, meadow } from './flora.js'
import { mirrorPlane } from './districts.js'
import * as T from 'three'
import { landscape, seedGen as seed } from './terrain.js'
import { leafEdges, noiseTexture, visibility, derivePBRMaps } from './finish.js'

// Leaf clusters and undergrowth are drawn from a seeded stream. They share two
// alpha-tested batches regardless of the number of branches in the clearing.
const tau = 2 * Math.PI
let canopy, soil, turf, bunches, fir, bark
function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return c.getContext('2d')
}
function texture(a) {
  const t = new T.CanvasTexture(a.canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}
// Longitudinal bark and four cut faces share one atlas. The growth rings
// replace stacks of little solid cylinders at the end of every log.
function timber() {
  const a = canvas(512),
    roll = seed(15317)
  a.fillStyle = '#65462f'
  a.fillRect(0, 0, 512, 512)
  // A short, repeating length of split bark. Continue flakes across
  // the top edge, leaving the column of end grain outside the repeat.
  for (let i = 0; i < 2600; i++) {
    const x = roll() * 384,
      y = roll() * 512,
      h = 6 + roll() * 68,
      w = 1 + roll() * 7,
      split = roll() * 7 - 3
    a.fillStyle = ['#241b18aa', '#aa805aaa', '#d3be9059', '#2216119a', '#785941ae'][i % 5]
    for (let v = y; v + h >= 0; v -= 512) {
      a.beginPath()
      a.moveTo(x, v)
      a.lineTo(x + w, v + 0.31 * h)
      a.lineTo(x + w * 0.8 - 2, v + 0.59 * h)
      a.lineTo(x + split, v + h)
      a.lineTo(x - 1, v + 0.56 * h)
      a.fill()
      if (i % 4 === 0) {
        a.strokeStyle = '#d4b58c87'
        a.stroke()
      }
    }
  }
  for (let i = 0; i < 60; i++) {
    const x = roll() * 360 + 9,
      y = roll() * 512
    for (let j = 0; j < 52; j++) {
      const v = y + 30 * (roll() - 0.5)
      a.fillStyle = j % 3 ? '#bfb99467' : '#53644795'
      a.fillRect(
        x + (roll() - 0.5) * 14 + 5 * Math.sin(v * 0.17),
        (v + 512) % 512,
        1 + roll() * 3,
        1 + roll() * 3,
      )
    }
  }
  for (let row = 0; row < 4; row++) {
    a.save()
    a.translate(448, 64 + row * 128)
    a.beginPath()
    a.arc(0, 0, 54 + roll() * 4, 0, tau)
    a.clip()
    a.fillStyle = ['#ce9762', '#deaf75', '#d6a36b', '#c7894e'][row]
    a.fillRect(-60, -60, 120, 120)
    a.translate(roll() * 20 - 10, roll() * 12 - 6)
    for (let d = 1; d < 72; d += 1.7 + roll() * 2.1) {
      a.strokeStyle = roll() > 0.29 ? '#59311b86' : '#ffe0ae92'
      a.lineWidth = 0.48 + roll() * 0.98
      a.beginPath()
      for (let j = 0; j <= 48; j++) {
        let v = (j * tau) / 48,
          r = d * (1 + 0.041 * Math.sin(4 * v + row) + 0.023 * Math.sin(7 * v + d * 0.1)) + roll() * 0.7
        a.lineTo(Math.sin(v) * r, Math.cos(v) * r)
      }
      a.stroke()
    }
    for (let j = 0; j < 6; j++) {
      a.rotate(0.53 + roll() * 1.7)
      a.fillStyle = '#392014b3'
      a.beginPath()
      a.moveTo(77, -2)
      a.lineTo(6 + 42 * roll(), -0.5)
      a.lineTo(48, 1)
      a.lineTo(77, 3)
      a.fill()
    }
    a.restore()
  }
  const t = texture(a)
  t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  const derived = derivePBRMaps(a.canvas, { strength: 3.4, roughMin: 0.56, roughMax: 0.98 })
  const opts = { map: t }
  if (derived) {
    derived.normalMap.wrapT = T.RepeatWrapping
    derived.roughnessMap.wrapT = T.RepeatWrapping
    opts.normalMap = derived.normalMap
    opts.normalScale = new T.Vector2(1.05, 1.05)
    opts.roughnessMap = derived.roughnessMap
  }
  return new T.MeshStandardMaterial(opts)
}
function leafCluster() {
  const a = canvas(512),
    rand = seed(1704)
  // Each tapered blade has two faces. A bright edge catches the light
  // on the upper side, including within a dark group of leaves.
  const tones = Array.from({ length: 54 }, (_, i) => {
    const l = 0.12 + i * 0.024
    return 'rgb(' + Math.round(148 * l) + ',' + Math.round(171 * l) + ',' + Math.round(84 * l) + ')'
  })
  function leaf(x, y, u, v, light) {
    const hi = Math.min(53, Math.max(7, Math.round((light - 0.08) * 37)))
    const w = 0.29 + rand() * 0.37,
      dx = u * w,
      dy = v * w
    for (const side of [-1, 1]) {
      a.beginPath()
      a.moveTo(x - u, y - v)
      a.quadraticCurveTo(
        x - u * 0.21 - side * dy * 1.75,
        y - v * 0.21 + side * dx * 1.75,
        x + u * 1.15,
        y + v * 1.15,
      )
      a.closePath()
      a.fillStyle = tones[side * u > 0 ? hi : hi - 7]
      a.fill()
    }
  }
  for (let i = 0; i < 84; i++) {
    const angle = rand() * tau,
      rad = Math.sqrt(rand()) * (141 + 41 * Math.sin(angle * 6) + 16 * Math.sin(angle * 15)),
      x = 256 + Math.cos(angle) * rad,
      y = 256 + Math.sin(angle) * rad
    const light = 0.66 + rand() * 0.48 - y / 878
    const reach = 41 + rand() * 28
    for (let j = 0; j < 47; j++) {
      const v = rand() * tau,
        d = Math.pow(rand(), 0.73) * reach,
        u = Math.cos(v) * d,
        w = Math.sin(v) * d
      const l = light + rand() * 0.27 - 0.005 * w + (0.5 - rand()) * 0.18
      const k = 3.4 + rand() * 5.5
      const r = v + 0.4 * Math.sin(angle - v) + 0.56 * (rand() - 0.5)
      leaf(x + u, y + w, k * Math.cos(r), k * Math.sin(r), l)
    }
  }
  return texture(a)
}
// Irregular conifer boughs with open gaps between the layers. Each stand
// uses a few crossed cards in a single batch outside the playable paths.
function firTree() {
  const a = canvas(512),
    r = seed(8181)
  const stroke = (x, y, u, v, color, w) => {
    a.strokeStyle = color
    a.lineWidth = w
    a.beginPath()
    a.moveTo(x, y)
    a.lineTo(u, v)
    a.stroke()
  }
  stroke(256, 20, 256, 482, '#3f3627', 7)
  for (let j = 60; j > 0; j--) {
    const h = 9 + j * 6.69
    for (let s of [-1, 1]) {
      const w = (9 + j * 3.9) * (0.55 + 0.44 * r())
      const v = (0.31 + 0.27 * r()) * w
      const y = h + r() * 18
      const shade = 0.81 + 0.37 * r() - j * 0.004
      const col = (b) =>
        'rgb(' +
        Math.floor(90 * b * shade) +
        ',' +
        Math.floor(112 * b * shade) +
        ',' +
        Math.floor(67 * b * shade) +
        ')'
      stroke(256, y, 256 + w * s, y + v, col(0.47), 3)
      for (let k = 0; k < 54; k++) {
        const t = r()
        const dx = 256 + t * w * s,
          dy = y + v * t
        const l = (11 + j * 0.66) * (0.45 + 0.84 * r()) * (1 - 0.68 * t)
        const end = dx + s * l * (0.36 + r() * 0.53),
          bottom = dy + l * (0.5 + r() * 0.62)
        stroke(dx, dy, end, bottom, col(0.43 + r() * 0.36), 3 + r() * 6)
        stroke(dx, dy - 2, end, bottom - 4, col(0.75 + r() * 0.64), 1 + r() * 3)
      }
    }
  }
  return texture(a)
}
export function pathDistance(x, z, bend = 3 * Math.sin(z * 0.21), verge = Math.sin(z * 0.31)) {
  const dx = (Math.abs(x) - 8) * 0.82,
    dz = (Math.abs(z) - 8) * 0.67
  return Math.min(
    Math.sqrt(dx * dx + dz * dz),
    Math.abs(x - bend),
    Math.abs(z - 0.19 * x) * 1.5,
    Math.abs(Math.abs(x) - 13 + verge),
  )
}
// A repeatable tile of dry leaves, moss, seed husks and fallen needles.
// The visible blades above it use their own geometry and wind field.
function mulchTexture() {
  const c = canvas(512),
    r = seed(3152)
  c.fillStyle = '#787262'
  c.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 15500; j++) {
    const x = 512 * r(),
      y = 512 * r(),
      a = r() * tau
    const w = 0.28 + 1.34 * r(),
      l = 1.4 + r() ** 3 * 14
    const dx = Math.cos(a) * l,
      dy = Math.sin(a) * l
    const color = ['#827b5b', '#ab9e76', '#514530', '#b1a471', '#746d49', '#958457', '#cbbb8f'][j % 7]
    const draw = (u, v) => {
      c.lineWidth = w + 0.65
      c.strokeStyle = '#33261788'
      c.beginPath()
      c.moveTo(u + 0.5, v + 1)
      c.lineTo(u + dx + 0.5, v + dy + 1)
      c.stroke()
      c.lineWidth = w
      c.strokeStyle = color
      c.beginPath()
      c.moveTo(u, v)
      c.lineTo(u + dx, v + dy)
      c.stroke()
    }
    draw(x, y)
    if (x < 18 || x > 494) draw(x + (x < 18 ? 512 : -512), y)
    if (y < 18 || y > 494) draw(x, y + (y < 18 ? 512 : -512))
  }
  const tex = texture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
function tuftTexture() {
  const c = canvas(256),
    r = seed(976)
  for (let i = 0; i < 300; i++) {
    const u = 39 + r() * 178,
      x = u + (r() - 0.5) * Math.min(117, 2 * Math.min(u, 256 - u)),
      y = 241 - 225 * Math.pow(r(), 1.7) * (0.38 + 0.6 * Math.sin((u / 256) * Math.PI)),
      w = 1 + 3.6 * r(),
      k = 0.26 + 0.72 * r()
    const bend = (u + x) * 0.5 + (r() - 0.5) * 23
    const grad = c.createLinearGradient(0, 256, 0, y)
    grad.addColorStop(0, '#241f0f')
    grad.addColorStop(0.37, 'rgb(' + k * 121 + ',' + k * 129 + ',' + k * 47 + ')')
    grad.addColorStop(1, 'rgb(' + k * 216 + ',' + k * 209 + ',' + k * 93 + ')')
    c.fillStyle = grad
    c.beginPath()
    c.moveTo(u, 256)
    c.quadraticCurveTo(bend, (y + 246) * 0.5, x, y)
    c.quadraticCurveTo(bend + w, (y + 254) * 0.5, u + w, 256)
    c.fill()
    if (i % 21 === 0) {
      c.strokeStyle = '#b29753'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (x - u) * 0.16, y - 14)
      c.stroke()
    }
  }
  const tex = texture(c)
  tex.anisotropy = 2
  return tex
}
// Let the menu handle input between strips of the trail map.
export function* forestFloor() {
  const a = canvas(1024),
    r = seed(497),
    raw = noiseTexture().image.data
  const pixels = a.createImageData(1024, 1024)
  if (!pixels.data.length) {
    soil = new T.Texture()
    return
  }
  const noise = (x, z) => raw[4 * ((x & 511) + 512 * (z & 511))] / 255
  // Both curves depend only on depth. Reuse them along the scanline.
  for (let v = 0; v < 1024; v++) {
    if (v && v % 256 === 0) yield
    const z = (v / 1024 - 0.5) * 58,
      bend = 3 * Math.sin(z * 0.21),
      verge = Math.sin(z * 0.31)
    for (let u = 0; u < 1024; u++) {
      const i = v * 1024 + u,
        x = (u / 1024 - 0.5) * 44
      const d = pathDistance(x, z, bend, verge)
      const t = noise(u * 2, v * 2),
        m = noise(u * 6, v * 6),
        q = r()
      const bare = T.MathUtils.smoothstep(2.15 - d + 1.3 * (t - 0.5) + 0.93 * (m - 0.5), 0, 1.8)
      let l = 0.51 + t * 0.46 + m * 0.42 + (q - 0.5) * 0.31
      if (Math.abs(d - 0.69) < 0.14 && bare > 0.6) l *= 0.86
      pixels.data[i * 4] = (75 + bare * 105) * l
      pixels.data[i * 4 + 1] = (83 + bare * 64) * l
      pixels.data[i * 4 + 2] = (42 + bare * 64) * l
      pixels.data[i * 4 + 3] = 255
    }
  }
  a.putImageData(pixels, 0, 0)
  for (let i = 0; i < 4800; i++) {
    const x = r() * 1024,
      y = r() * 1024
    a.fillStyle = i % 2 ? '#2a1d1360' : '#d7c89570'
    a.fillRect(x, y, 1 + r() * 3, 1 + r())
  }
  soil = texture(a)
  soil.anisotropy = 4
}
// A folded blade with a central rib. Each one starts in an actual crown
// and banks back and forth as it loses height.
export function leafFall(
  root,
  clock,
  crowns,
  palette = [0xc2741c, 0xb58b20, 0x9c5319, 0xc89531, 0x8b8837],
) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -0.057, 0, 0, -0.019, 0.008, -0.025, 0.025, 0.009, -0.03, 0.071, 0, 0, 0.021, 0.008, 0.031,
        -0.02, 0.01, 0.027, 0.003, -0.009, 0, -0.073, 0.003, 0, -0.04, -0.001, 0.004,
      ],
      3,
    ),
  )
  g.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6, 0, 7, 8])
  g.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.breeze = clock
    s.vertexShader =
      'uniform float breeze;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vec3 perch=instanceMatrix[3].xyz;
        float phase=float(gl_InstanceID)*.618034;
        float t=fract(phase+breeze*(.082+fract(phase*7.14)*.055));
        float flutter=phase+t*29.;
        float a=flutter*.67+.8*sin(flutter*.64);
        float b=sin(flutter)*.98+.34*sin(flutter*2.);
        vec3 u=vec3(cos(a),0.,sin(a));
        vec3 w=vec3(-u.z*cos(b),sin(b),u.x*cos(b));
        mat3 turn=mat3(u,cross(w,u),w);
        objectNormal=turn*objectNormal;
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        vec3 wind=vec3(t*2.2+.67*sin(flutter*.61),
          -t*perch.y+.22*sin(flutter*1.14)*sin(t*3.14),t*1.28+.59*cos(flutter*.75));
        float size=(.64+.64*fract(phase*2.71))*smoothstep(.51,1.53,length(perch+wind-cameraPosition));
        size*=step(.0001,breeze)*smoothstep(0.,.04,t)*(1.-smoothstep(.96,1.,t));
        vec3 transformed=wind+turn*position*size;
      `,
        )
  }
  const leaves = new T.InstancedMesh(g, material, crowns.length)
  leaves.frustumCulled = false
  leaves.receiveShadow = true
  const dummy = new T.Matrix4()
  const color = new T.Color()
  crowns.forEach(([x, y, z], i) => {
    leaves.setMatrixAt(i, dummy.makeTranslation(x, y, z))
    leaves.setColorAt(i, color.set(palette[i % palette.length]))
  })
  root.add(leaves)
}
function batch(root, map, list, shadows) {
  const conifer = map === fir
  const plane = new T.PlaneGeometry(1, 1, shadows ? 4 : 2, conifer ? 2 : shadows ? 4 : 1)
  const positions = plane.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i)
    let x = positions.getX(i)
    if (shadows) {
      // Keep the image scale and omit the empty corners around crowns.
      x *= conifer ? 1 - 0.88 * plane.attributes.uv.getY(i) : 1 - 0.59 * (y * 2) ** 2
      positions.setX(i, x)
      plane.attributes.uv.setX(i, x + 0.5)
    }
    // Keep the center of both faces on the trunk from root to tip.
    positions.setZ(
      i,
      conifer
        ? -0.84 * x * x
        : shadows
          ? 0.14 - 0.55 * (x * x + y * y) + 0.028 * Math.sin(11 * x + 6 * y)
          : 0.11 - 0.62 * x * x,
    )
  }
  const mat = shadows
    ? new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.34, shadowSide: T.DoubleSide })
    : new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.3 })
  const clock = { value: 0 }
  mat.alphaToCoverage = true
  // Keep leaves lit like a canopy instead of lighting them like flat panels.
  mat.customProgramCacheKey = () => (conifer ? 'fir' : shadows ? 'crown' : 'grass')
  mat.onBeforeCompile = (s) => {
    s.uniforms.breeze = clock
    leafEdges(s)
    if (shadows) {
      // Fade the curved edge-on faces at the vertices to avoid thin
      // ribbons. A half mip softens distant tips during small turns.
      if (!conifer) {
        s.vertexShader =
          'varying float vClump;\n' +
          s.vertexShader.replace(
            '#include <uv_vertex>',
            `
          #include <uv_vertex>
          vec3 localNormal=normalize(mat3(instanceMatrix)*vec3(position.xy,.95));
          float facing=dot(localNormal,normalize(cameraPosition-instanceMatrix[3].xyz));
          vClump=smoothstep(.115,.415,abs(facing));
        `,
          )
        s.fragmentShader =
          'varying float vClump;\n' +
          s.fragmentShader.replace(
            '#include <map_fragment>',
            `
          diffuseColor *= texture2D(map,vMapUv,.56);
          diffuseColor.a*=vClump;
        `,
          )
      }
      // Shape the clumps as volumes, with brighter, translucent edges
      // around the sun. Keep the alpha-tested shadow caster static.
      s.vertexShader = s.vertexShader.replace(
        '#include <color_vertex>',
        `
        #include <color_vertex>
        vec3 light=normalize(vec3(-36.,26.,21.));
        vec3 branch=instanceMatrix[3].xyz;
        vec3 lobe=normalize(mat3(instanceMatrix)*vec3(position.xy,.19));
        float lit=.5+.5*dot(lobe,light);
        float through=pow(max(0.,dot(light,normalize(branch-cameraPosition))),7.);
        vColor.rgb*=mix(vec3(.63,.71,.78),vec3(1.49,1.21,1.),lit)
                    +vec3(1.1,.67,.2)*through*(.35+.8*uv.y);
      `,
      )
    } else
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
   #include <normal_fragment_begin>
   normal=normalize(mat3(viewMatrix)*vec3(-.14,1.,.09));
   `,
      )
    s.vertexShader =
      'uniform float breeze;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
  #include <begin_vertex>
  vec3 site=instanceMatrix[3].xyz;
  transformed.x+=uv.y*(.013*sin(site.x+site.z+breeze*1.53)+.008*sin(site.x*.63+breeze*2.6));
  `,
        )
        .replace(
          '#include <defaultnormal_vertex>',
          `
  #include <defaultnormal_vertex>
  transformedNormal=mat3(viewMatrix)*normalize(vec3(-.23,1.,-.14));
  `,
        )
  }
  const o = new T.InstancedMesh(plane, mat, list.length)
  let dummy = new T.Object3D()
  list.forEach(([x, y, z, w, h, ry, rx, color], i) => {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, w)
    dummy.rotation.set(rx, ry, 0, 'YXZ')
    dummy.updateMatrix()
    o.setMatrixAt(i, dummy.matrix)
    o.setColorAt(i, color)
  })
  o.castShadow = shadows
  o.receiveShadow = !shadows
  root.add(o)
  return clock
}
export function branches(root, clusters, cast = false) {
  return batch(root, (canopy ??= leafCluster()), clusters, cast)
}
export function grove({
  root,
  block,
  trim,
  overhead,
  wire,
  pipe,
  crate,
  wood,
  steel,
  sign,
  blocks,
  collider,
  cheap,
}) {
  let r = seed(24168)
  const tint = (c, level = 1) => new T.Color(c).multiplyScalar(level)
  const leaves = [],
    plants = foliage(root)
  root.userData.perches = []
  const botanical = seed(15675)
  const spruce = []
  // Cool evergreens break up the warm rounded crowns behind the mill.
  for (let i = 0; i < (cheap ? 32 : 75); i++) {
    const side = i % 2 ? 1 : -1
    let x = (botanical() - 0.5) * 75,
      z = side * (31 + botanical() * 17)
    if (i % 4 < 2) {
      z = x
      x = side * (22 + botanical() * 15)
    }
    const h = 10 + botanical() * 17 + Math.cos(x * 0.47) * 3,
      w = h * (0.35 + 0.26 * botanical())
    // Give the tallest boughs room outside the side walls and roofs.
    if (i % 4 < 2) x += side * (1.5 + w * 0.48)
    else z += side * w * 0.48
    const color = tint(0xa8c8b6, 0.54 + botanical() * 0.9)
    for (let j = 0; j < 2; j++) spruce.push([x, h * 0.45, z, w, h, i + j * 1.571, 0, color])
  }
  const earth = new T.Mesh(
    new T.PlaneGeometry(44, 58, 1, 1),
    new T.MeshStandardMaterial({ map: soil, roughness: 1 }),
  )
  earth.rotation.x = -Math.PI / 2
  earth.receiveShadow = true
  root.add(earth)
  earth.material.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: noiseTexture() }
    s.uniforms.field = visibility
    s.uniforms.mulch = { value: (turf ??= mulchTexture()) }
    s.fragmentShader =
      'uniform highp sampler3D field;uniform sampler2D mulch;uniform sampler2D grit;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
     #include <color_fragment>
     vec2 soilUV=vMapUv*vec2(23.,30.);
     vec3 bark=texture2D(mulch,soilUV).rgb;
     vec3 litter=texture2D(mulch,mat2(.57,.82,-.82,.57)*soilUV*.59).rgb;
     vec3 fibres=mix(bark,litter,.32);
     float grass=1.-smoothstep(.99,1.59,diffuseColor.r/max(.005,diffuseColor.g));
     vec4 fleck=texture2D(grit,vMapUv*vec2(39.,52.));
     vec4 earth=texture2D(grit,vMapUv*vec2(7.8,10.4));
     vec3 pos=vec3(.5+(vMapUv.x-.5)*44./48.,.5+(.5-vMapUv.y)*58./64.,.016);
     vec2 ao=texture(field,pos).rg;
     diffuseColor.rgb*=1.-min(.76,ao.r*1.52+ao.g*.36);
     float tone=dot(fibres,vec3(.6,.4,.1));
     diffuseColor.rgb*=mix(.69+tone*1.68,.28+tone*3.56,grass);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.73,.90,.78),grass);
     float dapple=earth.r+.46*texture2D(grit,vMapUv*vec2(23.,31.)).r;
     diffuseColor.rgb*=.46+.51*fleck.g+.33*earth.r+.31*fleck.r;
     diffuseColor.rgb*=mix(vec3(.49,.59,.67),vec3(1.31,1.18,1.),smoothstep(.52,.81,dapple));
     diffuseColor.rgb+=vec3(.081,.079,.056)*smoothstep(.79,.98,texture2D(grit,vMapUv*vec2(24.,31.)).r+fleck.g*.21);
     diffuseColor.rgb+=vec3(.034,.031,.019)*smoothstep(.84,1.,earth.g+.19*fleck.g);
   `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     vec3 localBump=vec3(fleck.b-.5,0.,fleck.a-.5)+.34*vec3(earth.b-.5,0.,earth.a-.5);
     normal=normalize(normal+mat3(viewMatrix)*localBump*.63);
     roughnessFactor=clamp(.93-.43*tone,.56,1.);
   `,
        )
    receive(s)
  }
  landscape(root, true)
  const faded = wood.clone()
  faded.color.set(0xb1563a)
  const tar = 0x363934,
    pale = 0xebd9ae
  bark ??= timber()
  const direction = new T.Vector3()
  function log(a, b, r, tip, cut = -1, top = false) {
    // A rooted trunk and fine twigs terminate in soil, wood or foliage.
    // The forks and sawn ends can be seen edge-on and keep their caps.
    const sides = cut >= 0 ? 20 : r > 0.15 ? 14 : 7
    const piece = pipe(a, b, r, bark, tip, sides, cut < 0 && (r > 0.15 || tip < 0.03))
    const { uv, normal } = piece.geometry.attributes
    const phase = (a[2] + a[1]) * 2.27
    piece.rotateY(phase)
    const span = piece.geometry.parameters.height * 0.68
    const shade = cut >= 0 ? new T.BufferAttribute(new Float32Array(uv.count * 3), 3) : null
    if (shade) piece.geometry.setAttribute('color', shade)
    const lightness = 0.94 + 0.09 * Math.sin(phase * 5)
    // Leave a narrow gutter between the cut faces and the bark to protect the mip levels.
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const cap = Math.abs(normal.getY(i)) > 0.99
      if (cut >= 0 && cap) uv.setXY(i, (388 + u * 120) / 512, (cut * 128 + 4 + v * 120) / 512)
      else uv.setXY(i, 0.01 + u * 0.714, v * span + phase)
      if (shade) {
        // The stacked pieces meet along their upper and lower edges.
        // Keep the exposed top convex and the flat sawn ends bright.
        const { y } = direction.fromBufferAttribute(normal, i).applyQuaternion(piece.quaternion)
        const occlusion = top && y > 0 ? 0 : y ** 4
        const light = cap ? 1 : (1 - 0.8 * occlusion) * (lightness + 0.15 * y)
        shade.setXYZ(i, light, light, light)
      }
    }
  }
  function trunk(x, z, h, near = true) {
    const topX = x + (r() - 0.5) * 1.23
    log([x, -0.14, z], [topX, h * 0.86, z], h * 0.027, 0.085)
    if (near) {
      collider(x, 0, z, 0.46, h * 0.81, 0.46, 'wood')
      for (let j = 0; j < 11; j++) {
        const a = (j * tau) / 11,
          dx = Math.cos(a),
          dz = Math.sin(a)
        const y = h * (0.39 + 0.24 * r()),
          rad = 0.027 * h
        pipe(
          [x + rad * dx, -0.1, z + rad * dz],
          [x + ((topX - x) * y) / (h * 0.86) + rad * 0.45 * dx, y, z + rad * 0.45 * dz],
          0.021 + r() * 0.024,
          j % 3 ? 0x433624 : 0x6d5744,
          0.012,
          5,
          true,
        )
      }
      for (let j = 0; j < 6; j++) {
        let t = (j * tau) / 6
        pipe(
          [x + 0.67 * Math.cos(t), -0.04, z + 0.67 * Math.sin(t)],
          [x, 0.84, z],
          0.112,
          0x493922,
          0.057,
          7,
          true,
        )
      }
    }
    const sides = near ? 11 : 5,
      season = r() > 0.78 ? 0xffc35d : 0xeefbbc
    const blush = near && ((x * z < 0 && Math.abs(x) < 7) || (x * z > 0 && Math.abs(x) > 10))
    const narrow = !near && Math.sin(x * 123.51) > 0.41
    for (let i = 0; i < sides; i++) {
      const a = i * 2.4 + z,
        reach = h * (0.15 + 0.128 * r()) * (1 - (i / sides) * 0.48)
      const u = topX + Math.cos(a) * reach * (narrow ? 0.51 : 1),
        w = z + Math.sin(a) * reach * (narrow ? 0.51 : 1),
        y = h * (0.58 + (i * 0.36) / sides + r() * 0.085)
      if (near) {
        const fork = [(u + topX) * 0.5, y - h * 0.128, (w + z) * 0.5]
        if (!i) root.userData.perches.push(fork)
        log([x + (topX - x) * 0.56, y - h * 0.24, z], fork, 0.102, 0.066)
        log(fork, [u, y, w], 0.065, 0.019)
        log(fork, [u + 0.63, y - 0.4, w + 0.55], 0.037, 0.012)
      }
      let size = h * (near ? 0.24 + 0.24 * r() : 0.37 + 0.29 * r()),
        color = tint(
          blush ? (i % 4 ? 0xffa238 : 0xff7425) : narrow ? 0x95bf94 : season,
          0.33 + (1.28 * i) / sides + r() * 0.38,
        )
      if (narrow) size *= 0.64
      leaves.push(
        [u, y, w, size, size * (0.52 + 0.59 * r()), a, 0.26, color],
        [u, y - 0.17, w, size * 0.89, size, a + 1.53, -0.35, color],
      )
      if (near && i % 2 === 0) leaves.push([u, y, w, size * 0.74, size * 0.81, a + 0.31, 0.91, color])
    }
  }
  for (let side of [-1, 1]) {
    // Perimeter fence, valley approach and timber stands.
    for (let i = -20; i <= 20; i += 2) {
      block(i, 0, side * 28, 2, 2.3, 0.33, wood, false)
      trim(i, 1.27, side * 27.72, 0.15, 2.54, 0.18, tar)
    }
    for (let i = -27; i <= 27; i += 2) {
      block(side * 21, 0, i, 0.34, 2.45, 2, wood, false)
      trim(side * 20.72, 1.32, i, 0.18, 2.65, 0.15, tar)
    }
    for (let j = 0; j < 13; j++) trunk(side * (23 + r() * 9), -33 + j * 5.5, 7 + r() * 10, false)
    for (let j = 0; j < 13; j++) trunk(-32 + j * 5.25, side * (30 + r() * 8), 9 + r() * 11, false)
    for (const [x, z, h] of [
      [-8, 20, 10],
      [6.6, 17.5, 11.2],
      [-13, 12, 9.4],
      [2.8, 8, 12.7],
      [-5, 4.5, 8.1],
      [16, 2, 11.7],
      [-18, 23.7, 10.4],
      [14.7, 25, 12.2],
    ]) {
      trunk(x * side, z * side, h)
    }
    // Two low woodsheds with an open central loading bay.
    for (const signX of [-1, 1]) {
      const x = signX * 18,
        z = side * 12,
        h = side * signX > 0 ? 7.5 : 5.7
      block(x, 0, z, 5, h, 9, faded)
      for (let i = -4; i <= 4; i++) {
        trim(x - signX * 2.52, h * 0.5, z + i, 0.085, h, 0.083, 0x5a3e2c)
        if (i % 2) {
          trim(x - signX * 2.59, 3.76, z + i, 0.12, 1.6, 1.46, pale)
          trim(x - signX * 2.66, 3.76, z + i, 0.08, 1.41, 1.26, 0x273336)
          trim(x - signX * 2.72, 3.76, z + i, 0.06, 1.41, 0.06, pale)
          trim(x - signX * 2.72, 3.76, z + i, 0.06, 0.06, 1.26, pale)
        }
      }
      for (const t of [-1, 1]) {
        trim(x, h - 0.1, z + t * 4.5, 5.34, 0.24, 0.21, pale)
        trim(x + t * 0.5, h * 0.5 + 0.32, z + 4.72 * side, 0.09, h + 0.64, 0.09, 0xf9b21a)
      }
      for (let j = 0.3; j < h + 0.61; j += 0.32) trim(x, j, z + 4.72 * side, 1, 0.067, 0.078, 0xf9b21a)
      trim(x, h - 0.11, z, 5.42, 0.25, 9.4, tar)
      block(x, 0, z - side * 4.55, 3.5, 2.8, 0.13, wood)
    }
    // Log stacks with end grain, dark bark, retaining posts and steel straps.
    for (let [ax, az, n] of [
      [-4.7, 15, 5],
      [7.7, 12, 3],
      [-11.7, 2.7, 4],
      [12.2, 19.5, 4],
    ]) {
      const x = ax * side,
        z = az * side
      for (let j = 0; j < n; j++) {
        const y = 0.19 + j * 0.38
        for (let row = 0; row < 2; row++) {
          const center = z - 0.02 + row * 0.38
          const length = 2.26 + 0.023 * Math.sin(j * 7.91 + center)
          log([x - length, y, center], [x + length, y, center], 0.194, 0.193, (j + row) % 4, j === n - 1)
        }
      }
      for (const i of [-1, 1]) {
        const post = x + i * 1.65,
          height = n * 0.38
        trim(post, height + 0.013, z + 0.17, 0.176, 0.042, 0.99, steel)
        for (const t of [-1, 1]) {
          const edge = z + 0.17 + t * 0.41
          trim(post, height * 0.5, edge, 0.13, height, 0.11, tar)
          for (const y of [0.13, height - 0.13]) {
            trim(post, y, edge + t * 0.055, 0.15, 0.133, 0.019, steel)
            trim(post, y, edge + t * 0.07, 0.057, 0.057, 0.026, 0x989285)
          }
        }
      }
      collider(x, 0, z + 0.17, 4.52, n * 0.38, 0.74, 'wood')
    }
    // Footbridge and covered mill deck. The route below stays open.
    const x = side * 8
    block(x, 0, 0, 2.72, 3, 4.21, wood)
    for (let t of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const h = (3 * (14 - i)) / 14,
          z = t * (2.31 + i * 0.42)
        // Each tread spans two planks. Run the grain across the stair and
        // place the riser joints just beneath the metal nosing.
        const step = block(x, 0, z, 2.72, h, 0.42, wood)
        const { uv, position, normal } = step.geometry.attributes
        for (let k = 0; k < uv.count; k++) {
          if (normal.getX(k)) continue
          const board = normal.getY(k) ? 1 + position.getZ(k) * 2 : (0.5 - position.getY(k)) * (14 - i)
          uv.setXY(k, (board + i * 3) / 16, 0.63 * position.getX(k) + i * 0.367)
        }
        trim(x, h - 0.032, z + t * 0.207, 2.72, 0.072, 0.06, steel)
        for (const end of [-1, 1])
          trim(x + 1.19 * end, h - 0.032, z + t * 0.24, 0.043, 0.043, 0.009, 0x1f2625)
      }
      // Bolts and windblown leaves at the edges of the stairs. The left flight
      // has a worn red fascia and the loading side retains bare timber.
      const aged = side < 0 ? 0x863f28 : 0x5d4932
      trim(x - 1.36 * side, 1.53, t * 5.02, 0.116, 0.24, 6.75, aged).rotation.x = t * 0.464
      for (let j = 0; j < 6; j++) {
        trim(x - side * 1.423, 2.83 - j * 0.49, t * (2.43 + j * 0.978), 0.02, 0.074, 0.074, 0x272d29)
      }
      for (let j = 0; j < (cheap ? 18 : 64); j++) {
        const edge = j % 2 ? 1 : -1,
          step = Math.floor(botanical() * 14)
        const tx = x + edge * (1.31 - botanical() ** 2 * 0.75),
          y = ((14 - step) * 3) / 14 + 0.009
        const tz = t * (2.27 + 0.42 * step + 0.29 * (botanical() - 0.5))
        const length = 0.05 + botanical() * 0.1
        plants.litter(
          tx,
          y,
          tz,
          botanical() * 6,
          length,
          0.026,
          tint([0xaf722c, 0x675134, 0xc3913e, 0x633a20][j % 4], 1.72),
        )
      }
      if (side > 0) {
        for (let j = 0; j < 4; j++) {
          const axis = x + 1.35,
            at = t * (2.1 + j * 1.42)
          trim(axis, 3.82 - 0.72 * j, at, 0.168, 0.108, 0.168, 0x935727)
          plants.ivy(axis, 3.96 - 0.72 * j, at, j, cheap ? 9 : 17)
        }
      }
      if (side < 0) {
        pipe([-10.8, 4.8, 2.83 * t], [-7.57, 5.62, 2.83 * t], 0.13, 0x413420, 0.027)
        for (let twig = 0; twig < 4; twig++)
          pipe(
            [-7.96 - 0.33 * twig, 5.53 - 0.079 * twig, 2.83 * t],
            [-7.92 - 0.352 * twig, 4.11, 2.87 * t],
            0.043,
            0x563921,
            0.017,
          )
        for (let k = 0; k < 19; k++) {
          const at = -7.72 - 0.073 * k
          leaves.push([
            at,
            5.64 - (k % 5) * 0.39,
            2.85 * t,
            1.34,
            0.9 + botanical() * 0.6,
            0.64 * k,
            0.06,
            tint(0xffb743, 0.9 + botanical() * 0.62),
          ])
        }
      }
      pipe([x + 1.35 * side, 4.02, t * 2], [x + 1.35 * side, 1, t * 8], 0.065, tar)
      for (let j = 0; j < 5; j++)
        trim(x + 1.35 * side, 3.53 - j * 0.72, t * (2.1 + j * 1.42), 0.102, 1, 0.102, tar)
    }
    for (let z of [-2.55, 2.55]) {
      block(side * 4.6, 0, z, 0.39, 6.15, 0.4, wood)
      trim(side * 4.6, 5.78, z, 0.52, 0.52, 0.51, tar)
      trim(side * 4.45, 3.36, z, 2.37, 0.7, 0.18, faded)
      trim(side * 3.9, 3.89, z, 3.62, 0.13, 0.14, tar)
      for (let t of [2.17, 3.34, 5.62]) trim(side * t, 3.45, z, 0.087, 0.91, 0.087, tar)
      pipe([side * 4.61, 1.69, z], [side * 3.42, 2.79, z], 0.112, 0x5e402e)
      pipe([side * 4.6, 4.53, z], [side * 3.2, 6.03, z], 0.111, 0x6e4828)
    }
    block(side * 3.54, 0, 0, 1.85, 1.08, 2.07, wood)
    crate(side * 5, 20.3 * side, 1.04, 1.73)
    crate(side * 10, 9.36 * side, 1.6, 1.75)
    crate(side * 1.3, 13.4 * side, 1.08, 1.7)
    crate(-side * 13.65, 18.3 * side, 1.1, 1.77)
    crate(-side * 13.65, 18.3 * side, 1.05, 1.75, 1.1)
    for (let dx of [-4.6, 0, 4.6]) pipe([dx, 6.28, side * 3.24], [dx, 7.9, 0], 0.107, tar)
    overhead(0, 7.11, side * 1.7, 11.5, 0.21, 3.91, 0x723e30).rotation.x = side * 0.456
    trim(0, 6.25, side * 3.4, 11.56, 0.24, 0.19, pale)
    for (let j = -5.5; j <= 5.5; j += 0.37)
      trim(j, 7.24, side * 1.7, 0.05, 0.09, 3.91, 0x885045).rotation.x = side * 0.456
    overhead(0, 6.28, side * 2.61, 10.4, 0.28, 0.27, 0x553924)
    trim(0, 6.82, side * 3.36, 5.12, 1.06, 0.19, 0x523420)
    for (const dx of [-2.12, 2.12]) trim(dx, 6.56, side * 3.22, 0.14, 0.74, 0.31, tar)
    sign(0, 6.82, side * 3.465, 5.04, 0.99, 'ALDER MILL', '#17392c', '#ffe9b0', side === 1 ? 0 : Math.PI)
    // Distant watchtower and telephone line
    let u = side * 14,
      v = -side * 34
    for (let x of [-1, 1])
      for (let z of [-1, 1]) {
        trim(u + x * 1.66, 5, v + z * 1.66, 0.27, 10, 0.27, tar)
        pipe([u + x * 1.66, 1, v + z * 1.66], [u - x * 1.66, 8.8, v + z * 1.66], 0.12, 0x7d623f)
      }
    trim(u, 9, v, 5.9, 0.35, 5.9, tar)
    trim(u, 10, v, 4.6, 2, 4.6, 0xc27240)
    trim(u, 11.3, v, 4.6, 1.14, 4.6, 0x283132)
    trim(u, 12, v, 5.6, 0.28, 5.6, tar)
    pipe([u, 12, v], [u, 17, v], 0.062, tar)
  }
  block(0, 2.72, 0, 13.3, 0.28, 5.72, wood)
  for (let i = -6; i < 7; i++) trim(i, 2.64, 0, 0.22, 0.24, 5.87, 0x543c29)
  // A sawyer's office looks down onto the left stair landing.
  // The right side is a loading platform with an open winch.
  for (let s of [-1, 1]) {
    const x = -10.85 * s
    if (s === 1) {
      block(x, 0, -0.85 * s, 3, 3, 5.9, faded)
      for (let j of [-1, 1]) {
        trim(x + 1.4 * j, 4.53, -0.85 * s, 0.21, 3.1, 0.21, tar)
        block(x, 3, -0.85 * s + 2.93 * j, 2.97, 1.03, 0.13, faded)
        trim(x, 4.97, -0.85 * s + 3.02 * j, 2.9, 1.79, 0.09, pale)
        trim(x, 4.97, -0.85 * s + 3.1 * j, 2.68, 1.61, 0.073, 0x283c42)
        for (let k = -1; k < 2; k++)
          trim(x + k * 0.67, 4.97, -0.85 * s + 3.15 * j, 0.06, 1.61, 0.089, pale)
        trim(x, 5.23, -0.85 * s + 3.15 * j, 2.71, 0.064, 0.091, pale)
        trim(x, 4.06, -0.85 * s + 3.15 * j, 3.05, 0.13, 0.34, pale)
      }
      block(x, 3, -0.85 * s, 3, 3.13, 5.78, faded)
      trim(x, 6.22, -0.85 * s, 3.81, 0.2, 6.78, 0x453332).rotation.z = -s * 0.096
      trim(x, 6.25, 2.56 * s, 3.85, 0.19, 0.18, pale).rotation.z = -s * 0.096
      pipe([x, 0.2, 0], [x, 7.65, 0], 0.205, tar)
      pipe([x, 7.57, 0], [x, 7.74, 0], 0.37, steel, 0.21)
    }
    // Hoist, pulley and one slack service cable. Offset from the footpath.
    const u = s * 9.15,
      v = s * 1.87
    trim(u, 4.74, v, 0.19, 3.51, 0.2, tar)
    trim(u - 0.97 * s, 6.48, v, 2.51, 0.22, 0.26, tar)
    pipe([u, 5.25, v], [u - 1.44 * s, 6.43, v], 0.079, steel)
    pipe([u - 2 * s, 6.42, v - 0.16], [u - 2 * s, 6.42, v + 0.16], 0.23, 0xab642a)
    pipe([u - 2 * s, 6.27, v], [u - 2 * s, 5.57, v], 0.024, tar)
    trim(u - 2 * s, 5.48, v, 0.25, 0.25, 0.18, 0xc3892e)
    const base = s === 1 ? 6.18 : 0
    trim(x, (base + 7) / 2, 2.15 * s, 0.17, 7 - base, 0.15, tar)
    trim(x, 6.83, 2.15 * s, 0.24, 0.12, 0.23, steel)
    wire([x, 6.83, 2.15 * s], [u, 6.45, v], 1.04, 0.027)
  }
  const pineClock = batch(root, (fir ??= firTree()), spruce, true)
  const clock = branches(root, leaves, true)
  if (!cheap) {
    scatter(root, clock)
    leafFall(
      root,
      clock,
      leaves.filter(
        ([x, y, z], i) =>
          i % 4 === 0 &&
          y > 4 &&
          Math.abs(x) < 19 &&
          Math.abs(z) < 26 &&
          (Math.abs(x) > 7 || Math.abs(z) > 5),
      ),
    )
  }
  // Skip plants rooted inside buildings, crates and the stair structure.
  const solids = blocks.filter((b) => b.min.y <= 0 && b.max.y > 0.1)
  const covered = (x, z) =>
    solids.some(({ min, max }) => x >= min.x && x <= max.x && z >= min.z && z <= max.z)
  const under = []
  const gen = seed(1470)
  for (let i = 0; i < (cheap ? 1140 : 4210); i++) {
    const x = gen() * 41 - 20.5,
      z = gen() * 55 - 27.5,
      d = pathDistance(x, z)
    if (d < 0.81 + gen() * 0.98 || covered(x, z)) continue
    const h = (0.18 + 0.31 * gen()) * Math.min(1, 0.6 * d),
      w = 0.56 + 0.63 * gen()
    const a = tau * gen(),
      c = tint(gen() > 0.5 ? 0x9cb76d : 0xc6c588, 0.57 + gen() * 0.85)
    under.push([x, h * 0.41, z, w, h, a, 0.13, c])
    if (i % 3 === 0) under.push([x + 0.1, h * 0.38, z, w * 0.86, h * 0.89, a + 1.55, -0.15, c])
  }
  const floorClock = batch(root, (bunches ??= tuftTexture()), under, false)
  const field = meadow(plants, r, cheap, pathDistance, covered)
  // Subtle rain-puddle planar reflections pooled in the muddy central sawmill wheel ruts.
  let puddleClock = null
  if (!cheap) {
    const puddles = mirrorPlane(root, 36, 52, 0.019, 384, 216, 0.12)
    const pm = puddles.material
    pm.transparent = true
    pm.depthWrite = false
    pm.uniforms.waves = { value: noiseTexture() }
    pm.uniforms.time = { value: 0 }
    puddleClock = pm.uniforms.time
    pm.vertexShader =
      'varying vec2 ground;\n' + pm.vertexShader.replace('void main() {', 'void main() { ground=position.xy;')
    pm.fragmentShader = `
      varying vec4 vUv;
      varying vec2 ground;
      uniform sampler2D tDiffuse,waves;
      uniform float time;
      void main(){
        float x=ground.x, z=-ground.y;
        float bend=3.*sin(z*.21);
        float verge=sin(z*.31);
        vec2 dp=(abs(vec2(x,z))-8.)*vec2(.82,.67);
        float pd=min(min(length(dp),abs(x-bend)),min(abs(z-.19*x)*1.5,abs(abs(x)-13.+verge)));
        // Confine puddles strictly to hollows along the muddy dirt trail (clear of buildings & tall grass).
        float trail=1.-smoothstep(.45,1.28,pd);
        float keepClear=smoothstep(4.5,7.2,abs(z));
        if(trail*keepClear<.02) discard;
        vec4 n1=texture2D(waves,vec2(x,z)*.085);
        vec4 n2=texture2D(waves,vec2(x,z)*.24);
        float pool=smoothstep(.53,.74,n1.r*.78+n2.r*.34)*trail*keepClear;
        if(pool<.02) discard;
        vec3 wp=vec3(x,.019,z);
        vec3 eye=normalize(cameraPosition-wp);
        float fresnel=.08+.92*pow(1.-max(eye.y,0.),3.6);
        vec2 rip=(texture2D(waves,vec2(x,z)*.38+vec2(.022,.015)*time).ba-.5)*.014;
        vec2 uv=clamp(vUv.xy/vUv.w+rip,.002,.998);
        vec3 refl=texture2D(tDiffuse,uv).rgb;
        vec3 mud=vec3(.095,.076,.052);
        vec3 col=mix(mud,refl*vec3(.96,.98,1.),.34+.62*fresnel);
        // Warm sun glint on wind-rippled puddle
        vec3 sunDir=normalize(vec3(-36.,26.,21.));
        vec3 N=normalize(vec3(rip.x*6.,1.,rip.y*6.));
        float glint=pow(max(dot(N,normalize(eye+sunDir)),0.),90.);
        col+=vec3(1.15,.92,.58)*glint*fresnel*.9;
        gl_FragColor=vec4(col,pool*(.44+.48*fresnel));
        #include <colorspace_fragment>
      }`
  }
  return (t, player) => {
    clock.value = t
    floorClock.value = t
    pineClock.value = t
    if (puddleClock) puddleClock.value = t
    field(t, player)
  }
}
