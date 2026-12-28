import { arenaMismatch, Room, roomID, roomRequest, seatWindow } from './link.js'
import { lineup, member, partySize, rules } from './party-rules.js'
import { arenas } from './arenas.js'

// One private, independently ordered link per guest. Each can switch
// between direct messages and the relay without affecting other guests.
export class Party {
  constructor(invite, player, events) {
    this.host = !invite
    this.id = invite || roomID()
    this.key = roomID()
    this.events = events
    this.local = member(player, true, 2)
    this.rules = rules(player)
    this.phase = 'lobby'
    this.links = []
    this.members = this.host ? [this.local] : []
    this.you = this.host ? 0 : -1
    this.match = 0
    this.revision = 0
    this.seq = 0
    this.ready = false
  }
  // A party with a room code shares the short link that matches the
  // code on screen. Without one (busy code space) it keeps the long link.
  get url() {
    return location.origin + location.pathname + (this.code ? '?code=' + this.code : '?party=' + this.id)
  }
  get canStart() {
    return (
      this.host &&
      this.links.length > 0 &&
      this.members.length === this.links.length + 1 &&
      this.members.every((m) => m.ready && m.route)
    )
  }
  get heldSeat() {
    if (this.host) {
      const link = this.links.find((c) => c.peer?.returning === this.match)
      if (link) return [link.seat, Math.max(1, Math.ceil((link.seen + seatWindow - Date.now()) / 1000))]
      return
    }
    // The host may go quiet during a reload. Age its last countdown locally.
    const host = this.links[0]
    const held = host?.peer?.body?.held
    if (!Array.isArray(held)) return
    const [seat, seconds] = held
    if (!Number.isInteger(seat) || !this.players[seat]) return
    if (!Number.isInteger(seconds) || seconds <= 0 || seconds > seatWindow / 1000) return
    const left = seconds - Math.floor((Date.now() - host.seen) / 1000)
    if (left > 0) return [seat, left]
  }
  get route() {
    if (!this.links.length) return 'SOLO'
    let direct = 0
    for (const c of this.links) if (c.direct) direct++
    return !direct ? 'RELAY' : direct === this.links.length ? 'DIRECT' : 'MIXED'
  }
  async open(seat) {
    if (this.host) {
      const info = await roomRequest({
        id: this.id,
        key: this.key,
        action: 'party-create',
        map: this.rules.map,
      })
      if (typeof info.code === 'string' && /^[0-9]{4}$/.test(info.code)) this.code = info.code
      if (this.closed) return this.removeLobby()
      this.discover()
    } else {
      if (seat) {
        this.returning = seat
        this.match = seat.match - 1
        this.ready = true
        this.revision = seat.revision
      }
      await this.connect(seat?.id ?? roomID(), seat)
    }
  }
  connect(id, seat) {
    const c = new Room(
      this.host ? null : id,
      this.rules.map,
      this.local.name,
      (s) => (this.host ? this.fromGuest(c, s) : this.fromHost(s)),
      (reason) => (this.host ? this.drop(c) : this.events.fail(reason)),
      this.rules.health,
      this.rules.mode,
      this.local,
    )
    c.party = this.id
    if (this.host) {
      c.id = id
      c.key = this.key
    }
    c.source = () => (this.host ? this.toGuest(c) : this.toHost())
    this.links.push(c)
    return c.open(seat)
  }
  // Poll only while the lobby is open. The game uses the individual
  // connections and needs no additional service calls for a roster.
  async discover(lock = false) {
    if (this.closed || this.phase !== 'lobby') return
    clearTimeout(this.timer)
    const seq = ++this.seq
    this.locking = lock
    if (lock) this.events.change()
    try {
      const { seats } = await roomRequest({
        id: this.id,
        key: this.key,
        action: 'party-list',
        seq,
        open: !lock,
      })
      if (this.closed || this.seq !== seq) return
      this.offline = 0
      for (const c of [...this.links]) if (!seats.includes(c.id)) this.drop(c)
      for (const id of seats) if (!this.links.some((c) => c.id === id)) this.connect(id).catch(() => {})
      this.refresh()
      if (lock && this.canStart) {
        this.links.forEach((c, i) => {
          c.seat = i + 1
          c.final = null
        })
        this.match++
        this.begin()
        return
      }
    } catch (e) {
      if (this.closed || this.seq !== seq) return
      this.offline ||= Date.now()
      if (e.final || Date.now() - this.offline > 18000)
        return this.events.fail(e.final ? e.message : 'Lost connection to the party.')
    }
    this.locking = false
    this.events.change()
    this.timer = setTimeout(() => this.discover(), lock ? 80 : 950)
  }
  refresh() {
    this.members = [
      this.local,
      ...this.links.map((c) => {
        const p = c.peer
        const joined = p?.mode === 'lobby' && p.match === this.match && p.revision === this.revision
        const player = member(
          p,
          joined && !c.needsUpdate && p.ready,
          p && Date.now() - c.seen < 3500 ? (c.direct ? 2 : 1) : 0,
        )
        if (joined && c.needsUpdate) player.update = true
        return player
      }),
    ]
    this.events.change()
  }
  nextMap() {
    this.setRules({ ...this.rules, map: (this.rules.map + 1) % arenas.length })
  }
  setRules(next) {
    if (!this.host || this.phase !== 'lobby' || this.locking) return
    next = rules(next)
    if (JSON.stringify(next) === JSON.stringify(this.rules)) return
    this.revision++
    this.rules = next
    this.links.forEach((c) => this.brief(c))
    this.refresh()
  }
  // Each link repeats the health and mode it was opened with. Keep that current.
  brief(c) {
    c.hp = this.rules.health
    c.gunGame = this.rules.mode > 0
    c.marathon = this.rules.mode === 2
  }
  rename(name) {
    this.local.name = name
    for (const c of this.links) c.name = name
    if (this.host) this.refresh()
  }
  go() {
    if (this.phase !== 'lobby' || this.locking) return
    if (this.host) {
      if (this.canStart) this.discover(true)
    } else if (this.you > 0) {
      this.ready = true
      this.events.change()
    }
  }
  begin() {
    this.locking = false
    this.phase = 'game'
    this.started = Date.now()
    this.players = lineup(this.rules, this.members)
    this.snapshot = null
    this.events.start()
  }
  finish() {
    if (this.phase !== 'game') return
    if (this.host) {
      const result = { mode: 'end', match: this.match, body: this.events.read() }
      // Repeat the final frame until acknowledged, even if the host
      // has already returned to choose the next arena.
      for (const c of this.links) c.final = result
    }
    this.phase = 'end'
    this.ready = false
  }
  back() {
    this.phase = 'lobby'
    this.players = null
    if (this.host) {
      this.refresh()
      this.discover()
    }
  }
  drop(c) {
    if (this.closed || !c || !this.host || !this.links.includes(c)) return
    c.close()
    this.links.splice(this.links.indexOf(c), 1)
    if (this.phase === 'game') {
      this.players[c.seat].bot = true
      this.events.away(c.seat)
    } else this.refresh()
  }
  toGuest(c) {
    if (c.final) return c.final
    const mode = this.phase === 'game' ? 'game' : 'lobby'
    const packet = { mode, match: this.match }
    if (mode === 'game') {
      // A high-refresh host only builds one world update per frame
      // even when five friends request one simultaneously.
      packet.body = this.snapshot ??= this.events.read()
      if (c.peer?.mode === 'game' && c.peer.match === this.match) return packet
    }
    return {
      ...packet,
      rules: this.rules,
      members: this.members,
      revision: this.revision,
      you: mode === 'lobby' ? this.links.indexOf(c) + 1 : c.seat,
    }
  }
  toHost() {
    return {
      mode: this.phase,
      match: this.match,
      revision: this.revision,
      ready: this.ready,
      returning: this.returning?.match,
      generation: this.returning?.seq,
      body: this.phase === 'game' ? this.events.read() : undefined,
    }
  }
  fromGuest(c, s) {
    if (s.match === this.match && s.mode !== 'game') c.final = null
    if (this.phase !== 'game') {
      if (this.phase === 'lobby') {
        const marker = [s.name, s.ready, s.revision, s.match, s.mode, s.marathon, c.direct].join('/')
        if (marker !== c.marker) {
          c.marker = marker
          this.refresh()
        }
      }
      return
    }
    if (
      s.returning === this.match &&
      Number.isSafeInteger(s.generation) &&
      s.generation > (c.generation || 0) &&
      s.generation <= s.seq
    )
      c.connect(s.generation).catch(() => {})
    if (s.mode === 'game' && s.match === this.match) this.events.write(c.seat, s.body, false)
  }
  fromHost(s) {
    if (!Number.isSafeInteger(s.match) || s.match < this.match) return
    if (this.phase === 'lobby') {
      if (this.returning && (s.mode !== 'game' || s.match !== this.returning.match))
        return this.events.fail('This match finished. Open the invitation again to play the next one.')
      if (s.mode === 'end' || (s.mode === 'game' && (s.match !== this.match + 1 || !this.ready))) return
      if (
        !Array.isArray(s.members) ||
        s.members.length > partySize ||
        !Number.isInteger(s.you) ||
        s.you < 1 ||
        s.you >= s.members.length ||
        !Number.isSafeInteger(s.revision)
      )
        return
      if (!Number.isInteger(s.rules?.map) || !arenas[s.rules.map]) return this.events.fail(arenaMismatch)
      if (
        this.returning &&
        (this.returning.map !== s.rules.map ||
          this.returning.mode !== s.rules.mode ||
          this.revision !== s.revision)
      )
        return this.events.fail('The host changed the match.')
      this.members = s.members.map((p) => member(p, p?.ready, p?.route))
      this.you = s.you
      if (this.revision !== s.revision) this.ready = false
      this.rules = rules(s.rules)
      this.brief(this.links[0])
      this.revision = s.revision
      this.match = s.match
      if (s.mode === 'lobby') return this.events.change()
      this.begin()
    }
    if (this.phase === 'game' && s.match === this.match && s.mode !== 'lobby')
      this.events.write(0, s.body, s.mode === 'end')
  }
  removeLobby() {
    roomRequest({ id: this.id, key: this.key, action: 'party-close' }, true).catch(() => {})
  }
  close() {
    if (this.closed) return
    this.closed = true
    clearTimeout(this.timer)
    for (const c of this.links) c.close(this.host)
    if (this.host) this.removeLobby()
  }
}
