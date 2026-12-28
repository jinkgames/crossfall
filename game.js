import { createMatch } from './match.js'
import { titleScene } from './lantern.js'
import { Roster } from './roster.js'
import { callsign, historySize } from './progress.js'
import { locker } from './locker.js'
import { arenas, slug } from './arenas.js'
import * as race from './race.js'
import { weapons } from './armory.js'
import { challenge, courseLink, today, watch as stopwatch } from './circuit.js'
import { recorder } from './ghost.js'
import { tour, finishSlip } from './challenge.js'
import { copyCourse, matchCard } from './match-card.js'
import { gamepad } from './gamepad.js'
import { pacer } from './pacing.js'
import { couchLobby, seatHud, tiles } from './couch.js'
import { phoneHost } from './phones.js'
import { shadows } from './sun.js'
import { clamp, lerp, sin, cos, PI, round2, yawDelta } from './math.js'
import { atmosphere, breeze } from './terrain.js'
import { cuffs, reach, dial, canopy, damp } from './finish.js'
import { cinema, warmVolumes } from './cinema.js'
import { Room, roomRequest } from './link.js'
import { Party } from './party.js'
import { reserve, takeSeat, rejoin } from './return.js'
import * as wire from './party-state.js'
import { inviteButtons, formation, lounge, connections } from './friends.js'
import { checkAlert, stopAlerts } from './attention.js'
import * as T from 'three'
import { vec, group, world, warmWorld, lighting, mesh } from './world.js'
import { warmModels, gun, soldier, pose, tagSweep, footShadow } from './models.js'
import { courier } from './courier.js'
import { complete, delivered, stops } from './journey.js'
import { engraving } from './twilight.js'
import { delivery } from './delivery.js'
import { lamplight } from './lamplight.js'
import { skyMap } from './sky-mail.js'
import { skyRoom } from './duet.js'
import { journal } from './journal.js'
import * as fx from './audio.js'
const $ = (id) => document.getElementById(id)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function html(id, t) {
  const el = $(id)
  if (el.lastValue === t) return
  el.innerHTML = t
  el.lastValue = t
  if (
    !t ||
    reduced.matches ||
    !el.animate ||
    (id === 'message' && el.firstElementChild?.classList.contains('heldSeat'))
  )
    return
  if (id === 'award' || id === 'message')
    el.animate(
      [
        { opacity: 0, translate: '0 5px', scale: '.96' },
        { opacity: 1, translate: '0 0', scale: '1' },
      ],
      { duration: 165, easing: 'ease-out' },
    )
  if ((id === 'blue' || id === 'red') && Number(t) > 0)
    el.animate(
      [
        { scale: '1.4', color: '#ff903b' },
        { scale: '1', color: '#fff' },
      ],
      { duration: 320, easing: 'ease-out' },
    )
}

const rnd = Math.random
const icons = {
  plus: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  dot: 'M12 10a2 2 0 1 1-.001 0Z',
  halo: 'M12 4a8 8 0 1 1-.001 0ZM12 11v2',
  chevron: 'M4 16l8-9 8 9',
  cross: 'M12 2V9m0 6v7M2 12h7m6 0h7',
  shield: 'M12 2L3 6v5q0 6 9 11 9-5 9-11V6Z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  duel: 'M7 11a4 4 0 1 1 0-8 4 4 0 1 1 0 8M1 21v-2q0-5 6-5t6 5v2M15 4a4 4 0 0 1 0 7M17 14q5 0 5 5v2',
  play: 'M5 3L21 12 5 21Z',
  keypad: 'M4 3h4v4H4ZM10 3h4v4h-4ZM16 3h4v4h-4ZM4 10h4v4H4ZM10 10h4v4h-4ZM16 10h4v4h-4ZM10 17h4v4h-4Z',
  gear: 'M10 2h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5 3 .5 2-1Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  layers: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  pad: 'M7 5h10q4 0 5 12 0 5-6-1H8q-6 6-6 1Q3 5 7 5ZM6 11h4m-2-2v4m7-1h.2m2-2h.2',
  split: 'M2 4h20v14H2ZM2 11h20M12 4v14M8 21h8',
  sound: 'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',
  power: 'M12 2v9m-5-6a9 9 0 1 0 10 0',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  edit: 'M3 21l1-5L17 3l4 4L8 20ZM14 6l4 4',
  swap: 'M3 6h17l-3-3m3 3-3 3M21 18H4l3 3m-3-3 3-3',
  x: 'M5 5l14 14M5 19 19 5',
  pause: 'M8 5v14M16 5v14',
  score: 'M3 4h18v16H3ZM3 9h18M8 9v11M3 14h18',
  scope: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v7m0 8v7M1 12h7m8 0h7',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  jump: 'M12 20V3M5 10l7-7 7 7',
  duck: 'M4 9l8 7 8-7M4 20h16',
  reload: 'M20 12a8 8 0 1 1-2-5l2 2m0-6v6h-6',
}
const shieldIcon = new Path2D(icons.shield)
const icon = (n) => '<svg viewBox="0 0 24 24"><path d="' + icons[n] + '"/></svg>'
document
  .querySelectorAll('[data-icon]')
  .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)))
$('edit').style.fontSize = '13px'
const roster = new Roster()
const settings = roster.settings
// Hybrid PCs can advertise many touch points with a mouse as the primary pointer.
const touchDevice =
  matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints > 0 && !matchMedia('(pointer:fine)').matches)
let mobile = settings.touch === undefined ? touchDevice : !!settings.touch
// The old settings stored 67 even when the player had never moved the slider.
const fovMin = 53,
  fovMax = 110
if (!Number.isFinite(settings.fov) || (!settings.fovVersion && settings.fov === 67)) settings.fov = null
else settings.fov = clamp(Math.round(settings.fov), fovMin, fovMax)
settings.fovVersion = 2
const S = settings
if (![0, 60, 120, 240, -1].includes(S.rate)) S.rate = 0
// Preserve saved Casual, Regular and Veteran choices (0, 1 and 2).
const difficulties = [
  ['Rookie', 'Slow reactions and long pauses.'],
  ['Casual', 'More breathing room between attacks.'],
  ['Regular', 'Balanced reactions and movement.'],
  ['Veteran', 'Quick pursuit and fewer misses.'],
  ['Elite', 'Fast reactions and relentless pressure.'],
]
const maps = arenas.map((arena) => arena.name)
const save = (result = false) => {
  if (result === true) {
    const run = sim.circuitRun ? Math.max(1, Math.round(-sim.time * 100)) : 0
    if (run && sim.me.k === sim.stages.length) {
      const { record } = sim.circuitRun.stop
      if (!S.records[record] || run < S.records[record]) S.records[record] = run
    }
    S.history.unshift({
      ...(run ? { run } : {}),
      when: Date.now(),
      map: sim.mapID,
      race: sim.gunGame,
      ...(sim.gunGame && sim.stages === race.marathon ? { stages: 20 } : {}),
      friends: !!(sim.room || sim.party),
      score: sim.gunGame ? placement() : sim.side[0],
      other: sim.gunGame ? sim.people.length : sim.side[1],
      kills: sim.me.k,
      deaths: sim.me.d,
    })
    if (S.history.length > historySize) S.history.length = historySize
  }
  roster.save()
}
const query = new URLSearchParams(location.search)
// A bookmark can put Story first. Direct invites and Circuit links
// keep their normal entry points, even when handed a mixed URL.
const storyLink = query.has('story') && !['party', 'duel', 'circuit', 'code'].some((k) => query.has(k))
const welcome = titleScene(S, releaseMesh, reduced, storyLink)
let wardrobe
function refresh() {
  wardrobe?.identity()
  $('daily').classList.toggle('cleared', !!S.records[currentStop().record])
  $('newMode').hidden = !!S.mode
  const storyLabel = complete(S) ? 'Night train' : 'Chapter ' + (1 + delivered(S)) + ' / ' + stops.length
  if (welcome.storyFirst) {
    $('storyWord').textContent = S.post ? 'Open journal' : 'Begin story'
    html('format', 'The Lost Hours')
    html('rulesName', S.post ? storyLabel : 'Story')
  } else {
    $('storyLabel').textContent = S.post ? storyLabel : 'The Lost Hours'
    html('rulesName', S.mode === 2 ? 'GUN GAME · 20' : S.mode ? 'GUN GAME' : 'TEAM ELIMINATION')
    html(
      'format',
      (S.mode ? S.size * 2 + ' PLAYERS' : S.size + 'V' + S.size + ' BOTS') +
        (S.health === 100 ? '' : ' · ' + S.health + '% HP'),
    )
  }
  html('mapName', maps[S.map])
  $('camera').setAttribute('aria-pressed', String(!!S[sim.story ? 'courierView' : 'shoulder']))
  html(
    'stats',
    '<span>Wins <strong>' + S.wins + '</strong></span><span>Kills <strong>' + S.kills + '</strong></span>',
  )
  html('sound', icon(S.mute || S.vol == 0 ? 'mute' : 'sound'))
  fx.volume(S.mute ? 0 : S.vol / 100, S.amb / 100, S.cues / 100, S.music / 100)
  $('sound').setAttribute('aria-pressed', String(!S.mute && S.vol > 0))
}
let couchSeats = []
let scene = new T.Scene(),
  cam = new T.PerspectiveCamera(76, 1, 0.045, 160),
  renderer,
  level,
  composer,
  movingShade,
  skipCinema = false,
  sun
// Give the embedded panorama a head start. A ready sky lets the first
// reflection probe include the clouds without rendering six more faces.
atmosphere(scene)
let weaponScene = new T.Scene(),
  handCam = new T.PerspectiveCamera(58, 1, 0.015, 5),
  hand = group(weaponScene)
const toEye = new T.Quaternion()
const lamp = new T.DirectionalLight(0xffe0b3, 2.3)
const fill = new T.HemisphereLight(0xe8f2ff, 0x9d8977, 1.55)
weaponScene.add(lamp, fill)
function healthOptions() {
  return (
    '<h3>Starting health</h3>' +
    opts('health', [
      [100, '100%'],
      [200, '200%'],
      [500, '500%'],
    ])
  )
}
let models = [],
  flash,
  lockTime = 0,
  mouseDrag = false

let width,
  height,
  repaint = false,
  ctx = $('overlay').getContext('2d'),
  dust = $('dust').getContext('2d'),
  view = $('view')
const recovery = $('recovery')
const pointer = () => document.pointerLockElement === view
const controller = gamepad(
  S,
  (disconnected) => {
    // On a shared screen each seat reads its own controller.
    if (paused() || sim.couch) return
    resetInput()
    if (disconnected && !sim.room && !sim.party) pause()
  },
  padPress,
  fx.init,
)
const {
  sim,
  enter,
  eachPlayer,
  own,
  stageFor,
  utilities,
  lenses,
  mods,
  aisleNames,
  kit,
  magnification,
  supply,
  activate,
  requestAim,
  soloRules,
  maxHP,
  atBase,
  doReload,
  reloadDuration,
  lookBy,
  decals,
  nextRound,
  resetLoadout,
  spawn,
  racePoint,
  elapsed,
  placement,
  finish,
  say,
  exitTime,
  hitFeedback,
  knockout,
  damage,
  trace,
  pointsFor,
  footfall,
  player,
  footSound,
  hasEdge,
  update,
  spectate,
  walkable,
  postPath,
  navigation,
  land,
  gravity,
  eye,
  wall,
  canSee,
  shoulderSpace,
  animateActor,
  stepClear,
} = createMatch({
  S,
  fx,
  $,
  scene,
  weaponScene,
  lamp,
  controller,
  paused,
  prepareDuel,
  prepareParty,
  releaseMesh,
  prepareDuet,
  save,
  movePeer,
  waitingForParty,
  updateDuel,
  partyTick,
  end,
  getLevel: () => level,
  isMobile: () => mobile,
})
refresh()
function padPress(i, down) {
  // Map to the same actions as keyboard and touch. In the story, the
  // triggers become the lantern and Pip. Menu always pauses.
  if (i === 6) return requestAim(down, false)
  if (i === 4 || i === 5) {
    if (down && !sim.scenic) cycle(i === 4 ? -1 : 1)
    return
  }
  const code =
    i === 0 && sim.story?.cut
      ? 'KeyE'
      : i === 2 && sim.story
        ? 'KeyE'
        : i === 3 && sim.roaming
          ? 'KeyH'
          : padKeys[i]
  if (!code) return
  if (down) pressKey(code)
  else releaseKey(code)
}
const padKeys = [
  'Space',
  null,
  'KeyR',
  'KeyX',
  null,
  null,
  null,
  'Enter',
  'Tab',
  'KeyP',
  null,
  'KeyV',
  'KeyB',
  'KeyZ',
  'Digit4',
  'KeyE',
]

