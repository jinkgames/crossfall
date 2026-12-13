import { mode } from './race.js'
import { arenas } from './arenas.js'
import { runTime } from './circuit.js'
import { hatCount, stops, wishes } from './journey.js'

export const callsign = (s) =>
  (typeof s === 'string' &&
    s
      .replace(/[^a-z0-9 _.-]/gi, '')
      .slice(0, 14)
      .trim()) ||
  'Rookie'

const count = (x, fallback = 0) => (Number.isSafeInteger(x) && x >= 0 ? x : fallback)
const mark = (v) => Math.min(999999999, count(v))
const arena = (v, fallback) => (Number.isInteger(v) && arenas[v] ? v : fallback)

// Keep just the player's own scores. Room ids, opponents and invites
// never go into a save. Earlier versions already had lifetime counters.
export const historySize = 8
function match(m) {
  return {
    when: m.when,
    map: m.map,
    race: !!m.race,
    ...(m.race && m.stages === 20 ? { stages: 20 } : {}),
    friends: !!m.friends,
    score: Math.min(12, count(m.score)),
    other: Math.min(12, count(m.other)),
    kills: mark(m.kills),
    deaths: mark(m.deaths),
    ...(m.race && m.stages !== 20 && !m.friends && runTime(m.run) ? { run: m.run } : {}),
  }
}

// This list is also the boundary between portable preferences and
// device-specific controls, graphics and audio hardware.
export function profile(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {}
  const between = (x, min, max, fallback) => (Number.isInteger(x) && x >= min && x <= max ? x : fallback)
  const post = between(raw.post, 0, 4 * stops.length, 0)
  const keepsakes = between(raw.keepsakes, 0, (1 << stops.length) - 1, 0)
  return {
    name: callsign(raw.name),
    emblem: between(raw.emblem, 0, 5, 0),
    tint: between(raw.tint, 0, 5, 0),
    wish: between(raw.wish, 1, wishes.length - 1, post ? 1 : 0),
    post,
    keepsakes,
    whale: raw.whale === 1 ? 1 : 0,
    coat: between(raw.coat, 0, 5, 0),
    hat: between(raw.hat, 0, hatCount({ post, keepsakes }) - 1, 1),
    hair: between(raw.hair, 0, 3, 0),
    dye: between(raw.dye, 0, 5, 0),
    skin: between(raw.skin, 0, 5, 2),
    map: arena(raw.map, raw.map === undefined ? 2 : 0),
    size: [3, 5, 6].includes(raw.size) ? raw.size : 5,
    health: [100, 200, 500].includes(raw.health) ? raw.health : 100,
    mode: mode(raw.mode),
    diff: between(raw.diff, -1, 3, 1),
    sens: between(raw.sens, 15, 250, 100),
    zoom: between(raw.zoom, 15, 125, 65),
    bob: between(raw.bob, 0, 120, 80),
    shoulder: +!!raw.shoulder,
    courierView: raw.courierView === 0 ? 0 : 1,
    toggleAim: raw.toggleAim === 0 ? 0 : 1,
    assist: raw.assist === 0 ? 0 : 1,
    reticle: between(raw.reticle, 0, 3, 0),
    kills: mark(raw.kills),
    wins: mark(raw.wins),
    // Records outlive the eight most recent results. Zero means no win here yet.
    records: arenas.map((_, i) => runTime(raw.records?.[i])),
    history: Array.isArray(raw.history)
      ? raw.history
          .slice(0, historySize)
          .filter((m) => m && count(m.when) && m.when < 8640000000000000 && arena(m.map) !== undefined)
          .map(match)
      : [],
  }
}

// A transfer is a snapshot of portable progress, never a sign-in.
export function playerFile(player) {
  return JSON.stringify({ format: 'crossfall-player', version: 1, player: profile(player) })
}

export function readPlayerFile(text) {
  let file
  try {
    file = JSON.parse(text)
  } catch {}
  if (file?.format !== 'crossfall-player') throw new Error('Choose a Crossfall player file (.json).')
  if (file.version !== 1) throw new Error('Open this file in a compatible version of Crossfall.')
  // Reject incomplete or damaged saves instead of quietly importing a fresh Rookie.
  // Always return a new allowlisted profile, even if the file has extra fields.
  const clean = profile(file.player)
  for (const [key, value] of Object.entries(clean)) {
    if (key === 'whale' && file.player?.whale === undefined) continue // Before Sky Mail.
    if (JSON.stringify(file.player?.[key]) !== JSON.stringify(value))
      throw new Error('That player file is incomplete or damaged. Try a fresh copy.')
  }
  return clean
}

// Rebase the changes made here while a second device saved. Keep both
// results, preserve untouched preferences, add only this tab's counters.
export function reconcile(base, local, remote) {
  const next = { ...remote }
  for (const key of Object.keys(base)) {
    if (key === 'history' || key === 'records') continue
    if (key === 'wins' || key === 'kills') next[key] += Math.max(0, local[key] - base[key])
    // Checkpoints are ordered, while found letters can arrive in any order.
    else if (key === 'post' || key === 'whale') next[key] = Math.max(local[key], remote[key])
    else if (key === 'keepsakes') next.keepsakes |= local.keepsakes
    else if (local[key] !== base[key]) next[key] = local[key]
  }
  next.records = local.records.map((time, i) => {
    const other = remote.records[i]
    return time && other ? Math.min(time, other) : time || other
  })
  const events = new Map(remote.history.map((m) => [m.when, m]))
  for (const row of local.history)
    if (!base.history.some((m) => m.when === row.when)) events.set(row.when, row)
  next.history = [...events.values()].sort((a, b) => b.when - a.when)
  return profile(next)
}
