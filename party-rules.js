import { mode } from './race.js'
import { arenas } from './arenas.js'
import { callsign } from './progress.js'

export const partySize = 6
export const snapshotLimit = 6400

// Group rules belong to the room. They never replace guests' solo settings.
export function rules(s) {
  const oneOf = (v, values, fallback) => (values.includes(v) ? v : fallback)
  return {
    map: Number.isInteger(s?.map) && arenas[s.map] ? s.map : 0,
    mode: mode(s?.mode),
    health: oneOf(s?.health, [100, 200, 500], 100),
    diff: oneOf(s?.diff, [-1, 0, 1, 2, 3], 1),
    size: oneOf(s?.size, [3, 5, 6], 5),
    teams: oneOf(s?.teams, ['together', 'split', 'private'], 'together'),
  }
}
export function member(player, ready, route) {
  const mark = (i) => (Number.isInteger(i) && i >= 0 && i < 6 ? i : 0)
  return {
    name: callsign(player?.name),
    emblem: mark(player?.emblem),
    tint: mark(player?.tint),
    ready: ready === true,
    route: route === 2 ? 2 : route === 1 ? 1 : 0,
  }
}

// The host and every guest generate the same field in the same order.
// Human seats come first, so a disconnected player can keep their score
// and position when a bot takes over.
export function lineup(rule, members) {
  const field = []
  const together = !rule.mode && rule.teams === 'together'
  const half = together ? Math.max(rule.size, members.length) : rule.size
  const total = rule.teams === 'private' ? members.length : half * 2
  for (let i = 0; i < total; i++) {
    const bot = !members[i]
    const p =
      members[i] ??
      member({
        name: [
          'Mako',
          'Echo',
          'Grit',
          'Flint',
          'Kite',
          'Rook',
          'Blitz',
          'Vega',
          'Atlas',
          'Haze',
          'Pike',
        ][i - members.length],
      })
    const team = rule.mode ? i : together ? Number(i >= half) : i % 2
    const lane = rule.mode ? i % 6 : together ? i % half : Math.floor(i / 2)
    let name = p.name,
      suffix = 1
    while (field.some((a) => a.name.toUpperCase() === name.toUpperCase())) {
      const end = ' ' + ++suffix
      name = p.name.slice(0, 14 - end.length) + end
    }
    field.push({ ...p, name, team, lane, bot })
  }
  return field
}
