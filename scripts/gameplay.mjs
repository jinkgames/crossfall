// Use the same simulation routines as the game, with rendering and audio stubbed out.
import * as T from 'three'
import { yawDelta } from '../math.js'
import { profile } from '../progress.js'
import * as race from '../race.js'
import { weapons } from '../armory.js'
import assert from 'node:assert/strict'
let dummy = new Proxy(() => dummy, {
  get: (f, k) => (k === 'canvas' ? {} : k == 'createImageData' ? () => ({ data: [] }) : dummy),
})
global.document = { createElement: () => ({ getContext: dummy }) }
const { world, vec } = await import('../world.js')
const { soldier, pose } = await import('../models.js')
const { createMatch } = await import('../match.js')
const scene = new T.Scene(),
  S = { size: 5, diff: 1, kills: 0, wins: 0 }
const fx = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => {}) })
let seed = 1248
const {
  sim,
  activate,
  requestAim,
  nextRound,
  damage,
  player,
  update,
  overlap,
  navigation,
  route,
  tread,
  canSee,
  wall,
  walkable,
  shoulderSpace,
  animateActor,
} = createMatch({
  scene,
  S,
  fx,
  controller: { active: false },
  isMobile: () => false,
  $: () => ({ hidden: true, classList: { remove() {}, toggle() {} } }),
  save: () => {},
  rnd: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
})
Object.assign(sim, { money: 800, primary: 2, perk: [0, 0] })
// Crossing the camera seam is a small turn in either direction.
assert(Math.abs(yawDelta(3.1, -3.1) - 0.08318530718) < 1e-10)
assert(Math.abs(yawDelta(-3.1, 3.1) + 0.08318530718) < 1e-10)
// The guide may follow descending steps but must route around a ledge.
sim.blocks = [new T.Box3(vec(-2, 0, -1), vec(0, 1, 1))]
assert.equal(walkable(vec(-1, 1, 0), vec(2, 0, 0), true), false)
sim.blocks[0].max.y = 0.2
assert.equal(walkable(vec(-1, 0.2, 0), vec(2, 0, 0), true), true)
const low = vec(3, 0.01, 0),
  down = vec(0, -1, 0)
assert.equal(wall(low, down, 2, 0.15), 0)
assert.equal(shoulderSpace(low, down, 2, 0.15).free, 0)
assert.deepEqual(shoulderSpace(low, down, -1, 0.15), { free: 0, safe: 0 })

