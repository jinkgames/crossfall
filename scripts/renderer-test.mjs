import { createHash } from 'node:crypto'
import { stops } from '../journey.js'
import { arenas, slug } from '../arenas.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const calls = []
let sceneSize
const targets = new Set([0])
const gpu = {
  geometry(id, view) {
    assert(targets.has(id))
    calls.push(['geometry', id, view])
  },
  target(id, w, h, d, samples) {
    assert(w > 0 && h > 0)
    if (id === 1) sceneSize = [w, h]
    targets.add(id)
  },
  pass(i, id, ...args) {
    assert(targets.has(id))
    assert(args.slice(0, 4).every((t) => targets.has(t)))
    assert(args.every(Number.isFinite))
    calls.push([i, id, ...args])
  },
}
const bytes = readFileSync('scripts/renderer.wasm')
const mod = new WebAssembly.Instance(new WebAssembly.Module(bytes), { gpu }).exports
const mem = new Uint8Array(mod.memory.buffer)
for (let i = 0; i < 5; i++) {
  const p = mod.shader(i)
  assert(p > 0)
  const fragment = new TextDecoder().decode(mem.subarray(p, mem.indexOf(0, p)))
  assert(fragment.includes('gl_FragColor') && fragment.includes('void main()'))
}
mod.clear()
const empty = mod.bake()
const data = mem.subarray(empty, empty + 144 * 192 * 36 * 2)
assert(data.every((x) => x === 0))
mod.clear()
mod.solid(-3, 3, -3, 3, 3.5, 3)
const start = performance.now()
mod.bake()
const cost = performance.now() - start
const probe = (x, y, z) => 2 * ((3 * y * 192 + 3 * z + 96) * 144 + 3 * x + 72)
assert(data[probe(0, 3, 0)] > 0)
assert(data[probe(0, 2, 0) + 1] > 110)
assert.equal(data[probe(0, 5, 0) + 1], 0)
assert.equal(data[probe(11, 2, 11) + 1], 0)
for (const { grade } of arenas)
  for (let mode = 0; mode <= 3; mode++) {
    calls.length = 0
    mod.frame(845, 391, mode, grade, 1, 1)
    assert.deepEqual(calls[0], ['geometry', mode ? 1 : 0, 1])
    const scattering = mode >= 2 && [1, 2, 4].includes(grade)
    assert.equal(calls.length, mode ? (scattering ? 8 : 7) : 1)
    if (scattering) assert.deepEqual(calls[1].slice(0, 3), [4, 7, 1])
    assert.equal(calls.at(-1)[1], 0)
  }
// A minimized window can pass through a single backing pixel and return
// at a different scale. Each HDR frame needs a full-size world target.
for (const size of [[1280, 720], [1, 1], [1, 381], [960, 540]]) {
  sceneSize = null
  mod.frame(...size, 2, 1, 1, 1)
  assert.deepEqual(sceneSize, size)
}
for (const invalid of [
  [640, 360, 2, 99],
  [640, 360, 2, -1],
  [0, 360, 2, 2],
  [640, 0, 2, 2],
]) {
  calls.length = 0
  mod.frame(...invalid, 1, 1)
  assert.deepEqual(calls, [['geometry', 0, 1]])
}
assert(readFileSync('dist/index.html', 'utf8').includes(bytes.toString('base64')))
console.log(
  'PASS • C++ ambient volume, HDR frame graph and direct fallback. Example bake took ' +
    cost.toFixed(1) +
    ' ms.',
)

const triangles = new Float32Array(mod.memory.buffer, mod.model_begin(), 9)
triangles.set([-0.1, 0, -0.1, 0.1, 0, -0.1, 0, 0, 0.1])
const mask = new Uint8Array(mod.memory.buffer, mod.model_add(1), 96 * 96 * 192)
assert.equal(mask[65 + 96 * (44 + 96 * 136)], 255)
assert.equal(mask[65 + 96 * (45 + 96 * 136)], 0)
assert.equal(mod.model_add(8193), 0)
assert.equal(mod.model_add(-1), 0)
// The centre of the flat triangle fills four of the eight cells.
const half = new Uint8Array(mod.memory.buffer, mod.model_finish(), 48 * 48 * 96)
assert.equal(half[32 + 48 * (22 + 48 * 68)], 128)
assert.equal(half[32 + 48 * (23 + 48 * 68)], 0)
mod.model_begin()
assert(mask.every((v) => !v))
console.log('PASS • close-up volume, triangle coverage, bounds and reset')

