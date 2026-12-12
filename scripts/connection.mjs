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
