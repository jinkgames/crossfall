import assert from 'node:assert/strict'
import { seatPad } from '../couch.js'
import { Room } from '../link.js'
import { Roster } from '../roster.js'

const events = new EventTarget()
globalThis.addEventListener = events.addEventListener.bind(events)
globalThis.window = globalThis
globalThis.location = new URL('file:///pad.html?pad=AAAAAAAAAAAAAAAAAAAAAA')
const elements = new Map()
globalThis.document = Object.assign(new EventTarget(), {
  documentElement: {},
  getElementById(id) {
    if (!elements.has(id))
      elements.set(id, Object.assign(new EventTarget(), { classList: { add() {}, remove() {} }, style: {} }))
    return elements.get(id)
  },
})

class Storage extends Map {
  getItem(key) { return this.get(key) ?? null }
  setItem(key, value) {
    if (this.full) throw new Error('quota')
    this.set(key, value)
  }
  removeItem(key) { this.delete(key) }
}
globalThis.sessionStorage = new Storage()
globalThis.localStorage = new Storage()
const damaged = '{"name":"Blue",'
localStorage.setItem('crossfall-v1', damaged)
const roster = new Roster()
localStorage.full = true
roster.save()
assert.equal(localStorage.getItem('crossfall-v1'), damaged)
localStorage.full = false
roster.save()
assert([...localStorage.values()].includes(damaged))
const saved = () => JSON.parse(localStorage.getItem('crossfall-v1'))
assert.equal(saved().name, 'Rookie')
roster.use({ id: 'cloud', rev: 1, profile: { name: 'Green' } })
roster.settings.vol = 42
localStorage.full = true
roster.save()
localStorage.full = false
roster.save()
assert.equal(saved().vol, 42)
assert.equal(saved().name, 'Rookie')

let input = { held: 0, axes: [0, 0, 0, 0] }
const edges = []
const pad = seatPad(() => input, { padDead: 16 }, (...edge) => edges.push(edge))
pad.read()
input = { held: 130, axes: [1, 0, 0, 1] }
pad.read()
input = null
assert.equal(pad.read(), false)
assert.equal(pad.read(), false)
assert.deepEqual(edges, [[1, true], [7, true], [1, false], [7, false]])
assert.equal(pad.crouch, false)
assert.equal(pad.sprint, false)
assert.deepEqual([pad.move.x, pad.move.rawX, pad.look.y, pad.look.rawY], [0, 0, 0, 0])

const sent = []
let stick
Room.prototype.open = async () => {}
Room.prototype.push = function () {
  const { held, x, y, sprint } = this.source()
  sent.push(held)
  stick = [x, y, sprint]
}
Room.prototype.close = () => sent.push('closed')
await import('../pad.js')
await document.getElementById('padJoin').onclick()
function finger(type, pointerId, id = 'padFire', clientY = 100) {
  const event = Object.assign(new Event(type), { pointerId, clientX: 100, clientY })
  document.getElementById(id).dispatchEvent(event)
}
finger('pointerdown', 6, 'padStick')
finger('pointerdown', 7, 'padStick')
finger('pointermove', 7, 'padStick', 44)
assert.deepEqual(stick, [0, -1, true])
finger('pointerup', 7, 'padStick')
assert.deepEqual(stick, [0, 0, false])
finger('pointermove', 6, 'padStick', 128)
finger('pointerdown', 8, 'padStick')
finger('pointercancel', 8, 'padStick')
assert.deepEqual(stick, [0, 0.5, false])
finger('pointercancel', 6, 'padStick')
assert.deepEqual(stick, [0, 0, false])

finger('pointerdown', 1)
finger('pointerdown', 2)
finger('pointerup', 1)
assert.equal(sent.at(-1), 128)
finger('pointercancel', 2)
assert.equal(sent.at(-1), 0)
finger('pointerdown', 3)
document.hidden = true
document.dispatchEvent(new Event('visibilitychange'))
assert.equal(sent.at(-1), 0)
document.hidden = false
finger('pointerdown', 4)
finger('pointerup', 4)
assert.equal(sent.at(-1), 0)
finger('pointerdown', 5)
events.dispatchEvent(new Event('pagehide'))
assert.deepEqual(sent.slice(-3), [128, 0, 'closed'])

// Exercise the worker through fetch events, with an installed shell and icon.
const scope = 'https://game.test/play/'
const cache = new Map([[scope, 'old'], [scope + 'icon-192.png', 'icon']])
globalThis.caches = {
  open: async () => ({ put: async (url, res) => cache.set(url, await res.text()) }),
  match: async (url) => cache.has(url) && new Response(cache.get(url)),
}
globalThis.self = Object.assign(new EventTarget(), { registration: { scope } })
await import('../pwa/sw.js')
async function load(path, status, mode = 'navigate') {
  globalThis.fetch = async () => new Response('network-' + status, { status })
  let response, update
  self.dispatchEvent(Object.assign(new Event('fetch'), {
    request: { url: scope + path, method: 'GET', mode },
    respondWith(promise) { response = promise },
    waitUntil(promise) { update = promise },
  }))
  const result = await response
  await update
  return result.text()
}
assert.equal(await load('icon-192.png?v=1', 503, 'cors'), 'icon')
assert.equal(await load('index.html?map=annex', 200), 'network-200')
assert.equal(await load('?party=abc', 503), 'network-200')
assert.equal(await load('', 404), 'network-404')
assert.deepEqual([...cache.keys()], [scope, scope + 'icon-192.png'])
console.log('PASS • local save recovery, controller release and offline navigation')