function projection(camera) {
  const { fov, aspect, near, far } = camera
  const last = (camera.userData.projection ??= {})
  if (last.fov === fov && last.aspect === aspect && last.near === near && last.far === far) return
  camera.updateProjectionMatrix()
  last.fov = fov
  last.aspect = aspect
  last.near = near
  last.far = far
}
function size() {
  width = Math.max(1, innerWidth)
  height = Math.max(1, innerHeight)
  for (let id of ['overlay', 'glass', 'dust']) {
    $(id).width = width
    $(id).height = height
  }
  $('glass').key = ''
  for (let c of [cam, handCam]) {
    c.aspect = width / height
    projection(c)
  }
  if (renderer) quality()
  if (sim.couch) splitScreen()
  if (sim.modal === 'pause') $('viewAngle').querySelector('b').textContent = fieldAngle() + '°'
  if (sim.modal === 'settings' || sim.modal === 'lens') showFov()
}
addEventListener('resize', size)
size()
let flecks = Array.from({ length: 45 }, () => [rnd(), rnd(), 0.45 + rnd() * 1.2])
function menuTick(t) {
  dust.clearRect(0, 0, width, height)
  for (let [x, y, r] of flecks) {
    let f = (y + t * r * 0.000036) % 1
    dust.fillStyle = 'rgba(255,135,44,' + 0.83 * sin(f * PI) + ')'
    dust.beginPath()
    dust.ellipse(((x + f * 0.2) % 1) * width, height * (1 - f * 0.68), r * 2, r * 0.55, -0.6, 0, 7)
    dust.fill()
  }
}
function releaseMesh(o) {
  if (!o.geometry || !o.material) return
  if (o.isInstancedMesh || o.isReflector) o.dispose()
  o.geometry.dispose()
  o.material.map?.dispose()
  o.material.dispose()
}
function dispose(p) {
  p.traverse(releaseMesh)
  scene.remove(p)
}
class WebGLUnavailable extends Error {}
let cast = []
function init() {
  if (!renderer) {
    try {
      renderer = new T.WebGLRenderer({
        canvas: view,
        antialias: !mobile && S.quality !== 1,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch (cause) {
      throw new WebGLUnavailable('Cannot create the WebGL renderer', { cause })
    }
    renderer.autoClear = false
    renderer.shadowMap.enabled = true
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.type = mobile ? T.BasicShadowMap : T.PCFShadowMap
    scene.userData.onSkyReady = () => {
      if (level) {
        movingShade(sim.people, sun, 0)
        composer.capture(sim.mapID, sim.people)
      }
    }
    sun = lighting(scene, mobile)
    movingShade = shadows(renderer)
    composer = cinema(renderer, scene, cam, weaponScene, handCam)
    // Three restores its GL state first. The cached light and shadow maps
    // still need real scene data before the next playable frame.
    view.addEventListener('webglcontextlost', () => {
      if (!paused()) pause()
      clock?.reset()
      recovery.showModal()
      // Detach Three's disposal listeners now so a later arena change
      // cannot try to delete old handles from the restored context.
      scene.traverse(releaseMesh)
      weaponScene.traverse(releaseMesh)
      sun.shadow.dispose()
    })
    recovery.oncancel = (e) => e.preventDefault()
    view.addEventListener('webglcontextrestored', () => {
      renderer.shadowMap.needsUpdate = true
      if (scene.userData.skyReady) scene.userData.onSkyReady()
      if (sim.phase !== 'menu' && sim.me) {
        renderTime = performance.now()
        render()
        last = performance.now()
      }
      recovery.close()
    })
    size()
    let c = document.createElement('canvas')
    c.width = c.height = 128
    let a = c.getContext('2d'),
      g = a.createRadialGradient(64, 64, 1, 64, 64, 62)
    g.addColorStop(0, '#ffffe8')
    g.addColorStop(0.22, '#ffbc47d0')
    g.addColorStop(1, '#ff571100')
    a.fillStyle = g
    a.fillRect(0, 0, 128, 128)
    flash = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(c),
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    hand.add(flash)
  }
  if (!sim.story) for (let i = 0; i < 3; i++) loadModel(i)
  decals.count = 0
  // Include both teams in the loading pass, even if they spawn behind cover.
  for (const a of cast) {
    if (a.proxy) {
      a.proxy.material.dispose()
      scene.remove(a.root)
    } else dispose(a.root)
    dispose(a.blob)
  }
  if (sim.party?.players) {
    partyActors = sim.party.players.map((entry, i) => newAgent(i, entry))
    // Network seats stay fixed. HUD, controls and camera expect the
    // local player first and allies on team zero.
    const self = partyActors[sim.party.you]
    sim.people = [self, ...partyActors.filter((a) => a !== self)]
  } else
    sim.people = Array.from(
      { length: sim.room || sim.story?.duet?.link?.peer ? 2 : sim.roaming ? 1 : soloRules().size * 2 },
      (_, i) => newAgent(sim.room && i ? soloRules().size : i),
    )
  sim.ghost = sim.circuitRun?.ghost ? { ...newAgent(1), run: sim.circuitRun.ghost, goal: vec() } : null
  cast = sim.ghost ? [...sim.people, sim.ghost] : sim.people
  // A room or circuit stop owns this arena. Only the menu changes the
  // player's saved selection, even when a result or setting is persisted.
  const arena = sim.room?.map ?? sim.party?.rules.map ?? sim.story?.map ?? soloRules().map
  const rebuild = sim.mapID !== arena || level.cheap !== (mobile || S.quality === 1)
  if (rebuild) {
    if (level) {
      dispose(level.root)
      quality()
    }
    level = world(scene, arena, mobile || S.quality === 1)
    level.cheap = mobile || S.quality === 1
    const woodlands = arena === 2
    scene.userData.district.value = arena
    scene.fog.density = woodlands ? 0.0125 : arena === 1 ? 0.0084 : 0.008
    scene.fog.color.set(woodlands ? 0xc4cab7 : arena === 1 ? 0x647884 : 0xb2c6d2)
    const night = arena === 3,
      port = arena === 4
    if (night) {
      scene.fog.color.set(0x63758b)
      scene.fog.density = 0.0175
    }
    if (port) {
      scene.fog.color.set(0xeee1ca)
      scene.fog.density = 0.0082
    }
    sun.intensity = night ? 1.88 : port ? 4.05 : woodlands ? 5.85 : arena === 1 ? 4.97 : 3.34
    sun.color.set(night ? 0x94bafc : woodlands ? 0xffd591 : 0xffdfb3)
    lamp.intensity = night ? 1.65 : 3.45
    fill.color.set(woodlands ? 0xe1eddd : 0xe1eeff)
    fill.groundColor.set(woodlands ? 0xb79554 : port ? 0xe2b184 : 0xac9381)
    fill.intensity = night ? 1.4 : 1.55
    sim.lensWater = 0
    sun.position.set(woodlands ? -36 : -28, woodlands ? 26 : 37, woodlands ? 21 : -17)
    const horizon = scene.children.find((n) => n.isHemisphereLight)
    horizon.intensity = night ? 0.82 : woodlands ? 0.94 : arena === 1 ? 0.93 : 1.49
    if (arena === 5) {
      scene.fog.color.set(0xf8d2aa)
      scene.fog.density = 0.0091
      sun.position.set(-28, 43, -17)
      sun.color.set(0xffecd0)
      sun.intensity = 4.3
      fill.groundColor.set(0xf3b483)
    }
    if (arena === 6) {
      scene.fog.color.set(0x9883ac)
      scene.fog.density = 0.014
      sun.position.set(-34, 24, -20)
      sun.color.set(0xffac82)
      sun.intensity = 3.67
      lamp.intensity = 2.26
      fill.color.set(0x8ebaff)
      fill.groundColor.set(0xef916b)
      fill.intensity = 1.14
      horizon.intensity = 0.85
    }
    if (arena === 7) {
      scene.fog.color.set(0xb8d0d8)
      scene.fog.density = 0.0089
      sun.color.set(0xffefce)
      sun.intensity = 4.45
      horizon.intensity = 1.52
      fill.groundColor.set(0x99b6bb)
    }
    if (arena === 8) {
      scene.fog.color.set(0xc1d4cd)
      scene.fog.density = 0.0108
      sun.position.set(-32, 30, 19)
      sun.color.set(0xffda98)
      sun.intensity = 5.14
      horizon.intensity = 1.14
      fill.color.set(0xffefd7)
      fill.groundColor.set(0xa2a564)
    }
    if (arena === 9) {
      scene.fog.color.set(0x8596ad)
      scene.fog.density = 0.0094
      sun.position.set(-24, 44, -8)
      sun.color.set(0xd6efff)
      sun.intensity = 4.152
      horizon.intensity = 1.046
      fill.color.set(0xfff3e6)
      fill.groundColor.set(0x9d7163)
    }
    if (arena === 10) {
      scene.fog.color.set(0x605853)
      scene.fog.density = 0.009
      sun.position.set(16, 50, -9.5)
      sun.intensity = 1.78
      horizon.intensity = 0.87
      fill.intensity = 0.94
      fill.color.set(0xcdeaff)
      fill.groundColor.set(0x866541)
    }
    scene.userData.baseFog = scene.fog.density
    sim.blocks = level.blocks
  }
  // A replay can reuse the scenery. Its shaders must keep reading the
  // same uniforms. Set the lighting before queuing any shader links.
  const relight = !!level.light !== !!sim.story
  if (relight) level.light = lamplight(level.root, !!sim.story)
  if (rebuild || relight) composer.prepare(S.quality !== 1 && S.lens)
  if (rebuild) {
    composer.bake(sim.blocks, arena, level.root)
    level.animate?.(weatherTime)
    sim.mapID = arena
    navigation()
  }
  if (rebuild || relight) {
    movingShade(sim.people, sun, 0)
    renderer.shadowMap.needsUpdate = true
    if (scene.userData.skyReady) composer.capture(arena, sim.people)
  }
}
// The menu can compare levels without building geometry or starting WebGL.
const postcards = '@level_previews'.split(',').map((image) => 'data:image/jpeg;base64,' + image)
// One piece per menu frame, without opening a graphics context.
const modelWarmup = warmModels(models)
let warming, previewCourse, warmingVolumes
function warmTrip() {
  if (!warming) warming = requestAnimationFrame(warmMenu)
}
function warmMenu() {
  warming = 0
  if (entering || sim.phase !== 'menu') return
  // Combine small jobs, then return control before starting a heavier one.
  const start = performance.now()
  // Reading the first letter gives the courier's next destination a
  // few short slices to prepare its textures before departure.
  const daily = sim.modal === 'circuit'
  const match = daily || sim.modal === 'setup' || (!sim.modal && !welcome.storyFirst)
  if (match && (daily || S.mode)) warmingVolumes ??= warmVolumes()
  let area = S.map
  if (sim.modal === 'duet') area = skyMap
  else if (sim.modal === 'journal' || (!sim.modal && welcome.storyFirst)) area = book.map
  else if (daily) area = previewCourse?.map ?? S.map
  do {
    if (warmWorld(area)) continue
    if (mobile || !match) return
    // Warm one model per frame, and only for the selected course.
    if (performance.now() - start >= 1 || !modelWarmup.next().done) break
    if (!daily && !S.mode) return
    const stage = race.course(daily ? previewCourse?.mode : S.mode).find((i) => !models[i])
    if (stage === undefined) return
    models[stage] = gun(stage)
    break
  } while (performance.now() - start < 4)
  warming = requestAnimationFrame(warmMenu)
}
function preview() {
  $('thumb').src = postcards[S.map]
  refreshScenery()
  if (!warming) warming = requestAnimationFrame(() => requestAnimationFrame(warmMenu))
}
function enableAudio() {
  refresh()
  fx.init()
}
function fullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else if (document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen().catch(() => {})
    else document.documentElement.webkitRequestFullscreen?.()
  } catch {}
}
if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)
  $('full').hidden = true
$('full').onclick = fullscreen
if (location.protocol === 'crossfall:') {
  $('quit').hidden = false
  $('quit').onclick = () => {
    panel(
      'quit',
      'Quit Crossfall?',
      '<p>' +
        (roster.stored
          ? 'Your profile and completed checkpoints are saved on this device.'
          : 'This profile will disappear when you quit.') +
        '</p>' +
        action('stay', 'Keep playing') +
        option('quitGame', 'Quit to desktop'),
    )
    $('stay').onclick = resume
    $('quitGame').onclick = () => window.close()
    $('stay').focus()
  }
}
$('sound').onclick = () => {
  S.mute = S.vol > 0 && !S.mute
  if (!S.vol) S.vol = 60
  enableAudio()
  fx.tone()
  save()
}
const touches = new Map()
function resetInput() {
  controller.reset()
  // A thumb can still be down when the second one opens a menu.
  for (const [el, id] of touches) {
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
  }
  touches.clear()
  eachPlayer(releaseInput)
  $('nub').style.transform = 'none'
  $('stick').classList.remove('running')
  $('score').hidden = true
  document.querySelectorAll('#touch button').forEach((el) => el.classList.remove('active'))
}
function releaseInput(seat) {
  seat?.pad.reset()
  if (sim.me?.kit) sim.me.kit.burst = sim.me.kit.charge = 0
  sim.fire = sim.ads = sim.queued = mouseDrag = sim.spy = false
  sim.joyX = sim.joyY = 0
  sim.keys = {}
  sim.jumpT = 0
}
function lock() {
  if (mobile || pointer() || (sim.couch ? !sim.couch[0].keyboard : controller.active)) return
  try {
    view.requestPointerLock()?.catch(() => {})
  } catch {}
}
function leave() {
  if (pointer()) document.exitPointerLock()
}
function paused() {
  return sim.modal || sim.phase == 'menu'
}
let dialogOpener
function resume() {
  stopAlerts()
  if (sim.modal === 'journal') book.close()
  sim.modal = ''
  $('home').inert = $('hud').inert = false
  $('dialog').hidden = true
  $('dialog').classList.remove('lens')
  if (sim.party) sim.party.snapshot = null
  if (sim.room && duelMatch && sim.me && sim.phase != 'menu') sim.room.state.waiting = false
  if (dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true })
  dialogOpener = null
  if (sim.phase === 'menu') {
    roster.settle()
    warmTrip()
  } else {
    // Loading can finish after focus has already left the menu.
    if (document.hidden || (!document.hasFocus() && !sim.room && !sim.party)) return pause()
    last = renderTime = performance.now()
    lock()
    fx.air(true, sim.mapID)
  }
}
function panel(id, title, body, back = resume) {
  if ($('dialog').hidden) dialogOpener = document.activeElement
  welcome.close()
  if (sim.modal === 'journal') book.close()
  if (sim.modal !== id && !reduced.matches)
    $('panel').animate?.(
      [
        { opacity: 0.3, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 145, easing: 'ease-out' },
    )
  $('dialog').classList.toggle('lens', id === 'lens')
  $('home').inert = $('hud').inert = true
  sim.modal = id
  if (sim.modal === 'duet') warmTrip()
  if (sim.party) sim.party.snapshot = null
  if (sim.room && duelMatch) sim.room.state.waiting = true
  resetInput()
  leave()
  fx.air(false)
  $('dialog').hidden = false
  $('panel').innerHTML =
    '<div class="row"><h2 id="panelTitle">' +
    title +
    '</h2><button id="back" class="icon" aria-label="Close">' +
    icon('x') +
    '</button></div>' +
    body
  $('panel').scrollTop = 0
  $('back').onclick = back
  $('panel').focus({ preventScroll: true })
}
const action = (id, txt) => '<button class="primary" id="' + id + '">' + txt + '</button>'
const option = (id, txt) => '<button class="opt" id="' + id + '">' + txt + '</button>'
// This is a local presentation mode in Free roam. It never changes a match
// or the camera preference stored for subsequent games.
function setScenic(active) {
  sim.scenic = active
  $('hud').classList.toggle('scenic', active)
  if (active) {
    resetInput()
    sim.aim = 0
    sim.recoil = 0
  }
}
function photo() {
  if (!sim.roaming || !sim.scenic) return
  // Redraw the frozen frame immediately before reading the WebGL canvas.
  // Leaving preserveDrawingBuffer off avoids a copy on every gameplay frame.
  paint(0)
  const button = $('snapshot')
  button.disabled = true
  view.toBlob(
    (blob) => {
      if (!button.isConnected || sim.modal !== 'pause') return
      button.disabled = false
      if (!blob) {
        button.textContent = 'Capture failed · Retry'
        return
      }
      const url = URL.createObjectURL(blob)
      function closePhoto() {
        URL.revokeObjectURL(url)
        pause()
      }
      panel(
        'photo',
        maps[sim.mapID],
        '<img id="print" alt="Captured scene"><a class="primary" id="downloadPhoto">Download JPEG</a>' +
          option('returnPhoto', 'Back to pause'),
        closePhoto,
      )
      $('print').src = url
      $('downloadPhoto').href = url
      $('downloadPhoto').download =
        'Crossfall-' + maps[sim.mapID].replaceAll(' ', '-') + '-' + Date.now() + '.jpg'
      $('returnPhoto').onclick = closePhoto
    },
    'image/jpeg',
    0.97,
  )
  fx.menu('tap')
}
function pause() {
  if (sim.phase == 'menu') return
  fx.suspend()
  panel(
    'pause',
    'Paused',
    '<p>' +
      maps[sim.mapID] +
      (sim.roaming
        ? sim.story
          ? ' · ' + sim.story.title
          : ' · Free roam'
        : ' · ' +
          (sim.gunGame
            ? (sim.circuitRun ? 'Circuit' : 'Gun Game') +
              ' · ' +
              sim.stages.length +
              ' · ' +
              (sim.room ? '1v1' : sim.people.length + ' players')
            : (sim.room
                ? 'Friend duel'
                : sim.party
                  ? 'Party elimination'
                  : S.size + 'v' + S.size + ' elimination') + ' · First to 4') +
          ' · ' +
          maxHP() +
          '% HP' +
          (sim.room
            ? ''
            : sim.party
              ? ' · Paused for everyone'
              : ' · ' + difficulties[soloRules().diff + 1][0] + ' bots')) +
      '</p>' +
      (sim.roaming
        ? (sim.scenic ? option('snapshot', 'Save photo <b>JPG</b>') : '') +
          option(
            'scenic',
            (sim.scenic ? 'Exit photo mode' : 'Photo mode') +
              (controller.active ? ' <b>Y</b>' : mobile ? '' : ' <b>H</b>'),
          )
        : '') +
      option('viewAngle', 'Field of view <b>' + fieldAngle() + '°</b>') +
      option('keys', 'Controls') +
      option('set', 'Settings') +
      (sim.party ? option('connections', sim.party.host ? 'Party members' : 'Connection to host') : '') +
      (sim.story?.duet?.link?.peer ? option('takePart', 'Leave duet & finish with Pip') : '') +
      option('leave', sim.story ? 'Return to story' : sim.party?.host ? 'Close party' : 'Leave match') +
      action('go', 'Resume'),
  )
  if (sim.roaming) {
    $('scenic').onclick = () => {
      setScenic(!sim.scenic)
      resume()
    }
    if (sim.scenic) $('snapshot').onclick = photo
  }
  $('viewAngle').onclick = () => lens(pause)
  $('go').onclick = resume
  $('set').onclick = options
  $('keys').onclick = () => controls()
  if (sim.party)
    $('connections').onclick = () => connections(sim.party, { panel, action, option, back: pause })
  if ($('takePart'))
    $('takePart').onclick = () => {
      sim.story.duet.link.close()
      resume()
    }
  $('leave').onclick = sim.story
    ? () => {
        const sky = sim.story.duet
        home()
        openStory(sky ? 'sky' : undefined)
      }
    : home
}
function home() {
  sim.circuitRun = null
  if (sim.couch) closeSplit()
  if (sim.story) {
    sim.story.close()
    sim.story = null
    hand.visible = true
    $('hud').classList.remove('delivering')
    $('fire').setAttribute('aria-label', 'Fire')
    $('scope').setAttribute('aria-label', 'Aim')
  }
  if (sim.room || sim.party) disconnect()
  sim.phase = 'menu'
  $('home').hidden = false
  resume()
  leave()
  fx.air(false)
  resetInput()
  $('hud').hidden = true
  refresh()
}
function opts(k, arr) {
  return (
    '<div class="pair">' +
    arr
      .map(
        ([v, s]) =>
          '<button data-key="' +
          k +
          '" data-v="' +
          v +
          '" class="choice ' +
          (S[k] == v ? 'on' : '') +
          '" aria-pressed="' +
          String(S[k] == v) +
          '">' +
          s +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
function buttons() {
  for (const tile of $('panel').querySelectorAll('[data-key=map]'))
    tile.firstElementChild.src = postcards[tile.dataset.v]
  $('panel')
    .querySelectorAll('[data-key]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          let k = el.dataset.key
          S[k] = Number(el.dataset.v)
          if (k === 'storyFirst') welcome.choose(!!S.storyFirst)
          el.parentElement.querySelectorAll('button').forEach((b) => {
            b.classList.toggle('on', el === b)
            b.setAttribute('aria-pressed', String(el === b))
          })
          save()
          refresh()
          if (k == 'mode') {
            showMode()
            preview()
          }
          if (k == 'map') preview()
          if (k == 'diff') $('skillHint').textContent = difficulties[S.diff + 1][1]
          if (k == 'quality' || k == 'lens') {
            quality()
            if (k === 'quality') {
              const scroll = $('panel').scrollTop
              options()
              $('panel').scrollTop = scroll
            }
          }
          if (k === 'rate') quality()
          if (k == 'fps') $('fps').hidden = !S.fps
          if (k == 'touch') {
            const scroll = $('panel').scrollTop
            mobile = !!S.touch
            quality()
            $('hud').classList.toggle('mobile', mobile)
            $('touch').hidden = !mobile
            options()
            $('panel').scrollTop = scroll
          }
        }),
    )
}
function refreshScenery() {
  const area = $('area')
  if (!area) return
  area.src = $('thumb').src
  $('location').textContent = maps[S.map]
  $('areaType').textContent = arenas[S.map].caption
  if (!reduced.matches)
    area.animate?.(
      [
        { opacity: 0.4, transform: 'scale(1.05)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 330, easing: 'ease-out' },
    )
}
function arenaPicker() {
  return (
    '<div class="atlas"><div class="scenery"><img id="area" alt=""><div aria-live="polite"><small id="areaType"></small><strong id="location"></strong></div></div>' +
    opts(
      'map',
      maps.map((m, i) => [i, '<img alt="" draggable="false"><span>' + m + '</span>']),
    ) +
    '</div>'
  )
}
function modeOptions() {
  return (
    '<h3>Game mode</h3>' +
    opts('mode', [
      [0, 'Elimination<small>First to 4</small>'],
      [1, 'Gun Game<small>Classic · 10</small>'],
      [2, 'Gun Game<small>Marathon · 20</small>'],
    ])
  )
}
function showMode() {
  if (sim.modal === 'setup') warmTrip()
  const duel = $('duelBrief')
  if (duel)
    duel.textContent =
      S.mode === 2
        ? 'Race through 20 guns. One point per elimination. Finish with Crown.'
        : S.mode
          ? 'One point per elimination. Both players restart at full health. Finish the tenth stage with Edge to win.'
          : 'One life per round. The player with more health wins at timeout. First to four wins the match.'
  const size = $('teamSize')
  if (size) {
    size.textContent = S.mode ? 'Free-for-all' : 'Team size'
    for (const button of $('panel').querySelectorAll('[data-key=size]')) {
      const n = Number(button.dataset.v)
      button.textContent = S.mode ? n * 2 + ' players' : n + 'v' + n
    }
    $('modeBrief').textContent =
      S.mode === 2
        ? '20 different guns. One elimination per stage, from Firefly to Crown.'
        : S.mode
          ? 'Each kill advances one stage. Finish all ten with an Edge tag.'
          : 'One life per round · First to four. Purchases last the match.'
  }
}
function setup() {
  panel(
    'setup',
    'Match setup',
    modeOptions() +
      arenaPicker() +
      '<h3 id="teamSize"></h3>' +
      opts(
        'size',
        [3, 5, 6].map((n) => [n, '']),
      ) +
      '<h3>Bot difficulty</h3><div>' +
      opts(
        'diff',
        difficulties.map(([name], i) => [i - 1, name]),
      ) +
      '<p id="skillHint" aria-live="polite">' +
      difficulties[S.diff + 1][1] +
      '</p></div>' +
      healthOptions() +
      '<p id="modeBrief"></p>' +
      option('solo', 'Free roam <b>No bots · No clock</b>') +
      action('go', 'Play now'),
  )
  buttons()
  showMode()
  refreshScenery()
  $('go').onclick = start
  $('solo').onclick = (e) => start(e, true)
}
function back() {
  if (sim.phase == 'menu') resume()
  else pause()
}
function controls(pad = controller.active) {
  let list = mobile
    ? [
        ['Move / sprint', 'Left stick / push fully'],
        ['Change view', 'Camera icon'],
        ['Photo mode in Free roam', 'Pause'],
        ['Look', 'Drag on right'],
        ['Fire and aim', 'Drag fire button'],
        [S.toggleAim ? 'Toggle zoom' : 'Hold to zoom', 'Crosshair'],
        ['Utility', 'Tap utility name'],
        ['Jump / crouch', 'Up / down'],
        ['Equipment', 'Tap item name'],
        ['Buy', 'Tap buy prompt'],
      ]
    : [
        ['Move', 'W A S D'],
        ['Sprint / crouch', 'Shift / C'],
        ['Jump', 'Space'],
        ['Fire / ' + (S.toggleAim ? 'toggle zoom' : 'hold to zoom'), 'Left / right click'],
        ['Utility / last item', '4 / X'],
        ['Keyboard fire / aim', 'Enter / Q'],
        ['Reload / resupply at base', 'R / E'],
        ['Melee / sidearm / primary', '1 / 2 / 3'],
        ['Buy / binoculars', 'B / Z'],
        ['Scoreboard / fullscreen', 'Tab / F'],
        ['Narrow / widen view', '[ / ]'],
        ['Change view', 'V'],
        ['Photo mode in Free roam', 'H'],
        ['Pause', 'Esc / P'],
      ]
  if (sim.story)
    list = [
      ['Move', mobile ? 'Left stick' : 'W A S D'],
      ['Look', mobile ? 'Drag right side' : 'Mouse / arrows'],
      ['Shine or interact', mobile ? 'Star' : 'E / left click'],
      ['Call Pip for a hint', mobile ? 'Diamond' : 'Q / right click'],
      ['Jump / crouch', mobile ? 'Up / down' : 'Space / C'],
      ['Change view', mobile ? 'Camera icon' : 'V'],
      ['Photo mode', mobile ? 'Pause' : 'H'],
      ['Journal', 'Pause → Return to story'],
    ]
  if (pad) {
    list = [
      ['Move / look', 'Left / right stick'],
      ['Sprint until you stop', 'Click left stick'],
      ['Jump / crouch', 'A / hold B'],
      ...(sim.story
        ? [
            ['Shine or interact', 'RT or X'],
            ['Call Pip', 'LT'],
            ['Skip a scene', 'A'],
            ['Photo mode', 'Y'],
          ]
        : [
            ['Fire / hold to zoom', 'RT / LT'],
            ['Switch / spectate', 'LB / RB'],
            ['Reload / ' + (sim.roaming ? 'photo mode' : 'last item'), 'X / Y'],
            ['Supply / utility', 'D-pad ↑ / ←'],
            ['Resupply / binoculars', 'D-pad → / ↓'],
            ['Scoreboard', 'Hold View'],
          ]),
      ['Change view', 'Click right stick'],
      ['Pause', 'Menu'],
    ]
  }
  panel(
    'controls',
    'Controls',
    '<div class="pair"><button class="choice' +
      (pad ? '' : ' on') +
      '" aria-pressed="' +
      !pad +
      '" id="nativeKeys">' +
      (mobile ? 'Touch' : 'Keyboard') +
      '</button><button class="choice' +
      (pad ? ' on' : '') +
      '" aria-pressed="' +
      pad +
      '" id="padKeys">Controller</button></div>' +
      (pad
        ? '<p>Press any button to connect. Use the D-pad to move, A to choose, B to go back and the right stick to scroll.</p>'
        : sim.story
          ? '<p>Follow the gold stars. Shine on a seal when it lights up. Keep an eye out for a blue letter in every chapter. Each new postmark saves your place.</p>'
          : '<p>Win by eliminations or survivors at time. Remaining team health breaks ties. Sprinting and jumping use stamina. Crouch to steady your view.</p>') +
      list.map((a) => '<div class="row keyRow">' + a[0] + '<b>' + a[1] + '</b></div>').join('') +
      action('go', 'Done'),
    back,
  )
  $('go').onclick = back
  $('nativeKeys').onclick = () => controls(false)
  $('padKeys').onclick = () => controls(true)
}
function autoAngle() {
  return Math.round(76 + 12 * clamp((1.24 - width / height) / 0.69, 0, 1))
}
function fieldAngle() {
  return S.fov ?? autoAngle()
}
function fovControl() {
  return (
    '<div class="fovBox"><div class="row"><label for="ifov">Field of view <b id="vfov"></b></label><button id="autoFov" class="mono">Auto</button></div>' +
    '<div class="fovRange"><button id="lessFov" aria-label="Narrow view">−</button><input aria-label="Vertical field of view" type="range" id="ifov" min="' +
    fovMin +
    '" max="' +
    fovMax +
    '" step="1"><button id="moreFov" aria-label="Widen view">+</button></div>' +
    '<div id="spanFov" class="mono"></div></div>'
  )
}
function showFov() {
  let v = fieldAngle(),
    h = Math.round((360 / PI) * Math.atan((Math.tan((v * PI) / 360) * width) / height))
  $('ifov').value = v
  $('ifov').setAttribute('aria-valuetext', v + ' degrees')
  $('vfov').textContent = v + '°'
  $('spanFov').textContent = h + '° horizontal  ×  ' + v + '° vertical'
  $('autoFov').setAttribute('aria-pressed', String(S.fov === null))
  $('lessFov').disabled = v <= fovMin
  $('moreFov').disabled = v >= fovMax
  repaint = true
}
function setFov(value) {
  S.fov = value === null ? null : clamp(value, fovMin, fovMax)
  save()
  if (sim.modal === 'lens' || sim.modal === 'settings') showFov()
  else say('FOV · ' + fieldAngle() + '°')
}
function bindFov() {
  $('ifov').oninput = (e) => setFov(Number(e.target.value))
  $('autoFov').onclick = () => setFov(null)
  $('lessFov').onclick = () => setFov(fieldAngle() - 1)
  $('moreFov').onclick = () => setFov(fieldAngle() + 1)
  showFov()
}
function lens(close) {
  panel('lens', 'View preview', fovControl() + action('go', 'Resume'), close)
  $('go').onclick = resume
  bindFov()
}
function slidersHTML(sliders) {
  return sliders
    .map(
      ([k, n, min, max]) =>
        (k === 'vol' ? '<h3>Sound</h3>' : '') +
        '<label class="line">' +
        n +
        ' <b id="v' +
        k +
        '">' +
        S[k] +
        '</b><input type="range" id="i' +
        k +
        '" min="' +
        min +
        '" max="' +
        max +
        '" value="' +
        S[k] +
        '"></label>',
    )
    .join('')
}
function bindSliders(sliders) {
  for (const [k] of sliders)
    $('i' + k).oninput = (e) => {
      S[k] = +e.target.value
      $('v' + k).textContent = S[k]
      if (k == 'vol') {
        S.mute = false
        $('audioTest').innerHTML = 'Test sound <b>Left · Right · Center</b>'
      }
      save()
      refresh()
      if (k === 'vol') fx.init()
    }
}
function calibrate() {
  const dial = (name, title) =>
    `<div id="${name}Dial"><div class="dial"><i></i><b></b></div><span>${title}</span> <output id="${name}Value"></output></div>`
  const sliders = [
    ['padDead', 'Dead zone %', 4, 40],
    ['padSpeed', 'Turn speed %', 30, 210],
  ]
  const close = () => {
    options()
    if (controller.active) $('padSetup').focus()
  }
  panel(
    'calibrate',
    'Controller',
    '<div id="tuning"><div><div id="padSignal" class="mono" role="status"></div><div id="dials">' +
      dial('move', 'Move') +
      dial('look', 'Turn') +
      '</div>' +
      '<p class="settingNote">Try both sticks. The white ring shows the input. Raise the dead zone until the orange dot stays still when you let go.</p></div><div>' +
      slidersHTML(sliders) +
      '<h3>Vertical look</h3>' +
      opts('padFlip', [
        [0, 'Normal'],
        [1, 'Inverted'],
      ]) +
      '<p class="settingNote">Adjust with the D-pad. These settings stay on this device.</p>' +
      action('go', 'Done') +
      '</div></div>',
    close,
  )
  bindSliders(sliders)
  buttons()
  $('go').onclick = close
  drawSticks()
}

function drawSticks() {
  const { connected, move, look } = controller
  html('padSignal', connected ? '● &nbsp; Connected' : 'Press a button on your controller')
  $('dials').style.setProperty('--dead', S.padDead + '%')
  for (const [name, axis] of [
    ['move', move],
    ['look', look],
  ]) {
    const ring = $(name + 'Dial').firstChild
    const pos = (x, y) => 'left:' + (50 + x * 50) + '%;top:' + (50 + y * 50) + '%'
    ring.firstChild.style.cssText = pos(axis.rawX, axis.rawY)
    ring.lastChild.style.cssText = pos(axis.x, name === 'look' && S.padFlip ? -axis.y : axis.y)
  }
  html('moveValue', Math.round(Math.hypot(move.x, move.y) * 100) + '%')
  html('lookValue', Math.round((Math.abs(look.x) * controller.speed * 180) / Math.PI) + '°/s')
}

function options() {
  S.touch = Number(mobile)
  const sliders = [
    ['sens', 'Look sensitivity', 15, 250],
    ['zoom', 'Aim sensitivity', 15, 125],
    ['bob', 'View motion', 0, 120],
    ['vol', 'Master volume', 0, 100],
    ['amb', 'Ambience', 0, 100],
    ['cues', 'UI and cues', 0, 100],
    ['music', 'Story music', 0, 100],
  ]

  const body = slidersHTML(sliders)
  panel(
    'settings',
    'Settings',
    fovControl() +
      (sim.phase === 'menu' ? '' : option('liveFov', 'Preview in game')) +
      '<h3>Camera</h3>' +
      opts(sim.story ? 'courierView' : 'shoulder', [
        [0, 'First person'],
        [1, 'Shoulder'],
      ]) +
      '<h3>Controls</h3>' +
      opts('touch', [
        [0, 'Mouse'],
        [1, 'Touch'],
      ]) +
      option('padSetup', 'Controller <b>Calibrate sticks</b>') +
      '<h3>Zoom input</h3>' +
      opts('toggleAim', [
        [1, 'Toggle'],
        [0, 'Hold'],
      ]) +
      '<h3>Crosshair</h3>' +
      opts('reticle', [
        [0, 'White'],
        [1, 'Cyan'],
        [2, 'Lime'],
        [3, 'Dot'],
      ]) +
      body +
      option('audioTest', 'Test sound <b>Left · Right · Center</b>') +
      '<h3>Graphics</h3>' +
      opts('quality', [
        [0, 'Adaptive'],
        [1, 'Fast'],
        [2, 'Detail'],
      ]) +
      '<h3>Lens effects</h3>' +
      opts('lens', [
        [0, 'Off'],
        [1, 'Subtle'],
        [2, 'Cinema'],
      ]) +
      (composer && !composer.supported
        ? '<p>This browser uses direct rendering.</p>'
        : S.quality === 1
          ? '<p>Fast mode bypasses lens effects.</p>'
          : '') +
      '<h3>Frame rate <span class="mono">FPS</span></h3>' +
      opts('rate', [
        [0, 'Display'],
        [60, '60'],
        [120, '120'],
        [240, '240'],
        [-1, 'Unlimited'],
      ]) +
      '<p class="settingNote">Display follows your screen. Higher rates can reduce input delay and use more power. Your browser and screen limit visible frames.</p>' +
      '<h3>Frame counter</h3>' +
      opts('fps', [
        [0, 'Off'],
        [1, 'On'],
      ]) +
      (mobile
        ? '<h3>Touch aim assist</h3>' +
          opts('assist', [
            [1, 'On'],
            [0, 'Off'],
          ])
        : '') +
      '<h3>Start screen</h3>' +
      opts('storyFirst', [
        [0, 'Match'],
        [1, 'Story'],
      ]) +
      '<p class="settingNote">Pick what appears first on this device. You can still play both.</p>' +
      option('restore', 'Restore defaults') +
      action('go', 'Done'),
    back,
  )
  bindFov()
  $('padSetup').onclick = calibrate
  if ($('liveFov')) $('liveFov').onclick = () => lens(options)
  $('audioTest').onclick = () => {
    enableAudio()
    if (S.mute || !S.vol) {
      $('audioTest').textContent = 'Muted · Raise master volume'
      return
    }
    fx.test(sim.room?.map ?? sim.party?.rules.map ?? soloRules().map)
  }
  bindSliders(sliders)
  buttons()
  $('restore').onclick = () => {
    Object.assign(S, {
      vol: 65,
      amb: 70,
      cues: 80,
      music: 65,
      sens: 100,
      padSpeed: 100,
      padDead: 16,
      padFlip: 0,
      storyFirst: 0,
      zoom: 65,
      toggleAim: 1,
      reticle: 0,
      fov: null,
      shoulder: 0,
      courierView: 1,
      bob: 80,
      assist: 1,
      quality: 0,
      lens: 2,
      fps: 0,
      rate: 0,
      mute: false,
    })
    welcome.choose(false)
    quality()
    refresh()
    save()
    options()
  }
  $('go').onclick = back
}
$('setup').onclick = $('mapCard').onclick = setup
$('controls').onclick = () => controls()
$('settings').onclick = options
$('pause').onclick = pause
$('play').onclick = start
$('story').onclick = openStory
const duet = skyRoom({ S, panel, enableAudio, openStory, beginStory })
const book = journal({
  warm: warmTrip,
  mailParty: roster.hosted ? (part) => duet.invite(null, part) : null,
  S,
  save,
  releaseMesh,
  reduced,
  panel,
  resume,
  home,
  beginStory,
  postcards,
  refresh,
})
const circuit = tour({
  warm(stop) {
    previewCourse = stop
    warmTrip()
  },
  panel,
  action,
  option,
  resume,
  postcards,
  S,
  difficulties,
  startRun(stop, target, ghost) {
    sim.circuitRun = { stop, target, ghost }
    start()
  },
})
function currentStop() {
  return today(S.history.find((m) => m.run)?.stages)
}
function openCircuit(stop = currentStop(), target = 0, ghost = null) {
  openProgress('circuit', 'Daily Circuit', () => circuit.open(stop, target, ghost))
}
$('daily').onclick = () => openCircuit()
function openStory(page) {
  welcome.preview(true)
  openProgress('journal', 'The Lost Hours', () => book.open(page === 'sky' ? 'sky' : undefined))
}
function openProgress(id, title, show) {
  if (roster.loading) {
    panel(id, title, '<p id="reading">Opening your save…</p>')
    const waiting = $('reading')
    const ready = () => {
      if (waiting.isConnected && !$('dialog').hidden) {
        resume()
        show()
      }
    }
    roster.loading.then(ready, ready)
  } else show()
}
function beginStory(chapter, entry = 'continue', duet) {
  if (entering || sim.phase !== 'menu') return
  sim.story = delivery({
    duet,
    chapter,
    entry,
    S,
    save,
    wall,
    route: postPath,
    walkable,
    reduced,
    read: book.reply,
    panel,
    resume,
  })
  start(null, true)
}
wardrobe = locker(roster, { panel, resume, action, option, refresh, postcards })
$('player').onclick = wardrobe.open
roster.canSwitch = () => sim.phase === 'menu' && !sim.modal && !sim.room && !sim.party && !entering
roster.dismiss = () => {
  if (
    sim.phase === 'menu' &&
    ['name', 'saves', 'history', 'confirm', 'journal', 'passkeys', 'circuit'].includes(sim.modal)
  )
    resume()
}
roster.onUpdate = (changed) => {
  if (changed) {
    // A restored account can arrive after the local courier is already visible.
    welcome.close()
    refresh()
    preview()
  } else wardrobe.identity()
}
wardrobe.identity()
document.addEventListener('pointerover', (e) => {
  const el = e.target.closest('button')
  if (e.pointerType === 'mouse' && paused() && el && !el.disabled && !el.contains(e.relatedTarget))
    fx.menu('hover')
})
document.addEventListener(
  'click',
  (e) => {
    const el = e.target.closest('button')
    if (
      !el ||
      el.disabled ||
      el.closest('#touch') ||
      el.dataset.note ||
      el.id === 'sound' ||
      el.id === 'audioTest' ||
      el.id === 'camera'
    )
      return
    fx.init()
    if (el.id === 'greetPip') return
    fx.menu(el.id === 'back' || el.id === 'leave' ? 'back' : 'tap')
  },
  true,
)
function shop(tab = 0, keepScroll = false) {
  if (sim.story) return
  if (sim.gunGame) return say('GUN GAME · AUTOMATIC LOADOUTS')
  if (sim.room || sim.party) {
    say((sim.party ? 'PARTY' : 'DUEL') + ' · MATCHED LOADOUTS')
    return
  }
  if (!sim.me?.hp || sim.phase != 'active') return
  const atStart = sim.roaming || (atBase() && sim.shopTime > 0)
  if (!Number.isInteger(tab)) tab = 0
  if (!atStart && sim.modal !== 'shop') tab = 4
  const k = sim.me.kit,
    current = [sim.primary, k.side, k.utility, k.lens, -1][tab]
  const collection = [weapons, weapons, utilities, lenses, mods][tab]
  const bag = [sim.owned, sim.owned, k.utilities, k.lensOwned, sim.perk][tab]
  const list = collection
    .map((item, i) => ({ ...item, i }))
    .filter((w) => tab > 1 || (w.i > 0 && !!w.side === !!tab))
  const active = (w) => current === w.i || (tab === 4 && bag[w.i])
  const purchasable = (w) =>
    !active(w) && (atStart || tab > 2) && (sim.roaming || bag[w.i] || sim.money >= w.cost)
  const title = sim.roaming ? 'Free roam' : '$' + sim.money
  const message = sim.roaming
    ? 'All items free to try. Switch anywhere.'
    : !atStart && tab <= 2
      ? 'Gear opens at base for the first 10s of each round.'
      : tab === 2
        ? 'Use once each round with ' +
          (controller.active ? 'D-pad left.' : mobile ? 'the utility button.' : '4.')
        : tab === 3
          ? 'Equip a lens on your current loadout at any time.'
          : tab === 4
            ? 'Upgrades stack and last the match.'
            : 'At base · ' + Math.ceil(sim.shopTime) + 's left to buy. Keep gear all match.'
  const old = keepScroll ? $('shelf').scrollTop : 0
  const serial = tab === 0 ? 'P' : 'S'
  panel(
    'shop',
    'Supply <b>' + title + '</b>',
    '<div class="aisles">' +
      aisleNames
        .map(
          (n, i) =>
            '<button class="choice" aria-pressed="' +
            (tab === i) +
            '" id="tab' +
            i +
            '">' +
            n +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<div class="stockNote">' +
      message +
      '</div>' +
      '<div id="shelf" class="aisle' +
      tab +
      '">' +
      list
        .map((w, j) => {
          const equipped = active(w)
          const status = equipped
            ? tab === 4
              ? 'Active'
              : 'Equipped'
            : bag[w.i]
              ? 'Equip'
              : sim.roaming
                ? 'Try'
                : '$' + w.cost
          const badge =
            tab <= 1
              ? '<span class="badge">' + serial + String(j + 1).padStart(2, '0') + '</span>'
              : icon(w.glyph)
          return (
            '<button id="item' +
            w.i +
            '" class="item' +
            (equipped ? ' chosen' : '') +
            '" ' +
            (purchasable(w) ? '' : 'disabled') +
            '>' +
            badge +
            '<span class="stockInfo"><strong>' +
            w.name +
            '</strong><small>' +
            w.desc +
            '</small></span><b>' +
            status +
            '</b></button>'
          )
        })
        .join('') +
      '</div>' +
      '<div class="inventory"><span>' +
      weapons[sim.primary].name +
      ' · ' +
      weapons[k.side].name +
      ' · ' +
      (utilities[k.utility]?.name || 'No utility') +
      ' · ' +
      lenses[k.lens].name +
      '</span>' +
      action('go', 'Return') +
      '</div>',
  )
  $('shelf').scrollTop = old
  aisleNames.forEach((_, i) => ($('tab' + i).onclick = () => shop(i)))
  for (const w of list) {
    $('item' + w.i).onclick = () => {
      if (!purchasable(w)) return
      if (!sim.roaming && !bag[w.i]) sim.money -= w.cost
      bag[w.i] = 1
      if (tab === 0) sim.primary = w.i
      if (tab === 1) k.side = w.i
      if (tab < 2) equip(w.i)
      if (tab === 2) {
        k.utility = w.i
        k.active = 0
      }
      if (tab === 3) k.lens = w.i
      if (tab === 4 && w.i === 2) sim.stock = sim.stock.map((v, i) => v + weapons[i].cap * 2)
      fx.purchase()
      shop(tab, true)
      if (!reduced.matches)
        $('item' + w.i).animate?.([{ backgroundColor: '#3d9396' }, { backgroundColor: '#18383e' }], {
          duration: 320,
        })
    }
  }
  $('go').onclick = resume
}
$('buyHint').onclick = shop
function equip(i) {
  if (sim.gunGame || !sim.me.hp || sim.phase !== 'active' || sim.slot === i) return
  loadModel(i)
  sim.me.pulse = 0
  sim.me.kit.previous = sim.slot
  sim.me.kit.charge = sim.me.kit.burst = 0
  sim.me.draw = sim.perk[8] ? 0.095 : 0.19
  sim.slot = i
  sim.reload = 0
  sim.delay = sim.perk[8] ? 0.085 : 0.17
  sim.ads = sim.spy = false
  fx.click()
  $('scope').classList.remove('active')
}
function loadModel(i) {
  if (!models[i]?.parent) {
    models[i] = composer.model(models[i] ?? gun(i), i)
    hand.add(models[i])
  }
}
function cycle(n = 1) {
  if (sim.story) return
  if (!sim.me.hp) {
    sim.watch += n
    return
  }
  const w = [0, sim.me.kit.side, sim.primary]
  equip(w[(w.indexOf(sim.slot) + n + 3) % 3])
}
function changeView() {
  const key = sim.story ? 'courierView' : 'shoulder'
  S[key] = Number(!S[key])
  save()
  refresh()
  fx.menu('tap')
  if (!sim.story) say(S.shoulder ? 'SHOULDER VIEW' : 'FIRST PERSON')
}
$('camera').onclick = changeView
addEventListener('keydown', (e) => {
  if (recovery.open) return
  let k = e.code
  if (k === 'KeyH' && (e.metaKey || e.ctrlKey || e.altKey)) return
  if (
    (!paused() || sim.modal === 'lens' || sim.modal === 'settings') &&
    (k === 'BracketLeft' || k === 'BracketRight') &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey
  ) {
    e.preventDefault()
    setFov(fieldAngle() + (k === 'BracketLeft' ? -1 : 1))
    return
  }
  if (sim.modal) {
    if (
      sim.modal === 'puzzle' &&
      !e.repeat &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      /^(Digit|Numpad)[1-9]$/.test(k)
    ) {
      e.preventDefault()
      $('riddle')
        .querySelector('[data-note="' + k.slice(-1) + '"]')
        ?.click()
      return
    }
    if (
      !entering &&
      !e.repeat &&
      (k === 'Escape' || (k === 'KeyP' && sim.modal === 'pause') || (k === 'KeyB' && sim.modal === 'shop'))
    )
      $('back').click()
    if (k == 'Enter' && sim.modal == 'name' && e.target === $('call')) {
      e.preventDefault()
      $('go').click()
    }
    return
  }
  if (
    sim.phase === 'menu' &&
    !entering &&
    k === 'KeyQ' &&
    !e.repeat &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    $('home').classList.contains('post')
  )
    $('greetPip').click()
  if (k == 'KeyF' && !e.repeat) fullscreen()
  if (
    k === 'Escape' &&
    !e.repeat &&
    sim.phase === 'menu' &&
    !entering &&
    !$('quit').hidden &&
    !document.fullscreenElement
  )
    $('quit').click()
  if (paused()) return
  if (['Enter', 'Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault()
  if (!sim.me.hp && (k === 'ArrowLeft' || k === 'ArrowRight')) e.preventDefault()
  if (e.repeat) return
  sim.keys[k] = true
  pressKey(k)
})
function pressKey(k) {
  if (k == 'Escape' || k == 'KeyP') {
    pause()
    return
  }
  if (sim.story?.cut) {
    if (k === 'KeyE' || k === 'Enter') sim.queued = true
    return
  }
  if (k === 'KeyH' && sim.roaming) {
    setScenic(!sim.scenic)
    return
  }
  if (sim.scenic && k !== 'Space') return
  if (!sim.me.hp && (k === 'ArrowLeft' || k === 'ArrowRight')) {
    sim.watch += k === 'ArrowLeft' ? -1 : 1
    return
  }
  if (k == 'KeyV' && !sim.couch) changeView()
  if (sim.story) {
    if (k === 'KeyE' || k === 'Enter') sim.fire = sim.queued = true
    if (k === 'KeyQ' || k === 'Tab') sim.story.guide()
    if (k === 'Space') sim.jumpT = 0.16
    return
  }
  if (k == 'Tab') score()
  if (k == 'KeyB' && !sim.couch) shop()
  if (k == 'KeyR') doReload()
  if (k == 'Enter') sim.fire = sim.queued = true
  if (k == 'KeyQ') requestAim(true)
  if ((k === 'Digit4' || k === 'Numpad4') && !sim.couch) activate()
  if (k === 'KeyX')
    equip(
      [0, sim.me.kit.side, sim.primary].includes(sim.me.kit.previous)
        ? sim.me.kit.previous
        : sim.slot === sim.primary
          ? sim.me.kit.side
          : sim.primary,
    )
  if (k == 'KeyE' && !sim.gunGame && atBase() && sim.me.hp) {
    sim.stock = weapons.map((w, i) => supply(i))
    say('Resupplied')
    fx.click()
  }
  if (k == 'Space') sim.jumpT = 0.16
  if (k == 'KeyZ' && sim.me.hp) sim.spy = true
  if (k.startsWith('Digit') && /[123]/.test(k)) equip([0, sim.me.kit.side, sim.primary][+k.at(-1) - 1])
}
function releaseKey(code) {
  if (code == 'Tab') $('score').hidden = true
  if (code == 'KeyZ') sim.spy = false
  if (code == 'Enter' || (sim.story && code === 'KeyE')) sim.fire = false
  if (code == 'KeyQ') requestAim(false)
}
addEventListener('keyup', (e) => {
  sim.keys[e.code] = false
  releaseKey(e.code)
})
addEventListener('blur', () => {
  if (!paused() && !sim.room && !sim.party) pause()
  else {
    resetInput()
    fx.suspend()
  }
})
function wakeAudio() {
  if (!document.hidden && !paused()) fx.init()
}
addEventListener('focus', wakeAudio)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return wakeAudio()
  if (!paused()) pause()
  else fx.suspend()
})
document.addEventListener('pointerlockchange', () => {
  if (pointer()) {
    lockTime = performance.now()
    if (paused()) leave()
  } else if (!paused() && !mobile && performance.now() - lockTime > 60) pause()
})
view.onmousedown = (e) => {
  if (paused() || mobile) return
  if (!pointer()) lock()
  if (!sim.me.hp) {
    sim.watch++
    return
  }
  if (sim.scenic) {
    mouseDrag = true
    return
  }
  if (e.button == 0) sim.fire = sim.queued = true
  if (e.button == 2) requestAim(true)
  mouseDrag = true
}
addEventListener('mouseup', (e) => {
  if (e.button == 0) sim.fire = false
  if (e.button == 2) requestAim(false)
  mouseDrag = !!(e.buttons & 3)
})
addEventListener('mousemove', (e) => {
  if (!mobile && (pointer() || mouseDrag) && (!pointer() || performance.now() - lockTime > 80))
    lookBy(e.movementX, e.movementY)
})
addEventListener('wheel', (e) => {
  if (!paused() && !sim.scenic) cycle(e.deltaY > 0 ? 1 : -1)
})
addEventListener('contextmenu', (e) => e.preventDefault())
$('scores').onclick = () => {
  if ($('score').hidden) score()
  else $('score').hidden = true
}
function pad(id, down, move, up) {
  const el = $(id)
  el.onpointerdown = (e) => {
    if (touches.has(el) || paused() || (e.pointerType === 'mouse' && id === 'view')) return
    el.setPointerCapture(e.pointerId)
    touches.set(el, e.pointerId)
    down(e)
  }
  el.onpointermove = (e) => {
    if (touches.get(el) === e.pointerId) move?.(e)
  }
  el.onlostpointercapture = (e) => {
    if (touches.get(el) === e.pointerId) {
      touches.delete(el)
      up?.()
    }
  }
}
function stick(e) {
  let r = $('stick').getBoundingClientRect(),
    x = ((e.clientX - r.left) * 2) / r.width - 1,
    y = ((e.clientY - r.top) * 2) / r.height - 1,
    n = Math.max(1, Math.hypot(x, y))
  sim.joyX = x / n
  sim.joyY = -y / n
  $('nub').style.transform = 'translate(' + sim.joyX * 76 + '%,' + -sim.joyY * 76 + '%)'
}
pad('stick', stick, stick, () => {
  sim.joyX = sim.joyY = 0
  $('nub').style.transform = 'none'
})
function drag(id, fn, end) {
  let x, y
  pad(
    id,
    (e) => {
      x = e.clientX
      y = e.clientY
      fn?.()
    },
    (e) => {
      lookBy(e.clientX - x, e.clientY - y)
      x = e.clientX
      y = e.clientY
    },
    end,
  )
}
drag('view', () => {
  if (!sim.me.hp) sim.watch++
})
drag(
  'fire',
  () => {
    sim.fire = sim.queued = true
  },
  () => (sim.fire = false),
)
pad(
  'scope',
  () => requestAim(true),
  null,
  () => requestAim(false),
)
pad('utility', activate)
pad('leap', () => (sim.jumpT = 0.16))
pad('duck', () => {
  $('duck').classList.toggle('active', (sim.keys.KeyC = !sim.keys.KeyC))
})
pad('reload', doReload)
pad('swap', () => cycle(sim.me.hp ? -1 : 1))
// The overlay has no depth buffer. Ask the arena whether a wall covers a point.
// The margin keeps a mark on the near face of a wall in view.
function inView(p) {
  const v = sightRay.subVectors(p, cam.position),
    d = v.length()
  return wall(cam.position, v.divideScalar(d), d) > d - 0.05
}
function newAgent(i, entry) {
  const team = entry
    ? sim.gunGame
      ? i === sim.party.you
        ? 0
        : i + 1
      : +(entry.team !== sim.party.players[sim.party.you].team)
    : sim.gunGame && !sim.room
      ? i
      : +(i >= soloRules().size)
  const model = sim.story
    ? { ...courier(scene, i ? sim.story.duet.link.peer.look : S), blob: footShadow(scene) }
    : soldier(scene, team, entry || (i ? sim.room?.peer : S))
  return {
    ...model,
    team,
    seat: i,
    bot: entry?.bot,
    laneIndex: entry?.lane,
    name: entry
      ? entry.name
      : sim.couch?.[i]
        ? sim.couch[i].name
        : i
          ? ['', 'Mako', 'Echo', 'Grit', 'Flint', 'Kite', 'Rook', 'Blitz', 'Vega', 'Atlas', 'Haze', 'Pike'][
              i
            ]
          : S.name,
    k: 0,
    d: 0,
    p: vec(),
  }
}
let entering = false
function start(event, explore = false) {
  if (entering) return
  if (!sim.couch && phones) {
    // Another kind of match has started, so let the phones go.
    closePhones()
    couchSeats = couchSeats.filter((seat) => !seat.phone)
  }
  welcome.close()
  welcome.preview(!!sim.story)
  enableAudio()
  const destination = sim.story?.map ?? soloRules().map
  if (sim.room || sim.party || (sim.mapID === destination && level?.cheap === (mobile || S.quality === 1)))
    return enterMatch(explore)
  entering = true
  $('entry').classList.toggle('onRoute', !!sim.story)
  $('entryMark').innerHTML = sim.story ? engraving(sim.story.duet ? 7 : sim.story.chapter) : ''
  $('entry').querySelector('small').textContent = sim.story
    ? sim.story.duet
      ? 'Sky Mail   /   Saffron'
      : '0' + (sim.story.chapter + 1) + '  /  ' + stops[sim.story.chapter].place
    : sim.circuitRun
      ? 'Daily Circuit · ' + (sim.circuitRun.stop.mode === 2 ? 'Marathon' : 'Classic')
      : 'Loading arena'
  $('entryName').textContent = sim.story?.title ?? maps[destination]
  $('entryArt').src = postcards[destination]
  $('entry').hidden = false
  $('home').inert = $('dialog').inert = true
  // Present the level image before the first synchronous shader compilation.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      try {
        enterMatch(explore)
      } finally {
        entering = false
        $('entry').hidden = true
        $('dialog').inert = false
      }
    }),
  )
}
function enterMatch(explore) {
  try {
    loadMatch(explore)
  } catch (error) {
    console.error(error)
    const graphics = error instanceof WebGLUnavailable
    // A partial arena must be rebuilt even when retrying the same map.
    sim.mapID = -1
    sim.phase = 'menu'
    repaint = false
    if (sim.couch && !sim.active) sim.couch = sim.couchRules = null
    $('dialog').inert = false
    panel(
      'error',
      graphics ? 'WebGL unavailable' : 'Could not load arena',
      graphics
        ? '<p>Open Crossfall in a current browser with hardware acceleration enabled.</p>'
        : '<p>Return to the menu and try again or choose another arena.</p>',
      home,
    )
  }
}
function loadMatch(explore) {
  setScenic(false)
  sim.roaming = explore
  const mode = sim.circuitRun
    ? sim.circuitRun.stop.mode
    : sim.room
      ? sim.room.marathon
        ? 2
        : +sim.room.gunGame
      : (sim.party?.rules.mode ?? S.mode)
  sim.gunGame = !sim.roaming && !!mode
  sim.stages = race.course(mode)
  if (sim.circuitRun) {
    sim.circuitRun.best = S.records[sim.circuitRun.stop.record]
    sim.circuitRun.path = recorder()
  }
  init()
  // Bake the close-up shading before play. A first promotion would
  // otherwise spend an entire frame constructing a new model.
  if (sim.gunGame) sim.stages.forEach(loadModel)
  sim.raceStarts = sim.gunGame ? race.starts(sim.grid) : null
  sim.me = sim.people[0]
  sim.side = [0, 0]
  if (sim.couch) {
    sim.couch.forEach((seat, i) => {
      seat.actor = sim.people[i]
      seat.state = { me: sim.people[i], light: lamp.intensity, lensWater: 0, keys: {} }
    })
    sim.active = sim.couch[0]
  }
  eachPlayer(outfit)
  sim.round = 0
  if (sim.party?.returning) {
    const { k, d, prior } = sim.party.returning.progress
    sim.me.k = k
    sim.me.d = d
    sim.me.results = prior.slice()
    sim.round = prior.length
    for (const result of prior) if (result.team >= 0) sim.side[result.team]++
  }
  $('home').hidden = true
  $('hud').hidden = false
  $('touch').hidden = !mobile
  $('hud').classList.toggle('mobile', mobile)
  $('hud').classList.toggle('racing', sim.gunGame)
  $('hud').classList.toggle('marathon', sim.gunGame && sim.stages === race.marathon)
  const goal = sim.circuitRun && (sim.circuitRun.target || sim.circuitRun.best)
  $('pace').hidden = !sim.circuitRun
  if (sim.circuitRun)
    $('pace').textContent = goal
      ? (sim.circuitRun.target ? 'Beat ' : 'Best ') + stopwatch(goal)
      : 'Daily Circuit'
  $('hud').classList.toggle('delivering', !!sim.story)
  if (sim.couch) openSplit()
  hand.visible = !sim.story
  resetInput()
  nextRound()
  // Compile the first visible view behind the loading image. Never spend
  // match time on compiling shaders or generating the first shadow atlas.
  if (entering) {
    renderTime = performance.now()
    render()
    last = renderTime = performance.now()
  }
  resume()
}
function outfit() {
  sim.me.results = []
  sim.money = sim.roaming ? 9999 : 800
  sim.owned = weapons.map((w) => +!w.cost)
  sim.me.kit = kit()
  sim.primary = 2
  sim.perk = mods.map(() => 0)
}
function listName(a) {
  return sim.party && a.bot ? a.name + ' <span class="computer">AI</span>' : a.name
}
function standings() {
  const sorted = [...(sim.party ? partyActors : sim.people)].sort(race.compare)
  let rank = 1
  const rows = sorted
    .map((a, i) => {
      if (i && race.compare(a, sorted[i - 1])) rank = i + 1
      const stage = a.k === sim.stages.length ? 'Winner' : weapons[stageFor(a)].name
      return (
        '<tr class="' +
        (a === sim.me ? 'mine' : '') +
        '"><td>' +
        rank +
        '</td><td>' +
        listName(a) +
        '</td><td>' +
        stage +
        '</td><td>' +
        a.k +
        '</td><td>' +
        a.d +
        '</td></tr>'
      )
    })
    .join('')
  return (
    '<div class="standings"><div class="row"><strong>GUN GAME' +
    (sim.stages === race.marathon ? ' · 20' : '') +
    '</strong><small>' +
    maps[sim.mapID] +
    ' · ' +
    elapsed() +
    '</small></div><table><thead><tr><th>#</th><th>Player</th><th>Equipment</th><th>K</th><th>D</th></tr></thead><tbody>' +
    rows +
    '</tbody></table></div>'
  )
}
function score() {
  if (sim.gunGame) {
    html('score', standings())
    $('score').hidden = false
    return
  }
  let out = '<div class="pair">'
  for (let j of [0, 1]) {
    out +=
      '<table><tr class="' +
      (j ? 'red' : 'blue') +
      '"><th>' +
      (j ? 'EMBER' : 'FROST') +
      ' · ' +
      sim.side[j] +
      '</th><th>K</th><th>D</th><th>HP</th></tr>'
    for (let a of sim.people.filter((a) => a.team == j).sort((a, b) => b.k - a.k))
      out +=
        '<tr style="opacity:' +
        (a.hp ? 1 : 0.55) +
        '"><td>' +
        (a == sim.me ? '<b>' + a.name + '</b>' : listName(a)) +
        '</td><td>' +
        a.k +
        '</td><td>' +
        a.d +
        '</td><td>' +
        (a.hp || '–') +
        '</td></tr>'
    out += '</table>'
  }
  html('score', out + '</div>')
  $('score').hidden = false
}
function end() {
  const title = sim.gunGame
    ? sim.me.k === sim.stages.length
      ? 'Victory'
      : 'Place ' + placement() + ' / ' + sim.people.length
    : sim.side[0] > sim.side[1]
      ? 'Victory'
      : 'Defeat'
  panel(
    'end',
    title,
    (sim.circuitRun ? finishSlip(sim.circuitRun, S.history[0]) : '') +
      (sim.gunGame
        ? standings()
        : '<div class="recap"><div class="duelScore"><strong class="blue">' +
          sim.side[0] +
          '</strong><div><small>' +
          maps[sim.mapID] +
          '</small><br>' +
          sim.round +
          ' rounds</div><strong class="red">' +
          sim.side[1] +
          '</strong></div><div class="ribbon">' +
          (sim.me.results || [])
            .map(
              ({ team, seconds }, i) =>
                '<span style="animation-delay:' +
                Math.min(i * 54, 550) +
                'ms" class="' +
                (team === 0 ? 'blue' : team === 1 ? 'red' : 'draw') +
                '"><small>R' +
                (i + 1) +
                '</small>' +
                (team === 0 ? 'W' : team === 1 ? 'L' : 'D') +
                '<small>' +
                seconds +
                's</small></span>',
            )
            .join('') +
          '</div><div class="row"><span>' +
          sim.me.k +
          ' kills</span><span>' +
          sim.me.d +
          ' deaths</span><span>' +
          Math.round(sim.me.results.reduce((n, r) => n + r.seconds, 0) / sim.round) +
          's avg. round</span></div></div>') +
      (sim.room || sim.party
        ? ''
        : sim.circuitRun
          ? option('toTour', 'All stops')
          : option('nextArena', 'Next map <b>' + maps[(S.map + 1) % maps.length] + '</b>')) +
      option('exit', 'Main menu') +
      action('go', sim.party ? 'Back to party' : sim.circuitRun ? 'Retry course' : 'Rematch'),
    home,
  )
  // Winning a course gives it a time, and this run becomes the friend's ghost.
  const won = sim.circuitRun && S.history[0].score === 1
  const reply =
    won && !document.documentElement.hasAttribute('data-local')
      ? courseLink(location.href, sim.circuitRun.stop, S.history[0].run, sim.circuitRun.path.text)
      : ''
  if (reply) {
    $('toTour').insertAdjacentHTML(
      'beforebegin',
      option('sendReply', sim.circuitRun.target ? 'Reply with your ghost' : 'Send your ghost') +
        '<input type="text" id="replyLink" aria-label="Challenge link" readonly hidden>',
    )
    $('sendReply').onclick = () => copyCourse($('sendReply'), reply, $('replyLink'))
  }
  const card = document.createElement('button')
  card.id = 'printResult'
  card.setAttribute('aria-label', 'Match card')
  card.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="1"/><path d="m2 17 6-6 4 4 4-6 6 8"/><circle cx="8" cy="8" r="1"/></svg><span>Match card</span>'
  $('back').before(card)
  card.onclick = () => matchCard(S, S.history[0], postcards[sim.mapID], card)
  $('go').onclick = start
  $('exit').onclick = home
  if (sim.room) rematch()
  else if (sim.party) {
    sim.party.finish()
    $('go').onclick = returnToParty
  } else if (sim.circuitRun) {
    $('toTour').onclick = () => {
      const { stop, target, ghost } = sim.circuitRun
      home()
      openCircuit(stop, target, ghost)
    }
  } else
    $('nextArena').onclick = () => {
      S.map = (S.map + 1) % maps.length
      if (sim.couchRules) sim.couchRules.map = S.map
      save()
      refresh()
      preview()
      start()
    }
}
// Scratch vectors live only for one synchronous view or ray test.
const cameraOrigin = vec(),
  cameraAxis = vec(),
  cameraHinge = vec(),
  offset = vec(),
  sightRay = vec(),
  downAxis = vec(0, -1, 0),
  upAxis = vec(0, 1, 0)
function shoulderView(actor, strength, narrow, dt) {
  const rig = actor.anim
  if (sim.scenic || sim.spy || !actor.hp || (!strength && !rig.arm)) {
    rig.arm = rig.stow = 0
    return false
  }
  const origin = cameraOrigin.copy(cam.position)
  const forward = cam.getWorldDirection(cameraAxis)
  let reach = wall(origin, forward, 60)
  const pitch = actor === sim.me ? actor.pitch : rig.pitch
  const down = T.MathUtils.smoothstep(-pitch, 0.24, 1.18)
  const up = T.MathUtils.smoothstep(pitch, 0.54, 1.33)
  const hinge = cameraHinge.set(
    (sim.story ? 0.95 : 0.51) * Math.sqrt(narrow) + 0.62 * down + 0.2 * up + 0.06 * rig.low,
    (sim.story ? 0.41 : 0.18) + 0.21 * (1 - narrow) + 0.16 * down + 0.21 * up + 0.1 * rig.low,
    (sim.story ? 2.51 : 1.38) - 0.56 * down - 0.42 * up,
  ).applyQuaternion(cam.quaternion)
  // Sweep the whole near plane. A center ray alone grazes corners when
  // turning beside a wall, particularly on ultrawide displays.
  const corner = cam.near * Math.hypot(1, Math.hypot(1, cam.aspect) / cam.projectionMatrix.elements[5])
  const margin = Math.max(0.145, corner + 0.02)
  // Jumping under a roof can take up all the vertical clearance in a
  // single tick. Ease the offset down before the eave, retaining the
  // lateral shoulder view throughout the jump.
  for (const { min, max } of level.ceilings) {
    const lift = min.y - margin - origin.y
    if (hinge.y <= lift || origin.y > max.y) continue
    const gap = Math.max(min.x - origin.x, origin.x - max.x, min.z - origin.z, origin.z - max.z)
    hinge.y = lerp(lift, hinge.y, T.MathUtils.smoothstep(gap, 1.78, 2.86))
  }
  const distance = hinge.length()
  hinge.normalize()
  const { free, safe } = shoulderSpace(origin, hinge, distance, margin)
  // Start pulling forward before reaching cover. Interpolate out again
  // more slowly, but never let smoothing carry the camera into a solid.
  const shoulderRoom = T.MathUtils.smoothstep(free, 0.42, distance * 1.4)
  // Looking down at the floor you're standing on leaves space behind
  // the player, even if the crosshair has a short trip to the ground.
  const floor = forward.y < -0.4 && Math.abs(origin.y + forward.y * reach - actor.p.y) < 0.13
  const sightline = floor ? 1 : T.MathUtils.smoothstep(reach, 1.08, 1.62)
  const available = Math.min(safe, distance * Math.min(shoulderRoom, sightline))
  const threshold = distance * (sim.story ? 0.57 + 0.1 * (1 - narrow) : 0.77)
  const clear = floor || reach > 1.38
  // Settle into first person if the space cannot fit a complete third-person view.
  const goal = clear && available > threshold ? strength * available : 0
  const prev = rig.arm ?? goal
  const move = reduced.matches ? goal : clamp(goal, prev - dt * 15.5, prev + dt * 6.6)
  const limit = (rig.arm = Math.min(free, move))
  if (!limit) {
    rig.stow = 0
    return false
  }
  for (const target of sim.people) {
    if (!target.hp || target.team === actor.team) continue
    const delta = offset.subVectors(target.p, origin)
    const d = forward.dot(delta) + forward.y * (1.15 - target.low * 0.35)
    if (d <= 0 || d >= reach) continue
    const hit = offset.copy(origin).addScaledVector(forward, d).sub(target.p)
    if (hit.y > 0 && hit.y < 1.88 && Math.hypot(hit.x, hit.z) < 0.4) reach = d
  }
  cam.position.copy(origin).addScaledVector(hinge, limit)
  // The player needs exact crosshair convergence. A spectator has no
  // reticle, so keep the shot steady as passing posts cross the sightline.
  cam.lookAt(origin.addScaledVector(forward, sim.story ? 5.5 : actor === sim.me ? Math.max(1, reach) : 12))
  // Leave room for the helmet at the edge of a narrow screen. Lower
  // the foreground hands through the swap, never while fully zoomed.
  rig.stow = reduced.matches ? 0 : clamp((rig.stow || 0) + dt * (goal > threshold && clear ? 8 : -7), 0, 1)
  return limit > threshold && clear
}
let renderTime = 0

let weatherTime = 0
function render() {
  const now = performance.now(),
    dt = clamp((now - renderTime) * 0.001, 0.001, 0.08)
  renderTime = now
  for (const actor of sim.people) animateActor(actor, dt)
  if (sim.ghost) animateActor(sim.ghost, dt)
  if (!reduced.matches) {
    weatherTime += dt
    const ticks = weatherTime
    breeze.value = ticks
    level.animate?.(sim.story ? sim.story.clock : ticks, sim.focus.p)
    scene.userData.skyDrift.value = 0.037 * Math.sin(ticks * 0.011)
  }
  paint(dt)
}
// A paused resize, lens preview or photo can redraw the current instant
// without advancing the weather, interpolating poses or playing sounds.
function paint(dt) {
  if (sim.story?.present(renderer, width / height)) return
  const dynamicShadows =
    S.quality === 1 || skipCinema || (mobile && S.quality !== 2)
      ? 0
      : S.quality === 2 && !mobile
        ? 1536
        : 1024
  const fullWidth = width,
    fullHeight = height
  const back = sim.active
  try {
    // Pose the first view before baking. Later seats still pose their own
    // bodies, but share this frame's full silhouettes in light space.
    if (sim.couch) {
      enter(sim.couch[0])
      width = sim.active.rect.w
      height = sim.active.rect.h
    }
    const first = prepareView(dt, dynamicShadows)
    movingShade(sim.people, sun, dynamicShadows)
    if (!sim.couch) return view3D(dt, first)
    renderer.setScissorTest(true)
    for (const seat of sim.couch) {
      enter(seat)
      const { x, y } = seat.rect
      const bottom = fullHeight - y - height
      renderer.setViewport(x, bottom, width, height)
      renderer.setScissor(x, bottom, width, height)
      ctx.save()
      try {
        ctx.beginPath()
        ctx.rect(x, y, width, height)
        ctx.clip()
        ctx.translate(x, y)
        view3D(dt, seat === sim.couch[0] ? first : prepareView(dt, dynamicShadows))
      } finally {
        ctx.restore()
      }
    }
  } finally {
    if (sim.couch) {
      width = fullWidth
      height = fullHeight
      enter(back)
      renderer.setScissorTest(false)
    }
  }
}
function prepareView(dt, dynamicShadows) {
  if (sim.focus.proxy) cuffs.copy(sim.focus.proxy.material.userData.thread)
  const { yaw, pitch } = sim.focus === sim.me ? sim.me : sim.focus.anim
  if (dt && (!sim.couch || sim.active === sim.couch[0]))
    fx.listen(
      sim.focus.p,
      yaw,
      level.root.userData,
      sim.focus === sim.me && sim.me.hp ? sim.me.energy : 100,
    )
  let aspect = width / height,
    narrow = clamp(aspect / 1.24, 0.55, 1)
  let self = sim.focus == sim.me,
    normal = self && sim.modal !== 'lens',
    aiming = normal ? sim.aim : 0,
    speed = clamp(sim.focus.anim.velocity / 4, 0, 1) * (1 - sim.focus.anim.air * 0.74),
    run = normal ? sim.sprint : 0
  let amount = reduced.matches ? 0 : S.bob * 0.01,
    motion = speed * amount * (1 - aiming * 0.95),
    stride = sim.focus.walk,
    wave = -cos(stride - 0.88),
    bounce = -cos(2 * stride - 1.14)
  eye(sim.focus, cam.position)
  const breath = sin(sim.focus.anim.breath) * 0.0042 * (1 - aiming) * (1 - speed * 0.9) * amount
  const lean = sim.focus.anim.lean * speed * amount * (1 - aiming)
  const rig = sim.focus.anim
  const lateral = motion * wave * 0.018
  cam.position.x += lateral * cos(yaw)
  cam.position.z -= lateral * sin(yaw)
  cam.position.y +=
    (bounce * 0.012 + sin(stride * 4) * 0.0016) * motion +
    clamp((sim.focus.low - rig.low) * 0.54, -0.1, 0.1) * (1 - aiming) +
    rig.heel * 0.8 * amount -
    sim.focus.rise +
    breath
  cam.rotation.set(
    pitch + (self ? sim.recoil : 0),
    yaw,
    motion * wave * 0.005 - lean * 0.005 - rig.roll * amount * (1 - aiming) * 0.35,
    'YXZ',
  )
  cam.fov = lerp(
    fieldAngle() + run * 4 * (reduced.matches ? 0 : 1),
    sim.spy ? 20 : (Math.atan(Math.tan((fieldAngle() * PI) / 360) / magnification()) * 360) / PI,
    aiming,
  )
  projection(cam)
  const shoulder = shoulderView(
    sim.focus,
    S[sim.story ? 'courierView' : 'shoulder'] ? 1 - T.MathUtils.smoothstep(aiming, 0, 0.84) : 0,
    narrow,
    dt,
  )
  if (sim.story?.cut) {
    sim.story.shot(cam)
    // Puzzle cameras set their own field of view and projection.
    cam.userData.projection.fov = cam.fov
  }
  const progress = sim.reload && self ? 1 - sim.reload / sim.me.duration : 0
  const smooth = T.MathUtils.smoothstep
  const tilt = smooth(progress, 0, 0.24) * (1 - smooth(progress, 0.66, 1))
  // Looking down puts the eyes a little ahead of the feet. Move only the
  // wearer's rig so the aim ray, collision capsule and camera stay put.
  const lowerEdge = (cam.fov * PI) / 360 - pitch
  const close = 1 - smooth(rig.arm, 0.53, 1.06)
  const leanOver =
    self && !sim.story && !sim.spy && !sim.scenic && sim.me.hp
      ? lerp(smooth(-pitch, 0.8, 1.34), smooth(lowerEdge, 0.97, 1.14), close)
      : 0
  // The first-person body has no head or arms. Keep it hidden until
  // the camera is back at eye level, including while changing views.
  const boots = !rig.arm && leanOver > 0 && lowerEdge > 1.14
  const axis = cam.getWorldDirection(cameraAxis)
  for (const a of cast) {
    const wearer = a === sim.focus && boots
    a.root.visible = !sim.story?.cut && (a != sim.focus || shoulder || wearer) && (a.hp > 0 || a.dying > 0)
    let distance = a.p.distanceTo(cam.position)
    if (a.root.visible && distance > 4) {
      if (axis.dot(offset.subVectors(a.p, cam.position)) < -2) a.root.visible = false
      else if (distance > 8) {
        // Skip only if both sides and both heights are fully behind a solid.
        let dx = cos(yaw) * 0.48,
          dz = -sin(yaw) * 0.48
        a.root.visible = false
        for (let i = 0; i < 5; i++) {
          const side = i === 4 ? 0 : i % 2 ? -1 : 1
          const h = i === 4 ? 1 : i < 2 ? 1.88 : 0.08
          const v = offset.set(dx * side, h, dz * side).add(a.p).sub(cam.position)
          const d = v.length()
          if (wall(cam.position, v.normalize(), d) > d - 0.55) {
            a.root.visible = true
            break
          }
        }
      }
    }
    a.blob.visible = a.root.visible && (!wearer || !a.p.y)
    if (!a.root.visible && (!dynamicShadows || (!a.hp && a.dying <= 0))) {
      a.anim.plant = 0
      continue
    }
    a.root.position.copy(a.p)
    if (a === sim.focus && leanOver) {
      const back = (0.355 + a.low * 0.038) * leanOver
      a.root.position.x += sin(a.yaw) * back
      a.root.position.z += cos(a.yaw) * back
    }
    const out = a.hp ? 0 : 1 - a.dying / exitTime
    const opacity = 1 - smooth(out, 0.56, 1)
    if (a.proxy) {
      const material = a.proxy.material
      material.opacity = a === sim.ghost ? 0.45 : opacity
      const shield = wearer || !a.hp ? 0 : a.shield
      material.userData.protection.set(smooth(shield, 0, 0.18), reduced.matches ? -2 : 2.35 - shield * 2.12)
    }
    if (a.surface === 'air') {
      a.root.position.y -= a.rise
      const origin = offset.copy(a.root.position)
      origin.y += 0.04
      const floor = origin.y - wall(origin, downAxis)
      // The simulation stops on elimination. Complete the jump visually.
      if (out && !reduced.matches) {
        const t = out * exitTime
        const lift = t * (a.vy - 0.5 * gravity * t)
        if (lift > 0) a.root.position.y += Math.min(lift, Math.max(0, wall(origin, upAxis) - 1.74))
        else a.root.position.y = Math.max(floor, a.root.position.y + lift)
        a.anim.descent = Math.max(0, gravity * t - a.vy)
      }
      if (a.blob.visible) {
        const gap = a.root.position.y - floor
        a.blob.position.set(a.root.position.x, floor, a.root.position.z)
        a.blob.material.opacity = Math.max(0, 1 - gap * 0.63) * opacity
        a.blob.scale.setScalar(1 + Math.min(1, gap) * 0.44)
      }
    } else {
      if (out && !reduced.matches)
        a.root.position.addScaledVector((a.anim.clearance ??= stepClear(a)), smooth(out, 0, 0.31))
      if (a.blob.visible) {
        a.blob.position.copy(a.root.position)
        if ((sim.room || (sim.party && (!sim.party.host || !a.bot))) && a !== sim.me)
          a.blob.position.y -= a.rise
        a.blob.scale.setScalar(1)
        a.blob.material.opacity = opacity
      }
      a.root.position.y -= a.rise
    }
    if (a.blob.visible) a.blob.position.y += 0.023
    a.root.rotation.set(0, wearer ? a.yaw : a.anim.yaw, 0, 'YXZ')
    pose(
      a,
      opacity < 1 ||
        (!a.root.visible && a !== sim.focus) ||
        distance > (S.quality == 2 ? 19 : S.quality == 1 ? 6 : 11) * (1 + aiming),
      sim.blocks,
      !reduced.matches && level.root.userData.contact,
      a === sim.me ? tilt : 0,
      a === sim.focus ? leanOver * close : 0,
      reduced.matches ? 0 : out,
      hasEdge(a),
    )
  }
  const k = self ? sim.slot : sim.gunGame ? stageFor(sim.focus) : hasEdge(sim.focus) ? 0 : 2
  if (!sim.story) loadModel(k)
  let hide =
    sim.scenic ||
    sim.story?.cut ||
    shoulder ||
    (self && (!sim.me.hp || sim.spy || (aiming > 0.82 && magnification() >= 3)))
  if (!hide) {
    handCam.fov = 58 + (1 - narrow) * 14
    projection(handCam)
  }
  if (sim.story)
    sim.story.paint({ dt, cam, narrow, motion, wave, run, rig, amount, hide, scenic: sim.scenic })
  else if (!hide) {
    // Independent support arm motion. Keep the elbow anchored while the wrist
    // releases, arcs below the frame, returns and settles into the grip.
    const release = smooth(progress, 0.045, 0.29) * (1 - smooth(progress, 0.63, 0.925))
    const drawBack = smooth(progress, 0.15, 0.51) * (1 - smooth(progress, 0.74, 0.94))
    const curl = smooth(progress, 0.51, 0.73) * (1 - smooth(progress, 0.75, 0.92))
    reach.value
      .set(-0.09 * release + 0.085 * curl, -0.34 * release + 0.174 * curl, 0.218 * drawBack - 0.05 * curl)
      .multiplyScalar(reduced.matches ? 0 : 1)
    const settle = sin(progress * PI * 5) * tilt * 0.015
    if (!k) run *= 0.37
    const draw = Math.max(self ? smooth(sim.me.draw, 0, 0.19) : 0, rig.stow * (1 - aiming))
    const near = rig.standOff * amount * Math.max(0, 1 - aiming * 1.03) * (1 - run) * (1 - tilt)
    const kick = k ? (self ? sim.recoil : sim.focus.pulse * 0.023 * amount) : 0
    const tap = k ? 0 : tagSweep(sim.focus.pulse) * (reduced.matches ? 0.24 : 1)
    hand.scale.setScalar(lerp(0.89, 1, aiming))
    hand.position.set(
      lerp(0.232 * narrow, 0, aiming) +
        (wave * 0.013 + sin(2 * stride) * 0.002) * motion +
        rig.roll * 0.24 * amount * (1 - aiming) +
        (self ? sim.mouseKick : 0) * amount -
        0.136 * run -
        0.039 * near +
        0.09 * tilt -
        lean * 0.018 +
        settle +
        (k ? 0 : (0.055 - (0.085 + 0.123 * narrow) * tap) * narrow),
      lerp(k ? -0.302 : -0.224, weapons[k].side ? -0.114 : -0.179, aiming) +
        motion * -cos(2 * stride - 1.78) * 0.009 +
        (rig.heel * 0.94 - rig.lift) * amount * (1 - aiming) +
        breath +
        sim.focus.lookLift * amount -
        0.24 * draw -
        0.024 * sim.focus.anim.air * amount +
        settle -
        0.064 * run -
        0.075 * tilt -
        0.018 * near +
        0.119 * tap,
      lerp(-0.505, -0.39, aiming) + kick * 2 + 0.081 * run + 0.062 * near + (k ? 0 : -0.055 - tap * 0.223),
    )
    hand.rotation.set(
      0.118 * (1 - aiming) + kick - 0.148 * near + tilt * 0.52 - draw * 0.6 + settle * 3 + 0.138 * tap,
      0.18 * (1 - aiming) + run * 0.91 + 0.17 * near - 0.3 * tilt + 0.29 * tap,
      rig.roll * amount * (1 - aiming) +
        0.034 * wave * motion -
        0.22 * run -
        0.127 * near -
        0.53 * tilt -
        0.073 * lean -
        0.3 * draw -
        0.71 * tap,
      'YXZ',
    )
    models.forEach((o, i) => (o.visible = i == k))
    // Use the same pulse as the actor animation. Rendering an extra frame
    // or pulling the camera behind cover must not consume simulation draws.
    const glow = Math.max(0, 2 * sim.focus.pulse - 1)
    if (weapons[k].light) {
      const charge = self && sim.me.kit.charge ? 1 - sim.me.kit.charge / weapons[k].wind : 0
      dial.value.set(
        self ? sim.ammo[k] / weapons[k].cap : 1,
        reduced.matches ? 0 : Math.max(sim.focus.pulse, charge),
      )
    }
    flash.visible = k > 0 && glow > 0
    if (flash.visible) flash.material.color.setHex(weapons[k].light ?? 0xffffff)
    flash.position.set(0, 0.013, weapons[k].side ? -0.32 : -0.8)
    flash.scale.setScalar(0.16 + 0.14 * glow)
    flash.material.opacity = (0.32 + 0.68 * glow) * (reduced.matches ? 0.45 : 1)
    // Match the foreground key light to the direction of the sun as the view turns.
    toEye.copy(cam.quaternion).invert()
    lamp.position.copy(sun.position).applyQuaternion(toEye)
    fill.position.set(0, 1, 0).applyQuaternion(toEye)
    if (sim.mapID === 3) {
      // The same amber platform lights and cyan station sign that reflect
      // in the road also throw light onto the surfaces closest to the eye.
      const x = Math.abs(cam.position.x),
        z = Math.abs(cam.position.z)
      const stop = Math.exp(-0.26 * (Math.max(0, x - 5.92) ** 2 + Math.max(0, z - 2.19) ** 2))
      const train = level.root.userData.train
      const beam = Math.max(
        0,
        1 -
          0.35 * (((cam.position.x - train.x + 8) * 0.24) ** 2 + ((cam.position.z - train.z) * 0.33) ** 2),
      )
      const pool =
        Math.exp(-0.111 * ((x - 4.68) ** 2 + Math.min((z - 6) ** 2, (z - 21) ** 2))) + 0.83 * beam * beam
      fill.color.setRGB(0.41 + pool * 1.4, 0.63 + pool * 0.39 + stop * 0.62, 1.04 + stop * 0.72)
      fill.groundColor.setRGB(0.21 + pool * 1.25, 0.28 + pool * 0.48 + stop * 0.74, 0.43 + stop)
    }
    const shade = !canopy.value && wall(eye(sim.focus, cameraOrigin), offset.copy(sun.position).normalize(), 48) < 38
    const key =
      level.root.userData.foreground?.(cam.position, fill) ??
      (sim.mapID === 3 ? 1.65 : sim.mapID === 2 ? 4.2 : 3.65)
    const targetLight = key * (shade ? 0.31 : 1)
    lamp.intensity = lerp(lamp.intensity, targetLight, 1 - Math.exp(-dt * 7))
    lamp.color.copy(sun.color)
    if (flash.visible && !reduced.matches) lamp.color.r += glow * 0.66
  }
  return { self, aiming, boots, hide }
}
function view3D(dt, { self, aiming, boots, hide }) {
  if (sim.mapID === 3 && !reduced.matches && S.lens === 2) {
    const exposed = !level.root.userData.sheltered(cam.position)
    sim.lensWater = lerp(sim.lensWater, exposed ? 0.93 : 0, 1 - Math.exp(-dt * (exposed ? 0.68 : 0.36)))
  } else sim.lensWater = 0
  damp.value = sim.mapID === 3 && S.quality !== 1 ? 0.58 + 0.42 * sim.lensWater : 0
  // Reduce flat uniform FogExp2 when analytical height fog is active in the HDR compositor,
  // keeping full FogExp2 as a graceful fallback on Fast/software WebGL paths.
  if (scene.userData.baseFog != null) {
    const heightFogActive = composer.supported && S.quality !== 1 && !!S.lens && !mobile && !skipCinema
    scene.fog.density = scene.userData.baseFog * (heightFogActive ? 0.36 : 1)
  }
  // A reflection draws the whole arena again, which would halve the frame rate of a shared screen.
  level.root.userData.reflect?.(renderer, scene, cam, S.quality === 1 || !!sim.couch)
  // The full silhouette still belongs in shadows and wet reflections.
  if (boots) sim.me.head.visible = sim.me.arms.visible = false
  try {
    composer.draw(
      !hide,
      sim.mapID,
      S.quality,
      S.lens,
      mobile,
      skipCinema,
      weatherTime,
      sim.lensWater * (1 - 0.93 * aiming),
    )
  } finally {
    if (boots) sim.me.head.visible = sim.me.arms.visible = true
  }
  if (!sim.scenic) {
    if (sim.story) sim.story.hud(cam, ctx, mobile, controller.active)
    else hud(self, aiming)
  }
}
function raceMessage() {
  if (sim.room && duelWait()) return duelWait()
  if (sim.phase === 'round') return sim.info
  if ((sim.room || sim.party) && sim.countdown > 0)
    return 'GUN GAME · ' + Math.ceil(sim.countdown) + '<small>' + weapons[sim.slot].name + '</small>'
  if (!sim.me.hp)
    return 'OUT · ' + sim.me.killer + '<small>RESPAWN IN ' + Math.ceil(sim.me.returnIn) + '</small>'
  if (!sim.room && !sim.me.k && sim.time > -1.75)
    return sim.stages === race.marathon
      ? 'GUN GAME<small>20 STAGES · FINISH WITH CROWN</small>'
      : 'GUN GAME<small>10 STAGES · FINISH WITH EDGE</small>'
  return ''
}
// Show one ray per stage at the winning tag.
function podium(w, h) {
  ctx.clearRect(0, 0, w, h)
  if (reduced.matches || sim.me.k !== sim.stages.length || !sim.me.pulse) return
  const t = 1 - sim.me.pulse
  const size = Math.min(w, h)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(0.18 * t)
  ctx.shadowBlur = 0
  ctx.globalAlpha = 0.95 * Math.sin(Math.PI * Math.sqrt(t))
  const r = size * (0.26 - 0.21 * sim.me.pulse ** 2)
  for (let i = 0; i < sim.stages.length; i++) {
    ctx.rotate((2 * PI) / sim.stages.length)
    ctx.fillStyle = '#ff8724'
    ctx.fillRect(r, -2, size * 0.071 * sim.me.pulse, 4)
    ctx.fillStyle = '#ffe4a2'
    ctx.fillRect(r, -1, size * 0.045 * sim.me.pulse, 2)
  }
  ctx.restore()
}
// A full scope covers the whole screen but changes only with its zoom and the
// window. Paint it once and let the compositor blend it over each frame.
function showGlass(kind, opacity) {
  const layer = sim.couch ? sim.active.hud.glass : $('glass')
  layer.hidden = !kind
  if (!kind) return
  layer.style.opacity = opacity
  const key = kind + ',' + width + ',' + height
  if (key === layer.key) return
  layer.key = key
  const glass = layer.getContext('2d')
  const m = width / 2,
    n = height / 2,
    radius = Math.min(m, n) * 0.92
  glass.clearRect(0, 0, width, height)
  glass.beginPath()
  if (kind === 'spy') {
    glass.shadowBlur = 0
    glass.rect(0, 0, width, height)
    glass.arc(m, n, radius, 0, PI * 2, true)
    glass.fillStyle = '#080d10'
    glass.fill('evenodd')
    return
  }
  const rim = glass.createRadialGradient(m, n, radius * 0.64, m, n, radius)
  rim.addColorStop(0, '#060e1600')
  rim.addColorStop(0.93, '#0a18204d')
  rim.addColorStop(1, '#071017eb')
  glass.shadowColor = '#000c'
  glass.shadowBlur = 1
  glass.fillStyle = rim
  glass.fillRect(0, 0, width, height)
  glass.arc(m, n, radius, 0, PI * 2)
  glass.strokeStyle = '#5b7785'
  glass.lineWidth = 1.5
  glass.stroke()
  const line = (x, y, X, Y, l) => {
    glass.beginPath()
    glass.moveTo(x, y)
    glass.lineTo(X, Y)
    glass.lineWidth = l
    glass.stroke()
  }
  glass.strokeStyle = '#0a0f13'
  for (const d of [-1, 1]) {
    line(m + d * 6, n, m + d * radius, n, 1.3)
    line(m, n + d * 6, m, n + d * radius, 1.3)
    for (let i = 1; i <= 8; i++) {
      const v = d * i * radius * 0.1,
        t = i % 2 ? 3 : 6
      line(m + v, n - t, m + v, n + t, 1.1)
      line(m - t, n + v, m + t, n + v, 1.1)
    }
  }
  glass.fillStyle = '#d0fbff'
  glass.font = '12px Plex'
  glass.textAlign = 'center'
  glass.fillText(kind + '×', m + radius * 0.45, n + radius * 0.54)
}
const streakStart = vec(),
  streakEnd = vec(),
  segmentStart = vec(),
  segmentEnd = vec(),
  labels = []
function hud(self, a) {
  let w = width,
    h = height,
    m = w / 2,
    n = h / 2
  ctx.clearRect(0, 0, w, h)
  function line(x, y, X, Y, c, l = 2) {
    ctx.lineWidth = l
    ctx.strokeStyle = c
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(X, Y)
    ctx.stroke()
  }
  let labelCount = 0
  ctx.font = (h < 460 ? '13px' : '16px') + ' Barlow, sans-serif'
  ctx.textAlign = 'center'
  ctx.shadowColor = '#000c'
  ctx.shadowBlur = 1
  for (let b of sim.people)
    if (b.hp && b != sim.focus && (b.team === sim.me.team || b.shield || (sim.gunGame && !stageFor(b)))) {
      const f = eye(b, offset)
      f.y += 0.55
      f.project(cam)
      if (f.z > 1 || f.z < 0) continue
      let x = m * (1 + f.x),
        y = n * (1 - f.y)
      if (x < 4 || x > w - 4 || y < 12 || y > h - 10) continue
      const visible = canSee(sim.focus, b)
      if (sim.gunGame && !visible) continue
      const label = sim.gunGame ? (b.shield ? 'SHIELD' : 'EDGE') : b.name
      const half = Math.ceil(ctx.measureText(label).width / 2) + 4
      // Keep team markers in place when their names would cover one another or the reticle.
      let obscured = false
      for (let i = 0; i < labelCount; i++) {
        const tag = labels[i]
        if (Math.abs(tag.x - x) < half + tag.half && Math.abs(tag.y - y) < 23) {
          obscured = true
          break
        }
      }
      const center = Math.abs(x - m) < half + 14 && Math.abs(y - n) < 26
      ctx.fillStyle = '#95e7ff'
      if (visible && !obscured && !center && x > half && x < w - half && y > 54) {
        ctx.fillStyle = '#0917219c'
        ctx.fillRect(x - half, y - 14, half * 2, 17)
        ctx.fillStyle = sim.gunGame ? (b.shield ? '#e2f6ff' : '#ffad56') : '#a6eaff'
        ctx.fillText(label, x, y)
        const tag = (labels[labelCount++] ??= {})
        tag.x = x
        tag.y = y
        tag.half = half
      }
      if (sim.gunGame || (Math.abs(x - m) < 11 && Math.abs(y + 7 - n) < 11)) continue
      ctx.beginPath()
      if (!visible) ctx.fillStyle = '#95e7ff91'
      ctx.moveTo(x - 4, y + 4)
      ctx.lineTo(x + 4, y + 4)
      ctx.lineTo(x, y + 9)
      ctx.fill()
    }
  for (let s of sim.streaks) {
    const t = streakEnd.copy(s.end).project(cam)
    if (t.z > 1 || t.z < 0) continue
    let x = m * (1 + t.x),
      y = n * (1 - t.y)
    ctx.globalAlpha = Math.min(1, s.t * 14)
    const from = streakStart.copy(s.p).project(cam)
    if (from.z < 1 && from.z > 0 && Math.abs(from.x) < 3) {
      // Draw each unbroken stretch that no wall hides.
      const steps = 24
      let start = null
      for (let i = 0; i <= steps; i++) {
        const seen =
          i < steps &&
          inView(
            offset
              .copy(from)
              .lerp(t, lerp(0.2, 1, (i + 0.5) / steps))
              .unproject(cam),
          )
        if (seen) start ??= i
        else if (start !== null) {
          const a = segmentStart.copy(from).lerp(t, lerp(0.2, 1, start / steps))
          const b = segmentEnd.copy(from).lerp(t, lerp(0.2, 1, i / steps))
          line(m * (1 + a.x), n * (1 - a.y), m * (1 + b.x), n * (1 - b.y), s.c, 1.4)
          start = null
        }
      }
    }
    if (!inView(s.end)) {
      ctx.globalAlpha = 1
      continue
    }
    ctx.fillStyle = s.c
    ctx.fillRect(x - 2, y - 2, 4, 4)
    for (let i = 0; i < 5; i++) {
      let r = (0.105 - s.t) * (65 + i * 30),
        angle = i * 2.5 + s.end.x
      line(
        x + cos(angle) * r * 0.65,
        y + sin(angle) * r * 0.65,
        x + cos(angle) * r,
        y + sin(angle) * r,
        s.c,
        1.4,
      )
    }
    ctx.globalAlpha = 1
  }
  const mult = magnification()
  const scoped = a > 0.82 && self && sim.slot && !sim.spy && sim.me.hp
  showGlass(sim.spy ? 'spy' : scoped && mult >= 3 ? mult : 0, sim.spy ? 1 : Math.min(1, (a - 0.82) * 12))
  const k = sim.me.kit
  $('aim').hidden = true
  if (self && sim.me.hp && k.active > 0 && k.utility === 0)
    for (const other of sim.people) {
      if (!other.team || !other.hp || !canSee(sim.me, other)) continue
      const pt = eye(other, offset)
      pt.y += 0.47
      pt.project(cam)
      if (pt.z > 1 || pt.z < 0) continue
      const x = m * (1 + pt.x),
        y = n * (1 - pt.y)
      line(x - 6, y - 4, x, y + 2, '#ff743a', 3)
      line(x, y + 2, x + 6, y - 4, '#ff743a', 3)
    }
  if (k.charge && self) {
    ctx.beginPath()
    ctx.arc(m, n, 20, -PI / 2, -PI / 2 + PI * 2 * (1 - k.charge / weapons[sim.slot].wind))
    ctx.strokeStyle = '#7af7ff'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  if (scoped) {
    const optic = k.lens
    const ring = (r, c, width = 1, lo = 0, hi = PI * 2) => {
      ctx.beginPath()
      ctx.arc(m, n, r, lo, hi)
      ctx.strokeStyle = c
      ctx.lineWidth = width
      ctx.stroke()
    }
    ctx.save()
    ctx.globalAlpha = Math.min(1, (a - 0.82) * 12)
    const c = optic === 6 ? '#ffd77b' : optic === 2 || optic === 5 ? '#7afaff' : '#ff562a'
    if (optic === 1) ring(11, c, 1.6)
    else if (optic === 5)
      for (let i = 0; i < 4; i++) ring(12, c, 2, (i * PI) / 2 + 0.22, ((i + 1) * PI) / 2 - 0.22)
    else if (optic === 6) {
      const fraction = sim.ammo[sim.slot] / weapons[sim.slot].cap
      ring(16, '#0b1b28c9', 4, PI / 6, (5 * PI) / 6)
      if (fraction) ring(16, fraction < 0.25 ? '#ff8552' : c, 2, PI / 6, PI / 6 + ((2 * PI) / 3) * fraction)
    }
    if (optic === 2) {
      line(m - 7, n + 7, m, n, c, 2.5)
      line(m, n, m + 7, n + 7, c, 2.5)
    } else {
      ring(1.6, '#192026', 2)
      ring(1.15, c, 2.3)
    }
    ctx.restore()
  }
  if (self && sim.me.hp && a < 0.86 && !sim.reload) {
    const ink = ['#ffffff', '#60faff', '#cfff58', '#ffffff'][S.reticle] || '#ffffff'
    const scale = clamp(Math.min(w, h) / 710, 0.93, 1.58)
    const gap = (4.5 + sim.disp * 13 + sim.me.speed * 1.65) * scale
    ctx.save()
    ctx.lineCap = 'round'
    ctx.shadowBlur = 0
    if (S.reticle !== 3)
      for (let [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const end = gap + 6 * scale
        line(m + dx * gap, n + dy * gap, m + dx * end, n + dy * end, '#021017ef', 4 * scale)
        line(m + dx * gap, n + dy * gap, m + dx * end, n + dy * end, ink, 1.85 * scale)
      }
    ctx.beginPath()
    ctx.arc(m, n, (S.reticle === 3 ? 2.26 : 1.52) * scale, 0, 2 * PI)
    ctx.lineWidth = 2.5 * scale
    ctx.strokeStyle = '#021017ef'
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.fill()
    ctx.restore()
  }
  if (self && sim.shieldHit > 0) {
    ctx.save()
    // Keep the cue clear of the centre dot and expanding crosshair.
    ctx.translate(m + 15, n - 34)
    ctx.scale(0.8, 0.8)
    ctx.globalAlpha = Math.min(1, sim.shieldHit * 12)
    ctx.fillStyle = '#051b2fc9'
    ctx.strokeStyle = '#91ecff'
    ctx.lineWidth = 2.5
    ctx.fill(shieldIcon)
    ctx.stroke(shieldIcon)
    ctx.restore()
  }
  if (self && sim.hit > 0) {
    const r = 6 + 4 * (sim.hit / 0.16) ** 2
    ctx.globalAlpha = Math.min(1, sim.hit * 17)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        line(m + r * i, n + r * j, m + (r + 7) * i, n + (r + 7) * j, sim.headshot ? '#ff842f' : '#fff', 2.6)
    ctx.globalAlpha = 1
  }
  if (self && sim.injury > 0 && sim.me.from) {
    let v = offset.subVectors(sim.me.from, sim.me.p),
      ang = Math.atan2(v.x, -v.z) + sim.me.yaw - PI / 2
    ctx.beginPath()
    ctx.arc(m, n, Math.min(m, n) * 0.48, ang - 0.32, ang + 0.32)
    ctx.strokeStyle = '#fb4e29'
    ctx.lineWidth = 6
    ctx.stroke()
  }
  if (sim.couch) return splitHud()
  const finished = sim.gunGame && sim.over
  $('hud').classList.toggle('finished', finished)
  if (finished) podium(w, h)
  ctx.shadowBlur = 0
  $('hurt').style.opacity = self
    ? sim.injury * 0.7 + (sim.me.hp && sim.me.hp <= maxHP() * 0.25 ? 0.21 : 0)
    : 0
  showClock()
  if (sim.gunGame) {
    let rival = sim.people[1]
    for (let b of sim.people) if (b !== sim.me && race.compare(b, rival) < 0) rival = b
    if (sim.circuitRun) {
      const goal = sim.circuitRun.target || sim.circuitRun.best
      $('pace').classList.toggle('passed', !!goal && Math.round(-sim.time * 100) >= goal)
    }
    html('us', 'YOU')
    html('them', rival.name)
    html('blue', String(sim.me.k))
    html('red', String(rival.k))
    $('track').style.setProperty('--done', (100 * sim.me.k) / sim.stages.length + '%')
    const next = sim.stages[sim.me.k + 1]
    html(
      'nextItem',
      next === undefined
        ? sim.stages === race.marathon
          ? 'FINAL · CROWN'
          : 'FINAL · ONE TAG'
        : 'NEXT &nbsp; ' + weapons[next].name.toUpperCase(),
    )
  } else showTeams()
  $('hpBox').classList.toggle('urgent', sim.focus.hp <= maxHP() * 0.25)
  $('ammo').classList.toggle(
    'urgent',
    !!(self && sim.slot && sim.ammo[sim.slot] <= weapons[sim.slot].cap * 0.2),
  )
  html('health', '+ ' + sim.focus.hp)
  $('hp').style.width = (100 * sim.focus.hp) / maxHP() + '%'
  $('energy').style.width = sim.focus.energy + '%'
  $('hud').classList.toggle('watching', !self)
  html(
    'funds',
    sim.gunGame
      ? '#' + placement() + ' / ' + sim.people.length
      : sim.room
        ? 'DUEL'
        : sim.party
          ? 'PARTY'
          : sim.roaming
            ? 'FREE'
            : '$' + sim.money,
  )
  $('utility').hidden = !!(sim.room || sim.party) || k.utility < 0 || !sim.me.hp
  if (!$('utility').hidden) {
    const status = k.active ? ' ' + Math.ceil(k.active) + 's' : k.used && !sim.roaming ? ' · USED' : ''
    html(
      'utility',
      (controller.active ? '[←] ' : mobile ? '' : '[4] ') + utilities[k.utility].name + status,
    )
    $('utility').classList.toggle('spent', k.used && !sim.roaming && !k.active)
  }
  html('held', self ? weapons[sim.slot].name.toUpperCase() : 'SPECTATING')
  html(
    'ammo',
    self
      ? sim.slot
        ? sim.ammo[sim.slot] +
          ' <span style="font:0.61em Barlow;color:#ccdbde">/ ' +
          (sim.gunGame ? '∞' : sim.stock[sim.slot]) +
          '</span>'
        : '–'
      : sim.focus.name,
  )
  const canCycle =
    !self && sim.phase === 'active' && sim.people.some((p) => !p.team && p.hp && p !== sim.focus)
  if (mobile) {
    $('stick').classList.toggle('running', self && sim.sprint > 0.52)
    $('swap').hidden = sim.gunGame || (!self && !canCycle)
    html('swap', (self ? weapons[sim.slot].name : 'Next') + ' ' + icon('swap'))
  }
  $('net').hidden = !sim.room && !sim.party
  if (sim.party) html('net', sim.party.route)
  if (sim.room) html('net', sim.room.direct ? 'DIRECT' : 'RELAY')
  const pausedBy = sim.party && partyNote()
  html(
    'message',
    pausedBy
      ? pausedBy
      : sim.gunGame
        ? raceMessage()
        : sim.room
          ? duelWait() ||
            (sim.phase == 'round'
              ? sim.info
              : sim.countdown > 0
                ? 'ROUND ' +
                  sim.round +
                  ' · ' +
                  Math.ceil(sim.countdown) +
                  '<small>VS ' +
                  sim.people[1].name +
                  '</small>'
                : '')
          : sim.roaming
            ? sim.time > 87
              ? 'FREE ROAM<small>' + maps[sim.mapID].toUpperCase() + '</small>'
              : ''
            : sim.phase == 'round'
              ? sim.info
              : !sim.me.hp
                ? sim.feed.some((f) => f.b === sim.me && f.t > 2.3)
                  ? 'OUT · ' +
                    sim.me.killer +
                    (canCycle
                      ? '<small>' +
                        (controller.active
                          ? 'LB or RB to switch'
                          : mobile
                            ? 'Tap to switch'
                            : 'Click or use ← → to switch') +
                        '</small>'
                      : '')
                  : ''
                : sim.time > 88
                  ? 'ROUND ' + sim.round + '<small>ELIMINATE EMBER</small>'
                  : '',
  )
  $('tip').classList.toggle('loading', !!sim.reload)
  if (sim.reload) $('tip').style.setProperty('--progress', String(1 - sim.reload / sim.me.duration))
  html('tip', tipText(self))
  html('award', sim.hintT > 0 ? sim.bonus : '')
  $('buyHint').hidden =
    sim.gunGame ||
    !!sim.room ||
    !!sim.party ||
    a > 0.15 ||
    sim.spy ||
    !(sim.phase == 'active' && sim.me.hp && (mobile || sim.roaming || (sim.shopTime > 0 && atBase())))
  if (!$('buyHint').hidden) {
    const buy = controller.active ? '[ ↑ ] ' : mobile ? '' : '[ B ] '
    html(
      'buyHint',
      sim.roaming
        ? buy + 'SUPPLY'
        : sim.shopTime > 0 && atBase()
          ? '<b>' + buy + '</b>BUY · ' + Math.ceil(sim.shopTime) + 's'
          : 'UPGRADES',
    )
  }
  showFeed()
  if (!$('score').hidden) score()
}
function showClock() {
  const s = Math.ceil(Math.max(0, sim.time))
  html(
    'timer',
    sim.gunGame
      ? elapsed()
      : sim.roaming
        ? '∞'
        : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'),
  )
  $('timer').classList.toggle('urgent', !sim.gunGame && !sim.roaming && s <= 10)
}
function showTeams() {
  for (let j of [0, 1]) {
    html(j ? 'red' : 'blue', String(sim.side[j]))
    html(
      j ? 'them' : 'us',
      sim.people
        .filter((b) => b.team == j)
        .map((b) => (b.hp ? '<i></i>' : '<i style="opacity:0.18"></i>'))
        .join(''),
    )
  }
}
function showFeed() {
  const tag = (a) => '<span class="' + (a.team ? 'red' : 'blue') + '">' + a.name + '</span>'
  html(
    'feed',
    sim.feed.map((f) => '<div>' + tag(f.a) + (f.head ? '  ✦  ' : '  ×  ') + tag(f.b) + '</div>').join(''),
  )
}
function tipText(self) {
  return sim.reload
    ? 'RELOADING  ' + Math.ceil(sim.reload * 10) / 10
    : sim.noticeT > 0
      ? sim.notice
      : sim.gunGame && sim.phase === 'active' && sim.me.shield > 0
        ? 'SHIELD · ' + Math.max(0.1, sim.me.shield).toFixed(1) + 's'
        : self && sim.me.hp && sim.slot && !sim.ammo[sim.slot]
          ? sim.stock[sim.slot]
            ? 'RELOAD'
            : 'OUT OF AMMO · SWITCH'
          : ''
}

// Two to four players on one screen. Each gets a tile with a small HUD of their
// own. The clock, team score and result stay in the middle, shared.
function openSplit() {
  $('hud').classList.add('split')
  $('hud').classList.remove('finished')
  $('split').replaceChildren()
  sim.couch.forEach((seat, i) => (seat.hud = seatHud($('split'), seat, i)))
  splitScreen()
}
function splitScreen() {
  const rects = tiles(sim.couch.length, width, height)
  sim.couch.forEach((seat, i) => {
    seat.rect = rects[i]
    seat.hud?.place(rects[i])
  })
  for (const c of [cam, handCam]) {
    c.aspect = rects[0].w / rects[0].h
    projection(c)
  }
}
function closeSplit() {
  enter(sim.couch[0])
  sim.couch = sim.active = sim.couchRules = null
  $('hud').classList.remove('split')
  $('split').replaceChildren()
  renderer?.setViewport(0, 0, width, height)
  size()
}
function splitHud() {
  const self = sim.focus === sim.me
  const note =
    sim.phase === 'round'
      ? ''
      : !sim.me.hp && !sim.gunGame
        ? 'OUT · ' + sim.me.killer
        : sim.hintT > 0
          ? sim.bonus
          : sim.gunGame
            ? raceMessage()
            : sim.time > 88
              ? 'ROUND ' + sim.round + '<small>ELIMINATE EMBER</small>'
              : ''
  sim.active.hud.show(
    {
      note,
      tip: tipText(self),
      health: '+ ' + sim.focus.hp,
      stage: sim.gunGame
        ? 'Stage ' +
          Math.min(sim.me.k + 1, sim.stages.length) +
          ' / ' +
          sim.stages.length +
          ' · #' +
          placement()
        : sim.me.k + ' K · ' + sim.me.d + ' D',
      held: self ? weapons[sim.slot].name : sim.focus.name,
      ammo:
        self && sim.slot
          ? sim.ammo[sim.slot] + '<small> / ' + (sim.gunGame ? '∞' : sim.stock[sim.slot]) + '</small>'
          : '–',
    },
    sim.focus.hp / maxHP(),
    self ? sim.injury * 0.7 : 0,
  )
  sim.active.phone?.show({
    playing: true,
    hp: sim.focus.hp,
    item: weapons[sim.slot].name,
    ammo: self && sim.slot ? sim.ammo[sim.slot] : '',
  })
  if (sim.active !== sim.couch[0]) return
  showClock()
  if (!sim.gunGame) showTeams()
  showFeed()
  html('message', sim.phase === 'round' ? sim.info : '')
  if (!$('score').hidden) score()
}
let pollCouch, phones
function sameScreen() {
  S.mode ||= 0
  pollCouch = couchLobby(couchSeats, {
    panel,
    action,
    option,
    back: () => {
      couchSeats = []
      closePhones()
      resume()
    },
    setup(change) {
      if (change === 'map') S.map = (S.map + 1) % maps.length
      if (change === 'mode') S.mode = (S.mode + 1) % 3
      if (change) {
        save()
        refresh()
        preview()
      }
      return { map: maps[S.map], mode: ['Elimination', 'Gun Game · 10', 'Gun Game · 20'][S.mode] }
    },
    settings: S,
    press(seat, i, down) {
      if (sim.couch) own(seat.actor, () => padPress(i, down))
    },
    phones: (phones ??= roster.hosted
      ? phoneHost(
          () => S.map,
          () => sim.modal === 'couch' && !sim.couch,
        )
      : null),
    start() {
      sim.couch = couchSeats
      sim.couchRules = { ...S, size: Math.max(S.size, sim.couch.length) }
      start()
    },
  })
}
function closePhones() {
  phones?.close()
  phones = null
}
addEventListener('pagehide', closePhones)
$('couch').onclick = sameScreen
let lastMenu = 0,
  last = 0,
  period = 0,
  frames = 0,
  smoothed = 0,
  slow = 0,
  trial = null,
  retry = 4,
  displayRatio,
  maxRatio = 1
function resolution(ratio) {
  // Three floors both dimensions, even during a resize through one CSS pixel.
  ratio = Math.max(ratio, 1 / Math.min(width, height))
  const size = renderer.getSize(new T.Vector2())
  if (size.width !== width || size.height !== height || renderer.getPixelRatio() !== ratio)
    renderer.setDrawingBufferSize(width, height, ratio)
  $('fps').title = view.width + ' x ' + view.height + ' at ' + +renderer.getPixelRatio().toFixed(4) + 'x'
}
function profile(dt) {
  if (dt <= 0 || dt > 0.5) return
  frames++
  period += dt
  if (period >= 1) {
    let fps = Math.round(frames / period)
    smoothed = smoothed ? 0.5 * smoothed + 0.5 * fps : fps
    let r = renderer.getPixelRatio()
    if (S.quality == 0) {
      const target = S.rate > 0 ? S.rate / 60 : 1
      if (smoothed < 49 * target && fps < 55 * target) slow = Math.max(0, slow) + 1
      else if (smoothed > 58 * target) slow = Math.min(slow, 0) - 1
      else slow = 0
      // On a large display the initial pixel budget can already put us
      // below CSS resolution. Keep the same range of headroom there.
      const unit = Math.min(maxRatio, 1)
      const minimum = 0.7 * unit
      // Four steady samples accept the improvement.
      if (trial && ++trial.age >= 4 && slow <= 0) {
        trial = null
        retry = 4
      }
      if (slow > 1 || (trial && fps < 40 * target)) {
        if (trial) {
          // This particular upgrade tipped the scene over budget. Return
          // to the last stable size and leave longer gaps between probes.
          if (r !== trial.r) resolution(trial.r)
          skipCinema = trial.skipCinema
          trial = null
          retry = Math.min(20, retry * 3)
        } else if (r > minimum + 0.015 * unit) {
          resolution(Math.max(minimum, r * 0.85))
        } else if (composer?.mode) skipCinema = true
        slow = 0
      } else if (slow <= -retry && (skipCinema ? slow <= -10 : r < maxRatio - 0.015 * unit)) {
        trial = { r, skipCinema, age: 0 }
        if (skipCinema) skipCinema = false
        else resolution(Math.min(maxRatio, r + 0.08 * unit))
        slow = 0
      }
    }
    $('fps').textContent =
      fps +
      ' FPS  ·  ' +
      Math.round(renderer.getPixelRatio() * 100) +
      '%' +
      (composer?.mode ? ' · HDR' : '')
    $('fps').hidden = !S.fps
    frames = 0
    period = 0
  }
}
function quality() {
  // Wait for the first sample at this resolution before showing it.
  $('fps').hidden = true
  skipCinema = false
  if (!renderer) return
  displayRatio = devicePixelRatio || 1
  maxRatio = Math.min(displayRatio, mobile ? 1.4 : 1.6, Math.sqrt(2150000 / (width * height)))
  const ratio =
    S.quality == 1 ? Math.min(maxRatio, 0.84) : S.quality == 0 ? Math.min(maxRatio, 1.1) : maxRatio
  resolution(ratio)
  repaint = true
  trial = null
  retry = 4
  smoothed = period = frames = slow = 0
}
// Friend duels use local input prediction. The host settles damage, round and match boundaries.

let duelMatch = 0,
  receivedDamage = 0,
  lastShot = 0,
  previousResult = -2,
  partnerPause = false

function disconnect() {
  stopAlerts()
  const old = sim.room
  const group = sim.party
  sim.room = sim.party = null
  refreshParty = null
  partyActors = []
  group?.close()
  old?.close()
  duelMatch = 0
  partnerPause = false
  sim.countdown = 0
  $('net').hidden = true
  if (/[?&](duel|party|code)=/.test(location.search)) history.replaceState(null, '', location.pathname)
}
function exitRoom() {
  disconnect()
  if (sim.phase != 'menu') home()
  else resume()
}
function roomError(reason) {
  if (sim.party && !sim.party.host && sim.phase !== 'menu' && sim.over) {
    // A host may leave while the other players are reading the result.
    if (sim.modal !== 'end') end()
    disconnect()
    $('exit').hidden = true
    $('go').textContent = 'Party closed · Main menu'
    $('go').onclick = home
    return
  }
  const pairing = sim.room?.manual && sim.modal === 'code'
  // Codes need no server, so they still work when a room can't open.
  const hosting = sim.party?.host && sim.phase === 'menu'
  exitRoom()
  panel(
    'offline',
    pairing ? 'Duel unavailable' : 'Room closed',
    '<p id="reason"></p>' +
      (pairing ? option('retryDuel', roster.hosted ? 'Use a hosted room' : 'New direct duel') : '') +
      (hosting ? option('codes', 'Duel with connection codes') : '') +
      action('go', 'Main menu'),
  )
  if (pairing) $('retryDuel').onclick = () => duelMenu(null)
  if (hosting) $('codes').onclick = directMenu
  $('reason').textContent = reason
  $('go').onclick = resume
}
function duelOptions(alias = '', details = '<p id="duelBrief" class="note"></p>') {
  return (
    '<div class="duelOptions">' +
    arenaPicker() +
    '<div>' +
    modeOptions() +
    details +
    healthOptions() +
    alias +
    '</div></div>'
  )
}
function directMenu() {
  panel(
    'manual',
    'Direct duel',
    duelOptions() +
      '<p class="note">Open a copy of Crossfall on each device. Exchange connection codes privately. A direct connection can reveal your IP address to your opponent.</p>' +
      option('join', 'Join with code') +
      action('create', 'Host duel'),
    exitRoom,
  )
  buttons()
  showMode()
  refreshScenery()
  $('create').onclick = () => manual(true)
  $('join').onclick = () => manual(false)
}
async function manual(host) {
  enableAudio()
  let r = (sim.room = new Room(
    host ? null : 'manual',
    S.map,
    S.name,
    receiveFriend,
    roomError,
    S.health,
    S.mode,
    S,
  ))
  r.manual = true
  const tag = (map, id) =>
    maps[map] + (id ? ' · Duel ' + id.slice(0, 6).toUpperCase() : ' · Earlier version')
  const box =
    '<h3 id="codeTag"></h3><div class="row giveCode"><input type="text" id="code" aria-label="Connection code" readonly>' +
    option('copy', 'Copy code') +
    '</div>'
  const entry =
    '<input type="text" id="incoming" aria-label="Paste code" aria-describedby="codeStatus" placeholder="Paste code here" maxlength="23000" autocomplete="off" autocapitalize="off" spellcheck="false">' +
    '<p id="codeStatus" role="status" class="note"></p>' +
    action('accept', host ? 'Connect' : 'Get reply code')
  panel(
    'code',
    host ? 'Host duel' : 'Join duel',
    host
      ? '<p>Send the full code to your friend, then paste their reply below.</p>' +
          box +
          '<h3>Friend’s reply</h3>' +
          entry
      : '<p>Paste the host’s connection code to generate your reply.</p>' + entry,
    exitRoom,
  )
  const show = (replyTo) => {
    const code = $('code'),
      copy = $('copy')
    $('codeTag').textContent = tag(r.map, host ? r.id : replyTo)
    code.value = r.connectionCode(replyTo)
    code.onclick = () => code.select()
    copy.disabled = false
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.value)
        copy.textContent = 'Copied'
      } catch {
        if (!code.isConnected) return
        code.select()
        copy.textContent = document.execCommand('copy') ? 'Copied' : 'Select & copy'
      }
    }
  }
  if (host) {
    $('codeTag').textContent = tag(r.map, r.id)
    $('code').placeholder = 'Creating code…'
    $('copy').disabled = true
  }
  const input = $('incoming'),
    accept = $('accept'),
    status = $('codeStatus')
  let prepared = false
  const inspect = () => {
    const data = input.value.trim() ? r.readCode(input.value) : null
    input.setAttribute('aria-invalid', String(!!data?.error))
    status.textContent = data ? data.error || tag(data.map, data.duel) : ''
    accept.disabled = !prepared || !data || !!data.error
    return data
  }
  input.oninput = inspect
  input.onpaste = () => {
    if (input.getAttribute('aria-invalid') === 'true') input.select()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      accept.click()
    }
  }
  accept.disabled = true
  try {
    if (!window.RTCPeerConnection) throw Error()
    await r.connect()
    if (r.closed) return
    if (host) show()
    prepared = true
    inspect()
  } catch {
    if (!r.closed) roomError('Direct play needs a browser with WebRTC support.')
    return
  }
  accept.onclick = async () => {
    const data = inspect()
    if (accept.disabled) return
    input.disabled = accept.disabled = true
    status.textContent = host ? 'Connecting…' : 'Creating your reply…'
    try {
      if (!host) r.map = data.map
      await r.signal(data.sdp)
      if (r.closed) return
      if (host)
        panel(
          'code',
          'Connecting',
          '<p>Testing the direct connection. If you’re on the same network, Crossfall may ask for local network access.</p>',
          exitRoom,
        )
      else {
        panel(
          'code',
          'Your reply',
          '<p>Send the full reply to the host and keep this window open.</p>' + box,
          exitRoom,
        )
        show(data.duel)
      }
      r.startUpdates()
      r.seen = Date.now()
    } catch {
      if (!r.closed) roomError('The code did not connect. Create a new duel and retry.')
    }
  }
}

