import { arenas } from './arenas.js'
import { snapshotLimit } from './party-rules.js'

export const seatWindow = 20000
export const arenaMismatch =
  'The room and game disagree on the arena. Refresh both games and create a new invite.'

export const roomID = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
const noRoute =
  'No direct connection. Check that both codes were exchanged. If a local duel can’t connect, check local network access or use a hosted room in the browser. It can relay the match.'
const clean = (s) =>
  String(s || '')
    .replace(/[^a-z0-9 _.-]/gi, '')
    .slice(0, 14) || 'Rookie'
const parse = (t) => {
  try {
    return JSON.parse(t)
  } catch {
    return null
  }
}
export async function roomRequest(body, keepalive = false) {
  const res = await fetch('/duel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    keepalive,
    signal: AbortSignal.timeout(6500),
  })
  const out = await res.json()
  if (!res.ok)
    throw Object.assign(new Error(out.error || 'Room service unavailable'), {
      final: res.status == 410 || res.status == 409,
      status: res.status,
      retry: out.retry,
    })
  return out
}

export class Room {
  constructor(id, map, name, receive, fail, hp = 100, gunGame = false, style) {
    this.host = !id
    this.hp = this.host ? hp : null
    this.gunGame = this.host ? !!gunGame : null
    this.marathon = this.host && gunGame === 2
    this.id = id || roomID()
    this.key = roomID()
    this.map = map
    this.name = clean(name)
    this.emblem = style?.emblem
    this.tint = style?.tint
    this.receive = receive
    this.fail = fail
    this.seq = this.pollSeq = 0
    this.last = -1
    this.seen = 0
    this.closed = false
    this.state = { mode: 'lobby' }
    this.created = Date.now()
  }
  // Guests echo the rules after their first host packet. Wait for
  // that reply before treating a missing course as an older client.
  get needsUpdate() {
    const p = this.peer
    return (
      this.host &&
      this.gunGame &&
      !!(p?.maxHP || p?.ready) &&
      (p.gunGame !== true || (this.marathon && p.marathon !== true))
    )
  }
  get url() {
    return location.origin + location.pathname + '?duel=' + this.id
  }
  get direct() {
    return this.dc?.readyState === 'open' && Date.now() - (this.directTime || 0) < 1300
  }
  // A direct link can fail in one direction only. The relay rests while both
  // sides hear each other. Older downloads don't say whether they hear us.
  get mutual() {
    return this.direct && this.peer?.hears !== false
  }
  suspend(match) {
    // Advance both sequence numbers once. A keepalive that arrives after
    // the next document's first sync cannot overwrite its newer position.
    this.source = () => ({ mode: 'lobby', match: match - 1, returning: match, generation: this.seq + 1 })
    const state = this.packet()
    this.post({ action: 'sync', state, seq: ++this.pollSeq, signaled: true }, true).catch(() => {})
    if (this.dc?.readyState === 'open') {
      try {
        this.dc.send(state)
      } catch {}
    }
    this.detach()
  }
  async post(data, keepalive) {
    return roomRequest(
      { id: this.id, key: this.key, host: this.host, party: this.party, ...data },
      keepalive,
    )
  }
  async open(seat) {
    if (seat) {
      this.key = seat.key
      this.seq = seat.seq
      this.pollSeq = seat.pollSeq
      this.last = seat.last
      this.generation = seat.seq
    } else if (!this.party || !this.host) {
      const info = await this.post({ action: this.host ? 'create' : 'join', map: this.map })
      if (this.closed) {
        this.post({ action: 'leave' }).catch(() => {})
        return
      }
      if (!this.host) {
        if (!this.party && (!Number.isInteger(info.map) || !arenas[info.map]))
          throw Object.assign(new Error(arenaMismatch), { final: true })
        this.map = info.map
      }
    }
    this.seen = this.host && !this.party ? 0 : Date.now()
    this.connect().catch(() => {})
    this.poll()
    this.startUpdates()
  }
  // Send the current state now, over the direct link.
  push() {
    if (this.dc?.readyState !== 'open' || this.dc.bufferedAmount >= 9000) return
    try {
      this.dc.send(this.packet())
    } catch {
      this.directTime = 0
    }
  }
  startUpdates() {
    this.tick = setInterval(() => {
      this.push()
      // A direct link sends 30 updates per second without a database write.
      // Resume relay immediately when that stream goes quiet.
      if (!this.manual && this.sleeping && !this.mutual) {
        clearTimeout(this.timer)
        this.sleeping = false
        this.poll()
      }
      // Allow the guest time to copy the reply and the host to paste it.
      const limit =
        this.party && this.host && this.peer?.returning
          ? seatWindow
          : this.manual && !this.host && !this.peer
            ? 120000
            : 35000
      if (this.seen && Date.now() - this.seen > limit)
        this.fail(this.manual && !this.peer ? noRoute : 'Your friend disconnected.')
    }, 33)
  }
  packet() {
    if (this.source) this.state = this.source()
    // Echo the sender's own clock, subtracting only the time that the
    // packet spent waiting here. Peers do not need synchronized clocks.
    const at = Math.round(performance.now())
    return JSON.stringify({
      ...this.state,
      at,
      echo: this.replyAt,
      dwell: this.readAt === undefined ? undefined : at - this.readAt,
      // A duel keeps one arena. Party rules include their own revision
      // because a host can change arenas between games.
      arena: this.party ? undefined : this.map,
      maxHP: this.hp,
      gunGame: this.gunGame,
      marathon: this.marathon || undefined,
      name: this.name,
      emblem: this.emblem,
      tint: this.tint,
      hears: this.direct,
      seq: ++this.seq,
    })
  }
  consume(text, direct = false, age = 0) {
    if (
      this.closed ||
      !text ||
      typeof text != 'string' ||
      text.length > (this.party && !this.host ? snapshotLimit : 1600)
    )
      return
    let s = parse(text)
    if (this.duet && direct && s?.mode === 'left') {
      this.fail('Your friend left Sky Mail.')
      return
    }
    if (this.party && direct && s?.mode === 'left') {
      this.fail(
        this.host
          ? 'A guest left the party.'
          : s.all
            ? 'The host closed the party.'
            : 'The host released your seat.',
      )
      return
    }
    if (
      !s ||
      !Number.isSafeInteger(s.seq) ||
      s.seq <= this.last ||
      !['lobby', 'game', 'end'].includes(s.mode)
    )
      return
    if (!this.party && this.duet !== s.duet) {
      this.fail('These invitations are for different games. Check the Sky Mail or duel link.')
      return
    }
    if (!this.party && s.arena !== undefined && s.arena !== this.map) {
      this.fail(arenaMismatch)
      return
    }
    const now = Math.round(performance.now())
    if (Number.isFinite(s.at)) {
      this.readAt = now
      this.replyAt = s.at
    }
    if (Number.isFinite(s.echo) && Number.isFinite(s.dwell) && s.echo !== this.receipt) {
      this.receipt = s.echo
      const elapsed = now - s.echo - s.dwell
      if (elapsed >= 0 && elapsed < 5000)
        this.rtt = this.rtt === undefined ? elapsed : this.rtt * 0.8 + elapsed * 0.2
    }
    if (direct) this.directTime = Date.now()
    this.seen = Date.now() - age
    this.last = s.seq
    if (!this.host && this.hp === null) {
      this.hp = [100, 200, 500].includes(s.maxHP) ? s.maxHP : 100
      this.gunGame = s.gunGame === true
      this.marathon = this.gunGame && s.marathon === true
    }
    s.name = clean(s.name)
    this.peer = s
    this.receive(s)
  }
  async poll() {
    if (this.closed) return
    const started = performance.now()
    try {
      let offer = this.localSignal
      const response = await this.post({
        action: 'sync',
        state: this.packet(),
        signal: offer,
        signaled: !!this.remoteSignal,
        seq: ++this.pollSeq,
      })
      if (this.closed) return
      if (offer === this.localSignal) this.localSignal = null
      if (response.signal && !this.remoteSignal) {
        this.signal(response.signal).catch(() => {})
      }
      // A guest rejoining over the relay can receive a seconds-old seat countdown.
      if (response.age < 10000)
        this.consume(response.state, false, this.party && !this.host ? Math.max(0, response.age) : 0)
      this.failedAt = 0
    } catch (e) {
      this.failedAt ||= Date.now()
      if (!this.closed && !this.direct && (e.final || Date.now() - this.failedAt > 18000)) {
        this.fail(e.final ? e.message : 'Lost connection to the room.')
        return
      }
    }
    let delay = this.peer ? 360 : 970
    if (this.failedAt) delay = 1200
    else if (this.mutual) delay = 12000
    else if (this.state.mode === 'game') {
      // Keep at most one relay request in flight. Time on the wire
      // counts toward the 48 ms interval, including a slow round trip.
      delay = Math.max(0, 48 - (performance.now() - started))
    }
    if (!this.closed) {
      this.sleeping = delay === 12000
      this.timer = setTimeout(() => {
        this.sleeping = false
        this.poll()
      }, delay)
    }
  }
  async connect(generation) {
    if (generation) {
      // The relay can still hold the previous tab's ICE negotiation.
      // Tag a new pair with the outgoing tab's last packet number.
      this.generation = generation
      this.localSignal = this.remoteSignal = null
      this.dc?.close()
      this.pc?.close()
    }
    if (!window.RTCPeerConnection) return
    let pc = (this.pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }],
    }))
    if (this.manual)
      pc.onconnectionstatechange = () => {
        if (!this.closed && pc.connectionState === 'failed')
          this.fail(
            this.peer ? 'Lost the direct connection. Create a fresh duel to reconnect.' : noRoute,
          )
      }
    const attach = (dc) => {
      this.dc = dc
      dc.onclose = () => {
        if (this.manual && !this.closed) this.fail(this.peer ? 'Your friend left the duel.' : noRoute)
      }
      dc.onmessage = (e) => this.consume(e.data, true)
    }
    pc.ondatachannel = (e) => attach(e.channel)
    if (this.host) {
      attach(pc.createDataChannel('match', { ordered: false, maxRetransmits: 0 }))
      await this.describe(pc, await pc.createOffer())
    }
  }
  async describe(pc, sdp) {
    if (pc !== this.pc || this.closed) return
    await pc.setLocalDescription(sdp)
    if (pc.iceGatheringState !== 'complete')
      await new Promise((r) => {
        let timer = setTimeout(r, 2700)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer)
            r()
          }
        }
      })
    if (!this.closed && pc === this.pc) {
      const { type, sdp } = pc.localDescription
      this.localSignal = JSON.stringify({ type, sdp, generation: this.generation })
    }
  }
  // New downloads echo the host's existing room ID outside the WebRTC
  // description. Older downloads ignore it and reply without a tag.
  connectionCode(replyTo) {
    return btoa(
      JSON.stringify({
        map: this.map,
        sdp: this.localSignal,
        duel: this.host ? this.id : replyTo,
      }),
    )
  }
  readCode(text) {
    const invalid = { error: 'Paste the full code from your friend.' }
    let data
    try {
      data = parse(atob(text))
    } catch {
      return invalid
    }
    const signal = parse(data?.sdp)
    if (
      !Number.isInteger(data?.map) ||
      !arenas[data.map] ||
      (data.duel !== undefined &&
        (typeof data.duel !== 'string' || !/^[a-f0-9]{32}$/.test(data.duel))) ||
      typeof signal?.sdp !== 'string' ||
      !signal.sdp.startsWith('v=0') ||
      signal.generation !== undefined ||
      !['offer', 'answer'].includes(signal.type)
    )
      return invalid
    if (signal.type !== (this.host ? 'answer' : 'offer'))
      return {
        error: this.host
          ? 'That’s a host code. Paste your friend’s reply.'
          : 'That’s a reply. Paste the host code.',
      }
    if (this.host && (this.map !== data.map || (data.duel && data.duel !== this.id)))
      return { error: 'Reply for another duel. Resend your host code.' }
    return { map: data.map, sdp: data.sdp, duel: data.duel }
  }
  async signal(text) {
    const pc = this.pc
    const s = parse(text)
    if (!pc || !s || s.generation !== this.generation) return
    if (s.type !== (this.host ? 'answer' : 'offer') || typeof s.sdp !== 'string' || !s.sdp.trim()) return
    this.remoteSignal = text
    try {
      await pc.setRemoteDescription(s)
    } catch (error) {
      if (pc === this.pc && s.generation === this.generation && this.remoteSignal === text)
        this.remoteSignal = null
      throw error
    }
    if (pc !== this.pc || this.closed) return
    if (!this.host) await this.describe(pc, await pc.createAnswer())
  }
  detach() {
    this.closed = true
    clearTimeout(this.timer)
    clearInterval(this.tick)
    this.dc?.close()
    this.pc?.close()
  }
  close(localOnly = false) {
    if (this.closed) return
    if ((this.party || this.duet) && this.dc?.readyState === 'open') {
      try {
        this.dc.send(JSON.stringify({ mode: 'left', all: localOnly }))
      } catch {}
    }
    this.detach()
    if (this.manual || localOnly) return
    roomRequest({ id: this.id, key: this.key, party: this.party, action: 'leave' }, true).catch(() => {})
  }
}
