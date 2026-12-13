import assert from 'node:assert/strict'
import { profile, reconcile } from '../progress.js'
import app from '../worker.js'
import { adapter as DB } from './db.mjs'

// Both devices started with three wins. A later win in each match
// brings that to five. A shared result must not appear twice.
const earlier = { when: 20, map: 1, kills: 2, score: 4, other: 2 }
const base = profile({ name: 'Rain', wins: 3, kills: 21, history: [earlier] })
const tablet = profile({
  ...base,
  name: 'River',
  wins: 4,
  post: 3,
  keepsakes: 1,
  coat: 2,
  kills: 24,
  history: [{ when: 40, map: 0, kills: 3, score: 4, other: 0 }, earlier],
})
const laptop = profile({
  ...base,
  emblem: 4,
  wins: 4,
  post: 5,
  keepsakes: 2,
  hat: 3,
  kills: 31,
  history: [{ when: 30, map: 2, kills: 10, race: true, score: 1, other: 6 }, earlier],
})
const merged = reconcile(base, tablet, laptop)
assert.equal(merged.name, 'River')
assert.equal(merged.emblem, 4)
// The second device has already reached the next chapter. Keep the
// later checkpoint and both hidden letters when the first comes online.
assert.equal(merged.post, 5)
assert.equal(merged.keepsakes, 3)
assert.equal(merged.coat, 2)
assert.equal(merged.hat, 3)
assert.equal(merged.wins, 5)
assert.equal(merged.kills, 34)
assert.deepEqual(
  merged.history.map((m) => [m.map, m.kills]),
  [
    [0, 3],
    [2, 10],
    [1, 2],
  ],
)

const portable = profile({ ...merged, rate: 240, vol: 35, quality: 1, fov: 91, lens: 2, touch: 1 })
assert.deepEqual(portable, merged)
console.log('PASS • two devices save different matches and preferences, display and sound stay local')

async function request(body) {
  const origin = 'https://crossfall.example'
  return app.fetch(
    new Request(origin + '/player', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    { DB },
  )
}
const start = await request({ action: 'begin', kind: 'create', name: 'River' })
assert.equal(start.status, 200)
const { options } = await start.json()
assert.equal(options.user.name, 'River')
assert.equal(options.rp.id, 'crossfall.example')
assert.equal(options.authenticatorSelection.residentKey, 'required')
assert.equal(options.authenticatorSelection.userVerification, 'required')
// A new passkey has only been offered. The browser hasn't verified it.
assert.deepEqual(await (await request({ action: 'load' })).json(), { id: null })
assert.equal((await request({ action: 'save', profile: merged })).status, 401)
assert.equal((await request({ action: 'begin', kind: 'backup' })).status, 401)
assert.equal((await request({ action: 'begin', kind: 'keep' })).status, 401)
console.log('PASS • a passkey prompt alone cannot open, save or change the keys on a profile')
