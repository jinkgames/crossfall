import * as T from 'three'
import { mesh, bake, group, vec, rod } from './world.js'
import { noiseTexture } from './finish.js'

const tau = Math.PI * 2
const gold = 0xd5994f,
  dark = 0x1b3d44,
  bronze = 0x774021

// A painted glass globe turned by the ceiling motor. Sample in object
// space across the seam and around the poles. Only the map turns. The
// reflected clerestory and the bands of light stay in the building.
function atlas(root, y, cheap) {
  const material = new T.ShaderMaterial({
    uniforms: { paper: { value: noiseTexture() } },
    vertexShader: `
      varying vec3 n,p,sphere;
      void main(){
        sphere=normal;
        n=mat3(modelMatrix)*normal;
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D paper;
      varying vec3 n,p,sphere;
      const float pi=3.14159265;
      float grid(float x){
        float w=min(.18,fwidth(x));
        return 1.-smoothstep(.0,.021+w,abs(fract(x+.5)-.5));
      }
      void main(){
        vec3 s=normalize(sphere),N=normalize(n);
        vec3 V=normalize(cameraPosition-p);
        vec3 R=reflect(-V,N);
        vec3 w=pow(abs(s),vec3(3.));
        w/=w.x+w.y+w.z;
        float land=dot(w,vec3(
          texture2D(paper,s.zy*.248+.47).r,
          texture2D(paper,s.zx*.272+.28).r,
          texture2D(paper,s.yx*.268+.718).r));
        float shore=smoothstep(.54,.589,land);
        float coast=1.-smoothstep(.0,.042,abs(land-.564));
        float lng=atan(s.z,s.x)/pi;
        float lat=asin(clamp(s.y,-1.,1.))/pi;
        float rule=max(grid(lng*12.),grid(lat*12.));
        vec3 ocean=mix(vec3(.006,.052,.085),vec3(.024,.276,.328),land);
        vec3 ink=mix(ocean,vec3(.989,.569,.168)*(.156+1.38*land),shore);
        ink+=vec3(.92,.526,.164)*coast+vec3(.86,.721,.423)*rule*.268;
        ink*=.61+.49*clamp(dot(N,normalize(vec3(-.72,.8,.786))),0.,1.);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float glint=pow(max(0.,dot(R,normalize(vec3(-.331,.856,.439)))),41.);
        float windows=smoothstep(.048,.156,R.y)*(1.-smoothstep(.41,.5,R.y))*smoothstep(.27,.396,abs(R.x));
        float frame=abs(fract(R.z*5.1/max(abs(R.x),.08))-.5);
        ink+=vec3(.52,.914,1.31)*(windows*(1.-smoothstep(.371,.411,frame))*(.029+.142*fresnel)+fresnel*.76);
        ink+=vec3(1.,.836,.524)*(2.116*glint+.36*smoothstep(.849,.914,R.y));
        gl_FragColor=vec4(ink,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const earth = mesh(
    new T.SphereGeometry(2.487, cheap ? 40 : 64, cheap ? 20 : 40),
    material,
    root,
    0,
    y,
    0,
  )
  earth.castShadow = true
  return earth
}

// The birds are folded from four colours of paper. Bake the whole mobile
// once about its spindle so suspension threads move with the birds.
function mobile(root) {
  const wheel = group(root)
  const rodTo = (a, b, r) => rod(wheel, vec(...a), vec(...b), r, gold, r, 5, true)
  const positions = [],
    colors = []
  const folds = (o, a, b, c, tint) => {
    const shade = new T.Color(tint)
    for (const p of [a, b, c]) {
      positions.push(
        ...vec(...p)
          .applyMatrix4(o.matrix)
          .toArray(),
      )
      colors.push(shade.r, shade.g, shade.b)
    }
  }
  for (let i = 0; i < 6; i++) {
    const t = (tau * i) / 6,
      dx = Math.cos(t),
      dz = Math.sin(t)
    const x = 4.635 * dx,
      z = 4.635 * dz
    const y = [8.54, 7.493, 9.695, 10.071, 7.393, 8.693][i]
    rodTo([0, 12.782, 0], [x, 11.871, z], 0.034)
    rodTo([x, 11.871, z], [x, y, z], 0.018)
    const o = new T.Object3D()
    o.position.set(x, y, z)
    o.rotation.set(i % 2 ? 0.263 : -0.148, -Math.PI / 2 - t, 0.067 * Math.sin(i * 2), 'YXZ')
    o.scale.setScalar(i % 2 ? 0.819 : 1.121)
    o.updateMatrix()
    const [paper, crease, amber, rim] =
      i === 1 || i === 4
        ? [0xea5f24, 0x9e2e1a, 0xffc85c, 0xff8133]
        : [0xf6e9bd, 0xce9147, 0xffce72, 0xfffacd]
    const chest = [0.414, 0.03, 0],
      hind = [-0.39, 0.08, 0],
      spine = [-0.096, 0.322, 0],
      belly = [0.009, -0.227, 0]
    const neck = [0.638, 0.769, 0],
      bill = [1.063, 0.459, 0],
      tail = [-1.187, 0.517, 0]
    for (const s of [-1, 1]) {
      const gum = [0.694, 0.639, s * 0.045],
        a = [0.298, 0.091, 0.131 * s],
        b = [-0.217, 0.046, 0.167 * s]
      const shoulder = [-0.167, 0.099, 0.373 * s],
        ridge = [-0.305, 0.283, 0.687 * s],
        tip = [-0.132, 0.614, 1.347 * s]
      folds(o, a, b, spine, paper)
      folds(o, a, b, belly, crease)
      folds(o, belly, a, chest, amber)
      folds(o, a, chest, spine, rim)
      folds(o, b, belly, hind, amber)
      folds(o, b, hind, spine, paper)
      folds(o, chest, a, neck, crease)
      folds(o, chest, neck, gum, paper)
      folds(o, neck, gum, bill, amber)
      folds(o, b, hind, tail, crease)
      folds(o, spine, b, tail, rim)
      folds(o, a, b, shoulder, amber)
      folds(o, a, shoulder, tip, paper)
      folds(o, b, shoulder, ridge, crease)
      folds(o, shoulder, ridge, tip, rim)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  mesh(geo, new T.MeshStandardMaterial(), wheel, 0, 0, 0)
  const m = bake(wheel, false).children[0].material
  m.side = T.DoubleSide
  m.roughness = 0.52
  m.emissive.setRGB(0.069, 0.026, 0.004)
  return wheel
}

export function armillary({ root, solid, cheap, pipe, lamp }) {
  const y = 8.585
  const dial = atlas(root, y, cheap)
  const metal = new T.MeshStandardMaterial({ color: gold })
  const rim = (r, t, tilt, spin, turn = 0) => {
    const o = mesh(new T.TorusGeometry(r, t, cheap ? 5 : 8, cheap ? 45 : 72), metal, solid, 0, y, 0)
    o.rotation.set(tilt, turn, spin, 'ZXY')
  }
  rim(2.686, 0.084, 0, 0)
  rim(2.906, 0.046, 0.314, 0, 1.135)
  rim(2.749, 0.055, Math.PI * 0.5, 0)
  rim(2.841, 0.074, Math.PI * 0.5, 0.398)
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48,
      s = Math.sin(a),
      c = Math.cos(a)
    const end = j % 4 ? 0.055 : 0.114
    const at = (r) => [c * r, y + s * r, 0]
    pipe(at(2.571 - end * 0.41), at(2.664 + end), 0.027, gold, 0.03, 5, true)
    if (j % 4 === 0) lamp(2.7 * c, y + 2.7 * s, 0, 0.169, 0.154, 0.161, 0xffcc75, 0.637)
  }
  pipe([0, 11.155, 0], [0, 14.089, 0], 0.118, bronze, 0.168, 10)
  for (const [a, h, r, col] of [
    [11.28, 0.197, 0.481, dark],
    [11.45, 0.105, 0.475, gold],
    [11.527, 0.346, 0.372, bronze],
    [11.847, 0.154, 0.356, gold],
    [13.66, 0.224, 0.586, gold],
    [5.713, 0.218, 0.39, gold],
    [5.501, 0.222, 0.293, bronze],
  ]) {
    pipe([0, a, 0], [0, a + h, 0], r, col, r, 16)
  }
  lamp(0, 5.469, 0, 0.342, 0.081, 0.342, 0xffce7b, 1.813)
  const birds = mobile(root)
  return (t) => {
    dial.rotation.set(0.233, 0.36 + 0.061 * t, -0.212, 'ZXY')
    birds.rotation.y = 0.136 - 0.145 * t
  }
}
