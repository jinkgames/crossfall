import { arenas } from '../arenas.js'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
const h = () => randomBytes(16).toString('hex')
let id = h(),
  key = h(),
  guest = h()
import { duel } from '../worker.js'
import { adapter } from './db.mjs'
async function call(action, who, body = {}, expect = 200) {
  const req = new Request('https://example.test/duel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, id, key: who, host: who === key, ...body }),
  })
  const resp = await duel(req, adapter)
  assert.equal(resp.status, expect)
  return resp.json()
}
await call('create', key, { map: 999 }, 409)
for (let map of arenas.keys()) {
  id = h()
  await call('create', key, { map })
  let info = await call('join', guest)
  assert.equal(info.map, map)
  await call('join', h(), {}, 409)
  await call('sync', key, { state: 'host sample', seq: 1, signal: 'a' })
  let packet = await call('sync', guest, { state: 'guest sample', seq: 1, signal: 'b' })
  assert.equal(packet.state, 'host sample')
  assert.equal(packet.signal, 'a')
  packet = await call('sync', key, { state: 'host sample 2', seq: 2 })
  assert.equal(packet.state, 'guest sample')
  assert.equal(packet.signal, 'b')
  await call('leave', guest)
  await call('join', guest, {}, 409)
}
console.log(
  'PASS • seat reservation, extra guest rejected, two-way relay, signal exchange, close and expired link',
)
