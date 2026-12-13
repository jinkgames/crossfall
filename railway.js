import * as T from 'three'
import { bake, box, group, mesh, rod, vec } from './world.js'
import { seedGen } from './terrain.js'
import { hoop, pin } from './felt.js'

const coal = 0x1b2039,
  iron = 0x374360,
  brass = 0xbc6d3f,
  bronze = 0x85514a,
  gilt = 0xffc367,
  glass = 0xffefa6,
  ice = 0x94ffff
const span = 36,
  tau = 2 * Math.PI

// Keep the moon and the last sliver of daylight in world space so they
// stay in the same place when we look back along the track.
function evening(scene, balcony = false) {
  const sky = mesh(
    new T.SphereGeometry(133, 32, 16),
    new T.ShaderMaterial({
      uniforms: { moon: { value: balcony ? vec(-0.228, 0.278, -1) : vec(-0.366, 0.186, -1) } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
         varying vec3 ray;
         void main(){
            ray=position;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
         }`,
      fragmentShader: `
         uniform vec3 moon;
         varying vec3 ray;

         float ash(vec2 p) {
           vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
           q+=dot(q,q.yzx+33.33);
           return fract((q.x+q.y)*q.z);
         }
         float veil(vec2 p){
            vec2 i=floor(p);
            vec2 f=fract(p);
            f=f*f*(3.-2.*f);
            return mix(mix(ash(i),ash(i+vec2(1,0)),f.x),mix(ash(i+vec2(0,1)),ash(i+1.),f.x),f.y);
         }
         void main(){
            vec3 d=normalize(ray);
            float h=max(0.,d.y);
            vec3 color=mix(vec3(.392,.168,.302),vec3(.032,.027,.137),smoothstep(.0,.211,h));
            color=mix(color,vec3(.002,.003,.033),smoothstep(.104,.47,h));
            color+=vec3(.37,.086,.013)*exp(-pow(18.*abs(h-.046),2.));
            vec2 p=vec2(d.x-.618*d.z,d.y)*vec2(7.,34.);
            float wind=veil(p)*.621+.25*veil(p*2.14)+.129*veil(p*5.72);
            float wisp=smoothstep(.471,.659,wind);
            color+=mix(vec3(.343,.123,.066),vec3(.041,.026,.099),smoothstep(.022,.21,h))*wisp;
            color*=.934+.157*wind;
            float r=length(d-normalize(moon));
            color+=vec3(.86,.421,.122)*(.43*exp(-9.*r)+.43*exp(-36.*abs(r-.063)));
            color+=vec3(.223,.116,.041)*exp(-430.*abs(r-.087));
            color=mix(color,vec3(1.02,.866,.552)+vec3(.12,.23,.22)*wind,1.-smoothstep(.063,.065,r));
            color+=vec3(.054,.011,.007)*wisp;
            for(int i=0;i<2;i++){
               float x=p.x+float(i)*16.;
               float ridge=.1*veil(vec2(x*.74,1.))+.026*veil(vec2(x*4.23,0.))+.012*veil(vec2(x*8.222,0.));
               color=mix(color,vec3(.159,.09,.236)+.038*float(i),(1.-smoothstep(ridge-.014,ridge-.008,d.y))*.64);
            }
            gl_FragColor=vec4(color,1.);
            #include <colorspace_fragment>
         }`,
    }),
    scene,
    0,
    0,
    0,
  )
  sky.renderOrder = -100
  const rand = seedGen(1787)
  const spark = group()
  // From the balcony we never look behind the camera.
  const count = balcony ? 398 : 1141
  for (let i = 0; i < count; i++) {
    const a = balcony ? 2.32 + rand() * 2.19 : rand() * tau
    const h = rand() * 0.79 + 0.101
    const z = Math.cos(a) * 104,
      x = Math.sin(a) * 104
    const dot = group(spark)
    dot.position.set(x, h * 104, z)
    dot.rotation.y = a
    if (i % 13 === 0) pin(dot, 0, 0, 0, 0.342 + rand() * 0.297, glass)
    else {
      const r = 0.067 + rand() * 0.173
      box(dot, 0, 0, 0, r, r, r * 0.12, i % 4 ? 0xfff4db : ice)
    }
  }
  bake(spark, false)
  spark.children[0].material = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
  scene.add(spark)
}

// The tracks, viaduct and buildings share a single indexed mesh per
// section. Only their warm windows and the signal lamps emit light.
function enamel(g) {
  bake(g, false)
  const { geometry, material } = g.children[0]
  const { color } = geometry.attributes
  const values = new Float32Array(color.count)
  for (let i = 0; i < values.length; i++) {
    const r = color.getX(i),
      b = color.getZ(i)
    values[i] = b > 0.95 || r > 0.97 ? 1 : 0
  }
  geometry.setAttribute('litPane', new T.BufferAttribute(values, 1))
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float litPane; varying float light;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n light=litPane;')
    s.fragmentShader =
      'varying float light;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight+=vColor.rgb*vec3(1.242,.817,.51)*light;
      #include <opaque_fragment>`,
      )
  }
}
const tile = new T.Shape()
tile.moveTo(-0.5, 0)
tile.lineTo(0.5, 0)
tile.lineTo(0, 1)
tile.closePath()
const gable = new T.ExtrudeGeometry(tile, { depth: 4.51, bevelEnabled: false })
const tileSkin = new T.MeshStandardMaterial({ color: 0x573e59 })
function roof(g, x, z, h, rand) {
  const w = 3.3 + rand() * 1.48
  const colors = [coal, 0x5e4664, 0x39627e, 0x715061, iron, 0x33415a]
  const base = colors[Math.floor(rand() * colors.length)]
  const side = Math.sign(x)
  const shell = group(g)
  shell.position.set(x, h, z)
  box(shell, 0, -7.5, 0, w, 15, 4.54, base)
  box(shell, 0, -0.29, 0, w + 0.194, 0.28, 4.69, coal)
  box(shell, 0, 0.04, 0, w + 0.392, 0.16, 4.88, bronze)
  const peak = 1.357 * rand() + 1.111
  const tower = rand() < 0.2
  if (tower) {
    rod(shell, vec(0, 0.14, 0), vec(0, 0.59, 0), 1.82, coal, 1.84, 12)
    rod(shell, vec(0, 0.47, 0), vec(0, peak + 0.386, 0), 1.911, 0x3b7190, 0.601, 12)
    rod(shell, vec(0, peak + 0.35, 0), vec(0, peak + 0.953, 0), 0.59, brass, 0.072, 12)
    rod(shell, vec(0, peak + 0.72, 0), vec(0, peak + 1.593, 0), 0.071, gilt, 0.037, 7)
    pin(shell, 0, peak + 1.58, 0, 0.292, gilt)
  } else {
    box(shell, 0.531, 1.03, 0.661, 0.527, 3.096, 0.56, base)
    box(shell, 0.531, 2.579, 0.661, 0.677, 0.192, 0.674, coal)
    for (const s of [-1, 1]) {
      const slope = box(
        shell,
        s * w * 0.26,
        0.119 + 0.5 * peak,
        0,
        Math.hypot(0.52 * w, peak),
        0.284,
        4.79,
        iron,
      )
      slope.rotation.z = -s * Math.atan2(peak, 0.52 * w)
    }
    mesh(gable, tileSkin, shell, 0, 0.121, -2.255).scale.set(w, peak, 1)
    box(shell, 0, 0.379, 2.275, 0.489, 0.432, 0.048, glass)
    box(shell, 0, 0.379, 2.321, 0.04, 0.434, 0.01, bronze)
  }
  for (let i = 0; i < 5; i++) {
    const y = -1.441 - 2.052 * i
    for (let j = -1; j <= 1; j++) {
      const c = rand() > 0.615 ? (j === 0 ? glass : gilt) : coal
      box(shell, -side * (0.5 * w + 0.017), y, j * 1.32, 0.08, 1.093, 0.596, c)
      box(shell, j * 1.153, y, 2.291, 0.532, 1.092, 0.067, rand() > 0.715 ? gilt : coal)
    }
  }
}

function gate(g) {
  for (const s of [-1, 1]) {
    box(g, 3.878 * s, 2.32, 0, 0.273, 5.92, 0.34, coal)
    box(g, 3.882 * s, 2.398, 0, 0.076, 6.01, 0.36, brass)
    for (const h of [1, 4.21, 5.24]) {
      box(g, 3.878 * s, h, 0, 0.348, 0.163, 0.412, bronze)
      box(g, 3.878 * s, h + 0.053, 0, 0.362, 0.038, 0.429, gilt)
    }
    const corner = group(g)
    corner.position.set(s * 2.639, 3.62, 0)
    const curve = new T.TorusGeometry(1.202, 0.079, 6, 15, Math.PI / 2)
    const arch = mesh(curve, new T.MeshStandardMaterial({ color: brass }), corner, 0, 0, 0)
    if (s < 0) arch.rotation.y = Math.PI
    for (let i = 0; i < 7; i++) {
      const a = i * 0.262
      const y = 1.19 * Math.sin(a)
      box(corner, 1.19 * s * Math.cos(a), y + (1.22 - y) * 0.5, 0, 0.051, 1.22 - y, 0.096, bronze)
    }
    box(g, s * 3.247, 3.68, 0, 0.047, 0.997, 0.05, gilt)
    rod(g, vec(s * 3.247, 2.931, 0), vec(s * 3.247, 3.471, 0), 0.113, glass, 0.212, 8)
    rod(g, vec(s * 3.247, 3.455, 0), vec(s * 3.247, 3.614, 0), 0.271, coal, 0.028, 8)
    pin(g, 3.881 * s, 5.79, 0, 0.421, gilt)
  }
  box(g, 0, 4.887, 0, 8.116, 0.256, 0.298, iron)
  box(g, 0, 4.795, 0, 8.166, 0.047, 0.337, brass)
  box(g, 0, 5.077, 0, 8.164, 0.144, 0.267, bronze)
  for (let i = -7; i <= 7; i++) {
    const y = 4.112 + i * i * 0.013
    box(g, i * 0.457, 0.5 * (y + 4.786), 0, 0.019, 4.786 - y, 0.021, brass)
    if (i === 0) hoop(g, 0, y, 0, 0.245, 0.028, brass)
    pin(g, i * 0.457, y, 0, i === 0 ? 0.219 : 0.097, i % 2 ? glass : gilt)
  }
}

export function lights(g, positions) {
  const points = new T.BufferGeometry()
  points.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const mat = new T.ShaderMaterial({
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    uniforms: { pixels: { value: 640 } },
    vertexShader: `uniform float pixels;
       varying float fade;
       void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          fade=smoothstep(0.,3.,-v.z)*(1.-smoothstep(18.,63.,-v.z));
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(pixels*projectionMatrix[1].y/max(1.,-v.z),3.,198.);
       }`,
    fragmentShader: `varying float fade;
       void main(){
          float r=length(gl_PointCoord-.5);
          float w=pow(1.-min(1.,2.*r),3.);
          gl_FragColor=vec4(1.,.517,.176,w*.372*fade);
       }`,
  })
  g.add(new T.Points(points, mat))
  return mat.uniforms.pixels
}
function bridge(rand, portal) {
  const g = group()
  for (const s of [-1, 1]) {
    box(g, s * 3.676, -1.294, 0, 0.287, 1.23, span, iron)
    box(g, s * 3.613, -0.798, 0, 0.43, 0.09, span, brass)
    box(g, s * 3.717, 0.219, 0, 0.102, 0.076, span, brass)
    for (let k = 0; k < 18; k++) {
      const z = -17.02 + 2 * k
      box(g, s * 3.721, -0.38, z, 0.119, 1.271, 0.119, bronze)
      if (k % 3 === 0) {
        box(g, s * 3.721, 0.458, z, 0.132, 0.462, 0.139, coal)
        box(g, s * 3.721, 0.753, z, 0.24, 0.352, 0.249, glass)
        box(g, s * 3.721, 0.943, z, 0.302, 0.048, 0.311, brass)
      }
    }
    for (let j = 0; j < 2; j++) {
      const z = -9 + j * 18
      box(g, s * 3.632, -6.8, z, 0.84, 11.03, 1.841, coal)
      box(g, s * 3.632, -2.643, z, 1.32, 0.833, 2.264, bronze)
      for (let d of [-1, 1])
        rod(g, vec(s * 3.632, -5.92, z), vec(s * 3.632, -1.654, z + d * 6.11), 0.316, iron, 0.382, 7)
    }
    for (let i = 0; i < 7; i++) {
      const z = -15.28 + i * 5.151
      roof(g, s * (6.918 + rand() * 5), z, rand() * 4.296 - 4.596, rand)
      roof(g, s * (16.8 + rand() * 6.71), z, rand() * 7.812 - 4.1, rand)
      roof(g, s * (27.85 + rand() * 7.6), z, rand() * 10.31 - 3.713, rand)
    }
  }
  box(g, 0, -1.213, 0, 7.21, 0.695, span, coal)
  for (let i = 0; i < 36; i++) {
    const z = -17.5 + i
    box(g, 0, -0.77, z, 6.804, 0.178, 0.38, i % 2 ? 0x3a2f42 : 0x493345)
  }
  for (const lane of [-2.207, 0, 2.207]) {
    for (let s of [-1, 1]) {
      box(g, lane + s * 0.731, -0.613, 0, 0.172, 0.146, span, iron)
      box(g, lane + s * 0.731, -0.536, 0, 0.091, 0.036, span, 0x9cbfd6)
    }
    for (let j = 0; j < 9; j++) {
      const z = 4 * j - 16
      box(g, lane, -0.657, z, 0.168, 0.084, 0.64, 0xc78348)
    }
  }
  if (portal) gate(g)
  enamel(g)
  const lamps = []
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) lamps.push(3.721 * s, 0.753, -17.02 + 6 * i)
    if (portal) lamps.push(s * 3.247, 3.21, 0)
  }
  lights(g, lamps)
  return g
}
// On the balcony over Morrow, the towers sit below the sightline
// to Pip. Use the same roofs, windows and moon as the night train.
export function* rooftops(scene) {
  evening(scene, true)
  yield
  const city = group()
  const rand = seedGen(417)
  for (let row = 0; row < 3; row++) {
    for (let n = -6; n <= 4; n++) {
      const x = 4.87 * n + row * 2.437
      const z = -11 - 9.3 * row - rand() * 2.1
      const top = -3.66 + 3.14 * rand() + row * 0.93
      roof(city, x, z, top, rand)
    }
    yield
  }
  enamel(city)
  scene.add(city)
}

