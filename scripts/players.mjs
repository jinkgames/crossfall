import assert from 'node:assert/strict'
import { profile, reconcile, playerFile, readPlayerFile } from '../progress.js'
import { challenge, courseLink, readTime } from '../circuit.js'
import { recorder } from '../ghost.js'
import app from '../worker.js'
import { adapter as DB } from './db.mjs'

// A shared time must also work from a picture. No session details should
// travel with it, even if this page was originally a private invitation.
const target = challenge(new URLSearchParams('circuit=night-line&beat=6530'))
assert.equal(target.stop.map, 3)
assert.equal(target.target, 6530)
assert.equal(readTime('1:05.30'), 6530)
assert.equal(readTime('65,3'), 6530)
assert.equal(readTime('1:62'), null)
assert.equal(
  courseLink('https://test.invalid/arena/?party=private#details', target.stop, 6530),
  'https://test.invalid/arena/?circuit=night-line&beat=6530',
)
assert.equal(courseLink('file:///Private/Crossfall.html', target.stop, 6530), '')
const longRun = challenge(new URLSearchParams('circuit=night-line-20&beat=9641'))
assert.equal(longRun.stop.map, 3)
assert.equal(longRun.stop.mode, 2)
assert.equal(target.stop.mode, 1)
assert.equal(longRun.target, 9641)
assert.equal(
  courseLink('https://test.invalid/arena/?party=private#details', longRun.stop, 9641),
  'https://test.invalid/arena/?circuit=night-line-20&beat=9641',
)

// A friend runs 10 m north in two seconds, falls, and returns across the arena.
const path = recorder()
for (let t = 0; t <= 4; t += 0.05)
  path.add(t, t < 2 ? { p: { x: 3, y: 1, z: 5 * t }, yaw: 0 } : { p: { x: -15, y: 0, z: -20 }, yaw: Math.PI / 2 })
const ghostLink = new URL(courseLink('https://test.invalid/arena/', target.stop, 6530, path.text))
const { ghost } = challenge(ghostLink.searchParams)
const near = (at, x, y, z) => assert.ok(Math.hypot(at.x - x, at.y - y, at.z - z) < 0.3, JSON.stringify(at))
near(ghost.at(1.1), 3, 1, 5.5)
near(ghost.at(2.1), -15, 0, -20)
assert.equal(ghost.at(60), null)
// A ten-minute run still fits in a chat message.
const longPath = recorder()
for (let t = 0; t < 600; t += 0.1) longPath.add(t, { p: { x: t / 40, y: 0, z: 0 }, yaw: 0 })
const longLink = courseLink('https://test.invalid/arena/', target.stop, 60000, longPath.text)
assert.ok(longLink.length < 2000)
near(challenge(new URL(longLink).searchParams).ghost.at(400), 10, 0, 0)
for (const text of ['', 'x', '!'.repeat(20), 'A'.repeat(4000)])
  assert.equal(challenge(new URLSearchParams({ circuit: 'night-line', beat: 6530, ghost: text })).ghost, null)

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
  whale: 1,
  coat: 2,
  records: [8535, 9880, 0, 5502, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9641],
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
  records: [0, 8328, 5091, 6952],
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
assert.equal(merged.whale, 1)
assert.equal(merged.coat, 2)
assert.equal(merged.hat, 3)
assert.equal(merged.wins, 5)
assert.equal(merged.kills, 34)
// Keep each course's fastest finish, also when just one device has a time.
assert.deepEqual(merged.records.slice(0, 4), [8535, 8328, 5091, 5502])
// A device with a Classic-only save improved a different stop.
assert.equal(merged.records[longRun.stop.record], 9641)
assert.deepEqual(
  merged.history.map((m) => [m.map, m.kills]),
  [
    [0, 3],
    [2, 10],
    [1, 2],
  ],
)

// Offline transfers distinguish a timed solo run from a regular party race.
const marathon = readPlayerFile(
  playerFile({
    mode: 2,
    records: merged.records,
    history: [
      { when: 50, map: 3, race: true, stages: 20, run: 9641, kills: 20, score: 1, other: 10 },
      {
        when: 45,
        map: 6,
        race: true,
        stages: 20,
        friends: true,
        run: 7130,
        kills: 20,
        score: 1,
        other: 6,
      },
    ],
  }),
)
assert.equal(marathon.mode, 2)
assert.equal(marathon.history[0].stages, 20)
assert.equal(marathon.history[0].run, 9641)
assert.equal(marathon.history[1].run, undefined)
assert.equal(marathon.records[target.stop.record], 5502)
assert.equal(marathon.records[longRun.stop.record], 9641)

const portable = profile({ ...merged, rate: 240, vol: 35, quality: 1, fov: 91, lens: 2, touch: 1 })
assert.deepEqual(portable, merged)
console.log('PASS • two devices save different matches and preferences, display and sound stay local')

// A file can travel from a signed-in browser to the offline app.
const file = JSON.parse(playerFile({ ...merged, id: 'online', session: 'private', padSpeed: 80 }))
assert.equal(file.format, 'crossfall-player')
assert.equal(file.version, 1)
assert.equal(file.player.post, 5)
assert.equal(file.player.keepsakes, 3)
assert.equal(file.player.records[1], 8328)
assert.equal(file.player.history[0].when, 40)
assert.doesNotMatch(JSON.stringify(file), /"id"|"session"|"padSpeed"/)
file.player.token = 'discard'
assert.equal(readPlayerFile(JSON.stringify(file)).token, undefined)
assert.throws(() => readPlayerFile(JSON.stringify({ ...file, version: 99 })))
// Files from before Sky Mail have no pin, but keep the original journey.
assert.equal(readPlayerFile(JSON.stringify(file)).whale, 1)
delete file.player.whale
const older = readPlayerFile(JSON.stringify(file))
assert.deepEqual([older.whale, older.post, older.keepsakes], [0, 5, 3])
delete file.player.post
assert.throws(() => readPlayerFile(JSON.stringify(file)))
console.log('PASS • player files preserve progress, omit credentials and reject partial saves')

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
