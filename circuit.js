import { arenas, slug } from './arenas.js'
import { ghostRun } from './ghost.js'

// A stop always has the same settings. Only the featured stop changes at
// midnight UTC. Saved records and challenge links keep working on later days.
const courses = [
  // Map, field size, bot level, starting HP
  [6, 10, 0, 100],
  [1, 6, 1, 100],
  [8, 12, -1, 200],
  [3, 10, 1, 100],
  [5, 6, 0, 100],
  [0, 12, 1, 100],
  [9, 10, -1, 100],
  [4, 6, 0, 200],
  [7, 10, 1, 100],
  [2, 12, 0, 100],
]
export const circuit = courses.map(([map, players, diff, health], index) => ({
  number: String(index + 1).padStart(2, '0'),
  mode: 1,
  record: map,
  map,
  size: players / 2,
  diff,
  health,
  id: slug(arenas[map]),
}))
// Older saves use the map ID as the record slot. Keep slots 0–9 and
// the original URLs for Classic. A Marathon link can't start a Classic
// challenge in an older browser, even when it contains a target time.
export const marathon = circuit.map((stop) => ({
  ...stop,
  mode: 2,
  record: 10 + stop.map,
  id: stop.id + '-20',
}))
export const allStops = circuit.concat(marathon)
export function today(stages) {
  const route = stages === 20 ? marathon : circuit
  return route[Math.floor(Date.now() / 86400000) % route.length]
}

// Centiseconds of active simulation. The game clock stops while paused.
export function runTime(n) {
  return Number.isSafeInteger(n) && n > 0 && n < 8640000 ? n : 0
}
export function watch(n) {
  return (
    Math.floor(n / 6000) +
    ':' +
    String(Math.floor(n / 100) % 60).padStart(2, '0') +
    '.' +
    String(n % 100).padStart(2, '0')
  )
}

// A player can type a friend's time from a scorecard, including when offline.
// Plain seconds also work on decimal keypads without a colon key.
export function readTime(text) {
  if (!text.trim()) return 0
  const parts = /^(?:(\d{1,4}):)?(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(text.trim())
  if (!parts || (parts[1] && Number(parts[2]) >= 60)) return null
  const total =
    (Number(parts[1] || 0) * 60 + Number(parts[2])) * 100 + Number((parts[3] || '').padEnd(2, '0'))
  return runTime(total) || null
}

export function challenge(query) {
  const stop = allStops.find((s) => s.id === query.get('circuit'))
  if (!stop) return
  const beat = query.get('beat')
  const target = /^\d{1,7}$/.test(beat) ? runTime(Number(beat)) : 0
  return { stop, target, ghost: target ? ghostRun(query.get('ghost') ?? '') : null }
}

export function courseLink(url, stop, target, ghost) {
  // Start clean. Never forward a room invitation, name or unrelated parameters.
  const page = new URL(url)
  if (page.protocol !== 'https:' && page.protocol !== 'http:') return ''
  return (
    page.origin +
    page.pathname +
    '?circuit=' +
    stop.id +
    (target ? '&beat=' + target : '') +
    (target && ghost ? '&ghost=' + ghost : '')
  )
}
