import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'
import { isoBase64URL as b64 } from '@simplewebauthn/server/helpers'
import { callsign, profile } from './progress.js'

const algorithms = [-7, -257]
const checkSeconds = 180
const sessionSeconds = 30 * 86400
const secret = () => b64.fromBuffer(crypto.getRandomValues(new Uint8Array(32)))
const digest = async (value) =>
  b64.fromBuffer(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
const version = (v) =>
  typeof v === 'string' && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(v)

function reply(data, status = 200, cookie) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store' })
  if (cookie) headers.set('Set-Cookie', cookie)
  return Response.json(data, { status, headers })
}
const fail = (error, status = 400) => reply({ error }, status)
const denied = () => fail('Passkey check failed. Try again.', 401)
const data = (row) => ({
  id: row.id,
  rev: row.revision.split(',')[0],
  profile: profile(JSON.parse(row.profile)),
})

export async function player(request, db, body) {
  const { origin, protocol, hostname, port } = new URL(request.url)
  const secure = protocol === 'https:'
  if (
    request.headers.get('Origin') !== origin ||
    (!secure && !['localhost', '127.0.0.1', '[::1]'].includes(hostname))
  )
    return fail('Use the game on its own site.', 403)
  const prefix = secure ? '__Host-crossfall' : 'crossfall-local-' + port
  const cookie = (kind, token, seconds) =>
    prefix +
    '-' +
    kind +
    '=' +
    token +
    '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' +
    seconds +
    (secure ? '; Secure' : '')
  const read = async (kind) => {
    const key = prefix + '-' + kind + '='
    const token = request.headers
      .get('Cookie')
      ?.split(/;\s*/)
      .find((v) => v.startsWith(key))
      ?.slice(key.length)
    if (token && /^[\w-]{43}$/.test(token)) return digest(token)
  }
  const now = Date.now()
  const sql = (q, ...args) => db.prepare(q).bind(...args)
  const session = await read('session')
  const active = () =>
    sql(
      'SELECT id, revision, profile FROM players JOIN player_sessions ON player=id WHERE digest=? AND expires>?',
      session,
      Date.now(),
    ).first()
  const current = session && (await active())
  const { action, kind } = body
  const missing = () => fail('Sign in again to save your changes.', 401)
  if (action === 'load') return reply(current ? data(current) : { id: null })
  if (action === 'logout') {
    if (current && current.id !== body.id) return missing()
    if (session) await sql('DELETE FROM player_sessions WHERE digest=?', session).run()
    return reply({ id: null }, 200, cookie('session', '', 0))
  }
  if (action === 'save') {
    if (!current || current.id !== body.id) return missing()
    if (
      !body.profile ||
      typeof body.profile !== 'object' ||
      Array.isArray(body.profile) ||
      !version(body.rev) ||
      !version(body.next) ||
      body.rev === body.next
    )
      return fail('Invalid save.')
    // If the reply got lost, another device may have saved in between.
    // Its counters cannot tell us which changes were already applied.
    // Keep only 16 recent save IDs, newest first, never old profiles.
    const recent = current.revision.split(',')
    if (recent.includes(body.next)) return reply({ ...data(current), accepted: true })
    if (recent[0] !== body.rev) return reply(data(current), 409)
    // A tab opened before an update can still finish a match. Carry over
    // fields it doesn't know and keep the original details on completed
    // matches it sends back. Both histories are bounded by historySize.
    const previous = data(current).profile
    const next = profile({ ...previous, ...body.profile })
    next.history = next.history.map(
      (row) => previous.history.find((old) => old.when === row.when) ?? row,
    )
    const saved = await sql(
      `UPDATE players SET profile=?, revision=? WHERE id=? AND revision=?
       AND EXISTS (SELECT 1 FROM player_sessions WHERE digest=? AND player=players.id AND expires>?)
       RETURNING id, revision, profile`,
      JSON.stringify(next),
      [body.next, ...recent.slice(0, 15)].join(','),
      current.id,
      current.revision,
      session,
      Date.now(),
    ).first()
    if (saved) return reply(data(saved))
    const fresh = await active()
    if (!fresh) return missing()
    if (fresh.revision.split(',').includes(body.next)) return reply({ ...data(fresh), accepted: true })
    return reply(data(fresh), 409)
  }
  // Protect adding a passkey just like deleting one. The first prompt
  // proves possession of an existing key. Only its successful finish can
  // issue an "add" ticket, valid for this account and session only.
  const binding = current ? current.id + '.' + session : null
  const keys = async () =>
    (await sql('SELECT credential AS id FROM player_passkeys WHERE player=?', current.id).all()).results
  const registration = (name, existing) =>
    generateRegistrationOptions({
      rpName: 'Crossfall',
      rpID: hostname,
      userName: callsign(name),
      userID: current ? b64.toBuffer(current.id) : undefined,
      excludeCredentials: existing,
      timeout: 90000,
      attestationType: 'none',
      supportedAlgorithmIDs: algorithms,
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    })
  const issue = async (type, options) => {
    const token = secret()
    await sql(
      'INSERT INTO player_challenges(digest,challenge,kind,handle,expires) VALUES(?,?,?,?,?)',
      await digest(token),
      options.challenge,
      type,
      binding ?? options.user?.id ?? null,
      Date.now() + checkSeconds * 1000,
    ).run()
    return reply({ options }, 200, cookie('check', token, checkSeconds))
  }
  if (action === 'keys') {
    if (!current || current.id !== body.id) return missing()
    return reply({ count: (await keys()).length })
  }
  if (action === 'begin') {
    const managing = ['backup', 'keep', 'others', 'erase'].includes(kind)
    if (managing) {
      if (!current || current.id !== body.id) return missing()
    } else if (kind !== 'login' && kind !== 'create') return fail('Invalid request.')
    else if (current) return fail('Sign out of the current profile first.', 409)
    await sql('DELETE FROM player_challenges WHERE expires<=?', now).run()
    await sql('DELETE FROM player_sessions WHERE expires<=?', now).run()
    if (kind === 'create') return issue(kind, await registration(body.name))
    const existing = managing ? await keys() : undefined
    if (kind === 'backup' && existing.length >= 2)
      return fail('Two passkeys are already saved. Keep one before adding another.', 409)
    return issue(
      kind,
      await generateAuthenticationOptions({
        rpID: hostname,
        timeout: 90000,
        userVerification: 'required',
        allowCredentials: existing,
      }),
    )
  }
  if (action !== 'finish') return fail('Invalid request.')
  const ticket = await read('check')
  if (!ticket) return denied()
  // Consume exactly once, including on a rejected proof. The cookie
  // holding this random token cannot be read or supplied by game code.
  const challenge = await sql(
    'DELETE FROM player_challenges WHERE digest=? AND expires>? RETURNING challenge,kind,handle',
    ticket,
    now,
  ).first()
  if (!challenge || kind !== challenge.kind) return denied()
  const response = body.proof
  if (!response || typeof response.id !== 'string' || response.id.length > 1400) return denied()
  const proof = {
    response,
    expectedChallenge: challenge.challenge,
    expectedOrigin: origin,
    expectedRPID: hostname,
    requireUserVerification: true,
  }
  let id
  if (kind === 'create' || kind === 'add') {
    if (kind === 'create' ? current : !current || challenge.handle !== binding) return denied()
    let check
    try {
      check = await verifyRegistrationResponse({ ...proof, supportedAlgorithmIDs: algorithms })
    } catch {
      return denied()
    }
    if (!check.verified || !check.registrationInfo) return denied()
    const { credential } = check.registrationInfo
    if (response.id !== credential.id || response.clientExtensionResults?.credProps?.rk === false)
      return denied()
    id = current?.id ?? challenge.handle
    const key = [credential.id, id, b64.fromBuffer(credential.publicKey), credential.counter]
    if (kind === 'add') {
      // Two providers may finish simultaneously. Enforce the limit and
      // recheck the session in the write, not just before the prompt.
      const added = await sql(
        `INSERT INTO player_passkeys(credential,player,public_key,counter)
         SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM player_passkeys WHERE player=?)=1
         AND EXISTS (SELECT 1 FROM player_sessions WHERE digest=? AND player=? AND expires>?)
         ON CONFLICT DO NOTHING RETURNING player`,
        ...key,
        id,
        session,
        id,
        Date.now(),
      ).first()
      return added
        ? reply({ count: 2 })
        : fail('Could not add this passkey. Check the saved passkeys and try again.', 409)
    }
    try {
      // Keep the first key and its profile together on a failed write.
      await db.batch([
        sql(
          'INSERT INTO players(id,revision,profile) VALUES(?,?,?)',
          id,
          crypto.randomUUID(),
          JSON.stringify(profile(body.profile)),
        ),
        sql('INSERT INTO player_passkeys(credential,player,public_key,counter) VALUES(?,?,?,?)', ...key),
      ])
    } catch (error) {
      if (/UNIQUE constraint failed/.test(error.message))
        return fail('That passkey is already in use. Try signing in.', 409)
      throw error
    }
  } else {
    const account = await sql(
      'SELECT player AS id,credential,public_key,counter FROM player_passkeys WHERE credential=?',
      response.id,
    ).first()
    if (
      !account ||
      (kind === 'login'
        ? current || response.response?.userHandle !== account.id
        : !current || current.id !== account.id || challenge.handle !== binding)
    )
      return denied()
    id = account.id
    let check
    try {
      check = await verifyAuthenticationResponse({
        ...proof,
        credential: {
          id: account.credential,
          publicKey: b64.toBuffer(account.public_key),
          counter: account.counter,
        },
      })
    } catch {
      return denied()
    }
    if (!check.verified) return denied()
    const verified = await sql(
      'UPDATE player_passkeys SET counter=? WHERE credential=? AND player=? AND counter=? RETURNING player',
      check.authenticationInfo.newCounter,
      account.credential,
      id,
      account.counter,
    ).first()
    if (!verified) return denied()
    if (kind === 'backup')
      return issue('add', await registration(JSON.parse(current.profile).name, await keys()))
    // Another browser can keep a different key or end this session
    // while a user is in a prompt. Recheck both at the point of change.
    if (kind === 'keep' || kind === 'others' || kind === 'erase') {
      const allowed = `EXISTS (SELECT 1 FROM player_passkeys k JOIN player_sessions s ON s.player=k.player
          WHERE k.credential=? AND k.player=? AND s.digest=? AND s.expires>?)`
      const proofArgs = [account.credential, id, session, Date.now()]
      if (kind === 'erase') {
        const deleted = await sql(
          'DELETE FROM players WHERE id=? AND ' + allowed + ' RETURNING id',
          id,
          ...proofArgs,
        ).first()
        if (!deleted) return missing()
        return reply({ id: null }, 200, cookie('session', '', 0))
      }
      const changes = [
        sql(
          'DELETE FROM player_sessions WHERE player=? AND digest<>? AND ' + allowed,
          id,
          session,
          ...proofArgs,
        ),
      ]
      if (kind === 'keep')
        changes.push(
          sql(
            'DELETE FROM player_passkeys WHERE player=? AND credential<>? AND ' + allowed,
            id,
            account.credential,
            ...proofArgs,
          ),
        )
      changes.push(sql('SELECT 1 WHERE ' + allowed, ...proofArgs))
      const result = await db.batch(changes)
      return result.at(-1).results.length ? reply({ ok: true }) : missing()
    }
    if (kind !== 'login') return denied()
  }
  const token = secret()
  const joined = await sql(
    `INSERT INTO player_sessions(digest,player,expires)
     SELECT ?,player,? FROM player_passkeys WHERE credential=? AND player=? RETURNING player`,
    await digest(token),
    Date.now() + sessionSeconds * 1000,
    response.id,
    id,
  ).first()
  if (!joined) return denied()
  const row = await sql('SELECT id, revision, profile FROM players WHERE id=?', id).first()
  if (!row) return denied()
  return reply(data(row), 200, cookie('session', token, sessionSeconds))
}
