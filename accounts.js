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
  const current =
    session &&
    (await sql(
      'SELECT id, credential, revision, profile FROM players JOIN player_sessions ON player=id WHERE digest=? AND expires>?',
      session,
      now,
    ).first())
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
    const saved = await sql(
      'UPDATE players SET profile=?, revision=? WHERE id=? AND revision=? RETURNING id, revision, profile',
      JSON.stringify(profile(body.profile)),
      [body.next, ...recent.slice(0, 15)].join(','),
      current.id,
      current.revision,
    ).first()
    if (saved) return reply(data(saved))
    const fresh = await sql('SELECT id,revision,profile FROM players WHERE id=?', current.id).first()
    if (!fresh) return missing()
    if (fresh.revision.split(',').includes(body.next)) return reply({ ...data(fresh), accepted: true })
    return reply(data(fresh), 409)
  }
  if (action === 'begin') {
    if (!['create', 'login', 'erase'].includes(kind)) return fail('Invalid request.')
    if (kind === 'erase') {
      if (!current || current.id !== body.id) return missing()
    } else if (current) return fail('Sign out of the current profile first.', 409)
    await sql('DELETE FROM player_challenges WHERE expires<=?', now).run()
    await sql('DELETE FROM player_sessions WHERE expires<=?', now).run()
    const options =
      kind === 'create'
        ? await generateRegistrationOptions({
            rpName: 'Crossfall',
            rpID: hostname,
            userName: callsign(body.name),
            timeout: 90000,
            attestationType: 'none',
            supportedAlgorithmIDs: algorithms,
            authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
          })
        : await generateAuthenticationOptions({
            rpID: hostname,
            timeout: 90000,
            userVerification: 'required',
            allowCredentials: current ? [{ id: current.credential }] : undefined,
          })
    const token = secret()
    await sql(
      'INSERT INTO player_challenges(digest,challenge,kind,handle,expires) VALUES(?,?,?,?,?)',
      await digest(token),
      options.challenge,
      kind,
      options.user?.id ?? current?.id ?? null,
      now + checkSeconds * 1000,
    ).run()
    return reply({ options }, 200, cookie('check', token, checkSeconds))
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
  let row
  if (kind === 'create') {
    if (current) return denied()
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
    row = await sql(
      'INSERT INTO players(id,credential,public_key,counter,revision,profile) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id,revision,profile',
      challenge.handle,
      credential.id,
      b64.fromBuffer(credential.publicKey),
      credential.counter,
      crypto.randomUUID(),
      JSON.stringify(profile(body.profile)),
    ).first()
    if (!row) return fail('That passkey is already in use. Try signing in.', 409)
  } else {
    const account = await sql(
      'SELECT id,credential,public_key,counter FROM players WHERE credential=?',
      response.id,
    ).first()
    if (
      !account ||
      (kind === 'erase'
        ? !current || current.id !== account.id || challenge.handle !== account.id
        : current || response.response?.userHandle !== account.id)
    )
      return denied()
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
    if (kind === 'erase') {
      await sql('DELETE FROM players WHERE id=?', account.id).run()
      return reply({ id: null }, 200, cookie('session', '', 0))
    }
    row = await sql(
      'UPDATE players SET counter=? WHERE id=? AND counter=? RETURNING id,revision,profile',
      check.authenticationInfo.newCounter,
      account.id,
      account.counter,
    ).first()
    if (!row) return denied()
  }
  const token = secret()
  await sql(
    'INSERT INTO player_sessions(digest,player,expires) VALUES(?,?,?)',
    await digest(token),
    row.id,
    Date.now() + sessionSeconds * 1000,
  ).run()
  return reply(data(row), 200, cookie('session', token, sessionSeconds))
}
