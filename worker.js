import { player } from './accounts.js'
import { partySize, snapshotLimit } from './party-rules.js'
import { arenas } from './arenas.js'
// Bounded two-seat rendezvous. Only the latest state of each seat is retained.
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const valid = (s) => typeof s == 'string' && /^[a-f0-9]{32}$/.test(s)
const lifetime = 3600000
const full = 'Party full, already playing or offline. Ask the host to reopen the lobby.'
// Room codes are 4 digits, always handled as text so 0482 keeps its zero.
// Each live code is a row 'c:NNNN' in the rendezvous table: the primary
// key keeps codes unique, and the age sweep frees them with their party.
export const guessLimit = 20
const tries = 5
// Who is guessing: the last address in X-Forwarded-For, the one the server's
// own front end adds. Anything before it is the caller's claim. A home can hold
// a whole IPv6 /56, so the first 14 hex digits of an address count as one caller.
const caller = (request) => {
  const address = (request.headers.get('x-forwarded-for') ?? '').split(',').pop().trim()
  if (address.includes('.')) return address
  const groups = address.split('::')[0].split(':')
  return [0, 1, 2, 3].map((i) => (groups[i] ?? '').padStart(4, '0')).join('').slice(0, 14)
}
const randomCode = () =>
  String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0')
export const requestLimit = 24576

async function read(request, db, handle) {
  if (
    request.method !== 'POST' ||
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
    !request.body
  )
    return reply({ error: 'Invalid request' }, 400)
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) return reply({ error: 'Invalid origin' }, 403)
  if (Number(request.headers.get('content-length')) > requestLimit) return reply({}, 413)
  // The length header can be absent on a streamed request.
  const reader = request.body.getReader(),
    decoder = new TextDecoder()
  let size = 0,
    text = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > requestLimit) {
      await reader.cancel()
      return reply({}, 413)
    }
    text += decoder.decode(value, { stream: true })
  }
  let msg
  try {
    msg = JSON.parse(text + decoder.decode())
  } catch {
    return reply({}, 400)
  }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return reply({}, 400)
  return handle(request, db, msg)
}

export const duel = (request, db) => read(request, db, match)
// Each party has one lobby row and at most five live guest links.
// The primary key prefix keeps admission and discovery local to this
// invite. Each link then uses the same direct/relay path as a duel.
async function party(run, msg, now, expired) {
  const { action, key, id, seq } = msg
  const lobby = 'p:' + (msg.party ?? id)
  const end = lobby + ';'
  if (action === 'party-create') {
    await run('DELETE FROM duels WHERE born<?', now - lifetime).run()
    await run(
      "INSERT INTO duels(id,hkey,born,arena,htime,host) VALUES(?,?,?,?,?,'open')",
      lobby,
      key,
      now,
      msg.map ?? 0,
      now,
    ).run()
    // If every try lands on a taken code, the party opens with its link only.
    for (let i = 0; i < tries; i++) {
      const code = randomCode()
      const row = await run(
        'INSERT OR IGNORE INTO duels(id,hkey,born,arena,htime,guest) VALUES(?,?,?,0,?,?) RETURNING id',
        'c:' + code,
        key,
        now,
        now,
        lobby.slice(2),
      ).first()
      if (!row) continue
      await run('UPDATE duels SET guest=? WHERE id=? AND hkey=?', code, lobby, key).run()
      return reply({ ok: true, code })
    }
    return reply({ ok: true })
  }
  if (action === 'party-close') {
    await run(
      "DELETE FROM duels WHERE id=(SELECT 'c:'||guest FROM duels WHERE id=? AND hkey=?) AND hkey=?",
      lobby,
      key,
      key,
    ).run()
    await run('DELETE FROM duels WHERE id>=? AND id<? AND hkey=?', lobby, end, key).run()
    return reply({ ok: true })
  }
  if (action === 'party-list') {
    if (!Number.isSafeInteger(seq) || seq < 0) return reply({}, 400)
    // Lock before starting. A guest who joined concurrently is included
    // in this response, so the host can reopen and wait for them.
    const row = await run(
      `UPDATE duels SET host=?,htime=?,hseq=? WHERE id=? AND hkey=? AND born>? AND hseq<?
       RETURNING (SELECT json_group_array(substr(id,-32)) FROM duels
         WHERE id>? AND id<? AND gtime>?) AS seats`,
      msg.open === true ? 'open' : 'busy',
      now,
      seq,
      lobby,
      key,
      now - lifetime,
      seq,
      lobby,
      end,
      now - 42000,
    ).first()
    return row ? reply({ seats: JSON.parse(row.seats) }) : expired()
  }
  // A single insert, even when two friends open the last place together.
  const slot = await run(
    `INSERT OR IGNORE INTO duels(id,hkey,gkey,born,arena,htime,gtime)
      SELECT ?,hkey,?,born,arena,htime,? FROM duels
      WHERE id=? AND host='open' AND born>? AND htime>?
      AND (SELECT count(*) FROM duels WHERE id>? AND id<? AND gtime>?) < ?
      RETURNING arena`,
    lobby + ':' + id,
    key,
    now,
    lobby,
    now - lifetime,
    now - 42000,
    lobby,
    end,
    now - 42000,
    partySize - 1,
  ).first()
  return slot
    ? reply({ map: slot.arena })
    : reply({ error: full }, 409)
}

