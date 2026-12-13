import * as T from 'three'
import { group, mesh, box, bake, rod, vec } from './world.js'
import { seedGen } from './terrain.js'
import { noiseTexture } from './finish.js'

// The mail route in miniature. A length along the rail resolves to a
// position and tangent on a straight or a quarter-circle. The coaches
// follow the engine at a fixed spacing, even through the corners.
const quarterTurn = Math.PI / 2
const straight = 1.042,
  bend = 0.564,
  side = 2 * straight + quarterTurn * bend
const iron = 0x172935,
  gold = 0xe8a347,
  wine = 0xb4321e,
  cream = 0xf4d59a,
  teal = 0x226056
function rail(o, d, offset = 0) {
  const i = Math.floor(d / side),
    p = d - i * side
  const angle = i * quarterTurn
  const turn = Math.max(0, p - 2 * straight) / bend
  const h = Math.min(2 * straight, p) - straight + (bend + offset) * Math.sin(turn)
  const v = straight + (bend + offset) * Math.cos(turn)
  o.position.set(
    Math.cos(angle) * h + Math.sin(angle) * v,
    0.75,
    Math.cos(angle) * v - Math.sin(angle) * h,
  )
  o.rotation.y = angle + turn
}

function express(root) {
  const car = group()
  const coach = (...part) => box(car, ...part)
  const axle = (a, b, r, c) => rod(car, vec(...a), vec(...b), r, c, r, 7)
  coach(0, 0.093, 0, 0.597, 0.034, 0.047, iron)
  coach(0, 0.099, 0, 0.456, 0.066, 0.24, iron)
  coach(0, 0.151, 0, 0.469, 0.064, 0.23, wine)
  coach(0, 0.186, 0, 0.472, 0.019, 0.252, gold)
  coach(0, 0.249, 0, 0.446, 0.119, 0.214, teal)
  coach(0, 0.326, 0, 0.461, 0.059, 0.236, cream)
  coach(0, 0.378, 0, 0.492, 0.052, 0.265, iron)
  coach(0, 0.394, 0, 0.448, 0.045, 0.189, 0x415050)
  for (const t of [-1, 1]) {
    for (let j = -2; j < 3; j++) coach(0.086 * j, 0.262, t * 0.108, 0.064, 0.077, 0.009, 0xffdb71)
    axle([t * 0.141, 0.067, -0.129], [t * 0.141, 0.067, 0.129], 0.068, iron)
    axle([t * 0.141, 0.067, -0.136], [t * 0.141, 0.067, 0.136], 0.032, gold)
  }
  const batch = bake(car, false).children[0]
  const wagons = new T.InstancedMesh(batch.geometry, batch.material, 4)
  wagons.frustumCulled = false
  wagons.material.color.setRGB(2.198, 1.993, 1.531)
  root.add(wagons)
  const train = group(root)
  const head = (...part) => box(train, ...part)
  head(-0.224, 0.095, 0, 0.196, 0.029, 0.054, iron)
  head(0, 0.094, 0, 0.49, 0.059, 0.258, wine)
  head(0, 0.14, 0, 0.452, 0.037, 0.243, iron)
  head(-0.136, 0.282, 0, 0.194, 0.303, 0.244, wine)
  head(-0.147, 0.449, 0, 0.243, 0.063, 0.299, iron)
  for (const t of [-1, 1]) {
    head(-0.135, 0.323, t * 0.126, 0.117, 0.107, 0.019, cream)
    head(0.232, 0.123, t * 0.076, 0.049, 0.07, 0.059, gold)
  }
  const pin = (a, b, r, c, r2 = r) => rod(train, vec(...a), vec(...b), r, c, r2, 8)
  pin([-0.05, 0.231, 0], [0.202, 0.231, 0], 0.104, teal)
  for (const u of [-0.019, 0.098, 0.171]) pin([u, 0.231, 0], [u + 0.026, 0.231, 0], 0.11, gold)
  pin([0.196, 0.232, 0], [0.219, 0.232, 0], 0.093, iron)
  pin([0.216, 0.233, 0], [0.239, 0.233, 0], 0.054, 0xffed8f)
  pin([0.142, 0.297, 0], [0.142, 0.451, 0], 0.032, iron, 0.064)
  pin([0.142, 0.421, 0], [0.142, 0.46, 0], 0.068, gold)
  for (const x of [-0.151, 0.013, 0.155]) {
    pin([x, 0.062, -0.139], [x, 0.062, 0.139], 0.066, iron)
    pin([x, 0.062, -0.146], [x, 0.062, 0.146], 0.042, wine)
    pin([x, 0.062, -0.154], [x, 0.062, 0.154], 0.017, gold)
  }
  bake(train, false)
  train.children[0].material.color.setRGB(2.277, 2.025, 1.729)
  const temp = new T.Object3D()
  root.userData.express = train.position
  return (t) => {
    const d = (1.323 + t * 0.639) % (4 * side)
    rail(train, d)
    root.userData.railJoint = Math.floor((6 * d) / side)
    for (let i = 0; i < 4; i++) {
      rail(temp, d - 0.575 * (i + 1))
      temp.updateMatrix()
      wagons.setMatrixAt(i, temp.matrix)
    }
    wagons.instanceMatrix.needsUpdate = true
  }
}

