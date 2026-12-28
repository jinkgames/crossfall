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
  r.dc.send = () => {
    throw new Error('channel closing')
  }
  for (let i = 0; i < 30 && requests === 1; i++) await wait(20)
  assert.equal(r.direct, false)
  assert.equal(requests, 2)
  assert.equal(r.sleeping, false)
  assert.deepEqual(errors, [])
  r.seen = Date.now() - 36000
  for (let i = 0; i < 30 && !errors.length; i++) await wait(20)
  assert.deepEqual(errors, ['Your friend disconnected.'])
} finally {
  r.manual = true
  r.close()
}
console.log('PASS • stale packets ignored, direct session sleeps, relay wakes on disconnect')

// A direct link can lose one direction. The side that still hears its friend
// keeps relaying until the friend hears it too.
const near = new Room(null, 3, 'near', () => {}, assert.fail)
const far = new Room(near.id, 3, 'far', () => {}, assert.fail)
for (const side of [near, far]) {
  side.dc = { readyState: 'open', bufferedAmount: 0, send() {}, close() {} }
  side.post = async () => ({ state: null, age: 0 })
}
near.consume(far.packet(), true)
await near.poll()
assert.equal(near.direct, true)
assert.equal(near.sleeping, false)
clearTimeout(near.timer)
far.consume(near.packet(), true)
near.consume(far.packet(), true)
await near.poll()
assert.equal(near.sleeping, true)
near.startUpdates()
far.dc.readyState = 'closed'
near.consume(far.packet(), true)
for (let i = 0; i < 30 && near.sleeping; i++) await wait(20)
assert.equal(near.direct, true)
assert.equal(near.sleeping, false)
near.detach()
far.detach()
console.log('PASS • relay wakes and keeps going while a friend cannot hear the direct link')

for (const [hp, gunGame] of [
  [100, false],
  [200, true],
  [500, false],
]) {
  const host = new Room(null, 1, 'Blue', () => {}, assert.fail, hp, gunGame)
  const guest = new Room(host.id, 1, 'Red', () => {}, assert.fail, 100, !gunGame)
  assert.equal(guest.hp, null)
  assert.equal(guest.gunGame, null)
  guest.consume(host.packet())
  assert.equal(guest.hp, hp)
  assert.equal(guest.gunGame, gunGame)
  host.consume(JSON.stringify({ mode: 'lobby', maxHP: 500, gunGame: !gunGame, seq: 1 }))
  assert.equal(host.hp, hp)
  assert.equal(host.gunGame, gunGame)
  guest.consume(JSON.stringify({ mode: 'game', maxHP: 100, gunGame: !gunGame, seq: 2 }))
  assert.equal(guest.hp, hp)
  assert.equal(guest.gunGame, gunGame)
}
// A Classic-only friend understands Gun Game, but would finish halfway
// through a Marathon. Wait for a matching reply before starting.
const marathon = new Room(null, 6, 'Blue', () => {}, assert.fail, 100, 2)
const classic = new Room(marathon.id, 6, 'Red', () => {}, assert.fail, 100, 1)
marathon.consume(classic.packet())
assert.equal(marathon.needsUpdate, false)
classic.consume(marathon.packet())
assert.equal(classic.marathon, true)
classic.state.ready = true
const older = JSON.parse(classic.packet())
delete older.marathon
marathon.consume(JSON.stringify(older))
assert.equal(marathon.needsUpdate, true)
marathon.consume(classic.packet())
assert.equal(marathon.needsUpdate, false)
// A preview server can be older than its client bundle. A fallback to
// Spillway must never start one side of a Foundry duel on the wrong map.
const newer = new Room(null, 1, 'Blue', assert.fail, (error) => errors.push(error))
const fallback = new Room(newer.id, 0, 'Red', assert.fail, assert.fail)
newer.consume(fallback.packet())
assert.match(errors.at(-1), /arena/)
// Sky Mail and duels can both visit Saffron. An invite opened with
// the wrong activity must not put the friends in different games.
const duel = new Room(null, 5, 'Blue', assert.fail, (error) => errors.push(error))
duel.consume(JSON.stringify({ mode: 'lobby', seq: 1, arena: 5, duet: 1 }))
assert.match(errors.at(-1), /different games/)
console.log('PASS • room health and game mode stay locked to the host')

// Two friends can host the same map. Only one of those hosts should
// accept the reply, even if they chose identical names and rules.
const first = new Room(null, 3, 'River')
const next = new Room(null, 3, 'River')
const guest = new Room('manual', 1, 'Sky')
first.localSignal = JSON.stringify({ type: 'offer', sdp: 'v=0\r\ns=Night Line\r\n' })
guest.localSignal = JSON.stringify({ type: 'answer', sdp: 'v=0\r\ns=Reply\r\n' })
const offer = first.connectionCode()
const invite = guest.readCode(offer)
assert.equal(invite.map, 3)
guest.map = invite.map
const reply = guest.connectionCode(invite.duel)
assert.match(next.readCode(reply).error, /another duel/)
assert.match(first.readCode(offer).error, /host code/)
assert.match(guest.readCode(reply).error, /reply/)
assert.equal(first.readCode(reply).sdp, guest.localSignal)

// Earlier downloads sent only the map and description.
const legacy = btoa(JSON.stringify({map: 3, sdp: guest.localSignal}))
assert.equal(first.readCode(legacy).map, 3)
console.log('PASS • direct replies stay with their host and earlier codes still work')

// Invalid replies and failed descriptions leave the relay free to deliver a retry.
const pending = Promise.withResolvers()
first.pc = { setRemoteDescription: () => pending.promise }
for (const bad of ['null', '{}', first.localSignal, '{"type":"answer","sdp":1}'])
  await first.signal(bad)
assert(!first.remoteSignal)
const rejected = first.signal(guest.localSignal)
pending.reject(new Error('invalid SDP'))
await assert.rejects(rejected, /invalid SDP/)
assert(!first.remoteSignal)
const late = Promise.withResolvers()
first.pc = { setRemoteDescription: () => late.promise }
const old = first.signal(guest.localSignal)
first.generation = 7
first.pc = { setRemoteDescription: async () => {} }
const newerReply = JSON.stringify({ type: 'answer', sdp: 'v=0\r\ns=New\r\n', generation: 7 })
await first.signal(newerReply)
late.reject(new Error('old connection'))
await assert.rejects(old, /old connection/)
assert.equal(first.remoteSignal, newerReply)