// Turn a typed code into its party id, by the same rules as joining.
// Wrong codes are capped per caller, so one guesser can't lock out everyone
// else. Friends in one house share an address and its cap. Right codes never count.
async function lookup(request, db, msg) {
  const { code } = msg
  if (typeof code !== 'string' || !/^[0-9]{4}$/.test(code)) return reply({ error: 'Invalid code' }, 400)
  const now = Date.now()
  const run = (sql, ...params) => db.prepare(sql).bind(...params)
  const window = 'g:' + Math.floor(now / 60000) + ':' + caller(request)
  const liveCode = `FROM duels c JOIN duels l ON l.id='p:'||c.guest AND l.hkey=c.hkey AND l.born>?
                    WHERE c.id=? AND c.born>?`
  const params = [now - lifetime, 'c:' + code, now - lifetime]
  // Reserve, check and refund in one transaction. Two friends sharing the last
  // try can both join without seeing each other's temporary reservation.
  const [attempt, found] = await db.batch([
    run(
      `INSERT INTO duels(id,hkey,born,arena,htime,hseq) VALUES(?,'',?,0,?,1)
       ON CONFLICT(id) DO UPDATE SET hseq=hseq+1 RETURNING hseq`,
      window,
      now,
      now,
    ),
    run(
      `SELECT l.id AS lobby, l.host='open' AND l.htime>? AND
         (SELECT count(*) FROM duels WHERE id>l.id AND id<l.id||';' AND gtime>?) < ? AS open
       ${liveCode} AND (SELECT hseq FROM duels WHERE id=?)<=?`,
      now - 42000,
      now - 42000,
      partySize - 1,
      ...params,
      window,
      guessLimit,
    ),
    run(
      `UPDATE duels SET hseq=hseq-1 WHERE id=? AND (hseq>? OR EXISTS(SELECT 1 ${liveCode}))`,
      window,
      guessLimit,
      ...params,
    ),
    // One lookup adds at most one row. Drain expired rows through duels_born in small batches.
    run('DELETE FROM duels WHERE id IN (SELECT id FROM duels WHERE born<? LIMIT 16)', now - lifetime),
  ])
  if (attempt.results[0].hseq > guessLimit)
    return reply(
      { error: 'Too many tries right now. Try again in a minute.', retry: Math.ceil((60000 - (now % 60000)) / 1000) },
      429,
    )
  const row = found.results[0]
  if (!row)
    return reply(
      {
        error:
          'No open party has code ' + code + '. Check the number with your friend, or ask for a new code.',
      },
      404,
    )
  return row.open ? reply({ party: row.lobby.slice(2) }) : reply({ error: full }, 409)
}

