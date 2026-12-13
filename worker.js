import { player } from './accounts.js'
import { arenas } from './arenas.js'
// Bounded two-seat rendezvous. Only the latest state of each seat is retained.
const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const valid = (s) => typeof s == 'string' && /^[a-f0-9]{32}$/.test(s)
const lifetime = 3600000
export const requestLimit = 21000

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
async function match(request, db, msg) {
  if (!msg || !valid(msg.id) || !valid(msg.key)) return reply({ error: 'Invalid invite' }, 400)
  const { id, key, action, state, signal, seq } = msg,
    now = Date.now()
  const run = (sql, ...params) => db.prepare(sql).bind(...params)
  const expired = () => reply({ error: 'This room is closed or the invitation expired.' }, 410)
  if (action == 'create') {
    await run('DELETE FROM duels WHERE born<?', now - lifetime).run()
    await run(
      'INSERT INTO duels(id,hkey,born,arena,htime) VALUES(?,?,?,?,?)',
      id,
      key,
      now,
      Number.isInteger(msg.map) && arenas[msg.map] ? msg.map : 0,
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
    state.length > 1600 ||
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
    if (
      (request.method === 'GET' || request.method === 'HEAD') &&
      (path === '/' || path === '/index.html')
    )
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
