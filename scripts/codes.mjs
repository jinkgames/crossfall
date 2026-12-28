import assert from 'node:assert/strict'
import app, { guessLimit } from '../worker.js'
import { roomID } from '../link.js'
import { database } from './db.mjs'

// Room codes: a party gets a 4-digit code that a friend can type.
// The same /duel endpoint issues, resolves and frees it.
const DB = database()
let clock = Date.now()
const realNow = Date.now
Date.now = () => clock
function request(body, from) {
  const req = new Request('https://game.test/duel', {
    method: 'POST',
    headers: {
      Origin: 'https://game.test',
      'Content-Type': 'application/json',
      ...(from && { 'X-Forwarded-For': from }),
    },
    body: JSON.stringify(body),
  })
  return app.fetch(req, { DB })
}
async function send(body, status = 200, from) {
  const res = await request(body, from)
  const out = await res.json()
  assert.equal(res.status, status, JSON.stringify(body) + ' → ' + JSON.stringify(out))
  return out
}
const host = () => ({ id: roomID(), key: roomID() })
const create = (h) => send({ ...h, action: 'party-create', map: 0 })
const lookup = (code, status, from) => send({ action: 'party-code', code }, status, from)
const join = (h) => send({ party: h.id, id: roomID(), key: roomID(), action: 'join' })

// Issue on create: exactly four digits, kept as text.
const amy = host()
const { code } = await create(amy)
assert.match(code, /^\d{4}$/)
assert.deepEqual(await lookup(code), { party: amy.id })
await join(amy)

// Lookups only accept four digits as text.
for (const bad of ['482', '48210', 'abcd', 4821, null, ' 4821', '٤٨٢١'])
  await send({ action: 'party-code', code: bad }, 400)

// A wrong code is reported in plain words.
const taken = new Set([code])
const free = () => {
  for (let n = 0; ; n++) {
    const c = String(n).padStart(4, '0')
    if (!taken.has(c)) return c
  }
}
const miss = free()
assert.equal(
  (await lookup(miss, 404)).error,
  'No open party has code ' + miss + '. Check the number with your friend, or ask for a new code.',
)

// Busy space: with every code taken, the party still opens, with its link only.
const fill = DB.prepare(
  "INSERT INTO duels(id,hkey,born,arena,htime,guest) VALUES(?,'filler',?,0,?,?)",
)
const fillers = []
for (let n = 0; n < 10000; n++) {
  const c = String(n).padStart(4, '0')
  if (taken.has(c)) continue
  fillers.push(c)
}
DB.batch(fillers.map((c) => fill.bind('c:' + c, clock, clock, roomID())))
const busy = host()
const fallback = await create(busy)
assert.equal(fallback.code, undefined)
assert.equal(fallback.ok, true)
await join(busy)
DB.prepare("DELETE FROM duels WHERE hkey='filler'").bind().run()

// Codes never repeat among live parties.
const parties = [amy]
for (let i = 0; i < 300; i++) {
  const h = host()
  const out = await create(h)
  assert.match(out.code, /^\d{4}$/)
  assert(!taken.has(out.code), 'duplicate code ' + out.code)
  taken.add(out.code)
  parties.push({ ...h, code: out.code })
}
// A code with a leading zero round-trips as text. Among 300 codes one
// starts with 0 except about once in 10^13 runs.
const zero = parties.find((p) => p.code?.startsWith('0'))
assert.deepEqual(await lookup(zero.code), { party: zero.id })

// Full or mid-match: the code exists but can't be joined. Same message as the link.
const full = 'Party full, already playing or offline. Ask the host to reopen the lobby.'
const bea = host()
const beaCode = (await create(bea)).code
await send({ ...bea, action: 'party-list', seq: 1, open: false })
assert.equal((await lookup(beaCode, 409)).error, full)
await send({ ...bea, action: 'party-list', seq: 2, open: true })
assert.deepEqual(await lookup(beaCode), { party: bea.id })
for (let i = 0; i < 5; i++) await join(bea)
assert.equal((await lookup(beaCode, 409)).error, full)

// Close frees the code and deletes its row; only the host can close.
const cal = host()
const calCode = (await create(cal)).code
await send({ id: cal.id, key: roomID(), action: 'party-close' })
assert.deepEqual(await lookup(calCode), { party: cal.id })
await send({ ...cal, action: 'party-close' })
await lookup(calCode, 404)
assert.equal(DB.prepare('SELECT count(*) AS n FROM duels WHERE id=?').bind('c:' + calCode).first().n, 0)

