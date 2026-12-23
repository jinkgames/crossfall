// Two to four players on one screen: who is in, what they hold, where they look.
import { buttons, controllers, stick } from './gamepad.js'

export const seatLimit = 4
export const seatColors = ['#ff9a4d', '#5fd4ff', '#c9f25b', '#e39bff']

// The keyboard seat reads the page's own key and mouse state.
export function keyboardPad() {
  const still = { x: 0, y: 0 }
  return { active: false, move: still, look: still, reset() {}, read: () => true }
}

// One controller, tied to one seat. The menus keep using the shared one.
export function seatPad(index, settings, press) {
  let previous = 0,
    resting = true
  const move = { x: 0, y: 0 },
    look = { x: 0, y: 0 }
  const pad = {
    index,
    active: true,
    move,
    look,
    get speed() {
      return 3.6 * settings.padSpeed * 0.01
    },
    crouch: false,
    sprint: false,
    reset() {
      move.x = move.y = look.x = look.y = 0
      pad.crouch = pad.sprint = false
      // A button held through a menu must not fire on the way back.
      resting = true
    },
    // False once the controller is gone.
    read() {
      const device = controllers().find((p) => p.index === index)
      if (!device) return false
      const held = buttons(device, previous)
      const edges = held ^ previous
      previous = held
      const a = device.axes
      stick(move, settings.padDead * 0.01, a[0], a[1])
      stick(look, settings.padDead * 0.01, a[2], a[3], true)
      if (resting) {
        if (!held) resting = false
        return true
      }
      pad.crouch = !!(held & 2)
      if (held & edges & (1 << 10)) pad.sprint = !pad.sprint
      if ((!move.x && !move.y) || pad.crouch) pad.sprint = false
      for (let i = 0; i < 16 && !resting; i++) if (edges & (1 << i)) press(i, !!(held & (1 << i)))
      return true
    },
  }
  return pad
}

// Equal tiles, so every view shares one set of render targets. Two players
// stack: a wide view suits a shooter. The fourth tile stays dark for three.
export function tiles(n, width, height) {
  if (n < 3) return Array.from({ length: n }, (_, i) => ({ x: 0, y: (i * height) / n, w: width, h: height / n }))
  return Array.from({ length: n }, (_, i) => ({
    x: ((i % 2) * width) / 2,
    y: ((i >> 1) * height) / 2,
    w: width / 2,
    h: height / 2,
  }))
}

export function seatHud(root, seat, i) {
  const el = document.createElement('div')
  el.className = 'seatHUD'
  el.style.setProperty('--seat', seatColors[i])
  el.innerHTML =
    '<canvas></canvas><i class="hurt"></i><div class="note"></div><div class="tip"></div>' +
    '<div class="life"><b class="tag"></b><span class="big"></span><div class="bar"><i></i></div><small></small></div>' +
    '<div class="gun"><small></small><span class="big"></span></div>'
  el.querySelector('.tag').textContent = seat.name
  root.append(el)
  const find = (s) => el.querySelector(s)
  const parts = {
    note: find('.note'),
    tip: find('.tip'),
    health: find('.life .big'),
    stage: find('.life small'),
    held: find('.gun small'),
    ammo: find('.gun .big'),
  }
  const shown = {}
  return {
    glass: find('canvas'),
    place({ x, y, w, h }) {
      Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })
      const glass = find('canvas')
      glass.width = w
      glass.height = h
      glass.key = ''
    },
    show(values, life, hurt) {
      for (const [name, value] of Object.entries(values))
        if (shown[name] !== value) parts[name].innerHTML = shown[name] = value
      find('.bar i').style.width = life * 100 + '%'
      find('.hurt').style.opacity = hurt
    },
  }
}

// Join by pressing A. The controllers drive the lobby, so the shared menu
// controller stays off while it is open.
export function couchLobby(seats, { panel, action, option, back, setup, start, settings, press }) {
  const $ = (id) => document.getElementById(id)
  const held = []
  panel(
    'couch',
    'Same screen',
    '<div id="seats" class="couchSeats"></div>' +
      '<p class="note">Press <b>A</b> on a controller to join and <b>B</b> to leave. Up to four players share this screen.</p>' +
      '<div class="pair">' +
      option('couchMap', '') +
      option('couchMode', '') +
      '</div>' +
      action('go', 'Start match'),
    back,
  )
  function join(seat) {
    if (seats.length >= seatLimit) return
    // The keyboard belongs to player one, where the page's own input goes.
    if (seat.keyboard) seats.unshift(seat)
    else seats.push(seat)
    draw()
  }
  function drop(seat) {
    seats.splice(seats.indexOf(seat), 1)
    draw()
  }
  const keyboard = () => seats.find((s) => s.keyboard)
  const addKeyboard = () => join({ keyboard: true, label: 'Keyboard & mouse', pad: keyboardPad() })
  function draw() {
    seats.forEach((seat, i) => (seat.name = i ? 'Player ' + (i + 1) : settings.name))
    $('seats').innerHTML = Array.from({ length: seatLimit }, (_, i) => {
      const seat = seats[i]
      if (seat)
        return (
          '<div class="seat" style="border-color:' +
          seatColors[i] +
          '"><b style="color:' +
          seatColors[i] +
          '">P' +
          (i + 1) +
          '</b><div><strong></strong><small class="present">' +
          seat.label +
          '</small></div>' +
          (seat.keyboard ? '<button id="noKeyboard" aria-label="Remove keyboard player">×</button>' : '') +
          '</div>'
        )
      return i === seats.length && !keyboard()
        ? '<button class="emptySeat" id="useKeyboard"><b>+</b> Keyboard & mouse</button>'
        : '<div class="emptySeat"><b>+</b> Press A</div>'
    }).join('')
    for (const [i, el] of $('seats').querySelectorAll('strong').entries()) el.textContent = seats[i].name
    if ($('noKeyboard')) $('noKeyboard').onclick = () => drop(keyboard())
    if ($('useKeyboard')) $('useKeyboard').onclick = addKeyboard
    const { map, mode } = setup()
    $('couchMap').innerHTML = 'Map <b>' + map + '</b>'
    $('couchMode').innerHTML = 'Mode <b>' + mode + '</b>'
    $('go').disabled = seats.length < 2
    $('go').textContent = seats.length < 2 ? 'Add a second player' : 'Start match'
  }
  const change = (what) => {
    setup(what)
    draw()
  }
  $('couchMap').onclick = () => change('map')
  $('couchMode').onclick = () => change('mode')
  $('go').onclick = start
  // Whatever is down as the lobby opens, such as the A that opened it, waits for release.
  for (const device of controllers()) held[device.index] = buttons(device, 0)
  if (!seats.length) addKeyboard()
  draw()
  return function poll() {
    for (const device of controllers()) {
      const { index } = device
      const now = buttons(device, held[index] || 0),
        down = now & ~(held[index] || 0)
      held[index] = now
      const seat = seats.find((s) => s.pad.index === index)
      if (down & 1 && !seat) join({ label: 'Controller ' + (index + 1), pad: seatPad(index, settings, (i, on) => press(index, i, on)) })
      if (!seat) continue
      if (down & 2) drop(seat)
      if (down & 4) change('mode')
      if (down & 8) change('map')
      if (down & (1 << 9) && seats.length > 1) return start()
    }
  }
}
