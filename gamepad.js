// The layout changes between the letter book, a portrait phone and a TV.
// Choose among real controls in their rendered direction, including rows
// just outside the scroll port. Keep pressed/disabled semantics in the DOM.
const targets = 'button:enabled, input:enabled:not([readonly]), a[href]'
const available = (el) => el && el.getClientRects().length && !el.closest('[inert]')
const rect = (el) => el.getBoundingClientRect()
function neighbor(root, from, x, y) {
  const a = rect(from)
  let best = Infinity,
    target
  for (const el of root.querySelectorAll(targets)) {
    if (el === from || !available(el)) continue
    const b = rect(el)
    const dx = (b.left + b.right - a.left - a.right) / 2
    const dy = (b.top + b.bottom - a.top - a.bottom) / 2
    const along = x * dx + y * dy
    if (along < 3) continue
    const gap = x
      ? Math.max(0, b.top - a.bottom, a.top - b.bottom)
      : Math.max(0, b.left - a.right, a.left - b.right)
    const side = Math.abs(x * dy - y * dx)
    const forward = x ? along - (a.width + b.width) / 2 : along - (a.height + b.height) / 2
    // A key in the same row takes priority over a nearby diagonal.
    if (forward < -2 && gap > 0) continue
    const cost = Math.max(0, forward) + side * 0.35 + gap * 2
    if (cost < best) {
      target = el
      best = cost
    }
  }
  return target
}