for (let m of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  sim.mapID = m
  let w = world(new T.Scene(), m)
  sim.blocks = w.blocks
  navigation()
  sim.people = Array.from({ length: 10 }, (_, i) => ({
    team: +(i >= 5),
    name: 'A' + i,
    p: vec(),
    root: {},
    blob: {},
    k: 0,
    d: 0,
  }))
  sim.me = sim.people[0]
  sim.side = [0, 0]
  sim.round = 0
  for (let x of [0, -10, 12, -3, 4, -6, -3.8, -6.2, -4.9])
    for (let sign of [-1, 1]) {
      for (let z = 24.04; z < 24.58; z += 0.02)
        assert(
          !sim.blocks.some((b) => b.min.y < 1.8 && overlap(b, x * sign, z * sign, 0.32)),
          'spawn overlap in arena ' + m + ' at ' + x * sign + ',' + z * sign,
        )
    }
  assert(route(vec(0, 0, 24.5), 0, -24.5).length > 0, 'missing route across arena ' + m)

  for (let health of [200, 500, 100]) {
    S.health = health
    sim.round = 0
    nextRound()
    assert(sim.people.every((p) => p.hp === health))
    sim.me.hp -= 38
    sim.me.kit.utility = 2
    activate()
    assert.equal(sim.me.hp, health - 3)
    activate()
    assert.equal(sim.me.hp, health - 3)
  }
  S.toggleAim = 1
  requestAim(true)
  requestAim(false)
  assert(sim.ads)
  requestAim(true)
  assert(!sim.ads)
  S.toggleAim = 0
  requestAim(true)
  assert(sim.ads)
  requestAim(false)
  assert(!sim.ads)
  for (const [index, count] of [
    [5, 3],
    [8, 2],
    [7, 1],
  ]) {
    sim.slot = index
    sim.queued = true
    sim.delay = 0
    for (let j = 0; j < 23; j++) {
      sim.delay -= 1 / 90
      player(1 / 90)
    }
    assert.equal(sim.ammo[sim.slot], weapons[index].cap - count)
    assert.equal(sim.me.kit.charge, 0)
    assert.equal(sim.me.kit.burst, 0)
  }
  sim.round = 0
  nextRound()
  assert.equal(sim.me.kit.used, false)
  if (m === 0) {
    sim.me.kit.utility = 3
    activate()
    assert(!sim.me.kit.used, 'a full item should leave the utility ready')
    sim.ammo[sim.slot] = 1
    const reserve = sim.stock[sim.slot]
    sim.reload = 0.27
    activate()
    assert.equal(sim.ammo[sim.slot], 32)
    assert.equal(sim.stock[sim.slot], reserve)
    assert.equal(sim.reload, 0)
    sim.ammo[sim.slot]--
    activate()
    assert.equal(sim.ammo[sim.slot], 31, 'one use per round')
    sim.round = 0
    nextRound()
  }
  const run = (t) => {
    for (let i = 0; i < Math.round(t * 90); i++) player(1 / 90)
  }
  sim.keys = { ShiftLeft: true }
  run(0.5)
  assert.equal(sim.me.energy, 100)
  if (m < 7) assert(w.blocks.some((b) => b.surface === 'wood'))
  if (m === 2) assert.equal(sim.me.surface, 'grass')
  else if (m < 4) assert(w.blocks.some((b) => b.surface === 'metal'))
  sim.keys = { KeyW: true, ShiftLeft: true }
  run(1)
  console.log('map', m, 'one second sprint', 24.5 - sim.me.p.z, sim.me.energy)
  assert(Math.abs(sim.me.energy - 83) < 0.01)
  if (m === 10) {
    sim.me.p.set(0, 0, 6)
    run(0.2)
    assert.equal(tread(sim.me), 'wet')
    sim.me.p.set(-7, 0, 7)
    run(0.2)
    assert.equal(tread(sim.me), 'stone')
  } else if (m === 9) {
    assert.equal(tread(sim.me), 'carpet')
    sim.me.p.set(0, 0, 5.2)
    run(0.103)
    assert.equal(tread(sim.me), 'stone')
    // The two pairs of stairs meet at the same oak reading gallery.
    sim.me.p.set(4.319, 0, 18.51)
    run(1.7)
    assert.equal(sim.me.p.y, 3.6)
    assert.equal(sim.me.surface, 'wood')
    sim.keys = { KeyA: true, ShiftLeft: true }
    sim.me.p.set(18.76, 0, -4.716)
    run(1.67)
    assert.equal(sim.me.p.y, 3.6)
    sim.keys = { KeyW: true, ShiftLeft: true }
  } else if (m === 8) {
    // Both raised floors are accessible from ground level without jumping.
    sim.me.p.set(12, 0, 11.1)
    run(0.828)
    assert.equal(sim.me.p.y, 1)
    assert.equal(sim.me.surface, 'wood')
    sim.me.p.set(18.36, 0, 18.85)
    run(1.74)
    assert.equal(sim.me.p.y, 4.05)
  } else if (m === 7) {
    // Both levels are passable at the same midscreen crossing.
    sim.me.p.set(9.4, 0, 18.1)
    run(1.6)
    assert.equal(sim.me.p.y, 3.6)
    assert.equal(sim.me.surface, 'metal')
    sim.me.p.set(0, 0, 6.4)
    run(1.7)
    assert(sim.me.p.z < -3 && sim.me.p.y === 0)
    assert.equal(sim.me.surface, 'stone')
  } else if (m === 6) {
    // Climb the gallery, turn east on the landing and follow the parapet north.
    sim.me.p.set(7.5, 0, 19)
    run(1.65)
    assert.equal(sim.me.p.y, 3.6)
    sim.keys = { KeyD: true, ShiftLeft: true }
    run(1.05)
    sim.keys = { KeyW: true, ShiftLeft: true }
    run(1.36)
    assert(sim.me.p.z < 2 && sim.me.p.y === 3.6, 'lost the upper gallery')
  } else if (m === 5) {
    // Follow the south steps onto the open canal, then sprint to the gate.
    sim.me.p.set(10.5, 0, 11)
    run(1.9)
    assert.equal(sim.me.p.y, 4.5)
    sim.keys = { KeyD: true, ShiftLeft: true }
    run(1.6)
    assert(sim.me.p.x > 19 && sim.me.p.x < 20.5 && sim.me.p.y === 4.5, 'left aqueduct at the east gate')
  } else {
    sim.me.p.set(m === 3 ? 5 : m === 4 ? 10.5 : 8, 0, m === 3 ? 10 : 9)
    run(m === 3 ? 1.45 : 1.18)
    console.log('stairs', sim.me.p.toArray())
    assert(sim.me.p.y >= 2.9)
    sim.me.p.set(18, 0, 18)
    run(2.3)
    console.log('ladder', sim.me.p.toArray())
    assert(sim.me.p.y > 7)
    sim.keys = { KeyD: true, ShiftLeft: true }
    run(1.6)
    assert(
      sim.me.p.x > 19 && sim.me.p.x < 20.5 && sim.me.p.y > 7,
      'left arena from service roof on map ' + m,
    )
  }
  sim.keys = { KeyW: true, ShiftLeft: true }
  sim.me.energy = 100
  sim.me.vy = 0
  sim.me.ground = 0.1
  sim.me.p.set(0, 0, 23)
  sim.jumpT = 0.16
  run(0.4)
  console.log('jump', sim.me.p.toArray())
  assert(sim.me.p.y > 1)
  if (m === 1) {
    sim.round = 0
    nextRound()
    const a = sim.me
    sim.keys = { KeyS: true }
    player(0)
    update(0)
    assert(sim.people.every((p) => p.speed === 0 && p.p.toArray().every(Number.isFinite)))
    // Push against the south wall, then slide along it.
    const steps = []
    fx.step = (_, pan, surface, foot) => steps.push(foot)
    a.p.set(0, 0, 27.19)
    const phase = a.walk
    run(1)
    assert.equal(a.walk, phase)
    assert.equal(a.speed, 0)
    assert.deepEqual(steps, [])
    sim.keys.KeyD = true
    run(1)
    assert.equal(a.p.z, 27.19)
    assert(a.p.x > 2.5 && steps.length > 0)
    delete fx.step

    // The first bridge tread starts at z = 7.98. Five micrometres of
    // overlap is enough for support, with the eye still at ground level.
    nextRound()
    sim.keys = { KeyW: true }
    a.p.set(8, 0, 8.29 + 0.033495)
    a.vz = -4.02
    player(1 / 120)
    assert.equal(a.p.y, 3 / 14)
    assert.equal(a.vy, 0)
    assert(Math.abs(a.p.y - a.rise) < 0.001)

    // A 20 cm sill leaves 1.78 m of clearance only at the higher lintel.
    const sill = new T.Box3(vec(1, 0, -1), vec(2, 0.2, 1))
    sill.surface = 'wood'
    for (const clearance of [1.9799, 1.9801]) {
      const lintel = new T.Box3(vec(0, clearance, -1), vec(2, 3, 1))
      for (const blocks of [[lintel, sill], [sill, lintel]]) {
        nextRound()
        sim.blocks = blocks
        a.p.set(0.689, 0, 0)
        sim.keys = { KeyD: true }
        run(0.1)
        if (clearance < 1.98) assert.deepEqual(a.p.toArray(), [0.69, 0, 0])
        else assert(a.p.x > 0.9 && a.p.y === 0.2)
      }
    }
    // The wall stops the player just before their head clears the lintel.
    const wall = new T.Box3(vec(1.01, 0, -1), vec(2, 3, 1))
    const lintel = new T.Box3(vec(-1, 1.9, -1), vec(0.4, 3, 1))
    for (const blocks of [[sill, wall, lintel], [wall, sill, lintel]]) {
      nextRound()
      sim.blocks = blocks
      a.p.set(0.68, 0, 0)
      a.vx = 4.8
      player(1 / 120)
      assert.deepEqual(a.p.toArray(), [0.69, 0, 0])
    }
    sim.blocks = w.blocks
    // The original 60 Hz walk covered 3.884 m in its first second at
    // this spawn. The jump from rest peaked at 1.317 m.
    for (const hz of [120, 240, 480]) {
      sim.round = 0
      nextRound()
      sim.keys = { KeyW: true }
      for (let i = 0; i < hz; i++) player(1 / hz)
      assert(Math.abs(24.5 - sim.me.p.z - 3.884) < 0.005, 'first second of walking at ' + hz + ' Hz')
      sim.round = 0
      nextRound()
      sim.keys = {}
      sim.jumpT = 0.16
      let peak = 0
      for (let i = 0; i < hz; i++) {
        player(1 / hz)
        peak = Math.max(peak, sim.me.p.y)
      }
      assert(Math.abs(peak - 1.317) < 0.004 && sim.me.p.y === 0, 'jump and landing at ' + hz + ' Hz')
    }
    // Foundry spawn is level concrete. Check the rendered mesh against that floor,
    // including the leg that produces each audible contact while strafing.
    sim.round = 0
    nextRound()
    Object.assign(sim.me, soldier(scene, false))
    const contacts = []
    fx.step = (_, pan, surface, foot) => contacts.push(foot)
    sim.keys = { KeyC: true }
    for (let i = 0; i < 135; i++) {
      if (i === 45) sim.keys.KeyD = true
      const before = contacts.length
      player(1 / 90)
      animateActor(sim.me, 1 / 90)
      pose(sim.me, false, sim.blocks)
      if (i === 44 || contacts.length > before) {
        const feet = i === 44 ? sim.me.legs : [sim.me.legs[contacts.at(-1) > 0 ? 1 : 0]]
        for (const leg of feet)
          assert(
            Math.abs(new T.Box3().setFromObject(leg, true).min.y) < 0.01,
            'contact should put the sole within 1 cm of the floor',
          )
      }
    }
    assert(
      contacts.length >= 2 && contacts.every((foot, i) => Math.abs(foot) === 1 && foot !== contacts[i - 1]),
    )
    delete fx.step
    // Check both soles on the frame that triggers the landing sound.
    let landed = false
    fx.land = () => {
      landed = true
    }
    sim.keys = { KeyW: true }
    sim.jumpT = 0.16
    for (let i = 0; i < 90 && !landed; i++) {
      player(1 / 90)
      animateActor(sim.me, 1 / 90)
      pose(sim.me, false, sim.blocks)
    }
    assert(landed)
    for (const leg of sim.me.legs)
      assert(
        Math.abs(new T.Box3().setFromObject(leg, true).min.y) < 0.01,
        'both boots should touch the flat floor on landing',
      )
    delete fx.land
  }
  sim.keys = {}
  sim.round = 0
  while (!sim.side.includes(4) && sim.round < 9) {
    nextRound()
    for (let i = 0; i < 8150 && sim.phase == 'active'; i++) update(1 / 90)
    console.log(
      'Round',
      sim.round,
      sim.side,
      'duration',
      Math.round(90 - sim.time),
      's',
      'bot kills',
      sim.people.reduce((n, a) => n + a.k, 0),
    )
  }
  assert(sim.side.includes(4))
  if (m === 4) {
    // On Sunport, a player can wait directly below the west overlook.
    // The last opponent on the deck should find a way to engage them.
    sim.people = [sim.me, sim.people[5]]
    sim.side = [0, 0]
    nextRound()
    sim.time = 60
    sim.me.p.set(-10.8, 0, -1.96)
    const rival = sim.people[1]
    rival.p.set(-11, 3, -1.82)
    rival.opening = false
    assert(!canSee(rival, sim.me))
    for (let i = 0; i < 90 * 15 && sim.me.hp === 100; i++) update(1 / 90)
    assert(sim.me.hp < 100, 'opponent above the quay could not find the player')

    // Each selectable course keeps progress through a respawn and ends on its advertised item.
    for (const [mode, ladder] of [
      [
        1,
        [
          'Vector 32',
          'Kestrel',
          'Torrent',
          'Triptych',
          'Helio',
          'Summit',
          'Gemini',
          'Flare',
          'Pulsar',
          'Edge',
        ],
      ],
      [
        2,
        [
          'Firefly',
          'Vector 32',
          'Rivet',
          'Kestrel',
          'Tempest',
          'Torrent',
          'Cascade',
          'Triptych',
          'Orbit',
          'Helio',
          'Petal',
          'Summit',
          'Comet',
          'Gemini',
          'Chorus',
          'Flare',
          'Lumen',
          'Pulsar',
          'Cinder',
          'Crown',
        ],
      ],
    ]) {
      sim.stages = race.course(mode)
      sim.gunGame = true
      sim.raceStarts = race.starts(sim.grid)
      sim.round = 0
      sim.side = [0, 0]
      S.kills = S.wins = 0
      for (const a of sim.people) a.k = a.d = 0
      nextRound()
      const play = (ticks) => {
        for (let i = 0; i < ticks; i++) update(1 / 90)
      }
      for (const name of ladder) {
        assert.equal(weapons[sim.slot].name, name)
        if (name === 'Helio') {
          damage(rival, sim.me, 100)
          assert.equal(sim.me.hp, 0)
          play(180)
          assert.equal(sim.me.hp, 100)
          assert.equal(weapons[sim.slot].name, 'Helio')
          damage(rival, sim.me, 100)
          assert.equal(sim.me.hp, 100, 'newly respawned player should be protected')
        }
        // Give the rival time to respawn and let their shield expire.
        if (!rival.hp) play(180)
        play(120)
        assert.equal(rival.hp, 100)
        sim.me.p.set(0, 0, 24.5)
        rival.p.set(0, 0, 22.7)
        sim.me.yaw = 0
        sim.me.pitch = -0.11
        sim.fire = true
        const limit = name === 'Edge' ? 1 : 180
        for (let i = 0; i < limit && rival.hp; i++) {
          // Keep the practice target in the open at the same range.
          rival.p.set(0, 0, 22.7)
          update(1 / 90)
        }
        sim.fire = false
        assert.equal(rival.hp, 0, 'did not clear ' + name)
        if (name !== ladder.at(-1)) assert.equal(sim.phase, 'active')
      }
      assert(sim.over)
      assert.equal(S.kills, ladder.length)
      assert.equal(S.wins, 1)
      assert.equal(sim.me.d, 1)
      sim.gunGame = false
    }
  }
}

// Leave the mill bells, reopen them, then receive a stale and a duplicate completion.
const { delivery } = await import('../delivery.js')
const { dispatches } = await import('../dispatches.js')
const inspections = []
dispatches[2].steps[2].play = (callbacks) => {
  inspections.push(callbacks)
  return {}
}
document.getElementById = () => dummy
const playerSave = profile({ post: 10 })
const courier = { p: vec(), low: 0 }
const story = delivery({
  chapter: 2, S: playerSave, save() {}, panel() {}, resume() {}, reduced: { matches: true },
  wall: () => Infinity, route: () => [], walkable: () => true,
})
story.open({ scene, weaponScene: new T.Scene(), level: {}, me: courier, releaseMesh() {} })
courier.p.set(0, 3, -1)
story.update(1, false, true)
inspections[0].exit()
story.update(1, false, true)
inspections[0].done()
assert.equal(playerSave.post, 10)
inspections[1].done()
inspections[1].done()
assert.equal(playerSave.post, 11)
inspections[1].exit()
courier.p.set(...dispatches[2].home)
story.update(1, false, true)
assert.equal(playerSave.post, 12)
