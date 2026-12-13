import * as T from 'three'
import { box, group, mesh, rod, vec } from './world.js'
import { oval } from './models.js'
import { join, pin, hoop, circle, ink, parchment, brass, gold } from './felt.js'
import { wishPlate } from './wish-plate.js'
import * as fx from './audio.js'

const jade = 0x35d5bc,
  lapis = 0x2d477e,
  opal = 0xff916a,
  honey = 0xfda655
const radii = [1, 0.676, 0.351, 0]

// The two hands have different lengths and finials. The same pieces
// go back onto the clock at the hour when Bram stopped the train.
function hand(g, short) {
  const r = short ? 0.514 : 0.818
  const h = short ? 0.038 : 0.027
  box(g, 0, r * 0.4, 0, h * 2, r * 1.169, 0.042, ink)
  box(g, 0, r * 0.4, 0.023, h, r * 1.169, 0.018, short ? honey : parchment)
  if (short) {
    hoop(g, 0, r - 0.039, 0.014, 0.074, 0.019, lapis)
    hoop(g, 0, r - 0.039, 0.034, 0.074, 0.013, brass)
    oval(g, 0, r - 0.039, 0.045, 0.044, 0.044, 0.013, jade)
  } else pin(g, 0, r, 0.023, 0.086, parchment)
  oval(g, 0, -0.112, 0, h, h * 1.6, h, gold)
}
export function pointer(parent, index, floor) {
  const item = group()
  hand(item, index === 0)
  hoop(item, 0, 0, 0, 0.073, 0.017, brass)
  join(item, parent)
  return {
    root: item,
    move(t, at) {
      at.copy(floor)
      at.y += 1.196 + 0.142 * Math.sin(t * 2.1)
      item.position.copy(at).y -= 0.183
      item.rotation.set(0.072 * Math.sin(5 * t), 0.264 * Math.sin(t * 2.76), 0.49 * Math.cos(3.81 * t))
    },
  }
}

function glint(g, c) {
  for (let i = 0; i < 8; i++) {
    const a = (i * circle) / 8
    const r = i % 2 ? 0.16 : 0.271
    rod(g, vec(0, 0, 0), vec(Math.sin(a) * r, Math.cos(a) * r, 0), r * 0.34, i % 2 ? brass : c, 0.004, 5)
  }
  oval(g, 0, 0, 0, 0.08, 0.081, 0.1, parchment)
}
export function nightStar(parent, index, floor) {
  const g = group()
  glint(g, gold)
  hoop(g, 0, 0, 0, 0.352, 0.012, brass, true)
  pin(g, 0.349, 0, 0, 0.049, jade)
  join(g, parent)
  g.children[0].material.emissive.setRGB(0.594, 0.275, 0.072)
  return {
    root: g,
    move(t, at) {
      const a = 2.671 * t + index * 2.43
      at.copy(floor)
      at.y += 1.317 + 0.32 * Math.sin(a)
      at.z += 0.211 * Math.sin(a * 1.35)
      at.x += 0.281 * Math.cos(a * 1.121)
      g.position.copy(at)
      g.rotation.set(0.381 * Math.sin(a), a * 0.58, 0.17 * Math.cos(a))
    },
  }
}

function casework(g) {
  for (const s of [-1, 1]) {
    rod(g, vec(0.781 * s, -1.338, 0), vec(0.766 * s, -0.771, 0), 0.138, lapis, 0.095, 10)
    rod(g, vec(0.781 * s, -1.337, 0), vec(0.781 * s, -1.26, 0), 0.181, brass, 0.18, 12)
    for (let j = 0; j < 3; j++)
      oval(
        g,
        (0.778 + 0.089 * j) * s,
        -1.172 + 0.136 * j,
        0,
        0.071,
        0.184,
        0.058,
        j % 2 ? brass : lapis,
      ).rotation.z = -0.71 * s
  }
  rod(g, vec(0, 0, -0.142), vec(0, 0, 0), 1.182, ink, 1.193, 68)
  for (const [r, z, w, c] of [
    [1.188, -0.081, 0.032, brass],
    [1.153, 0, 0.049, lapis],
    [1.13, 0.03, 0.016, brass],
    [1.002, 0.011, 0.013, gold],
  ]) {
    hoop(g, 0, 0, z, r, w, c, false, 84)
  }
  const mark = group(g)
  mark.position.y = 1.203
  pin(mark, 0, 0, 0.059, 0.143, gold)
  for (let i = 0; i < 60; i++) {
    const ray = group(g)
    ray.rotation.z = (circle * i) / 60
    if (i % 5 === 0) {
      box(ray, 0, 1.07, 0.036, 0.047, 0.082, 0.024, brass).rotation.z = 0.551
      oval(ray, 0, 1.07, 0.051, 0.013, 0.026, 0.016, i % 15 ? jade : opal)
    } else box(ray, 0, 1.053, 0.023, 0.012, 0.046, 0.014, parchment)
  }
}

