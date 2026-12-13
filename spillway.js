import * as T from 'three'
import { noiseTexture } from './finish.js'
import { foliage } from './flora.js'

// Grass grows out of seams along the perimeter, clear of the open lanes.
function reeds(root, rand, cheap) {
  const { vertex, face, build } = foliage(root)
  const base = new T.Color(0x493b22)
  const straw = new T.Color()
  for (let j = 0; j < (cheap ? 156 : 315); j++) {
    const side = j % 2 ? 1 : -1
    const depth = rand() ** 2
    const x = j % 4 < 2 ? side * (20.48 - depth) : rand() * 41 - 20.5
    const z = j % 4 < 2 ? rand() * 55 - 27.5 : side * (27.46 - depth)
    const h = (0.19 + rand() * 0.38) * (1 - depth * 0.52)
    for (let b = 0; b < 13; b++) {
      const a = b * 2.41,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const size = h * (0.26 + 0.88 * rand())
      const reach = size * (0.25 + rand() * 0.74)
      const u = x + dx * 0.15 * rand(),
        v = z + dz * 0.15 * rand()
      straw.set(b % 3 ? 0x8d853a : 0xc9954c).multiplyScalar(0.57 + rand() * 0.87)
      const start = vertex([u, 0, v], base, 0)
      const mid = vertex(
        [u + reach * dx * 0.29, size * 0.67, v + reach * dz * 0.29],
        straw,
        0.024 * size,
      )
      const next = vertex([u + dz * 0.028, 0, v - dx * 0.028], base, 0)
      const end = vertex([u + dx * reach, size, v + dz * reach], straw, 0.18 * size)
      face(start, mid, next)
      face(mid, end, next)
    }
  }
  return build()
}

