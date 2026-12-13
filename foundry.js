import * as T from 'three'
import { lightBatches } from './districts.js'

// Paint in floor coordinates so each loading bay, stair and drain can be
// lined up with its geometry. One texture also carries contact shadows.
export function markings(a, rand) {
  const yellow = '#ecab35de',
    chalk = '#eee6cbce'
  a.save()
  for (let end of [1, -1]) {
    // Forklift lane between the staging stacks.
    a.fillStyle = yellow
    for (const x of [-2.6, 3.7]) {
      a.fillRect(x, 14.2, 0.11, 11.8)
      a.fillRect(x < 0 ? x - 6 : x, 18.35, 6, 0.09)
    }
    a.fillRect(-2.6, 23.5, 6.4, 0.13)
    a.fillRect(-2.6, 23.83, 6.4, 0.066)
    a.fillStyle = chalk
    for (let x = -18; x <= 18; x += 3) a.fillRect(x, 24.9, 1.67, 0.083)
    for (let z = 1; z < 24; z += 2.5) a.fillRect(14.67, z, 0.12, 1.42)
    for (let j = 0; j < 3; j++) {
      a.beginPath()
      a.moveTo(1.66, 18.25 + j * 0.46)
      a.lineTo(2.29, 17.95 + j * 0.46)
      a.lineTo(2.92, 18.25 + j * 0.46)
      a.lineWidth = 0.131
      a.strokeStyle = yellow
      a.stroke()
    }
    a.save()
    a.translate(-1.08, 21.27)
    a.scale(0.01, 0.01)
    a.font = '900 116px Arial'
    a.textAlign = 'center'
    a.fillText(end > 0 ? 'A 01' : 'B 02', 0, 0, 222)
    a.restore()
    // Slotted drains catch the light along the edge of the aisles.
    for (const x of [-9.97, 9.97]) {
      a.fillStyle = '#28281ff2'
      a.fillRect(x - 0.136, 1.64, 0.273, 23.25)
      a.fillStyle = '#aea693b3'
      for (let i = 0; i < 173; i++) a.fillRect(x - 0.121, 1.67 + i * 0.134, 0.239, 0.048)
      a.fillRect(x - 0.137, 1.64, 0.039, 23.25)
    }
    for (const x of [-8, 8]) {
      a.save()
      a.translate(x, 8.05)
      a.beginPath()
      a.rect(-1.55, 0, 3.1, 0.49)
      a.clip()
      a.fillStyle = '#241f1ce3'
      a.fillRect(-1.55, 0, 3.1, 0.49)
      a.transform(1, 0, -0.7, 1, 0, 0)
      a.fillStyle = yellow
      for (let i = -4; i <= 5; i++) a.fillRect(0.44 * i, 0, 0.23, 0.5)
      a.restore()
    }
    a.rotate(Math.PI)
  }
  a.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 3600; i++) {
    a.fillStyle = i % 3 ? '#0006' : '#000a'
    a.fillRect(rand() * 30 - 15, rand() * 50 - 25, 0.047 + rand() * 0.13, 0.03 + rand() * 0.14)
  }
  a.restore()
}

