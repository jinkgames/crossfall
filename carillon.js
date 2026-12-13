import { group, rod, vec } from './world.js'
import { oval, loft, footShadow } from './models.js'
import { curve, brass, gold, parchment, pin, join, hoop } from './felt.js'
import * as fx from './audio.js'
const paint = [0xc65921, 0x0e9079, 0x5367b4],
  wood = 0x763f32,
  dark = 0x341e2b
const labels = ['Sun', 'Leaf', 'Moon']

function bell(parent, index) {
  const g = group(),
    color = paint[index]
  hoop(g, 0, -0.123, 0, 0.095, 0.021, brass)
  loft(
    g,
    [
      [-0.839, 0, 0, 0.351, 0.349],
      [-0.714, 0, 0, 0.264, 0.264],
      [-0.563, 0, 0, 0.228, 0.228],
      [-0.32, 0, 0, 0.214, 0.214],
      [-0.228, 0, 0, 0.148, 0.148],
      [-0.179, 0, 0, 0.071, 0.071],
    ],
    color,
    23,
  )
  for (const [y, w] of [
    [-0.819, 0.346],
    [-0.727, 0.279],
    [-0.316, 0.216],
    [-0.186, 0.089],
  ])
    hoop(g, 0, y, 0, w, 0.019, brass, true)
  rod(g, vec(0, -0.726, 0), vec(0, -0.916, 0), 0.026, wood, 0.026, 9)
  oval(g, 0, -0.905, 0, 0.082, 0.083, 0.082, gold)
  if (index === 0) {
    oval(g, 0, -0.507, 0.225, 0.073, 0.073, 0.014, gold)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      rod(
        g,
        vec(0.093 * Math.cos(a), -0.507 + 0.093 * Math.sin(a), 0.224),
        vec(0.15 * Math.cos(a), -0.507 + 0.15 * Math.sin(a), 0.219),
        0.015,
        parchment,
        0.007,
        6,
      )
    }
  } else if (index === 1) {
    oval(g, 0.016, -0.485, 0.218, 0.071, 0.134, 0.027, 0xcde972).rotation.z = -0.741
    curve(g, 0.013, parchment, [-0.122, -0.63, 0.211], [-0.054, -0.553, 0.241], [0.031, -0.478, 0.246])
  } else {
    oval(g, -0.013, -0.518, 0.221, 0.129, 0.131, 0.024, parchment)
    oval(g, 0.044, -0.481, 0.239, 0.115, 0.114, 0.023, color)
    pin(g, 0.081, -0.455, 0.266, 0.057, gold)
  }
  return join(g, parent)
}

export function echoBell(parent, index, floor) {
  const g = bell(parent, index)
  const s = 0.86 - 0.079 * index
  g.scale.setScalar(s)
  return {
    root: g,
    move(t, at) {
      const k = t * 2.81 + index
      at.copy(floor)
      at.y += 1.43 + 0.141 * Math.sin(k)
      g.position.copy(at)
      g.position.y += 0.57 * s
      g.rotation.set(0.074 * Math.cos(k), 0.27 * Math.sin(k * 0.513), 0.188 * Math.sin(k + 0.211))
    },
  }
}