function panes(g, wish) {
  const texture = new T.CanvasTexture(wishPlate(wish))
  texture.colorSpace = T.SRGBColorSpace
  const enamel = new T.MeshBasicMaterial({ map: texture, toneMapped: false })
  return radii.slice(0, 3).map((r, i) => {
    const geo = new T.RingGeometry(radii[i + 1], r, 96)
    // Keep the glass in a shared coordinate system even though each
    // ring is independently rotatable about the movement.
    const { position, uv } = geo.attributes
    for (let j = 0; j < position.count; j++)
      uv.setXY(j, 0.5 + 0.5 * position.getX(j), 0.5 + 0.5 * position.getY(j))
    const pane = mesh(geo, enamel, g, 0, 0, 0.012)
    if (i) hoop(g, 0, 0, 0.012, r, 0.009, brass, false, 80)
    return pane
  })
}

const notch = circle / 8
const start = [5, 2, 6]
export function clockwork(parent, index, floor, S) {
  const stand = group()
  casework(stand)
  join(stand, parent, floor.x, floor.y + 1.34, floor.z)
  const dial = panes(stand, S.wish)
  const hands = group(stand)
  for (const short of [true, false]) {
    const g = group()
    hand(g, short)
    join(g, hands, 0, 0, short ? 0.081 : 0.153)
    g.rotation.z = -circle * (short ? (4 + 17 / 60) / 12 : 17 / 60)
  }
  oval(hands, 0, 0, 0.199, 0.07, 0.07, 0.049, brass)
  oval(hands, 0, 0, 0.24, 0.046, 0.046, 0.022, jade)
  function set(turns, lift) {
    for (let i = 0; i < 3; i++) dial[i].rotation.z = -turns[i] * notch
    hands.visible = lift > 0
    hands.scale.set(Math.max(0.001, lift), Math.max(0.001, lift), 1)
    hands.rotation.z = -circle * (1 - lift)
  }
  set(start, 0)
  return {
    root: stand,
    turns: start.slice(),
    set,
    move(t, at) {
      at.copy(stand.position)
    },
    grow() {
      set([0, 0, 0], 1)
    },
  }
}

