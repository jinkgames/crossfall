import * as T from 'three'
import { courier } from './courier.js'
import { pip } from './letters.js'

// WebKit counts even recently discarded contexts against its limit.
// The journal and train never appear together. Move one canvas between
// them and keep the match renderer independent.
let renderer
export function bookCanvas(host, ratio = 1.7) {
  try {
    renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    host.textContent = '3D preview unavailable'
    return
  }
  const canvas = renderer.domElement
  host.append(canvas)
  canvas.setAttribute('aria-hidden', 'true')
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio))
  return renderer
}

export function watchCanvas(scene, release, refresh) {
  const canvas = renderer.domElement
  // Drop Three’s old disposal listeners before the driver hands us a
  // fresh context. Otherwise switching pages later deletes stale handles.
  const clear = () => scene.traverse(release)
  canvas.addEventListener('webglcontextlost', clear)
  canvas.addEventListener('webglcontextrestored', refresh)
  return () => {
    canvas.removeEventListener('webglcontextlost', clear)
    canvas.removeEventListener('webglcontextrestored', refresh)
    clear()
    canvas.remove()
    renderer.renderLists.dispose()
    renderer.setSize(1, 1, false)
  }
}

export function turntable(host, player, releaseMesh, reduced) {
  const renderer = bookCanvas(host)
  if (!renderer) return
  const canvas = renderer.domElement
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(31, 1, 0.05, 20)
  const key = new T.DirectionalLight(0xffdfaf, 3.6),
    rim = new T.DirectionalLight(0xffd680, 4)
  key.position.set(-3, 5, -5)
  rim.position.set(2, 3, 2)
  scene.add(key, rim, new T.HemisphereLight(0xf2f8ff, 0xc2a194, 1.42))
  let figure,
    angle = -0.28,
    last = -1000,
    start = performance.now(),
    pointer = -1,
    from = 0
  let dirty = true,
    width = 0,
    height = 0
  const friend = player.post ? pip(scene, player) : null
  function draw(now) {
    const dt = now - last
    if (!dirty && (dt < 32 || reduced.matches)) return
    last = now
    dirty = false
    const t = reduced.matches ? 0 : (now - start) * 0.001
    figure.root.rotation.y = angle
    figure.preview(t)
    if (friend) {
      friend.root.scale.setScalar(0.675)
      friend.root.position.set(Math.min(0.716, cam.aspect * 0.75), 1.48 + 0.094 * Math.sin(t * 3), 0.18)
      friend.root.rotation.y = 0.63 + 0.11 * Math.sin(t)
      friend.beat(t)
    }
    if (width && height) renderer.render(scene, cam)
  }
  function size() {
    width = host.clientWidth
    height = host.clientHeight
    if (width && height) {
      renderer.setSize(width, height, false)
      cam.aspect = width / height
      cam.position.set(0, 1.38, -4.24 * Math.max(1, 0.741 / cam.aspect))
      cam.lookAt(0, 1.046, 0)
      cam.updateProjectionMatrix()
      dirty = true
    }
  }
  function dress() {
    if (figure) {
      figure.root.traverse(releaseMesh)
      figure.root.removeFromParent()
    }
    figure = courier(scene, player)
    dirty = true
  }
  function turn(delta) {
    angle += delta
    dirty = true
  }
  canvas.onpointerdown = (e) => {
    pointer = e.pointerId
    canvas.setPointerCapture(pointer)
    from = e.clientX
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== pointer) return
    turn((5.98 * (e.clientX - from)) / Math.max(1, width))
    from = e.clientX
  }
  canvas.onlostpointercapture = () => (pointer = -1)
  host.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      turn(e.key === 'ArrowRight' ? 0.501 : -0.501)
    }
  }
  const closeCanvas = watchCanvas(scene, releaseMesh, size)
  const observer = new ResizeObserver(size)
  observer.observe(host)
  dress()
  size()
  draw(start)
  return {
    draw,
    dress,
    turn,
    close() {
      observer.disconnect()
      host.onkeydown = canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null
      closeCanvas()
    },
  }
}
