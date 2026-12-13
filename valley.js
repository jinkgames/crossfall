import * as T from 'three'
import { mesh, group, box, rod, vec, bake } from './world.js'
import { seedGen } from './terrain.js'
import { noiseTexture } from './finish.js'

const tau = 2 * Math.PI
// An eroded volcanic rim seen through the gaps between the condensers.
// Give the leeward faces a thin snow cap with a broken lower edge.
function rim(scene, cheap, rand) {
  const columns = cheap ? 116 : 270,
    rows = cheap ? 7 : 12
  const pos = [],
    colors = [],
    index = []
  const slate = new T.Color(0x314450),
    stone = new T.Color(0x545058)
  const c = new T.Color()
  for (let j = 0; j < columns; j++) {
    const a = (tau * j) / columns
    const peak =
      19.4 +
      3.8 * Math.sin(3 * a) -
      6.72 * Math.sin(6 * a) +
      11.2 * Math.abs(Math.sin(a * 5 - 0.27)) +
      4 * Math.sin(a * 17) +
      rand() * 2.9
    const base = 53.26 + Math.sin(12 * a) * 5.8 + Math.cos(5 * a) * 5 + rand() * 5
    for (let i = 0; i <= rows; i++) {
      const k = i / rows,
        r = base + Math.pow(k, 1.63) * 36 + rand() * 2.2
      const h = k * (peak - 1 + rand() * 1.82) - 0.917
      const phi = a + 0.053 * k + 0.019 * (rand() - 0.5)
      pos.push(Math.cos(phi) * r, h, Math.sin(phi) * r)
      c.copy(slate)
        .lerp(stone, rand() * 0.3 + 0.7 * k)
        .multiplyScalar(0.32 + 0.65 * rand())
      colors.push(c.r, c.g, c.b)
      if (i < rows) {
        const l = (rows + 1) * j + i,
          v = (rows + 1) * ((j + 1) % columns) + i
        index.push(l, v, l + 1, l + 1, v, v + 1)
      }
    }
  }
  const terrain = new T.BufferGeometry()
  terrain.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  terrain.setIndex(index)
  terrain.computeVertexNormals()
  mesh(terrain, new T.MeshStandardMaterial(), scene, 0, 0, 0)
}
// One distant batch for the rocks and buildings. Dampen the contrast
// with distance, leaving the near machinery sharper than the skyline.
function weathered(world) {
  const horizon = world.children[0]
  horizon.material = new T.ShaderMaterial({
    uniforms: { pattern: { value: noiseTexture() } },
    vertexColors: true,
    vertexShader: `
      varying vec3 p, tint, facing;
      void main(){
        facing=normal;
        tint=color;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 p, tint, facing;
      uniform sampler2D pattern;
      void main(){
        vec3 n=normalize(facing),sun=normalize(vec3(-28.,37.,-17.));
        vec2 uv=vec2(p.x*.87-p.z*.73,p.y+.17*p.z+.04*p.x);
        float weather=texture2D(pattern,uv*.038).r;
        float rock=texture2D(pattern,uv*vec2(.14,.46)+weather*.186).r;
        vec3 base=tint;
        float radius=length(p.xz);
        if(radius>55.2){
          vec3 face=normalize(cross(dFdx(p),dFdy(p)));
          n=normalize(n+.62*face);
          float snow=smoothstep(33.3,34.4,p.y+6.3*n.y+11.32*(weather-.22)+8.863*(rock-.31));
          base=mix(tint,vec3(.63,.824,.937),snow*(.21+.79*smoothstep(.17,.62,n.y)));
          base*=.43+.77*rock+.6*weather;
        }else{
          float seam=abs(fract(p.y*.84)-.5);
          float band=smoothstep(.0,.069+fwidth(seam),seam);
          float runoff=texture2D(pattern,uv*vec2(.89,.017)).r;
          base*=.55+.24*runoff+.12*band+.22*weather+.23*rock;
        }
        float light=max(.0,dot(n,sun));
        base*=vec3(.537,.727,.944)+vec3(1.54,1.158,.811)*light;
        float d=distance(p,cameraPosition);
        float fog=.09+.673*smoothstep(11.,114.,d)-.101*smoothstep(11.,31.,p.y);
        vec3 haze=mix(vec3(.64,.793,.89),vec3(.36,.622,.753),smoothstep(7.,41.,p.y));
        gl_FragColor=vec4(mix(base,haze,fog),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}
// Every plume uses the same data texture as the surface weathering.
// Animate the lift, crosswind and erosion in one billboard batch.
function vapor(root, sources, caps, cheap) {
  const gust = { value: 0 },
    release = { value: 0 }
  const puffs = cheap ? 4 : 8
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { gust, release, noiseAtlas: { value: noiseTexture() } },
    vertexShader: `
     varying vec2 cell;
     varying vec3 motion;
     uniform float gust,release;
     void main() {
       float idx=float(gl_InstanceID);
       vec3 p=instanceMatrix[3].xyz;
       float r=instanceMatrix[0][0];
       float phase=fract(idx*.618034+gust*mix(.33,.13,step(1.5,r)));
       float charge=r<.6?max(0.,sign(p.x)*release):0.;
       r*=1.+1.19*charge;
       float t=phase*r;
       p.y+=t*3.58-r*.169;
       p.x+=t*(.73+phase*.88)+t*.27*sin(gust+idx);
       p.z+=t*.573*cos(gust*.81+idx);
       vec4 eye=modelViewMatrix*vec4(p,1.);
       float size=r*(1.46+2.19*phase);
       cell=uv*2.-1.;
       motion=vec3(idx*.19,phase,smoothstep(.46,2.2,-eye.z)*smoothstep(.0,.137,phase)*(1.-smoothstep(.294,1.,phase)));
       eye.xy+=cell*size*.61;
       gl_Position=projectionMatrix*eye;
     }`,
    fragmentShader: `
     uniform sampler2D noiseAtlas;
     varying vec2 cell;
     varying vec3 motion;
     void main(){
       vec2 p=cell*.412+motion.xx-vec2(.325,.98)*motion.y;
       vec4 n=texture2D(noiseAtlas,p);
       vec2 q=cell+.21*(n.zw-.5);
       float edge=texture2D(noiseAtlas,p*2.7+n.zw*.074).r;
       float vapor=1.-smoothstep(.018,.89,dot(q,q)+.58*(n.r-.5)+.28*(edge-.5));
       vec3 tint=mix(vec3(.762,.85,.978),vec3(2.34,2.014,1.645),n.r*.395+.626*smoothstep(-.62,.92,q.y));
       gl_FragColor=vec4(tint,vapor*motion.z*.504);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  })
  const group = new T.InstancedMesh(new T.PlaneGeometry(), material, puffs * sources.length)
  const matrix = new T.Matrix4()
  sources.forEach(([x, y, z, r], i) => {
    for (let j = 0; j < puffs; j++)
      group.setMatrixAt(i * puffs + j, matrix.makeScale(r, r, r).setPosition(x, y, z))
  })
  group.frustumCulled = false
  root.add(group)
  return (time) => {
    gust.value = time
    const cycle = (time + 7.09) / 9.45
    const beat = Math.floor(cycle)
    const t = (cycle - beat) * 9.45
    release.value = (beat % 2 ? 1 : -1) * (1 - Math.exp(-t * 7)) * Math.exp(-t * 1.74)
    for (const [cap, s] of caps) cap.rotation.z = -s * (0.172 + 0.967 * Math.max(0, s * release.value))
    root.userData.valve = beat
  }
}
export function valley(root, cheap, beacon) {
  const world = group(root)
  const rand = seedGen(9281)
  const vents = [],
    caps = []
  const steel = 0x425863,
    fog = 0xb8c7c8,
    red = 0xd45739
  function tower(x, z, h, r) {
    const n = cheap ? 20 : 36
    const profile = []
    for (let i = 0; i < 13; i++) {
      const a = i / 12
      profile.push(new T.Vector2((0.643 + 0.583 * (a - 0.707) ** 2) * r, h * (0.166 + 0.834 * a)))
    }
    const g = new T.LatheGeometry(profile, n)
    const colors = []

    const c = new T.Color()
    for (let j = 0; j <= n; j++) {
      const band = 0.691 + rand() * 0.36
      for (let i = 0; i < profile.length; i++) {
        c.set(0x9ba4a3).multiplyScalar(band * (0.89 + 0.14 * (i / 12)) * (0.91 + rand() * 0.139))
        colors.push(c.r, c.g, c.b)
      }
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    mesh(g, new T.MeshStandardMaterial(), world, x, 0, z)
    const drum = (base, y, w, start, c) => rod(world, vec(x, base, z), vec(x, y, z), w, c, start, n)
    drum(h - 0.329, h, r * 0.714, r * 0.714, fog)
    drum(h * 0.852, h * 0.915, r * 0.67, r * 0.681, red)
    drum(h * 0.806, h * 0.831, r * 0.657, r * 0.667, steel)
    drum(h * 0.359, h * 0.373, r * 0.792, r * 0.786, steel)
    drum(h * 0.699, h * 0.712, r * 0.65, r * 0.65, fog)
    drum(h + 0.003, h + 0.041, r * 0.657, r * 0.657, steel)
    drum(0.136 * h, 0.179 * h, r * 0.964, r * 0.952, steel)
    drum(0.049 * h, 0.169 * h, r * 0.827, r * 0.827, 0x273642)
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14
      const point = (phi, y, w) => vec(x + Math.cos(phi) * w * r, y * h, z + Math.sin(phi) * w * r)
      for (const k of [-1, 1])
        rod(world, point(a, 0.02, 1.02), point(a + k * 0.23, 0.155, 0.934), 0.144, fog, 0.155, 5)
      if (j % 2 === 0) {
        const p = point(a, 1.005, 0.687)
        beacon(p.x, p.y, p.z, 0.157, 0.158, 0.169, 0xff4421, 1.653)
      }
    }
    vents.push([x, h + 0.212, z, r * 0.727])
  }
  rim(world, cheap, rand)
  for (const s of [-1, 1]) {
    tower(22.63 * s, 41.8 * s, 24.7, 7.534)
    tower(-17.44 * s, 39.33 * s, 18.73, 5.452)
    for (const t of [-1, 1]) {
      const x = 30.77 * s
      for (let j = 0; j < 4; j++) {
        const z = t * (9 + j * 4.16),
          h = 9.375 + 7.35 * Math.sin(j * 0.79)
        box(world, x, h / 2, z, 5.478, h, 4.12, 0x6d8998)
        box(world, x, h, z, 5.652, 0.468, 4.336, steel)
        const face = x - s * 2.86
        for (const u of [-1, 1]) {
          box(world, face, h - 0.607, z + u * 1.83, 0.203, 2.47, 0.145, steel)
          box(world, face, h - 3.851, z + u * 0.879, 0.071, 7.36, 0.127, 0x162f3b)
          box(world, x + s * u * 2.399, h + 0.628, z, 0.109, 0.927, 4.083, steel)
          box(world, x + s * u * 2.399, h + 1.081, z, 0.131, 0.102, 4.17, 0xf6a31d)
        }
        if (j === 2) {
          box(world, x, h + 1.318, z, 3.122, 2.163, 2.853, 0x2a434f)
          for (let k = 0; k < 5; k++)
            box(world, x - s * 1.568, h + 0.867 + k * 0.262, z, 0.291, 0.088, 2.595, fog)
          const dx = x - s * 0.843
          box(world, dx, h + 3.891, z, 0.106, 3.45, 0.14, 0x1a3542)
          for (let i = 0; i < 3; i++)
            box(world, dx, h + 3.98 + i * 0.73, z, 0.091, 0.074, 1.823 - 0.392 * i, steel)
        }
        for (let k = 0; k < 3; k++) {
          box(world, face, h - 2.25 - k * 2.593, z, 0.348, 0.153, 3.936, 0x1e323e)
          box(
            world,
            x - s * 2.75,
            h - 1.682 - k * 2.593,
            z,
            0.064,
            1.063,
            3.597,
            k === j ? 0xe8a845 : 0x112735,
          )
        }
      }
      const z = 13.95 * t
      rod(world, vec(x, 8, z), vec(x, 19, z), 1.417, steel, 1.079, 14)
      for (let i = 0; i < 6; i++)
        rod(
          world,
          vec(x, 19 + i, z),
          vec(x, 20 + i, z),
          1.104 - i * 0.052,
          i % 2 ? red : fog,
          1.052 - i * 0.052,
          12,
        )
      for (const y of [17.93, 23.97]) {
        rod(world, vec(x, y, z), vec(x, y + 0.169, z), 1.589, steel, 1.589, 16)
        for (let j = 0; j < 9; j++) {
          const phi = (j * tau) / 9
          box(
            world,
            x + 1.441 * Math.sin(phi),
            y + 0.53,
            z + 1.441 * Math.cos(phi),
            0.071,
            0.8,
            0.071,
            steel,
          )
        }
        rod(world, vec(x, y + 0.897, z), vec(x, y + 0.988, z), 1.483, steel, 1.483, 16, true)
      }
      beacon(x, 25.07, z, 0.33, 0.29, 0.33, 0xff3a1c, 2.216)
      vents.push([x, 24.93, z, 0.968])
    }
    // Close vents exhaust above the service lane, clear of the players.
    const x = s * 19.251,
      z = s * 7.161
    for (const [y, h, r, c] of [
      [3.06, 4.087, 0.41, steel],
      [4.087, 4.23, 0.49, red],
      [4.23, 4.32, 0.439, fog],
    ])
      rod(world, vec(x, y, z), vec(x, h, z), r, c, r, 10)
    const hinge = group(root)
    const cap = new T.CylinderGeometry(0.418, 0.418, 0.08, 14)
    const lid = mesh(cap, new T.MeshStandardMaterial({ color: 0xff9721 }), hinge, -s * 0.421, 0.039, 0)
    lid.receiveShadow = true
    hinge.position.set(x + s * 0.421, 4.32, z)
    caps.push([hinge, s])
    vents.push([x, 4.277, z, 0.466])
  }
  bake(world, false)
  weathered(world)
  return vapor(root, vents, caps, cheap)
}
