import { arenas } from '../arenas.js'
// Local correctness and throughput exercise. Never sends traffic to a site.
import { duel } from '../worker.js'
import { adapter } from './db.mjs'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
const key = () => randomBytes(16).toString('hex')
const rooms = Array.from({ length: 250 }, (_, i) => ({
  id: key(),
  host: key(),
  guest: key(),
  map: i % arenas.length,
}))
const timings = []
async function action(row, host, action, seq) {
  const state = JSON.stringify({ room: row.id, host, seq, mode: 'game', data: 'a'.repeat(320) })
  const start = performance.now()
  const response = await duel(
    new Request('http://localhost/duel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: row.id,
        key: host ? row.host : row.guest,
        host,
        map: row.map,
        action,
        seq,
        state,
      }),
    }),
    adapter,
  )
  const payload = await response.json()
  assert.equal(response.status, 200)
  if (action === 'join') assert.equal(payload.map, row.map)
  if (action === 'sync') {
    timings.push(performance.now() - start)
    if (seq > 1 || !host) {
      const peer = JSON.parse(payload.state)
      assert.equal(peer.room, row.id)
      assert.equal(peer.host, !host)
      assert.equal(peer.seq, host ? seq - 1 : seq)
    }
  }
}
async function batch(fn) {
  for (let i = 0; i < rooms.length; i += 25) await Promise.all(rooms.slice(i, i + 25).map(fn))
}
await batch((row) => action(row, true, 'create'))
await batch((row) => action(row, false, 'join'))
const start = performance.now()
for (let seq = 1; seq <= 20; seq++) {
  await batch((row) => action(row, true, 'sync', seq))
  await batch((row) => action(row, false, 'sync', seq))
}
const duration = performance.now() - start
await batch((row) => action(row, false, 'leave'))
timings.sort((a, b) => a - b)
console.log(
  'PASS • 250 isolated rooms, 500 simulated seats, ' +
    timings.length +
    ' updates, local in-memory SQLite, no network',
)
console.log(
  'Elapsed ' +
    Math.round(duration) +
    ' ms, p95 handler ' +
    timings[Math.floor(0.95 * timings.length)].toFixed(2) +
    ' ms. Not a hosted load test.',
)