function displayGlass(root) {
  const pane = group(root)
  for (const t of [-1, 1]) {
    for (const axis of [0, 1]) {
      const glass = mesh(
        new T.PlaneGeometry(3.775, 1.449),
        new T.MeshStandardMaterial(),
        pane,
        axis ? t * 1.914 : 0,
        1.398,
        axis ? 0 : t * 1.914,
      )
      glass.rotation.y = axis ? t * quarterTurn : t === 1 ? 0 : Math.PI
    }
  }
  const shell = bake(pane, false).children[0]
  shell.material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { haze: { value: noiseTexture() } },
    vertexShader: `
     varying vec3 p,n;
     varying vec2 v;
     void main(){p=position;n=normal;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `
     uniform sampler2D haze;
     varying vec3 p,n;
     varying vec2 v;
     void main(){
       vec3 look=normalize(p-cameraPosition);
       vec3 r=reflect(look,n);
       float edge=1.-smoothstep(0.,.043,min(min(v.x,1.-v.x),min(v.y,1.-v.y)));
       float fuzz=texture2D(haze,v*vec2(1.6,.81)).r;
       float sheen=pow(1.-abs(dot(n,look)),4.);
       float strip=exp(-1042.*pow(abs(r.y-.379),2.));
       vec3 cold=vec3(.057,.172,.324)*(1.+.57*fuzz);
       gl_FragColor=vec4(cold+vec3(1.38,.987,.478)*strip,.057+.424*edge+.266*sheen);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  })
}
export function postRoute({ root, solid, collider, trim, pipe, lamp, overhead, sign, paper, cheap }) {
  const rand = seedGen(1791),
    navy = 0x13354b
  collider(0, 0, 0, 3.87, 2.361, 3.87)
  for (const [y, w, h, c] of [
    [0.071, 3.972, 0.142, iron],
    [0.302, 3.846, 0.336, teal],
    [0.491, 3.918, 0.064, gold],
    [0.595, 3.99, 0.123, iron],
    [0.672, 3.839, 0.067, 0x817155],
    [2.085, 3.834, 0.106, gold],
    [2.214, 3.982, 0.214, iron],
    [2.333, 3.927, 0.056, gold],
  ])
    trim(0, y, 0, w, h, w, c)
  for (const u of [-1, 1]) {
    for (const v of [-1, 1]) {
      trim(1.861 * u, 1.396, 1.864 * v, 0.122, 1.528, 0.122, iron)
      trim(1.878 * u, 1.376, 1.88 * v, 0.116, 1.188, 0.116, gold)
    }
    lamp(1.846 * u, 2.044, 0, 0.081, 0.038, 3.589, 0xffc66b)
    lamp(0, 2.043, 1.846 * u, 3.579, 0.039, 0.081, 0xffb656)
    const text = 'M O R R O W     •     T H E    M A I L    R U N'
    sign(0, 0.308, 1.937 * u, 2.596, 0.286, text, '#0f2b32', '#ffebac', u > 0 ? 0 : Math.PI)
    sign(1.937 * u, 0.308, 0, 2.596, 0.286, text, '#0f2b32', '#ffebac', (u * Math.PI) / 2)
  }
  trim(0, 2.364, 0, 3.773, 0.019, 3.761, iron)
  trim(0, 2.38, 0, 3.663, 0.02, 1.921, gold)
  paper('chart', 0, 2.393, 0, 3.603, 1.851)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = 1.492 - i * 0.416
      trim(x, 2.378, s * 1.474, 0.185, 0.017, 0.506, 0x0a202b)
      trim(x, 2.382, s * 1.488, 0.059, 0.021, 0.435, teal)
    }
  }
  const at = new T.Object3D()
  for (let j = 0; j < 120; j++) {
    const d = (j * side) / 30
    rail(at, d)
    trim(at.position.x, 0.722, at.position.z, 0.061, 0.034, 0.281, 0x643e29).rotation.y = at.rotation.y
  }
  for (const offset of [-0.097, 0.097]) {
    let previous
    for (let j = 0; j <= 56; j++) {
      rail(at, (j * side) / 14, offset)
      const next = at.position.toArray()
      if (previous) pipe(previous, next, 0.018, iron, 0.018, 5, true)
      previous = next
    }
  }
  // A ring of port houses, firs, a beacon and the observatory.
  trim(0, 0.921, 0, 2.31, 0.522, 2.21, 0x617c4e)
  const peak = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.4,
      r = 0.554 * rand()
    const col = new T.MeshStandardMaterial({ color: i % 2 ? 0x789145 : 0x4d7246 })
    const b = mesh(peak, col, solid, Math.cos(angle) * r, 1.05, Math.sin(angle) * r)
    b.scale.set(0.55, 0.65 + rand() * 0.36, 0.56)
  }
  const roof = [wine, 0x244d5b, 0xc3571d, 0x275957]
  const upright = (x, z, b, h, r, t, c) => pipe([x, b, z], [x, b + h, z], r, c, t, 7)
  for (const s of [-1, 1]) {
    for (const u of [-1, 1])
      for (const axis of [false, true]) {
        const x = axis ? u * 0.976 : s * 0.54,
          z = axis ? s * 0.54 : u * 0.976
        const h = rand() * 0.21 + 0.498
        trim(x, 0.859 + h * 0.5, z, 0.441, h, 0.447, cream)
        const rc = roof[Math.floor(rand() * 4)]
        const gable = trim(x, h + 0.855, z, axis ? 0.437 : 0.296, 0.296, axis ? 0.296 : 0.441, cream)
        if (axis) gable.rotation.x = Math.PI / 4
        else gable.rotation.z = Math.PI / 4
        trim(x - (axis ? 0 : 0.124), h + 1.017, z - (axis ? 0.114 : 0), 0.044, 0.21, 0.057, 0x684034)
        for (const t of [-1, 1]) {
          const o = trim(
            x + (axis ? 0 : 0.121 * t),
            h + 0.971,
            z + (axis ? 0.12 * t : 0),
            axis ? 0.508 : 0.352,
            0.051,
            axis ? 0.351 : 0.51,
            rc,
          )
          if (axis) o.rotation.x = t * 0.73
          else o.rotation.z = -t * 0.73
          for (let j = 0; j < 2; j++)
            trim(
              x + (axis ? 0.229 * u : 0.1 * t),
              1.008 + 0.213 * j,
              z + (axis ? 0.103 * t : 0.228 * u),
              axis ? 0.022 : 0.102,
              0.121,
              axis ? 0.109 : 0.022,
              j ? 0xffbd53 : navy,
            )
        }
      }
    // Leave a gap around every gable, even from a crouching view.
    const trees = [
      [0.017, 1.107],
      [1.076, 0.073],
      [1.046, 1.086],
      [0.172, 0.826],
      [-1.193, 0.072],
      [0.294, 0.646],
      [0.846, -0.146],
    ]
    for (let i = 0; i < (cheap ? 4 : trees.length); i++) {
      const [dx, dz] = trees[i],
        x = s * dx,
        z = s * dz
      const b = 0.953 + rand() * 0.173,
        h = 0.431 + rand() * 0.235
      upright(x, z, b - 0.176, 0.284, 0.04, 0.041, 0x583617)
      upright(x, z, b, h, 0.132, 0, teal)
      upright(x, z, b + h * 0.319, h * 0.83, 0.11, 0, 0x428450)
    }
  }
  // Dome and telescope on the highest outcrop.
  upright(0.093, -0.457, 1.416, 0.314, 0.306, 0.294, cream)
  const cover = mesh(
    new T.SphereGeometry(0.303, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.MeshStandardMaterial({ color: navy }),
    solid,
    0.093,
    1.693,
    -0.457,
  )
  cover.scale.y = 0.914
  pipe([0.132, 1.8, -0.537], [0.431, 1.98, -0.713], 0.059, gold, 0.064, 7)
  for (let i = 0; i < 4; i++)
    upright(
      -0.922,
      0.91,
      0.791 + i * 0.193,
      0.2,
      0.153 - i * 0.013,
      0.153 - (i + 1) * 0.013,
      i % 2 ? wine : cream,
    )
  lamp(-0.922, 1.607, 0.91, 0.159, 0.104, 0.157, 0xffab39, 0.518)
  upright(-0.922, 0.91, 1.69, 0.143, 0.159, 0, iron)
  displayGlass(root)
  // Keep the camera below the finial of the globe above the exhibit.
  overhead(0, 5.55, 0, 0.412, 0.121, 0.431, iron)
  return express(root)
}
