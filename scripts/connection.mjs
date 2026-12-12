import { Room } from '../link.js'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
let received = [],
  errors = [],
  requests = 0
const r = new Room(
  null,
  3,
  'host',
  (s) => received.push(s),
  (e) => errors.push(e),
)
const packet = (seq) => JSON.stringify({ mode: 'game', name: 'other', seq })
r.dc = { readyState: 'open', bufferedAmount: 0, send() {}, close() {} }
r.post = async () => {
  requests++
  return { state: packet(requests), age: 0 }
}
r.consume(packet(2), true)
r.consume(packet(1))
r.consume(packet(2))
assert.equal(received.length, 1)
assert.equal(r.direct, true)
await r.poll()
assert.equal(r.sleeping, true)
assert.equal(requests, 1)
r.startUpdates()
try {
  r.dc.readyState = 'closed'
  for (let i = 0; i < 30 && requests === 1; i++) await wait(20)
  assert.equal(r.direct, false)
  assert.equal(requests, 2)
  assert.equal(r.sleeping, false)
  assert.deepEqual(errors, [])
} finally {
  r.manual = true
  r.close()
}
console.log('PASS • stale packets ignored, direct session sleeps, relay wakes on disconnect')

for (const hp of [100, 200, 500]) {
  const host = new Room(null, 1, 'Blue', () => {}, assert.fail, hp)
  const guest = new Room(host.id, 1, 'Red', () => {}, assert.fail, 100)
  assert.equal(guest.hp, null)
  guest.consume(host.packet())
  assert.equal(guest.hp, hp)
  host.consume(JSON.stringify({ mode: 'lobby', maxHP: 500, seq: 1 }))
  assert.equal(host.hp, hp)
  guest.consume(JSON.stringify({ mode: 'game', maxHP: 100, seq: 2 }))
  assert.equal(guest.hp, hp)
}
console.log('PASS • 100%, 200% and 500% room health stays locked to the host')
