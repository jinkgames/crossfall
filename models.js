import { weapons } from './armory.js'
import { insignia, finish, lightProbe, eyeSpace, noiseTexture } from './finish.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vec, mesh, group, box, rod, bake } from './world.js'
const black = 0x161c21,
  steel = 0x374249,
  rubber = 0x252a2a,
  trim = 0x59636a,
  cloth = 0x49544e,
  orange = 0xf08031
// Neutral centre, anti-reflective coating near the rim. The arena cubemap
// is sampled in world space as the player turns or lowers their hands.
function windowGlass(g) {
  const glass = new T.ShaderMaterial({
    uniforms: { environment: lightProbe, basis: eyeSpace, grainTex: { value: noiseTexture() } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying vec3 reflectDir;
      uniform mat3 basis;
      void main(){
        st=uv*2.-1.;
        vec4 v=modelViewMatrix*vec4(position,1.);
        vec3 N=normalize(normalMatrix*vec3(st*.19,1.));
        reflectDir=basis*reflect(normalize(v.xyz),N);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 reflectDir;
      uniform samplerCube environment;
      uniform sampler2D grainTex;
      void main(){
        vec3 R=normalize(reflectDir);
        vec3 env=textureLod(environment,R,1.5).rgb;
        float rim=smoothstep(.32,1.,max(abs(st.x),abs(st.y)));
        float band=smoothstep(.76,1.,sin(st.y*4.2-st.x*2.4+R.y*3.));
        vec4 dust=texture2D(grainTex,st*.21);
        float glint=pow(max(0.,dot(R,normalize(vec3(-.68,.61,.42)))),52.);
        vec3 coat=mix(vec3(.013,.08,.116),vec3(.29,.069,.046),smoothstep(.1,.81,st.y));
        vec3 tint=env*vec3(.62,.89,1.)+coat+vec3(.072,.1,.18)*band+glint*vec3(.94,.72,.37);
        gl_FragColor=vec4(tint,.046+.22*rim+.033*band+.072*glint+.16*smoothstep(.62,.92,dust.g*dust.r));
        #include <colorspace_fragment>
      }`,
  })
  mesh(new T.PlaneGeometry(0.141, 0.119), glass, g, 0, 0.177, -0.084)
}
// Ten enamel tabs encircle the final tag. Use the same silhouette on
// the player's hand, on opponents and in the shadow atlas.
function halo(g, x, y, z, near) {
  const lit = new T.MeshStandardMaterial({ color: new T.Color(3.6, 0.88, 0.15) })
  const yaw = near ? -0.64 : 0.38
  const at = (a, r, d = 0) =>
    vec(Math.cos(a) * r, Math.sin(a) * r, d)
      .applyAxisAngle(vec(0, 1, 0), yaw)
      .add(vec(x, y, z))
  const ring = (r, t, c) => {
    const o = mesh(
      new T.TorusGeometry(r, t, near ? 8 : 5, near ? 40 : 20),
      c.isMaterial ? c : new T.MeshStandardMaterial({ color: c }),
      g,
      x,
      y,
      z,
    )
    o.rotation.y = yaw
  }
  ring(0.102, 0.019, black)
  ring(0.083, 0.009, lit)
  if (near) ring(0.12, 0.004, trim)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const o = box(g, ...at(a, 0.105).toArray(), 0.022, 0.045, 0.041, i === 7 ? trim : orange, near)
    o.rotation.set(0, yaw, a, 'YXZ')
    if (near) {
      const diode = box(g, ...at(a, 0.105, 0.021).toArray(), 0.009, 0.022, 0.003, lit)
      diode.rotation.copy(o.rotation)
    }
  }
}
// Crossfall emblems in relief. These catch the key light during a turn.
// Bake them into the existing first-person mesh, even on the fast preset.
function inlay(g, id, b) {
  const { enamel, light, side } = weapons[id]
  const first = g.children.length
  // Share the existing vertex channel with the hand rig. A segment
  // lights while its share of the item is still available.
  const segment = (part, i) => {
    part.userData.arm = -1 - (i + 0.01) / 6
  }
  const gold = 0xd9a65b,
    ivory = 0xd7e3da
  const line = (x, y, z, w, h, d, color, roll = 0) => {
    b(x, y, z, w, h, d, color).rotation.z = roll
  }
  const disc = (x, y, z, r, color) => rod(g, vec(x, y, z - 0.008), vec(x, y, z + 0.008), r, color, r, 16)
  const rear = side ? 0.098 : 0.295
  if (side) {
    b(0, 0.017, 0.086, 0.108, 0.095, 0.022, enamel)
    b(0, 0.091, -0.116, 0.091, 0.015, 0.23, enamel)
    // Set the charge strip along the top so it also reads in the lower pose.
    for (let i = 0; i < 6; i++) {
      const z = -0.185 + i * 0.03
      b(0, 0.1, z, 0.062, 0.009, 0.025, black)
      segment(b(0, 0.105, z, 0.045, 0.005, 0.016, light), i)
    }
    for (const s of [-1, 1]) {
      if (id === 13) {
        line(0.052 * s, 0.081, -0.132, 0.027, 0.049, 0.159, gold, -0.31 * s)
        line(0.056 * s, 0.104, -0.13, 0.012, 0.007, 0.145, light, -0.31 * s)
      }
      if (id === 17)
        for (let i = 0; i < 3; i++) {
          const h = 0.033 + i * 0.016
          line(0.058 * s, 0.072, -0.167 + 0.065 * i, 0.029, h, 0.043, ivory)
          disc(0.058 * s, 0.072, -0.14 + 0.065 * i, 0.009, light)
        }
      if (id === 19)
        for (let i = 0; i < 3; i++) {
          b(0.057 * s, 0.071, -0.132 + 0.047 * i, 0.03, 0.045, 0.026, enamel).rotation.x = -0.56
          b(0.057 * s, 0.092, -0.144 + 0.047 * i, 0.031, 0.012, 0.027, light).rotation.x = -0.56
        }
    }
  } else {
    b(0, 0.016, 0.189, 0.116, 0.111, 0.214, enamel)
    for (const s of [-1, 1]) {
      b(0.058 * s, 0.012, 0.2, 0.008, 0.047, 0.173, black)
      b(0.059 * s, 0.018, 0.221, 0.008, 0.011, 0.121, light)
      b(0.075 * s, 0.163, -0.044, 0.016, 0.095, 0.014, enamel)
      for (let i = 0; i < 6; i++)
        segment(b(0.075 * s, 0.124 + i * 0.015, -0.035, 0.008, 0.01, 0.004, light), i)
      // Carry the motif up to the rim where it reads at a glance.
      const crest = (x, y, w, h, roll, tone = enamel) => {
        line(x * s, y, -0.075, w, h, 0.061, tone, s * roll)
        line(x * s, y, -0.042, w * 0.42, h * 0.78, 0.005, light, s * roll)
      }
      switch (id) {
        case 10:
          crest(0.098, 0.205, 0.021, 0.07, -0.81)
          crest(0.098, 0.173, 0.017, 0.046, -1.19)
          break
        case 11:
          for (let j = 0; j < 3; j++) {
            b(0.091 * s, 0.146 + 0.035 * j, -0.086, 0.027, 0.031, 0.095, enamel)
            disc(0.093 * s, 0.146 + 0.035 * j, -0.039, 0.007, light)
          }
          break
        case 12:
          crest(0.096, 0.196, 0.028, 0.109, -0.27)
          crest(0.107, 0.15, 0.018, 0.08, -0.27, steel)
          break
        case 14:
          for (let j = 0; j < 3; j++) crest(0.096, 0.143 + 0.028 * j, 0.02, 0.049, -1.18)
          break
        case 15:
          for (let j = -1; j < 2; j++) {
            const r = j * 0.86
            oval(
              g,
              s * (0.082 + 0.027 * Math.cos(r)),
              0.183 + 0.031 * Math.sin(r),
              -0.077,
              0.033,
              0.014,
              0.036,
              j ? enamel : ivory,
            ).rotation.z = r * s
          }
          disc(0.086 * s, 0.183, -0.044, 0.011, light)
          break
        case 16:
          for (let j = 0; j < 9; j++) {
            const r = (j - 4) * 0.43
            line(
              0.079 * s + 0.04 * s * Math.cos(r),
              0.179 + 0.048 * Math.sin(r),
              -0.068,
              0.012,
              0.027,
              0.039,
              j === 4 ? light : enamel,
              r * s,
            )
          }
          disc(0.098 * s, 0.18, -0.063, 0.011, light)
          break
        case 18:
          crest(0.091, 0.179, 0.02, 0.124, 0)
          crest(0.111, 0.201, 0.016, 0.062, -0.31, ivory)
          break
        case 20:
          crest(0.094, 0.227, 0.027, 0.102, -0.37, gold)
          crest(0.106, 0.177, 0.021, 0.061, -0.63)
          crest(0.038, 0.254, 0.021, 0.043, -0.29, gold)
          break
      }
      b(0.066 * s, 0.23, -0.043, 0.012, 0.033, 0.009, light).rotation.z = s * 0.76
    }
    b(0, 0.243, -0.043, 0.096, 0.008, 0.01, enamel)
  }
  b(0, 0.023, rear, 0.091, 0.071, 0.009, black)
  // A different silhouette and rear insignia for every family.
  for (const s of [-1, 1]) {
    switch (id) {
      case 10: // Firefly
        line(0.08 * s, 0.029, 0.023, 0.054, 0.033, 0.16, enamel, s * 0.54)
        line(0.087 * s, 0.043, 0.044, 0.043, 0.01, 0.127, light, s * 0.54)
        oval(g, 0.021 * s, 0.035, rear + 0.009, 0.016, 0.008, 0.006, light).rotation.z = 0.63 * s
        disc(0.008 * s, 0.013, rear + 0.01, 0.007, gold)
        break
      case 11: // Rivet
        line(0.073 * s, 0.007, -0.04, 0.051, 0.144, 0.251, steel)
        for (let i = 0; i < 3; i++)
          line(0.074 * s, 0.025, -0.117 + i * 0.086, 0.058, 0.137, 0.045, enamel)
        disc(0.076 * s, 0.021, 0.096, 0.019, black)
        disc(0.076 * s, 0.021, 0.103, 0.01, gold)
        line(0.023 * s, 0.023, rear + 0.01, 0.018, 0.049, 0.009, light)
        break
      case 12: // Tempest
        for (let j = 0; j < 4; j++) {
          line(s * 0.067, 0.024, 0.065 - 0.049 * j, 0.035, 0.12, 0.031, j % 2 ? enamel : ivory, s * 0.21)
          line(s * 0.067, 0.024, 0.068 - 0.049 * j, 0.037, 0.011, 0.035, light)
        }
        line(0.012 * s, 0.019, rear + 0.008, 0.043, 0.011, 0.008, light, -0.73 * s)
        break
      case 13: // Lumen
        line(0.048 * s, 0.037, -0.035, 0.035, 0.056, 0.184, gold, s * 0.12)
        for (let i = 0; i < 3; i++)
          line(s * (0.02 + i * 0.007), 0.023, rear + 0.01, 0.004, 0.034, 0.008, light, s * -0.2)
        break
      case 14: // Cascade
        for (let i = 0; i < 3; i++) {
          const y = 0.058 - 0.026 * i
          b(0.084 * s, y, -0.017 - i * 0.023, 0.053, 0.021, 0.173, enamel).rotation.x = 0.18
          line(0.084 * s, y + 0.01, 0.074 - i * 0.023, 0.049, 0.012, 0.016, light)
          line(0.013 * s, 0.042 - 0.017 * i, rear + 0.01, 0.028, 0.007, 0.009, light, 0.31 * s)
        }
        break
      case 15: // Petal
        for (let j = 0; j < 3; j++) {
          const z = 0.049 - j * 0.064
          oval(g, 0.067 * s, 0.029, z, 0.026, 0.034, 0.068, j === 0 ? enamel : ivory).rotation.z =
            -s * 0.41
          const a = 0.55 + 1.03 * j
          oval(
            g,
            Math.sin(a) * 0.021 * s,
            0.023 + Math.cos(a) * 0.021,
            rear + 0.01,
            0.007,
            0.012,
            0.005,
            light,
          ).rotation.z = -a * s
        }
        break
      case 16: // Orbit
        for (let i = 0; i < 2; i++) {
          const r = 0.021 - i * 0.011
          disc(0.082 * s, 0.017, 0.082 + i * 0.012, r + 0.011, i ? black : gold)
          line(0.022 * s, 0.022, rear + 0.013, 0.01, 0.046, 0.007, light, s * 0.79)
        }
        line(0.083 * s, 0.01, -0.042, 0.05, 0.082, 0.234, enamel)
        disc(0.082 * s, 0.017, 0.105, 0.012, light)
        break
      case 17: // Chorus
        for (let i = 0; i < 3; i++)
          line(0.058 * s, 0.026, 0.051 - i * 0.047, 0.021, 0.031 + 0.013 * i, 0.029, ivory)
        line(0.021 * s, 0.022, rear + 0.008, 0.01, 0.033, 0.011, light)
        break
      case 18: // Comet
        line(0.075 * s, 0.041, -0.04, 0.037, 0.102, 0.299, ivory, s * 0.21)
        line(0.087 * s, 0.027, 0.028, 0.018, 0.04, 0.196, enamel, s * 0.21)
        line(0.085 * s, 0.017, 0.129, 0.011, 0.039, 0.02, light, s * 0.21)
        line(0.013 * s, 0.026, rear + 0.01, 0.011, 0.045, 0.009, light, 0.57 * s)
        break
      case 19: // Cinder
        line(0.058 * s, 0.024, -0.032, 0.035, 0.112, 0.193, steel, -s * 0.13)
        for (let i = 0; i < 3; i++) line(0.053 * s, 0.008 + i * 0.019, 0.077, 0.043, 0.01, 0.015, light)
        line(0.014 * s, 0.012, rear + 0.01, 0.018, 0.027, 0.008, light, 0.62 * s)
        break
      case 20: // Crown
        line(0.081 * s, 0.033, -0.041, 0.035, 0.124, 0.241, gold, -s * 0.23)
        line(0.08 * s, 0.038, 0.084, 0.023, 0.086, 0.016, enamel, -s * 0.23)
        line(0.083 * s, 0.038, 0.099, 0.015, 0.038, 0.013, light, -s * 0.23)
        for (let j = 0; j < 3; j++)
          line(0.102 * s, 0.058 - j * 0.026, -0.036, 0.012, 0.012, 0.17, j === 0 ? ivory : gold)
        line(0.024 * s, 0.023, rear + 0.009, 0.011, 0.049, 0.008, light, -s * 0.33)
        line(0.014 * s, 0.011, rear + 0.01, 0.03, 0.01, 0.01, gold)
        disc(0.032 * s, 0.049, rear + 0.009, 0.006, ivory)
    }
  }
  if (id === 10 || id === 13 || id === 15 || id === 16)
    disc(0, 0.027, rear + 0.012, 0.01, id === 15 ? gold : light)
  if (id === 17 || id === 19 || id === 20) line(0, 0.03, rear + 0.01, 0.012, 0.052, 0.012, light)
  for (let i = first; i < g.children.length; i++) {
    const part = g.children[i]
    if (!part.userData.arm && part.material.color.getHex() === light) part.userData.arm = -1
  }
}

export function gun(k) {
  const g = group(),
    b = (x, y, z, w, h, d, c = black) => box(g, x, y, z, w, h, d, c, true)
  const tube = (z, z1, r, c, y = 0) => rod(g, vec(0, y, z), vec(0, y, z1), r, c, r, 12)
  let side = weapons[k].side,
    long = k == 3 || k === 18,
    base = k == 2 || k === 10 || k === 15,
    accent =
      weapons[k].enamel ||
      [, , , , , 0x864d30, 0x637044, 0x325962, 0x5a4076, 0x954c32][k] ||
      (long ? 0x81705b : base ? 0x404a50 : 0x334048)
  if (k == 0) {
    halo(g, -0.008, 0.054, -0.244, true)
    rod(g, vec(0.008, -0.178, 0.036), vec(-0.005, -0.044, -0.218), 0.034, black, 0.032, 14)
    for (let i = 0; i < 4; i++) {
      b(
        0.001,
        -0.104 + i * 0.012,
        -0.096 - i * 0.022,
        0.073,
        0.055,
        0.012,
        i === 3 ? orange : trim,
      ).rotation.x = 0.465
    }
    b(-0.007, -0.042, -0.216, 0.102, 0.046, 0.077, steel).rotation.z = -0.19
    b(-0.003, -0.048, -0.177, 0.063, 0.021, 0.009, orange)
  } else {
    b(0, 0, -0.095, 0.105, 0.117, 0.36, accent)
    b(0, -0.055, -0.105, 0.1, 0.08, 0.32, black)
    b(0, -0.154, -0.03, 0.078, 0.174, 0.09, rubber).rotation.x = -0.23
    b(0, 0.046, -0.095, 0.09, 0.053, 0.36, steel)
    b(0, 0.07, -0.09, 0.08, 0.019, 0.36, black)
    for (let i = 0; i < 16; i++) b(0, 0.084, 0.058 - i * 0.02, 0.087, 0.016, 0.011, trim)
    for (let s of [-1, 1]) {
      b(s * 0.053, 0.008, -0.093, 0.009, 0.043, 0.167, black)
      b(s * 0.06, 0.015, -0.05, 0.019, 0.02, 0.06, trim)
      b(s * 0.052, -0.024, 0.01, 0.008, 0.01, 0.035, orange)
      for (let i = 0; i < 3; i++) b(s * 0.054, -0.022, -0.132 - i * 0.033, 0.008, 0.009, 0.017, trim)
    }
    if (!side) {
      b(0, 0, 0.175, 0.094, 0.106, 0.21, black)
      b(0, -0.18, -0.194, 0.085, 0.225, 0.12, base ? black : steel).rotation.x = 0.16
      let len = long ? 0.42 : base ? 0.205 : 0.33
      tube(-0.26, -0.37 - len, 0.032, steel)
      tube(-0.36 - len, -0.46 - len, 0.04, black)
      tube(-0.4 - len, -0.41 - len, 0.041, trim)
      b(0, -0.003, -0.27 - len / 2, 0.1, 0.105, len, accent)
      for (let i = 0; i < len / 0.028; i++) {
        b(0, 0.057, -0.27 - i * 0.028, 0.07, 0.016, 0.014, steel)
        for (let s of [-1, 1]) b(s * 0.05, 0.006, -0.27 - i * 0.028, 0.01, 0.036, 0.014, black)
      }
      b(0, 0, -0.25, 0.119, 0.14, 0.04, black)
      b(0, 0, -0.27, 0.105, 0.112, 0.012, orange)
      b(0, 0.092, -0.087, 0.122, 0.044, 0.144, steel)
      // enclosed reflex window
      for (let s of [-1, 1]) {
        b(s * 0.076, 0.164, -0.085, 0.016, 0.147, 0.075, black)
        b(s * 0.065, 0.233, -0.085, 0.016, 0.039, 0.075, black).rotation.z = s * 0.76
        b(s * 0.077, 0.125, -0.084, 0.024, 0.046, 0.085, steel)
        b(s * 0.079, 0.125, -0.043, 0.011, 0.01, 0.003, orange)
      }
      b(0, 0.245, -0.085, 0.13, 0.016, 0.075, black)
      b(0, 0.112, -0.085, 0.149, 0.014, 0.074, black)
      for (let s of [-1, 1]) {
        for (let j = 0; j < 3; j++) tube(-0.102 - j * 0.008, -0.105 - j * 0.008, 0.021, black, 0.13)
        for (let y of [0.128, 0.222]) {
          let x = s * 0.074
          rod(g, vec(x, y, -0.054), vec(x, y, -0.044), 0.008, trim)
          rod(g, vec(x, y, -0.045), vec(x, y, -0.042), 0.004, black, 0.004, 6)
        }
        for (let i = 0; i < 6; i++) b(0.084 * s, 0.175 + i * 0.005, -0.079, 0.003, 0.002, 0.054, trim)
      }
      b(0, 0.082, -0.004, 0.06, 0.023, 0.018, orange)
    } else {
      b(0, 0.08, 0.04, 0.09, 0.054, 0.044, black)
      b(0, 0.1, -0.245, 0.014, 0.032, 0.02, orange)
    }
  }
  // Numbered enamel stripes and a luminous power gauge for the alternate kits.
  if (weapons[k].enamel) inlay(g, k, b)
  else if (k >= 5) {
    const edge = [0xffac52, 0xc3cd78, 0x60efea, 0xd9a4ff, 0xff712b][k - 5]
    for (const dir of [-1, 1]) {
      for (let i = 0; i < (k === 5 ? 3 : k === 8 ? 2 : 1); i++)
        b(dir * 0.055, 0.036, -0.08 + i * 0.032, 0.009, 0.022, 0.016, edge).rotation.x = -0.31
      if (!side) {
        b(dir * 0.078, 0.174, -0.044, 0.011, 0.092, 0.006, accent)
        b(dir * 0.052, 0.243, -0.045, 0.019, 0.012, 0.007, edge)
      }
    }
    if (k === 6) b(0, -0.15, -0.185, 0.23, 0.16, 0.225, accent)
    if (k === 7) for (let i = 0; i < 4; i++) b(0, 0.095, -0.05 + i * 0.028, 0.069, 0.009, 0.01, edge)
    b(0, 0.004, 0.088, 0.085, 0.035, 0.009, accent)
  }
  // gloved hands and sleeves
  function arm(a, m, e) {
    limb(g, a, m, 0.105, 0.079, 0x566057)
    let axis = vec(...m).sub(vec(...a))
    for (let j = 1; j <= 7; j++) {
      let start = vec(...a).addScaledVector(axis, j * 0.114)
      rod(
        g,
        start,
        start.clone().addScaledVector(axis, 0.036),
        0.113 - j * 0.003,
        j == 7 ? black : cloth,
        0.104 - j * 0.003,
        14,
      )
    }
    limb(g, m, e, 0.079, 0.06, rubber)
    wristPatch(g, m, e)
    oval(g, ...e, 0.061, 0.062, 0.073, rubber)
  }
  g.userData.rigged = true
  const right = g.children.length
  arm([0.295, -0.4, 0.39], [0.046, -0.21, 0.07], [0.007, -0.146, -0.011])
  if (!k) {
    for (let i = 0; i < 4; i++)
      oval(g, -0.032, -0.158 + i * 0.012, 0.027 - i * 0.029, 0.027, 0.046, 0.019, rubber).rotation.x =
        0.3
    oval(g, 0.022, -0.092, -0.059, 0.032, 0.027, 0.059, cloth).rotation.x = 0.32
    oval(g, 0.016, -0.083, -0.098, 0.029, 0.023, 0.037, rubber).rotation.x = 0.28
  }
  const left = g.children.length
  if (k > 1 && !side) {
    arm([-0.455, -0.34, 0.28], [-0.15, -0.144, -0.235], [-0.068, -0.063, -0.345])
    for (let i = 0; i < 4; i++) b(-0.054, -0.047, -0.29 - i * 0.033, 0.084, 0.09, 0.03, rubber)
    b(-0.068, -0.006, -0.35, 0.052, 0.06, 0.136, rubber)
    // The seam curves around the tapered wrist, with a distinct padded thumb.
    const cuff = vec(-0.15, -0.144, -0.235),
      dir = vec(0.082, 0.081, -0.11).normalize()
    const cuffAlong = (x) => cuff.clone().addScaledVector(dir, x)
    for (let j = 0; j < 7; j++) {
      rod(
        g,
        cuffAlong(-0.037 + j * 0.009),
        cuffAlong(-0.029 + j * 0.009),
        0.083 - j * 0.0006,
        j % 3 ? rubber : trim,
        0.081 - j * 0.0006,
        20,
      )
    }
    oval(g, -0.122, -0.042, -0.293, 0.036, 0.041, 0.065, 0x3c413c).rotation.x = 0.83
    oval(g, -0.102, -0.006, -0.325, 0.029, 0.031, 0.051, 0x535647).rotation.x = 0.23
    for (let j = 0; j < 5; j++) {
      const z = -0.286 - j * 0.017
      const h = -0.007 + j * 0.007
      b(-0.12, h, z, 0.022, 0.006, 0.012, black).rotation.x = 0.31
    }
    for (let i = 0; i < 3; i++) {
      const a = vec(-0.193 + i * 0.012, -0.095 + i * 0.014, -0.208 - i * 0.02)
      const end = vec(-0.144 + i * 0.012, -0.042 + i * 0.006, -0.26 - i * 0.021)
      rod(g, a, end, 0.0037, i === 1 ? 0x978765 : 0x363731)
    }
  }
  for (let i = right; i < g.children.length; i++) g.children[i].userData.arm = i < left ? 1 : 2
  bake(g, false)
  finish(g.children[0].material, 'hand')
  if (k > 1 && !side) windowGlass(g)
  return g
}
// Each section is an elliptical profile with its own centre and radius.
export function loft(g, rows, c, n = 12) {
  const part = mesh(profile(rows, n), new T.MeshStandardMaterial({ color: c }), g, 0, 0, 0)
  part.userData.coarse = profile(rows, 8)
  return part
}
function profile(rows, n) {
  let verts = [],
    idx = [],
    uv = []
  rows.forEach(([y, x, z, w, d], j) => {
    for (let i = 0; i < n; i++) {
      let a = (i * 2 * Math.PI) / n,
        k = j * n + i,
        l = j * n + ((i + 1) % n)
      verts.push(x + w * Math.sin(a), y, z + d * Math.cos(a))
      uv.push(i / n, j / rows.length)
      if (j) idx.push(k - n, l - n, k, k, l - n, l)
    }
  })
  for (let i = 1, k = (rows.length - 1) * n; i < n - 1; i++) idx.push(0, i + 1, i, k, k + i, k + i + 1)
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
export function oval(g, x, y, z, w, h, d, c) {
  let o = mesh(new T.SphereGeometry(1, 12, 8), new T.MeshStandardMaterial({ color: c }), g, x, y, z)
  o.scale.set(w, h, d)
  return o
}
// Lay a patch around the cylinder of the glove, tapering with the wrist.
function wristPatch(parent, start, end) {
  const axis = vec(...end)
    .sub(vec(...start))
    .normalize()
  const across = vec()
    .crossVectors(axis, vec(0.12, 0.83, 0.65))
    .normalize()
  const outward = vec().crossVectors(across, axis)
  const center = vec(...start).lerp(vec(...end), 0.38)
  const geo = new T.PlaneGeometry(1, 1, 10, 2)
  const { uv, position } = geo.attributes
  const v = vec()
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      t = uv.getY(i)
    const angle = (u - 0.5) * 1.139
    const r = 0.087 - 0.012 * t
    v.copy(center)
      .addScaledVector(axis, (t - 0.5) * 0.082)
      .addScaledVector(across, r * Math.sin(angle))
      .addScaledVector(outward, r * Math.cos(angle))
    position.setXYZ(i, v.x, v.y, v.z)
    uv.setX(i, 2 + u)
  }
  geo.computeVertexNormals()
  mesh(geo, new T.MeshStandardMaterial(), parent, 0, 0, 0)
}
function limb(g, start, end, r, r1, c) {
  let a = vec(...start),
    v = vec(...end).sub(a),
    h = v.length()
  let o = loft(
    g,
    [
      [0, 0, 0, r * 0.85, r * 0.8],
      [h * 0.13, 0, 0, r, r],
      [h * 0.41, 0, 0, r * 1.02, r],
      [h * 0.49, 0, 0, r * 0.94, r * 0.92],
      [h * 0.6, 0, 0, r * 0.97, r],
      [h * 0.9, 0, 0, r1, r1],
      [h, 0, 0, r1 * 0.81, r1 * 0.87],
    ],
    c,
  )
  o.position.copy(a)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return o
}
// Bake two versions from the same pieces. At a distance, keep the shape,
// team colors and joint origins, but omit stitching, cords and bevels.
const plain = new T.BoxGeometry(),
  round = new T.SphereGeometry(1, 6, 4)
function ready(g) {
  const pieces = g.children.slice()
  bake(g, false)
  let o = g.children[0]
  const proxy = group()
  for (const part of pieces) {
    const { type, parameters } = part.geometry
    if (part.userData.coarse) part.geometry = part.userData.coarse
    else if (type === 'BoxGeometry' || type === 'RoundedBoxGeometry') {
      const { x, y, z } = part.scale
      if (Math.max(x * y, y * z, x * z) < 0.0036) continue
      part.geometry = plain
    } else if (type === 'SphereGeometry') {
      if (part.scale.length() < 0.088) continue
      part.geometry = round
    } else if (type === 'CylinderGeometry') {
      const { radiusTop, radiusBottom, height } = parameters
      if (radiusTop < 0.016) continue
      part.geometry = new T.CylinderGeometry(radiusTop, radiusBottom, height, 6, 1, true)
    }
    proxy.add(part)
  }
  bake(proxy, false)
  o.geometry.userData.distant = proxy.children[0].geometry
  o.material = finish(o.material, 'agent')
  o.receiveShadow = true
  return g
}
const templates = []
const builds = [rig(0), rig(1)]
export function* warmModels(models) {
  for (let i = 0; i < 3; i++) {
    models[i] ??= gun(i)
    yield
  }
  for (const build of builds) yield* build
}
function* rig(enemy) {
  let torso = group(),
    suit = enemy ? 0xb08b60 : 0x536879,
    gear = enemy ? 0x564a37 : 0x303f48,
    web = enemy ? 0x776449 : 0x4a5657,
    band = enemy ? 0xff5d18 : 0x28bce5,
    sole = 0x151914
  const b = (...a) => box(torso, ...a),
    r = (...a) => box(torso, ...a, true)
  loft(
    torso,
    [
      [0.79, 0, 0.04, 0.13, 0.105],
      [0.86, 0, 0.054, 0.191, 0.146],
      [0.97, 0, 0.054, 0.177, 0.112],
      [1.12, 0, 0.02, 0.162, 0.127],
      [1.34, 0, -0.025, 0.224, 0.135],
      [1.435, 0, -0.04, 0.204, 0.108],
      [1.49, 0, -0.058, 0.1, 0.081],
    ],
    suit,
  )
  loft(
    torso,
    [
      [1.008, 0, 0.025, 0.18, 0.143],
      [1.065, 0, 0.021, 0.204, 0.158],
      [1.26, 0, -0.023, 0.226, 0.17],
      [1.398, 0, -0.04, 0.192, 0.144],
      [1.43, 0, -0.039, 0.164, 0.133],
    ],
    gear,
  )
  r(0, 1.235, -0.16, 0.318, 0.287, 0.093, gear).rotation.x = -0.18
  r(0, 1.225, 0.142, 0.326, 0.38, 0.162, gear).rotation.x = -0.14
  r(0, 1.2, 0.229, 0.294, 0.271, 0.093, web).rotation.x = -0.14
  for (let j = 0; j < 5; j++) {
    b(0, 1.076 + j * 0.049, 0.294 - 0.007 * j, 0.284, 0.023, 0.014, gear)
    b(0, 1.135 + j * 0.047, -0.2, 0.303, 0.021, 0.021, web)
  }
  // Padded yoke, loops and a split reflective team tab.
  const seam = enemy ? 0x8f7f60 : 0x596c74
  const cord = (a, c, w, col = black) => rod(torso, vec(...a), vec(...c), w, col, w, 7)
  r(0, 1.356, 0.213, 0.239, 0.098, 0.044, black).rotation.x = -0.18
  for (const side of [-1, 1]) {
    r(side * 0.063, 1.362, 0.239, 0.099, 0.037, 0.009, band)
    r(side * 0.13, 1.432, -0.002, 0.088, 0.072, 0.266, gear).rotation.z = side * -0.26
    cord([side * 0.143, 1.446, 0.057], [side * 0.172, 1.32, 0.184], 0.032, gear)
    cord([side * 0.15, 1.456, 0.055], [side * 0.176, 1.32, 0.196], 0.006, seam)
    r(side * 0.167, 1.158, 0.173, 0.046, 0.202, 0.092, gear).rotation.x = -0.19
    r(side * 0.102, 1.189, 0.305, 0.031, 0.26, 0.014, gear).rotation.x = -0.13
    for (let j = 0; j < 4; j++) {
      const y = 1.097 + j * 0.054,
        z = 0.311 - 0.007 * j
      r(side * 0.103, y, z, 0.036, 0.016, 0.017, black)
      b(side * 0.103, y + 0.008, z + 0.008, 0.031, 0.003, 0.003, seam)
    }
    for (let j = 0; j < 7; j++)
      b(side * 0.143, 1.08 + j * 0.031, 0.302 - j * 0.0045, 0.007, 0.014, 0.006, seam)
    r(side * 0.103, 1.285, 0.299, 0.051, 0.038, 0.028, 0x1a2123)
    r(side * 0.103, 1.284, 0.314, 0.032, 0.012, 0.006, seam)
    cord([side * 0.122, 1.301, 0.286], [side * 0.073, 1.33, 0.253], 0.006, seam)
  }
  for (let i = 0; i < 3; i++) {
    r(0, 1.133 + i * 0.045, 0.307 - i * 0.006, 0.124, 0.029, 0.011, web)
    b(0, 1.144 + i * 0.045, 0.314 - i * 0.006, 0.118, 0.003, 0.003, seam)
  }
  // Sew across the central webbing, leaving both team tabs clear.
  r(0, 1.189, 0.323, 0.159, 0.155, 0.014, black).rotation.x = -0.14
  const clothTag = new T.PlaneGeometry(0.151, 0.147)
  const uv = clothTag.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + 2)
  mesh(clothTag, new T.MeshStandardMaterial(), torso, 0, 1.19, 0.332).rotation.x = -0.14
  r(-0.163, 1.286, 0.18, 0.081, 0.145, 0.066, black)
  r(-0.166, 1.278, 0.217, 0.064, 0.074, 0.029, gear)
  cord([-0.146, 1.432, 0.196], [-0.196, 1.62, 0.039], 0.007, rubber)
  cord([-0.196, 1.62, 0.039], [-0.126, 1.6, -0.077], 0.008, rubber)
  r(0.189, 1.106, 0.127, 0.097, 0.178, 0.115, web).rotation.x = -0.23
  r(0.189, 1.159, 0.176, 0.095, 0.045, 0.038, gear)
  cord([-0.098, 1.407, 0.146], [0.115, 1.407, 0.146], 0.014, rubber)

  for (let i = -1; i <= 1; i++) {
    r(i * 0.092, 1.117, -0.189, 0.089, 0.172, 0.078, web)
    b(i * 0.092, 1.158, -0.229, 0.083, 0.044, 0.019, gear)
    b(i * 0.092, 1.114, -0.239, 0.018, 0.076, 0.012, black)
  }
  loft(
    torso,
    [
      [0.93, 0, 0.055, 0.206, 0.15],
      [1.005, 0, 0.04, 0.204, 0.146],
    ],
    black,
  )
  for (let i = 0; i < 10; i++) {
    let a = i * 0.628
    b(0.198 * Math.sin(a), 0.965, 0.045 + 0.15 * Math.cos(a), 0.084, 0.091, 0.043, gear).rotation.y = a
  }
  // Hood, helmet shell, ear cups, goggle lenses, nose bridge and microphone.
  // Separate the head at the base of the neck. Keep the collar on the chest.
  for (let j = 0; j < 3; j++)
    oval(torso, 0, 1.435 + j * 0.025, -0.091, 0.126, 0.044, 0.115, gear).rotation.z = j * 0.19
  const first = torso.children.length
  loft(
    torso,
    [
      [1.39, 0, -0.082, 0.087, 0.079],
      [1.47, 0, -0.092, 0.086, 0.084],
      [1.507, 0, -0.135, 0.081, 0.083],
      [1.56, 0, -0.125, 0.097, 0.103],
      [1.626, 0, -0.11, 0.104, 0.119],
      [1.721, 0, -0.1, 0.1, 0.105],
    ],
    black,
  )
  loft(
    torso,
    [
      [1.628, 0, -0.086, 0.131, 0.143],
      [1.662, 0, -0.095, 0.145, 0.157],
      [1.727, 0, -0.091, 0.141, 0.153],
      [1.78, 0, -0.092, 0.115, 0.127],
      [1.802, 0, -0.09, 0.071, 0.085],
      [1.81, 0, -0.09, 0.012, 0.014],
    ],
    gear,
    16,
  )
  // Helmet rim and adjustable rear band.
  for (let j = 0; j < 18; j++) {
    let a = (j * Math.PI) / 18,
      b = ((j + 1) * Math.PI) / 18
    const rim = (t, h, r) => [
      Math.cos(t) * r,
      h - 0.012 * Math.sin(t),
      -0.09 + Math.sin(t) * (r + 0.011),
    ]
    cord(rim(a, 1.655, 0.145), rim(b, 1.655, 0.145), 0.011, black)
    cord(rim(a, 1.684, 0.144), rim(b, 1.684, 0.144), 0.008, web)
  }
  r(0, 1.662, 0.066, 0.113, 0.047, 0.024, rubber)
  r(0, 1.67, 0.081, 0.072, 0.019, 0.008, web)
  for (let side of [-1, 1]) {
    cord([0.079 * side, 1.649, 0.042], [0.071 * side, 1.585, -0.012], 0.011, black)
    r(0.057 * side, 1.74, 0.042, 0.046, 0.022, 0.012, seam).rotation.y = side * 0.39
    r(0.087 * side, 1.691, 0.041, 0.032, 0.033, 0.015, black).rotation.y = side * 0.63
    oval(torso, 0.087 * side, 1.69, 0.049, 0.007, 0.007, 0.008, trim)
  }
  oval(torso, 0, 1.662, -0.17, 0.147, 0.031, 0.118, black)
  b(0, 1.717, -0.252, 0.066, 0.086, 0.036, steel)
  b(0, 1.729, -0.273, 0.047, 0.032, 0.018, black)
  b(0, 1.59, -0.235, 0.028, 0.036, 0.025, steel)
  oval(torso, 0.062, 1.511, -0.234, 0.029, 0.016, 0.017, black)
  rod(torso, vec(0.137, 1.572, -0.114), vec(0.069, 1.515, -0.235), 0.006, steel)
  for (let s of [-1, 1]) {
    oval(torso, 0.051 * s, 1.608, -0.217, 0.064, 0.043, 0.032, 0x10161a).rotation.y = -s * 0.21
    oval(torso, 0.051 * s, 1.611, -0.232, 0.056, 0.031, 0.024, enemy ? 0xed681b : 0x42798e).rotation.y =
      -s * 0.23
    b(0.051 * s, 1.623, -0.255, 0.066, 0.006, 0.005, 0xffdda3).rotation.y = -s * 0.23
    oval(torso, 0.129 * s, 1.599, -0.084, 0.039, 0.072, 0.064, black)
    oval(torso, 0.152 * s, 1.599, -0.088, 0.023, 0.051, 0.046, web)
    b(s * 0.134, 1.691, -0.108, 0.024, 0.045, 0.156, steel)
    // Stitched ear pads and a short, curved band across the crown.
    for (let i = 0; i < 7; i++) {
      const a = i * 0.267
      const line = (t) => [
        s * (0.149 * Math.cos(t)),
        1.625 + 0.188 * Math.sin(t),
        -0.093 + 0.016 * Math.sin(2 * t),
      ]
      cord(line(a), line(a + 0.267), 0.009, web)
    }
    r(0.119 * s, 1.604, -0.043, 0.021, 0.087, 0.075, gear)
    oval(torso, 0.17 * s, 1.594, -0.084, 0.01, 0.033, 0.032, trim)
    oval(torso, 0.179 * s, 1.594, -0.084, 0.004, 0.024, 0.024, rubber)
    r(0.055 * s, 1.709, 0.06, 0.043, 0.014, 0.008, band)
  }
  const head = group()
  head.add(...torso.children.slice(first))
  ready(head)
  yield
  head.children[0].position.set(0, -1.455, 0.093)
  head.position.set(0, 1.455, -0.093)
  b(-0.153, 1.402, 0.201, 0.02, 0.36, 0.021, black).rotation.z = 0.09
  // Rotate the paired arms around the shoulder line independently of the pack.
  for (const s of [-1, 1]) {
    b(s * 0.13, 1.44, -0.02, 0.074, 0.057, 0.256, web)
    b(s * 0.15, 1.224, 0.268, 0.032, 0.294, 0.021, black).rotation.x = -0.14
    r(s * 0.206, 0.947, 0.061, 0.092, 0.148, 0.156, web)
  }
  const arms = group()
  // Share the same shoulder transform and keep both stances in the
  // packed mesh, so advancing to Edge doesn't rebuild the rig.
  for (const tag of [false, true]) {
    const stance = group()
    for (const s of [-1, 1]) {
      let shoulder = [s * 0.219, 1.378, -0.044],
        elbow = s > 0 ? [0.299, 1.186, -0.207] : [-0.167, 1.172, -0.263],
        fist = tag
          ? s > 0
            ? [0.296, 1.365, -0.424]
            : [-0.275, 1.249, -0.476]
          : s > 0
            ? [0.081, 1.334, -0.315]
            : [0.016, 1.369, -0.576]
      oval(stance, ...shoulder, 0.102, 0.102, 0.11, suit)
      limb(stance, shoulder, elbow, 0.097, 0.074, suit)
      let v = vec(...elbow).sub(vec(...shoulder))
      rod(
        stance,
        vec(...shoulder).addScaledVector(v, 0.24),
        vec(...shoulder).addScaledVector(v, 0.49),
        0.101,
        band,
        0.095,
      )
      oval(stance, ...elbow, 0.078, 0.081, 0.083, gear)
      limb(stance, elbow, fist, 0.074, 0.054, suit)
      oval(stance, ...fist, 0.06, 0.068, 0.076, black)
      if (tag) {
        const [x, y, z] = fist
        const wrist = vec(...elbow).lerp(vec(...fist), 0.67)
        rod(stance, wrist, wrist.clone().lerp(vec(...fist), 0.43), 0.071, rubber, 0.067)
        oval(stance, x - s * 0.042, y + 0.023, z - 0.026, 0.027, 0.034, 0.055, cloth).rotation.x =
          -s * 0.31
        for (let i = 0; i < 4; i++) {
          const h = i - 1.5
          box(
            stance,
            x + s * 0.012,
            y + 0.028 * h,
            z - 0.064 + 0.006 * h * h,
            0.073,
            0.024,
            0.036,
            i === 3 ? steel : rubber,
            true,
          ).rotation.z = s * 0.14
        }
      }
    }
    if (tag) {
      rod(stance, vec(0.296, 1.365, -0.424), vec(0.296, 1.421, -0.595), 0.033, black)
      halo(stance, 0.296, 1.516, -0.618, false)
    } else {
      box(stance, 0.075, 1.408, -0.307, 0.084, 0.105, 0.476, black)
      box(stance, 0.045, 1.409, -0.561, 0.074, 0.078, 0.286, steel)
      box(stance, 0.076, 1.453, -0.23, 0.085, 0.081, 0.153, black)
      box(stance, 0.065, 1.499, -0.382, 0.058, 0.073, 0.1, black)
      box(stance, 0.055, 1.296, -0.436, 0.065, 0.165, 0.088, black).rotation.x = 0.14
      rod(stance, vec(0.045, 1.41, -0.67), vec(0.045, 1.41, -0.851), 0.019, black)
    }
    ready(stance)
    const part = stance.children[0]
    part.position.set(0, -1.378, 0.044)
    part.visible = !tag
    arms.add(part)
  }
  arms.position.set(0, 1.378, -0.044)
  ready(torso)
  torso.add(head, arms)
  yield
  const legs = [-1, 1].map((s) => {
    let thigh = group(),
      calf = group()
    loft(
      thigh,
      [
        [-0.416, 0, 0, 0.083, 0.09],
        [-0.339, 0.006, 0, 0.095, 0.101],
        [-0.308, 0, 0, 0.086, 0.097],
        [-0.27, 0, 0, 0.094, 0.105],
        [-0.17, 0, 0, 0.101, 0.121],
        [-0.08, 0, 0, 0.107, 0.131],
        [0.035, 0, 0, 0.105, 0.125],
      ],
      suit,
    )
    rod(thigh, vec(0, -0.27, 0), vec(0, -0.233, 0), 0.108, gear)
    box(thigh, 0.082 * s, -0.153, 0.036, 0.089, 0.153, 0.14, web, true)
    box(thigh, 0.128 * s, -0.119, 0.036, 0.021, 0.053, 0.142, gear)
    loft(
      calf,
      [
        [-0.41, 0, 0, 0.063, 0.077],
        [-0.323, 0, 0.012, 0.078, 0.081],
        [-0.3, 0, 0.016, 0.069, 0.077],
        [-0.279, 0, 0.017, 0.081, 0.092],
        [-0.192, 0, 0.021, 0.086, 0.098],
        [-0.121, 0, 0.012, 0.085, 0.084],
        [0, 0, 0, 0.076, 0.08],
      ],
      suit,
    )
    oval(calf, 0, 0, 0, 0.082, 0.081, 0.085, suit)
    oval(calf, 0, -0.026, -0.067, 0.076, 0.097, 0.042, gear)
    box(calf, 0, -0.025, -0.104, 0.102, 0.107, 0.03, steel, true)
    rod(calf, vec(0, -0.102, 0), vec(0, -0.074, 0), 0.092, gear)
    // A separate ankle keeps the sole level while the shin bends.
    const boot = group()
    loft(
      boot,
      [
        [-0.48, 0, -0.039, 0.072, 0.142],
        [-0.426, 0, -0.048, 0.075, 0.15],
        [-0.38, 0, -0.006, 0.069, 0.093],
        [-0.31, 0, 0, 0.069, 0.079],
      ],
      gear,
    )
    box(boot, 0, -0.48, -0.046, 0.15, 0.054, 0.285, sole, true)
    for (let i = 0; i < 4; i++)
      box(boot, 0, -0.409 + i * 0.022, -0.119 + i * 0.013, 0.099, 0.01, 0.02, black)
    ready(boot)
    boot.children[0].position.y = 0.39
    boot.position.y = -0.39
    ready(calf)
    ready(thigh)
    calf.position.y = -0.403
    calf.add(boot)
    thigh.add(calf)
    return thigh
  })
  templates[enemy] = { torso, legs }
}
// A rigid joint per vertex keeps each figure at either resolution to one
// draw. The same transforms drive its feet, cloth, reflection and shadow.
function skin(shapes) {
  const merged = mergeGeometries(shapes)
  const bones = new Uint8Array(merged.attributes.position.count)
  let base = 0
  for (const [i, shape] of shapes.entries()) {
    const n = shape.attributes.position.count
    // The wearable pieces and shadow instances still need their own local
    // indices. Let them share the packed vertex storage with the full rig.
    for (const [name, attribute] of Object.entries(shape.attributes)) {
      const stride = attribute.itemSize
      attribute.array = merged.attributes[name].array.subarray(base * stride, (base + n) * stride)
    }
    bones.fill(i, base, base + n)
    base += n
  }
  merged.setAttribute('joint', new T.BufferAttribute(bones, 1))
  merged.boundingSphere = new T.Sphere(vec(0, 0.84, 0), 1.52)
  return merged
}
let shadowMap
export function footShadow(p) {
  if (!shadowMap) {
    let c = document.createElement('canvas')
    c.width = c.height = 64
    let g = c.getContext('2d'),
      f = g.createRadialGradient(32, 32, 2, 32, 32, 32)
    f.addColorStop(0, '#050912bf')
    f.addColorStop(0.55, '#05091255')
    f.addColorStop(1, '#05091200')
    g.fillStyle = f
    g.fillRect(0, 0, 64, 64)
    shadowMap = new T.CanvasTexture(c)
  }
  let blob = mesh(
    new T.PlaneGeometry(1.3, 1.14),
    new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
    p,
    0,
    0.018,
    0,
  )
  blob.rotation.x = -Math.PI / 2
  return blob
}
export function soldier(p, enemy, style) {
  // An early click finishes only the missing steps for this team.
  const team = +!!enemy
  while (!builds[team].next().done) {}
  let src = templates[team],
    root = group(p),
    body = src.torso.clone(),
    legs = src.legs.map((a) => a.clone())
  root.add(body, ...legs)
  const blob = footShadow(p)
  // Put the two arm stances at opposite ends of the index buffer.
  // Whichever is active, all visible triangles form one contiguous draw.
  const arms = body.children[2]
  const [standard, tag] = arms.children
  const joints = [standard]
  root.traverse((o) => {
    if (o.isMesh && o.parent !== arms) joints.push(o)
  })
  joints.push(tag)
  // Both meshes are in actor space. Transform each joint relative to the root.
  const pose = joints.map(() => new T.Matrix4())
  const material = new T.MeshStandardMaterial({ vertexColors: true })
  material.userData.pose = pose
  material.userData.thread = insignia(style ?? { tint: enemy ? 0 : 1 })
  const nearGeometry = (src.near ??= skin(joints.map((o) => o.geometry)))
  const farGeometry = (src.far ??= skin(joints.map((o) => o.geometry.userData.distant)))
  const proxy = new T.Mesh(farGeometry, finish(material, 'agent'))
  const inverse = new T.Matrix4()
  proxy.onBeforeRender = () => {
    const hidden = tag.visible ? standard : tag
    const g = hidden.geometry
    const count = (proxy.geometry === nearGeometry ? g : g.userData.distant).index.count
    proxy.geometry.setDrawRange(tag.visible ? count : 0, proxy.geometry.index.count - count)
    inverse.copy(root.matrixWorld).invert()
    for (let i = 0; i < joints.length; i++) pose[i].multiplyMatrices(inverse, joints[i].matrixWorld)
  }
  proxy.receiveShadow = true
  root.add(proxy)
  return {
    root,
    body,
    legs,
    blob,
    proxy,
    nearGeometry,
    farGeometry,
    joints,
    head: body.children[1],
    arms,
  }
}
// The floor under a boot can be one or two treads below the collider.
function tread(a, x, z, arc, blocks) {
  if (a.surface === 'air') return 0
  if (!a.p.y) return a.rise
  const c = Math.cos(a.root.rotation.y),
    s = Math.sin(a.root.rotation.y)
  const px = a.root.position.x + c * x + s * z,
    pz = a.root.position.z + c * z - s * x
  let floor = 0
  for (const { min, max } of blocks) {
    if (max.y <= floor || max.y > a.p.y + 0.25) continue
    // Let the moving toe clear the lip before the sole crosses a riser.
    const outside = Math.max(min.x - px, px - max.x, min.z - pz, pz - max.z)
    if (outside <= 0) floor = max.y
    else if (arc && outside < 0.21) floor = Math.max(floor, max.y - (outside * 1.5) / Math.sqrt(arc))
  }
  return Math.max(-0.78, floor - a.p.y) + a.rise
}

// Solve the hip and knee in the plane of the leg. Counter-rotate the boot
// about the ankle so an idle or planted foot stays flat, even in a crouch.
function legPose(thigh, x, y, z, yaw, toe) {
  const calf = thigh.children[1],
    boot = calf.children[1]
  const upper = -calf.position.y,
    lower = -boot.position.y
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const side = x * c - z * s,
    ahead = -z * c - x * s
  const length = Math.min(upper + lower - 0.0001, Math.max(0.13, Math.hypot(side, y, ahead)))
  const bend = Math.acos((length * length - upper * upper - lower * lower) / (2 * upper * lower))
  const pitch =
    Math.atan2(ahead, Math.hypot(side, y)) +
    Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend))
  const roll = Math.atan2(side, Math.max(0.07, y))
  thigh.rotation.set(pitch, yaw, roll, 'YZX')
  calf.rotation.x = -bend
  boot.rotation.set(bend - pitch, 0, -roll)
  if (toe) boot.rotateX(toe)
  return boot
}

// A fast reach, an arcing follow-through and a longer recovery.
export function tagSweep(pulse) {
  const age = 1 - pulse
  return T.MathUtils.smoothstep(age, 0, 0.2) * (1 - T.MathUtils.smoothstep(age, 0.26, 0.95))
}
export function pose(a, far, blocks, contact, reloadTilt = 0, leanOver = 0, out = 0, tag = false) {
  const m = a.anim,
    t = a.walk,
    plant = m.plant
  m.plant = 0
  const speed = Math.min(1, m.velocity / (2.7 - 1.25 * a.low)) * (1 - m.air)
  const weight = (0.5 + 0.5 * Math.cos(2 * t - 1.14)) * speed
  const side = Math.abs(m.lean)
  const phase = Math.cos(t - 0.88)
  const transfer = -phase * speed
  const dip = (-0.029 * speed - 0.041 * weight - 0.176 * m.downhill) * (1 - 0.57 * a.low) + 0.84 * m.heel
  // Only the first-person body needs independent head and hand visibility.
  const separate = !!leanOver && !far
  if (a.proxy) {
    a.proxy.geometry = far ? a.farGeometry : a.nearGeometry
    a.proxy.visible = !separate
    a.body.visible = a.legs[0].visible = a.legs[1].visible = separate
  }
  // The pelvis stays between the hip joints even at the limits of look pitch.
  // Let the neck and arms finish the turn while the pack follows the spine.
  const rail = m.brace
  const close = m.standOff
  const brace = Math.min(1, rail)
  const angle = T.MathUtils.lerp(
    m.pitch * (m.pitch < 0 ? 0.17 : 0.29) -
      0.12 * a.low -
      0.084 * speed * m.drive -
      0.068 * m.air +
      0.086 * brace,
    0.19,
    leanOver,
  )
  const twist = Math.sin(t) * 0.087 * speed
  const roll = transfer * 0.031 - m.lean * 0.048 - m.turn * 0.09 - m.wallLean * 0.086
  a.body.rotation.set(angle, twist + m.turn * 0.47, roll, 'YXZ')
  // The last supporting foot takes the weight. Fold the rear knee under
  // the hips, then let the shoulders and head follow with a slight delay.
  const sink = out && T.MathUtils.smoothstep(out, 0.085, 0.84)
  const trailing = phase > 0 ? 1 : -1
  if (out) {
    const fold = T.MathUtils.smoothstep(out, 0.18, 1)
    a.body.rotation.x = T.MathUtils.lerp(angle, -0.68, fold)
    a.body.rotation.z += trailing * 0.23 * fold
    a.body.rotation.y -= trailing * 0.17 * fold
  }
  const hip = a.body.position.set(0, -0.92, -0.054).applyQuaternion(a.body.quaternion)
  hip.x += transfer * 0.026
  hip.y += T.MathUtils.lerp(
    0.884 - 0.426 * a.low + dip + Math.sin(m.breath) * 0.007 - 0.023 * m.air - a.alert * 0.16,
    0.503,
    sink,
  )
  hip.z += 0.054 + 0.18 * sink
  const { head, arms } = a
  const glance = 0.029 * Math.sin(0.63 * m.breath) * (1 - speed)
  head.rotation.set(
    0.78 * m.pitch - angle + 0.016 * weight + 0.009 * Math.sin(m.breath) - reloadTilt * 0.14,
    0.51 * m.turn - 0.64 * twist + glance,
    -0.73 * roll + 0.022 * m.turn,
    'YXZ',
  )
  const hurry = T.MathUtils.smoothstep(m.velocity, 4.1, 6.45)
  if (a.animate) a.animate(m.breath / 2.5, t, speed, hurry, a.pulse, m.turn, m.air)
  else {
    const lower = 0.28 * T.MathUtils.smoothstep(a.draw, 0, 0.19) + 0.21 * hurry + 0.11 * m.air
    arms.children[0].visible = !tag
    arms.children[1].visible = tag
    const tap = tag ? tagSweep(a.pulse) : 0
    const pulse = tag ? tap * 0.16 : Math.sin(a.pulse * Math.PI) * a.pulse * 0.11
    arms.rotation.set(
      T.MathUtils.clamp(
        0.88 * m.pitch - angle - lower + pulse + reloadTilt * 0.17 + 0.026 * weight + m.heel,
        -0.63,
        0.86,
      ),
      0.29 * m.turn - 0.55 * twist + 0.13 * hurry - 0.12 * reloadTilt + tap * 0.52,
      -0.65 * roll - 0.12 * hurry - 0.2 * reloadTilt - tap * 0.23,
      'YXZ',
    )
    arms.position.x = 0.023 * m.wallLean
    arms.position.y = 1.378 + 0.035 * rail + 0.024 * Math.max(0, rail - 1)
    arms.position.z = -0.044 + 0.048 * brace - 0.025 * close - tap * 0.057
    arms.rotation.x = T.MathUtils.lerp(
      arms.rotation.x + 0.15 * rail + 0.285 * Math.max(0, rail - 1),
      -1.36,
      close,
    )
    arms.rotation.y -= close * 0.065 + 0.07 * m.wallLean
    arms.rotation.z -= close * 0.06
    if (out) {
      head.rotation.x = T.MathUtils.lerp(head.rotation.x, -0.39, T.MathUtils.smoothstep(out, 0.24, 0.78))
      arms.rotation.x = T.MathUtils.lerp(arms.rotation.x, -0.63, T.MathUtils.smoothstep(out, 0.18, 0.64))
    }
  }
  // During support the sole travels backwards exactly as far as the player
  // moves. A smooth return arc continues that velocity at both ends.
  const support = 0.66 - 0.3 * side - 0.12 * a.low
  const tuck = a.surface === 'air' ? m.air * Math.max(0, 1 - m.descent * 0.14) : 0
  for (let i = 0; i < 2; i++) {
    const thigh = a.legs[i],
      s = i ? 1 : -1
    const distance = ((t / Math.PI + i + 2) % 2) * a.stride
    const u = Math.max(0, (distance - support) / (2 * a.stride - support))
    const advance =
      (support * 0.5 - 0.22 * m.downhill - distance + 2 * a.stride * u * u * (3 - 2 * u)) * speed
    // Land on both feet before lifting the trailing heel again.
    const arc = Math.sin(Math.PI * u) * speed * (1 - T.MathUtils.smoothstep(m.air, 0.19, 0.56))
    // The trailing foot gathers under the hips instead of crossing the lead leg.
    let x = s * Math.max(0.015, 0.17 + side * 0.08 + s * m.lean * advance)
    let z =
      0.036 +
      s * (0.068 * (1 - speed) + 0.158 * side * (1 - 0.3 * a.low)) -
      m.drive * advance -
      s * m.air * 0.253
    let lift =
      arc * (1 - 0.48 * a.low) * (0.197 + 0.13 * (a.stride - 1) + 0.043 * Math.cos(Math.PI * u)) +
      tuck * (i ? 0.235 : 0.14)
    let toe = -0.47 * arc * Math.sin(2 * Math.PI * u) - 0.37 * tuck
    thigh.position.set(s * 0.102 + 0.026 * transfer, 0.886 - 0.39 * a.low + dip, 0.04)
    const yaw = -s * (0.11 + 0.27 * a.low) - 0.2 * m.lean
    if (sink) {
      const back = trailing === s
      thigh.position.y = T.MathUtils.lerp(thigh.position.y, 0.505, sink)
      thigh.position.z += 0.18 * sink
      x = T.MathUtils.lerp(x, s * 0.184, sink)
      z = T.MathUtils.lerp(z, back ? 0.61 : -0.115, sink)
      toe = T.MathUtils.lerp(toe, back ? -0.78 : 0, sink)
      lift *= 1 - sink
      // Roll the rear boot around its toe without sinking the tip.
      if (back) lift += 0.184 * Math.sin(0.78 * sink) - 0.117 * (1 - Math.cos(0.78 * sink))
    }
    const center = 0.046 * Math.cos(toe) + 0.117 * Math.sin(toe)
    const heel = tread(a, x - center * Math.sin(yaw), z - center * Math.cos(yaw), arc, blocks)
    const boot = legPose(
      thigh,
      x - thigh.position.x,
      thigh.position.y - 0.117 - lift - heel,
      z - thigh.position.z,
      yaw,
      toe,
    )
    // A remote player's interpolated height only approaches zero.
    if (
      contact &&
      !far &&
      (a.surface === 'grass' || a.surface === 'wet') &&
      (plant === s || plant === 'both')
    ) {
      const force = plant === 'both' ? 1.3 : Math.min(1.11, 0.36 + 0.126 * a.speed)
      contact(boot.localToWorld(vec(0, -0.117, -0.046)), force)
    }
  }
}
