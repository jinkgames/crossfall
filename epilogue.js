import * as T from 'three'
import * as fx from './audio.js'
import { railway } from './railway.js'
import { express, windows } from './express.js'
import { bookCanvas } from './turntable.js'
import { vision } from './vision.js'

const { smoothstep, clamp, lerp } = T.MathUtils
const lyrics = [
  '“Did we ever take the night train?”',
  'Yes. “Tickets, please,” said a very small conductor.',
  'Bram punched our tickets. Fig ate both the buns.',
  'Laurel made up a song. Moss whistled the parts he didn’t know.',
  'At four eighteen, Ione put away her watch.',
  'You held out your hand. I was the one who took it.',
  '',
  'We got to see tomorrow together.',
]
const visions = [
  '',
  'For one whole mile, we flew with the geese.',
  'We grew a forest. Its first leaf landed in your lap.',
  'And when a star fell, we caught it.',
]
const reel = [0, 4.5, 9, 13.5, 18, 22.5, 27, 33, 36]
function pose(cam, shot, k, aspect) {
  cam.aspect = aspect
  const portrait = clamp(1 / aspect - 0.91, 0, 1.81)
  const narrow = clamp(0.91 / aspect - 0.59, 0, 1.33)
  const move = smoothstep(k, -0.17, 1.14)
  if (shot === 0) {
    cam.position.set(-1.528 - move * 1.991, 1.056 + 0.436 * k, -10.24 + 1.624 * move - portrait * 3.734)
    cam.lookAt(0.22, 1.189, -1.819)
    cam.fov = 46.5 + 5.23 * narrow
  } else if (shot === 6) {
    cam.position.set(-7.17 + 3.683 * move, 5.271 + 1.716 * move, 25.716 + 5.483 * move)
    cam.lookAt(0, 3.291, 8.939)
    cam.fov = 49 + 18 * narrow
  } else {
    const cab = shot === 1,
      last = shot === 7
    const z = cab ? 1.978 : windows[last ? 3 : shot - 2]
    const shift = cab ? -0.544 + move * 0.856 : (shot % 2 ? -1 : 1) * (0.456 - 0.859 * move)
    const side = cab ? -3.099 : -3.527
    const tilt = last ? 2.167 : cab ? 2.186 : 2.105
    cam.position.set(side + 0.109 * move, tilt + 0.041 + 0.106 * Math.sin(k * Math.PI), z + shift)
    cam.lookAt(cab ? -0.419 : -0.552, tilt - 0.102, z)
    // Widen the lens instead of backing the camera into a bridge lamp.
    const field = cab ? 0.956 : last ? 1.176 : 1.287
    cam.fov = (Math.atan(Math.max(field, 1.296 / aspect) / Math.abs(side + 0.592)) * 360) / Math.PI
  }
  cam.updateProjectionMatrix()
}

