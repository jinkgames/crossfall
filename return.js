import { arenas } from './arenas.js'
import { roomRequest, seatWindow } from './link.js'

// Unlike an invite, a seat belongs to one tab. Write only as the old
// document exits and consume before the menu can start another request.
const storage = 'crossfall-seat'
function store(ticket) {
  try {
    sessionStorage.setItem(storage, JSON.stringify(ticket))
    return true
  } catch {
    return false
  }
}
const owner = (roster) => roster.row?.id ?? 'local-' + roster.slot
export function reserve(party, roster, progress) {
  const link = party.links[0]
  if (party.closed || party.host || party.phase !== 'game' || !link || link.closed) return false
  const { id, key, last } = link
  const { match, revision, rules } = party
  const ticket = {
    party: party.id,
    id,
    key,
    last,
    seq: link.seq + 1,
    pollSeq: link.pollSeq + 1,
    match,
    revision,
    map: rules.map,
    mode: rules.mode,
    at: Date.now(),
    owner: owner(roster),
    progress,
  }
  if (!store(ticket)) return false
  link.suspend(match)
  return true
}

export function takeSeat(invite) {
  try {
    const raw = sessionStorage.getItem(storage)
    if (!raw) return
    sessionStorage.removeItem(storage)
    const seat = JSON.parse(raw)
    const { party, id, key, last, seq, pollSeq, match, revision, map, mode, progress } = seat
    const { k, d, prior } = progress
    if (
      party === invite &&
      [party, id, key].every((x) => typeof x === 'string' && /^[a-f0-9]{32}$/.test(x)) &&
      [last, seq, pollSeq, match, revision, map, k, d].every((x) => Number.isSafeInteger(x) && x >= 0) &&
      match > 0 &&
      arenas[map] &&
      [0, 1, 2].includes(mode) &&
      Array.isArray(prior) &&
      prior.every(
        (r) =>
          [-1, 0, 1].includes(r.team) &&
          Number.isInteger(r.seconds) &&
          r.seconds >= 0 &&
          r.seconds <= 90,
      )
    )
      return seat
  } catch {}
}

export function rejoin(seat, roster, { panel, action, option, leave, join, postcards }) {
  // A second reload while the prompt is open keeps the original deadline.
  const carry = () => store(seat)
  const stop = () => {
    removeEventListener('pagehide', carry)
    clearTimeout(timer)
  }
  const release = () => {
    stop()
    const { id, key, party } = seat
    roomRequest({ action: 'leave', id, key, party }, true).catch(() => {})
    leave()
  }
  const remaining = () => seatWindow - (Date.now() - seat.at)
  const allowed = () =>
    !roster.revoked &&
    !roster.expired &&
    seat.owner === owner(roster) &&
    remaining() > 0 &&
    remaining() <= seatWindow
  let timer
  if (!allowed()) return release()
  addEventListener('pagehide', carry, { once: true })
  panel(
    'return',
    'Rejoin party',
    '<div class="scenery"><img alt="" src="' +
      postcards[seat.map] +
      '"><div><small>' +
      (seat.mode === 2 ? 'Gun Game · 20' : seat.mode ? 'Gun Game' : 'Elimination') +
      '</small><strong>' +
      arenas[seat.map].name +
      '</strong></div></div><p>Your seat expires in <strong id="remaining"></strong></p>' +
      action('returnSeat', 'Return to match') +
      option('releaseSeat', 'Leave party'),
    release,
  )
  document.getElementById('releaseSeat').onclick = release
  document.getElementById('returnSeat').onclick = () => {
    if (!allowed()) return release()
    stop()
    join(seat)
  }
  function count() {
    if (!allowed()) return release()
    document.getElementById('remaining').textContent = Math.ceil(remaining() / 1000) + 's'
    timer = setTimeout(count, Math.min(1000, remaining()))
  }
  count()
}
