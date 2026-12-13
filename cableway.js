import * as T from 'three'
import { group, rod, box, vec, mesh, bake } from './world.js'

// Model a single carrier about its trolley pin. Four instances share the
// same hardware and load. Their transform also locates the rolling sound.
export function cableway(root, wire, cheap) {
  const unit = group()
  const metal = 0x1a302f,
    rust = 0x973815,
    cream = 0xffddb2,
    copper = 0xf19626
  const bar = (a, b, r, c) => rod(unit, vec(...a), vec(...b), r, c, r, cheap ? 6 : 9)
  const brace = (...args) => box(unit, ...args)
  brace(0, -0.283, 0, 0.88, 0.158, 0.319, metal)
  brace(0, -0.556, 0, 0.128, 0.681, 0.153, copper)
  for (const s of [-1, 1]) {
    const x = 0.288 * s
    bar([x, 0.088, -0.13], [x, 0.088, 0.13], 0.167, metal)
    bar([x, 0.088, -0.144], [x, 0.088, 0.145], 0.109, copper)
    for (const t of [-1, 1]) {
      brace(x, -0.098, 0.193 * t, 0.096, 0.484, 0.066, metal)
      bar([0, -0.616, 0], [1.06 * s, -1.646, 0.739 * t], 0.057, metal)
      brace(1.03 * s, -2.164, 0.724 * t, 0.119, 1.098, 0.142, metal)
      brace(0.813 * s, -2.145, 0.796 * t, 0.109, 1.138, 0.084, cream)
    }
  }
  for (const [y, h, c] of [
    [-2.074, 0.813, rust],
    [-2.48, 0.143, copper],
    [-2.257, 0.071, cream],
    [-1.678, 0.114, copper],
  ])
    brace(0, y, 0, 2.128, h, 1.494, c)
  brace(0, -2.634, 0, 2.219, 0.165, 1.686, metal)
  for (const u of [-1, 1]) {
    brace(0, -2.016, 0.751 * u, 0.98, 0.402, 0.033, 0x1f644c)
    if (!cheap)
      for (let j = -2; j <= 2; j++) brace(0.142 * j, -2.004, 0.773 * u, 0.094, 0.184, 0.033, cream)
  }
  const shell = new T.IcosahedronGeometry(1, 0)
  const skin = [0xff9e1b, 0xfa6115, 0xffc52d].map((color) => new T.MeshStandardMaterial({ color }))
  for (let i = -3; i <= 3; i++)
    for (let j = -1; j <= 1; j++)
      mesh(
        shell,
        skin[(i * i + j + 1) % 3],
        unit,
        i * 0.282,
        -1.629 + 0.149 * Math.cos(i * 0.687) + 0.153 * Math.cos(j * 1.676),
        j * 0.364,
      ).scale.setScalar(0.217)
  const batch = bake(unit, false).children[0]
  const carts = new T.InstancedMesh(batch.geometry, batch.material, 4)
  carts.boundingSphere = new T.Sphere(vec(0, 11, 0), 28)
  carts.receiveShadow = true
  root.add(carts)
  const carriers = (root.userData.carriers = Array.from({ length: 4 }, () => new T.Vector3()))
  const dummy = new T.Object3D(),
    span = 45.89,
    peak = 14.138,
    sag = 2.413
  for (const t of [-1, 1]) {
    const p = t * 12.215
    wire([-span / 2, peak, p], [span / 2, peak, p], sag, 0.064)
    wire([-span / 2, peak + 0.694, p], [span / 2, peak + 0.694, p], 1.74, 0.026)
  }
  return (time) => {
    for (let i = 0; i < 4; i++) {
      const s = i < 2 ? -1 : 1
      const t = (time / 22.6 + 0.5 * (i % 2) + (s > 0 ? 0.081 : 0.353)) % 1
      const y = peak - 4 * sag * t * (1 - t)
      const roll = 0.048 * Math.sin(time * 1.917 + 3 * i)
      dummy.position.set((t - 0.5) * span * s, y, 12.215 * s)
      dummy.rotation.set(roll, 0.02 * Math.sin(time * 0.7 + i), 0.043 * Math.sin(time * 1.38 + i * 2.41))
      dummy.updateMatrix()
      carts.setMatrixAt(i, dummy.matrix)
      carriers[i].copy(dummy.position)
    }
    carts.instanceMatrix.needsUpdate = true
  }
}