function focus(el) {
  if (!el) return
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function initial(root, screen) {
  if (screen === 'home') return root.querySelector('#menu .primary')
  if (screen === 'shop') return root.querySelector('.aisles [aria-pressed=true]')
  if (screen === 'puzzle')
    return (
      root.querySelector('.solved:not([hidden])') ||
      root.querySelector('#takeoff:enabled') ||
      root.querySelector('[data-note]:enabled')
    )
  if ((screen === 'pause' || screen === 'end') && available(root.querySelector('#go:enabled')))
    return root.querySelector('#go')
  if (screen === 'circuit') return root.querySelector('#beginRun:enabled') || root.querySelector('#back')
  if (screen === 'confirm') return document.getElementById('back')
  if (screen === 'journal') {
    const first =
      root.querySelector(
        '#nextShot, #toPost, #nextLetter, #skySolo, [data-wish]:enabled, [aria-current=step]:enabled',
      ) || root.querySelector('.redInk:enabled, [data-page][aria-pressed=true]')
    if (available(first)) return first
  }
  return (
    Array.from(root.querySelectorAll(targets)).find((b) => b.id !== 'back' && available(b)) ||
    root.querySelector('#back')
  )
}

function navigate() {
  let direction,
    nextMove = 0,
    home
  return (screen, t, dt, buttons, pressed, movement, look) => {
    const root = document.getElementById(screen === 'home' ? 'home' : 'panel')
    const active = document.activeElement
    const current = root.contains(active) && active.matches(targets) && available(active) ? active : null
    if (current && screen === 'home') home = current
    let target = current
    if (!target) {
      target = screen === 'home' && available(home) ? home : initial(root, screen)
      focus(target)
    }
    if (pressed & ((1 << 1) | (1 << 9))) {
      if (screen !== 'home') root.querySelector('#back')?.click()
      else if (pressed & (1 << 1)) root.querySelector('#quit:not([hidden])')?.click()
      return
    }
    if (screen === 'puzzle' && pressed & 60) {
      const keys = root.querySelectorAll('[data-note]')
      const binding = keys.length === 4 ? [4, 2, 3, 5] : [4, 2, 5]
      const key = keys[binding.findIndex((n) => pressed & (1 << n))]
      if (available(key) && !key.disabled) {
        focus(key)
        key.click()
      }
      return
    }
    if (pressed & 1) {
      target?.click()
      return
    }
    // The right stick reads letters and long panels without moving focus.
    if (screen !== 'calibrate' && Math.abs(look.y) > 0.1) {
      const page = root.querySelector('.writing')
      const scroll = page && page.scrollHeight > page.clientHeight ? page : root
      scroll.scrollTop += look.y * dt * 800
    }
    const dx = Number(!!(buttons & (1 << 15))) - Number(!!(buttons & (1 << 14)))
    const dy = Number(!!(buttons & (1 << 13))) - Number(!!(buttons & (1 << 12)))
    const dpad = dx || dy || screen === 'calibrate'
    const x = dpad ? dx : movement.x
    const y = dpad ? dy : movement.y
    const horizontal = Math.abs(x) > Math.abs(y)
    const offset = horizontal ? x : y
    const d = Math.abs(offset) > 0.48 ? Math.sign(offset) * (horizontal ? 1 : 2) : 0
    if (!d || (direction === d && t < nextMove)) {
      if (!d) direction = 0
      return
    }
    nextMove = t + (d !== direction ? 320 : target?.type === 'range' ? 55 : 122)
    direction = d
    if (!target) return
    if (horizontal && target.type === 'range') {
      const prev = target.value
      if (d > 0) target.stepUp()
      else target.stepDown()
      if (target.value !== prev) target.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    focus(neighbor(root, target, horizontal ? d : 0, horizontal ? 0 : d / 2))
  }
}

// Use the browser's standard gamepad layout. Preserve the full travel at
// diagonals and reserve most of the right stick for small corrections.
function stick(out, dead, x = 0, y = 0, look = false) {
  const n = Math.hypot(x, y)
  const radius = Math.max(0, (Math.min(n, 1) - dead) / (1 - dead))
  const scale = n ? (radius * (look ? 0.2 + 0.8 * radius : 1)) / n : 0
  out.rawX = x
  out.rawY = y
  out.x = x * scale
  out.y = y * scale
}

export function gamepad(settings, onLeave, press) {
  let index = -1,
    check = !!navigator.getGamepads,
    previous = 0,
    center = false,
    last = 0,
    resting = true
  const menu = navigate()
  const move = { x: 0, y: 0, rawX: 0, rawY: 0 },
    look = { ...move }
  const state = {
    active: false,
    get connected() {
      return index !== -1
    },
    get speed() {
      return 3.6 * settings.padSpeed * 0.01
    },
    move,
    look,
    sprint: false,
    crouch: false,
    reset() {
      // Only suppress movement carried across a screen by this controller.
      // A guest joining by mouse must be able to run on the very first tilt.
      center = state.active
      move.x = move.y = look.x = look.y = 0
      move.rawX = move.rawY = look.rawX = look.rawY = 0
      state.crouch = state.sprint = false
      resting = true
    },
    read(t, screen) {
      if (!check) return
      let pads
      try {
        pads = navigator.getGamepads()
      } catch {
        check = false
        index = -1
        previous = 0
        return leave(true)
      }
      let pad = pads[index]
      if (!pad || !pad.connected) {
        if (index !== -1) {
          previous = 0
          leave(true)
        }
        index = -1
        for (const candidate of pads) {
          if (candidate?.connected && candidate.mapping === 'standard') {
            pad = candidate
            index = candidate.index
            break
          }
        }
        if (index === -1) {
          check = false
          return
        }
      }
      const dt = Math.min(0.055, Math.max(0, (t - last) * 0.001))
      last = t
      let held = 0
      for (let i = 0; i < 16; i++) {
        const b = pad.buttons[i]
        if (i === 6 || i === 7 ? b?.value > (previous & (1 << i) ? 0.26 : 0.48) : b?.pressed)
          held |= 1 << i
      }
      const edges = held ^ previous,
        down = held & edges
      previous = held
      if (screen === null || document.hidden || !document.hasFocus()) {
        state.reset()
        return
      }
      const a = pad.axes
      stick(move, settings.padDead * 0.01, a[0], a[1])
      stick(look, settings.padDead * 0.01, a[2], a[3], true)
      if (!state.active) {
        if (
          !down &&
          Math.max(Math.abs(move.x), Math.abs(move.y), Math.abs(look.x), Math.abs(look.y)) < 0.35
        )
          return
        state.active = true
        document.documentElement.classList.add('onPad')
        // Wake the menu without accepting the focused action on connect.
        if (screen) return menu(screen, t, dt, held, 0, move, look)
        resting = false
      }
      // Opening Supply with Up or pausing on the run must not also
      // move the selection. Wait for the D-pad and stick to return.
      if (center) {
        center = !!(held & 0xf000) || Math.hypot(move.x, move.y) > 0.45
        if (center && screen !== 'calibrate') move.x = move.y = 0
      }
      if (screen) {
        menu(screen, t, dt, center ? held & 0xfff : held, down, move, look)
        return
      }
      if (resting) {
        if (!held) resting = false
        return
      }
      state.crouch = !!(held & 2)
      if (down & (1 << 10)) state.sprint = !state.sprint
      if ((!move.x && !move.y) || state.crouch) state.sprint = false
      if (down & (1 << 9)) return press(9, true)
      for (let i = 0; i < 16 && !resting; i++) {
        if (edges & (1 << i)) press(i, !!(held & (1 << i)))
      }
    },
  }
  function leave(disconnected) {
    if (!state.active) return
    state.active = false
    document.documentElement.classList.remove('onPad')
    state.reset()
    onLeave(disconnected)
  }
  addEventListener('gamepadconnected', () => {
    check = !!navigator.getGamepads
  })
  addEventListener('gamepaddisconnected', (e) => {
    if (index !== e.gamepad.index) return
    index = -1
    previous = 0
    leave(true)
  })
  for (const event of ['keydown', 'pointerdown', 'wheel'])
    addEventListener(event, () => leave(false), true)
  return state
}
