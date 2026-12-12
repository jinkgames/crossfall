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
export function landscape(root, density = 108) {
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
    let o = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, density * 2),
      dummy = new T.Object3D()
    for (let i = 0; i < density; i++) {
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
  // Sample a preintegrated cloud volume. Cancelling camera translation keeps
  // the horizon at infinity even on a rapid jump or change of spectator.
  const district = (s.userData.district = { value: 0 }),
    ready = { value: 0 },
    drift = { value: 0 }
  const map = new T.TextureLoader().load('data:image/jpeg;base64,@sky', () => {
    ready.value = 1
    s.userData.onSkyReady?.()
  })
  map.wrapS = T.RepeatWrapping
  map.minFilter = T.LinearFilter
  map.generateMipmaps = false
  const sky = new T.Mesh(
    new T.SphereGeometry(110, 36, 18),
    new T.ShaderMaterial({
      uniforms: { district, clouds: { value: map }, ready, drift },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
       varying vec3 ray;
       void main(){
         ray=position;
         vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
         gl_Position=clip.xyww;
       }`,
      fragmentShader: `
       varying vec3 ray;
       uniform sampler2D clouds;
       uniform float ready;
       uniform float drift;uniform float district;
       void main(){
         vec3 d=normalize(ray);
         vec2 uv=vec2(.5+atan(d.x,-d.z)*.159154943,asin(clamp(d.y,0.,1.))*.636619772);
         if(district==2.){
           uv.x+=.17074;
           uv.y+=.183*smoothstep(0.,.355,uv.y)*(1.-smoothstep(.355,1.,uv.y));
         }
         uv.x+=drift*smoothstep(0.,.18,d.y);
         vec3 fallback=mix(vec3(.87,.91,.94),vec3(.18,.39,.63),smoothstep(.0,.77,d.y));
         vec3 rgb=mix(fallback,texture2D(clouds,uv).rgb,ready);
         vec3 dir=district==2.?vec3(-36.,26.,21.):vec3(-28.,37.,-17.);
         float sun=clamp(dot(d,normalize(dir)),0.,1.);
         rgb+=vec3(.115,.079,.023)*pow(sun,28.);

         if(district==3.){
           float a=dot(rgb,vec3(.25,.6,.15));
           rgb=vec3(.045,.086,.159)+vec3(.36,.395,.48)*pow(a,3.);
           rgb+=vec3(.21,.116,.049)*exp(-d.y*6.);
         }else if(district==4.){
           rgb=pow(rgb,vec3(1.54,1.,.81));
         }else if(district==2.){
           rgb+=vec3(.17,.071,.008)*exp(-d.y*3.2);
         }
         vec3 light=pow(max(rgb,vec3(.0)),vec3(2.2));
         float thin=smoothstep(.56,1.06,rgb.r);
         if(district!=3.){
           light+=vec3(1.,.805,.41)*(.29*pow(sun,52.)+.65*pow(sun,833.)+6.8*smoothstep(.99975,.999962,sun))*(.34+.66*thin);
         }else{
           vec3 moon=normalize(vec3(.52,.44,-.78));
           float phase=clamp(dot(d,moon),.0,1.);
           light+=vec3(.44,.66,.93)*(.074*pow(phase,51.)+.15*pow(phase,410.)+1.38*smoothstep(.99947,.99966,phase));
         }
         gl_FragColor=vec4(light,1.);
         #include <colorspace_fragment>
       }`,
    }),
  )
  s.userData.skyDrift = drift
  sky.frustumCulled = false
  sky.renderOrder = 8
  s.add(sky)
}
