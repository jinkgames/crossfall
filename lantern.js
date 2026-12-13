import * as T from 'three'
import { songbell } from './audio.js'
import { bookCanvas, watchCanvas } from './turntable.js'
import { rooftops, lights } from './railway.js'
import { courier } from './courier.js'
import { pip } from './letters.js'
import { bake, box, group, rod, vec } from './world.js'
import { hoop, pin } from './felt.js'

function balcony(scene) {
  const rail = group(scene)
  const brass = 0xbf8244,
    ink = 0x242745
  box(rail, 0, -0.08, 0, 18, 0.16, 2.62, ink)
  for (let y of [0.37, 0.88, 0.97]) box(rail, 0, y, -1.15, 18, 0.05, 0.063, y === 0.97 ? brass : ink)
  for (let i = -10; i <= 8; i++) {
    const x = i * 0.75
    box(rail, x, 0.47, -1.15, 0.057, 0.98, 0.048, ink)
    rod(rail, vec(x, 0.947, -1.15), vec(x, 1.06, -1.15), 0.074, brass, 0.022, 8)
    hoop(rail, x + 0.375, 0.663, -1.15, 0.222, 0.019, ink)
    pin(rail, x + 0.375, 0.67, -1.15, 0.124, brass)
  }
  bake(rail, false)
}

// A single burst of the same little four-point stars as Pip's badge.
function notes(scene) {
  const form = group()
  pin(form, 0, 0, 0, 0.045, 0xffe282)
  bake(form, false)
  const count = 11,
    star = form.children[0]
  star.material.emissive.set(0xffb24b)
  const lights = new T.InstancedMesh(star.geometry, star.material, count)
  lights.frustumCulled = false
  lights.visible = false
  scene.add(lights)
  const pose = new T.Object3D()
  return (origin, k) => {
    lights.visible = k > 0 && k < 1
    if (!lights.visible) return
    for (let i = 0; i < count; i++) {
      const a = i * 2.4
      const r = (0.34 + 0.12 * (i % 3)) * (1 - (1 - k) ** 3)
      pose.position.set(
        origin.x + Math.cos(a) * r,
        origin.y + Math.sin(a) * r * 0.75 + 0.29 * k - 0.34 * k * k,
        origin.z + 0.19 * Math.sin(2 * a) + 0.15,
      )
      pose.rotation.z = k * 4 + a
      pose.scale.setScalar(Math.sin(Math.PI * k) ** 0.7 * (1 + 0.37 * Math.sin(k * 12 + a)))
      pose.updateMatrix()
      lights.setMatrixAt(i, pose.matrix)
    }
    lights.instanceMatrix.needsUpdate = true
  }
}