export function carillon(parent, index, floor) {
  const g = group()
  for (const s of [-1, 1]) {
    const x = s * 1.418
    for (const z of [-0.33, 0.33]) {
      rod(g, vec(x, 0, z), vec(x, 1.164, 0), 0.088, wood, 0.065, 8)
      rod(g, vec(x, 0.06, z), vec(x, 0.121, z), 0.095, brass, 0.096, 8)
    }
    rod(g, vec(x, 0.69, 0), vec(x, 2.229, 0), 0.083, dark, 0.083, 9)
    rod(g, vec(x, 1.34, 0), vec(x * 0.761, 1.988, 0), 0.039, wood, 0.042, 9)
    for (const y of [0.711, 1.588, 1.631, 2.179]) hoop(g, x, y, 0, 0.083, 0.023, brass, true)
    oval(g, x, 2.213, 0, 0.103, 0.119, 0.103, brass)
    for (let j = 0; j < 5; j++) {
      const t = j * 0.391
      oval(
        g,
        x + s * 0.104 * Math.sin(t + 1.971),
        1.949 + j * 0.042,
        0.117,
        0.147,
        0.054,
        0.047,
        j % 2 ? 0x208457 : 0x6dab46,
      ).rotation.z = s * t
    }
  }
  rod(g, vec(-1.66, 2, 0), vec(1.66, 2, 0), 0.082, wood, 0.082, 8)
  rod(g, vec(-1.44, 0.53, 0), vec(1.44, 0.53, 0), 0.04, wood, 0.04, 9)
  for (const i of [-1, 0, 1]) {
    const x = i * 0.893
    rod(g, vec(x, 1.818, 0), vec(x, 2.046, 0), 0.029, gold, 0.025, 7)
    oval(g, x, 1.841, 0, 0.064, 0.068, 0.064, dark)
    pin(g, x, 2, 0.111, 0.09, parchment)
    for (const r of [-0.1, -0.062, 0.062, 0.1])
      hoop(g, x + r, 2, 0, 0.085, 0.011, brass).rotation.y = Math.PI / 2
  }
  join(g, parent, floor.x, floor.y, floor.z)
  const notes = labels.map((name, i) => {
    const b = bell(g, i)
    b.position.set((i - 1) * 0.893, 1.86, 0)
    b.scale.setScalar(1.051 - i * 0.079)
    const glow = group()
    hoop(glow, 0, -0.511, -0.122, 0.429, 0.023, gold)
    for (let k = 0; k < 7; k++) {
      const a = (k * 2 * Math.PI) / 7
      pin(glow, 0.492 * Math.sin(a), -0.511 + 0.492 * Math.cos(a), -0.065, 0.061, parchment)
    }
    join(glow, b)
    glow.children[0].material.emissive.setRGB(1.84, 0.96, 0.26)
    glow.visible = false
    footShadow(g).position.set(b.position.x, 0.016, 0)
    return { b, glow, age: 10 }
  })
  return { root: g, move() {}, notes }
}

export function playBells({ actor, root, exit, done, reduced }) {
  const { notes } = actor
  const choices = labels
    .map((label, i) => `<button data-note="${i + 1}"><small>${i + 1}</small>${label}</button>`)
    .join('')
  root.innerHTML = `<div class="musicSlip">
    <small></small><strong role="status" aria-live="polite"></strong><div class="phrase"></div>
  </div>
  <div class="responses">
   <div class="chords">${choices}</div>
   <div class="helpers"><button id="again">Listen again</button><button id="reveal">Hint</button></div>
   <button hidden class="solved">Follow Pip →</button>
  </div>`
  const heading = root.querySelector('small'),
    status = root.querySelector('strong'),
    strip = root.querySelector('.phrase')
  const keys = [...root.querySelectorAll('[data-note]')]
  const again = root.querySelector('#again'),
    reveal = root.querySelector('#reveal')
  const phrases = [
    [0, 1, 2],
    [2, 1, 0, 1],
    [0, 1, 2, 1, 0],
  ]
  let round = 0,
    position = 0,
    heard = 0,
    wait = 0,
    playing = true,
    solved = false
  const lights = []
  function ring(n) {
    fx.songbell(n)
    const note = notes[n]
    note.age = 0
    note.glow.visible = true
    note.b.children[0].material.color.setScalar(2.31)
    keys[n].classList.add('struck')
  }
  function show() {
    lights.length = 0
    strip.replaceChildren()
    for (const n of phrases[round]) {
      const box = document.createElement('span')
      lights.push(box)
      strip.append(box)
      box.textContent = '·'
    }
  }
  function fill(idx, n) {
    lights[idx].dataset.color = n
    lights[idx].textContent = n + 1
  }
  function learn() {
    heading.textContent = 'The borrowed bell  ·  ' + (round + 1) + ' / 3'
    status.textContent = 'Listen for the bells'
    show()
    position = heard = 0
    wait = 0.606
    playing = true
    again.disabled = reveal.disabled = true
    keys.forEach((k) => (k.disabled = true))
  }
  learn()
  again.onclick = learn
  reveal.onclick = () => {
    if (playing || solved) return
    const n = phrases[round][position]
    ring(n)
    fill(position, n)
    status.textContent = 'Next · ' + labels[n]
  }
  keys.forEach(
    (key, n) =>
      (key.onclick = () => {
        if (playing || solved) return
        ring(n)
        if (n !== phrases[round][position]) {
          status.textContent = 'Try that note again'
          return
        }
        fill(position++, n)
        if (position === phrases[round].length) {
          if (round === phrases.length - 1) {
            solved = true
            root.querySelector('.chords').hidden = root.querySelector('.helpers').hidden = true
            const go = root.querySelector('.solved')
            status.textContent = 'The forest sings back'
            go.hidden = false
            go.onclick = exit
            done()
          } else {
            round++
            learn()
            wait = 1.35
            status.textContent = 'That’s it! Listen…'
          }
        } else status.textContent = 'Your turn'
      }),
  )
  function update(dt) {
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i]
      const t = (note.age += dt)
      if (note.glow.visible && t > 0.464) {
        note.glow.visible = false
        note.b.children[0].material.color.setScalar(1)
        keys[i].classList.remove('struck')
      }
      note.b.rotation.z = reduced.matches ? 0 : 0.243 * Math.sin(t * 13.414) * Math.exp(-t * 3)
      note.b.rotation.x = reduced.matches ? 0 : 0.234 * Math.sin(t * 9.973) * Math.exp(-t * 2.77)
    }
    if (playing && (wait -= dt) <= 0) {
      if (heard === phrases[round].length) {
        playing = false
        status.textContent = 'Your turn · play it back'
        show()
        keys.forEach((k) => (k.disabled = false))
        again.disabled = reveal.disabled = false
      } else {
        status.textContent = 'Watch · then play it back'
        const n = phrases[round][heard]
        ring(n)
        fill(heard++, n)
        wait = 0.87
      }
    }
  }
  return {
    update,
    close() {
      for (const note of notes) {
        note.glow.visible = false
        note.b.children[0].material.color.setScalar(1)
        note.b.rotation.set(0, 0, 0)
      }
    },
    camera(cam) {
      const p = actor.root.position
      cam.position.copy(p)
      cam.position.y += 1.41
      cam.position.z += 3.68
      cam.lookAt(p.x, p.y + 1.182, p.z)
      cam.fov = (Math.atan(Math.max(1.894, 1.789 / cam.aspect) / 3.68) * 360) / Math.PI
      cam.updateProjectionMatrix()
    },
  }
}