// Each cut lands on a bar of the final arrangement (80 dotted beats
// per minute). A reduced-motion book starts on its first still and
// lets the reader turn the pages at their own pace.
export function ride({ host, S, release, reduced, finish }) {
  host.innerHTML = `<div id="scenery"></div>
   <div class="vignette"></div>
   <header>04.18 &nbsp; · &nbsp; Night Line</header>
   <div class="screenplay"><span aria-live="polite"></span></div>
   <div class="reel">
     <button id="roll">Pause</button>
     <button id="lastShot" aria-label="Previous scene">‹</button>
     <progress aria-label="Journey" value="0" max="36"></progress>
     <button id="nextShot">Next ›</button>
     <button id="forward">Skip</button>
   </div>`
  const get = (s) => host.querySelector(s)
  const start = get('#roll'),
    advance = get('#nextShot'),
    rewind = get('#lastShot'),
    end = get('#forward')
  const caption = get('.screenplay span')
  const progress = get('progress')
  const renderer = bookCanvas(get('#scenery'), 1.375)
  if (!renderer) {
    get('#scenery').textContent = 'The train is ready. Your letter is waiting.'
    end.textContent = 'Open letter'
    start.hidden = rewind.hidden = advance.hidden = progress.hidden = true
    end.onclick = () => finish()
    return
  }
  const { scene, cam, move, draw } = railway()
  const train = express(scene, S)
  const imagine = vision(scene, S.wish)
  const duration = reel.at(-1)
  let stop = 0,
    clock = 0,
    prior = 0,
    still = reduced.matches,
    running = !still
  let width = 0,
    height = 0,
    lastCut = -1,
    lastFrame = -1
  function frame(i, k, w, h) {
    const t = lerp(reel[i], reel[i + 1], k)
    move(4 + t * 8)
    train(t * 8, t, i, k)
    imagine(i === 6, k)
    pose(cam, i, k, w / h)
    draw(renderer)
  }
  function show() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    if (width !== w || height !== h) {
      width = w
      height = h
      renderer.setSize(w, h, false)
      lastFrame = -1
    }
    if (stop !== lastCut) {
      lastCut = stop
      caption.textContent = stop === 6 ? visions[S.wish] : lyrics[stop]
      rewind.disabled = stop === 0
      advance.textContent = stop === lyrics.length - 1 ? 'Letter ›' : 'Next ›'
      if (!still)
        caption.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 362, easing: 'ease-out' })
    }
    const a = reel[stop],
      b = reel[stop + 1]
    const k = still ? (stop === 6 ? 0.459 : 0.486) : (clock - a) / (b - a)
    const stamp = stop + k
    if (lastFrame !== stamp) {
      frame(stop, k, width, height)
      progress.value = still ? b : clock
      lastFrame = stamp
    }
    const text = running ? 'Pause' : still ? 'Play film' : 'Play'
    if (start.textContent !== text) start.textContent = text
  }
  function complete() {
    running = false
    // Capture one clean frame for the postcard. Use the same character,
    // lighting and camera as the film, regardless of playback position.
    const print = document.createElement('canvas')
    print.width = 1040
    print.height = 738
    renderer.setPixelRatio(1)
    renderer.setSize(print.width, print.height, false)
    frame(7, 0.647, print.width, print.height)
    print.getContext('2d').drawImage(renderer.domElement, 0, 0)
    finish(print)
  }
  function cut(i) {
    if (i >= lyrics.length) return complete()
    stop = Math.max(0, i)
    clock = reel[stop]
    if (running) fx.score()
    prior = 0
    show()
  }
  function toggle() {
    running = !running
    prior = 0
    if (running) {
      if (still) clock = reel[stop]
      still = false
    } else fx.score()
    show()
  }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (e.code === 'ArrowLeft') cut(stop - 1)
    else if (e.code === 'ArrowRight') cut(stop + 1)
    else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') toggle()
    else return
    e.preventDefault()
  }
  const visibility = () => {
    prior = 0
  }
  const preference = () => {
    if (reduced.matches) {
      still = true
      running = false
      fx.score()
      show()
    }
  }
  start.onclick = toggle
  advance.onclick = () => cut(stop + 1)
  rewind.onclick = () => cut(stop - 1)
  end.onclick = complete
  const refresh = () => {
    lastFrame = -1
    prior = 0
    show()
  }
  const observer = new ResizeObserver(show)
  observer.observe(host)
  addEventListener('keydown', key)
  document.addEventListener('visibilitychange', visibility)
  reduced.addEventListener('change', preference)
  renderer.domElement.addEventListener('webglcontextrestored', refresh)
  show()
  return {
    draw(t) {
      if (!running || document.hidden) return
      fx.score(8, 3, clock)
      if (prior) {
        clock += Math.min(0.123, (t - prior) * 0.001)
        if (clock >= duration) return complete()
        if (clock >= reel[stop + 1]) ++stop
      }
      prior = t
      show()
    },
    close() {
      observer.disconnect()
      removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', visibility)
      reduced.removeEventListener('change', preference)
      renderer.domElement.removeEventListener('webglcontextrestored', refresh)
      scene.traverse(release)
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