// The letter and the menu are never visible together. Borrow the
// journal's renderer and return it before any page opens.
function lanternScene(host, player, release, reduced) {
  const greet = document.getElementById('greetPip')
  const perch = vec()
  let lastCall = -Infinity,
    tone = 0,
    burst
  const renderer = bookCanvas(host, 1)
  if (!renderer) return
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(36, 1, 0.052, 156)
  scene.fog = new T.FogExp2(0x6e5985, 0.033)
  let figure,
    flame,
    halo,
    bird,
    crown,
    ready = false
  function* prepare() {
    yield* rooftops(scene)
    yield
    balcony(scene)
    yield
    const key = new T.DirectionalLight(0xffdfb5, 1.52)
    key.position.set(4, 6, 5)
    const rim = new T.DirectionalLight(0xffb870, 6.91)
    rim.position.set(-4, 2, -5)
    scene.add(key, rim, new T.HemisphereLight(0xbfd3ff, 0x9274a6, 1.04))
    figure = courier(scene, player)
    flame = new T.PointLight(0xffad46, 0.46, 2.18)
    flame.position.set(0, -0.33, 0.13)
    figure.lamp.add(flame)
    halo = lights(flame, [0, 0, 0.12])
    yield
    crown = new T.Box3().setFromObject(figure.head, true).max.y
    bird = pip(scene, player)
    burst = notes(scene)
    greet.onclick = () => {
      const now = performance.now()
      if (now - lastCall < 220 || (tone === 3 && now - lastCall < 1100)) return
      if (now - lastCall > 1600 || tone === 3) tone = 0
      songbell(tone++)
      lastCall = now
    }
    observer.observe(host)
    size()
    yield
    if (!renderer.extensions.has('KHR_parallel_shader_compile')) {
      renderer.compile(scene, cam)
      ready = true
      return
    }
    renderer.compileAsync(scene, cam).then(() => {
      ready = true
    })
  }
  const header = host.parentElement.querySelector('.head')
  const setup = prepare()
  const start = performance.now()
  let last = -1000,
    dirty = true,
    portrait,
    compact,
    small
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h || !bird) return
    portrait = w / h < 0.7
    small = w < 545 && h < 610
    compact = !portrait && w / h < 1.23
    const ratio = Math.min(devicePixelRatio || 1, 1.6, 1550 / w, 965 / h)
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    const aspect = w / h
    const offset = portrait ? 0.174 : compact ? 0.3 : 0.26
    const distance = portrait ? Math.max(5.94, 3.04 / aspect) : compact ? 4.23 : 3.46
    halo.value = h * ratio * 0.58
    cam.position.set(0, portrait ? 1.21 : 0.81, distance + Math.max(0, (crown - 2) * 1.95))
    cam.lookAt(0, portrait ? 1.24 : 1.14, 0)
    // Frame the top of the hat below the safe area and toolbar.
    // Tall outfits can otherwise disappear under the sound controls.
    cam.clearViewOffset()
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const brim = (1 - vec(0, crown, 0.124).project(cam).y) * 0.5
    const top = (header.getBoundingClientRect().bottom + 8) / h + 0.017
    const vertical = Math.min(portrait ? 0.17 : 0, brim - top)
    cam.setViewOffset(w, h, -offset * w, vertical * h, w, h)
    bird.root.scale.setScalar(compact ? 0.61 : 0.72)
    perch.set(
      portrait ? -0.75 : compact ? -Math.min(0.69, 0.596 * aspect) : -0.832,
      small ? 1.72 : portrait ? 1.499 : compact ? 1.67 : 1.42,
      0.17,
    )
    // A steady hit area follows the perch rather than chasing each wingbeat.
    const point = perch.clone().project(cam)
    const reach = Math.max(44, (h * 0.353 * cam.projectionMatrix.elements[5]) / cam.position.z)
    greet.style.cssText =
      'left:' +
      (1 + point.x) * w * 0.5 +
      'px;top:' +
      (1 - point.y) * h * 0.5 +
      'px;width:' +
      reach +
      'px;height:' +
      reach +
      'px'
    dirty = true
  }
  const close = watchCanvas(scene, release, size)
  const observer = new ResizeObserver(size)
  reduced.addEventListener('change', size)
  function draw(now) {
    if (!ready) {
      // Run short pieces on the existing frame clock. A click or tab
      // switch cancels all unstarted work, including shader compilation.
      const deadline = performance.now() + 5
      while (!setup.next().done && performance.now() < deadline) {}
      return false
    }
    if (!dirty && (reduced.matches || now - last < 32)) return true
    dirty = false
    last = now
    const t = reduced.matches ? 1.43 : (now - start) * 0.001
    const sway = Math.sin(t * 0.78)
    const k = reduced.matches ? 1 : T.MathUtils.clamp((now - lastCall) / (tone === 3 ? 1020 : 630), 0, 1)
    const lift = Math.sin(k * Math.PI) ** 2
    const roll = tone === 3 ? T.MathUtils.smoothstep(k, 0.08, 0.97) * Math.PI * 2 : 0
    figure.root.rotation.y = Math.PI - 0.43 + 0.041 * sway
    figure.preview(t, 0.43 + 0.16 * Math.sin(t * 1.92))
    figure.head.rotation.y = -0.167 + 0.19 * Math.sin(1.5 * t)
    figure.head.rotation.x += 0.055 * Math.sin(2.37 * t) - 0.095 * lift
    flame.intensity = 0.86 + 0.046 * Math.sin(5.75 * t) + 0.032 * Math.sin(t * 11.4)
    bird.root.position.set(
      perch.x + 0.056 * sway,
      perch.y + 0.063 * Math.sin(2.64 * t) + 0.13 * lift,
      perch.z + 0.075 * Math.cos(t * 0.78) + 0.21 * lift,
    )
    bird.root.rotation.y = Math.PI + 0.59 + 0.161 * Math.sin(1.6 * t)
    bird.root.rotation.z = roll + 0.22 * lift
    bird.beat(t, lift, 0.11 * Math.sin(t * 2.93), lift)
    burst(perch, k)
    renderer.render(scene, cam)
    return true
  }
  return {
    draw,
    close() {
      greet.onclick = null
      reduced.removeEventListener('change', size)
      observer.disconnect()
      close()
    },
  }
}

// A hover preview deliberately leaves every target in place. Only
// choosing a start screen (or following a Story link) changes the order.
export function titleScene(player, release, reduced, link) {
  const $ = (id) => document.getElementById(id)
  const home = $('home'),
    story = $('story'),
    play = $('play')
  let stage,
    openAt = Infinity,
    releaseAt = 0,
    storyFirst
  function close() {
    if (!stage) return
    stage.close()
    stage = null
    home.classList.remove('post')
  }
  function choose(enabled) {
    if (storyFirst === enabled) return
    close()
    storyFirst = enabled
    openAt = enabled ? 0 : Infinity
    home.classList.toggle('letters', enabled)
    if (enabled) $('menu').prepend(story)
    else $('setup').after(story)
    story.className = enabled ? 'primary' : 'plain'
    $('storyLabel').hidden = enabled
    $('storyWord').textContent = 'Story'
    play.className = enabled ? 'plain' : 'primary'
    $('playWord').textContent = enabled ? 'Quick match' : 'Play now'
  }
  function preview(on) {
    if (storyFirst || on === (openAt !== Infinity)) return
    openAt = on ? (stage ? 0 : performance.now() + 58) : Infinity
    if (!on && stage) {
      home.classList.remove('post')
      releaseAt = performance.now() + 2800
    }
  }
  function highlight(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return
    const el = e.target.closest('button')
    if (el) preview(el === story)
  }
  // Closing the journal can expose a header button under the pointer.
  // Only navigation between game choices should replace the cover.
  $('menu').addEventListener('pointerover', highlight)
  $('menu').addEventListener('focusin', highlight)
  choose(link || !!player.storyFirst)
  function draw(t) {
    if (t < openAt) {
      if (stage && t >= releaseAt) close()
      return
    }
    if (!stage) {
      stage = lanternScene($('airPost'), player, release, reduced)
      if (!stage) {
        openAt = Infinity
        return
      }
    }
    if (stage.draw(t) && !home.classList.contains('post')) home.classList.add('post')
  }
  return {
    preview,
    choose,
    draw,
    close,
    get storyFirst() {
      return storyFirst
    },
  }
}
