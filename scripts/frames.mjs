import assert from 'node:assert/strict'
import { Room } from '../link.js'

// Drive the browser entry point with a pending duel and a standard controller.
const canvas = new Proxy(() => canvas, {
  get: (_, key) => key === 'createImageData' ? () => ({ data: [] }) : canvas,
})
const elements = new Map()
function element(id) {
  return Object.assign(new EventTarget(), {
    id, firstElementChild: { dataset: {} }, style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    hasAttribute: () => false, setAttribute() {}, after() {}, getContext: () => canvas,
    querySelectorAll: () => [], querySelector: (selector) => selector === '#back' ? $('back') : null,
    contains: () => false, scrollIntoView() {}, focus() {}, click() { this.onclick() },
  })
}
function $(id) {
  if (!elements.has(id)) elements.set(id, element(id))
  return elements.get(id)
}
const queue = []
Object.assign(globalThis, {
  window: globalThis, innerWidth: 900, innerHeight: 600, devicePixelRatio: 1,
  location: new URL('http://localhost/?duel=' + 'a'.repeat(32)),
  history: { replaceState() {} }, isSecureContext: false,
  matchMedia: () => ({ matches: true }), addEventListener() {}, Path2D: class {},
  document: Object.assign(element(), {
    documentElement: element(), hasFocus: () => true, getElementById: $,
    createElement: element, createElementNS: element,
  }),
  requestAnimationFrame: (cb) => queue.push(cb),
})
let room, polls = 0, time = 0, broken = false
Room.prototype.open = function () {
  room = this
  return new Promise(() => {})
}
const failure = new Error('Frame failed')
const back = { pressed: false }
const pad = {
  connected: true, index: 0, mapping: 'standard', buttons: [null, back],
  get axes() {
    if (broken) throw failure
    return [0, 0, 0, 0]
  },
}
navigator.getGamepads = () => {
  polls++
  return [pad]
}
await import('../game.js')
$('make').click()
const log = console.error
console.error = (error) => {
  if (error !== failure) throw error
}
function step() {
  time += 16
  polls = 0
  for (const cb of queue.splice(0)) cb(time)
  assert.equal(polls, 1, 'one controller poll per frame')
}
function interrupt() {
  broken = true
  step()
  step()
  assert.doesNotMatch($('panel').innerHTML, /Game interrupted/)
  step()
  broken = false
  assert.match($('panel').innerHTML, /Game interrupted/)
  assert.equal($('dialog').hidden, false)
}
// A late disconnect replaces the interruption dialog before the player can close it.
interrupt()
room.fail('Disconnected')
assert.equal($('reason').textContent, 'Disconnected')
$('go').click()
step()
assert.equal($('dialog').hidden, true)

// The first press activates the pad. The second closes the dialog.
interrupt()
back.pressed = true
step()
back.pressed = false
step()
back.pressed = true
step()
assert.equal($('dialog').hidden, true)
assert.equal($('home').inert, false)
step()
console.error = log
console.log('PASS • menu recovery after a disconnect and controller dismissal')
