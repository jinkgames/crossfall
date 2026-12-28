import assert from 'node:assert/strict'
import * as fx from '../audio.js'

// The device clock stands still until the browser grants a resume.
const param = {
  setTargetAtTime() {}, setValueAtTime() {}, setValueCurveAtTime() {},
  linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
}
const sources = []
function node() {
  return {
    gain: { ...param }, frequency: { ...param }, detune: { ...param }, playbackRate: {},
    delayTime: {}, Q: {}, ratio: {}, knee: {}, threshold: {}, attack: {}, release: {},
    connect(next) {
      this.output = next
      return next
    },
    disconnect() { this.disconnected = true },
    start() { sources.push(this) },
    stop(at = 0) { this.stopAt = at },
    setPeriodicWave() { this.strings = true },
  }
}
let gate, attempts = 0
const device = {
  state: 'suspended', currentTime: 1, sampleRate: 8000,
  createDynamicsCompressor: node, createWaveShaper: node, createGain: node,
  createBiquadFilter: node, createBufferSource: node, createOscillator: node,
  createDelay: node, createPeriodicWave: node,
  createBuffer: (_, size) => ({ getChannelData: () => new Float32Array(size) }),
  resume() {
    attempts++
    gate = Promise.withResolvers()
    return gate.promise
  },
  async suspend() { this.state = 'suspended' },
}
globalThis.window = { AudioContext: class { constructor() { return device } } }
globalThis.document = { hidden: false }
const gestures = new Map()
globalThis.addEventListener = (type, handler) => gestures.set(type, handler)
Object.defineProperty(navigator, 'userActivation', { value: { hasBeenActive: false } })
fx.air(true, 2)
// Gamepad input can start the game and keep arriving before the first key or tap.
fx.init()
fx.init()
gestures.get('click')({ isTrusted: false })
assert(fx.awaitingInput)
assert.equal(attempts, 0)
navigator.userActivation.hasBeenActive = true
gestures.get('keydown')({ isTrusted: true, repeat: false })
assert.equal(attempts, 1)
const denied = fx.init()
assert.equal(attempts, 1)
gate.reject(new Error('blocked'))
await denied
assert(fx.awaitingInput)
fx.tone()
assert.equal(sources.length, 0)
gestures.get('pointerup')({ isTrusted: true })
assert.equal(attempts, 2)
const cold = fx.init()
device.state = 'running'
fx.tone()
assert.equal(sources.length, 0)
gate.resolve()
await cold
assert(!fx.awaitingInput)
assert(sources.length > 0)
fx.listen({ x: 0, y: 0, z: 0 }, 0, {}, 10)
const breath = sources.at(-1)
assert(!breath.loop)
assert.equal(breath.stopAt, undefined)
fx.air(true, 1)
assert.equal(breath.stopAt, 0)
fx.suspend()
const count = sources.length
const waking = fx.init()
fx.init()
assert.equal(attempts, 3)
device.state = 'running'
fx.tone()
assert.equal(sources.length, count)
gate.resolve()
await waking
fx.score(0, 2)
const strings = sources.filter((s) => s.strings)
assert(strings.length >= 2)
const [a, b] = strings
a.onended()
assert(a.disconnected && !a.output.disconnected)
b.onended()
assert(b.disconnected && a.output.disconnected)
device.state = 'interrupted'
const before = sources.length
fx.tone()
fx.listen({ x: 0, y: 0, z: 0 }, 0, {}, 0)
assert.equal(sources.length, before)
console.log('PASS • audio unlock, serialized resume, ambient shutdown and string cleanup')