function duelMenu(invite, many = false) {
  if (!roster.hosted) {
    directMenu()
    return
  }
  const alias =
    '<label class="line">Callsign <input id="alias" type="text" maxlength="14" style="width:62%"></label>'
  panel(
    'duel',
    invite ? (many ? 'Party invite' : 'Duel invite') : 'Duel · 1v1',
    (invite
      ? '<p>A friend invited you to a private ' +
        (many ? 'party' : 'duel') +
        '. Join to see their settings, then ready up when you’re set.</p>' +
        alias
      : duelOptions(alias)) +
      '<p class="note">' +
      (many
        ? 'Joining connects you to the host, who may learn your IP address. Join only if you trust them.'
        : 'Play with people you trust. A direct link can reveal your IP address.') +
      '</p>' +
      action('make', invite ? (many ? 'Join party' : 'Join duel') : 'Create duel') +
      (many ? option('decline', 'Not now') : ''),
    exitRoom,
  )
  refreshScenery()
  $('alias').value = S.name
  buttons()
  showMode()
  if (many) $('decline').onclick = exitRoom
  $('make').onclick = () => {
    S.name = callsign($('alias').value)
    save()
    enableAudio()
    if (many) return openParty(invite)
    const r = (sim.room = new Room(invite, S.map, S.name, receiveFriend, roomError, S.health, S.mode, S))
    panel('loading', 'Connecting', '<p>Opening the room…</p>', exitRoom)
    r.open()
      .then(() => {
        if (sim.room !== r) return
        waiting()
      })
      .catch((e) => {
        if (sim.room === r)
          roomError(e.final ? e.message : 'Could not open the room. Check your network and retry.')
      })
  }
}
// The party is already open here, so friends can join while the host decides.
function matchRules() {
  const p = sim.party
  const { map, mode, health } = p.rules
  Object.assign(S, { map, mode, health })
  const apply = () => {
    p.setRules({ ...S, teams: $('formation').dataset.teams })
    showParty()
  }
  panel(
    'duel',
    'Match rules',
    duelOptions('', '<div id="formation" class="pair"></div><p class="note" id="partyBrief"></p>') +
      '<div class="otherWays"><h3>Other ways to play</h3>' +
      option('pairUp', 'Duel · 1v1') +
      option('skyPair', 'Sky Mail · Duet') +
      option('codes', 'Connection codes') +
      '</div>' +
      action('make', 'Back to lobby'),
    apply,
  )
  refreshScenery()
  buttons()
  showMode()
  const revise = formation(S, difficulties, p.rules.teams)
  for (const el of $('panel').querySelectorAll('[data-key=mode]')) el.addEventListener('click', revise)
  $('make').onclick = apply
  const instead = (open) => () => {
    exitRoom()
    open()
  }
  $('pairUp').onclick = instead(() => duelMenu(null))
  $('codes').onclick = instead(directMenu)
  $('skyPair').onclick = instead(() => openStory('sky'))
}