// The exhaust rotors share one mesh. Frames, guards and hubs are part of
// the static wall batch. Leave the motor positions available for the mix.
function exhaust(root, pipe, trim, steel, ink) {
  const centers = []
  root.userData.vents = centers
  for (const end of [-1, 1])
    for (const x of [-8.1, 8.1]) {
      const y = 6.35
      const disk = (d, r, c) => pipe([x, y, end * (d + 0.08)], [x, y, end * d], r, c, r, 32)
      disk(27.39, 2.06, steel)
      disk(27.34, 1.94, 0x131c20)
      disk(27.04, 0.34, steel)
      disk(26.97, 0.18, 0xca762b)
      centers.push(new T.Vector3(x, y, 27.2 * end))
      for (let j = -3; j <= 3; j++) {
        const offset = j * 0.52
        const span = 2 * Math.sqrt(3.94 - offset * offset)
        trim(x + offset, y, end * 27.08, 0.047, span, 0.056, ink)
        trim(x, y + offset, end * 27.07, span, 0.051, 0.061, ink)
      }
    }
  const g = new T.BufferGeometry(),
    xyz = [],
    tri = []
  for (let i = 0; i < 7; i++) {
    const n = xyz.length / 3
    for (let step = 0; step <= 4; step++) {
      const k = step / 4,
        r = 0.25 + 1.6 * k
      for (const s of [-1, 1]) {
        const turn = (i * Math.PI * 2) / 7 + k * k * 0.47 + s * (0.32 - k * 0.19)
        xyz.push(r * Math.cos(turn), r * Math.sin(turn), s * (0.09 - k * 0.051))
      }
      const a = n + step * 2
      if (step) tri.push(a - 2, a - 1, a, a, a - 1, a + 1)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  const blades = new T.InstancedMesh(
    g,
    new T.MeshStandardMaterial({
      color: 0x76878f,
      metalness: 0.49,
      roughness: 0.49,
      side: T.DoubleSide,
    }),
    centers.length,
  )
  blades.receiveShadow = true
  root.add(blades)
  const turn = new T.Matrix4()
  return (t) => {
    centers.forEach((center, i) =>
      blades.setMatrixAt(i, turn.makeRotationZ(t * (1.36 + 0.14 * i) + i).setPosition(center)),
    )
    blades.instanceMatrix.needsUpdate = true
  }
}

export function workshop({ root, cheap, pipe, trim, rand, steel, ink, orange }) {
  // Warm workshop lamps, glass window muntins, scattered motes in the skylights.
  const bulbs = new T.InstancedMesh(
    new T.CylinderGeometry(0.31, 0.31, 0.06, 12),
    new T.MeshBasicMaterial({ color: 0xffefc1 }),
    10,
  )
  const glass = [],
    glow = []
  const spin = exhaust(root, pipe, trim, steel, ink)
  let index = 0
  for (let x of [-5.5, -2.75, 0, 2.75, 5.5]) {
    trim(x, 10.83, 0, 0.105, 0.21, 55, steel)
    trim(x, 10.94, 0, 0.22, 0.053, 55, ink)
  }
  for (let z = -27; z <= 27; z += 3) trim(0, 10.73, z, 11, 0.14, 0.129, ink)
  for (let s of [-1, 1]) {
    // Seal the eaves above the loading doors.
    trim(0, 10.87, 27.23 * s, 41, 0.34, 1.02, ink)
    for (const bay of [-3, 3]) {
      trim(bay, 1.91, 27.41 * s, 5.64, 3.82, 0.08, steel)
      for (let i = 1; i < 18; i++) trim(bay, i * 0.215, 27.35 * s, 5.64, 0.026, 0.041, ink)
      trim(bay, 3.94, 27.34 * s, 5.73, 0.31, 0.21, ink)
      for (const j of [-1, 1]) {
        trim(bay + 2.56 * j, 0.55, 27.28 * s, 0.18, 1.1, 0.16, orange)
        glass.push([bay + 2.38 * j, 3.94, 27.22 * s, 0.28, 0.081, 0.047, 0xf8a038])
      }
    }
    for (let z = -24; z <= 24; z += 12) {
      const x = s * 12
      pipe([x, 10, z], [x, 7.3, z], 0.025, ink)
      pipe([x, 7.4, z], [x, 7, z], 0.148, steel, 0.447)
      bulbs.setMatrixAt(index++, new T.Matrix4().makeTranslation(x, 6.98, z))
      glow.push([x, 6.88, z, 0x9f6c31, 3.6])
      trim(s * 20, 4.25, z, 0.73, 0.35, 0.67, orange)
    }
    for (let z = -24; z <= 24; z += 3) {
      glass.push([s * 20.39, 9, z, 0.15, 2.21, 2.78, z % 4 ? 0x627887 : 0x6b8292])
      for (let k of [-0.88, 0, 0.88]) trim(s * 20.3, 9, z + k, 0.082, 2.22, 0.064, ink)
      trim(s * 20.3, 7.82, z, 0.41, 0.128, 3, ink)
    }
  }
  root.add(bulbs)
  lightBatches(root, glass, glow)
  const dust = new T.BufferGeometry(),
    points = []
  for (let j = 0; j < (cheap ? 130 : 460); j++) {
    const y = 0.15 + 10.37 * rand()
    points.push((10.8 - y) * 0.757 + rand() * 8 - 4, y, rand() * 51 - 25.5)
  }
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const clock = { value: 0 }
  const specks = new T.Points(
    dust,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { clock },
      vertexShader: `
        uniform float clock;
        varying float glow;
        void main(){
          float id=float(gl_VertexID);
          float t=id+clock*(.45+.47*fract(.713*id));
          vec3 p=position+vec3(.36*sin(.81*t),.17*cos(t*1.27),.28*sin(t*1.53));
          vec2 roof=p.xz-(10.8-p.y)*vec2(.757,.459);
          float pane=abs(mod(roof.x+1.375,2.75)-1.375);
          float bay=abs(mod(roof.y+1.5,3.)-1.5);
          vec4 eye=modelViewMatrix*vec4(p,1.);
          glow=smoothstep(.052,.16,pane)*smoothstep(.09,.27,bay)*smoothstep(.7,2.,-eye.z);
          glow*=.41+.33*sin(1.78*t);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp((16.+12.*fract(.229*id))/max(1.,-eye.z),1.,5.);
        }`,
      fragmentShader: `
        varying float glow;
        void main(){
          vec2 q=gl_PointCoord-.5;
          gl_FragColor=vec4(1.,.79,.5,glow*(1.-smoothstep(.015,.23,dot(q,q))));
        }`,
    }),
  )
  root.add(specks)
  return (t) => {
    clock.value = t
    spin(t)
  }
}
