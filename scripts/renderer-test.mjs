import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const calls = []
const targets = new Set([0])
const gpu = {
  geometry(id, view) {
    assert(targets.has(id))
    calls.push(['geometry', id, view])
  },
  target(id, w, h, d, samples) {
    assert(w > 0 && h > 0)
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
for (let i = 0; i < 4; i++) {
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
for (let map = 0; map < 5; map++)
  for (let mode = 0; mode <= 3; mode++) {
    calls.length = 0
    mod.frame(845, 391, mode, map, 1, 1)
    assert.deepEqual(calls[0], ['geometry', mode ? 1 : 0, 1])
    assert.equal(calls.length, mode ? 7 : 1)
    assert.equal(calls.at(-1)[1], 0)
  }
assert(readFileSync('dist/index.html', 'utf8').includes(bytes.toString('base64')))
console.log(
  'PASS • C++ ambient volume, HDR frame graph and direct fallback. Example bake took ' +
    cost.toFixed(1) +
    ' ms.',
)
