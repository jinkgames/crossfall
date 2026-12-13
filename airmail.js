import * as T from 'three'
import { group, box, vec } from './world.js'
import { pin, hoop, join, brass, gold, ink, parchment } from './felt.js'
import { moth, envelope, pip } from './letters.js'
import { fireflies } from './fireflies.js'
import { railway } from './railway.js'
import * as fx from './audio.js'

// One ticket for the courier and a half-price one for the window seat.
export function ticket(parent, index, floor) {
  const g = group()
  box(g, 0, 0, 0, 0.71, 0.387, 0.039, index === 0 ? parchment : gold, true)
  for (const s of [-1, 1]) {
    const side = group(g)
    side.rotation.y = s > 0 ? Math.PI : 0
    box(side, -0.281, 0, 0.021, 0.11, 0.366, 0.014, index ? 0xb13d3b : 0x193764)
    box(side, 0.048, 0.101, 0.021, 0.461, 0.123, 0.022, ink)
    box(side, 0.174, -0.049, 0.021, 0.226, 0.027, 0.024, 0x934533)
    box(side, 0.144, -0.101, 0.021, 0.169, 0.015, 0.024, ink)
    for (let i = 0; i < 13; i++)
      box(side, -0.284, -0.151 + i * 0.024, 0.034, 0.077, 0.007 + (i % 3) * 0.003, 0.009, gold)
    for (let i = 0; i < 3; i++) pin(side, -0.069 + i * 0.114, 0.103, 0.029, 0.039, gold)
    for (let i = 0; i < 7; i++) box(side, 0.301, -0.112 + i * 0.037, 0.027, 0.013, 0.024, 0.009, ink)
    hoop(side, -0.091, -0.068, 0.031, 0.079, 0.008, brass)
    pin(side, -0.091, -0.069, 0.031, 0.052, ink)
  }
  join(g, parent)
  if (index) g.scale.setScalar(0.84)
  return {
    root: g,
    move(t, at) {
      at.copy(floor)
      at.y += 1.264 + 0.181 * Math.sin(t * 2.37 + index)
      g.position.copy(at)
      g.rotation.set(0.111, 0.43 * Math.sin(t * 1.784), 0.271 * Math.cos(t * 2.066 + index))
    },
  }
}

export function postMoth(parent, index, floor) {
  const giant = moth(parent)
  let free = false
  const { root } = giant
  root.position.copy(floor).y += 1.678
  root.rotation.y = Math.PI
  root.scale.setScalar(2.34)
  function move(t, at) {
    const a = t * 1.27
    root.position.set(
      floor.x + 0.573 * Math.sin(a),
      floor.y + 1.791 + 0.229 * Math.sin(2.62 * t),
      floor.z + 0.231 * Math.cos(a),
    )
    if (at) at.copy(root.position)
    root.rotation.y = Math.PI + 0.25 * Math.sin(t)
    giant.beat(t * 0.527, free ? 0 : 0.95)
  }
  function grow() {
    free = true
    root.scale.setScalar(0.974)
    root.traverse((o) => o.material?.emissive?.setRGB(0.145, 0.057, 0.021))
  }
  return {
    root,
    move,
    grow,
    found: 0,
    follow(t, dt, me, home) {
      const next = home || me.p
      const a = 1.891 * t
      const k = 1 - Math.exp(-dt * 3.32)
      root.position.x += k * (next.x + 1.431 * Math.sin(a) - root.position.x)
      root.position.z += k * (next.z + 1.09 * Math.cos(a) - root.position.z)
      root.position.y += k * (next.y + 1.923 + 0.293 * Math.sin(a * 2) - root.position.y)
      root.rotation.y = Math.PI / 2 + a
      giant.beat(t * 0.913)
    },
  }
}

