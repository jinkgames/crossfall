import * as T from 'three'
import { bake, group, mesh, rod, vec } from './world.js'
import { oval } from './models.js'

export const ink = 0x1a1930,
  brass = 0xffb553,
  gold = 0xffdf87,
  parchment = 0xffedcb,
  cord = 0x5f3735
export const circle = Math.PI * 2

export function pin(g, x, y, z, r, c, az = 0) {
  const star = group(g)
  star.position.set(x, y, z)
  star.rotation.y = az
  for (let i = 0; i < 4; i++) {
    const a = (i * circle) / 4
    const d = (i % 2 ? 0.77 : 1) * r
    rod(star, vec(0, 0, 0), vec(d * Math.sin(a), d * Math.cos(a), 0), 0.325 * r, c, 0.014 * r, 4)
  }
  return star
}
export function hoop(g, x, y, z, r, t, c, flat = false, n = 24) {
  const band = mesh(
    new T.TorusGeometry(r, t, 6, n),
    new T.MeshStandardMaterial({ color: c }),
    g,
    x,
    y,
    z,
  )
  if (flat) band.rotation.x = Math.PI / 2
  return band
}
export function curve(g, r, c, ...pts) {
  return mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((p) => vec(...p))),
      Math.max(6, pts.length * 2),
      r,
      6,
    ),
    new T.MeshStandardMaterial({ color: c }),
    g,
    0,
    0,
    0,
  )
}
// Build each moving piece around its pivot before joining it to its parent.
// A finished piece is a single draw, including all buttons, seams and edging.
// A soft bounce from the courier’s lantern keeps eyes and embossed
// details legible under the bridge. Only the sewn pieces use this shader.
function lamplit(s) {
  s.fragmentShader = s.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float fold = 1. - clamp(dot(normal, normalize(vViewPosition)),0.,1.);
    float lambert = max(0.,dot(normal, vec3(-.42,.49,.76)));
    vec3 wick = vec3(.52,.371,.223);
    float rim = fold*fold*(.17+.27*max(0.,normal.y));
    float lightLevel = dot(outgoingLight,vec3(.27,.66,.07));
    outgoingLight += wick*(diffuseColor.rgb*(.22+.86*lambert)/(1.+1.77*lightLevel) + rim*(diffuseColor.rgb+.113));
    #include <opaque_fragment>`,
  )
}
export function join(g, parent, x = 0, y = 0, z = 0) {
  bake(g, false)
  for (const part of g.children) {
    part.receiveShadow = true
    if (part.material.isMeshStandardMaterial) part.material.onBeforeCompile = lamplit
  }
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function eyes(g, x, y, z, r, iris = 0x5b3129) {
  const gaze = group()
  for (const s of [-1, 1]) {
    const eye = group(gaze)
    eye.position.x = s * x
    eye.rotation.y = -s * 0.29
    oval(eye, 0, 0, 0.001, r * 0.92, r * 1.21, r * 0.48, ink)
    oval(eye, 0, -r * 0.12, -r * 0.22, r * 0.819, r * 1.095, r * 0.44, 0xfff4db)
    oval(eye, -s * r * 0.098, 0, -r * 0.46, r * 0.664, r * 0.995, r * 0.36, iris)
    oval(eye, -s * r * 0.116, r * 0.166, -r * 0.616, r * 0.558, r * 0.82, r * 0.26, 0x171122)
    oval(eye, r * 0.186, r * 0.518, -r * 0.878, r * 0.214, r * 0.236, r * 0.11, 0xffffff)
    oval(eye, -r * 0.322, -r * 0.44, -r * 0.823, r * 0.118, r * 0.108, r * 0.055, parchment)
  }
  return join(gaze, g, 0, y, z)
}
export function blink(t) {
  const a = t % 4.82
  return 1 - 0.965 * Math.max(0, 1 - Math.abs(a - 3.19) * 10, 1 - Math.abs(a - 0.92) * 16)
}