let refreshParty
async function openParty(invite, seat) {
  const p = (sim.party = new Party(invite, S, {
    start() {
      if (p !== sim.party) return
      start()
      if (sim.modal === 'error') disconnect()
    },
    change() {
      if (p !== sim.party) return
      if (p.host) checkAlert(p.canStart && !p.offline)
      if (sim.modal === 'party') refreshParty?.()
    },
    away(index) {
      const a = partyActors[index]
      if (a) {
        a.bot = true
        a.route = []
        a.nav = a.think = 0
        a.wait = 0.6
        say(a.name.toUpperCase() + ' LEFT · BOT TAKES OVER')
      }
    },
    read: partyFrame,
    write: readParty,
    fail(reason) {
      if (p === sim.party) roomError(reason)
    },
  }))
  panel('loading', 'Connecting', '<p>Opening your party…</p>', exitRoom)
  try {
    await p.open(seat)
  } catch (error) {
    if (p === sim.party)
      roomError(error.final ? error.message : 'Could not join the party. Check your connection and retry.')
    return
  }
  if (p === sim.party && !seat) showParty()
}
function showParty() {
  const p = sim.party
  refreshParty = lounge(p, {
    panel,
    action,
    option,
    back: exitRoom,
    rules: matchRules,
    rename(name) {
      S.name = callsign(name)
      save()
      p.rename(S.name)
    },
    manage: () => connections(p, { panel, action, option, back: showParty }),
    postcards,
    difficulties,
    go: () => {
      enableAudio()
      p.go()
    },
    chime: () => fx.tone(790, 0.15, 0.08),
    warm: () => {
      if (p.rules.map !== sim.mapID) warmLobby(p)
    },
  })
}
function warmLobby(preparing) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (
        recovery.open ||
        (sim.room !== preparing && sim.party !== preparing) ||
        (sim.modal !== 'lobby' && sim.modal !== 'party') ||
        duelMatch
      )
        return
      try {
        init()
      } catch (e) {
        console.warn('Could not prewarm lobby', e.message)
      }
    }),
  )
}
function returnToParty() {
  sim.phase = 'menu'
  sim.countdown = 0
  partnerPause = false
  $('hud').hidden = true
  $('home').hidden = false
  $('net').hidden = true
  refresh()
  sim.party.back()
  showParty()
}
function waiting() {
  let host = sim.room.host
  panel(
    'lobby',
    host ? 'Your room' : 'Joined room',
    '<h3>' +
      maps[sim.room.map] +
      ' · 1v1 · <span id="hostHP"></span></h3><p id="hostRules"></p>' +
      '<div class="players"><div><small>You</small><strong id="you"></strong></div><b>VS</b><div><small>Opponent</small><strong id="rival"></strong></div></div>' +
      (host && !sim.room.manual
        ? '<div class="duelLink"><p>Share privately with one friend. Keep this tab open.</p><input aria-label="Room invite" id="url" type="text" readonly><div class="pair">' +
          option('copy', 'Copy link') +
          (navigator.share ? option('share', 'Share') : '') +
          '</div></div>'
        : '') +
      '<p id="ready" class="note" aria-live="polite"></p>' +
      action('go', host ? 'Start duel' : 'Ready up'),
    exitRoom,
  )
  warmLobby(sim.room)
  $('you').textContent = S.name
  if (host && !sim.room.manual)
    inviteButtons(
      sim.room.url,
      'Join my Crossfall ' +
        (sim.room.marathon ? '20-stage Gun Game' : sim.room.gunGame ? 'Gun Game' : 'duel') +
        ' on ' +
        maps[sim.room.map],
    )
  $('go').onclick = () => {
    enableAudio()
    if (host) {
      if (sim.room.peer?.ready && !sim.room.needsUpdate) launchDuel(1)
    } else {
      sim.room.state.ready = true
      lobbyStatus()
    }
  }
  lobbyStatus()
}
function lobbyStatus() {
  if (sim.modal != 'lobby' || !sim.room) return
  const peer = sim.room.peer
  const incompatible = sim.room.needsUpdate
  const ok = sim.room.host ? peer?.ready && !incompatible : sim.room.state.ready
  const name = peer?.name || 'Waiting…',
    flag = [name, !!ok, sim.room.hp, sim.room.gunGame, sim.room.marathon, !!incompatible].join('/')
  if ($('ready').dataset.status === flag) return
  $('hostHP').textContent = sim.room.hp ? sim.room.hp + '% HP' : 'Syncing health…'
  $('hostRules').textContent =
    sim.room.gunGame === null
      ? ''
      : sim.room.gunGame
        ? sim.room.marathon
          ? 'Gun Game · 20 stages · Finish with Crown'
          : 'Gun Game · 10 stages · Finish with Edge'
        : 'Elimination · First to four rounds'
  if (sim.room.host) checkAlert(ok)
  if (peer && sim.room.host) fx.tone(ok ? 880 : 659, 0.19, 0.1)
  $('ready').dataset.status = flag
  $('rival').textContent = name
  $('ready').textContent = incompatible
    ? 'Your friend needs the latest version of Crossfall to play Gun Game.'
    : sim.room.host
      ? ok
        ? 'Your opponent is ready.'
        : peer
          ? 'Connected · Waiting for your friend to ready up.'
          : 'Waiting for your friend to join…'
      : ok
        ? 'Ready · Waiting for the host to start.'
        : 'Confirm when you’re ready to play.'
  $('go').disabled = sim.room.host ? !ok : !!ok || !sim.room.hp
  if (!sim.room.host && ok) $('go').textContent = 'Ready'
}
function launchDuel(id) {
  if (recovery.open) return
  duelMatch = id
  start()
  if (sim.modal == 'error') {
    disconnect()
    return
  }
  publishState()
}
function prepareDuel() {
  const guest = !sim.room.host
  previousResult = sim.duelRoundEnd
  sim.shots = lastShot = sim.dealt = receivedDamage = 0
  sim.critical = false
  sim.countdown = sim.gunGame && sim.round > 1 ? 0.85 : 3
  sim.duelRoundEnd = -2
  partnerPause = false
  const pair =
    sim.gunGame &&
    race.lane(
      sim.raceStarts,
      duelMatch,
      sim.round,
      sim.people.some((a) => stageFor(a) === 0),
      (a, b, d) => {
        const dir = vec((b.x - a.x) / d, 0, (b.z - a.z) / d)
        return wall(vec(a.x, 0.8, a.z), dir, d, 0.31) >= d && wall(vec(a.x, 1.62, a.z), dir, d) >= d
      },
    )
  sim.people.forEach((a, i) => {
    if (i) a.name = sim.room.peer.name
    if (pair) {
      const index = (i + Number(guest) + sim.round) % 2
      const start = pair[index],
        other = pair[1 - index]
      a.p.set(start.x, 0, start.z)
      // Keep the opponent in view without granting a free hit on the buzzer.
      const heading = Math.atan2(start.x - other.x, start.z - other.z)
      const bias = (sim.round + duelMatch) % 2 ? 0.16 : -0.16
      const forward = vec(-sin(heading + bias), 0, -cos(heading + bias))
      a.yaw = heading + (wall(eye(a), forward, 4) < 4 ? -bias : bias)
      return
    }
    let sign = (i === 0) !== guest ? 1 : -1
    // Mirrored starts behind cover, with different routes each round.
    let lane = [-3.8, -6.2, -4.9][(sim.round - 1) % 3]
    a.p.set(lane * sign, 0, 24.5 * sign)
    a.yaw = (sign === 1 ? 0 : PI) - 0.39
  })
  sim.people[1].goal = sim.people[1].p.clone()
  sim.people[1].materialUnderfoot = sim.people[1].surface
}
const groundTypes = ['stone', 'wood', 'metal', 'grass', 'wet']
// Friends keep local movement and their own lantern. Only the other
// courier's pose crosses the room. Finishing a duet never awards a match.
function prepareDuet(link, friend) {
  sim.me.actions = 0
  friend.hp = 0
  friend.name = link.peer.name
  link.movement = () => ({
    pose: wire.pose(sim.me, 0, sim.time),
    clock: round2(sim.time),
    glow: round2(sim.me.pulse),
    paused: !!sim.modal,
  })
  link.move = (message) => {
    if (!Number.isFinite(message.clock)) return
    const s = wire.motion(message.pose, message.clock)
    if (!s) return
    remotePose(friend, s)
    if (!friend.hp) {
      friend.p.copy(friend.goal)
      friend.hp = 100
    }
    friend.pulse = Number.isFinite(message.glow) ? clamp(message.glow, 0, 1) : 0
  }
}
function remotePose(other, s) {
  other.goal ??= vec()
  other.goal.set(clamp(s.pos[0], -21, 21), clamp(s.pos[1], 0, 13), clamp(s.pos[2], -28, 28))
  other.materialUnderfoot = s.surface === 'air' || groundTypes.includes(s.surface) ? s.surface : 'stone'
  if (s.impact && s.impact.at !== other.impact?.at) {
    const { at, speed, y, surface } = s.impact
    if (
      [at, speed, y].every(Number.isFinite) &&
      groundTypes.includes(surface) &&
      Math.abs(at - s.clock) < 0.5 &&
      speed > 3.8 &&
      speed <= 24 &&
      y >= 0 &&
      y <= 13 &&
      Math.abs(other.goal.y - y) < 1.5
    )
      other.impact = { at, speed, y, surface, pending: true }
  }
  other.yaw = s.yaw
  other.pitch = clamp(s.pitch, -1.4, 1.4)
  other.low = clamp(s.low, 0, 1)
  other.speed = clamp(s.speed, 0, 8)
}
function echoShot(other, item) {
  const src = eye(other),
    v = vec(0, 0, -1).applyEuler(new T.Euler(other.pitch, other.yaw, 0, 'YXZ'))
  src.y -= 0.2
  if (item) trace(src, v, wall(src, v, 45), '#ffe4af')
  let rel = src.clone().sub(sim.me.p),
    dist = rel.length(),
    pan = rel.normalize().dot(vec(cos(sim.me.yaw), 0, -sin(sim.me.yaw)))
  fx.shot(clamp(Math.round(item), 0, weapons.length - 1), 0.64 / (1 + dist * 0.065), pan)
}
function movePeer(b, dt, fast) {
  const { x, y, z } = b.p
  const blend = 1 - Math.exp(-dt * (fast ? 32 : 16))
  const height = y - b.rise
  // Use the reported pace between updates. Never run past the last
  // position, and ease in any larger correction or remaining stop.
  const distance = Math.hypot(b.goal.x - x, b.goal.z - z)
  const correction = distance * blend * clamp(2 - b.speed, 0.25, 1)
  const travel = Math.min(distance, Math.max(b.speed * dt, correction))
  const step = distance ? travel / distance : 0
  b.p.x = lerp(x, b.goal.x, step)
  b.p.z = lerp(z, b.goal.z, step)
  b.p.y = lerp(y, b.goal.y, blend)
  // Keep the network position unchanged. Let the visible soles finish
  // the descent at the reported speed, then follow the next stride.
  const impact = b.impact
  if (impact?.pending) {
    const gap = Math.max(0, height - impact.y - impact.speed * dt)
    b.rise = b.p.y - impact.y - gap
    b.surface = 'air'
    b.vy = -impact.speed
    if (!gap) {
      b.surface = impact.surface
      b.vy = 0
      impact.pending = false
      land(b, impact.speed)
    }
  } else if (b.anim?.plant === 'both') b.rise = b.p.y - height
  else {
    b.rise *= 1 - blend
    b.surface = b.materialUnderfoot
    b.vy = b.surface === 'air' ? (b.p.y - b.rise - height) / dt : 0
  }
  const foot = footfall(b, Math.min(travel, 8 * dt), dt)
  if (foot && b !== sim.ghost) footSound(b, foot)
}
// The host owns the clock, bots, score, respawns and all round changes.
// Guests play their own movement locally. Seats stay in host order on
// the wire regardless of which team the HUD shows on the left.
let partyActors = []
function prepareParty() {
  sim.countdown = 3
  sim.duelRoundEnd = -2
  sim.party.hits = []
  sim.party.hold = -2
  sim.party.started = Date.now()
  for (const a of partyActors) {
    a.synced = a.waiting = false
    a.actions = 0
  }
}
function holdReason() {
  if (!sim.party.host) return Date.now() - sim.party.links[0].seen > 3200 ? -3 : sim.party.hold
  if (sim.modal && sim.modal !== 'end') return 0
  for (const c of sim.party.links) {
    const a = partyActors[c.seat]
    if (c.peer?.returning === sim.party.match || Date.now() - c.seen > 3200) return -3
    if (!a.synced) return -2
    if (a.waiting) return c.seat
  }
  return -1
}
function partyNote() {
  const hold = holdReason()
  if (hold === -3) {
    const held = sim.party.heldSeat
    if (!held) return 'RECONNECTING'
    const [index, seconds] = held
    return (
      'RECONNECTING<small class="heldSeat">' +
      partyActors[index].name.toUpperCase() +
      ' · SEAT HELD FOR ' +
      seconds +
      's</small>'
    )
  }
  if (hold === -2) return 'SYNCING PARTY'
  if (hold >= 0) return partyActors[hold].name.toUpperCase() + ' PAUSED'
  if (!sim.gunGame && sim.countdown > 0)
    return (
      'ROUND ' + sim.round + ' · ' + Math.ceil(sim.countdown) + '<small>ELIMINATION · FIRST TO 4</small>'
    )
  return ''
}
function partyFrame() {
  const clock = round2(sim.time)
  if (!sim.party.host)
    return {
      round: sim.round,
      clock,
      waiting: !!sim.modal,
      life: sim.me.d,
      alive: !!sim.me.hp,
      pose: wire.pose(sim.me, sim.slot, sim.time),
      hits: sim.party.hits,
    }
  const hold = holdReason()
  return {
    round: sim.round,
    clock,
    count: round2(sim.countdown),
    hold,
    held: hold === -3 ? sim.party.heldSeat : undefined,
    result: sim.duelRoundEnd,
    previous: sim.me.results.at(-1)?.team ?? -2,
    actors: partyActors.map((a) =>
      wire.playerState(
        a,
        a === sim.me ? sim.slot : sim.gunGame ? stageFor(a) : a.bot ? 2 : a.remoteItem,
        sim.time,
      ),
    ),
  }
}
function adoptPose(a, s, snap = false) {
  remotePose(a, s)
  if (snap) {
    a.p.copy(a.goal)
    a.surface = a.materialUnderfoot
    a.arriving = false
    a.rise = 0
    a.anim = null
  }
  if (a !== sim.me && s.actions > a.actions) {
    a.pulse = 1
    echoShot(a, s.item)
    a.shield = 0
  }
  if (a !== sim.me) a.actions = s.actions
  a.remoteItem = s.item
}
function guestMove(a, s) {
  const pose = wire.motion(s.pose, s.clock)
  if (!pose || s.round !== sim.round || a.bot) return
  a.synced = true
  a.waiting = s.waiting === true
  if (!a.hp || !s.alive || s.life !== a.d || sim.countdown || sim.phase !== 'active' || holdReason() !== -1)
    return
  const seen = a.actions
  if (pose.actions < seen) return
  adoptPose(a, pose)
  if (!Array.isArray(s.hits) || s.hits.length > 10 || pose.actions === seen) return
  let last = seen
  for (const report of s.hits) {
    if (!Array.isArray(report) || report.length !== 6) continue
    const [seq, id, life, item, zone, clock] = report
    if (
      ![seq, id, life, item, zone].every(Number.isSafeInteger) ||
      seq <= last ||
      seq > pose.actions ||
      zone < 0 ||
      zone > 2 ||
      !Number.isFinite(clock) ||
      Math.abs(clock - sim.time) > 1.5
    )
      continue
    last = seq
    const b = partyActors[id]
    if (!b || !b.hp || b.team === a.team || b.d !== life || !a.hp) continue
    if (sim.gunGame ? item !== stageFor(a) : ![0, 1, 2].includes(item)) continue
    damage(a, b, pointsFor(item, zone), zone === 2)
  }
}
function readParty(index, s, final) {
  if (!sim.party || !s || !Number.isFinite(s.clock) || !Number.isInteger(s.round)) return
  if (sim.party.host) return guestMove(partyActors[index], s)
  if (
    s.round < sim.round ||
    s.round > sim.round + 1 ||
    !Number.isFinite(s.count) ||
    !Number.isInteger(s.hold) ||
    s.hold < -3 ||
    s.hold >= partyActors.length ||
    !Array.isArray(s.actors) ||
    s.actors.length !== partyActors.length
  )
    return
  const incoming = s.actors.map((row) => wire.decodeState(row, s.clock, maxHP()))
  if (incoming.some((a) => !a)) return
  const saved = sim.party.returning?.progress
  sim.party.returning = null
  const own = sim.party.players[sim.party.you].team
  const relative = (winner) => (winner < 0 ? winner : +(winner !== own))
  if (s.round !== sim.round) {
    if (sim.gunGame) return
    if (sim.phase === 'active' && [-1, 0, 1].includes(s.previous)) finish(relative(s.previous))
    nextRound()
  }
  sim.time = clamp(s.clock, sim.gunGame ? -86400 : 0, sim.gunGame ? 0 : 90)
  sim.party.hold = s.hold
  countIn(s.count)
  const advanced = []
  const before = sim.me.k
  for (let i = 0; i < incoming.length; i++) {
    const r = incoming[i],
      a = partyActors[i]
    const was = a.hp,
      fallen = r.d > a.d
    const from = partyActors[r.from]
    if (saved) a.actions = r.pose.actions
    if (sim.gunGame && r.k > a.k && (!saved || a === sim.me || r.k === sim.stages.length)) advanced.push(a)
    a.k = r.k
    a.d = r.d
    if (a.bot !== r.bot && r.bot === true) {
      a.bot = true
      say(a.name.toUpperCase() + ' LEFT · BOT TAKES OVER')
    }
    const respawn = sim.gunGame && r.hp > 0 && (!was || fallen)
    if (respawn) {
      spawn(a, i)
      if (a === sim.me) {
        resetLoadout()
        sim.hintT = sim.noticeT = 0
        sim.party.hits = []
        fx.tone(494, 0.17, 0.1)
      }
    }
    if (a !== sim.me || a.arriving) adoptPose(a, r.pose, a.arriving)
    a.hp = r.hp
    a.shield = clamp(r.shield, 0, 1.25)
    a.returnIn = clamp(r.respawn, 0, 2)
    if (saved) {
      if (!a.hp) a.killer = from?.name || ''
    } else if (from && (was > a.hp || fallen)) {
      hitFeedback(from, a, r.head === true)
      if (fallen && !r.hp) knockout(from, a, r.head === true)
    }
  }
  if (
    saved &&
    saved.k === sim.me.k &&
    saved.d === sim.me.d &&
    sim.round === saved.prior.length + 1 &&
    sim.me.hp
  ) {
    if (!sim.gunGame && [0, 1, 2].includes(saved.slot)) sim.slot = saved.slot
    for (const [name, values] of [
      ['ammo', sim.ammo],
      ['stock', sim.stock],
    ]) {
      const previous = saved[name]
      if (Array.isArray(previous))
        values.forEach((cap, i) => {
          if (Number.isInteger(previous[i])) values[i] = clamp(previous[i], 0, cap)
        })
    }
    if (Number.isFinite(saved.reload) && saved.reload > 0) {
      sim.me.duration = reloadDuration(weapons[sim.slot])
      sim.reload = Math.min(saved.reload, sim.me.duration)
    }
  }
  if (sim.me.k > before) {
    S.kills += sim.me.k - before
    save()
  }
  if (sim.gunGame) {
    for (const a of advanced) {
      const victim = sim.feed.find((f) => f.a === a)?.b
      racePoint(a, victim)
    }
  } else if (sim.phase === 'active' && [-1, 0, 1].includes(s.result)) finish(relative(s.result))
  if (final && sim.over) end()
}
function countIn(value) {
  const before = Math.ceil(sim.countdown)
  sim.countdown = clamp(value, 0, 3)
  if (before !== Math.ceil(sim.countdown)) fx.tone(sim.countdown ? 505 : 980, 0.15)
}
function waitingForParty() {
  if (sim.party.host) {
    for (const c of sim.party.links) {
      if (
        c.peer?.returning !== sim.party.match &&
        !partyActors[c.seat].synced &&
        Date.now() - sim.party.started > 16000
      ) {
        sim.party.drop(c)
        break
      }
    }
  }
  partnerPause = holdReason() !== -1
  return partnerPause
}
function partyTick(dt) {
  if (sim.phase === 'round') return sim.party.host
  if (sim.countdown) {
    if (sim.party.host) countIn(sim.countdown - dt)
    sim.fire = sim.queued = false
    return false
  }
  if (sim.party.host) {
    for (const c of sim.party.links) {
      const a = partyActors[c.seat]
      if (a.hp) movePeer(a, dt, c.direct)
    }
    return true
  }
  const fast = sim.party.links[0].direct
  for (const a of partyActors) {
    if (a !== sim.me && a.hp) movePeer(a, dt, fast)
  }
  player(dt)
  if (!sim.gunGame && !sim.me.hp) spectate(sim.people.filter((a) => !a.team && a.hp))
  return false
}