// A silent host answers "offline" but keeps its code until the hour ends.
const dan = host()
const danCode = (await create(dan)).code
clock += 43000
assert.equal((await lookup(danCode, 409)).error, full)
assert.equal(DB.prepare('SELECT count(*) AS n FROM duels WHERE id=?').bind('c:' + danCode).first().n, 1)
await send({ ...dan, action: 'party-list', seq: 1, open: true })
assert.deepEqual(await lookup(danCode), { party: dan.id })

// The hour limit frees it: the next create sweeps the expired rows.
clock += 3600000
await lookup(danCode, 404)
await create(host())
assert.equal(DB.prepare('SELECT count(*) AS n FROM duels WHERE id=?').bind('c:' + danCode).first().n, 0)

// Guess cap: 20 wrong codes a minute from one address. Right codes never count.
clock = Math.ceil(clock / 60000) * 60000 + 1000
const eve = host()
const eveCode = (await create(eve)).code
taken.add(eveCode)
const wrong = []
for (let n = 0; wrong.length < guessLimit + 1; n++) {
  const c = String(n).padStart(4, '0')
  if (!taken.has(c)) wrong.push(c)
}
// Parallel misses from the same address share the 20 attempts.
const visitor = '192.0.2.7'
const burst = await Promise.all(
  Array.from({ length: 30 }, () => request({ action: 'party-code', code: wrong[0] }, visitor)),
)
assert.equal(burst.filter((r) => r.status === 404).length, 20)
assert.equal(burst.filter((r) => r.status === 429).length, 10)
await lookup(eveCode, 429, visitor)

const guesser = '198.51.100.9'
for (let i = 0; i < guessLimit - 1; i++) {
  await lookup(wrong[i], 404, guesser)
  assert.deepEqual(await lookup(eveCode, 200, guesser), { party: eve.id })
}
// With one try left, friends sharing an address can still join together.
const together = await Promise.all([lookup(eveCode, 200, guesser), lookup(eveCode, 200, guesser)])
assert.deepEqual(together, [{ party: eve.id }, { party: eve.id }])
await lookup(wrong[guessLimit - 1], 404, guesser)
// Capped: a right code (typed or from a ?code= link) gets a plain message
// and how many seconds until the minute ends, so the page can retry.
const capped = 'Too many tries right now. Try again in a minute.'
assert.deepEqual(await lookup(wrong[guessLimit], 429, guesser), { error: capped, retry: 59 })
// Only the guesser waits. Another player's right code still works, and so
// does one from a server that passes on no address.
assert.deepEqual(await lookup(eveCode, 200, '203.0.113.5'), { party: eve.id })
assert.deepEqual(await lookup(eveCode), { party: eve.id })
// Making up an earlier address buys no more guesses.
await lookup(eveCode, 429, '203.0.113.5, ' + guesser)
// Nor does moving around one home's IPv6 /56. The next /56 is someone else.
for (let i = 10; i < 10 + guessLimit; i++) await lookup(wrong[0], 404, '2001:db8:0:2' + i + '::1')
await lookup(eveCode, 429, '2001:db8:0:2ff:a:b:c:d')
assert.deepEqual(await lookup(eveCode, 200, '2001:db8:0:300::1'), { party: eve.id })
// A zero written out or folded into :: is the same address block.
for (let i = 1; i <= guessLimit; i++) await lookup(wrong[0], 404, '2001:db8::' + i)
await lookup(eveCode, 429, '2001:db8:0:0:a:b:c:d')
clock += 30000
assert.deepEqual(await lookup(eveCode, 429, guesser), { error: capped, retry: 29 })
// The link still joins while codes are capped.
await join(eve)
clock += 30000
await send({ ...eve, action: 'party-list', seq: 1, open: true })
assert.deepEqual(await lookup(eveCode, 200, guesser), { party: eve.id })
await lookup(wrong[guessLimit], 404, guesser)

// Other actions still need valid ids, and a lookup needs nothing else.
await send({ action: 'party-code' }, 400)
await send({ action: 'party-create', id: 'x', key: 'y' }, 400)

// No new room creations to clean up after a lookup-only interval.
clock += 3600001
await lookup(eveCode, 404, guesser)
const remaining = DB.prepare('SELECT id FROM duels WHERE born < ?').bind(clock - 3600000)
for (let i = 0; i < 5 && remaining.first(); i++) await lookup(wrong[0], 404, guesser)
assert.equal(remaining.first(), undefined)

Date.now = realNow
console.log(
  'PASS • 4-digit room codes: issue, lookup, leading zeros, busy space, unique, full, close, silent host, hour limit, guess cap',
)