export function spillway({ root, trim, pipe, rand, cheap }) {
  const grass = reeds(root, rand, cheap)
  const gates = []
  for (const s of [-1, 1]) {
    for (const x of [-21, 0, 21]) {
      for (let j = -2; j <= 2; j++)
        trim(x + j * 0.875, 19.42, s * 38.805, 0.79, 0.88, 0.084, j % 2 ? 0x355362 : 0x47707b)
      trim(x, 18.78, s * 38.87, 4.82, 0.19, 0.39, 0x383f43)
      trim(x, 16.95, s * 38.935, 5.02, 0.32, 0.15, 0xc3762e)
      pipe([x - 1.72, 21, s * 41], [x - 1.72, 23.2, s * 41], 0.052, 0x30363c)
      trim(x - 1.72, 23.21, s * 41, 0.16, 0.17, 0.16, 0xd5401b)
    }
    for (const x of [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5]) {
      const active = Math.abs(x) !== 10.5
      trim(x, 13.04, 39.11 * s, 4.95, 2.31, 0.21, active ? 0x11242a : 0x33424a)
      trim(x, 14.28, 39.05 * s, 5.14, 0.21, 0.45, 0xc48029)
      if (active) gates.push(new T.Vector3(x, 13.47, 38.955 * s))
      else for (let j = 0; j < 5; j++) trim(x, 12.12 + 0.39 * j, 38.94 * s, 4.87, 0.066, 0.17, 0x667173)
    }
  }
  const clock = { value: 0 }
  const uniforms = { clock, noiseAtlas: { value: noiseTexture() } }
  // Each row represents a time of flight. Gravity increases the distance
  // between rows as the sheet arcs away from the wall.
  const water = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, cheap ? 8 : 18, cheap ? 12 : 22),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
        uniform float clock;
        varying vec3 stream;
        varying float mist;
        void main(){
          float age=uv.y;
          float id=float(gl_InstanceID);
          float t=age*1.61-clock;
          float edge=uv.x-.5;
          float curl=.26*sin(edge*31.+t*5.+id)+.21*sin(edge*17.-t*9.);
          vec3 p=vec3(edge*(4.58+age*(.47+curl)), -age*(1.2+12.8*age), -age*(5.9+curl));
          vec4 pt=instanceMatrix*vec4(p,1.);
          stream=vec3(uv,id*.31);
          mist=smoothstep(13.,88.,length(pt.xyz-cameraPosition));
          gl_Position=projectionMatrix*viewMatrix*pt;
        }`,
      fragmentShader: `
        uniform sampler2D noiseAtlas;
        uniform float clock;
        varying vec3 stream;
        varying float mist;
        void main(){
          float age=stream.y, t=age*1.61-clock;
          vec2 uv=vec2(stream.x+stream.z,t);
          vec4 wide=texture2D(noiseAtlas,uv*vec2(.203,.152));
          vec2 swell=uv+vec2(wide.b-.5,wide.r-.5)*(.018+.041*age);
          vec4 fine=texture2D(noiseAtlas,swell*vec2(.845,.31));
          vec4 thread=texture2D(noiseAtlas,swell*vec2(1.43,.12));
          float edge=abs(stream.x-.5)*2.;
          float streak=wide.r*.37+fine.r*.41+.22*thread.r;
          float froth=smoothstep(.41,.67,streak+.23*age+.07*edge-.16);
          if(edge>.986-age*.45*(1.-fine.r))discard;
          vec3 body=mix(vec3(.014,.061,.074),vec3(.094,.259,.27),smoothstep(.34,.64,streak));
          vec3 foam=mix(vec3(.18,.32,.36),vec3(.92,1.01,1.04),smoothstep(.36,.71,fine.r+age*.09));
          vec3 water=mix(body,foam,froth);
          water*=.41+.59*smoothstep(0.,.088,age);
          water*=.69+.61*smoothstep(.21,.82,thread.r);
          water=mix(water,vec3(.51,.62,.71),mist*.69);
          gl_FragColor=vec4(water,1.);
          #include <colorspace_fragment>
        }`,
    }),
    gates.length,
  )
  const m = new T.Matrix4()
  gates.forEach((gate, i) =>
    water.setMatrixAt(i, m.makeRotationY(gate.z > 0 ? 0 : Math.PI).setPosition(gate)),
  )
  water.frustumCulled = false
  root.add(water)
  // Spray rises from the foot of each fall. Use soft, noise-eroded
  // billboards in the channel, always behind the playable perimeter.
  if (!cheap) {
    const spray = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `
        uniform float clock;
        varying vec4 plume;
        void main(){
          float id=float(gl_InstanceID);
          float k=fract(.61803*id), b=fract(.4792*id);
          float age=fract(clock*(.21+.19*b)+id*.31875);
          vec3 p=instanceMatrix[3].xyz;
          p.x+=k*6.-3.+age*1.9;
          p.y+=age*(5.3+4.*k);
          p.z+=b*2.-1.;
          vec4 center=viewMatrix*vec4(p,1.);
          center.xy+=position.xy*(3.4+age*4.1);
          plume=vec4(uv-.5,age,k);
          gl_Position=projectionMatrix*center;
        }`,
        fragmentShader: `
        uniform sampler2D noiseAtlas;
        varying vec4 plume;
        void main(){
          vec2 uv=plume.xy;
          vec4 noise=texture2D(noiseAtlas,uv*.32+plume.w-plume.z*vec2(.024,.083));
          float alpha=(1.-smoothstep(.08,.46,length(uv)+(noise.r-.5)*.36));
          alpha*=.32*(1.-smoothstep(.26,.98,plume.z));
          gl_FragColor=vec4(vec3(.71,.86,.92)*(.79+.38*noise.r),alpha);
          #include <colorspace_fragment>
        }`,
      }),
      gates.length * 14,
    )
    for (let j = 0; j < spray.count; j++) {
      const gate = gates[j % gates.length]
      spray.setMatrixAt(j, m.makeTranslation(gate.x, 1.7, Math.sign(gate.z) * 33.4))
    }
    spray.frustumCulled = false
    root.add(spray)
  }
  return (t) => {
    clock.value = t
    grass(t)
  }
}