export function playClock({ actor, root, exit, done, reduced }) {
  const rings = ['Outer', 'Middle', 'Centre']
  root.className = 'watch'
  root.innerHTML = `<div class="musicSlip"><small>THE WISH CLOCK</small><strong aria-live="polite"></strong></div>
  <div class="responses">
    <div class="chords">${rings.map((name, i) => `<button data-note="${i + 1}"><small>${i + 1}</small>${name}</button>`).join('')}</div>
    <div class="helpers"><button id="poleStar">Hint</button><button id="resetClock">Start over</button></div>
    <button class="solved" hidden>Back to the tower</button>
  </div>
  <div class="glass">${rings.map((name, i) => `<div style="width:${100 * radii[i]}%"></div>`).join('')}</div>`
  const get = (s) => root.querySelector(s)
  const label = get('strong'),
    back = get('.solved'),
    glass = get('.glass')
  const buttons = [...root.querySelectorAll('[data-note]')]
  const { turns } = actor
  const current = turns.slice()
  let locked = 0,
    up = 0,
    hint = false
  function describe() {
    if (hint) {
      const count = 8 - (turns[locked] % 8)
      label.textContent =
        rings[locked] + ' ring · ' + count + (count === 1 ? ' more turn' : ' more turns')
    } else
      label.textContent = locked
        ? rings[locked - 1] + ' ring in place'
        : 'Turn the rings to mend the picture'
  }
  function latch() {
    let next = 0
    while (next < 3 && turns[next] % 8 === 0) next++
    for (let i = 0; i < 3; i++) {
      const b = buttons[i]
      b.disabled = i < next
      b.classList.toggle('struck', b.disabled)
      b.firstChild.textContent = b.disabled ? '✓' : i + 1
      glass.children[i].classList.toggle('inPlace', b.disabled)
    }
    if (next > locked) fx.songbell(next - 1)
    locked = next
    if (locked < 3) return describe()
    for (const e of [glass, get('.chords'), get('.helpers')]) e.hidden = true
    back.hidden = false
    label.textContent = 'Four seventeen. Just as I left it.'
    done()
    back.focus({ preventScroll: true })
  }
  function rotate(i) {
    if (i < locked) return
    // The bearing of each pane sits on the one outside it.
    for (let j = i; j < 3; j++) turns[j]++
    fx.tone(222 + i * 36, 0.08, 0.089)
    latch()
  }
  for (const [i, b] of buttons.entries()) {
    b.onclick = glass.children[i].onclick = () => rotate(i)
  }
  get('#poleStar').onclick = () => {
    hint = true
    describe()
  }
  get('#resetClock').onclick = () => {
    hint = false
    turns.splice(0, 3, ...start)
    current.splice(0, 3, ...start)
    latch()
  }
  back.onclick = exit
  latch()
  return {
    update(dt) {
      for (let i = 0; i < 3; i++) {
        const diff = turns[i] - current[i]
        current[i] += reduced.matches || diff < 0.002 ? diff : diff * (1 - Math.exp(-dt * 19))
      }
      if (locked === 3) up = reduced.matches ? 1 : Math.min(1, up + dt * 0.861)
      actor.set(current, T.MathUtils.smoothstep(up, 0.14, 1))
    },
    close() {
      if (locked === 3) actor.grow()
      else actor.set(turns, 0)
    },
    camera(cam) {
      const p = actor.root.position
      cam.position.copy(p)
      cam.position.z += 3.541
      cam.lookAt(p)
      const half = Math.max(2.195, 1.351 / cam.aspect)
      cam.fov = (Math.atan(half / 3.541) * 720) / circle
      cam.updateProjectionMatrix()
      glass.style.width = innerHeight / half + 'px'
    },
  }
}

// A mechanical sky unfolds behind Ione and carries on turning when
// the courier returns. Bake each orbit separately around its axle.
export function orrery(parent, home, angle) {
  const stand = group(parent)
  stand.position.set(...home)
  stand.rotation.y = angle
  const system = group(stand)
  system.position.set(0, 1.056, 2.878)
  const rings = []
  for (let i = 0; i < 3; i++) {
    const g = group()
    const r = 1.333 + 0.526 * i
    hoop(g, 0, 0, 0, r, 0.011, brass, false, 84)
    for (let j = 0; j < 24; j++) {
      const a = (j * circle) / 24,
        x = r * Math.cos(a),
        y = r * Math.sin(a)
      if (j % 4 === 0) pin(g, x, y, 0, 0.086, gold)
      else oval(g, x, y, 0, 0.024, 0.024, 0.024, parchment)
    }
    for (const s of [-1, 1]) {
      const ball = group(g)
      ball.position.set(s * r, 0, 0)
      ball.rotation.set(-0.177, 0, s * 0.44)
      const h = i === 1 ? 0.184 : 0.113
      const c = [honey, jade, opal][(i + (s + 1) / 2) % 3]
      oval(ball, 0, 0, 0, h, h, h, c)
      hoop(ball, 0, 0, 0, h * 1.417, h * 0.142, gold, true, 32)
      oval(ball, 0, 0.005, 0, h * 1.025, h * 0.206, h * 1.025, parchment)
    }
    rings.push(join(g, system, 0, 0, 0.157 * i))
  }
  return (t, k) => {
    system.visible = k > 0
    if (!system.visible) return
    system.scale.setScalar(k)
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.347
      rings[i].rotation.set(0.431 + a, 0.214 * i, 0.521 * i + t * (i === 1 ? -0.31 : 0.24))
    }
  }
}