function publishState() {
  if (!sim.room || !duelMatch || !sim.me || sim.modal == 'end') return
  const a = sim.me
  sim.room.state = {
    mode: 'game',
    match: duelMatch,
    round: sim.round,
    waiting: !!sim.modal,
    clock: round2(sim.time),
    count: round2(sim.countdown),
    result: sim.duelRoundEnd,
    prev: previousResult,
    pos: a.p.toArray().map(round2),
    yaw: round2(a.yaw),
    pitch: round2(a.pitch),
    low: round2(a.low),
    speed: round2(a.speed),
    surface: a.surface,
    // A fast second jump can hide the entire grounded interval between
    // two packets. Repeat the contact briefly, keyed by the round clock.
    impact: a.impact && a.impact.at - sim.time < 0.45 ? a.impact : undefined,
    slot: sim.slot,
    shots: sim.shots,
    dealt: sim.dealt,
    critical: sim.critical,
    health: sim.people[1].hp,
    own: a.hp,
  }
}
function receiveFriend(s) {
  if (!sim.room) return
  if (sim.modal == 'code' && sim.room.manual) waiting()
  if (sim.modal == 'lobby' || sim.modal == 'loading') {
    if (sim.room.host || s.mode != 'game' || !sim.room.state.ready) {
      lobbyStatus()
      return
    }
  }
  if (
    !sim.room.host &&
    s.mode == 'game' &&
    s.match === duelMatch + 1 &&
    (sim.modal == 'lobby' || sim.modal == 'end') &&
    sim.room.state.ready
  )
    launchDuel(s.match)
  if (!duelMatch || s.match !== duelMatch) return
  if (sim.modal == 'end') {
    if (sim.room.host && sim.room.state.ready && s.mode == 'end' && s.ready) launchDuel(duelMatch + 1)
    return
  }
  if (s.mode == 'end' && !sim.room.host) {
    if (sim.phase == 'active' && [-1, 0, 1].includes(s.result)) finish(s.result < 0 ? -1 : 1 - s.result)
    if (sim.over) end()
    return
  }
  if (
    s.mode != 'game' ||
    !Array.isArray(s.pos) ||
    s.pos.length !== 3 ||
    !Number.isInteger(s.slot) ||
    !weapons[s.slot] ||
    ![...s.pos, s.clock, s.count, s.speed, s.low, s.yaw, s.pitch, s.shots, s.dealt, s.own, s.health].every(
      Number.isFinite,
    )
  )
    return
  if (!sim.room.host && s.round === sim.round + 1) {
    if (sim.phase == 'active' && [-1, 0, 1].includes(s.prev)) finish(s.prev < 0 ? -1 : 1 - s.prev)
    nextRound()
  }
  if (s.round !== sim.round) return
  let other = sim.people[1]
  remotePose(other, s)
  partnerPause = !!s.waiting
  if (!sim.room.host) {
    sim.time = sim.gunGame ? clamp(s.clock, -86400, 0) : clamp(s.clock, 0, 90)
    countIn(s.count)
  }
  if (s.shots > lastShot) {
    other.pulse = 1
    lastShot = s.shots
    echoShot(other, s.slot)
  }
  if (sim.phase != 'active' || sim.countdown > 0) return
  if (sim.room.host) {
    let amount = clamp(Math.round(s.dealt), 0, maxHP())
    if (amount > receivedDamage && other.hp && sim.me.hp) {
      damage(other, sim.me, amount - receivedDamage, !!s.critical)
      receivedDamage = amount
    }
  } else {
    if (s.health < sim.me.hp)
      damage(other, sim.me, sim.me.hp - clamp(Math.round(s.health), 0, maxHP()), !!s.critical)
    if (s.own < other.hp)
      damage(sim.me, other, other.hp - clamp(Math.round(s.own), 0, maxHP()), sim.critical)
    if ([-1, 0, 1].includes(s.result)) finish(s.result === -1 ? -1 : 1 - s.result)
  }
}
function duelWait() {
  if (!sim.room) return ''
  if (Date.now() - sim.room.seen > 3400) return 'RECONNECTING'
  if (sim.room.host && (sim.room.peer?.match !== duelMatch || sim.room.peer.round !== sim.round))
    return 'SYNCING'
  return partnerPause ? 'FRIEND PAUSED' : ''
}
function updateDuel(dt) {
  const b = sim.people[1]
  if (duelWait()) return
  if (sim.phase == 'round') {
    if (sim.room.host && (sim.winTimer -= dt) <= 0) {
      if (sim.over) end()
      else nextRound()
    }
    return
  }
  if (sim.countdown > 0) {
    if (sim.room.host) countIn(sim.countdown - dt)
    sim.fire = sim.queued = false
    return
  }
  if (sim.room.host) sim.time -= dt
  movePeer(b, dt, sim.room.direct)
  player(dt)
  if (sim.room.host && (!sim.me.hp || !b.hp || (!sim.gunGame && sim.time <= 0)))
    finish(sim.me.hp === b.hp ? -1 : sim.me.hp > b.hp ? 0 : 1)
}
function rematch() {
  let id = duelMatch
  sim.room.state = { mode: 'end', match: id, round: sim.round, result: sim.duelRoundEnd, ready: false }
  $('go').onclick = () => {
    sim.room.state.ready = true
    $('go').disabled = true
    $('go').textContent = 'Waiting for friend'
    if (sim.room.host && sim.room.peer?.mode == 'end' && sim.room.peer.ready) launchDuel(id + 1)
  }
}
$('duel').onclick = () => {
  if (!roster.hosted) return directMenu()
  enableAudio()
  openParty(null)
}
// Room codes need a room server. Without one, Play with friends
// already opens Connection codes instead.
$('joinCode').hidden = !roster.hosted
$('joinCode').onclick = () => codeMenu()
// Each Join with room code screen or ?code= link gets a ticket. A reply acts
// only while its ticket is the latest, so a slow lookup can't take over a
// screen the player opened since.
let codeTicket = 0
async function findCode(code) {
  const ticket = ++codeTicket
  try {
    const { party } = await roomRequest({ action: 'party-code', code })
    if (ticket !== codeTicket) return { stale: true }
    if (!/^[a-f0-9]{32}$/.test(party)) throw new Error()
    return { party }
  } catch (e) {
    if (ticket !== codeTicket) return { stale: true }
    return {
      error: e.status ? e.message : 'Could not join the party. Check your connection and retry.',
      retry: e.status === 429 && Number.isFinite(e.retry) ? e.retry : 0,
    }
  }
}
// One digits-only box. The fourth digit looks the code up; a live code
// opens the usual Party invite screen.
function codeMenu(start = '', message = '', retry = 0) {
  codeTicket++
  panel(
    'joinCode',
    'Join with room code',
    '<p>Type the 4-digit room code shown in your friend’s lobby.</p>' +
      '<input id="codeEntry" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Room code" aria-describedby="codeNote" placeholder="0000">' +
      '<p id="codeNote" role="status" class="note"></p>' +
      option('codeRetry', 'Try again') +
      option('codeBack', 'Main menu'),
    resume,
  )
  const input = $('codeEntry'),
    note = $('codeNote'),
    again = $('codeRetry')
  $('codeBack').onclick = resume
  again.hidden = true
  let asked = '',
    timer
  // Too many tries: keep the code, offer Try again, and try
  // it again by itself when the minute is up.
  const wait = (seconds) => {
    let left = Math.max(1, Math.min(60, Math.ceil(seconds)))
    again.hidden = false
    const tick = () => {
      if (!input.isConnected) return clearInterval(timer)
      if (left <= 0) return retryNow()
      again.textContent = 'Try again · ' + left + ' s'
      left--
    }
    clearInterval(timer)
    tick()
    timer = setInterval(tick, 1000)
  }
  const retryNow = () => {
    asked = ''
    check()
  }
  again.onclick = retryNow
  const check = async () => {
    clearInterval(timer)
    again.hidden = true
    const code = (input.value = input.value.replace(/[^0-9]/g, '').slice(0, 4))
    input.setAttribute('aria-invalid', 'false')
    if (code.length < 4) {
      asked = ''
      note.textContent = ''
      return
    }
    if (code === asked) return
    asked = code
    note.textContent = 'Finding the party…'
    const found = await findCode(code)
    if (found.stale || !input.isConnected) return
    if (found.party) return codeInvite(found.party)
    // Retyping the same code asks again.
    asked = ''
    input.setAttribute('aria-invalid', 'true')
    note.textContent = found.error
    if (found.retry) wait(found.retry)
    input.select()
  }
  input.oninput = check
  input.value = start
  if (message) {
    note.textContent = message
    input.setAttribute('aria-invalid', 'true')
  }
  input.focus()
  if (message) input.select()
  if (retry) wait(retry)
}
addEventListener('pagehide', () => {
  stopAlerts()
  duet.leave()
  sim.room?.close()
  if (
    sim.party &&
    !sim.party.host &&
    sim.party.phase === 'game' &&
    !sim.over &&
    reserve(sim.party, roster, {
      k: sim.me.k,
      d: sim.me.d,
      prior: sim.me.results.slice(0, sim.round - 1),
      slot: sim.slot,
      ammo: sim.ammo,
      stock: sim.stock,
      reload: sim.reload,
    })
  )
    return
  sim.party?.close()
})
addEventListener('pageshow', (event) => {
  if (event.persisted && (sim.party || sim.room || sim.modal === 'duet' || sim.modal === 'return'))
    location.reload()
})
const invitation = query.get('party') || query.get('duel')
openLink(takeSeat(query.get('party')))
async function openLink(seat) {
  try {
    await roster.restore()
  } catch (error) {
    console.warn('Could not restore player', error)
  }
  if (sim.phase !== 'menu' || sim.modal || entering) return
  if (!invitation && query.has('code')) return codeLink(query.get('code'))
  if (!invitation) {
    const pair = query.get('duet')
    if (roster.hosted && /^[a-f0-9]{32}$/.test(pair)) return duet.invite(pair)
    if (query.has('sky')) return openStory('sky')
    const request = challenge(query)
    if (request) return openCircuit(request.stop, request.target, request.ghost)
    const run = query.get('gun')
    const chosen = arenas.findIndex((arena) => slug(arena) === query.get('map'))
    if (chosen >= 0) {
      S.map = chosen
      preview()
    }
    if (run === '10' || run === '20') {
      S.mode = run === '20' ? 2 : 1
    }
    if (chosen >= 0 || run === '10' || run === '20') {
      refresh()
      setup()
    }
    return
  }
  if (!/^[a-f0-9]{32}$/.test(invitation)) return
  if (!seat) return duelMenu(invitation, query.has('party'))
  rejoin(seat, roster, {
    panel,
    action,
    option,
    leave: exitRoom,
    postcards,
    join(value) {
      enableAudio()
      openParty(invitation, value)
    },
  })
}