function postRing(parent) {
  const g = group()
  hoop(g, 0, 0, 0, 0.869, 0.043, brass, false, 44)
  hoop(g, 0, 0, 0, 0.807, 0.014, parchment, false, 44)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    pin(g, 0.846 * Math.cos(a), 0.846 * Math.sin(a), 0.046, i % 3 ? 0.067 : 0.157, gold)
  }
  join(g, parent)
  g.children[0].material.emissive.setRGB(0.641, 0.321, 0.127)
  const letter = envelope(g)
  letter.scale.setScalar(1.64)
  letter.rotation.y = Math.PI
  return { g, letter }
}
const lanes = ['Left', 'Centre', 'Right']
const pattern = [1, 2, 1, 0, 2, 0, 1, 2, 0, 1, 0, 2, 1]
const count = 10
const stride = 21,
  laneWidth = 2.207

export function fly({ actor, root, done, exit, reduced, S, release }) {
  root.className = 'flight'
  root.innerHTML = `<div class="musicSlip"><small>PIP’S NIGHT RUN &nbsp; · &nbsp; ← →</small><strong aria-live="polite"></strong></div>
     <div id="airfield"></div>
     <div class="responses">
        <div class="chords">${lanes.map((name, i) => `<button data-note="${i + 1}"><small>${i + 1}</small>${name}</button>`).join('')}</div>
        <div class="helpers"><button id="takeoff">Take off</button><button id="level">Wait for me</button></div>
        <button class="solved" hidden>Back to the platform</button>
     </div>`
  const get = (s) => root.querySelector(s)
  const label = get('strong'),
    pause = get('#takeoff'),
    steady = get('#level'),
    finish = get('.solved')
  const buttons = [...root.querySelectorAll('[data-note]')]
  const { cam, scene, move, draw } = railway()
  const bird = pip(scene, S)
  bird.root.scale.setScalar(1.643)
  const trail = fireflies(scene)
  const mail = [0, 1, 2].map(() => postRing(scene))
  const rush = moth(scene)
  const glow = []
  rush.root.traverse((o) => {
    if (o.material?.emissive) glow.push(o.material.emissive)
  })
  rush.root.scale.setScalar(2.83)
  rush.root.rotation.y = Math.PI
  let active = false,
    position = 1,
    lane = 1,
    time = 0,
    riding = false,
    at = 0,
    returning = 0
  let passed = actor.found,
    remaining = stride,
    burst = 0,
    misses = 0,
    slow = reduced.matches
  const waiting = () => slow || reduced.matches
  const goal = (k = 0) => pattern[(passed + k) % pattern.length]
  function show() {
    label.textContent =
      !active && !riding
        ? 'Fly through the golden rings'
        : actor.found + ' / ' + count + '   ·   ' + (active ? 'Next  ' + lanes[goal()] : 'Paused')
    for (const [i, b] of buttons.entries()) b.setAttribute('aria-pressed', String(i === lane))
    pause.textContent = active ? 'Pause' : riding ? 'Resume' : 'Take off'
    steady.textContent = waiting() ? 'Free flight' : 'Wait for me'
    steady.hidden = reduced.matches
  }
  function caught() {
    actor.found++
    passed++
    burst = 1
    fx.letter('letter', actor.found)
    if (!waiting()) trail.spray(bird.root.position, 56, 2.917)
    if (actor.found === count) {
      for (const e of [get('#airfield'), get('.chords'), get('.helpers')]) e.hidden = true
      finish.hidden = false
      finish.focus({ preventScroll: true })
      label.textContent = 'Ten letters. All addressed to you.'
      actor.grow()
      done()
    } else show()
  }
  function steer(destination) {
    if (actor.found >= count) return
    lane = Math.max(0, Math.min(2, destination))
    active = riding = true
    if (waiting() && lane === goal()) caught()
    else show()
  }
  for (let i = 0; i < 3; i++) buttons[i].onclick = () => steer(i)
  function key(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || actor.found >= count) return
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') steer(lane - 1)
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') steer(lane + 1)
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') steer(1)
    else if (e.code === 'KeyP') pause.click()
    else return
    e.preventDefault()
  }
  get('#airfield').onpointerdown = (e) => {
    if (e.button === 0) steer(Math.floor((e.clientX * 3) / innerWidth))
  }
  pause.onclick = () => {
    active = !active
    riding = true
    show()
    if (!active) fx.score()
  }
  steady.onclick = () => {
    slow = !slow
    show()
    if (!active)
      label.textContent = slow ? 'Choose the track under the letter' : 'Fly through the golden rings'
  }
  function hide() {
    if (document.hidden && active && actor.found < count) pause.click()
  }
  addEventListener('keydown', key)
  document.addEventListener('visibilitychange', hide)
  finish.onclick = exit
  show()
  function update(dt) {
    const calm = waiting()
    const complete = actor.found === count
    if (active) fx.score(7, 3)
    if (active && !calm) {
      time += dt
      burst = Math.max(0, burst - dt * 1.71)
      const speed = 10.73 + Math.min(4, actor.found * 0.62)
      const distance = dt * speed
      at += distance
      position += (lane - position) * (1 - Math.exp(-dt * 10.716))
      if (!complete) {
        remaining -= distance
        if (remaining <= 0) {
          remaining += stride
          if (Math.abs(position - goal()) < 0.524) caught()
          else {
            passed++
            if (++misses === 3) {
              slow = true
              misses = 0
            }
            fx.tone(212, 0.212, 0.068)
            show()
          }
        }
      }
    }
    if (calm) position = lane
    move(at + 23)
    const angle = lane - position
    const p = bird.root.position
    p.set((position - 1) * laneWidth, 1.09 + 0.091 * Math.sin(time * 5.37), 0)
    bird.root.rotation.z = -angle * 0.74
    bird.root.rotation.y = -angle * 0.562
    bird.beat(time, 0.731, angle)
    trail.draw({
      dt: active ? dt : 0,
      t: time,
      trail: calm ? null : p,
      steady: complete ? p : null,
      full: true,
      quiet: calm,
    })
    if (complete) {
      returning = calm ? 1 : Math.min(1, returning + dt * 0.503)
      const k = T.MathUtils.smoothstep(returning, 0, 1)
      rush.root.position.set(
        (lane === 0 ? 1 : -1) * (0.969 + 0.254 * Math.sin(time)),
        1.657 + 0.279 * Math.sin(time * 2.7),
        -16 + 15.517 * k,
      )
      rush.root.rotation.y = Math.PI * (1 - k) + (lane === 0 ? 1 : -1) * 0.438 * k
      rush.root.scale.setScalar(2.83 - 1.932 * k)
      for (const c of glow) c.setRGB(k * 0.096, k * 0.035, k * 0.011)
    } else
      rush.root.position.set(
        1.983 * Math.sin(time),
        3.117 + 0.381 * Math.sin(time * 3.46),
        -16.7 + Math.cos(time) * 1.221,
      )
    rush.beat(time * 0.638)
    for (let k = 0; k < mail.length; k++) {
      const { g, letter } = mail[k]
      g.visible = !complete && (!calm || k === 0)
      if (!g.visible) continue
      g.position.set((goal(k) - 1) * laneWidth, 1.087, -(calm ? 3.73 : remaining + stride * k))
      letter.rotation.x = 0.19 * Math.sin(time * 6.633 + k)
      letter.rotation.z = 0.18 * Math.sin(time * 4.18)
    }
  }
  update(0)
  return {
    update,
    render(renderer, aspect) {
      const narrow = T.MathUtils.clamp(1.09 / aspect - 1, 0, 1.6)
      const x = waiting() ? 0 : (position - 1) * 0.657
      cam.aspect = aspect
      cam.fov = 54 + narrow * 12 + (waiting() ? 0 : burst * 1.36)
      cam.position.set(x, 2.821 + narrow * 0.731, 5.392 + narrow * 1.422)
      cam.lookAt(x * 0.574, -0.546, -11.38)
      if (!waiting()) cam.rotateZ((position - lane) * 0.042)
      cam.updateProjectionMatrix()
      draw(renderer)
    },
    close() {
      removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hide)
      fx.score()
      scene.traverse(release)
    },
  }
}
