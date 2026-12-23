// The big screen's side of phones as controllers. Each phone is a guest in a
// private room, on the same direct or relayed link that a party uses.
import { Room, roomID, roomRequest } from './link.js'
import { drawCode } from './qr.js'

// 32 hex digits become 22 link characters, which keeps the code coarse enough to scan from a sofa.
export const shortID = (hex) =>
  btoa(String.fromCharCode(...hex.match(/../g).map((x) => parseInt(x, 16))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .slice(0, 22)

// Radians in one update. Nobody turns a phone further, so more is a bad packet.
const swingLimit = 3

export function phoneHost(map, open) {
  let id,
    key,
    timer,
    lobby,
    closed,
    seq = 0
  const links = new Map()
  const phones = new Map()

  async function create() {
    const next = roomID()
    key = roomID()
    seq = 0
    await roomRequest({ id: next, key, action: 'party-create', map: map() })
    id = next
    draw()
  }
  function draw() {
    if (!open() || !id) return
    const local = ['localhost', '127.0.0.1'].includes(location.hostname)
    drawCode(lobby.code, new URL('pad.html?pad=' + shortID(id), location.href).href)
    lobby.code.hidden = false
    lobby.code.dataset.ready = ''
    lobby.help.innerHTML =
      '<b>Phone:</b> scan the code to use it as a controller, with motion aiming.' +
      (local ? ' This page is on localhost, so open it at this computer’s network address first.' : '')
  }
  // Keep admitting through a match, so a phone that reloads finds its seat.
  async function discover() {
    clearTimeout(timer)
    try {
      if (!id) await create()
      const { seats } = await roomRequest({ id, key, action: 'party-list', seq: ++seq, open: true })
      if (closed) return
      for (const seat of seats) if (!links.has(seat)) connect(seat)
      for (const [seat, link] of links) if (!seats.includes(seat) && !link.direct) lose(seat)
    } catch (e) {
      // Rooms last an hour. Open a fresh one and draw its code.
      if (e.final) id = null
      if (!id && open()) lobby.help.textContent = 'Phones can’t connect right now. Controllers still work.'
    }
    if (!closed && (open() || phones.size)) timer = setTimeout(discover, open() ? 950 : 2500)
  }
  function lose(seat) {
    const link = links.get(seat)
    links.delete(seat)
    link?.close()
    const phone = link?.phone
    if (phone?.link !== link) return
    phone.link = null
    // Between matches a lost phone gives up its place. During one it can come back.
    if (open()) {
      phones.delete(phone.token)
      lobby.leave(phone)
    }
  }
  function connect(seat) {
    const link = new Room(seat, 0, 'Screen', (s) => receive(link, s), () => lose(seat))
    Object.assign(link, { host: true, party: id, key, hp: 100, gunGame: false })
    link.source = () => ({ mode: 'game', ...link.phone?.state })
    links.set(seat, link)
    link.open().catch(() => lose(seat))
  }
  function receive(link, s) {
    if (typeof s.token !== 'string' || s.token.length !== 32) return
    if (!link.phone) {
      let phone = phones.get(s.token)
      if (!phone) {
        phone = makePhone(s.token)
        if (!open() || !lobby.join(phone)) return (link.phone = { state: { full: true } })
        phones.set(s.token, phone)
      }
      // The same phone after a reload. Count its motion from where it starts now.
      phone.link = link
      phone.fresh = true
      link.phone = phone
    }
    if (link.phone.link === link) link.phone.input = s
  }
  function makePhone(token) {
    let turn, level
    const idle = { held: 0, axes: [0, 0, 0, 0], sprint: false }
    const phone = {
      token,
      state: { seat: 0, buzz: 0, strength: 0 },
      source() {
        const { link, input } = phone
        // Let go of everything when a phone goes quiet, rather than running on.
        if (!link || !input || Date.now() - link.seen > 700) return idle
        const [x, y] = [input.x, input.y].map((n) => (Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0))
        return { held: input.held & 0xffff, axes: [x, y, 0, 0], sprint: input.sprint === true }
      },
      // The phone sends how far it has turned in total. A lost packet costs nothing.
      swing() {
        const { input } = phone
        if (!Array.isArray(input?.turn) || input.turn.length !== 2 || !input.turn.every(Number.isFinite)) return
        if (phone.fresh || !turn) {
          turn = input.turn
          level = input.level
          phone.fresh = false
        }
        const [x, y] = [0, 1].map((i) => Math.max(-swingLimit, Math.min(swingLimit, input.turn[i] - turn[i])))
        const out = { x, y, level: input.level !== level }
        turn = input.turn
        level = input.level
        return out
      },
      buzz(ms) {
        phone.state.buzz++
        phone.state.strength = ms
        phone.link?.push()
      },
      show(values) {
        Object.assign(phone.state, values)
      },
      release() {
        phones.delete(token)
        const { link } = phone
        phone.link = null
        for (const [seat, other] of links)
          if (other === link) {
            links.delete(seat)
            link.close()
          }
      },
    }
    return phone
  }
  return {
    lobby(value) {
      lobby = value
      // A phone that left during a match gives up its place now.
      for (const phone of [...phones.values()])
        if (!phone.link) {
          phones.delete(phone.token)
          lobby.leave(phone)
        }
      if (id) draw()
      discover()
    },
    close() {
      closed = true
      clearTimeout(timer)
      for (const link of links.values()) link.close(true)
      if (id) roomRequest({ id, key, action: 'party-close' }, true).catch(() => {})
    },
  }
}