// A code found its party: continue exactly as a ?party= link would. The
// address carries ?party= so a reload mid-match can return to the seat;
// leaving the party cleans it up again.
function codeInvite(party) {
  history.replaceState(null, '', location.pathname + '?party=' + party)
  duelMenu(party, true)
}
// A ?code= link resolves the code, then shows the Party invite screen
// exactly like a ?party= link.
async function codeLink(code) {
  history.replaceState(null, '', location.pathname)
  if (!roster.hosted || typeof code !== 'string' || !/^[0-9]{4}$/.test(code)) return
  panel('loading', 'Connecting', '<p id="codeFinding">Finding the party…</p>', resume)
  const found = await findCode(code)
  // Another screen replaced this one, perhaps another 'loading' panel.
  if (found.stale || !$('codeFinding')) return
  if (found.party) codeInvite(found.party)
  else codeMenu(code, found.error, found.retry)
}

// The world always moves in the same steps, so a match plays the same on any
// screen. Each frame then draws players between their last two steps.
const step = 1 / 120
let carry = 0
function moved({ p, yaw, pitch, rise, before }) {
  before.p.subVectors(p, before.p)
  before.yaw = yawDelta(before.yaw, yaw)
  before.pitch = pitch - before.pitch
  // The part of a stair the view has yet to climb. It moves with the height.
  before.rise = rise - before.rise
  // A respawn or a sharp turn is a cut. Don't draw the way there.
  if (before.p.lengthSq() > 1 || Math.abs(before.yaw) > 1) {
    before.p.set(0, 0, 0)
    before.yaw = before.pitch = before.rise = 0
  }
}
function drawBetween(behind) {
  for (const a of cast) {
    if (!a.before) continue
    const { current } = a.before
    current.p.copy(a.p)
    current.yaw = a.yaw
    current.pitch = a.pitch
    current.rise = a.rise
    a.p.addScaledVector(a.before.p, -behind)
    a.yaw -= a.before.yaw * behind
    a.pitch -= a.before.pitch * behind
    a.rise -= a.before.rise * behind
  }
  try {
    render()
  } finally {
    for (const a of cast) {
      if (!a.before) continue
      const { current } = a.before
      a.p.copy(current.p)
      a.yaw = current.yaw
      a.pitch = current.pitch
      a.rise = current.rise
    }
  }
}
let clock,
  soundPrompt = false