export function railway() {
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x604f8b, 0.0279)
  const cam = new T.PerspectiveCamera(54, 1, 0.055, 165)
  const key = new T.DirectionalLight(0xffdbaf, 1.85)
  key.position.set(-3, 4, 2)
  const rim = new T.DirectionalLight(0xff9661, 1.63)
  rim.position.set(0, 2, -4)
  scene.add(key, rim, new T.HemisphereLight(0xc7dfff, 0xc593b2, 1.33))
  evening(scene)
  box(scene, 0, -10.243, 0, 184, 0.19, 233, 0x2d4761)
  const rand = seedGen(45973)
  const a = bridge(rand, true),
    b = bridge(rand, false)
  const sections = [a, b, a.clone(), b.clone(), a.clone(), b.clone()]
  scene.add(...sections)
  function move(distance) {
    for (let i = 0; i < sections.length; i++) {
      const m = span * sections.length
      sections[i].position.z = ((distance + (sections.length - i) * span) % m) - 3 * span
    }
  }
  move(0)
  const lamps = [a, b].map((chunk) => chunk.children.find((o) => o.isPoints).material.uniforms.pixels)
  const screen = new T.Vector2()
  function draw(renderer) {
    const height = renderer.getDrawingBufferSize(screen).y
    for (const pixels of lamps) pixels.value = height
    const restore = renderer.toneMapping
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(scene, cam)
    renderer.toneMapping = restore
  }
  return { scene, cam, move, draw }
}