// The shipped mesh path must retain panel dimensions, baked tints, texture
// coordinates, and the two disjoint glove weights, including alternate kits.
const stub = new Proxy(() => stub, {
  get: (o, k) => (k === 'canvas' ? {} : k === 'createImageData' ? () => ({ data: [] }) : stub),
})
global.document = { createElement: () => ({ getContext: stub }) }
const T = await import('three')
const { group, box, bake } = await import('../world.js')
const { gun } = await import('../models.js')
const parts = group(),
  tex = new T.Texture()
for (const i of [0, 1]) {
  const mat = new T.MeshStandardMaterial({ map: tex, color: i ? 0xff0000 : 0x00ff00 })
  box(parts, i * 5, 1, 0, 2, 3, 4, mat)
}
bake(parts, true)
assert.equal(parts.children.length, 1)
const geom = parts.children[0].geometry
assert.equal(geom.index.count, 72)
assert.equal(geom.attributes.position.count, 48)
assert.equal(geom.attributes.color.getY(0), 1)
assert.equal(geom.attributes.color.getX(24), 1)
assert.equal(geom.attributes.margin.getX(0) + geom.attributes.margin.getY(0), 4)
assert.equal(geom.attributes.position.getX(24) - geom.attributes.position.getX(0), 5)
const { weapons } = await import('../armory.js')
for (const [k, item] of weapons.entries()) {
  const primary = !!item.cap && !item.side
  const model = gun(k)
  const g = model.children[0].geometry
  const weights = g.attributes.armIndex.array
  assert(weights.includes(1))
  assert.equal(weights.includes(2), primary)
  assert(g.index.array.every((i) => i < weights.length))
  assert(g.attributes.position.array.every(Number.isFinite))
  assert.equal(model.children.length, primary ? 2 : 1)
}
const page = readFileSync('dist/index.html', 'utf8')
for (const map of arenas.map(slug)) {
  assert(page.includes(readFileSync('screens/previews/level-' + map + '.jpg').toString('base64')))
}
console.log('PASS • indexed batches, all first-person models, embedded arena previews')

const { world } = await import('../world.js')
const journey = new Set(stops.map((stop) => stop.map))
for (const map of new Set([...arenas.keys(), ...journey])) {
  assert(arenas[map], 'missing journey arena ' + map)
  const { root, animate } = world(new T.Scene(), map, !journey.has(map))
  animate?.(1.7)
  root.updateMatrixWorld(true)
  let meshes = 0
  root.traverse((o) => {
    if (!o.isMesh) return
    meshes++
    assert(o.matrixWorld.elements.every(Number.isFinite), 'invalid transform on map ' + map)
    const g = o.geometry
    assert(g.attributes.position.array.every(Number.isFinite), 'invalid vertex on map ' + map)
    if (g.index)
      assert(
        g.index.array.every((i) => i < g.attributes.position.count),
        'invalid index on map ' + map,
      )
  })
  assert(meshes > 0)
}
console.log('PASS • animated scene transforms, vertex positions and indices in all arenas')

// Reference bake from the original two passes, including both solid and open cells.
const { bakeRadiance } = await import('../radiance.js')
const block = new T.Box3(new T.Vector3(-2, 0, -2), new T.Vector3(2, 4, 2))
const light = bakeRadiance([block])
assert.equal(
  createHash('sha256').update(light.image.data).digest('hex'),
  '2a06f74f8f3994f81d75b76f8bcec04dc51674f48a98a7800483a89e2ff466d6',
)

const { fireflies } = await import('../fireflies.js')
const { vision } = await import('../vision.js')
for (const wish of [0, 2, 3]) {
  const scene = new T.Scene()
  const motes = !wish && fireflies(scene)
  const show = wish ? vision(scene, wish) : (_, k) => motes.draw({ t: 0, at: k && new T.Vector3() })
  const batches = []
  scene.traverse((o) => { if (o.isInstancedMesh) batches.push(o) })
  show(true, 0.5)
  assert(batches.some((o) => o.count > 0))
  const uploads = batches.map((o) => [o.instanceMatrix.version, o.instanceColor?.version])
  show(true, 0)
  for (const [i, o] of batches.entries()) {
    assert.equal(o.count, 0)
    assert.deepEqual([o.instanceMatrix.version, o.instanceColor?.version], uploads[i])
  }
}
