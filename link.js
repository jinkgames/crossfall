const hex = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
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
export class Room {
  constructor(id, map, name, receive, fail, hp = 100, gunGame = false, style) {
    this.host = !id
    this.hp = this.host ? hp : null
    this.gunGame = this.host ? !!gunGame : null
    this.id = id || hex()
    this.key = hex()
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
  get url() {
    return location.origin + location.pathname + '?duel=' + this.id
  }
  get direct() {
    return this.dc?.readyState === 'open' && Date.now() - (this.directTime || 0) < 1300
  }
  async post(data) {
    let res = await fetch('/duel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: this.id, key: this.key, host: this.host, ...data }),
      cache: 'no-store',
      signal: AbortSignal.timeout(6500),
    })
    let out = await res.json()
    if (!res.ok)
      throw Object.assign(new Error(out.error || 'Room service unavailable'), {
        final: res.status == 410 || res.status == 409,
      })
    return out
  }
  async open() {
    let info = await this.post({ action: this.host ? 'create' : 'join', map: this.map })
    if (this.closed) return
    if (!this.host) this.map = info.map
    this.seen = this.host ? 0 : Date.now()
    this.connect().catch(() => {})
    this.poll()
    this.startUpdates()
  }
  startUpdates() {
    this.tick = setInterval(() => {
      if (this.dc?.readyState == 'open' && this.dc.bufferedAmount < 9000) this.dc.send(this.packet())
      // A direct link sends 30 updates per second without a database write.
      // Resume relay immediately when that stream goes quiet.
      if (!this.manual && this.sleeping && !this.direct) {
        clearTimeout(this.timer)
        this.sleeping = false
        this.poll()
      }
      if (this.seen && Date.now() - this.seen > 35000) this.fail('Your friend disconnected.')
    }, 33)
  }
  packet() {
    return JSON.stringify({
      ...this.state,
      maxHP: this.hp,
      gunGame: this.gunGame,
      name: this.name,
      emblem: this.emblem,
      tint: this.tint,
      seq: ++this.seq,
    })
  }
  consume(text, direct = false) {
    if (this.closed || !text || typeof text != 'string' || text.length > 1600) return
    let s = parse(text)
    if (
      !s ||
      !Number.isSafeInteger(s.seq) ||
      s.seq <= this.last ||
      !['lobby', 'game', 'end'].includes(s.mode)
    )
      return
    if (direct) this.directTime = Date.now()
    this.seen = Date.now()
    this.last = s.seq
    if (!this.host && this.hp === null) {
      this.hp = [100, 200, 500].includes(s.maxHP) ? s.maxHP : 100
      this.gunGame = s.gunGame === true
    }
    s.name = clean(s.name)
    this.peer = s
    this.receive(s)
  }
  async poll() {
    if (this.closed) return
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
      if (offer) this.localSignal = null
      if (response.signal && !this.remoteSignal) {
        this.remoteSignal = response.signal
        this.signal(response.signal).catch(() => {})
      }
      if (response.age < 10000) this.consume(response.state)
      this.failedAt = 0
    } catch (e) {
      this.failedAt ||= Date.now()
      if (!this.closed && !this.direct && (e.final || Date.now() - this.failedAt > 18000)) {
        this.fail(e.final ? e.message : 'Lost connection to the room.')
        return
      }
    }
    let delay = this.failedAt
      ? 1200
      : this.direct
        ? 12000
        : this.state.mode == 'game'
          ? 48
          : this.peer
            ? 360
            : 970
    if (!this.closed) {
      this.sleeping = delay === 12000
      this.timer = setTimeout(() => {
        this.sleeping = false
        this.poll()
      }, delay)
    }
  }
  async connect() {
    if (!window.RTCPeerConnection) return
    let pc = (this.pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }],
    }))
    const attach = (dc) => {
      this.dc = dc
      dc.onclose = () => {
        if (this.manual && !this.closed) this.fail('Your friend left the duel.')
      }
      dc.onmessage = (e) => this.consume(e.data, true)
    }
    pc.ondatachannel = (e) => attach(e.channel)
    if (this.host) {
      attach(pc.createDataChannel('match', { ordered: false, maxRetransmits: 0 }))
      await this.describe(await pc.createOffer())
    }
  }
  async describe(sdp) {
    let pc = this.pc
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
    if (!this.closed) this.localSignal = JSON.stringify(pc.localDescription)
  }
  async signal(text) {
    if (!this.pc) return
    let s = parse(text)
    if (s?.type !== (this.host ? 'answer' : 'offer') || typeof s.sdp != 'string') return
    await this.pc.setRemoteDescription(s)
    if (!this.host) await this.describe(await this.pc.createAnswer())
  }
  close() {
    if (this.closed) return
    this.closed = true
    clearTimeout(this.timer)
    clearInterval(this.tick)
    this.dc?.close()
    this.pc?.close()
    if (this.manual) return
    fetch('/duel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ id: this.id, key: this.key, action: 'leave' }),
    }).catch(() => {})
  }
}
