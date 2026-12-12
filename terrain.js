import * as T from 'three'
import { noiseTexture } from './finish.js'
function seedGen(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
// Draw individual boughs, twigs and needles into crossed tree cards.
function pine(seed) {
  let rng = seedGen(seed),
    c = document.createElement('canvas')
  c.width = 384
  c.height = 768
  let a = c.getContext('2d')
  const branch = (x, y, u, v, w, color) => {
    a.strokeStyle = color
    a.lineWidth = w
    a.beginPath()
    a.moveTo(x, y)
    a.lineTo(u, v)
    a.stroke()
  }
  branch(192, 747, 192, 40, 7, '#45392f')
  for (let i = 0; i < 255; i++) {
    let t = rng(),
      y = 24 + 543 * t,
      x = 192,
      side = rng() < 0.5 ? -1 : 1
    let w = side * (0.35 + rng() * 0.64) * Math.pow(t, 0.71) * 180,
      dy = Math.abs(w) * (0.15 + rng() * 0.32) - 8
    let color = ['#25352c', '#35452e', '#344534', '#4d5d3b', '#657442'][Math.floor(rng() * 5)]
    branch(x, y, x + w, y + dy, 2, '#2c3428')
    for (let j = 0; j < 24; j++) {
      let t = rng(),
        u = x + t * w,
        v = y + dy * t,
        l = 5 + rng() * 25
      branch(u, v, u + side * l * 0.5, v + l * (rng() - 0.6), 3, color)
      for (let k = 0; k < 4; k++) {
        let px = u + rng() * l * side * 0.48,
          py = v + (rng() - 0.5) * l * 0.53
        branch(
          px,
          py,
          px + side * (3 + rng() * 8),
          py - 2 - rng() * 10,
          1 + rng() * 3,
          rng() > 0.85 ? '#788358' : color,
        )
      }
    }
  }
  let tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
let trees
export function landscape(root) {
  let rng = seedGen(621),
    noise = noiseTexture().image.data
  function lookup(x, y) {
    return noise[4 * ((Math.floor(x) & 511) + 512 * (Math.floor(y) & 511))] / 255
  }
  let strips = 360,
    layers = 43,
    points = [],
    colors = [],
    uvs = [],
    idx = []
  for (let j = 0; j <= layers; j++)
    for (let i = 0; i <= strips; i++) {
      let u = (i / strips) * Math.PI * 2,
        t = j / layers,
        r = 40 + 65 * t,
        x = r * Math.cos(u),
        z = r * Math.sin(u)
      let ridge = 1 - Math.abs(lookup(x * 3, z * 3) - 0.49) * 1.6
      let h =
        -7 +
        Math.min(1, t * 1.55) * (10 + ridge * 26 + lookup(x * 1.7, z * 1.7) * 21) +
        lookup(x * 8, z * 8) * 5
      points.push(x, h, z)
      uvs.push(i / strips, t)
      let k = i + j * (strips + 1)
      if (j && i) idx.push(k - strips - 2, k - strips - 1, k, k - strips - 2, k, k - 1)
      let tint = new T.Color(
        h > 31 + lookup(x * 9, z * 9) * 13 ? 0xd5dce0 : h > 16 ? 0x788894 : 0x485954,
      )
      tint.multiplyScalar(0.65 + ridge * 0.5)
      colors.push(tint.r, tint.g, tint.b)
    }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  let mt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  root.add(new T.Mesh(geo, mt))
  trees ??= [pine(16029), pine(462)]
  for (let tree of trees) {
    let m = new T.MeshBasicMaterial({ map: tree, alphaTest: 0.39, side: T.DoubleSide })
    let o = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, 216),
      dummy = new T.Object3D()
    for (let i = 0; i < 108; i++) {
      let x = (rng() > 0.5 ? 1 : -1) * (21.9 + rng() * 26),
        z = rng() * 88 - 44,
        h = 6 + rng() * 14
      dummy.position.set(x, h * 0.43, z)
      dummy.scale.set(0.55 * h, h, 1)
      let col = new T.Color().setScalar(0.5 + rng() * 0.84)
      for (let k = 0; k < 2; k++) {
        dummy.rotation.y = (k * Math.PI) / 2 + 0.45
        dummy.updateMatrix()
        o.setMatrixAt(i * 2 + k, dummy.matrix)
        o.setColorAt(i * 2 + k, col)
      }
    }
    root.add(o)
  }
}
export function atmosphere(s) {
  let sky = new T.Mesh(
    new T.SphereGeometry(142, 32, 16),
    new T.ShaderMaterial({
      uniforms: { tex: { value: noiseTexture() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
 varying vec3 p;uniform sampler2D tex;
 void main(){
 vec3 d=normalize(p);vec3 light=normalize(vec3(-28.,41.,-17.));
 float sun=max(dot(d,light),0.);
 vec2 st=d.xz/(.11+max(.001,d.y))*.23;
 float cloud=texture2D(tex,st).r*.65+texture2D(tex,st*2.6).r*.25+texture2D(tex,st*7.).r*.1;
 float density=smoothstep(.36,.57,cloud);
 float rim=texture2D(tex,st+vec2(.016,.005)).r;
 vec3 color=mix(vec3(.95,.89,.82),vec3(.18,.46,.64),smoothstep(.07,.86,d.y));
 vec3 lit=mix(vec3(.74,.77,.81),vec3(1.,.98,.91),smoothstep(-.18,.22,cloud-rim+.12));
 color=mix(color,lit,density*.86);
 color+=vec3(1.,.79,.49)*(.31*pow(sun,5.)+.48*pow(sun,65.)+1.2*pow(sun,1220.));
 gl_FragColor=vec4(color,1.);}`,
    }),
  )
  sky.renderOrder = 8
  sky.onBeforeRender = (r, s, c) => {
    sky.position.copy(c.position)
  }
  s.add(sky)
}