async function match(request, db, msg) {
  if (msg.action === 'party-code') return lookup(request, db, msg)
  if (!msg || !valid(msg.id) || !valid(msg.key)) return reply({ error: 'Invalid invite' }, 400)
  const { key, action, state, signal, seq } = msg,
    now = Date.now()
  if (msg.party !== undefined && (!valid(msg.party) || !['join', 'sync', 'leave'].includes(action)))
    return reply({ error: 'Invalid party' }, 400)
  if (
    (action === 'create' || action === 'party-create') &&
    msg.map !== undefined &&
    (!Number.isInteger(msg.map) || !arenas[msg.map])
  )
    return reply(
      {
        error:
          'This arena is unavailable on the room server. Choose another arena or update the server.',
      },
      409,
    )
  const id = msg.party ? 'p:' + msg.party + ':' + msg.id : msg.id
  const run = (sql, ...params) => db.prepare(sql).bind(...params)
  const expired = () =>
    reply(
      {
        error: msg.party
          ? 'The host closed the party or released your seat.'
          : 'This room is closed or the invitation expired.',
      },
      410,
    )
  if (['party-create', 'party-list', 'party-close'].includes(action) || (msg.party && action === 'join'))
    return party(run, msg, now, expired)
  if (action == 'create') {
    await run('DELETE FROM duels WHERE born<?', now - lifetime).run()
    await run(
      'INSERT INTO duels(id,hkey,born,arena,htime) VALUES(?,?,?,?,?)',
      id,
      key,
      now,
      msg.map ?? 0,
      now,
    ).run()
    return reply({ ok: true })
  }
  if (action == 'leave') {
    await run('DELETE FROM duels WHERE id=? AND (hkey=? OR gkey=?)', id, key, key).run()
    return reply({ ok: true })
  }
  if (action == 'join') {
    const row = await run(
      'UPDATE duels SET gkey=?,gtime=? WHERE id=? AND (gkey IS NULL OR gkey=?) AND born>? AND htime>? RETURNING arena',
      key,
      now,
      id,
      key,
      now - lifetime,
      now - 45000,
    ).first()
    if (!row)
      return reply({ error: 'Room full or host offline. Ask your friend for a fresh link.' }, 409)
    return reply({ map: row.arena })
  }
  if (
    action != 'sync' ||
    !Number.isSafeInteger(seq) ||
    seq < 0 ||
    typeof state != 'string' ||
    state.length > (msg.party && msg.host === true ? snapshotLimit : 1600) ||
    (signal != null && (typeof signal != 'string' || signal.length > 16000))
  )
    return reply({}, 400)
  const host = msg.host === true
  const [own, peer, local, remote, a, b] = host
    ? ['host', 'guest', 'offer', 'answer', 'h', 'g']
    : ['guest', 'host', 'answer', 'offer', 'g', 'h']
  const row = await run(
    'UPDATE duels SET ' +
      own +
      '=?, ' +
      a +
      'time=?, ' +
      a +
      'seq=?, ' +
      local +
      '=COALESCE(?, ' +
      local +
      ') WHERE id=? AND ' +
      a +
      'key=? AND born>? AND ' +
      a +
      'seq<? RETURNING ' +
      peer +
      ' AS state, ' +
      b +
      'time AS seen,' +
      (msg.signaled ? 'NULL' : remote) +
      ' AS signal',
    state,
    now,
    seq,
    signal ?? null,
    id,
    key,
    now - lifetime,
    seq,
  ).first()
  if (!row) return expired()
  return reply({ state: row.state, age: now - row.seen, signal: row.signal })
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (path === '/duel') return duel(request, env.DB)
    if (path === '/player') return read(request, env.DB, player)
    const get = request.method === 'GET' || request.method === 'HEAD'
    if (get && typeof PWA_ASSETS !== 'undefined' && PWA_ASSETS[path]) {
      const [type, encoded] = PWA_ASSETS[path]
      const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
      return new Response(request.method === 'HEAD' ? null : bytes, {
        headers: { 'Content-Type': type, 'Cache-Control': 'no-cache' },
      })
    }
    if (get && (path === '/' || path === '/index.html'))
      return new Response(GAME_PAGE, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Referrer-Policy': 'no-referrer',
        },
      })
    return new Response('', { status: 404 })
  },
}
