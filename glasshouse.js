import * as T from 'three'
import { mesh } from './world.js'
import { noiseTexture } from './finish.js'

// Sheets of reclaimed roof glass. Reflections move as you walk below the
// panes. The arch is open over the tree and some lower panes are missing.
export function glasshouse(root, solid, trim, pipe, plants, rand, cheap) {
  const iron = 0x1e4846,
    enamel = 0x458978,
    gilt = 0xd49534,
    cream = 0xfde6aa
  const hands = []
  const pos = [],
    normals = [],
    coords = []
  const sheet = (a, b, c, d) => {
    const l = new T.Vector3(...a)
    const n = new T.Vector3(...b)
      .sub(l)
      .cross(new T.Vector3(...c).sub(l))
      .normalize()
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p)
      normals.push(n.x, n.y, n.z)
    }
    coords.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
  }
  const hull = (step, z, r = 1) => {
    const a = ((step - 8) * Math.PI) / 16
    return [7.669 * Math.sin(a) * r, 6.12 + 5.49 * Math.cos(a) * r, z]
  }
  const arch = (z, s) => {
    const front = z + s * 0.151
    for (let i = 0; i < 16; i++) {
      const left = hull(i, z),
        right = hull(i + 1, z)
      pipe(left, right, 0.123, iron, 0.123, 6)
      pipe(hull(i, z, 0.913), hull(i + 1, z, 0.913), 0.049, enamel, 0.049, 5)
      pipe(left, hull(i + 1, z, 0.913), 0.068, gilt, 0.063, 5)
      if (i % 2 === 0) pipe([0, 6.184, front], hull(i, front), 0.064, iron, 0.09, 5)
      if (i < 2 || i >= 14) continue
      const q = hull(i, z, 0.927),
        v = hull(i + 1, z, 0.927)
      sheet(q, v, [v[0], 6.254, z], [q[0], 6.254, z])
    }
    trim(0, 6.141, z, 15.67, 0.251, 0.351, iron)
    trim(0, 5.923, z, 15.77, 0.111, 0.281, gilt)
    // The clock is readable on both approaches and from inside.
    pipe([0, 6.647, z - s * 0.265], [0, 6.647, z + s * 0.265], 1.636, iron, 1.636, cheap ? 24 : 48)
    for (const side of [-1, 1]) {
      const depth = z + 0.312 * side
      mesh(
        new T.TorusGeometry(1.559, 0.11, cheap ? 5 : 7, cheap ? 24 : 48),
        new T.MeshStandardMaterial({ color: gilt }),
        solid,
        0,
        6.647,
        depth,
      )
      const face = [0, 6.647, depth]
      pipe(face, [0, 6.647, depth + 0.029 * side], 1.49, 0xeac87a, 1.49, 48)
      pipe(
        [0, 6.647, depth + 0.029 * side],
        [0, 6.647, depth + 0.052 * side],
        1.319,
        0x143b3d,
        1.314,
        40,
      )
      pipe(
        [0, 6.647, depth + 0.053 * side],
        [0, 6.647, depth + 0.177 * side],
        0.149,
        0xff7d1b,
        0.124,
        10,
      )
      for (let i = 0; i < 60; i++) {
        if (cheap && i % 5) continue
        const a = (i * Math.PI) / 30,
          long = i % 5 === 0
        const r = long ? 1.126 : 1.238
        trim(
          Math.sin(a) * r,
          6.647 + Math.cos(a) * r,
          depth + 0.067 * side,
          long ? 0.067 : 0.033,
          long ? 0.251 : 0.096,
          0.043,
          cream,
        ).rotation.z = -a
      }
      for (const [length, width, ratio, offset, color] of [
        [0.728, 0.104, 1 / 43200, 10.167 / 12, cream],
        [1.017, 0.063, 1 / 3600, 0.167, cream],
        [1.233, 0.043, 1 / 60, 0.682, 0xff6826],
      ])
        hands.push({
          length,
          width,
          z: depth + side * (0.098 + length * 0.04),
          side,
          ratio,
          offset,
          color,
        })
      if (side === 1)
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          const part = trim(
            Math.sin(a) * 1.816,
            6.647 + Math.cos(a) * 1.816,
            z,
            0.119,
            0.418,
            0.151,
            cream,
          )
          part.rotation.z = -a
        }
    }
    for (const u of [-1, 1]) {
      const x = u * 7.659
      trim(x, 3.144, z, 0.667, 6.286, 0.764, iron)
      trim(x, 6.227, z, 0.903, 0.581, 0.944, enamel)
      trim(x, 6.096, z, 0.97, 0.098, 1.018, gilt)
      trim(x, 6.731, z, 0.273, 0.846, 0.354, iron)
      pipe([x, 7.15, z], [x, 7.42, z], 0.208, gilt, 0.05, 8)
      trim(x, 2.072, z, 0.837, 0.311, 0.924, gilt)
      trim(x, 1.063, z, 0.815, 1.974, 0.875, iron)
      for (const t of [-1, 1]) trim(x, 4.077, z + 0.417 * t, 0.123, 3.553, 0.127, enamel)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 16,
          b = ((i + 1) * Math.PI) / 16
        const point = (t) => [u * (4.91 + Math.sin(t) * 2.42), 3.15 + Math.cos(t) * 2.713, z]
        pipe(point(a), point(b), 0.092, enamel, 0.092, 5)
      }
      for (let i = 0; i < 4; i++) {
        const corner = [3.746, 4.411, 5.04, 5.729][i]
        pipe([x * 0.941, corner, z], [u * (6.39 - 0.497 * i), 5.96, z], 0.057, iron, 0.057, 5)
      }
      for (let j = 0; j < (cheap ? 3 : 7); j++) {
        const px = u * (6.068 - j * 0.466)
        plants.ivy(px, 6.136 + rand() * 0.053, front + s * 0.103, j, 5 + Math.floor(rand() * 9))
        if (j % 2 === 0) plants.ivy(px + u * 0.11, 6.069, front + s * 0.019, j + 3, 10)
      }
    }
  }
  for (const s of [-1, 1]) {
    arch(s * 7.4, s)
    for (let j = 0; j < 3; j++) {
      const x = (6.666 + 0.417 * j) * s
      trim(x, 6.114, 0, 0.091, 0.172, 14.794, iron)
    }
    const x = 7.66 * s
    for (const y of [3.53, 4.122, 5.83, 6.184]) trim(x, y, 0, 0.19, 0.156, 14.788, iron)
    for (let i = -3; i <= 3; i++) {
      const z = i * 2.07
      trim(x, 4.81, z, 0.118, 2.748, 0.162, enamel)
      if (i % 2 === 0) {
        pipe([x, 3.6, z], [x, 5.869, z + 1.97], 0.049, iron, 0.049, 5)
      }
      if (i < 3 && i !== 0) sheet([x, 4.18, z], [x, 5.8, z], [x, 5.8, z + 2.07], [x, 4.18, z + 2.07])
    }
  }
  for (let i = 0; i <= 16; i++) {
    const rim = i < 5 || i > 11
    for (let j = 0; j < 8; j++) {
      const z = -7.4 + 1.85 * j,
        end = z + 1.85
      const skylight = j > 0 && j < 7
      if (!(skylight && !rim))
        pipe(hull(i, z), hull(i, end), i % 4 ? 0.049 : 0.117, iron, i % 4 ? 0.049 : 0.117, 6)
      if (i === 16) continue
      if (j > 0 && (i < 4 || i > 11 || j === 1 || j === 7))
        pipe(hull(i, z), hull(i + 1, z), 0.074, enamel, 0.074, 5)
      if (skylight && i > 3 && i < 12) continue
      if (rand() > 0.116) sheet(hull(i, z), hull(i + 1, z), hull(i + 1, end), hull(i, end))
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, data, n] of [
    ['position', pos, 3],
    ['normal', normals, 3],
    ['uv', coords, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, n))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { dirt: { value: noiseTexture() } },
    vertexShader: `
      varying vec3 p,n;
      varying vec2 local;
      void main(){
        p=position;n=normal;local=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D dirt;
      varying vec3 p,n;
      varying vec2 local;
      void main(){
        vec3 ray=normalize(p-cameraPosition),r=reflect(ray,n);
        float light=max(dot(normalize(vec3(-32.,30.,19.)),r),0.);
        vec2 uv=vec2(p.x*.7+p.z,p.y+.11*p.z);
        float dust=texture2D(dirt,uv*vec2(.43,.151)).r;
        float edge=max(abs(local.x-.5),abs(local.y-.5));
        float film=smoothstep(.398,.52,edge)*(.24+.76*dust);
        float rim=pow(1.-abs(dot(ray,n)),3.);
        float glint=pow(light,43.)*.773+pow(light,360.)*1.41;
        vec3 sky=mix(vec3(.072,.196,.136),vec3(.431,.866,.974),smoothstep(-.09,.07,r.y));
        sky+=vec3(1.,.74,.31)*glint;
        sky+=film*vec3(.747,.53,.13)+dust*.099;
        gl_FragColor=vec4(sky,min(.78,.198+.297*rim+.18*film+.27*glint));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  mesh(geo, mat, root, 0, 0, 0)
  const dials = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), hands.length)
  const o = new T.Object3D()
  for (let i = 0; i < hands.length; i++)
    dials.setColorAt(i, new T.Color(hands[i].color).multiplyScalar(1.31))
  dials.frustumCulled = false
  root.add(dials)
  return (time) => {
    for (let i = 0; i < hands.length; i++) {
      const { length, width, z, side, ratio, offset } = hands[i]
      const a = (ratio * (ratio === 1 / 60 ? Math.floor(time) : time) + offset) * 2 * Math.PI * side
      o.rotation.z = -a
      o.scale.set(width, length, 0.029)
      o.position.set(Math.sin(a) * length * 0.5, 6.647 + Math.cos(a) * length * 0.5, z)
      o.updateMatrix()
      dials.setMatrixAt(i, o.matrix)
    }
    dials.instanceMatrix.needsUpdate = true
  }
}