let frameFailures = 0
function frame(t) {
  try {
    tickFrame(t)
    frameFailures = 0
  } catch (error) {
    console.error(error)
    carry = 0
    last = t
    if (++frameFailures > 3) return
    if (frameFailures === 3) {
      // Leave the match now so controller polling survives a replacement dialog.
      repaint = false
      home()
      panel('error', 'Game interrupted', '<p>Close this message to return to the menu.</p>')
    }
    requestAnimationFrame(frame)
  }
}
function tickFrame(t) {
  if (renderer && displayRatio !== (devicePixelRatio || 1)) quality()
  const pending = fx.awaitingInput && !S.mute && S.vol > 0
  if (pending !== soundPrompt) {
    soundPrompt = pending
    $('soundTip').hidden = !soundPrompt
  }
  if (sim.modal === 'couch' && !entering) pollCouch()
  if (sim.couch && !paused() && !entering) {
    for (const seat of sim.couch) {
      const lost = !seat.pad.read()
      // Pause once. The others can play on without that controller.
      if (lost && !seat.lost && !paused()) pause()
      seat.lost = lost
    }
  } else
    controller.read(
      t,
      entering || recovery.open || sim.modal === 'couch'
        ? null
        : sim.modal || (sim.phase === 'menu' ? 'home' : ''),
    )
  if (sim.modal === 'calibrate') drawSticks()
  let delta = Math.max(0, (t - last) / 1000),
    dt = Math.min(0.09, delta)
  last = t
  if (sim.phase == 'menu') {
    if (sim.modal === 'journal' && !document.hidden) {
      book.draw(t)
    }
    if (!sim.modal && !entering && !document.hidden) welcome.draw(t)
    if (!sim.modal && !reduced.matches && t - lastMenu > 32) {
      menuTick(t)
      lastMenu = t
    }
  } else if (!sim.modal) {
    profile(delta)
    carry += dt
    while (carry >= step && !sim.modal) {
      for (const a of cast) {
        a.before ??= { p: vec(), current: { p: vec() } }
        a.before.p.copy(a.p)
        a.before.yaw = a.yaw
        a.before.pitch = a.pitch
        a.before.rise = a.rise
      }
      update(step)
      for (const a of cast) if (a.before) moved(a)
      carry -= step
    }
    drawBetween(1 - carry / step)
  } else if (sim.modal === 'puzzle' && !recovery.open) {
    if (sim.story?.inspect(dt) || repaint) paint(0)
  } else if (repaint && sim.focus?.anim && !recovery.open) paint(0)
  repaint = false
  if (sim.room && duelMatch) publishState()
  if (sim.party) sim.party.snapshot = null
  if (S.rate && !paused() && !partnerPause && !document.hidden && !recovery.open) {
    clock ??= pacer(renderer.getContext(), frame)
    clock.next(t, S.rate)
  } else {
    clock?.reset()
    requestAnimationFrame(frame)
  }
}
requestAnimationFrame(frame)
preview()
