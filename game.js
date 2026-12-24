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
import { pathDistance } from './grove.js'
import { atmosphere, breeze } from './terrain.js'
import { cuffs, reach, dial, canopy, damp } from './finish.js'
import { cinema, warmVolumes } from './cinema.js'
import { Room, roomRequest, seatWindow } from './link.js'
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
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  lerp = (x, y, k) => x + (y - x) * k,
  sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  rnd = Math.random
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
    const run = circuitRun ? Math.max(1, Math.round(-time * 100)) : 0
    if (run && me.k === stages.length) {
      const { record } = circuitRun.stop
      if (!S.records[record] || run < S.records[record]) S.records[record] = run
    }
    S.history.unshift({
      ...(run ? { run } : {}),
      when: Date.now(),
      map: mapID,
      race: gunGame,
      ...(gunGame && stages === race.marathon ? { stages: 20 } : {}),
      friends: !!(room || party),
      score: gunGame ? placement() : side[0],
      other: gunGame ? people.length : side[1],
      kills: me.k,
      deaths: me.d,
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
  $('camera').setAttribute('aria-pressed', String(!!S[story ? 'courierView' : 'shoulder']))
  html(
    'stats',
    '<span>Wins <strong>' +
      S.wins +
      '</strong></span><span>Kills <strong>' +
      S.kills +
      '</strong></span>',
  )
  html('sound', icon(S.mute || S.vol == 0 ? 'mute' : 'sound'))
  fx.volume(S.mute ? 0 : S.vol / 100, S.amb / 100, S.cues / 100, S.music / 100)
  $('sound').setAttribute('aria-pressed', String(!S.mute && S.vol > 0))
}
refresh()
let scene = new T.Scene(),
  cam = new T.PerspectiveCamera(76, 1, 0.045, 160),
  renderer,
  level,
  composer,
  movingShade,
  skipCinema = false,
  mapID = -1,
  blocks = [],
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
let stages = race.classic
// Players on this screen. The names below hold one of them at a time, so
// movement, aiming, the camera and the HUD work for each player in turn.
let couch = null,
  couchSeats = [],
  active = null
const local = (a) => (couch ? couch.some((seat) => seat.actor === a) : a === me)
const human = (a) => (party ? !a.bot : local(a))
function enter(seat) {
  if (seat === active) return
  active.state = {
    me, focus, slot, primary, owned, ammo, stock, perk, money, recoil, reload, disp, sprint, aim, hit,
    shieldHit, injury, delay, jumpT, watch, bonus, hintT, notice, noticeT, headshot, keys, fire, ads,
    joyX, joyY, spy, mouseKick, queued, lensWater, light: lamp.intensity,
  }
  ;({
    me, focus, slot, primary, owned, ammo, stock, perk, money, recoil, reload, disp, sprint, aim, hit,
    shieldHit, injury, delay, jumpT, watch, bonus, hintT, notice, noticeT, headshot, keys, fire, ads,
    joyX, joyY, spy, mouseKick, queued, lensWater, light: lamp.intensity,
  } = seat.state)
  active = seat
}
function eachPlayer(fn) {
  if (!couch) return fn()
  const back = active
  for (const seat of couch) {
    enter(seat)
    fn(seat)
  }
  enter(back)
}
// Run code written for the local player as whichever player on this screen it concerns.
function own(a, fn) {
  if (!couch) return a === me && fn()
  const seat = couch.find((seat) => seat.actor === a),
    back = active
  if (!seat) return
  enter(seat)
  fn(seat)
  enter(back)
}
const sticks = () => (couch ? active.pad : controller)
const stageFor = (a) => stages[Math.min(a.k, stages.length - 1)]
const utilities = [
  { name: 'Pulse', desc: 'Mark visible rivals for 6s', cost: 450, glyph: 'scope' },
  { name: 'Surge', desc: 'Full stamina for 7s', cost: 350, glyph: 'jump' },
  { name: 'Patch', desc: 'Restore up to 35 HP', cost: 600, glyph: 'plus' },
  { name: 'Refill', desc: 'Instantly fill the held item', cost: 400, glyph: 'reload' },
  { name: 'Slipstream', desc: 'Sprint 15% faster for 5s', cost: 500, glyph: 'jump' },
]
const lenses = [
  { name: 'Standard', cost: 0, desc: 'Dot · native zoom', glyph: 'dot' },
  { name: 'Halo', cost: 200, desc: 'Open ring · 1.4×', zoom: 1.4, glyph: 'halo' },
  { name: 'Prism', cost: 350, desc: 'Chevron · 2×', zoom: 2, glyph: 'chevron' },
  { name: 'Meridian', cost: 500, desc: 'Full scope · 3×', zoom: 3, glyph: 'cross' },
  { name: 'Horizon', cost: 700, desc: 'Full scope · 4.5×', zoom: 4.5, glyph: 'scope' },
  { name: 'Arc', cost: 300, desc: 'Split ring · 1.8×', zoom: 1.8, glyph: 'target' },
  { name: 'Beacon', cost: 400, desc: 'Ammo dial · 2.2×', zoom: 2.2, glyph: 'halo' },
]
const mods = [
  { name: 'Focus', cost: 400, desc: '31% less spread', glyph: 'scope' },
  { name: 'Quick swap', cost: 550, desc: '33% less reload time', glyph: 'reload' },
  { name: 'Reservist', cost: 300, desc: 'Two extra refills', glyph: 'layers' },
  { name: 'Stride', cost: 450, desc: '25% less sprint drain', glyph: 'jump' },
  { name: 'Spring', cost: 350, desc: 'Half jump cost', glyph: 'jump' },
  { name: 'Recovery', cost: 500, desc: 'Stamina returns 40% faster', glyph: 'plus' },
  { name: 'Glide', cost: 450, desc: 'Crouch moves 25% faster', glyph: 'duck' },
  { name: 'Snap', cost: 400, desc: '50% quicker zoom transition', glyph: 'camera' },
  { name: 'Switch', cost: 300, desc: 'Half switch time', glyph: 'swap' },
  { name: 'Shell', cost: 850, desc: '15% less damage taken', glyph: 'shield' },
  { name: 'Rally', cost: 900, desc: '+12 HP on elimination', glyph: 'plus' },
  { name: 'Balance', cost: 650, desc: '25% less view kick', glyph: 'target' },
]
const aisleNames = ['Primary', 'Sidearm', 'Utility', 'Optics', 'Upgrades']
function kit() {
  return {
    side: 1,
    utility: -1,
    lens: 0,
    lensOwned: [true],
    utilities: [],
    active: 0,
    used: false,
    burst: 0,
    charge: 0,
  }
}
function magnification() {
  return lenses[me.kit.lens].zoom || weapons[slot].zoom || (slot === 3 ? 3 : 1.7)
}
function supply(i) {
  return weapons[i].cap * (perk[2] ? 5 : 3)
}
function activate() {
  if (story) return
  const k = me.kit
  if (!me.hp || room || party || gunGame || phase !== 'active') return
  if (k.utility < 0) return say('CHOOSE A UTILITY IN SUPPLY')
  if (k.used && !roaming) return say('READY NEXT ROUND')
  if (k.utility === 2 && me.hp >= maxHP()) return say('FULL HEALTH')
  if (k.utility === 3) {
    if (!slot) return say('SWITCH ITEMS TO REFILL')
    if (ammo[slot] === weapons[slot].cap) return say('ALREADY FULL')
    reload = k.charge = k.burst = 0
    ammo[slot] = weapons[slot].cap
  }
  k.used = true
  k.active = [6, 7, 0, 0, 5][k.utility]
  if (k.utility === 1) {
    me.energy = 100
    me.tired = false
  }
  if (k.utility === 2) me.hp = Math.min(maxHP(), me.hp + 35)
  say(utilities[k.utility].name.toUpperCase() + ' ACTIVE')
  fx.utility(k.utility)
}
function requestAim(down, toggle = S.toggleAim) {
  if (story) {
    if (down && !paused()) story.guide()
    return
  }
  if (!me?.hp || !slot || phase !== 'active' || modal) return
  if (!down && toggle) return
  const next = toggle ? !ads : down
  if (ads !== next) fx.zoom(next)
  ads = next
  $('scope').classList.toggle('active', ads)
}

// A circuit run temporarily replaces the solo rules, never the profile.
let circuitRun = null,
  ghost = null
let couchRules = null
const soloRules = () => circuitRun?.stop ?? couchRules ?? S
function maxHP() {
  return room?.hp || party?.rules.health || soloRules().health || 100
}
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
  people = [],
  me,
  focus,
  streaks = [],
  feed = [],
  side = [0, 0],
  round,
  time,
  phase = 'menu',
  modal = '',
  money,
  owned,
  slot,
  primary,
  ammo,
  stock,
  perk,
  shopTime,
  bonus,
  winTimer,
  info,
  hintT,
  recoil,
  reload,
  disp,
  sprint,
  aim,
  hit,
  shieldHit,
  injury,
  delay,
  jumpT,
  watch,
  roaming = false,
  story = null,
  gunGame = false,
  raceStarts,
  scenic = false,
  headshot,
  over,
  notice,
  noticeT,
  lockTime = 0
let keys = {},
  fire = false,
  ads = false,
  joyX = 0,
  joyY = 0,
  mouseDrag = false,
  spy = false,
  mouseKick = 0,
  queued = false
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
    if (paused() || couch) return
    resetInput()
    if (disconnected && !room && !party) pause()
  },
  padPress,
)
function padPress(i, down) {
  // Map to the same actions as keyboard and touch. In the story, the
  // triggers become the lantern and Pip. Menu always pauses.
  if (i === 6) return requestAim(down, false)
  if (i === 4 || i === 5) {
    if (down && !scenic) cycle(i === 4 ? -1 : 1)
    return
  }
  const code =
    i === 0 && story?.cut
      ? 'KeyE'
      : i === 2 && story
        ? 'KeyE'
        : i === 3 && roaming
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
    c.updateProjectionMatrix()
  }
  if (renderer) quality()
  if (couch) splitScreen()
  if (modal === 'pause') $('viewAngle').querySelector('b').textContent = fieldAngle() + '°'
  if (modal === 'settings' || modal === 'lens') showFov()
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
function init() {
  if (!renderer) {
    renderer = new T.WebGLRenderer({
      canvas: view,
      antialias: !mobile && S.quality !== 1,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.autoClear = false
    renderer.shadowMap.enabled = true
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.type = mobile ? T.BasicShadowMap : T.PCFShadowMap
    scene.userData.onSkyReady = () => {
      if (level) {
        movingShade(people, sun, 0)
        composer.capture(mapID, people)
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
      if (phase !== 'menu' && me) {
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
  if (!story) for (let i = 0; i < 3; i++) loadModel(i)
  decals.count = 0
  // Include both teams in the loading pass, even if they spawn behind cover.
  for (let a of ghost ? [...people, ghost] : people) {
    if (a.proxy) {
      a.proxy.material.dispose()
      scene.remove(a.root)
    } else dispose(a.root)
    dispose(a.blob)
  }
  if (party?.players) {
    partyActors = party.players.map((entry, i) => newAgent(i, entry))
    // Network seats stay fixed. HUD, controls and camera expect the
    // local player first and allies on team zero.
    const self = partyActors[party.you]
    people = [self, ...partyActors.filter((a) => a !== self)]
  } else
    people = Array.from(
      { length: room || story?.duet?.link?.peer ? 2 : roaming ? 1 : soloRules().size * 2 },
      (_, i) => newAgent(room && i ? soloRules().size : i),
    )
  ghost = circuitRun?.ghost ? { ...newAgent(1), run: circuitRun.ghost, goal: vec() } : null
  // A room or circuit stop owns this arena. Only the menu changes the
  // player's saved selection, even when a result or setting is persisted.
  const arena = room?.map ?? party?.rules.map ?? story?.map ?? soloRules().map
  const rebuild = mapID !== arena || level.cheap !== (mobile || S.quality === 1)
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
    lensWater = 0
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
    blocks = level.blocks
  }
  // A replay can reuse the scenery. Its shaders must keep reading the
  // same uniforms. Set the lighting before queuing any shader links.
  const relight = !!level.light !== !!story
  if (relight) level.light = lamplight(level.root, !!story)
  if (rebuild || relight) composer.prepare(S.quality !== 1 && S.lens)
  if (rebuild) {
    composer.bake(blocks, arena, level.root)
    level.animate?.(weatherTime)
    mapID = arena
    navigation()
  }
  if (rebuild || relight) {
    movingShade(people, sun, 0)
    renderer.shadowMap.needsUpdate = true
    if (scene.userData.skyReady) composer.capture(arena, people)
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
  if (entering || phase !== 'menu') return
  // Combine small jobs, then return control before starting a heavier one.
  const start = performance.now()
  // Reading the first letter gives the courier's next destination a
  // few short slices to prepare its textures before departure.
  const daily = modal === 'circuit'
  const match = daily || modal === 'setup' || (!modal && !welcome.storyFirst)
  if (match && (daily || S.mode)) warmingVolumes ??= warmVolumes()
  let area = S.map
  if (modal === 'duet') area = skyMap
  else if (modal === 'journal' || (!modal && welcome.storyFirst)) area = book.map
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
    if (document.fullscreenElement) document.exitFullscreen()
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
  if (me?.kit) me.kit.burst = me.kit.charge = 0
  fire = ads = queued = mouseDrag = spy = false
  joyX = joyY = 0
  keys = {}
  jumpT = 0
}
function lock() {
  if (mobile || pointer() || (couch ? !couch[0].keyboard : controller.active)) return
  try {
    view.requestPointerLock()?.catch(() => {})
  } catch {}
}
function leave() {
  if (pointer()) document.exitPointerLock()
}
function paused() {
  return modal || phase == 'menu'
}
function resume() {
  stopAlerts()
  if (modal === 'journal') book.close()
  modal = ''
  $('home').inert = $('hud').inert = false
  $('dialog').hidden = true
  $('dialog').classList.remove('lens')
  if (party) party.snapshot = null
  if (room && duelMatch && me && phase != 'menu') room.state.waiting = false
  document.activeElement?.blur()
  if (phase === 'menu') {
    roster.settle()
    warmTrip()
  } else {
    last = renderTime = performance.now()
    lock()
    fx.air(true, mapID)
  }
}
function panel(id, title, body, back = resume) {
  welcome.close()
  if (modal === 'journal') book.close()
  if (modal !== id && !reduced.matches)
    $('panel').animate?.(
      [
        { opacity: 0.3, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 145, easing: 'ease-out' },
    )
  $('dialog').classList.toggle('lens', id === 'lens')
  $('home').inert = $('hud').inert = true
  modal = id
  if (modal === 'duet') warmTrip()
  if (party) party.snapshot = null
  if (room && duelMatch) room.state.waiting = true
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
}
const action = (id, txt) => '<button class="primary" id="' + id + '">' + txt + '</button>'
const option = (id, txt) => '<button class="opt" id="' + id + '">' + txt + '</button>'
// This is a local presentation mode in Free roam. It never changes a match
// or the camera preference stored for subsequent games.
function setScenic(active) {
  scenic = active
  $('hud').classList.toggle('scenic', active)
  if (active) {
    resetInput()
    aim = 0
    recoil = 0
  }
}
function photo() {
  if (!roaming || !scenic) return
  // Redraw the frozen frame immediately before reading the WebGL canvas.
  // Leaving preserveDrawingBuffer off avoids a copy on every gameplay frame.
  paint(0)
  const button = $('snapshot')
  button.disabled = true
  view.toBlob(
    (blob) => {
      if (!button.isConnected || modal !== 'pause') return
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
        maps[mapID],
        '<img id="print" alt="Captured scene"><a class="primary" id="downloadPhoto">Download JPEG</a>' +
          option('returnPhoto', 'Back to pause'),
        closePhoto,
      )
      $('print').src = url
      $('downloadPhoto').href = url
      $('downloadPhoto').download =
        'Crossfall-' + maps[mapID].replaceAll(' ', '-') + '-' + Date.now() + '.jpg'
      $('returnPhoto').onclick = closePhoto
    },
    'image/jpeg',
    0.97,
  )
  fx.menu('tap')
}
function pause() {
  if (phase == 'menu') return
  panel(
    'pause',
    'Paused',
    '<p>' +
      maps[mapID] +
      (roaming
        ? story
          ? ' · ' + story.title
          : ' · Free roam'
        : ' · ' +
          (gunGame
            ? (circuitRun ? 'Circuit' : 'Gun Game') +
              ' · ' +
              stages.length +
              ' · ' +
              (room ? '1v1' : people.length + ' players')
            : (room
                ? 'Friend duel'
                : party
                  ? 'Party elimination'
                  : S.size + 'v' + S.size + ' elimination') + ' · First to 4') +
          ' · ' +
          maxHP() +
          '% HP' +
          (room
            ? ''
            : party
              ? ' · Paused for everyone'
              : ' · ' + difficulties[soloRules().diff + 1][0] + ' bots')) +
      '</p>' +
      (roaming
        ? (scenic ? option('snapshot', 'Save photo <b>JPG</b>') : '') +
          option(
            'scenic',
            (scenic ? 'Exit photo mode' : 'Photo mode') +
              (controller.active ? ' <b>Y</b>' : mobile ? '' : ' <b>H</b>'),
          )
        : '') +
      option('viewAngle', 'Field of view <b>' + fieldAngle() + '°</b>') +
      option('keys', 'Controls') +
      option('set', 'Settings') +
      (party ? option('connections', party.host ? 'Party members' : 'Connection to host') : '') +
      (story?.duet?.link?.peer ? option('takePart', 'Leave duet & finish with Pip') : '') +
      option('leave', story ? 'Return to story' : party?.host ? 'Close party' : 'Leave match') +
      action('go', 'Resume'),
  )
  if (roaming) {
    $('scenic').onclick = () => {
      setScenic(!scenic)
      resume()
    }
    if (scenic) $('snapshot').onclick = photo
  }
  $('viewAngle').onclick = () => lens(pause)
  $('go').onclick = resume
  $('set').onclick = options
  $('keys').onclick = () => controls()
  if (party) $('connections').onclick = () => connections(party, { panel, action, option, back: pause })
  if ($('takePart'))
    $('takePart').onclick = () => {
      story.duet.link.close()
      resume()
    }
  $('leave').onclick = story
    ? () => {
        const sky = story.duet
        home()
        openStory(sky ? 'sky' : undefined)
      }
    : home
}
function home() {
  circuitRun = null
  if (couch) closeSplit()
  if (story) {
    story.close()
    story = null
    hand.visible = true
    $('hud').classList.remove('delivering')
    $('fire').setAttribute('aria-label', 'Fire')
    $('scope').setAttribute('aria-label', 'Aim')
  }
  if (room || party) disconnect()
  phase = 'menu'
  resume()
  leave()
  fx.air(false)
  resetInput()
  $('hud').hidden = true
  $('home').hidden = false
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
    ) + '</div>'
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
  if (modal === 'setup') warmTrip()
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
  if (phase == 'menu') resume()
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
  if (story)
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
      ...(story
        ? [
            ['Shine or interact', 'RT or X'],
            ['Call Pip', 'LT'],
            ['Skip a scene', 'A'],
            ['Photo mode', 'Y'],
          ]
        : [
            ['Fire / hold to zoom', 'RT / LT'],
            ['Switch / spectate', 'LB / RB'],
            ['Reload / ' + (roaming ? 'photo mode' : 'last item'), 'X / Y'],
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
        : story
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
  if (modal === 'lens' || modal === 'settings') showFov()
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
      (phase === 'menu' ? '' : option('liveFov', 'Preview in game')) +
      '<h3>Camera</h3>' +
      opts(story ? 'courierView' : 'shoulder', [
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
    fx.test(room?.map ?? party?.rules.map ?? soloRules().map)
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
    circuitRun = { stop, target, ghost }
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
  if (entering || phase !== 'menu') return
  story = delivery({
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
roster.canSwitch = () => phase === 'menu' && !modal && !room && !party && !entering
roster.dismiss = () => {
  if (
    phase === 'menu' &&
    ['name', 'saves', 'history', 'confirm', 'journal', 'passkeys', 'circuit'].includes(modal)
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
  if (story) return
  if (gunGame) return say('GUN GAME · AUTOMATIC LOADOUTS')
  if (room || party) {
    say((party ? 'PARTY' : 'DUEL') + ' · MATCHED LOADOUTS')
    return
  }
  if (!me?.hp || phase != 'active') return
  const atStart = roaming || (atBase() && shopTime > 0)
  if (!Number.isInteger(tab)) tab = 0
  if (!atStart && modal !== 'shop') tab = 4
  const k = me.kit,
    current = [primary, k.side, k.utility, k.lens, -1][tab]
  const collection = [weapons, weapons, utilities, lenses, mods][tab]
  const bag = [owned, owned, k.utilities, k.lensOwned, perk][tab]
  const list = collection
    .map((item, i) => ({ ...item, i }))
    .filter((w) => tab > 1 || (w.i > 0 && !!w.side === !!tab))
  const active = (w) => current === w.i || (tab === 4 && bag[w.i])
  const purchasable = (w) =>
    !active(w) && (atStart || tab > 2) && (roaming || bag[w.i] || money >= w.cost)
  const title = roaming ? 'Free roam' : '$' + money
  const message = roaming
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
            : 'At base · ' + Math.ceil(shopTime) + 's left to buy. Keep gear all match.'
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
              : roaming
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
      weapons[primary].name +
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
      if (!roaming && !bag[w.i]) money -= w.cost
      bag[w.i] = 1
      if (tab === 0) primary = w.i
      if (tab === 1) k.side = w.i
      if (tab < 2) equip(w.i)
      if (tab === 2) {
        k.utility = w.i
        k.active = 0
      }
      if (tab === 3) k.lens = w.i
      if (tab === 4 && w.i === 2) stock = stock.map((v, i) => v + weapons[i].cap * 2)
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
function atBase() {
  return room && !room.host ? me.p.z < -18 : me.p.z > 18
}
$('buyHint').onclick = shop
function doReload() {
  if (story) return
  let w = weapons[slot]
  if (reload > 0 || !slot || !stock[slot] || ammo[slot] >= w.cap || !me.hp) return
  me.kit.charge = me.kit.burst = 0
  reload = reloadDuration(w)
  me.duration = reload
  fx.click(1)
}
function reloadDuration(w) {
  return (w.duration || (w.side ? 1.22 : 1.67)) * (perk[1] ? 0.67 : 1)
}
function equip(i) {
  if (gunGame || !me.hp || phase !== 'active' || slot === i) return
  loadModel(i)
  me.pulse = 0
  me.kit.previous = slot
  me.kit.charge = me.kit.burst = 0
  me.draw = perk[8] ? 0.095 : 0.19
  slot = i
  reload = 0
  delay = perk[8] ? 0.085 : 0.17
  ads = spy = false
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
  if (story) return
  if (!me.hp) {
    watch += n
    return
  }
  const w = [0, me.kit.side, primary]
  equip(w[(w.indexOf(slot) + n + 3) % 3])
}
function changeView() {
  const key = story ? 'courierView' : 'shoulder'
  S[key] = Number(!S[key])
  save()
  refresh()
  fx.menu('tap')
  if (!story) say(S.shoulder ? 'SHOULDER VIEW' : 'FIRST PERSON')
}
$('camera').onclick = changeView
function lookBy(dx, dy, stick = false, rate) {
  if (phase != 'active' || modal || !me.hp || story?.cut) return
  story?.releaseLook()
  const speed = rate ?? (stick ? sticks().speed : (mobile ? 0.0047 : 0.00215) * S.sens * 0.01)
  if (stick && S.padFlip) dy = -dy
  const k = speed * lerp(1, S.zoom * 0.01, aim) * (spy ? 0.32 : 1)
  me.lookLift = clamp(me.lookLift + dy * 0.00014, -0.029, 0.029)
  me.yaw -= dx * k
  me.pitch = clamp(me.pitch - dy * k, -1.37, 1.37)
  mouseKick = clamp(mouseKick + dx * 0.00018, -0.046, 0.046)
}
addEventListener('keydown', (e) => {
  if (recovery.open) return
  let k = e.code
  if (k === 'KeyH' && (e.metaKey || e.ctrlKey || e.altKey)) return
  if (
    (!paused() || modal === 'lens' || modal === 'settings') &&
    (k === 'BracketLeft' || k === 'BracketRight') &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey
  ) {
    e.preventDefault()
    setFov(fieldAngle() + (k === 'BracketLeft' ? -1 : 1))
    return
  }
  if (modal) {
    if (
      modal === 'puzzle' &&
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
      (k === 'Escape' || (k === 'KeyP' && modal === 'pause') || (k === 'KeyB' && modal === 'shop'))
    )
      $('back').click()
    if (k == 'Enter' && modal == 'name' && e.target === $('call')) {
      e.preventDefault()
      $('go').click()
    }
    return
  }
  if (
    phase === 'menu' &&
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
    phase === 'menu' &&
    !entering &&
    !$('quit').hidden &&
    !document.fullscreenElement
  )
    $('quit').click()
  if (paused()) return
  if (['Enter', 'Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault()
  if (!me.hp && (k === 'ArrowLeft' || k === 'ArrowRight')) e.preventDefault()
  keys[k] = true
  if (!e.repeat) pressKey(k)
})
function pressKey(k) {
  if (k == 'Escape' || k == 'KeyP') {
    pause()
    return
  }
  if (story?.cut) {
    if (k === 'KeyE' || k === 'Enter') queued = true
    return
  }
  if (k === 'KeyH' && roaming) {
    setScenic(!scenic)
    return
  }
  if (scenic && k !== 'Space') return
  if (!me.hp && (k === 'ArrowLeft' || k === 'ArrowRight')) {
    watch += k === 'ArrowLeft' ? -1 : 1
    return
  }
  if (k == 'KeyV' && !couch) changeView()
  if (story) {
    if (k === 'KeyE' || k === 'Enter') fire = queued = true
    if (k === 'KeyQ' || k === 'Tab') story.guide()
    if (k === 'Space') jumpT = 0.16
    return
  }
  if (k == 'Tab') score()
  if (k == 'KeyB' && !couch) shop()
  if (k == 'KeyR') doReload()
  if (k == 'Enter') fire = queued = true
  if (k == 'KeyQ') requestAim(true)
  if ((k === 'Digit4' || k === 'Numpad4') && !couch) activate()
  if (k === 'KeyX')
    equip(
      [0, me.kit.side, primary].includes(me.kit.previous)
        ? me.kit.previous
        : slot === primary
          ? me.kit.side
          : primary,
    )
  if (k == 'KeyE' && !gunGame && atBase() && me.hp) {
    stock = weapons.map((w, i) => supply(i))
    say('Resupplied')
    fx.click()
  }
  if (k == 'Space') jumpT = 0.16
  if (k == 'KeyZ' && me.hp) spy = true
  if (k.startsWith('Digit') && /[123]/.test(k)) equip([0, me.kit.side, primary][+k.at(-1) - 1])
}
function releaseKey(code) {
  if (code == 'Tab') $('score').hidden = true
  if (code == 'KeyZ') spy = false
  if (code == 'Enter' || (story && code === 'KeyE')) fire = false
  if (code == 'KeyQ') requestAim(false)
}
addEventListener('keyup', (e) => {
  keys[e.code] = false
  releaseKey(e.code)
})
addEventListener('blur', () => {
  if (!paused()) {
    if (room || party) resetInput()
    else pause()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) fx.score()
  if (document.hidden && !paused()) pause()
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
  if (!me.hp) {
    watch++
    return
  }
  if (scenic) {
    mouseDrag = true
    return
  }
  if (e.button == 0) fire = queued = true
  if (e.button == 2) requestAim(true)
  mouseDrag = true
}
addEventListener('mouseup', (e) => {
  if (e.button == 0) fire = false
  if (e.button == 2) requestAim(false)
  mouseDrag = !!(e.buttons & 3)
})
addEventListener('mousemove', (e) => {
  if (!mobile && (pointer() || mouseDrag) && (!pointer() || performance.now() - lockTime > 80))
    lookBy(e.movementX, e.movementY)
})
addEventListener('wheel', (e) => {
  if (!paused() && !scenic) cycle(e.deltaY > 0 ? 1 : -1)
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
  joyX = x / n
  joyY = -y / n
  $('nub').style.transform = 'translate(' + joyX * 76 + '%,' + -joyY * 76 + '%)'
}
pad('stick', stick, stick, () => {
  joyX = joyY = 0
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
  if (!me.hp) watch++
})
drag(
  'fire',
  () => {
    fire = queued = true
  },
  () => (fire = false),
)
pad(
  'scope',
  () => requestAim(true),
  null,
  () => requestAim(false),
)
pad('utility', activate)
pad('leap', () => (jumpT = 0.16))
pad('duck', () => {
  $('duck').classList.toggle('active', (keys.KeyC = !keys.KeyC))
})
pad('reload', doReload)
pad('swap', () => cycle(me.hp ? -1 : 1))
let grid
function overlap(b, x, z, r) {
  return x > b.min.x - r && z > b.min.z - r && x < b.max.x + r && z < b.max.z + r
}
const stepHeight = 0.265
// A metre of stairs can include three separate treads. Check the same
// step clearance as move() at quarter-metre intervals along the climb.
function connected(a, b) {
  if (a.y > b.y) return connected(b, a)
  if (a.y === b.y)
    return !blocks.some(
      (q) =>
        q.min.y < a.y + 1.8 &&
        q.max.y > a.y + 0.001 &&
        overlap(q, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.32),
    )
  if (b.y - a.y > 4 * stepHeight) return false
  let y = a.y
  for (let t = 0.25; t < 1; t += 0.25) {
    const x = lerp(a.x, b.x, t),
      z = lerp(a.z, b.z, t)
    let floor = 0
    for (const q of blocks)
      if (q.min.y < y + 1.78 && q.max.y > floor && overlap(q, x, z, 0.31)) floor = q.max.y
    if (Math.abs(floor - y) > stepHeight) return false
    y = floor
  }
  return Math.abs(b.y - y) <= stepHeight
}
// Shortcuts between route nodes need support underfoot, even when
// a destination is clearly visible across a gap in a balcony.
function walkable(a, b, downhill = false) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 5))
  let y = a.y
  for (let i = 1; i <= n; i++) {
    const x = lerp(a.x, b.x, i / n),
      z = lerp(a.z, b.z, i / n)
    let floor = 0
    for (const q of blocks) {
      if (q.min.y < y + 1.77 && q.max.y > floor && overlap(q, x, z, 0.31)) floor = q.max.y
    }
    if (floor - y > stepHeight || (downhill ? b.y - floor : y - floor) > stepHeight) return false
    y = floor
  }
  return Math.abs(b.y - y) <= stepHeight
}
// Beside a stair, the closest cell can be a tread above the player's
// knees. Start the bird's path at a cell the courier can actually enter.
function postPath(p, x, z, y) {
  const start = nearest(p.x, p.z, p.y)
  if (walkable(p, start)) return route(p, x, z, y)
  let best = Infinity,
    from
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) {
      const n = nearest(p.x + dx, p.z + dz, p.y)
      const d = p.distanceToSquared(n)
      if (d < best && walkable(p, n)) {
        from = n
        best = d
      }
    }
  return from ? route(from, x, z, y).concat(from) : route(p, x, z, y)
}
function navigation() {
  grid = []
  for (let z = -27; z <= 27; z++)
    for (let x = -20; x <= 20; x++) {
      // The floor and a walkway above it can both be reachable.
      const local = blocks.filter((b) => overlap(b, x, z, 0.38))
      const surfaces = new Set([0])
      for (const b of local) if (overlap(b, x, z, 0.31)) surfaces.add(b.max.y)
      const cell = []
      for (const y of surfaces) {
        if (
          local.some((b) => b.min.y < y + 1.81 && b.max.y > y + 0.001 && (!y || overlap(b, x, z, 0.31)))
        )
          continue
        const node = { x, y, z, edges: [] }
        for (const index of [grid.length - 1, grid.length - 41]) {
          for (const other of grid[index] || []) {
            if (Math.abs(other.x - x) > 1 || !connected(node, other)) continue
            node.edges.push(other)
            other.edges.push(node)
          }
        }
        cell.push(node)
      }
      grid.push(cell)
    }
  // Discard isolated roofs and the tops of props. All spawns share a floor.
  const start = grid[(24 + 27) * 41 + 20].find((n) => n.y === 0)
  const reachable = new Set([start])
  for (const node of reachable) for (const n of node.edges) reachable.add(n)
  for (let i = 0; i < grid.length; i++) grid[i] = grid[i].filter((n) => reachable.has(n))
}
function nearest(x, z, y) {
  const cell = grid[Math.round(clamp(z, -27, 27) + 27) * 41 + Math.round(clamp(x, -20, 20) + 20)]
  for (const n of cell) if (Math.abs(n.y - y) < 0.8) return n
  let best = Infinity,
    g
  for (const group of grid)
    for (const n of group) {
      let v = (n.x - x) ** 2 + (n.z - z) ** 2 + (n.y - y) ** 2
      if (v < best) {
        g = n
        best = v
      }
    }
  return g
}
function route(p, x, z, y = 0) {
  let first = nearest(p.x, p.z, p.y),
    end = nearest(x, z, y),
    q = [first],
    path = []
  first.prev = null
  first.tag = q
  for (let i = 0; i < q.length; i++) {
    let cur = q[i]
    if (cur == end) {
      while (cur.prev) {
        path.push(cur)
        cur = cur.prev
      }
      break
    }
    for (let b of cur.edges)
      if (b.tag !== q) {
        q.push(b)
        b.prev = cur
        b.tag = q
      }
  }
  return path
}
// Classify the trail and carpet on contact. Keep the same surface on
// the wire so both clients can use their own interpolated positions.
function tread({ p, surface }) {
  if (mapID === 10 && p.y < 0.14 && Math.abs(p.x) < 5 && Math.abs(p.z) < 11) return 'wet'
  if (mapID === 9 && surface === 'stone' && p.y < 0.1 && Math.max(Math.abs(p.x), Math.abs(p.z)) > 10.26)
    return 'carpet'
  return surface === 'grass' && pathDistance(p.x, p.z) < 1.2 ? 'dirt' : surface
}
function land(a, speed) {
  if (speed <= 3.8) return
  if (a.anim) {
    a.anim.heelRate -= Math.min(3.3, speed * 0.41)
    a.anim.plant = 'both'
  }
  // Start a new support phase on contact, even after a standing jump.
  a.walk = (Math.round(a.walk / PI) % 2) * PI
  if (((room || story?.duet?.link?.peer) && a === me) || (party && (a === me || (party.host && a.bot))))
    a.impact = { at: round2(time), y: round2(a.p.y), speed: round2(speed), surface: a.surface }
  footSound(a, 0, speed)
}
const gravity = 18
function move(a, dt, x, z) {
  const p = a.p,
    startY = p.y,
    stepping = a.ground > -1 && a.surface !== 'air',
    r = 0.31
  for (let axis of ['x', 'z']) {
    let v = axis == 'x' ? x : z
    if (!v) continue
    p[axis] += v * dt
    for (let b of blocks)
      if (overlap(b, p.x, p.z, r) && b.min.y < p.y + 1.77 && b.max.y > p.y + 0.001) {
        if (b.max.y - p.y < stepHeight && a.vy <= 0) {
          p.y = b.max.y
          continue
        }
        p[axis] = v > 0 ? b.min[axis] - r : b.max[axis] + r
      }
  }
  let old = p.y
  // Integrate the arc over the whole step. Using only the final
  // velocity made the same jump higher at a faster frame rate.
  p.y += (a.vy - 0.5 * gravity * dt) * dt
  a.vy -= gravity * dt
  let floor = 0,
    center = 0,
    ahead = 0,
    surface = 'stone'
  const lead = Math.min(0.06, 0.26 / Math.max(1, Math.hypot(x, z)))
  for (let b of blocks)
    if (overlap(b, p.x, p.z, r - 0.00001)) {
      if (b.max.y <= old + 0.002 && b.max.y > ahead && overlap(b, p.x + x * lead, p.z + z * lead, 0))
        ahead = b.max.y
      if (b.max.y <= old + 0.002 && b.max.y > center && overlap(b, p.x, p.z, 0)) center = b.max.y
      if (b.max.y <= old + 0.002 && b.max.y > floor) {
        floor = b.max.y
        surface = b.surface
      }
      if (old + 1.78 <= b.min.y && p.y + 1.78 > b.min.y) {
        p.y = b.min.y - 1.78
        a.vy = 0
      }
    }
  if (p.y <= floor + 0.001) {
    a.surface = floor === 0 && mapID === 2 ? 'grass' : floor === 0 && mapID === 3 ? 'wet' : surface
    p.y = floor
    if (!stepping) land(a, -a.vy)
    a.ground = 0.115
    a.vy = 0
  } else {
    a.ground -= dt
    // Gravity skips a tread or two on a fast descent. Keep the visible
    // stride going while there is still a stair below us.
    if (!stepping || a.vy > 0 || p.y - floor > 0.46) a.surface = 'air'
  }
  // Follow the center of a stair instead of the leading edge of the
  // collider. Keep the simulation eye and jump window at the physical height.
  let target = 0
  // A descending jump can also settle a step above last frame's feet.
  // Absorb that lift with the same spring, independent of refresh rate.
  if (a.surface !== 'air' && (stepping || old > startY)) {
    a.rise += p.y - startY
    target = p.y - floor
    if (floor - center < 0.27 && Math.abs(center - ahead) < 0.27) target = p.y - lerp(center, ahead, 0.5)
  }
  if (a.rise || a.riseRate || target) {
    spring(a, 'rise', 'riseRate', target, 29, dt)
    if (Math.abs(a.rise) < 0.00001 && Math.abs(a.riseRate) < 0.001) a.rise = a.riseRate = 0
  }
}
function eye(a) {
  return vec(a.p.x, a.p.y + 1.62 - a.low * 0.54, a.p.z)
}
// One bounded draw for surface marks. Keep the material and buffers alive
// across rounds so the material can compile during loading.
const decals = new T.InstancedMesh(
  new T.CircleGeometry(0.039, 9),
  new T.MeshBasicMaterial({ color: 0x211e1b, transparent: true, opacity: 0.84, depthWrite: false }),
  84,
)
const mark = new T.Object3D()
let nextMark = 0
decals.frustumCulled = false
decals.count = 0
scene.add(decals)
const ray = new T.Ray(),
  point = vec(),
  clearance = new T.Box3()
function wall(start, dir, d = 95, margin = 0) {
  ray.set(start, dir)
  for (const b of blocks) {
    const bounds = margin ? clearance.copy(b).expandByScalar(margin) : b
    if (margin && bounds.containsPoint(start)) return 0
    if (ray.intersectBox(bounds, point)) d = Math.min(d, start.distanceTo(point))
  }
  if (dir.y < 0) d = Math.min(d, (margin - start.y) / dir.y)
  return d
}
// The overlay has no depth buffer. Ask the arena whether a wall covers a point.
// The margin keeps a mark on the near face of a wall in view.
function inView(p) {
  const v = p.clone().sub(cam.position),
    d = v.length()
  return wall(cam.position, v.divideScalar(d), d) > d - 0.05
}
function canSee(a, b) {
  let p = eye(a),
    v = eye(b).sub(p)
  v.y -= 0.18
  let d = v.length()
  return wall(p, v.normalize(), d) >= d - 0.01
}
function newAgent(i, entry) {
  const team = entry
    ? gunGame
      ? i === party.you
        ? 0
        : i + 1
      : +(entry.team !== party.players[party.you].team)
    : gunGame && !room
      ? i
      : +(i >= soloRules().size)
  const model = story
    ? { ...courier(scene, i ? story.duet.link.peer.look : S), blob: footShadow(scene) }
    : soldier(scene, team, entry || (i ? room?.peer : S))
  return {
    ...model,
    team,
    seat: i,
    bot: entry?.bot,
    laneIndex: entry?.lane,
    name: entry
      ? entry.name
      : couch?.[i]
        ? couch[i].name
        : i
        ? [
            '',
            'Mako',
            'Echo',
            'Grit',
            'Flint',
            'Kite',
            'Rook',
            'Blitz',
            'Vega',
            'Atlas',
            'Haze',
            'Pike',
          ][i]
        : S.name,
    k: 0,
    d: 0,
    p: vec(),
  }
}
let entering = false
function start(event, explore = false) {
  if (entering) return
  if (!couch && phones) {
    // Another kind of match has started, so let the phones go.
    closePhones()
    couchSeats = couchSeats.filter((seat) => !seat.phone)
  }
  welcome.close()
  welcome.preview(!!story)
  enableAudio()
  const destination = story?.map ?? soloRules().map
  if (room || party || (mapID === destination && level?.cheap === (mobile || S.quality === 1)))
    return enterMatch(explore)
  entering = true
  $('entry').classList.toggle('onRoute', !!story)
  $('entryMark').innerHTML = story ? engraving(story.duet ? 7 : story.chapter) : ''
  $('entry').querySelector('small').textContent = story
    ? story.duet
      ? 'Sky Mail   /   Saffron'
      : '0' + (story.chapter + 1) + '  /  ' + stops[story.chapter].place
    : circuitRun
      ? 'Daily Circuit · ' + (circuitRun.stop.mode === 2 ? 'Marathon' : 'Classic')
      : 'Loading arena'
  $('entryName').textContent = story?.title ?? maps[destination]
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
  setScenic(false)
  roaming = explore
  const mode = circuitRun
    ? circuitRun.stop.mode
    : room
      ? room.marathon
        ? 2
        : +room.gunGame
      : (party?.rules.mode ?? S.mode)
  gunGame = !roaming && !!mode
  stages = race.course(mode)
  if (circuitRun) {
    circuitRun.best = S.records[circuitRun.stop.record]
    circuitRun.path = recorder()
  }
  try {
    init()
  } catch (e) {
    console.error(e)
    panel(
      'error',
      'WebGL unavailable',
      '<p>Open Crossfall in a current browser with hardware acceleration enabled.</p>',
      home,
    )
    return
  }
  // Bake the close-up shading before play. A first promotion would
  // otherwise spend an entire frame constructing a new model.
  if (gunGame) stages.forEach(loadModel)
  raceStarts = gunGame ? race.starts(grid) : null
  me = people[0]
  side = [0, 0]
  if (couch) {
    couch.forEach((seat, i) => {
      seat.actor = people[i]
      seat.state = { me: people[i], light: lamp.intensity, lensWater: 0, keys: {} }
    })
    active = couch[0]
  }
  eachPlayer(outfit)
  round = 0
  if (party?.returning) {
    const { k, d, prior } = party.returning.progress
    me.k = k
    me.d = d
    me.results = prior.slice()
    round = prior.length
    for (const result of prior) if (result.team >= 0) side[result.team]++
  }
  $('home').hidden = true
  $('hud').hidden = false
  $('touch').hidden = !mobile
  $('hud').classList.toggle('mobile', mobile)
  $('hud').classList.toggle('racing', gunGame)
  $('hud').classList.toggle('marathon', gunGame && stages === race.marathon)
  const goal = circuitRun && (circuitRun.target || circuitRun.best)
  $('pace').hidden = !circuitRun
  if (circuitRun)
    $('pace').textContent = goal
      ? (circuitRun.target ? 'Beat ' : 'Best ') + stopwatch(goal)
      : 'Daily Circuit'
  $('hud').classList.toggle('delivering', !!story)
  if (couch) openSplit()
  hand.visible = !story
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
  me.results = []
  money = roaming ? 9999 : 800
  owned = weapons.map((w) => +!w.cost)
  me.kit = kit()
  primary = 2
  perk = mods.map(() => 0)
}
function nextRound() {
  phase = 'active'
  round++
  if (!gunGame || round === 1) time = gunGame ? 0 : 90
  shopTime = gunGame ? 0 : 10
  over = false
  nextMark = decals.count = 0
  streaks = []
  feed = []
  info = ''
  eachPlayer(() => {
    focus = me
    watch = 0
    bonus = ''
    hintT = noticeT = 0
    resetLoadout()
  })
  people.forEach(spawn)
  if (ghost) spawn(ghost, 1)
  if (room) prepareDuel()
  if (party) prepareParty()
  if (story) {
    $('fire').setAttribute('aria-label', 'Shine lantern')
    $('scope').setAttribute('aria-label', 'Call your guide')
    story.open({ scene, weaponScene, level, me, releaseMesh })
    if (people[1]) prepareDuet(story.duet.link, people[1])
  } else if (!gunGame || round === 1) fx.round()
}
function resetLoadout() {
  shieldHit = hit = injury = reload = delay = recoil = disp = aim = sprint = jumpT = mouseKick = 0
  me.kit ??= kit()
  // Turning a phone while waiting to respawn must not swing the new view.
  if (active?.phone) active.phone.fresh = true
  Object.assign(me.kit, { active: 0, used: false, burst: 0, charge: 0, previous: me.kit.side })
  slot = gunGame ? stageFor(me) : primary
  ammo = weapons.map((w) => w.cap)
  stock = ammo.map((c, i) => supply(i))
  ads = fire = spy = queued = false
  $('scope').classList.remove('active')
  ;(couch ? active.hud.glass : $('glass')).hidden = true
}
function spawn(a, i) {
  const flip = round % 2 ? 1 : -1
  let j = a.laneIndex ?? i % soloRules().size,
    s = a.team ? -1 : 1
  Object.assign(a, {
    hp: maxHP(),
    shield: 0,
    returnIn: 0,
    low: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    yaw: a.team ? PI : 0,
    pitch: 0,
    ground: 0.1,
    surface: mapID === 2 ? 'grass' : mapID === 3 ? 'wet' : 'stone',
    walk: -0.18 * PI,
    stride: 1.17,
    draw: 0.21,
    anim: null,
    rise: 0,
    riseRate: 0,
    impact: null,
    lookLift: 0,
    speed: 0,
    energy: 100,
    tired: false,
    wait: 0.37 + rnd() * 0.54,
    target: null,
    think: 0,
    nav: 0,
    burst: 0,
    dying: 0,
    alert: 0,
    pulse: 0,
    strafe: rnd() > 0.5 ? 1 : -1,
    roam: 0,
    opening: true,
    route: [],
    lane: [1, -14, 13, -1, 8, -9][j] * s * flip,
  })
  if (gunGame && !room && (!party || party.host)) {
    race.place(a, people, raceStarts, canSee, rnd)
    // A sightline over a crate need not be a clear path. Prefer an open
    // first few steps, with a view back towards the centre of the map.
    if (human(a)) {
      const start = eye(a),
        knee = vec(a.p.x, 0.65, a.p.z),
        center = a.yaw
      let best = -Infinity
      for (let i = 0; i < 16; i++) {
        const turn = (i * PI) / 8,
          yaw = center + turn,
          direction = vec(-sin(yaw), 0, -cos(yaw))
        const view = wall(start, direction, 16)
        const run = wall(knee, direction, 8, 0.31)
        const score = 2 * run + view * 0.4 + 3 * cos(turn)
        if (score > best) {
          a.yaw = yaw
          best = score
        }
      }
    }
    a.opening = false
    a.shield = 1.25
  } else if (roaming && mapID === 10) {
    a.p.set(0, 0, 10.67)
    a.pitch = 0.116
  } else a.p.set([0, -10, 12, -3, 4, -6][j] * s, 0, (j == 0 ? 24.5 : 24.04 + rnd() * 0.52) * s)
  if (party) {
    a.goal = a.p.clone()
    a.materialUnderfoot = a.surface
    a.arriving = !party.host
    a.lastFrom = -1
    a.lastHead = false
    a.remoteItem = gunGame ? stageFor(a) : 2
  }
  a.root.visible = a.blob.visible = a != me
}
function racePoint(a, b) {
  if (room) {
    duelRoundEnd = a === me ? 0 : 1
    phase = 'round'
    winTimer = 1.15
  } else if (!party || party.host) b.returnIn = 1.85
  if (a.k === stages.length) {
    eachPlayer(() => (hintT = noticeT = 0))
    phase = 'round'
    over = true
    winTimer = 2.5
    info =
      (a === me && !couch ? 'VICTORY' : a.name + ' WINS') +
      '<small>GUN GAME · ' +
      stages.length +
      ' STAGES</small>'
    if (a === people[0]) S.wins++
    fx.round(local(a) ? 0 : 1, true)
    own(people[0], () => save(true))
    return
  }
  if (room) {
    const next = stageFor(a)
    hintT = noticeT = 0
    info =
      (a === me ? 'STAGE ' + (a.k + 1) : a.name + ' ADVANCES') +
      '<small>' +
      weapons[next].name.toUpperCase() +
      ' · ' +
      me.k +
      ' — ' +
      people[1].k +
      '</small>'
    if (a === me) fx.promote(me.k, stages.length)
    else fx.tone(247, 0.26)
    return
  }
  if (stageFor(a) === 0) a.pulse = 0
  own(a, () => {
    slot = stageFor(me)
    me.kit.charge = me.kit.burst = 0
    ads = spy = false
    reload = aim = 0
    me.draw = delay = 0.25
    $('scope').classList.remove('active')
    bonus =
      'STAGE ' +
      (me.k + 1) +
      ' · ' +
      weapons[slot].name.toUpperCase() +
      '<small>' +
      (!slot
        ? 'FINAL · ONE TAG'
        : me.k === stages.length - 1
          ? 'FINAL STAGE'
          : (headshot ? 'HEADSHOT · ' : '+1 · ') + (b?.name || 'STAGE CLEAR')) +
      '</small>'
    fx.promote(me.k, stages.length)
  })
  if (!local(a)) {
    a.target = null
    a.think = 0
    a.wait = 0.35
    a.nav = 0
    a.burst = 0
    if (a.k === stages.length - 1) {
      eachPlayer(() => say(a.name.toUpperCase() + ' · FINAL STAGE'))
      fx.tone(247, 0.2, 0.086)
      fx.tone(196, 0.25, 0.086, 0.13)
    }
  }
}
function raceUpdate(dt) {
  for (const [i, a] of people.entries()) {
    if (a.hp || (a.returnIn -= dt) > 0) continue
    spawn(a, i)
    own(a, () => {
      resetLoadout()
      hintT = noticeT = 0
      fx.tone(494, 0.17, 0.1)
    })
  }
}
// A friend's run on the same course. It can't be hit, block the way or be heard.
function haunt(dt) {
  const at = ghost.run.at(-time)
  ghost.hp = at ? 100 : 0
  if (!at) return
  ghost.goal.set(at.x, at.y, at.z)
  ghost.yaw = at.yaw
  ghost.speed = at.speed
  if (ghost.p.distanceTo(ghost.goal) > 3) {
    ghost.p.copy(ghost.goal)
    ghost.anim = null
  }
  movePeer(ghost, dt, true)
}
function elapsed() {
  const seconds = Math.floor(-time)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
function placement() {
  let place = 1
  for (const a of people) if (race.compare(a, me) < 0) place++
  return place
}
function listName(a) {
  return party && a.bot ? a.name + ' <span class="computer">AI</span>' : a.name
}
function standings() {
  const sorted = [...(party ? partyActors : people)].sort(race.compare)
  let rank = 1
  const rows = sorted
    .map((a, i) => {
      if (i && race.compare(a, sorted[i - 1])) rank = i + 1
      const stage = a.k === stages.length ? 'Winner' : weapons[stageFor(a)].name
      return (
        '<tr class="' +
        (a === me ? 'mine' : '') +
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
    (stages === race.marathon ? ' · 20' : '') +
    '</strong><small>' +
    maps[mapID] +
    ' · ' +
    elapsed() +
    '</small></div><table><thead><tr><th>#</th><th>Player</th><th>Equipment</th><th>K</th><th>D</th></tr></thead><tbody>' +
    rows +
    '</tbody></table></div>'
  )
}
function score() {
  if (gunGame) {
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
      side[j] +
      '</th><th>K</th><th>D</th><th>HP</th></tr>'
    for (let a of people.filter((a) => a.team == j).sort((a, b) => b.k - a.k))
      out +=
        '<tr style="opacity:' +
        (a.hp ? 1 : 0.55) +
        '"><td>' +
        (a == me ? '<b>' + a.name + '</b>' : listName(a)) +
        '</td><td>' +
        a.k +
        '</td><td>' +
        a.d +
        '</td><td>' +
        (a.hp || '—') +
        '</td></tr>'
    out += '</table>'
  }
  html('score', out + '</div>')
  $('score').hidden = false
}
function finish(j) {
  if (gunGame) {
    if (j < 0 || phase !== 'active') return
    const winner = people[j],
      out = people[1 - j]
    // A guest can receive the next point before the last health update.
    if (out.hp) damage(winner, out, out.hp)
    racePoint(winner, out)
    return
  }
  if (room || party) duelRoundEnd = j
  phase = 'round'
  me.results ??= []
  me.results.push({ team: j, seconds: Math.max(0, Math.round(90 - time)) })
  winTimer = 3.8
  if (j >= 0) side[j]++
  let reward = (j == 0 ? 650 : 300) + (me.hp ? 200 : 0)
  money += reward
  over = side.includes(4)
  info =
    (j < 0 ? 'DRAW' : j ? 'ROUND LOST' : 'ROUND WON') +
    '<small>+$' +
    reward +
    (me.hp ? ' · SURVIVAL BONUS INCLUDED' : '') +
    '</small>'
  if (room || party || couch)
    info =
      (j < 0 ? 'DRAW' : j ? 'ROUND LOST' : 'ROUND WON') +
      '<small>' +
      side[0] +
      ' — ' +
      side[1] +
      '</small>'
  fx.round(j, over)
  if (over && side[0] == 4) S.wins++
  save(over)
}
function end() {
  const title = gunGame
    ? me.k === stages.length
      ? 'Victory'
      : 'Place ' + placement() + ' / ' + people.length
    : side[0] > side[1]
      ? 'Victory'
      : 'Defeat'
  panel(
    'end',
    title,
    (circuitRun ? finishSlip(circuitRun, S.history[0]) : '') +
      (gunGame
        ? standings()
        : '<div class="recap"><div class="duelScore"><strong class="blue">' +
          side[0] +
          '</strong><div><small>' +
          maps[mapID] +
          '</small><br>' +
          round +
          ' rounds</div><strong class="red">' +
          side[1] +
          '</strong></div><div class="ribbon">' +
          (me.results || [])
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
          me.k +
          ' kills</span><span>' +
          me.d +
          ' deaths</span><span>' +
          Math.round(me.results.reduce((n, r) => n + r.seconds, 0) / round) +
          's avg. round</span></div></div>') +
      (room || party
        ? ''
        : circuitRun
          ? option('toTour', 'All stops')
          : option('nextArena', 'Next map <b>' + maps[(S.map + 1) % maps.length] + '</b>')) +
      option('exit', 'Main menu') +
      action('go', party ? 'Back to party' : circuitRun ? 'Retry course' : 'Rematch'),
    home,
  )
  // Winning a course gives it a time, and this run becomes the friend's ghost.
  const won = circuitRun && S.history[0].score === 1
  const reply =
    won && !document.documentElement.hasAttribute('data-local')
      ? courseLink(location.href, circuitRun.stop, S.history[0].run, circuitRun.path.text)
      : ''
  if (reply) {
    $('toTour').insertAdjacentHTML(
      'beforebegin',
      option('sendReply', circuitRun.target ? 'Reply with your ghost' : 'Send your ghost') +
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
  card.onclick = () => matchCard(S, S.history[0], postcards[mapID], card)
  $('go').onclick = start
  $('exit').onclick = home
  if (room) rematch()
  else if (party) {
    party.finish()
    $('go').onclick = returnToParty
  } else if (circuitRun) {
    $('toTour').onclick = () => {
      const { stop, target, ghost } = circuitRun
      home()
      openCircuit(stop, target, ghost)
    }
  } else
    $('nextArena').onclick = () => {
      S.map = (S.map + 1) % maps.length
      if (couchRules) couchRules.map = S.map
      save()
      refresh()
      preview()
      start()
    }
}
function say(t) {
  notice = t
  noticeT = 1.3
}
const exitTime = 0.55
function hitFeedback(a, b, head) {
  b.alert = 0.16
  own(b, (seat) => {
    seat?.phone?.buzz(70)
    injury = 1
    fx.hurt()
    me.from = a.p.clone()
  })
  own(a, () => {
    shieldHit = 0
    hit = 0.16
    headshot = head
    fx.hit(!b.hp)
  })
}
function knockout(a, b, head) {
  b.dying = exitTime
  feed.unshift({ a, b, head, t: 4.5 })
  feed.length = Math.min(4, feed.length)
  own(a, () => {
    let prize = head ? 650 : 500
    if (!gunGame) money += prize
    if (perk[10] && me.hp) me.hp = Math.min(maxHP(), me.hp + 12)
    bonus =
      (head ? 'HEADSHOT' : 'ELIMINATION') +
      (room || party || gunGame || couch ? '' : '   +$' + prize) +
      '<small>' +
      b.name +
      '</small>'
    hintT = 1.65
  })
  own(b, () => {
    if (gunGame) hintT = noticeT = 0
    me.killer = a.name
    fire = ads = spy = false
    reload = 0
    watch = 0
  })
}
function damage(a, b, d, head = false) {
  if (!b.hp || phase != 'active' || b.shield > 0) return
  if (b === me && perk[9]) d = Math.ceil(d * 0.85)
  b.hp = Math.max(0, b.hp - d)
  if (party) {
    b.lastFrom = a.seat
    b.lastHead = head
  }
  hitFeedback(a, b, head)
  if (b.hp == 0) {
    a.k++
    b.d++
    knockout(a, b, head)
    if (a === people[0]) {
      S.kills++
      save()
    }
    if (gunGame && !room) racePoint(a, b)
  }
}
function trace(p, v, d, c) {
  streaks.push({ p: p.clone(), end: p.clone().addScaledVector(v, d), c, t: 0.105 })
}
function pointsFor(item, zone) {
  return gunGame && !item ? maxHP() : Math.round(weapons[item].power * [0.71, 1, 1.8][zone])
}
function shoot() {
  if (reload || delay > 0 || spy || !me.hp) return
  let w = weapons[slot]
  if (slot && !ammo[slot]) {
    doReload()
    return
  }
  if (slot) ammo[slot]--
  me.shield = 0
  const k = me.kit
  if (w.burst && !k.burst) k.burst = Math.min(w.burst, ammo[slot] + 1)
  delay += k.burst && !--k.burst ? w.pause : w.rate
  me.pulse = 1
  fx.shot(slot)
  active?.phone?.buzz(14)
  let spread =
    (0.004 + disp * 0.019 + me.speed * 0.0017) *
    (me.low > 0.5 ? 0.69 : 1) *
    (1 - 0.82 * aim) *
    (perk[0] ? 0.69 : 1)
  let p = eye(me),
    v = vec(0, 0, -1).applyEuler(new T.Euler(me.pitch + recoil, me.yaw, 0, 'YXZ'))
  v.add(vec(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(spread)).normalize()
  let best = wall(p, v, slot ? 88 : 2.25),
    target = null,
    where
  for (let b of people)
    if (b.hp && b.team !== me.team) {
      let q = b.p.clone().sub(p),
        t = q.dot(v)
      if (t < 0 || t > best + 0.06) continue
      let pos = p.clone().addScaledVector(v, t),
        y = pos.y - b.p.y,
        xz = Math.hypot(pos.x - b.p.x, pos.z - b.p.z)
      let r = (slot ? 0.37 : 0.7) + (mobile && !sticks().active && S.assist ? 0.115 : 0)
      if (y < 0 || y > 1.88 - b.low * 0.54 || xz > r) continue
      best = t
      target = b
      where = y > 1.48 - b.low * 0.54 ? 2 : y < 0.82 - b.low * 0.26 ? 0 : 1
    }
  if (room) shots++
  if (party) me.actions++
  if (target) {
    // Show contact with the protection we can see. Only the normal
    // damage feedback (from the host in a party) can award a hit.
    if (target.shield > 0) {
      if (shieldHit <= 0) fx.deflect()
      shieldHit = 0.2
      hit = 0
    }
    const points = pointsFor(slot, where)
    if (room) {
      dealt += points
      critical = where == 2
    }
    if (party && !party.host) {
      // Keep a short tail so a lost datagram cannot eat a score.
      party.hits.push([me.actions, target.seat, target.d, slot, where, round2(time)])
      if (party.hits.length > 10) party.hits.shift()
    } else if (!room || room.host) damage(me, target, points, where == 2)
  }
  if (w.cap && !target && best < 87) {
    mark.position.copy(p).addScaledVector(v, best - 0.012)
    mark.lookAt(p)
    mark.updateMatrix()
    decals.setMatrixAt(nextMark, mark.matrix)
    decals.instanceMatrix.needsUpdate = true
    const capacity = decals.instanceMatrix.count
    nextMark = (nextMark + 1) % capacity
    decals.count = Math.min(decals.count + 1, capacity)
  }
  if (w.cap) trace(p, v, best, target ? '#ff8245' : '#ffe2ab')
  if (gunGame && weapons[slot] !== w) return
  recoil += slot
    ? (perk[11] ? 0.75 : 1) * (0.018 + (slot == 3 ? 0.033 : 0)) * (1 - 0.53 * aim) * (1 - 0.28 * me.low)
    : 0.025
  disp = Math.min(1, disp + 0.29)
}
// One half turn per footfall. Keep the fractional distance across simulation
// ticks so animation, sound and view motion cannot drift apart.
function footfall(a, distance, dt) {
  if (!distance || a.surface === 'air') return 0
  // Take shorter steps on stairs, easing through the approach and exit.
  const length = Math.abs(a.rise) > 0.028 || Math.abs(a.riseRate) > 0.6 ? 0.84 : 1.17
  const stride = (length + 0.18 * clamp(a.speed - 4.02, 0, 2.43)) * (1 - 0.34 * a.low)
  a.stride = lerp(a.stride, stride, 1 - Math.exp(-dt * 17))
  const before = Math.floor(a.walk / PI)
  a.walk += (distance * PI) / a.stride
  const beat = Math.floor(a.walk / PI)
  if (beat === before) return 0
  const foot = beat % 2 ? 1 : -1
  if (a.anim) a.anim.plant = foot
  return foot
}
function player(dt) {
  let a = me
  if (!a.hp) return
  const k = a.kit
  k.active = Math.max(0, k.active - dt)
  if (story?.cut) {
    a.speed = a.vx = a.vz = jumpT = 0
    move(a, dt, 0, 0)
    story.update(dt, false, queued)
    queued = false
    return
  }
  const pads = sticks(),
    pad = pads.active
  const duck = keys.KeyC || pads.crouch
  let x = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joyX + (pad ? pads.move.x : 0),
    z = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + joyY - (pad ? pads.move.y : 0),
    n = Math.hypot(x, z)
  if (n > 1) {
    x /= n
    z /= n
  }
  if (pad && (pads.look.x || pads.look.y))
    lookBy(pads.look.x * dt, pads.look.y * dt * 0.7, true)
  const swing = pads.swing?.()
  if (swing) {
    lookBy(swing.x, swing.y, false, 1)
    if (swing.level) me.pitch = 0
  }
  if (keys.ArrowRight || keys.ArrowLeft) lookBy((keys.ArrowRight ? 1 : -1) * dt * 850, 0)
  if (keys.ArrowDown || keys.ArrowUp) lookBy(0, (keys.ArrowDown ? 1 : -1) * dt * 620)
  let run =
    n > 0.1 &&
    (keys.ShiftLeft || keys.ShiftRight || joyY > 0.87 || pads.sprint) &&
    !a.tired &&
    !ads &&
    !fire &&
    !reload &&
    !spy &&
    (!mobile || !duck)
  let fast = run
  a.low = lerp(a.low, duck && !run ? 1 : 0, 1 - Math.exp(-dt * 15.0))
  aim = lerp(aim, (ads && slot && !reload) || spy ? 1 : 0, 1 - Math.exp(-dt * (perk[7] ? 29.2 : 18.51)))
  sprint = lerp(sprint, fast ? 1 : 0, 1 - Math.exp(-dt * 12.73))
  let speed =
    (fast ? 6.45 : 4.02) * (1 - a.low * (perk[6] ? 0.35 : 0.48)) * (1 - 0.4 * aim) * (slot ? 1 : 1.08)
  if (fast && k.active && k.utility === 4 && a.ground > 0) speed *= 1.15
  let vx = (x * cos(a.yaw) - z * sin(a.yaw)) * speed,
    vz = (-z * cos(a.yaw) - x * sin(a.yaw)) * speed
  // Integrate the ease toward the desired velocity, matching the old
  // 60 Hz stopping distance at any cadence. Use the mean for movement
  // and keep the end velocity for the next tick.
  const response = (a.ground > 0 ? 29.52 : 6.36) * dt
  const blend = -Math.expm1(-response)
  const moveX = lerp(vx, a.vx, blend / response)
  const moveZ = lerp(vz, a.vz, blend / response)
  a.vx = lerp(a.vx, vx, blend)
  a.vz = lerp(a.vz, vz, blend)
  a.energy = clamp(a.energy + (fast ? (perk[3] ? -12.75 : -17) : perk[5] ? 26.6 : 19) * dt, 0, 100)
  if (k.active && k.utility === 1) a.energy = 100
  if (a.energy <= 0) a.tired = true
  if (a.energy > 24) a.tired = false
  if (jumpT > 0 && a.ground > 0) {
    a.vy = Math.sqrt(2 * gravity * (a.energy < 20 ? 0.494 : 1.318))
    a.energy = Math.max(0, a.energy - (perk[4] ? 10 : 20))
    a.ground = -1
    jumpT = 0
    fx.takeoff(tread(a))
  }
  jumpT -= dt
  // Ladder climbing, with an automatic step onto the roof
  if (roaming || gunGame) stock[slot] = supply(slot)
  let s = Math.sign(a.p.z),
    roof = a.p.x * s > 0 ? 7.5 : 5.7
  if (
    Math.abs(Math.abs(a.p.x) - 18) < 0.69 &&
    Math.abs(Math.abs(a.p.z) - 16.94) < 0.42 &&
    vz * s < -0.45 &&
    a.p.y < roof &&
    blocks.some((b) => b.max.y === roof && overlap(b, a.p.x, 16.05 * s, 0))
  ) {
    a.vy = 4.5
    if (a.p.y + dt * 4.5 >= roof) {
      a.p.y = roof
      a.p.z = 16.05 * s
      a.vy = 0
    }
  }
  let oldX = a.p.x,
    oldZ = a.p.z
  move(a, dt, moveX, moveZ)
  a.speed = Math.min(7, Math.hypot(a.p.x - oldX, a.p.z - oldZ) / dt)
  const foot = footfall(a, a.speed * dt, dt)
  if (foot) fx.step((fast ? 0.99 : 0.72) * (1 - 0.56 * a.low) * (story ? 0.59 : 1), 0, tread(a), foot)
  if (story) {
    story.update(dt, !scenic && fire, !scenic && queued)
    queued = false
    return
  }
  if (mobile && !pad && S.assist && (fire || ads)) {
    let v = vec(0, 0, -1).applyEuler(new T.Euler(a.pitch, a.yaw, 0, 'YXZ')),
      max = 0.989,
      t
    for (let b of people)
      if (b.team && b.hp && !b.shield) {
        let q = eye(b).sub(eye(a))
        q.y -= 0.36
        q.normalize()
        if (q.dot(v) > max && canSee(a, b)) {
          t = q
          max = q.dot(v)
        }
      }
    if (t) {
      let k = 1 - Math.exp(-dt * 6.07),
        angle = Math.atan2(-t.x, -t.z) - a.yaw
      a.yaw += Math.atan2(sin(angle), cos(angle)) * k
      a.pitch = lerp(a.pitch, Math.asin(t.y), k)
    }
  }
  if (reload > 0) {
    const before = reload
    reload = Math.max(0, reload - dt)
    if (before > me.duration * 0.36 && reload <= me.duration * 0.36) fx.click(0)
    if (before > me.duration * 0.12 && reload <= me.duration * 0.12) fx.click(2)
    if (!reload) {
      let n = Math.min(weapons[slot].cap - ammo[slot], stock[slot])
      ammo[slot] += n
      stock[slot] -= n
    }
  }
  if (spy) k.charge = k.burst = 0
  if (k.charge > 0) {
    k.charge -= dt
    if (k.charge <= 0) {
      delay = k.charge
      k.charge = 0
      shoot()
    }
  } else if (fire || queued || k.burst) {
    if (weapons[slot].wind && !reload && delay <= 0 && !spy && ammo[slot]) {
      k.charge = weapons[slot].wind + delay
      fx.charge()
    } else shoot()
  }
  queued = false
}
function soundPan(offset, distance) {
  const yaw = focus === me ? me.yaw : (focus.anim?.yaw ?? focus.yaw)
  return distance ? (offset.x * cos(yaw) - offset.z * sin(yaw)) / distance : 0
}
// The observed teammate gets the same left/right cadence as the player.
// Other steps and landings share distance, panning and wall muffling.
function footSound(a, foot, speed = 0) {
  const material = tread(a)
  if (a === focus) {
    if (speed) fx.land(material, speed, story ? 0.66 : 1)
    else fx.step(0.72, 0, material, foot)
    return
  }
  const offset = a.p.clone().sub(focus.p)
  const distance = offset.length(),
    reach = room || party ? 16 : 12
  if (distance >= reach) return
  const level = (room || party ? 0.68 : 0.58) * (1 - distance / reach)
  const pan = soundPan(offset, distance),
    blocked = !canSee(focus, a)
  if (speed) fx.land(material, speed, level, pan, blocked)
  else fx.step(level * (1 - 0.55 * a.low), pan, material, 0, blocked)
}
function bot(a, dt) {
  a.think -= dt
  a.wait = Math.max(0, a.wait) - dt
  a.nav -= dt
  a.roam -= dt
  // Scale both teams. A fixed-strength allied squad could clear Rookie
  // rounds by itself and would rarely survive the Elite opening.
  let p = a.p,
    dir = a.team ? 1 : -1,
    skill = party?.rules.diff ?? (a.team ? soloRules().diff : 1 + (S.diff - 1) * 0.68),
    pace = 1 + (skill - 1) * 0.14,
    item = gunGame ? stageFor(a) : 2,
    close = item === 0
  if (a.think <= 0 || (!a.target?.hp && a.target)) {
    a.think = (0.095 + rnd() * 0.1) / pace
    let old = a.target,
      best = close ? 5 : 55
    a.target = null
    for (let b of people)
      if (b.team != a.team && b.hp && !b.shield) {
        let d = b.p.distanceTo(p)
        // Experienced bots stay with a visible opponent unless someone gets closer.
        if (b === old && skill > 1) d *= 1 - (skill - 1) * 0.14
        if (
          d < best &&
          !(human(b) && Math.abs(b.p.z) > 18 && time > 86) &&
          canSee(a, b)
        ) {
          best = d
          a.target = b
        }
      }
    if (a.target && old != a.target) {
      // Give players time to surprise a bot approaching from behind.
      const to = a.target.p
      const turn = Math.atan2(p.x - to.x, p.z - to.z) - a.yaw
      const surprise = Math.max(0, -cos(turn)) * (0.3 / pace)
      a.wait = Math.max(a.wait, 0.66 + rnd() * 0.45 - skill * 0.14 + surprise)
      if (!gunGame) a.burst = 0
    }
  }
  let x = 0,
    z = 0,
    b = a.target
  if (b) {
    let v = b.p.clone().sub(p),
      d = v.length()
    v.normalize()
    a.yaw = Math.atan2(-v.x, -v.z)
    a.pitch = Math.atan2(b.p.y - p.y, d)
    if (a.roam < 0) {
      a.roam = (0.56 + rnd() * 1.1) / pace
      a.strafe *= -1
    }
    const push = close ? 5.7 : d > 18 ? 1.65 : d < 3 ? -1 : 0.14
    const step = close ? 0 : a.strafe * 1.42 * pace
    x = v.x * push + v.z * step
    z = v.z * push - v.x * step
    if (a.wait <= 0 && (!close || d <= 2.2) && canSee(a, b)) {
      const w = weapons[item]
      a.shield = 0
      a.pulse = 1
      if (party) a.actions++
      a.burst++
      if (!gunGame) a.wait += a.burst % 4 ? 0.123 : (0.69 + rnd() * 0.49) / pace
      else if (w.cap && a.burst === w.cap) {
        a.burst = 0
        a.wait += w.duration || (w.side ? 1.22 : 1.67)
      } else if (w.burst && a.burst % w.burst === 0) a.wait += w.pause
      else if (!w.burst && w.rate < 0.13 && a.burst % 5 === 0) a.wait += (0.57 + rnd() * 0.41) / pace
      else a.wait += w.rate + (w.wind || 0)
      let source = eye(a)
      source.y -= 0.22
      let target = eye(b)
      target.y -= 0.38
      let chance =
        (0.31 + skill * 0.099) *
        clamp(1.24 - d * 0.027, 0.35, 1) *
        (human(b) ? 0.78 : 1)
      let good = close || rnd() < chance
      if (!good) target.add(vec((rnd() - 0.5) * 3, (rnd() - 0.45) * 2.4, (rnd() - 0.5) * 3))
      let delta = target.sub(source),
        length = delta.length()
      delta.normalize()
      let dist = wall(source, delta, length + 2)
      if (!close) trace(source, delta, Math.min(length, dist), '#ffd78a')
      if (good && dist >= length - 0.02)
        damage(
          a,
          b,
          gunGame ? (close ? maxHP() : w.power) : human(b) ? 14 + skill * 2 : 19,
        )
      let offset = source.clone().sub(focus.p),
        r = offset.length(),
        pan = soundPan(offset, r)
      fx.shot(item, (canSee(focus, a) ? 0.51 : 0.29) / (1 + r * 0.12), pan)
    }
  } else {
    if (a.opening && (p.z * dir > -2 || time < 80)) a.opening = false
    if (a.nav <= 0 || !a.route.length) {
      a.nav = (0.57 + rnd() * 0.53) / pace
      if (a.opening) a.route = route(p, a.lane, dir * 3)
      else {
        let other = people
          .filter((t) => t.team != a.team && t.hp)
          .sort((q, w) => q.p.distanceToSquared(p) - w.p.distanceToSquared(p))[0]
        if (other) a.route = route(p, other.p.x, other.p.z, other.p.y)
      }
    }
    while (a.route.length && Math.hypot(a.route.at(-1).x - p.x, a.route.at(-1).z - p.z) < 0.22)
      a.route.pop()
    if (a.route.length) {
      let n = a.route.at(-1),
        d = Math.hypot(n.x - p.x, n.z - p.z),
        speed = close ? 5.65 : 3.22 + (a.lane + 14) * 0.032 + (skill - 1) * 0.14
      x = ((n.x - p.x) * speed) / d
      z = ((n.z - p.z) * speed) / d
      a.yaw = Math.atan2(-x, -z)
      a.pitch = 0
    }
  }
  if (time > 89.25) {
    x = z = 0
  }
  for (let f of people)
    if (f !== a && f.hp && Math.abs(f.p.y - p.y) < 1.5) {
      let dx = p.x - f.p.x,
        dz = p.z - f.p.z,
        d = Math.hypot(dx, dz)
      if (d < 0.88 && d > 0.01) {
        x += (dx * (0.88 - d) * 5) / d
        z += (dz * (0.88 - d) * 5) / d
      }
    }
  const lastX = p.x,
    lastZ = p.z
  move(a, dt, x, z)
  a.speed = Math.hypot(p.x - lastX, p.z - lastZ) / dt
  const foot = footfall(a, a.speed * dt, dt)
  if (foot) footSound(a, foot)
}
// Exact critically damped spring, invariant across 30, 60 and 120 Hz.
function spring(m, name, rate, target, w, dt) {
  const x = m[name] - target,
    c = m[rate] + w * x,
    f = Math.exp(-w * dt)
  m[name] = target + (x + c * dt) * f
  m[rate] = (m[rate] - w * c * dt) * f
}
function hasEdge(a) {
  if (couch && a !== me && local(a)) return couch.find((seat) => seat.actor === a).state.slot === 0
  return a === me
    ? slot === 0
    : room
      ? room.peer?.slot === 0
      : party && !a.bot
        ? a.remoteItem === 0
        : gunGame && stageFor(a) === 0
}
// What fades after a shot, a hit or a notice.
function recover(dt) {
  hit -= dt
  shieldHit -= dt
  injury = Math.max(0, injury - dt * 1.9)
  // Keep the remainder of the current tick across consecutive actions.
  delay = Math.max(0, delay) - dt
  noticeT -= dt
  hintT -= dt
  recoil *= Math.exp(-dt * 12)
  disp = Math.max(0, disp - dt * 1.82)
  mouseKick *= Math.exp(-dt * 9)
}
function update(dt) {
  if (party && waitingForParty()) return
  for (let a of people) {
    if (a.shield > 0 && (!party || !countdown)) a.shield = Math.max(0, a.shield - dt)
    a.draw = Math.max(0, a.draw - dt)
    a.lookLift *= Math.exp(-dt * 12)
    a.alert = Math.max(0, a.alert - dt)
    a.pulse = Math.max(0, a.pulse - dt * (hasEdge(a) ? 2.5 : 9))
    a.dying = Math.max(0, a.dying - dt)
  }
  eachPlayer(() => recover(dt))
  streaks = streaks.filter((s) => (s.t -= dt) > 0)
  feed = feed.filter((f) => (f.t -= dt) > 0)
  if (room) {
    updateDuel(dt)
    return
  }
  if (party && !partyTick(dt)) return
  if (phase == 'round') {
    winTimer -= dt
    if (winTimer <= 0) {
      if (over) end()
      else nextRound()
    }
    return
  }
  time -= dt
  if (circuitRun) {
    circuitRun.path.add(-time, me)
    if (ghost) haunt(dt)
  }
  if (gunGame) raceUpdate(dt)
  else if (!roaming) shopTime -= dt
  eachPlayer(() => player(dt))
  if (story) {
    const friend = people[1],
      link = story.duet?.link
    if (friend?.hp) {
      if (link?.peer) movePeer(friend, dt, link.direct)
      else friend.hp = 0
    }
    return
  }
  for (let a of people) if (!human(a) && a.hp && phase === 'active') bot(a, dt)
  if (gunGame) return
  let blue = people.filter((a) => a.hp && !a.team),
    red = people.filter((a) => a.hp && a.team)
  if (!roaming && (!blue.length || !red.length || time <= 0)) {
    const vitality = (team) => team.reduce((hp, p) => hp + p.hp, 0)
    const margin = blue.length - red.length || vitality(blue) - vitality(red)
    finish(margin === 0 ? -1 : margin > 0 ? 0 : 1)
  }
  eachPlayer(() => spectate(blue))
}
function spectate(blue) {
  if (!me.hp && blue.length) {
    // Keep the same teammate when another player drops out of the roster.
    const at = Math.max(0, blue.indexOf(focus))
    focus = blue[(((at + watch) % blue.length) + blue.length) % blue.length]
    watch = 0
  }
}
// A glancing ray can first hit very near the player, snapping the
// camera forward in one frame. Anticipate these corners by measuring
// clearance along the arm. The exact ray still limits motion.
function shoulderSpace(origin, axis, distance, margin) {
  // Extra width on a wide monitor needs horizontal clearance. Using the
  // diagonal vertically can engulf the starting point under a low roof.
  const padding = vec(margin, Math.min(margin, 0.125), margin)
  let free = distance * 1.4,
    safe = distance
  const span = free + padding.length()
  ray.set(origin, axis)
  for (const b of blocks) {
    if (b.distanceToPoint(origin) > span) continue
    clearance.copy(b).expandByVector(padding)
    if (clearance.containsPoint(origin)) return { free: 0, safe: 0 }
    if (ray.intersectBox(clearance, point)) free = Math.min(free, origin.distanceTo(point))
    let gap = Infinity
    for (let t = 0.26; t < safe; t += 0.12) {
      const next = clearance.distanceToPoint(point.copy(origin).addScaledVector(axis, t))
      // The distance to a box cannot decrease again after its minimum.
      if (next >= gap) break
      gap = next
      safe = Math.min(safe, t + 2.28 * gap)
    }
  }
  if (axis.y < 0) free = Math.min(free, (padding.y - origin.y) / axis.y)
  return { free, safe }
}
function shoulderView(actor, strength, narrow, dt) {
  const rig = actor.anim
  if (scenic || spy || !actor.hp || (!strength && !rig.arm)) {
    rig.arm = rig.stow = 0
    return false
  }
  const origin = cam.position.clone()
  const forward = cam.getWorldDirection(vec())
  let reach = wall(origin, forward, 60)
  const pitch = actor === me ? actor.pitch : rig.pitch
  const down = T.MathUtils.smoothstep(-pitch, 0.24, 1.18)
  const up = T.MathUtils.smoothstep(pitch, 0.54, 1.33)
  const hinge = vec(
    (story ? 0.95 : 0.51) * Math.sqrt(narrow) + 0.62 * down + 0.2 * up + 0.06 * rig.low,
    (story ? 0.41 : 0.18) + 0.21 * (1 - narrow) + 0.16 * down + 0.21 * up + 0.1 * rig.low,
    (story ? 2.51 : 1.38) - 0.56 * down - 0.42 * up,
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
  const threshold = distance * (story ? 0.57 + 0.1 * (1 - narrow) : 0.77)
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
  for (const target of people) {
    if (!target.hp || target.team === actor.team) continue
    const delta = target.p.clone().sub(origin)
    const d = forward.dot(delta) + forward.y * (1.15 - target.low * 0.35)
    if (d <= 0 || d >= reach) continue
    const hit = origin.clone().addScaledVector(forward, d).sub(target.p)
    if (hit.y > 0 && hit.y < 1.88 && Math.hypot(hit.x, hit.z) < 0.4) reach = d
  }
  cam.position.copy(origin).addScaledVector(hinge, limit)
  // The player needs exact crosshair convergence. A spectator has no
  // reticle, so keep the shot steady as passing posts cross the sightline.
  cam.lookAt(origin.addScaledVector(forward, story ? 5.5 : actor === me ? Math.max(1, reach) : 12))
  // Leave room for the helmet at the edge of a narrow screen. Lower
  // the foreground hands through the swap, never while fully zoomed.
  rig.stow = reduced.matches
    ? 0
    : clamp((rig.stow || 0) + dt * (goal > threshold && clear ? 8 : -7), 0, 1)
  return limit > threshold && clear
}
// Anticipate cover over the last part of a stride. Keep the elbows
// behind a low rail and let the arms hang close at a full-height wall.
function coverPose(a, m, dt) {
  const smooth = T.MathUtils.smoothstep
  const c = cos(m.yaw),
    s = sin(m.yaw)
  const sighted = human(a) || room || a.target
  const origin = eye(a)
  origin.y -= a.rise
  let rail = 0,
    high = 0,
    side = 0
  for (const { min, max } of blocks) {
    const top = max.y - origin.y
    if (min.y > origin.y + 0.53 || top < -0.68) continue
    const dx = a.p.x - clamp(a.p.x, min.x, max.x)
    if (Math.abs(dx) > 1.23) continue
    const dz = a.p.z - clamp(a.p.z, min.z, max.z)
    if (Math.abs(dz) > 1.23) continue
    const gap = Math.hypot(dx, dz)
    if (!gap) continue
    const ahead = (dx * s + dz * c) / gap
    if (ahead < -0.52) continue
    const facing = smooth(ahead, -0.12, 0.82)
    const away =
      ((dx * c - dz * s) / gap) *
      smooth(ahead, -0.52, 0) *
      (1 - smooth(gap, 0.32, 0.58)) *
      smooth(top, -0.64, -0.32)
    if (Math.abs(away) > Math.abs(side)) side = away
    if (top > -0.18) {
      high = Math.max(high, facing * (1 - smooth(gap, 0.45, 0.66 + facing * 0.57)))
    }
    if (top <= 0 && (top <= -0.18 || sighted)) {
      const height = smooth(top, -0.68, -0.44) + smooth(top, -0.4, -0.08)
      rail = Math.max(rail, facing * height * (1 - smooth(gap, 0.33, 0.58 + 0.21 * height)))
    }
  }
  // A player peeking around a corner still has a clear view.
  if (high && sighted) {
    const forward = vec(-s * cos(m.pitch), sin(m.pitch), -c * cos(m.pitch))
    high *= 1 - smooth(wall(origin, forward, 1.32), 0.83, 1.32)
  }
  const blend = 1 - Math.exp(-dt * 19)
  // Lean bystanders away from the wall. Keep the viewed player centered
  // so a sleeve cannot swing across the reticle in portrait orientation.
  m.wallLean = a === focus ? 0 : lerp(m.wallLean, side, blend)
  m.brace += clamp((rail - m.brace) * blend, -dt * 5.5, dt * 5.5)
  m.standOff += clamp((high - m.standOff) * blend, -dt * 4.8, dt * 4.8)
}
// Integrate presentation once per display frame. Input, collisions and hit
// tests keep their exact simulation orientation even during a fast turn.
let renderTime = 0
function animateActor(a, dt) {
  const m = (a.anim ??= {
    yaw: a.yaw,
    pitch: a.pitch,
    low: a.low,
    x: a.p.x,
    z: a.p.z,
    lean: 0,
    drive: 0,
    velocity: 0,
    air: 0,
    breath: 0,
    roll: 0,
    rollRate: 0,
    lift: 0,
    liftRate: 0,
    priorVelocity: 0,
    heel: 0,
    heelRate: 0,
    descent: 0,
    downhill: 0,
    turn: 0,
    brace: 0,
    standOff: 0,
    wallLean: 0,
  })
  const gap = Math.atan2(sin(a.yaw - m.yaw), cos(a.yaw - m.yaw))
  const alpha = 1 - Math.exp(-dt * 14)
  m.turn = lerp(m.turn, clamp(gap, -0.46, 0.46), alpha)
  // A new waypoint can reverse a bot's heading in one simulation tick.
  // Turn the visible actor and its spectator camera together.
  let turn = Infinity
  if (!human(a) && !room) {
    // Keep the last pose for the brief flash even when the next target
    // is selected in the same display frame.
    const hold = a.pulse > 0.55 && (!a.target || a.wait > 0.3)
    turn = hold ? 0 : dt * (a.target ? 8.1 : 4.4) * (0.31 + 1.5 * Math.abs(m.turn))
  }
  m.yaw += clamp(gap * (1 - Math.exp(-dt * (local(a) ? 28 : 15))), -turn, turn)
  m.pitch += clamp((a.pitch - m.pitch) * alpha, -turn, turn)
  m.low = lerp(m.low, a.low, 1 - Math.exp(-dt * 34))
  const dx = (a.p.x - m.x) / dt,
    dz = (a.p.z - m.z) / dt
  const speed = Math.max(1.1, Math.hypot(dx, dz))
  m.lean = lerp(m.lean, clamp((dx * cos(m.yaw) - dz * sin(m.yaw)) / speed, -1, 1), alpha)
  m.drive = lerp(m.drive, clamp(-(dz * cos(m.yaw) + dx * sin(m.yaw)) / speed, -1, 1), alpha)
  m.velocity = lerp(m.velocity, a.hp ? a.speed : 0, alpha)
  m.air = lerp(m.air, a.surface === 'air' ? 1 : 0, alpha)
  m.descent = Math.max(0, -a.vy)
  m.downhill = lerp(m.downhill, clamp(a.riseRate, 0, 1), 1 - Math.exp(-dt * 28))
  const inertia = clamp((m.velocity - m.priorVelocity) / dt, -15, 15)
  m.priorVelocity = m.velocity
  spring(m, 'lift', 'liftRate', inertia * m.drive * 0.0015, 14, dt)
  spring(m, 'roll', 'rollRate', m.lean * 0.022 + m.turn * 0.099, 13, dt)
  spring(m, 'heel', 'heelRate', 0, 15, dt)
  m.breath += dt * (2.33 + (100 - a.energy) * 0.022)
  if (a.hp) coverPose(a, m, dt)
  m.x = a.p.x
  m.z = a.p.z
}
let lensWater = 0,
  weatherTime = 0
// Find room for the final step away from cover. Arms extend furthest
// ahead of the player, the bent knee behind. Check the opposite wall
// before applying the offset to the render rig only.
function stepClear(a) {
  const { x, y, z } = a.p,
    backX = sin(a.anim.yaw),
    backZ = cos(a.anim.yaw)
  const away = vec()
  let shift = 0
  for (const { min, max } of blocks) {
    if (max.y < y + 0.29 || min.y > y + 1.48) continue
    const dx = x - clamp(x, min.x, max.x),
      dz = z - clamp(z, min.z, max.z)
    const gap = Math.hypot(dx, dz)
    if (!gap || gap > 1) continue
    const facing = (dx * backX + dz * backZ) / gap
    const span = 0.453 + (facing > 0 ? 0.45 : -0.29) * facing
    if (span - gap > shift) {
      shift = span - gap
      away.set(dx / gap, 0, dz / gap)
    }
  }
  if (shift) away.multiplyScalar(wall(vec(x, y + 0.65, z), away, shift, 0.28))
  return away
}
function render() {
  const now = performance.now(),
    dt = clamp((now - renderTime) * 0.001, 0.001, 0.08)
  renderTime = now
  for (const actor of people) animateActor(actor, dt)
  if (ghost) animateActor(ghost, dt)
  if (!reduced.matches) {
    weatherTime += dt
    const ticks = weatherTime
    breeze.value = ticks
    level.animate?.(story ? story.clock : ticks, focus.p)
    scene.userData.skyDrift.value = 0.037 * Math.sin(ticks * 0.011)
  }
  paint(dt)
}
// A paused resize, lens preview or photo can redraw the current instant
// without advancing the weather, interpolating poses or playing sounds.
function paint(dt) {
  if (!couch) return view3D(dt)
  const full = [width, height]
  renderer.setScissorTest(true)
  eachPlayer(({ rect }) => {
    ;({ w: width, h: height } = rect)
    const bottom = full[1] - rect.y - height
    renderer.setViewport(rect.x, bottom, width, height)
    renderer.setScissor(rect.x, bottom, width, height)
    ctx.save()
    ctx.beginPath()
    ctx.rect(rect.x, rect.y, width, height)
    ctx.clip()
    ctx.translate(rect.x, rect.y)
    view3D(dt)
    ctx.restore()
  })
  renderer.setScissorTest(false)
  ;[width, height] = full
}
function view3D(dt) {
  if (story?.present(renderer, width / height)) return
  if (focus.proxy) cuffs.copy(focus.proxy.material.userData.thread)
  const { yaw, pitch } = focus === me ? me : focus.anim
  if (dt && (!couch || active === couch[0]))
    fx.listen(focus.p, yaw, level.root.userData, focus === me && me.hp ? me.energy : 100)
  let aspect = width / height,
    narrow = clamp(aspect / 1.24, 0.55, 1)
  let self = focus == me,
    normal = self && modal !== 'lens',
    aiming = normal ? aim : 0,
    speed = clamp(focus.anim.velocity / 4, 0, 1) * (1 - focus.anim.air * 0.74),
    run = normal ? sprint : 0
  let amount = reduced.matches ? 0 : S.bob * 0.01,
    motion = speed * amount * (1 - aiming * 0.95),
    stride = focus.walk,
    wave = -cos(stride - 0.88),
    bounce = -cos(2 * stride - 1.14)
  cam.position.copy(eye(focus))
  const breath = sin(focus.anim.breath) * 0.0042 * (1 - aiming) * (1 - speed * 0.9) * amount
  const lean = focus.anim.lean * speed * amount * (1 - aiming)
  const rig = focus.anim
  const lateral = motion * wave * 0.018
  cam.position.x += lateral * cos(yaw)
  cam.position.z -= lateral * sin(yaw)
  cam.position.y +=
    (bounce * 0.012 + sin(stride * 4) * 0.0016) * motion +
    clamp((focus.low - rig.low) * 0.54, -0.1, 0.1) * (1 - aiming) +
    rig.heel * 0.8 * amount -
    focus.rise +
    breath
  cam.rotation.set(
    pitch + (self ? recoil : 0),
    yaw,
    motion * wave * 0.005 - lean * 0.005 - rig.roll * amount * (1 - aiming) * 0.35,
    'YXZ',
  )
  cam.fov = lerp(
    fieldAngle() + run * 4 * (reduced.matches ? 0 : 1),
    spy ? 20 : (Math.atan(Math.tan((fieldAngle() * PI) / 360) / magnification()) * 360) / PI,
    aiming,
  )
  cam.updateProjectionMatrix()
  const shoulder = shoulderView(
    focus,
    S[story ? 'courierView' : 'shoulder'] ? 1 - T.MathUtils.smoothstep(aiming, 0, 0.84) : 0,
    narrow,
    dt,
  )
  if (story?.cut) story.shot(cam)
  const progress = reload && self ? 1 - reload / me.duration : 0
  const smooth = T.MathUtils.smoothstep
  const tilt = smooth(progress, 0, 0.24) * (1 - smooth(progress, 0.66, 1))
  const dynamicShadows =
    S.quality === 1 || skipCinema || (mobile && S.quality !== 2)
      ? 0
      : S.quality === 2 && !mobile
        ? 1536
        : 1024
  // Looking down puts the eyes a little ahead of the feet. Move only the
  // wearer's rig so the aim ray, collision capsule and camera stay put.
  const lowerEdge = (cam.fov * PI) / 360 - pitch
  const close = 1 - smooth(rig.arm, 0.53, 1.06)
  const leanOver =
    self && !story && !spy && !scenic && me.hp
      ? lerp(smooth(-pitch, 0.8, 1.34), smooth(lowerEdge, 0.97, 1.14), close)
      : 0
  // The first-person body has no head or arms. Keep it hidden until
  // the camera is back at eye level, including while changing views.
  const boots = !rig.arm && leanOver > 0 && lowerEdge > 1.14
  for (let a of ghost ? [...people, ghost] : people) {
    const wearer = a === focus && boots
    a.root.visible = !story?.cut && (a != focus || shoulder || wearer) && (a.hp > 0 || a.dying > 0)
    let distance = a.p.distanceTo(cam.position)
    if (a.root.visible && distance > 4) {
      let axis = cam.getWorldDirection(vec())
      if (axis.dot(a.p.clone().sub(cam.position)) < -2) a.root.visible = false
      else if (distance > 8) {
        // Skip only if both sides and both heights are fully behind a solid.
        let dx = cos(yaw) * 0.48,
          dz = -sin(yaw) * 0.48
        a.root.visible = false
        for (let offset of [
          [dx, 1.88, dz],
          [-dx, 1.88, -dz],
          [dx, 0.08, dz],
          [-dx, 0.08, -dz],
          [0, 1, 0],
        ]) {
          let v = vec(...offset)
              .add(a.p)
              .sub(cam.position),
            d = v.length()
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
    if (a === focus && leanOver) {
      const back = (0.355 + a.low * 0.038) * leanOver
      a.root.position.x += sin(a.yaw) * back
      a.root.position.z += cos(a.yaw) * back
    }
    const out = a.hp ? 0 : 1 - a.dying / exitTime
    const opacity = 1 - smooth(out, 0.56, 1)
    if (a.proxy) {
      const material = a.proxy.material
      material.opacity = a === ghost ? 0.45 : opacity
      const shield = wearer || !a.hp ? 0 : a.shield
      material.userData.protection.set(
        smooth(shield, 0, 0.18),
        reduced.matches ? -2 : 2.35 - shield * 2.12,
      )
    }
    if (a.surface === 'air') {
      a.root.position.y -= a.rise
      const origin = a.root.position.clone().add(vec(0, 0.04, 0))
      const floor = origin.y - wall(origin, vec(0, -1, 0))
      // The simulation stops on elimination. Complete the jump visually.
      if (out && !reduced.matches) {
        const t = out * exitTime
        const lift = t * (a.vy - 0.5 * gravity * t)
        if (lift > 0) a.root.position.y += Math.min(lift, Math.max(0, wall(origin, vec(0, 1, 0)) - 1.74))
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
        if ((room || (party && (!party.host || !a.bot))) && a !== me) a.blob.position.y -= a.rise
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
        (!a.root.visible && a !== focus) ||
        distance > (S.quality == 2 ? 19 : S.quality == 1 ? 6 : 11) * (1 + aiming),
      blocks,
      !reduced.matches && level.root.userData.contact,
      a === me ? tilt : 0,
      a === focus ? leanOver * close : 0,
      reduced.matches ? 0 : out,
      hasEdge(a),
    )
  }
  const k = self ? slot : gunGame ? stageFor(focus) : hasEdge(focus) ? 0 : 2
  if (!story) loadModel(k)
  let hide =
    scenic ||
    story?.cut ||
    shoulder ||
    (self && (!me.hp || spy || (aiming > 0.82 && magnification() >= 3)))
  if (story) story.paint({ dt, cam, handCam, narrow, motion, wave, run, rig, amount, hide, scenic })
  else if (!hide) {
    // Independent support arm motion. Keep the elbow anchored while the wrist
    // releases, arcs below the frame, returns and settles into the grip.
    const release = smooth(progress, 0.045, 0.29) * (1 - smooth(progress, 0.63, 0.925))
    const drawBack = smooth(progress, 0.15, 0.51) * (1 - smooth(progress, 0.74, 0.94))
    const curl = smooth(progress, 0.51, 0.73) * (1 - smooth(progress, 0.75, 0.92))
    reach.value
      .set(
        -0.09 * release + 0.085 * curl,
        -0.34 * release + 0.174 * curl,
        0.218 * drawBack - 0.05 * curl,
      )
      .multiplyScalar(reduced.matches ? 0 : 1)
    const settle = sin(progress * PI * 5) * tilt * 0.015
    if (!k) run *= 0.37
    const draw = Math.max(self ? smooth(me.draw, 0, 0.19) : 0, rig.stow * (1 - aiming))
    const near = rig.standOff * amount * Math.max(0, 1 - aiming * 1.03) * (1 - run) * (1 - tilt)
    const kick = k ? (self ? recoil : focus.pulse * 0.023 * amount) : 0
    const tap = k ? 0 : tagSweep(focus.pulse) * (reduced.matches ? 0.24 : 1)
    handCam.fov = 58 + (1 - narrow) * 14
    handCam.updateProjectionMatrix()
    hand.scale.setScalar(lerp(0.89, 1, aiming))
    hand.position.set(
      lerp(0.232 * narrow, 0, aiming) +
        (wave * 0.013 + sin(2 * stride) * 0.002) * motion +
        rig.roll * 0.24 * amount * (1 - aiming) +
        (self ? mouseKick : 0) * amount -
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
        focus.lookLift * amount -
        0.24 * draw -
        0.024 * focus.anim.air * amount +
        settle -
        0.064 * run -
        0.075 * tilt -
        0.018 * near +
        0.119 * tap,
      lerp(-0.505, -0.39, aiming) +
        kick * 2 +
        0.081 * run +
        0.062 * near +
        (k ? 0 : -0.055 - tap * 0.223),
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
    const glow = Math.max(0, 2 * focus.pulse - 1)
    if (weapons[k].light) {
      const charge = self && me.kit.charge ? 1 - me.kit.charge / weapons[k].wind : 0
      dial.value.set(
        self ? ammo[k] / weapons[k].cap : 1,
        reduced.matches ? 0 : Math.max(focus.pulse, charge),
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
    if (mapID === 3) {
      // The same amber platform lights and cyan station sign that reflect
      // in the road also throw light onto the surfaces closest to the eye.
      const x = Math.abs(cam.position.x),
        z = Math.abs(cam.position.z)
      const stop = Math.exp(-0.26 * (Math.max(0, x - 5.92) ** 2 + Math.max(0, z - 2.19) ** 2))
      const train = level.root.userData.train
      const beam = Math.max(
        0,
        1 -
          0.35 *
            (((cam.position.x - train.x + 8) * 0.24) ** 2 + ((cam.position.z - train.z) * 0.33) ** 2),
      )
      const pool =
        Math.exp(-0.111 * ((x - 4.68) ** 2 + Math.min((z - 6) ** 2, (z - 21) ** 2))) + 0.83 * beam * beam
      fill.color.setRGB(0.41 + pool * 1.4, 0.63 + pool * 0.39 + stop * 0.62, 1.04 + stop * 0.72)
      fill.groundColor.setRGB(0.21 + pool * 1.25, 0.28 + pool * 0.48 + stop * 0.74, 0.43 + stop)
    }
    const shade = !canopy.value && wall(eye(focus), sun.position.clone().normalize(), 48) < 38
    const key =
      level.root.userData.foreground?.(cam.position, fill) ??
      (mapID === 3 ? 1.65 : mapID === 2 ? 4.2 : 3.65)
    const targetLight = key * (shade ? 0.31 : 1)
    lamp.intensity = lerp(lamp.intensity, targetLight, 1 - Math.exp(-dt * 7))
    lamp.color.copy(sun.color)
    if (flash.visible && !reduced.matches) lamp.color.r += glow * 0.66
  }
  movingShade(people, sun, dynamicShadows)
  if (mapID === 3 && !reduced.matches && S.lens === 2) {
    const exposed = !level.root.userData.sheltered(cam.position)
    lensWater = lerp(lensWater, exposed ? 0.93 : 0, 1 - Math.exp(-dt * (exposed ? 0.68 : 0.36)))
  } else lensWater = 0
  damp.value = mapID === 3 && S.quality !== 1 ? 0.58 + 0.42 * lensWater : 0
  // Reduce flat uniform FogExp2 when analytical height fog is active in the HDR compositor,
  // keeping full FogExp2 as a graceful fallback on Fast/software WebGL paths.
  if (scene.userData.baseFog != null) {
    const heightFogActive = composer.supported && S.quality !== 1 && !!S.lens && !mobile && !skipCinema
    scene.fog.density = scene.userData.baseFog * (heightFogActive ? 0.36 : 1)
  }
  // A reflection draws the whole arena again, which would halve the frame rate of a shared screen.
  level.root.userData.reflect?.(renderer, scene, cam, S.quality === 1 || !!couch)
  // The full silhouette still belongs in shadows and wet reflections.
  if (boots) me.head.visible = me.arms.visible = false
  composer.draw(
    !hide,
    mapID,
    S.quality,
    S.lens,
    mobile,
    skipCinema,
    weatherTime,
    lensWater * (1 - 0.93 * aiming),
  )
  if (boots) me.head.visible = me.arms.visible = true
  if (!scenic) {
    if (story) story.hud(cam, ctx, mobile, controller.active)
    else hud(self, aiming)
  }
}
function raceMessage() {
  if (room && duelWait()) return duelWait()
  if (phase === 'round') return info
  if ((room || party) && countdown > 0)
    return 'GUN GAME · ' + Math.ceil(countdown) + '<small>' + weapons[slot].name + '</small>'
  if (!me.hp) return 'OUT · ' + me.killer + '<small>RESPAWN IN ' + Math.ceil(me.returnIn) + '</small>'
  if (!room && !me.k && time > -1.75)
    return stages === race.marathon
      ? 'GUN GAME<small>20 STAGES · FINISH WITH CROWN</small>'
      : 'GUN GAME<small>10 STAGES · FINISH WITH EDGE</small>'
  return ''
}
// Show one ray per stage at the winning tag.
function podium(w, h) {
  ctx.clearRect(0, 0, w, h)
  if (reduced.matches || me.k !== stages.length || !me.pulse) return
  const t = 1 - me.pulse
  const size = Math.min(w, h)
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate(0.18 * t)
  ctx.shadowBlur = 0
  ctx.globalAlpha = 0.95 * Math.sin(Math.PI * Math.sqrt(t))
  const r = size * (0.26 - 0.21 * me.pulse ** 2)
  for (let i = 0; i < stages.length; i++) {
    ctx.rotate((2 * PI) / stages.length)
    ctx.fillStyle = '#ff8724'
    ctx.fillRect(r, -2, size * 0.071 * me.pulse, 4)
    ctx.fillStyle = '#ffe4a2'
    ctx.fillRect(r, -1, size * 0.045 * me.pulse, 2)
  }
  ctx.restore()
}
// A full scope covers the whole screen but changes only with its zoom and the
// window. Paint it once and let the compositor blend it over each frame.
function showGlass(kind, opacity) {
  const layer = couch ? active.hud.glass : $('glass')
  layer.hidden = !kind
  if (!kind) return
  layer.style.opacity = opacity
  const key = [kind, width, height].join()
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
  const labels = []
  ctx.font = (h < 460 ? '13px' : '16px') + ' Barlow, sans-serif'
  ctx.textAlign = 'center'
  ctx.shadowColor = '#000c'
  ctx.shadowBlur = 1
  for (let b of people)
    if (b.hp && b != focus && (b.team === me.team || b.shield || (gunGame && !stageFor(b)))) {
      let f = eye(b)
      f.y += 0.55
      f.project(cam)
      if (f.z > 1 || f.z < 0) continue
      let x = m * (1 + f.x),
        y = n * (1 - f.y)
      if (x < 4 || x > w - 4 || y < 12 || y > h - 10) continue
      const visible = canSee(focus, b)
      if (gunGame && !visible) continue
      const label = gunGame ? (b.shield ? 'SHIELD' : 'EDGE') : b.name
      const half = Math.ceil(ctx.measureText(label).width / 2) + 4
      // Keep team markers in place when their names would cover one another or the reticle.
      const obscured = labels.some(
        (tag) => Math.abs(tag.x - x) < half + tag.half && Math.abs(tag.y - y) < 23,
      )
      const center = Math.abs(x - m) < half + 14 && Math.abs(y - n) < 26
      ctx.fillStyle = '#95e7ff'
      if (visible && !obscured && !center && x > half && x < w - half && y > 54) {
        ctx.fillStyle = '#0917219c'
        ctx.fillRect(x - half, y - 14, half * 2, 17)
        ctx.fillStyle = gunGame ? (b.shield ? '#e2f6ff' : '#ffad56') : '#a6eaff'
        ctx.fillText(label, x, y)
        labels.push({ x, y, half })
      }
      if (gunGame || (Math.abs(x - m) < 11 && Math.abs(y + 7 - n) < 11)) continue
      ctx.beginPath()
      if (!visible) ctx.fillStyle = '#95e7ff91'
      ctx.moveTo(x - 4, y + 4)
      ctx.lineTo(x + 4, y + 4)
      ctx.lineTo(x, y + 9)
      ctx.fill()
    }
  for (let s of streaks) {
    let t = s.end.clone().project(cam)
    if (t.z > 1 || t.z < 0) continue
    let x = m * (1 + t.x),
      y = n * (1 - t.y)
    ctx.globalAlpha = Math.min(1, s.t * 14)
    let from = s.p.clone().project(cam)
    if (from.z < 1 && from.z > 0 && Math.abs(from.x) < 3) {
      // Draw each unbroken stretch that no wall hides.
      const steps = 24
      let start = null
      for (let i = 0; i <= steps; i++) {
        const seen = i < steps && inView(from.clone().lerp(t, lerp(0.2, 1, (i + 0.5) / steps)).unproject(cam))
        if (seen) start ??= i
        else if (start !== null) {
          const [a, b] = [start, i].map((k) => from.clone().lerp(t, lerp(0.2, 1, k / steps)))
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
  const scoped = a > 0.82 && self && slot && !spy && me.hp
  showGlass(spy ? 'spy' : scoped && mult >= 3 ? mult : 0, spy ? 1 : Math.min(1, (a - 0.82) * 12))
  const k = me.kit
  $('aim').hidden = true
  if (self && me.hp && k.active > 0 && k.utility === 0)
    for (const other of people) {
      if (!other.team || !other.hp || !canSee(me, other)) continue
      const pt = eye(other)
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
    ctx.arc(m, n, 20, -PI / 2, -PI / 2 + PI * 2 * (1 - k.charge / weapons[slot].wind))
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
      const fraction = ammo[slot] / weapons[slot].cap
      ring(16, '#0b1b28c9', 4, PI / 6, (5 * PI) / 6)
      if (fraction)
        ring(16, fraction < 0.25 ? '#ff8552' : c, 2, PI / 6, PI / 6 + ((2 * PI) / 3) * fraction)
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
  if (self && me.hp && a < 0.86 && !reload) {
    const ink = ['#ffffff', '#60faff', '#cfff58', '#ffffff'][S.reticle] || '#ffffff'
    const scale = clamp(Math.min(w, h) / 710, 0.93, 1.58)
    const gap = (4.5 + disp * 13 + me.speed * 1.65) * scale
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
  if (self && shieldHit > 0) {
    ctx.save()
    // Keep the cue clear of the centre dot and expanding crosshair.
    ctx.translate(m + 15, n - 34)
    ctx.scale(0.8, 0.8)
    ctx.globalAlpha = Math.min(1, shieldHit * 12)
    ctx.fillStyle = '#051b2fc9'
    ctx.strokeStyle = '#91ecff'
    ctx.lineWidth = 2.5
    ctx.fill(shieldIcon)
    ctx.stroke(shieldIcon)
    ctx.restore()
  }
  if (self && hit > 0) {
    const r = 6 + 4 * (hit / 0.16) ** 2
    ctx.globalAlpha = Math.min(1, hit * 17)
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        line(m + r * i, n + r * j, m + (r + 7) * i, n + (r + 7) * j, headshot ? '#ff842f' : '#fff', 2.6)
    ctx.globalAlpha = 1
  }
  if (self && injury > 0 && me.from) {
    let v = me.from.clone().sub(me.p),
      ang = Math.atan2(v.x, -v.z) + me.yaw - PI / 2
    ctx.beginPath()
    ctx.arc(m, n, Math.min(m, n) * 0.48, ang - 0.32, ang + 0.32)
    ctx.strokeStyle = '#fb4e29'
    ctx.lineWidth = 6
    ctx.stroke()
  }
  if (couch) return splitHud()
  const finished = gunGame && over
  $('hud').classList.toggle('finished', finished)
  if (finished) podium(w, h)
  ctx.shadowBlur = 0
  $('hurt').style.opacity = self ? injury * 0.7 + (me.hp && me.hp <= maxHP() * 0.25 ? 0.21 : 0) : 0
  showClock()
  if (gunGame) {
    let rival = people[1]
    for (let b of people) if (b !== me && race.compare(b, rival) < 0) rival = b
    if (circuitRun) {
      const goal = circuitRun.target || circuitRun.best
      $('pace').classList.toggle('passed', !!goal && Math.round(-time * 100) >= goal)
    }
    html('us', 'YOU')
    html('them', rival.name)
    html('blue', String(me.k))
    html('red', String(rival.k))
    $('track').style.setProperty('--done', (100 * me.k) / stages.length + '%')
    const next = stages[me.k + 1]
    html(
      'nextItem',
      next === undefined
        ? stages === race.marathon
          ? 'FINAL · CROWN'
          : 'FINAL · ONE TAG'
        : 'NEXT &nbsp; ' + weapons[next].name.toUpperCase(),
    )
  } else
    showTeams()
  $('hpBox').classList.toggle('urgent', focus.hp <= maxHP() * 0.25)
  $('ammo').classList.toggle('urgent', !!(self && slot && ammo[slot] <= weapons[slot].cap * 0.2))
  html('health', '+ ' + focus.hp)
  $('hp').style.width = (100 * focus.hp) / maxHP() + '%'
  $('energy').style.width = focus.energy + '%'
  $('hud').classList.toggle('watching', !self)
  html(
    'funds',
    gunGame
      ? '#' + placement() + ' / ' + people.length
      : room
        ? 'DUEL'
        : party
          ? 'PARTY'
          : roaming
            ? 'FREE'
            : '$' + money,
  )
  $('utility').hidden = !!(room || party) || k.utility < 0 || !me.hp
  if (!$('utility').hidden) {
    const status = k.active ? ' ' + Math.ceil(k.active) + 's' : k.used && !roaming ? ' · USED' : ''
    html(
      'utility',
      (controller.active ? '[←] ' : mobile ? '' : '[4] ') + utilities[k.utility].name + status,
    )
    $('utility').classList.toggle('spent', k.used && !roaming && !k.active)
  }
  html('held', self ? weapons[slot].name.toUpperCase() : 'SPECTATING')
  html(
    'ammo',
    self
      ? slot
        ? ammo[slot] +
          ' <span style="font:0.61em Barlow;color:#ccdbde">/ ' +
          (gunGame ? '∞' : stock[slot]) +
          '</span>'
        : '—'
      : focus.name,
  )
  const canCycle = !self && phase === 'active' && people.some((p) => !p.team && p.hp && p !== focus)
  if (mobile) {
    $('stick').classList.toggle('running', self && sprint > 0.52)
    $('swap').hidden = gunGame || (!self && !canCycle)
    html('swap', (self ? weapons[slot].name : 'Next') + ' ' + icon('swap'))
  }
  $('net').hidden = !room && !party
  if (party) html('net', party.route)
  if (room) html('net', room.direct ? 'DIRECT' : 'RELAY')
  const pausedBy = party && partyNote()
  html(
    'message',
    pausedBy
      ? pausedBy
      : gunGame
        ? raceMessage()
        : room
          ? duelWait() ||
            (phase == 'round'
              ? info
              : countdown > 0
                ? 'ROUND ' +
                  round +
                  ' · ' +
                  Math.ceil(countdown) +
                  '<small>VS ' +
                  people[1].name +
                  '</small>'
                : '')
          : roaming
            ? time > 87
              ? 'FREE ROAM<small>' + maps[mapID].toUpperCase() + '</small>'
              : ''
            : phase == 'round'
              ? info
              : !me.hp
                ? feed.some((f) => f.b === me && f.t > 2.3)
                  ? 'OUT · ' +
                    me.killer +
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
                : time > 88
                  ? 'ROUND ' + round + '<small>ELIMINATE EMBER</small>'
                  : '',
  )
  $('tip').classList.toggle('loading', !!reload)
  if (reload) $('tip').style.setProperty('--progress', String(1 - reload / me.duration))
  html(
    'tip',
    tipText(self),
  )
  html('award', hintT > 0 ? bonus : '')
  $('buyHint').hidden =
    gunGame ||
    !!room ||
    !!party ||
    a > 0.15 ||
    spy ||
    !(phase == 'active' && me.hp && (mobile || roaming || (shopTime > 0 && atBase())))
  if (!$('buyHint').hidden) {
    const buy = controller.active ? '[ ↑ ] ' : mobile ? '' : '[ B ] '
    html(
      'buyHint',
      roaming
        ? buy + 'SUPPLY'
        : shopTime > 0 && atBase()
          ? '<b>' + buy + '</b>BUY · ' + Math.ceil(shopTime) + 's'
          : 'UPGRADES',
    )
  }
  showFeed()
  if (!$('score').hidden) score()
}
function showClock() {
  const s = Math.ceil(Math.max(0, time))
  html(
    'timer',
    gunGame ? elapsed() : roaming ? '∞' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'),
  )
  $('timer').classList.toggle('urgent', !gunGame && !roaming && s <= 10)
}
function showTeams() {
  for (let j of [0, 1]) {
    html(j ? 'red' : 'blue', String(side[j]))
    html(
      j ? 'them' : 'us',
      people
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
    feed.map((f) => '<div>' + tag(f.a) + (f.head ? '  ✦  ' : '  ×  ') + tag(f.b) + '</div>').join(''),
  )
}
function tipText(self) {
  return reload
    ? 'RELOADING  ' + Math.ceil(reload * 10) / 10
    : noticeT > 0
      ? notice
      : gunGame && phase === 'active' && me.shield > 0
        ? 'SHIELD · ' + Math.max(0.1, me.shield).toFixed(1) + 's'
        : self && me.hp && slot && !ammo[slot]
          ? stock[slot]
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
  couch.forEach((seat, i) => (seat.hud = seatHud($('split'), seat, i)))
  splitScreen()
}
function splitScreen() {
  const rects = tiles(couch.length, width, height)
  couch.forEach((seat, i) => {
    seat.rect = rects[i]
    seat.hud?.place(rects[i])
  })
  for (const c of [cam, handCam]) {
    c.aspect = rects[0].w / rects[0].h
    c.updateProjectionMatrix()
  }
}
function closeSplit() {
  enter(couch[0])
  couch = active = couchRules = null
  $('hud').classList.remove('split')
  $('split').replaceChildren()
  renderer?.setViewport(0, 0, width, height)
  size()
}
function splitHud() {
  const self = focus === me
  const note =
    phase === 'round'
      ? ''
      : !me.hp && !gunGame
        ? 'OUT · ' + me.killer
        : hintT > 0
          ? bonus
          : gunGame
            ? raceMessage()
            : time > 88
              ? 'ROUND ' + round + '<small>ELIMINATE EMBER</small>'
              : ''
  active.hud.show(
    {
      note,
      tip: tipText(self),
      health: '+ ' + focus.hp,
      stage: gunGame ? 'Stage ' + Math.min(me.k + 1, stages.length) + ' / ' + stages.length + ' · #' + placement() : me.k + ' K · ' + me.d + ' D',
      held: self ? weapons[slot].name : focus.name,
      ammo: self && slot ? ammo[slot] + '<small> / ' + (gunGame ? '∞' : stock[slot]) + '</small>' : '—',
    },
    focus.hp / maxHP(),
    self ? injury * 0.7 : 0,
  )
  active.phone?.show({ playing: true, hp: focus.hp, item: weapons[slot].name, ammo: self && slot ? ammo[slot] : '' })
  if (active !== couch[0]) return
  showClock()
  if (!gunGame) showTeams()
  showFeed()
  html('message', phase === 'round' ? info : '')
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
      if (couch) own(seat.actor, () => padPress(i, down))
    },
    phones: (phones ??= roster.hosted ? phoneHost(() => S.map, () => modal === 'couch' && !couch) : null),
    start() {
      couch = couchSeats
      couchRules = { ...S, size: Math.max(S.size, couch.length) }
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
  maxRatio = 1
function profile(dt) {
  if (dt > 0.5) return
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
          if (r !== trial.r) renderer.setPixelRatio(trial.r)
          skipCinema = trial.skipCinema
          trial = null
          retry = Math.min(20, retry * 3)
        } else if (r > minimum + 0.015 * unit) {
          renderer.setPixelRatio(Math.max(minimum, r * 0.85))
        } else if (composer?.mode) skipCinema = true
        slow = 0
      } else if (slow <= -retry && (skipCinema ? slow <= -10 : r < maxRatio - 0.015 * unit)) {
        trial = { r, skipCinema, age: 0 }
        if (skipCinema) skipCinema = false
        else renderer.setPixelRatio(Math.min(maxRatio, r + 0.08 * unit))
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
  maxRatio = Math.min(devicePixelRatio, mobile ? 1.4 : 1.6, Math.sqrt(2150000 / (width * height)))
  const ratio =
    S.quality == 1 ? Math.min(maxRatio, 0.84) : S.quality == 0 ? Math.min(maxRatio, 1.1) : maxRatio
  const size = renderer.getSize(new T.Vector2())
  if (size.width !== width || size.height !== height || renderer.getPixelRatio() !== ratio)
    renderer.setDrawingBufferSize(width, height, ratio)
  repaint = true
  trial = null
  retry = 4
  smoothed = period = frames = slow = 0
}
// Friend duels use local input prediction. The host settles damage, round and match boundaries.
let room = null,
  duelMatch = 0,
  countdown = 0,
  receivedDamage = 0,
  dealt = 0,
  shots = 0,
  lastShot = 0,
  critical = false,
  duelRoundEnd = -2,
  previousResult = -2,
  partnerPause = false

function disconnect() {
  stopAlerts()
  const old = room
  const group = party
  room = party = null
  refreshParty = null
  partyActors = []
  group?.close()
  old?.close()
  duelMatch = 0
  partnerPause = false
  countdown = 0
  $('net').hidden = true
  if (/[?&](duel|party|code)=/.test(location.search)) history.replaceState(null, '', location.pathname)
}
function exitRoom() {
  disconnect()
  if (phase != 'menu') home()
  else resume()
}
function roomError(reason) {
  if (party && !party.host && phase !== 'menu' && over) {
    // A host may leave while the other players are reading the result.
    if (modal !== 'end') end()
    disconnect()
    $('exit').hidden = true
    $('go').textContent = 'Party closed · Main menu'
    $('go').onclick = home
    return
  }
  const pairing = room?.manual && modal === 'code'
  // Codes need no server, so they still work when a room can't open.
  const hosting = party?.host && phase === 'menu'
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
  let r = (room = new Room(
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
    const r = (room = new Room(invite, S.map, S.name, receiveFriend, roomError, S.health, S.mode, S))
    panel('loading', 'Connecting', '<p>Opening the room…</p>', exitRoom)
    r.open()
      .then(() => {
        if (room !== r) return
        waiting()
      })
      .catch((e) => {
        if (room === r)
          roomError(e.final ? e.message : 'Could not open the room. Check your network and retry.')
      })
  }
}
// The party is already open here, so friends can join while the host decides.
function matchRules() {
  const p = party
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

let party = null,
  refreshParty
async function openParty(invite, seat) {
  const p = (party = new Party(invite, S, {
    start() {
      if (p !== party) return
      start()
      if (modal === 'error') disconnect()
    },
    change() {
      if (p !== party) return
      if (p.host) checkAlert(p.canStart && !p.offline)
      if (modal === 'party') refreshParty?.()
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
      if (p === party) roomError(reason)
    },
  }))
  panel('loading', 'Connecting', '<p>Opening your party…</p>', exitRoom)
  try {
    await p.open(seat)
  } catch (error) {
    if (p === party)
      roomError(
        error.final ? error.message : 'Could not join the party. Check your connection and retry.',
      )
    return
  }
  if (p === party && !seat) showParty()
}
function showParty() {
  const p = party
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
      if (p.rules.map !== mapID) warmLobby(p)
    },
  })
}
function warmLobby(preparing) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (
        recovery.open ||
        (room !== preparing && party !== preparing) ||
        (modal !== 'lobby' && modal !== 'party') ||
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
  phase = 'menu'
  countdown = 0
  partnerPause = false
  $('hud').hidden = true
  $('home').hidden = false
  $('net').hidden = true
  refresh()
  party.back()
  showParty()
}
function waiting() {
  let host = room.host
  panel(
    'lobby',
    host ? 'Your room' : 'Joined room',
    '<h3>' +
      maps[room.map] +
      ' · 1v1 · <span id="hostHP"></span></h3><p id="hostRules"></p>' +
      '<div class="players"><div><small>You</small><strong id="you"></strong></div><b>VS</b><div><small>Opponent</small><strong id="rival"></strong></div></div>' +
      (host && !room.manual
        ? '<div class="duelLink"><p>Share privately with one friend. Keep this tab open.</p><input aria-label="Room invite" id="url" type="text" readonly><div class="pair">' +
          option('copy', 'Copy link') +
          (navigator.share ? option('share', 'Share') : '') +
          '</div></div>'
        : '') +
      '<p id="ready" class="note" aria-live="polite"></p>' +
      action('go', host ? 'Start duel' : 'Ready up'),
    exitRoom,
  )
  warmLobby(room)
  $('you').textContent = S.name
  if (host && !room.manual)
    inviteButtons(
      room.url,
      'Join my Crossfall ' +
        (room.marathon ? '20-stage Gun Game' : room.gunGame ? 'Gun Game' : 'duel') +
        ' on ' +
        maps[room.map],
    )
  $('go').onclick = () => {
    enableAudio()
    if (host) {
      if (room.peer?.ready && !room.needsUpdate) launchDuel(1)
    } else {
      room.state.ready = true
      lobbyStatus()
    }
  }
  lobbyStatus()
}
function lobbyStatus() {
  if (modal != 'lobby' || !room) return
  const peer = room.peer
  const incompatible = room.needsUpdate
  const ok = room.host ? peer?.ready && !incompatible : room.state.ready
  const name = peer?.name || 'Waiting…',
    flag = [name, !!ok, room.hp, room.gunGame, room.marathon, !!incompatible].join('/')
  if ($('ready').dataset.status === flag) return
  $('hostHP').textContent = room.hp ? room.hp + '% HP' : 'Syncing health…'
  $('hostRules').textContent =
    room.gunGame === null
      ? ''
      : room.gunGame
        ? room.marathon
          ? 'Gun Game · 20 stages · Finish with Crown'
          : 'Gun Game · 10 stages · Finish with Edge'
        : 'Elimination · First to four rounds'
  if (room.host) checkAlert(ok)
  if (peer && room.host) fx.tone(ok ? 880 : 659, 0.19, 0.1)
  $('ready').dataset.status = flag
  $('rival').textContent = name
  $('ready').textContent = incompatible
    ? 'Your friend needs the latest version of Crossfall to play Gun Game.'
    : room.host
      ? ok
        ? 'Your opponent is ready.'
        : peer
          ? 'Connected · Waiting for your friend to ready up.'
          : 'Waiting for your friend to join…'
      : ok
        ? 'Ready · Waiting for the host to start.'
        : 'Confirm when you’re ready to play.'
  $('go').disabled = room.host ? !ok : !!ok || !room.hp
  if (!room.host && ok) $('go').textContent = 'Ready'
}
function launchDuel(id) {
  if (recovery.open) return
  duelMatch = id
  start()
  if (modal == 'error') {
    disconnect()
    return
  }
  publishState()
}
function prepareDuel() {
  const guest = !room.host
  previousResult = duelRoundEnd
  shots = lastShot = dealt = receivedDamage = 0
  critical = false
  countdown = gunGame && round > 1 ? 0.85 : 3
  duelRoundEnd = -2
  partnerPause = false
  const pair =
    gunGame &&
    race.lane(
      raceStarts,
      duelMatch,
      round,
      people.some((a) => stageFor(a) === 0),
      (a, b, d) => {
        const dir = vec((b.x - a.x) / d, 0, (b.z - a.z) / d)
        return wall(vec(a.x, 0.8, a.z), dir, d, 0.31) >= d && wall(vec(a.x, 1.62, a.z), dir, d) >= d
      },
    )
  people.forEach((a, i) => {
    if (i) a.name = room.peer.name
    if (pair) {
      const index = (i + Number(guest) + round) % 2
      const start = pair[index],
        other = pair[1 - index]
      a.p.set(start.x, 0, start.z)
      // Keep the opponent in view without granting a free hit on the buzzer.
      const heading = Math.atan2(start.x - other.x, start.z - other.z)
      const bias = (round + duelMatch) % 2 ? 0.16 : -0.16
      const forward = vec(-sin(heading + bias), 0, -cos(heading + bias))
      a.yaw = heading + (wall(eye(a), forward, 4) < 4 ? -bias : bias)
      return
    }
    let sign = (i === 0) !== guest ? 1 : -1
    // Mirrored starts behind cover, with different routes each round.
    let lane = [-3.8, -6.2, -4.9][(round - 1) % 3]
    a.p.set(lane * sign, 0, 24.5 * sign)
    a.yaw = (sign === 1 ? 0 : PI) - 0.39
  })
  people[1].goal = people[1].p.clone()
  people[1].materialUnderfoot = people[1].surface
}
const round2 = (x) => Math.round(x * 100) / 100
const groundTypes = ['stone', 'wood', 'metal', 'grass', 'wet']
// Friends keep local movement and their own lantern. Only the other
// courier's pose crosses the room. Finishing a duet never awards a match.
function prepareDuet(link, friend) {
  me.actions = 0
  friend.hp = 0
  friend.name = link.peer.name
  link.movement = () => ({
    pose: wire.pose(me, 0, time),
    clock: round2(time),
    glow: round2(me.pulse),
    paused: !!modal,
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
  let rel = src.clone().sub(me.p),
    dist = rel.length(),
    pan = rel.normalize().dot(vec(cos(me.yaw), 0, -sin(me.yaw)))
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
  if (foot && b !== ghost) footSound(b, foot)
}
// The host owns the clock, bots, score, respawns and all round changes.
// Guests play their own movement locally. Seats stay in host order on
// the wire regardless of which team the HUD shows on the left.
let partyActors = []
function prepareParty() {
  countdown = 3
  duelRoundEnd = -2
  party.hits = []
  party.hold = -2
  party.started = Date.now()
  for (const a of partyActors) {
    a.synced = a.waiting = false
    a.actions = 0
  }
}
function holdReason() {
  if (!party.host) return Date.now() - party.links[0].seen > 3200 ? -3 : party.hold
  if (modal && modal !== 'end') return 0
  for (const c of party.links) {
    const a = partyActors[c.seat]
    if (c.peer?.returning === party.match || Date.now() - c.seen > 3200) return -3
    if (!a.synced) return -2
    if (a.waiting) return c.seat
  }
  return -1
}
function heldSeat() {
  if (!party.host) return party.held
  const link = party.links.find((c) => c.peer?.returning === party.match)
  if (link) return [link.seat, Math.max(1, Math.ceil((link.seen + seatWindow - Date.now()) / 1000))]
}
function partyNote() {
  const hold = holdReason()
  if (hold === -3) {
    const held = heldSeat()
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
  if (!gunGame && countdown > 0)
    return 'ROUND ' + round + ' · ' + Math.ceil(countdown) + '<small>ELIMINATION · FIRST TO 4</small>'
  return ''
}
function partyFrame() {
  const clock = round2(time)
  if (!party.host)
    return {
      round,
      clock,
      waiting: !!modal,
      life: me.d,
      alive: !!me.hp,
      pose: wire.pose(me, slot, time),
      hits: party.hits,
    }
  const hold = holdReason()
  return {
    round,
    clock,
    count: round2(countdown),
    hold,
    held: hold === -3 ? heldSeat() : undefined,
    result: duelRoundEnd,
    previous: me.results.at(-1)?.team ?? -2,
    actors: partyActors.map((a) =>
      wire.playerState(a, a === me ? slot : gunGame ? stageFor(a) : a.bot ? 2 : a.remoteItem, time),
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
  if (a !== me && s.actions > a.actions) {
    a.pulse = 1
    echoShot(a, s.item)
    a.shield = 0
  }
  if (a !== me) a.actions = s.actions
  a.remoteItem = s.item
}
function guestMove(a, s) {
  const pose = wire.motion(s.pose, s.clock)
  if (!pose || s.round !== round || a.bot) return
  a.synced = true
  a.waiting = s.waiting === true
  if (!a.hp || !s.alive || s.life !== a.d || countdown || phase !== 'active' || holdReason() !== -1)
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
      Math.abs(clock - time) > 1.5
    )
      continue
    last = seq
    const b = partyActors[id]
    if (!b || !b.hp || b.team === a.team || b.d !== life || !a.hp) continue
    if (gunGame ? item !== stageFor(a) : ![0, 1, 2].includes(item)) continue
    damage(a, b, pointsFor(item, zone), zone === 2)
  }
}
function readParty(index, s, final) {
  if (!party || !s || !Number.isFinite(s.clock) || !Number.isInteger(s.round)) return
  if (party.host) return guestMove(partyActors[index], s)
  if (
    s.round < round ||
    s.round > round + 1 ||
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
  const saved = party.returning?.progress
  party.returning = null
  const own = party.players[party.you].team
  const relative = (winner) => (winner < 0 ? winner : +(winner !== own))
  if (s.round !== round) {
    if (gunGame) return
    if (phase === 'active' && [-1, 0, 1].includes(s.previous)) finish(relative(s.previous))
    nextRound()
  }
  time = clamp(s.clock, gunGame ? -86400 : 0, gunGame ? 0 : 90)
  party.hold = s.hold
  const [seat, seconds] = Array.isArray(s.held) ? s.held : []
  party.held =
    Number.isInteger(seat) &&
    partyActors[seat] &&
    Number.isInteger(seconds) &&
    seconds > 0 &&
    seconds <= seatWindow / 1000
      ? s.held
      : null
  countIn(s.count)
  const advanced = []
  const before = me.k
  for (let i = 0; i < incoming.length; i++) {
    const r = incoming[i],
      a = partyActors[i]
    const was = a.hp,
      fallen = r.d > a.d
    const from = partyActors[r.from]
    if (saved) a.actions = r.pose.actions
    if (gunGame && r.k > a.k && (!saved || a === me || r.k === stages.length)) advanced.push(a)
    a.k = r.k
    a.d = r.d
    if (a.bot !== r.bot && r.bot === true) {
      a.bot = true
      say(a.name.toUpperCase() + ' LEFT · BOT TAKES OVER')
    }
    const respawn = gunGame && r.hp > 0 && (!was || fallen)
    if (respawn) {
      spawn(a, i)
      if (a === me) {
        resetLoadout()
        hintT = noticeT = 0
        party.hits = []
        fx.tone(494, 0.17, 0.1)
      }
    }
    if (a !== me || a.arriving) adoptPose(a, r.pose, a.arriving)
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
  if (saved && saved.k === me.k && saved.d === me.d && round === saved.prior.length + 1 && me.hp) {
    if (!gunGame && [0, 1, 2].includes(saved.slot)) slot = saved.slot
    for (const [name, values] of [
      ['ammo', ammo],
      ['stock', stock],
    ]) {
      const previous = saved[name]
      if (Array.isArray(previous))
        values.forEach((cap, i) => {
          if (Number.isInteger(previous[i])) values[i] = clamp(previous[i], 0, cap)
        })
    }
    if (Number.isFinite(saved.reload) && saved.reload > 0) {
      me.duration = reloadDuration(weapons[slot])
      reload = Math.min(saved.reload, me.duration)
    }
  }
  if (me.k > before) {
    S.kills += me.k - before
    save()
  }
  if (gunGame) {
    for (const a of advanced) {
      const victim = feed.find((f) => f.a === a)?.b
      racePoint(a, victim)
    }
  } else if (phase === 'active' && [-1, 0, 1].includes(s.result)) finish(relative(s.result))
  if (final && over) end()
}
function countIn(value) {
  const before = Math.ceil(countdown)
  countdown = clamp(value, 0, 3)
  if (before !== Math.ceil(countdown)) fx.tone(countdown ? 505 : 980, 0.15)
}
function waitingForParty() {
  if (party.host) {
    for (const c of party.links) {
      if (
        c.peer?.returning !== party.match &&
        !partyActors[c.seat].synced &&
        Date.now() - party.started > 16000
      ) {
        party.drop(c)
        break
      }
    }
  }
  partnerPause = holdReason() !== -1
  return partnerPause
}
function partyTick(dt) {
  if (phase === 'round') return party.host
  if (countdown) {
    if (party.host) countIn(countdown - dt)
    fire = queued = false
    return false
  }
  if (party.host) {
    for (const c of party.links) {
      const a = partyActors[c.seat]
      if (a.hp) movePeer(a, dt, c.direct)
    }
    return true
  }
  const fast = party.links[0].direct
  for (const a of partyActors) {
    if (a !== me && a.hp) movePeer(a, dt, fast)
  }
  player(dt)
  if (!gunGame && !me.hp) spectate(people.filter((a) => !a.team && a.hp))
  return false
}

function publishState() {
  if (!room || !duelMatch || !me || modal == 'end') return
  const a = me
  room.state = {
    mode: 'game',
    match: duelMatch,
    round,
    waiting: !!modal,
    clock: round2(time),
    count: round2(countdown),
    result: duelRoundEnd,
    prev: previousResult,
    pos: a.p.toArray().map(round2),
    yaw: round2(a.yaw),
    pitch: round2(a.pitch),
    low: round2(a.low),
    speed: round2(a.speed),
    surface: a.surface,
    // A fast second jump can hide the entire grounded interval between
    // two packets. Repeat the contact briefly, keyed by the round clock.
    impact: a.impact && a.impact.at - time < 0.45 ? a.impact : undefined,
    slot,
    shots,
    dealt,
    critical,
    health: people[1].hp,
    own: a.hp,
  }
}
function receiveFriend(s) {
  if (!room) return
  if (modal == 'code' && room.manual) waiting()
  if (modal == 'lobby' || modal == 'loading') {
    if (room.host || s.mode != 'game' || !room.state.ready) {
      lobbyStatus()
      return
    }
  }
  if (
    !room.host &&
    s.mode == 'game' &&
    s.match === duelMatch + 1 &&
    (modal == 'lobby' || modal == 'end') &&
    room.state.ready
  )
    launchDuel(s.match)
  if (!duelMatch || s.match !== duelMatch) return
  if (modal == 'end') {
    if (room.host && room.state.ready && s.mode == 'end' && s.ready) launchDuel(duelMatch + 1)
    return
  }
  if (s.mode == 'end' && !room.host) {
    if (phase == 'active' && [-1, 0, 1].includes(s.result)) finish(s.result < 0 ? -1 : 1 - s.result)
    if (over) end()
    return
  }
  if (
    s.mode != 'game' ||
    !Array.isArray(s.pos) ||
    s.pos.length !== 3 ||
    !Number.isInteger(s.slot) ||
    !weapons[s.slot] ||
    ![
      ...s.pos,
      s.clock,
      s.count,
      s.speed,
      s.low,
      s.yaw,
      s.pitch,
      s.shots,
      s.dealt,
      s.own,
      s.health,
    ].every(Number.isFinite)
  )
    return
  if (!room.host && s.round === round + 1) {
    if (phase == 'active' && [-1, 0, 1].includes(s.prev)) finish(s.prev < 0 ? -1 : 1 - s.prev)
    nextRound()
  }
  if (s.round !== round) return
  let other = people[1]
  remotePose(other, s)
  partnerPause = !!s.waiting
  if (!room.host) {
    time = gunGame ? clamp(s.clock, -86400, 0) : clamp(s.clock, 0, 90)
    countIn(s.count)
  }
  if (s.shots > lastShot) {
    other.pulse = 1
    lastShot = s.shots
    echoShot(other, s.slot)
  }
  if (phase != 'active' || countdown > 0) return
  if (room.host) {
    let amount = clamp(Math.round(s.dealt), 0, maxHP())
    if (amount > receivedDamage && other.hp && me.hp) {
      damage(other, me, amount - receivedDamage, !!s.critical)
      receivedDamage = amount
    }
  } else {
    if (s.health < me.hp)
      damage(other, me, me.hp - clamp(Math.round(s.health), 0, maxHP()), !!s.critical)
    if (s.own < other.hp) damage(me, other, other.hp - clamp(Math.round(s.own), 0, maxHP()), critical)
    if ([-1, 0, 1].includes(s.result)) finish(s.result === -1 ? -1 : 1 - s.result)
  }
}
function duelWait() {
  if (!room) return ''
  if (Date.now() - room.seen > 3400) return 'RECONNECTING'
  if (room.host && (room.peer?.match !== duelMatch || room.peer.round !== round)) return 'SYNCING'
  return partnerPause ? 'FRIEND PAUSED' : ''
}
function updateDuel(dt) {
  const b = people[1]
  if (duelWait()) return
  if (phase == 'round') {
    if (room.host && (winTimer -= dt) <= 0) {
      if (over) end()
      else nextRound()
    }
    return
  }
  if (countdown > 0) {
    if (room.host) countIn(countdown - dt)
    fire = queued = false
    return
  }
  if (room.host) time -= dt
  movePeer(b, dt, room.direct)
  player(dt)
  if (room.host && (!me.hp || !b.hp || (!gunGame && time <= 0)))
    finish(me.hp === b.hp ? -1 : me.hp > b.hp ? 0 : 1)
}
function rematch() {
  let id = duelMatch
  room.state = { mode: 'end', match: id, round, result: duelRoundEnd, ready: false }
  $('go').onclick = () => {
    room.state.ready = true
    $('go').disabled = true
    $('go').textContent = 'Waiting for friend'
    if (room.host && room.peer?.mode == 'end' && room.peer.ready) launchDuel(id + 1)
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
  // Too many tries server-wide: keep the code, offer Try again, and try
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
  room?.close()
  if (
    party &&
    !party.host &&
    party.phase === 'game' &&
    !over &&
    reserve(party, roster, {
      k: me.k,
      d: me.d,
      prior: me.results.slice(0, round - 1),
      slot,
      ammo,
      stock,
      reload,
    })
  )
    return
  party?.close()
})
addEventListener('pageshow', (event) => {
  if (event.persisted && (party || room || modal === 'duet' || modal === 'return')) location.reload()
})
const invitation = query.get('party') || query.get('duel')
openLink(takeSeat(query.get('party')))
async function openLink(seat) {
  await roster.restore()
  if (phase !== 'menu' || modal || entering) return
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
  before.yaw = yaw - before.yaw
  before.pitch = pitch - before.pitch
  // The part of a stair the view has yet to climb. It moves with the height.
  before.rise = rise - before.rise
  // A respawn or a full turn is a cut. Don't draw the way there.
  if (before.p.lengthSq() > 1 || Math.abs(before.yaw) > 1) {
    before.p.set(0, 0, 0)
    before.yaw = before.pitch = before.rise = 0
  }
}
function drawBetween(behind) {
  const drawn = (ghost ? [...people, ghost] : people).filter((a) => a.before)
  const at = drawn.map((a) => [a.p.clone(), a.yaw, a.pitch, a.rise])
  for (const a of drawn) {
    a.p.addScaledVector(a.before.p, -behind)
    a.yaw -= a.before.yaw * behind
    a.pitch -= a.before.pitch * behind
    a.rise -= a.before.rise * behind
  }
  render()
  drawn.forEach((a, i) => {
    a.p.copy(at[i][0])
    a.yaw = at[i][1]
    a.pitch = at[i][2]
    a.rise = at[i][3]
  })
}
let clock,
  soundPrompt = false
function frame(t) {
  const pending = fx.awaitingInput && !S.mute && S.vol > 0
  if (pending !== soundPrompt) {
    soundPrompt = pending
    $('soundTip').hidden = !soundPrompt
  }
  if (modal === 'couch' && !entering) pollCouch()
  if (couch && !paused() && !entering) {
    for (const seat of couch) {
      const lost = !seat.pad.read()
      // Pause once. The others can play on without that controller.
      if (lost && !seat.lost && !paused()) pause()
      seat.lost = lost
    }
  } else
    controller.read(
      t,
      entering || recovery.open || modal === 'couch' ? null : modal || (phase === 'menu' ? 'home' : ''),
    )
  if (modal === 'calibrate') drawSticks()
  let delta = Math.max(0, (t - last) / 1000),
    dt = Math.min(0.09, delta)
  last = t
  if (phase == 'menu') {
    if (modal === 'journal' && !document.hidden) {
      book.draw(t)
    }
    if (!modal && !entering && !document.hidden) welcome.draw(t)
    if (!modal && !reduced.matches && t - lastMenu > 32) {
      menuTick(t)
      lastMenu = t
    }
  } else if (!modal) {
    profile(delta)
    carry += dt
    while (carry >= step && !modal) {
      const cast = ghost ? [...people, ghost] : people
      for (const a of cast) {
        a.before ??= { p: vec() }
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
  } else if (modal === 'puzzle' && !recovery.open) {
    if (story?.inspect(dt) || repaint) paint(0)
  } else if (repaint && focus?.anim && !recovery.open) paint(0)
  repaint = false
  if (room && duelMatch) publishState()
  if (party) party.snapshot = null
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
