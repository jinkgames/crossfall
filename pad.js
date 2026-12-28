// The phone's side of a phone controller. It holds no game state: it sends what
// is pressed and how far it has turned, and shows what the big screen sends back.
import { Room, roomID } from './link.js'

const $ = (id) => document.getElementById(id)
const code = new URLSearchParams(location.search).get('pad') || ''
let party
try {
  party = Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0).toString(16).padStart(2, '0'),
  ).join('')
} catch {}
const usable = /^[a-f0-9]{32}$/.test(party)
if (!usable) say('This link is incomplete. Scan the code on the big screen again.')

// The same phone keeps its seat when the page reloads.
const token = (sessionStorage.pad ||= roomID())
const input = { mode: 'game', token, held: 0, x: 0, y: 0, sprint: false, turn: [0, 0], level: 0 }
let link, buzz, wake
function say(text) {
  $('word').textContent = text
  $('welcome').hidden = false
  $('pad').hidden = true
  $('padJoin').disabled = !usable
}
function drop(text = 'Lost the big screen. Tap Join to reconnect, or scan its code again.') {
  link?.close()
  link = null
  stayAwake()
  say(text)
}
$('padJoin').onclick = async () => {
  $('padJoin').disabled = true
  // iPhone grants motion only from a tap, so ask before anything waits.
  const asked = askMotion()
  document.documentElement
    .requestFullscreen?.()
    .then(() => screen.orientation.lock('landscape'))
    .catch(() => {})
  await asked
  $('word').textContent = 'Joining…'
  buzz = undefined
  const next = (link = new Room(roomID(), 0, 'Phone', show, () => next === link && drop()))
  next.party = party
  next.source = () => input
  try {
    await next.open()
  } catch {
    if (next === link) drop('That screen is not accepting phones. Scan its code again.')
  }
}
addEventListener('pagehide', () => {
  release()
  send()
  link?.close()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    release()
    send()
  }
  stayAwake()
})
function stayAwake() {
  if (!document.hidden && link) navigator.wakeLock?.request('screen').then((lock) => (wake = lock)).catch(() => {})
  else wake?.release()
}

function show(s) {
  if (s.full) return drop('No free place. Four players are in, or a match is already running.')
  if (!s.seat) return
  if ($('pad').hidden) {
    $('welcome').hidden = true
    $('pad').hidden = false
    stayAwake()
  }
  $('who').textContent = 'P' + s.seat
  $('pad').style.setProperty('--seat', s.color)
  $('status').textContent = s.playing ? '+' + s.hp + ' · ' + s.item + ' · ' + s.ammo : 'You’re in. Start on the big screen'
  // Half the round trip, measured from this phone's own clock.
  if (link.rtt !== undefined) {
    $('padPing').dataset.ms = link.rtt / 2
    $('padPing').textContent = Math.round(link.rtt / 2) + ' ms'
  }
  if (buzz !== undefined && s.buzz !== buzz) {
    navigator.vibrate?.(s.strength)
    // iPhone browsers can't vibrate, so a hit also flashes.
    if (s.strength > 40) {
      $('pad').classList.add('jolt')
      setTimeout(() => $('pad').classList.remove('jolt'), 60)
    }
  }
  buzz = s.buzz
}

// Touch. Fingers slide freely, so follow each from where it landed.
const send = () => link?.push()
const touches = []
function finger(el, { down, move, up }) {
  const fingers = new Map()
  touches.push(fingers)
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    try {
      el.setPointerCapture(e.pointerId)
    } catch {}
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    down?.(e)
    send()
  })
  el.addEventListener('pointermove', (e) => {
    const from = fingers.get(e.pointerId)
    if (from) move?.(e, from)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(type, (e) => {
      if (!fingers.delete(e.pointerId)) return
      up?.(e, fingers.size)
      send()
    })
}
let stickPointer
finger($('padStick'), {
  move(e, [x, y]) {
    const dx = (e.clientX - x) / 56,
      dy = (e.clientY - y) / 56,
      n = Math.max(1, Math.hypot(dx, dy))
    lean(dx / n, dy / n, e.pointerId)
    send()
  },
  up(e) {
    if (stickPointer === e.pointerId) lean(0, 0)
  },
})
function lean(x, y, pointerId) {
  stickPointer = pointerId
  input.x = +x.toFixed(3)
  input.y = +y.toFixed(3)
  input.sprint = y < -0.9
  $('nub').style.transform = 'translate(-50%,-50%) translate(' + x * 56 + 'px,' + y * 56 + 'px)'
}
function turn(x, y) {
  input.turn = [+(input.turn[0] + x).toFixed(5), +(input.turn[1] + y).toFixed(5)]
}
function drag(e, from) {
  turn((e.clientX - from[0]) * 0.006, (e.clientY - from[1]) * 0.006)
  from[0] = e.clientX
  from[1] = e.clientY
}
finger($('padLook'), { move: drag })
// Bits follow the standard controller, which the big screen already understands.
const bits = { padFire: 7, padAim: 6, padJump: 0, padDuck: 1, padLoad: 2, padSwap: 5 }
for (const [id, bit] of Object.entries(bits))
  finger($(id), {
    down() {
      input.held |= 1 << bit
      $(id).classList.add('on')
    },
    move: drag,
    up(e, remaining) {
      if (remaining) return
      input.held &= ~(1 << bit)
      $(id).classList.remove('on')
    },
  })
function release() {
  for (const fingers of touches) fingers.clear()
  input.held = 0
  lean(0, 0)
  for (const id of Object.keys(bits)) $(id).classList.remove('on')
}

// Motion aiming. Turn about the real vertical, so it works at any comfortable tilt.
let motion = false
// Browsers give motion only to https pages, so a plain home address has touch alone.
const canTurn = window.isSecureContext && !!window.DeviceMotionEvent
$('padMotion').hidden = !canTurn
async function askMotion() {
  if (!canTurn) return
  try {
    const answers = await Promise.all(
      [DeviceMotionEvent, window.DeviceOrientationEvent].map((type) => type?.requestPermission?.() ?? 'granted'),
    )
    setMotion(answers[0] === 'granted')
  } catch {
    setMotion(false)
  }
}
function setMotion(on) {
  motion = on
  $('padMotion').textContent = 'Motion ' + (on ? 'on' : 'off')
  $('padMotion').setAttribute('aria-pressed', on)
}
$('padMotion').onclick = () => (motion ? setMotion(false) : askMotion())
$('padCenter').onclick = () => {
  input.level++
  send()
}
// iOS reports gravity with the opposite sign to the specification.
const gravity = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) ? -1 : 1
const gain = 2
let last
addEventListener('devicemotion', (e) => {
  const now = performance.now(),
    dt = Math.min(0.05, (now - (last ?? now)) / 1000)
  last = now
  const r = e.rotationRate,
    g = e.accelerationIncludingGravity
  if (!motion || !link || r?.alpha == null || g?.x == null) return
  // Ignore sensor noise in a still hand, then ease in so small aim stays smooth.
  const speed = Math.hypot(r.alpha, r.beta, r.gamma)
  const live = Math.max(0, Math.min(1, (speed - 1) / 2))
  const angle = ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180
  const size = (Math.hypot(g.x, g.y, g.z) || 1) * gravity
  const left = (r.alpha * g.x + r.beta * g.y + r.gamma * g.z) / size
  const up = r.alpha * Math.cos(angle) - r.beta * Math.sin(angle)
  const k = (live * gain * dt * Math.PI) / 180
  if (k) turn(-left * k, -up * k)
})