// The phrase flowers in the clearing with the same three colours as
// the bells. Their roots remain in the grass as the heads nod in time.
export function bluebells(parent, home) {
  const sprays = []
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const cluster = group()
      const base = [0.488, 0.682, 0.341, 0.576][i]
      const x = (0.893 + i * 0.351) * s
      const y = base + (s + 1) * 0.08
      const z = 0.213 + 0.433 * Math.cos(i * 2.479 + s)
      for (let j = -1; j <= 1; j++) {
        const h = y + 0.159 * j
        const q = j * 0.196
        const r = group(cluster)
        curve(
          r,
          0.013,
          0x3f8441,
          [q, 0, 0],
          [q - 0.077 * s, h * 0.712, -0.052],
          [q, h, 0.034],
          [q + 0.098 * s, h - 0.056, 0.064],
        )
        oval(r, q - 0.142 * s, 0.193, 0, 0.065, 0.224, 0.04, 0x79b83e).rotation.z = 0.519 * s
        oval(r, q + 0.12 * s, 0.161, 0, 0.077, 0.193, 0.044, 0x24834b).rotation.z = -0.681 * s
        const bud = group(r)
        bud.position.set(q + 0.098 * s, h - 0.05, 0.072)
        bud.rotation.z = 0.417 * s
        const hue = [0xff9047, 0x89eab0, 0x9ea3ff][(i + 1 + j) % 3]
        loft(
          bud,
          [
            [-0.169, 0, 0, 0.115, 0.115],
            [-0.119, 0, 0, 0.069, 0.069],
            [-0.044, 0, 0, 0.058, 0.058],
            [0, 0, 0, 0.008, 0.008],
          ],
          hue,
          10,
        )
        oval(bud, 0, -0.166, 0, 0.059, 0.051, 0.059, gold)
        r.rotation.y = 0.326 * j
      }
      sprays.push(join(cluster, parent, home[0] + x, home[1], home[2] + z))
    }
  return (t, k) => {
    for (let i = 0; i < sprays.length; i++) {
      const plant = sprays[i]
      const scale = Math.min(1, Math.max(0, 1.94 * k - (i % 4) * 0.281))
      plant.visible = scale > 0.003
      plant.scale.setScalar(scale)
      plant.rotation.z = 0.127 * Math.sin(t * 3.62 + i * 1.42)
    }
  }
}
