import assert from 'node:assert/strict'
import { motion } from '../party-state.js'
import { Party } from '../party.js'
import app from '../worker.js'
import { lineup, member, rules } from '../party-rules.js'
import { Room, roomID } from '../link.js'
import { adapter as DB } from './db.mjs'

// Four friends exceed the preferred 3v3. In co-op they stay together
// and play four bots. In a friends-only game they split evenly.
const group = ['Dawn', 'Reef', 'Dawn', 'Echo'].map((name) => member({ name }))
const crew = lineup(rules({ size: 3 }), group)
assert.deepEqual(
  crew.map((p) => p.team),
  [0, 0, 0, 0, 1, 1, 1, 1],
)
assert.deepEqual(
  crew.filter((p) => !p.bot).map((p) => p.name),
  ['Dawn', 'Reef', 'Dawn 2', 'Echo'],
)
assert.equal(new Set(crew.map((p) => p.name)).size, 8)
const small = lineup(rules({ teams: 'private' }), group)
assert.deepEqual(
  small.map((p) => p.team),
  [0, 1, 0, 1],
)

const marathon = rules({ mode: 2, teams: 'private' })
assert.equal(marathon.mode, 2)
assert.deepEqual(
  lineup(marathon, group).map((p) => p.team),
  [0, 1, 2, 3],
)

// A returning guest sees the last host update even if the host then goes quiet.
const party = new Party(roomID(), {}, { start() {}, write() {} })
assert.equal(party.heldSeat, undefined)
const landing = [1, 2, 3, 0, 0, 0, 4, 5, 1, 0, 12, 2, 0, 0]
assert.equal(motion(landing, 12).surface, 'air')
assert.equal(motion(landing, 12).impact.surface, 'stone')
for (const bad of [-1, 0.5, 6]) {
  assert.equal(motion(landing.slice(0, 10).with(7, bad), 12), null)
  assert.equal(motion(landing.with(13, bad), 12), null)
}
const linkToHost = new Room(roomID(), 0, 'Reef', (s) => party.fromHost(s), assert.fail)
linkToHost.party = party.id
party.links.push(linkToHost)
party.ready = true
const realNow = Date.now
let now = Date.now()
try {
  Date.now = () => now
  linkToHost.post = async () => ({
    age: 2000,
    state: JSON.stringify({
      seq: 1,
      mode: 'game',
      match: 1,
      revision: 0,
      rules: { map: 0 },
      members: group,
      you: 1,
      body: { hold: -3, held: [1, 11] },
    }),
  })
  await linkToHost.poll()
  assert.deepEqual(party.heldSeat, [1, 9])
  now += 6000
  assert.deepEqual(party.heldSeat, [1, 3])
  now += 22000
  assert.equal(party.heldSeat, undefined)
} finally {
  linkToHost.detach()
  Date.now = realNow
}

const host = { id: roomID(), key: roomID() }
const seat = () => ({ party: host.id, id: roomID(), key: roomID() })
async function send(user, action, extra = {}, status = 200) {
  const req = new Request('https://game.test/duel', {
    method: 'POST',
    headers: { Origin: 'https://game.test', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...user, action, ...extra }),
  })
  const res = await app.fetch(req, { DB })
  assert.equal(res.status, status, action)
  return res.json()
}
await send(host, 'party-create', { map: 3 })
const players = Array.from({ length: 5 }, seat)
for (const guest of players) assert.equal((await send(guest, 'join')).map, 3)
await send(seat(), 'join', {}, 409)
const list = (seq, open) => send(host, 'party-list', { seq, open })
assert.deepEqual((await list(1, true)).seats.sort(), players.map((p) => p.id).sort())

// One party link going quiet must not replace another guest's updates.
const [amy, sam] = players
const link = { ...amy, key: host.key }
await send(amy, 'sync', { seq: 1, state: 'Amy', signal: 'answer-A' })
await send(sam, 'sync', { seq: 1, state: 'Sam', signal: 'answer-S' })
const world = 'a'.repeat(3000)
const packet = await send(link, 'sync', { host: true, seq: 1, state: world, signal: 'offer-A' })
assert.equal(packet.state, 'Amy')
assert.equal(packet.signal, 'answer-A')
assert.equal((await send(amy, 'sync', { seq: 2, state: 'Amy' })).state, world)
assert.equal((await send(sam, 'sync', { seq: 2, state: 'Sam' })).signal, null)

await list(2, false)
// A new document resumes the same seat in a locked match. Even if the
// old document's keepalive arrives later, play must stay live.
await send(amy, 'sync', { seq: 4, state: 'playing again' })
await send(amy, 'sync', { seq: 3, state: 'waiting' }, 410)
assert.equal((await send(link, 'sync', { host: true, seq: 2, state: world })).state, 'playing again')
await send(amy, 'leave')
await send(seat(), 'join', {}, 409)
assert.equal((await list(3, true)).seats.length, 4)
const extra = seat()
await send(extra, 'join')
await send(host, 'party-close')
await send(extra, 'sync', { seq: 1, state: 'back' }, 410)
await send(seat(), 'join', {}, 409)
console.log('PASS • six-person party, separate relay streams, locked game, reopened seat and host exit')
