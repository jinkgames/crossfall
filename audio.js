import { weapons } from './armory.js'
import { conductor } from './score.js'

// Short mono sounds are synthesized once, then shared by every player.
// The world has one stereo reflection path. Interface cues stay dry and centered.
let ctx,
  master,
  world,
  ui,
  ensemble,
  music = 0.65,
  bed,
  activeZone,
  scenery,
  noise,
  motor,
  motorPan,
  space,
  volumeLevel = 0.65,
  ambience = 0.7,
  cues = 0.8
let rail,
  railPan,
  railTone,
  lastJoint,
  acousticTick = 0,
  screened,
  rain,
  rainFilter,
  surf,
  surfPan,
  gullPan,
  bellPan,
  bell,
  wrenPan,
  perch,
  nextSong,
  nextWave = 0,
  nextBreath = 0,
  nextBuoy = 0,
  zone = 0,
  songs,
  indoors = false,
  running = false,
  sleeping = false,
  nextHover = 0
const bank = new Map(),
  rooms = [],
  voices = new Set(),
  accents = new Set(),
  loops = []
const random = Math.random,
  tau = Math.PI * 2
function gain(parent, level = 1) {
  const node = ctx.createGain()
  node.gain.value = level
  node.connect(parent)
  return node
}
function fade(node, value, time = 0.025) {
  node.gain.setTargetAtTime(value, ctx.currentTime, time)
}
export function volume(v, background = 0.7, feedback = 0.8, storyMusic = 0.65) {
  volumeLevel = v
  ambience = background
  cues = feedback
  music = storyMusic
  if (!v || !music) ensemble?.stop()
  if (!master) return
  fade(master, v)
  fade(ui, cues)
  mix(0.09)
}
function panTo(node, p) {
  if (!ctx.createStereoPanner) return node
  const stereo = ctx.createStereoPanner()
  stereo.pan.value = Math.min(0.97, Math.max(-0.97, p))
  stereo.connect(node)
  return stereo
}
function audible() {
  return ctx?.state === 'running' && !sleeping && volumeLevel
}
function accent(node) {
  accents.add(node)
  node.onended = () => {
    accents.delete(node)
    node.disconnect()
  }
}
// Release accents immediately and let the old loops crossfade on the audio clock.
function mix(time) {
  const play = running && audible() && ambience
  if (bed && play && zone === activeZone) {
    fade(bed, ambience, time)
    return
  }
  if (bed) {
    clearTimeout(songs)
    for (const node of accents) node.stop()
    accents.clear()
    fade(bed, 0, 0.09)
    for (const node of loops) node.stop(ctx.currentTime + (sleeping ? 0 : 0.72))
    loops.length = 0
    bed = scenery = null
  }
  if (!play) return
  activeZone = zone
  bed = gain(master, 0)
  fade(bed, ambience, time)
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = random() * 2 - 1
  }
  atmosphere(zone)
}
function gust(bus, pan, hz, depth, speed, v) {
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    lfo = ctx.createOscillator()
  src.buffer = noise
  src.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = hz
  filter.Q.value = 0.85
  lfo.frequency.value = speed
  lfo.connect(gain(filter.frequency, depth))
  lfo.start()
  src.connect(filter).connect(gain(panTo(bus, pan), v))
  src.start(0, random() * 3)
  loops.push(src, lfo)
}
// Keep a moving source's loops and short accents on one bus. A finite
// radius softens the pan as the player walks through the source.
function emitter(radius) {
  const stereo = panTo(bed, 0),
    bus = gain(stereo, 0)
  function place(p, yaw, x, y, z, level = 1) {
    const dx = x - p.x,
      dz = z - p.z,
      dy = y - p.y - 1.6
    const square = dx * dx + dy * dy + dz * dz
    const side = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.sqrt(square + 1.44)
    stereo.pan?.setTargetAtTime(0.91 * side, ctx.currentTime, 0.048)
    const v = level / (1 + square / (radius * radius))
    fade(bus, v, 0.078)
    return v
  }
  return { bus, place }
}
// Small air bubbles ring at different pitches just after impact. Reuse
// one bed of irregular, rising pitches at different offsets and speeds.
function trickle(bus, rate, level) {
  if (!bank.has('trickle')) {
    const drops = []
    for (let i = 0; i < 475; i++) {
      const f = 710 + 4396 * random() ** 1.38
      const life = 0.011 + 0.021 * random()
      const amount = 0.013 + 0.049 * random() ** 2
      const start = random() * 2.43
      drops.push([start, life, f, f * (1.03 + 0.39 * random()), amount, 0, 0.00048])
      drops.push([start, 0.82 * life, f * 1.76, f * 0.74, amount * 1.41, 2, 0.00061])
    }
    bank.set('trickle', synth(drops))
  }
  const src = ctx.createBufferSource()
  src.buffer = bank.get('trickle')
  src.loop = true
  src.playbackRate.value = rate
  src.connect(gain(bus, level))
  src.start(0, random() * 2.15)
  loops.push(src)
}
function market() {
  gust(bed, -0.48, 327, 153, 0.098, 0.095)
  gust(bed, 0.63, 1210, 693, 0.073, 0.022)
  const springs = [emitter(5.1), emitter(5.1)]
  for (const { bus } of springs) {
    trickle(bus, 0.826 + 0.08 * random(), 0.632)
    trickle(bus, 1.1 + 0.06 * random(), 0.446)
    gust(bus, -0.15, 924, 396, 0.71, 0.081)
    gust(bus, 0.13, 3690, 867, 0.45, 0.048)
  }
  const mill = emitter(10.5),
    bird = emitter(16)
  trickle(mill.bus, 0.61, 0.41)
  gust(mill.bus, 0.13, 149, 46, 0.362, 0.166)
  gust(mill.bus, -0.12, 494, 255, 0.137, 0.07)
  let last,
    drip = 0,
    call = ctx.currentTime + 2.2
  return (p, yaw, { fountains, wheel, paddle, dove }) => {
    if (!fountains) return
    const t = ctx.currentTime
    for (let i = 0; i < springs.length; i++) {
      const [x, y, z] = fountains[i]
      const s = springs[i]
      const level = s.place(p, yaw, x, y + 0.39, z)
      if (t >= drip && level > 0.31) {
        playAmbient(
          s.bus,
          0,
          [
            [0, 0.106, 837, 2150, 0.054, 0, 0.004],
            [0.034, 0.082, 1723, 2492, 0.026, 0, 0.006],
            [0, 0.16, 3512, 1891, 0.092, 2, 0.012],
          ],
          0.64 + random() * 0.84,
        )
        drip = t + 0.18 + random() * 0.61
      }
    }
    const volume = mill.place(p, yaw, wheel.x, wheel.y, wheel.z)
    if (paddle !== last && last !== undefined && volume > 0.074) {
      playAmbient(
        mill.bus,
        0,
        [
          [0, 0.729, 232, 106, 0.197, 2, 0.06],
          [0.043, 0.84, 1785, 342, 0.126, 2, 0.065],
          [0.014, 0.616, 121, 62, 0.066, 0, 0.035],
          [0.132, 0.809, 277, 352, 0.037, 0, 0.095],
          [0.149, 0.704, 553, 703, 0.013, 0, 0.091],
          [0.292, 0.449, 1292, 653, 0.116, 2, 0.053],
        ],
        0.83 + 0.3 * random(),
      )
    }
    last = paddle
    bird.place(p, yaw, dove.x, dove.y, dove.z)
    if (t > call) {
      playAmbient(
        bird.bus,
        0,
        [
          [0, 0.25, 505, 616, 0.059, 0, 0.044],
          [0.171, 0.63, 569, 404, 0.083, 0, 0.11],
          [0.171, 0.63, 1138, 808, 0.023, 0, 0.092],
          [0.68, 0.44, 371, 328, 0.049, 0, 0.05],
          [1.02, 0.356, 366, 327, 0.049, 0, 0.038],
        ],
        0.86 + random() * 0.18,
      )
      call = t + 8.8 + random() * 9
    }
  }
}
// The escapement advances with the outer planet, even when the view
// is turned away. Wind stays diffuse, the garden and clock stay put.
function observatory() {
  gust(bed, -0.53, 296, 143, 0.12, 0.089)
  gust(bed, 0.68, 827, 395, 0.091, 0.037)
  const clock = emitter(6.7),
    garden = emitter(14),
    owl = emitter(19)
  gust(clock.bus, 0.11, 618, 212, 0.67, 0.06)
  gust(clock.bus, -0.17, 143, 45, 0.34, 0.16)
  const teeth = [
    [0, 0.071, 2900, 790, 0.115, 2, 0.001],
    [0.009, 0.106, 730, 660, 0.044, 0, 0.002],
    [0.044, 0.054, 1033, 1638, 0.046, 2, 0.002],
    [0.046, 0.261, 312, 279, 0.032, 0, 0.006],
  ]
  if (!bank.has('cricket')) {
    const trills = []
    for (let i = 0; i < 5; i++) {
      const f = 3960 + 312 * random()
      const amp = 0.49 + 0.51 * Math.sin((Math.PI * i) / 4)
      const start = i * (0.017 + 0.004 * random())
      trills.push(
        [start, 0.036, f, f + 46, 0.024 * amp, 0, 0.0035],
        [start + 0.0028, 0.034, f * 1.09, f * 0.919, 0.009 * amp, 0, 0.003],
        [start, 0.05, f, f - 360, 0.041 * amp, 2, 0.005],
      )
    }
    bank.set('cricket', synth(trills))
  }
  let last,
    chirp = 0,
    side = 1,
    hoot = ctx.currentTime + 4.8,
    tower = -1
  return (p, yaw, { tooth }) => {
    const now = ctx.currentTime
    const close = clock.place(p, yaw, 0, 3.1, 0)
    if (last !== tooth && last !== undefined && close > 0.056) {
      playAmbient(clock.bus, 0, teeth, tooth % 2 ? 0.92 : 1.068, 0.78)
      if (tooth % 24 === 6) {
        // Three strikes, with the upper partials going quiet first.
        const phrase = tooth % 48 === 6 ? [392, 587.33, 493.88] : [440, 392, 293.66]
        const notes = phrase.flatMap((f, i) => {
          const t = [0, 0.342, 0.894][i]
          return [
            [t, 2.46, f, f * 0.999, 0.081, 0, 0.006],
            [t, 1.72, f * 2.014, f * 2.01, 0.025, 0, 0.009],
            [t, 0.624, f * 3.147, f * 3.129, 0.017, 0, 0.001],
            [t + 0.137, 2.38, f * 0.5, f * 0.501, 0.028, 0, 0.023],
          ]
        })
        playAmbient(clock.bus, 0, notes)
      }
    }
    last = tooth
    if (now >= chirp) {
      side = random() < 0.31 ? -side : side
      const pitch = (side > 0 ? 1.076 : 0.952) + (random() - 0.5) * 0.08
      const count = 1 + Math.floor(random() * 4)
      let delay = 0
      for (let i = 0; i < count; i++) {
        const trill = ctx.createBufferSource()
        trill.buffer = bank.get('cricket')
        trill.playbackRate.value = pitch + 0.024 * random()
        trill.connect(garden.bus)
        accent(trill)
        trill.start(now + delay)
        delay += 0.124 + 0.081 * random()
      }
      chirp = now + delay + 0.51 + random() * 1.78
    }
    garden.place(p, yaw, side * 21.4, 2.7, side * 12)
    if (now >= hoot) {
      tower *= -1
      hoot = now + 12 + random() * 13
      playAmbient(
        owl.bus,
        0,
        [
          [0, 0.62, 438, 312, 0.096, 0, 0.079],
          [0, 0.614, 882, 632, 0.022, 0, 0.082],
          [0.374, 1.12, 426, 323, 0.089, 0, 0.155],
          [0.38, 1.05, 872, 644, 0.024, 0, 0.131],
          [1.04, 0.452, 372, 311, 0.052, 0, 0.046],
        ],
        0.91 + random() * 0.13,
      )
    }
    owl.place(p, yaw, -12 * tower, 8.7, 17 * tower)
  }
}
function drone(bus, hz, volume) {
  const o = ctx.createOscillator()
  o.frequency.value = hz
  o.connect(gain(bus, volume))
  o.start()
  loops.push(o)
}
// The two decks hear the same turbine. Under the bridge the structure
// carries the low harmonics, while the plate cuts out the blade noise.
function geothermal() {
  const rotor = emitter(10.6),
    intake = gain(rotor.bus),
    floor = gain(rotor.bus),
    valve = emitter(10.4),
    winch = emitter(14)
  gust(bed, -0.57, 396, 244, 0.087, 0.076)
  gust(bed, 0.67, 617, 417, 0.111, 0.071)
  gust(floor, -0.04, 176, 43, 0.29, 0.148)
  drone(floor, 58.22, 0.018)
  drone(floor, 116.44, 0.0091)
  drone(floor, 175.02, 0.0052)
  gust(intake, 0, 561, 152, 0.28, 0.092)
  gust(intake, 0.13, 1631, 523, 0.214, 0.036)
  drone(intake, 349.41, 0.0039)
  const pipes = [emitter(5.2), emitter(5.2)]
  for (const vent of pipes) {
    gust(vent.bus, 0.11, 3567, 1266, 0.217, 0.048)
    gust(vent.bus, -0.22, 938, 551, 0.331, 0.059)
  }
  let lastValve, lastHoist
  const tension = [
    [0, 0.694, 143, 487, 0.153, 2, 0.013],
    [0.05, 0.44, 122, 121, 0.052, 0, 0.008],
    [0.048, 1.45, 367, 353, 0.071, 0, 0.005],
    [0.055, 0.68, 1087, 1019, 0.027, 0, 0.006],
    [0.204, 0.29, 617, 818, 0.116, 1, 0.017],
    [0.208, 0.92, 464, 453, 0.033, 0, 0.004],
    [0.544, 2.364, 236, 288, 0.038, 0, 0.227],
    [0.558, 2.634, 470, 576, 0.024, 0, 0.171],
    [0.574, 2.154, 730, 980, 0.078, 2, 0.192],
    [1.056, 1.715, 270, 260, 0.042, 0, 0.163],
    [1.304, 0.517, 2131, 549, 0.182, 2, 0.013],
    [1.31, 2.863, 584, 577, 0.038, 0, 0.013],
    [1.411, 2.134, 293, 286, 0.047, 0, 0.043],
  ]
  const release = [
    [0, 0.164, 191, 114, 0.194, 2, 0.004],
    [0.053, 0.621, 516, 518, 0.017, 0, 0.005],
    [0.097, 0.72, 725, 211, 0.204, 1, 0.078],
    [0.147, 1.53, 2930, 1211, 0.162, 2, 0.072],
    [0.17, 2.43, 5391, 1936, 0.125, 1, 0.119],
    [0.32, 2.57, 1071, 358, 0.118, 1, 0.238],
    [0.606, 1.82, 732, 578, 0.022, 0, 0.247],
    [0.087, 2.05, 302, 271, 0.04, 0, 0.073],
  ]
  return (p, yaw, { blade = 0, hoist, valve: step }) => {
    const cover =
      p.y < 2.6 &&
      ((Math.abs(p.z) < 2.27 && Math.abs(p.x) < 7.5) ||
        (Math.abs(Math.abs(p.x) - 11) < 3.5 && Math.abs(p.z) < 10))
    rotor.place(p, yaw, 0, 6.291, 0)
    const pulse = Math.sin(blade)
    fade(floor, (cover ? 1.63 : 1) + pulse * 0.076, 0.094)
    fade(intake, (cover ? 0.192 : 1) * (0.87 + 0.256 * pulse), 0.034)
    pipes[0].place(p, yaw, 19.25, 4.24, 7.16)
    pipes[1].place(p, yaw, -19.25, 4.24, -7.16)
    winch.place(p, yaw, -10.63, 10.97, 0)
    if (lastHoist !== undefined && hoist !== lastHoist)
      playAmbient(winch.bus, 0, tension, 0.92 + random() * 0.142)
    lastHoist = hoist
    const side = step % 2 ? 1 : -1
    valve.place(p, yaw, 19.25 * side, 4.24, 7.16 * side)
    if (lastValve !== undefined && step !== lastValve)
      playAmbient(valve.bus, 0, release, 0.87 + random() * 0.24)
    lastValve = step
  }
}
// Each trolley carries a rolling hiss. Sound the pin pairs at cable
// joints, muting both ends of the loop while a car is inside the shed.
function fruitYard() {
  const canopy = emitter(7.625)
  gust(canopy.bus, -0.32, 2413, 1134, 0.167, 0.032)
  gust(canopy.bus, 0.47, 813, 546, 0.215, 0.089)
  const places = [
    [-3.7, 6.1, 2.7],
    [4.6, 7, -2.3],
    [-7, 6.1, -7.4],
    [8, 7.2, 7.4],
    [-14, 9.8, 13],
    [10.4, 8, -19],
  ]
  const buses = Array.from({ length: 4 }, (_, i) => {
    const trolley = emitter(9.82)
    gust(trolley.bus, 0, 639 + i * 77, 63, 1.6 + i * 0.13, 0.054)
    gust(trolley.bus, 0, 201, 124, 0.531 + i * 0.114, 0.146)
    return trolley
  })
  const joints = []
  const clack = [
    [0, 0.196, 141, 93, 0.072, 0, 0.003],
    [0, 0.21, 1166, 354, 0.214, 2, 0.003],
    [0.023, 0.288, 503, 173, 0.131, 1, 0.012],
    [0.217, 0.198, 131, 82, 0.076, 0, 0.003],
    [0.221, 0.255, 1211, 367, 0.186, 2, 0.004],
    [0.245, 0.306, 2384, 1368, 0.05, 2, 0.016],
    [0.248, 0.812, 663, 644, 0.013, 0, 0.032],
    [0.249, 0.947, 327, 321, 0.024, 0, 0.021],
  ]
  return (p, yaw, { carriers }) => {
    forest(p, yaw, places)
    canopy.place(p, yaw, 0, 5.21, 0)
    for (let i = 0; i < buses.length; i++) {
      const { x, y, z } = carriers[i]
      const station = Math.max(0, Math.abs(x) - 19.4)
      buses[i].place(p, yaw, x, y, z, Math.max(0, 1 - station * 0.522))
      const joint = Math.floor((x + 3.57) / 7.14)
      if (joints[i] !== undefined && joints[i] !== joint && station === 0)
        playAmbient(buses[i].bus, 0, clack, 0.843 + random() * 0.337)
      joints[i] = joint
    }
  }
}
// The exhibit and the two scanner heads keep time with the scene,
// including when a match pauses or the listener moves mid-sound.
function airPost() {
  const toy = emitter(2.83),
    scanner = [emitter(5.46), emitter(5.46)]
  const lobby = emitter(10.47)
  const wind = gain(bed, 0.61)
  gust(wind, -0.76, 262, 156, 0.146, 0.108)
  gust(wind, 0.67, 403, 228, 0.182, 0.084)
  gust(bed, 0.119, 681, 134, 0.141, 0.024)
  drone(bed, 117.3, 0.0042)
  drone(bed, 86.771, 0.00256)
  gust(toy.bus, 0.084, 762, 97, 1.839, 0.056)
  drone(toy.bus, 238, 0.007)
  const chime = [
    [0, 2.21, 739.99, 739.8, 0.043, 0, 0.006],
    [0, 1.07, 1491, 1493, 0.012, 0, 0.008],
    [0.443, 2.932, 554.4, 554.1, 0.055, 0, 0.007],
    [0.446, 1.722, 1113, 1110, 0.017, 0, 0.005],
    [0.651, 1.759, 132, 116, 0.147, 1, 0.361],
    [0.864, 0.973, 991, 466, 0.106, 2, 0.207],
  ]
  const rollers = [
    [0, 0.233, 218, 124, 0.054, 0, 0.006],
    [0, 0.417, 818, 526, 0.143, 2, 0.016],
    [0.047, 2.562, 144, 278, 0.051, 0, 0.182],
    [0.076, 2.773, 554, 996, 0.16, 2, 0.131],
    [0.107, 2.018, 1957, 2501, 0.041, 2, 0.174],
    [1.168, 0.215, 583, 324, 0.159, 2, 0.006],
    [1.223, 1.499, 273, 162, 0.044, 0, 0.09],
    [1.273, 1.365, 1004, 515, 0.176, 2, 0.076],
    [1.981, 0.171, 771, 298, 0.138, 2, 0.004],
    [1.984, 0.183, 166, 88, 0.042, 0, 0.008],
  ]
  const wheels = [
    [0, 0.103, 1281, 817, 0.139, 2, 0.002],
    [0, 0.162, 424, 362, 0.021, 0, 0.002],
    [0.101, 0.096, 1753, 1165, 0.096, 2, 0.003],
    [0.102, 0.113, 297, 286, 0.014, 0, 0.004],
  ]
  let bell = ctx.currentTime + 4.3,
    side = 1,
    lastTick
  const last = []
  return (p, yaw, { express, copies, railJoint }) => {
    const near = toy.place(p, yaw, express.x, 1.034, express.z)
    if (near > 0.047 && lastTick !== undefined && lastTick !== railJoint)
      playAmbient(toy.bus, 0, wheels, 0.908 + 0.15 * random())
    lastTick = railJoint
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      const r = scanner[i].place(p, yaw, -16.283 * s, 1.156, 20.129 * s)
      if (r > 0.051 && last[i] !== undefined && last[i] !== copies[i])
        playAmbient(scanner[i].bus, 0, rollers)
      last[i] = copies[i]
    }
    if (ctx.currentTime > bell) {
      side = p.z > 0 ? 1 : -1
      bell = ctx.currentTime + 17 + random() * 13
      playAmbient(lobby.bus, 0, chime, side > 0 ? 1 : 0.841)
    }
    lobby.place(p, yaw, -10.3 * side, 3.145, 27.109 * side)
    fade(wind, 0.494 + 0.611 * Math.min(1, Math.abs(p.x) / 19.7), 0.228)
  }
}
function atmosphere(map) {
  if (map === 10) {
    const springs = [emitter(7), emitter(7)]
    for (const { bus } of springs) {
      trickle(bus, 0.78 + random() * 0.19, 0.57)
      gust(bus, 0.12, 1740, 672, 0.47, 0.061)
    }
    scenery = (p, yaw) => {
      springs[0].place(p, yaw, 0, 1.54, -12.9)
      springs[1].place(p, yaw, 0, 1.54, 12.9)
    }
  }
  if (map === 9) scenery = airPost()
  if (map === 8) scenery = fruitYard()
  if (map === 7) scenery = geothermal()
  if (map === 6) scenery = observatory()
  if (map === 5) scenery = market()
  if (map === 0 || map === 4) {
    surfPan = panTo(bed, 0)
    surf = gain(surfPan, map === 4 ? 1 : 0.5)
    gust(surf, -0.42, 830, 625, 0.156, 0.112)
    gust(surf, 0.62, 468, 326, 0.116, 0.112)
    gust(surf, 0.25, 2300, 1620, 0.151, 0.035)
    if (map === 0) {
      const wind = gain(bed, 0.74)
      gust(wind, -0.47, 380, 165, 0.093, 0.14)
      gust(wind, 0.64, 1320, 370, 0.066, 0.069)
    } else {
      gullPan = panTo(bed, 0)
      bellPan = panTo(bed, 0)
      bell = null
    }
  }
  if (map === 3) {
    railPan = panTo(bed, 0)
    rail = gain(railPan, 0)
    railTone = ctx.createOscillator()
    railTone.frequency.value = 83
    railTone.connect(gain(rail, 0.072))
    railTone.start()
    loops.push(railTone)
    lastJoint = undefined
    gust(rail, 0, 186, 78, 1.64, 0.47)
    gust(rail, 0, 1210, 430, 0.49, 0.17)
    rainFilter = ctx.createBiquadFilter()
    rainFilter.type = 'lowpass'
    rainFilter.Q.value = -4
    rainFilter.frequency.value = 15500
    rainFilter.connect(bed)
    rain = gain(rainFilter)
    gust(rain, -0.54, 4700, 570, 0.16, 0.058)
    gust(rain, 0.71, 2460, 310, 0.13, 0.071)
    gust(rain, 0, 570, 210, 0.114, 0.093)
  }
  if (map === 1) {
    motorPan = panTo(bed, 0)
    motor = gain(motorPan)
    gust(motor, 0.26, 244, 48, 0.24, 0.126)
    gust(motor, -0.16, 920, 173, 1.73, 0.037)
    // Machinery and a slow beating pair under the Foundry vents.
    for (const [hz, v, pan] of [
      [60, 0.018, -0.22],
      [60.46, 0.01, 0.28],
      [120, 0.009, 0.14],
      [180.4, 0.003, -0.35],
    ]) {
      drone(panTo(motor, pan), hz, v)
    }
  }
  if (map === 3 || map === 4) {
    const currentBed = bed
    const call = () => {
      if (bed !== currentBed) return
      const harbor = map === 4
      const bus = harbor ? gullPan : rain
      playAmbient(
        bus,
        harbor ? 0 : random() * 1.44 - 0.72,
        harbor
          ? [
              [0, 0.37, 1110, 1480, 0.063, 0, 0.11],
              [0.11, 0.52, 1425, 679, 0.062, 0, 0.06],
              [0.12, 0.43, 2830, 1320, 0.018, 0, 0.11],
              [0.49, 0.33, 1360, 1060, 0.031, 0, 0.07],
            ]
          : [
              [0, 1.81, 209, 60, 0.32, 1, 0.061],
              [0.15, 3.4, 106, 33, 0.43, 1, 0.126],
              [0.54, 1.68, 470, 61, 0.19, 2, 0.076],
              [0.86, 3.2, 139, 41, 0.38, 1, 0.28],
              [1.34, 3.4, 96, 37, 0.39, 1, 0.34],
            ],
        0.82 + random() * 0.23,
      )
      songs = setTimeout(call, (harbor ? 8500 : 12100) + random() * 9000)
    }
    songs = setTimeout(call, 2300 + random() * 3800)
  }
  if (map === 2 || map === 8) {
    const wind = map === 2 ? bed : gain(bed, 0.465)
    gust(wind, -0.38, 770, 310, 0.118, 0.083)
    gust(wind, 0.56, 2980, 1120, 0.133, 0.04)
    wrenPan = panTo(bed, 0)
    perch = null
    nextSong = ctx.currentTime + 0.8 + random() * 1.45
  }
}
// Pick a nearby fork, then hold that position through the three chirps.
// Turning mid-song moves the bird continuously across the stereo field.
function forest(p, yaw, perches) {
  const now = ctx.currentTime
  const sing = now >= nextSong
  if (sing) {
    const start = Math.floor(random() * perches.length)
    for (let i = 0; i < perches.length; i++) {
      perch = perches[(start + i) % perches.length]
      if (Math.hypot(perch[0] - p.x, perch[2] - p.z) < 18) break
    }
  }
  if (!perch) return
  const dx = perch[0] - p.x,
    dz = perch[2] - p.z,
    distance = Math.hypot(dx, dz, perch[1] - p.y - 1.6)
  const pan = (0.88 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / Math.max(1, distance)
  if (!sing) {
    wrenPan.pan?.setTargetAtTime(pan, now, 0.032)
    return
  }
  wrenPan.pan?.setValueAtTime(pan, now)
  if (!bank.has('wren'))
    bank.set(
      'wren',
      synth([
        [0, 0.158, 2390, 3850, 0.057, 0, 0.039],
        [0.043, 0.139, 3400, 2010, 0.036, 0, 0.009],
      ]),
    )
  const rate = 0.75 + random() * 0.51
  const volume = gain(wrenPan, 1.5 / (1 + 0.041 * distance))
  for (const delay of [0, 0.14, 0.28 + random() * 0.1]) {
    const voice = ctx.createBufferSource()
    voice.buffer = bank.get('wren')
    voice.playbackRate.value = rate + random() * 0.09
    voice.connect(volume)
    accent(voice)
    voice.start(now + delay)
  }
  nextSong = now + 5.4 + random() * 8.7
}
// Schedule long, infrequent sounds on the audio thread. A wave and a
// thunderclap can each span hundreds of thousands of samples. Their noise
// layers can all read the same looping buffer at different offsets.
function playAmbient(bus, pan, layers, rate = 1, volume = 1) {
  if (!audible() || !bed) return
  const output = panTo(bus, pan),
    now = ctx.currentTime
  for (const [offset, duration, f, to, level, texture, attack] of layers) {
    const start = now + offset / rate,
      end = start + duration / rate
    const envelope = gain(output, 0)
    const peak = volume * level
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(
      peak * Math.exp((-6 * attack) / duration),
      start + attack / rate,
    )
    envelope.gain.exponentialRampToValueAtTime(peak * 0.00248, end)
    let voice, frequency
    if (texture) {
      const filter = ctx.createBiquadFilter()
      filter.type = texture === 2 ? 'bandpass' : 'lowpass'
      filter.Q.value = texture === 2 ? 0.92 : -3
      voice = ctx.createBufferSource()
      voice.loop = true
      voice.buffer = noise
      voice.connect(filter).connect(envelope)
      frequency = filter.frequency
    } else {
      voice = ctx.createOscillator()
      voice.connect(envelope)
      frequency = voice.frequency
    }
    frequency.setValueAtTime(f * rate, start)
    frequency.exponentialRampToValueAtTime(to * rate, end)
    accent(voice)
    if (texture) voice.start(start, random() * noise.duration)
    else voice.start(start)
    voice.stop(end)
  }
}
// Sounds tied to the waterline stay on the ambience bus. The two shores
// crossfade continuously, without jumping from one ear to the other at midfield.
function waterfront(p, yaw, gull, buoys) {
  const clock = ctx.currentTime
  const near = Math.min(1, Math.abs(p.z) / 27)
  const pan = (Math.sin(yaw) * p.z) / -27
  if (zone === 0) {
    // The upper walkways clear the perimeter wall and expose more spray.
    const height = Math.min(1, Math.max(0, p.y) / 5)
    fade(surf, 0.31 + near * near * (0.82 + height * 0.35), 0.21)
    surfPan.pan?.setTargetAtTime(0.67 * pan, clock, 0.14)
    return
  }
  const swell = 0.89 + 0.11 * Math.sin(clock * 1.04) + 0.065 * Math.sin(clock * 1.51)
  fade(surf, (0.33 + near * near * 1.09) * swell, 0.18)
  surfPan.pan?.setTargetAtTime(0.56 * pan, clock, 0.12)
  if (gull && gullPan.pan) {
    // Keep the call locked to the gliding lead bird through a camera turn.
    const x = gull.x - p.x,
      z = gull.z - p.z
    const side = (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.hypot(x, z, gull.y - p.y)
    gullPan.pan.setTargetAtTime(0.86 * side, clock, 0.053)
  }
  if (nextWave < clock && near > 0.56) {
    playAmbient(
      surf,
      random() * 1.35 - 0.675,
      [
        [0, 1.6, 111, 360, 0.29, 1, 0.29],
        [0.12, 1.62, 281, 771, 0.19, 1, 0.35],
        [0.31, 1.51, 3700, 1080, 0.116, 2, 0.24],
        [0.39, 0.75, 5110, 4330, 0.043, 2, 0.17],
        [0.54, 2.19, 940, 350, 0.132, 1, 0.3],
        [0.87, 1.91, 2110, 4510, 0.034, 2, 0.32],
      ],
      0.83 + 0.27 * random(),
      near * 0.84,
    )
    nextWave = clock + 1.65 + random() * 2.94
  }
  // Keep following the sounding buoy through the long decay, including
  // when the listener turns away from the water while the bell is ringing.
  const ring = buoys && nextBuoy < clock && near > 0.62
  if (ring) bell = buoys[p.z > 0 ? 0 : 1]
  if (!bell) return
  const dx = bell.x - p.x,
    dz = bell.z - p.z,
    distance = Math.hypot(dx, dz)
  const side = (0.79 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / distance
  if (ring) {
    bellPan.pan?.setValueAtTime(side, clock)
    playAmbient(
      bellPan,
      0,
      [
        [0, 0.21, 1200, 430, 0.093, 1, 0.003],
        [0.002, 3.8, 427, 426, 0.039, 0, 0.007],
        [0.005, 2.5, 841, 840, 0.019, 0, 0.009],
        [0.001, 1.57, 1152, 1149, 0.014, 0, 0.006],
        [0.007, 2.8, 433, 431, 0.016, 0, 0.011],
      ],
      1,
      1.37 / (1 + 0.031 * distance),
    )
    nextBuoy = clock + 13 + random() * 11
  } else bellPan.pan?.setTargetAtTime(side, clock, 0.053)
}
// The train and the listener share the same scene coordinates. A single
// moving stereo bus carries the motor, wheel rhythm and pitched rail hiss.
export function listen(p, yaw, scene, stamina = 100) {
  if (!audible() || !bed || ctx.currentTime < acousticTick) return
  acousticTick = ctx.currentTime + 0.039
  if (stamina < 36 && ctx.currentTime > nextBreath) {
    const effort = (36 - stamina) / 36
    if (!bank.has('exhale'))
      bank.set(
        'exhale',
        synth([
          [0, 0.81, 930, 2150, 0.13, 2, 0.115],
          [0.06, 0.67, 485, 811, 0.113, 1, 0.097],
          [0.4, 0.97, 1760, 612, 0.185, 1, 0.091],
          [0.44, 1.07, 562, 303, 0.21, 1, 0.12],
        ]),
      )
    const breath = ctx.createBufferSource()
    breath.buffer = bank.get('exhale')
    breath.playbackRate.value = 0.93 + random() * 0.11 + effort * 0.085
    breath.connect(gain(bed, 0.24 + 0.48 * effort))
    accent(breath)
    breath.start()
    nextBreath = ctx.currentTime + 1.37 - 0.32 * effort
  }
  if (scenery) return scenery(p, yaw, scene)
  const { train, sheltered, vents, gull, perches, buoys } = scene
  if (zone === 2 && perches) return forest(p, yaw, perches)
  if (indoors && vents) {
    // Crossfade all four rotors. Passing the middle of a bay should not
    // make the nearest source jump abruptly to the opposite wall.
    let power = 0,
      side = 0
    for (const v of vents) {
      const x = v.x - p.x,
        z = v.z - p.z
      const d = Math.hypot(x, z, v.y - p.y - 1.6)
      const weight = 1 / (1 + 0.041 * d * d)
      power += weight
      side += (weight * (x * Math.cos(yaw) - z * Math.sin(yaw))) / d
    }
    motorPan.pan?.setTargetAtTime((0.88 * side) / (power + 0.075), ctx.currentTime, 0.086)
    fade(motor, 0.57 + 1.31 * power, 0.14)
    return
  }
  if (zone === 4 || zone === 0) return waterfront(p, yaw, gull, buoys)
  if (!train || zone !== 3) return
  const dx = train.x + 9.47 - p.x,
    dz = train.z - p.z
  const distance = Math.hypot(dx, dz, train.y - p.y - 1.6)
  const pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance
  if (railPan.pan) railPan.pan.setTargetAtTime(0.91 * pan, ctx.currentTime, 0.074)
  const level = Math.max(0, 1 - distance / 43) ** 2
  fade(rail, level, 0.14)
  railTone.frequency.setTargetAtTime(84 + (9 * dx) / distance, ctx.currentTime, 0.084)
  const covered = sheltered(p)
  fade(rain, covered ? 0.59 : 1, 0.15)
  rainFilter.frequency.setTargetAtTime(covered ? 1740 : 15500, ctx.currentTime, 0.11)
  // Each carriage has two bogies. Their unequal spacing gives the rail
  // joints a paired rhythm that stays in phase through a pause.
  const joint = Math.floor((train.x - 2.9) / 9.47) + Math.floor((train.x + 2.9) / 9.47)
  const crossed = lastJoint !== undefined && lastJoint !== joint
  lastJoint = joint
  if (level > 0.024 && crossed) {
    if (!bank.has('wheel'))
      bank.set(
        'wheel',
        synth([
          [0, 0.21, 720, 162, 0.47, 1],
          [0.014, 0.205, 183, 94, 0.23],
          [0.064, 0.172, 1150, 239, 0.37, 2],
          [0.095, 0.29, 351, 327, 0.052],
        ]),
      )
    const click = ctx.createBufferSource()
    click.buffer = bank.get('wheel')
    click.playbackRate.value = 0.97 + random() * 0.06
    click.connect(rail)
    accent(click)
    click.start()
  }
}
function impulse(indoor) {
  const sr = ctx.sampleRate,
    b = ctx.createBuffer(2, (sr * (indoor ? 0.79 : 0.45)) | 0, sr)
  for (let c = 0; c < 2; c++) {
    const a = b.getChannelData(c)
    let low = 0
    for (let i = Math.round(sr * (indoor ? 0.019 : 0.062)); i < a.length; i++) {
      low += 0.32 * (random() * 2 - 1 - low)
      a[i] = low * Math.exp((-6 * i) / a.length) * (indoor ? 0.029 : 0.018)
    }
    const taps = indoor
      ? [
          [0.023, 0.17],
          [0.047, 0.12],
          [0.068, 0.08],
          [0.115, 0.055],
        ]
      : [
          [0.084, 0.085],
          [0.156, 0.055],
          [0.226, 0.031],
        ]
    for (const [time, amount] of taps) {
      let index = Math.round((time + random() * 0.01) * sr)
      for (let i = 0; i < 80; i++) a[index + i] += amount * 0.3 * Math.exp(-i / 12)
    }
  }
  return b
}
export let awaitingInput = false
let device, waking, wakeRequested
export function suspend() {
  wakeRequested = false
  if (!device || (sleeping && !waking)) return
  sleeping = true
  ensemble?.stop()
  if (ctx) mix()
  for (const voice of voices) voice.stop()
  device.suspend().catch(() => {})
}
function wake(gesture = false) {
  if (!volumeLevel || document.hidden || !device) return
  // A gamepad can start a match before the browser admits audio.
  const activated = navigator.userActivation?.hasBeenActive ?? gesture
  if (!ctx && device.state !== 'running' && !activated) return
  wakeRequested = true
  if (waking) return waking
  if (!sleeping && device.state === 'running') {
    if (!ctx) connect(device)
    return
  }
  sleeping = true
  waking = device.resume()
    .then(() => {
      if (!wakeRequested || document.hidden || device.state !== 'running') return
      sleeping = awaitingInput = false
      if (!ctx) connect(device)
      else mix(0.14)
    }, () => {
      awaitingInput = true
    })
    .finally(() => {
      waking = null
    })
  return waking
}
export function init() {
  if (!volumeLevel || document.hidden) return
  if (device) return wake()
  try {
    device = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
  } catch {
    return
  }
  const unlock = (event) => {
    if (event.isTrusted && !event.repeat) wake(true)
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])
    addEventListener(type, unlock, true)
  awaitingInput = device.state !== 'running'
  return wake()
}
function connect(device) {
  awaitingInput = false
  ctx = device
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -9
  limiter.knee.value = 8
  limiter.ratio.value = 9
  limiter.attack.value = 0.003
  limiter.release.value = 0.16
  // The compressor has a finite attack. Preserve the quiet part of the
  // mix exactly while rounding the few simultaneous transients above it.
  const ceiling = ctx.createWaveShaper()
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => {
    const x = i / 512 - 1,
      excess = Math.abs(x) - 0.63
    return excess <= 0 ? x : Math.sign(x) * (0.63 + 0.16 * Math.tanh(excess / 0.16))
  })
  limiter.connect(ceiling).connect(ctx.destination)
  master = gain(limiter, volumeLevel)
  world = gain(master)
  ui = gain(master, cues)
  screened = ctx.createBiquadFilter()
  screened.type = 'lowpass'
  screened.frequency.value = 1280
  screened.Q.value = 0.2
  screened.connect(world)
  air(running, zone)
}
export function air(on, map = zone) {
  if (!on) ensemble?.stop()
  running = on
  if (zone !== map && ctx) nextBuoy = ctx.currentTime + 2.5
  zone = map
  indoors = map === 1 || map === 10
  if (!ctx) return
  if (ctx.createConvolver) {
    const i = +indoors
    rooms[i] ??= impulse(indoors)
    if (space?.buffer !== rooms[i]) {
      if (space) {
        world.disconnect(space)
        space.disconnect()
      }
      space = ctx.createConvolver()
      space.normalize = false
      space.buffer = rooms[i]
      world.connect(space).connect(master)
    }
  }
  mix(0.14)
}
// Each layer specifies onset, length, start and end frequency, gain and texture.
// Texture 0 is a swept sine. 1 and 2 are soft and bright filtered noise.
function synth(layers, limit = 48000) {
  // The recipes top out below 8 kHz. Higher-rate output devices can
  // resample these cached cues without doubling first-play work.
  const sr = Math.min(limit, ctx.sampleRate)
  const b = ctx.createBuffer(1, Math.ceil(sr * Math.max(...layers.map((l) => l[0] + l[1]))), sr)
  const a = b.getChannelData(0)
  const step = tau / sr
  for (const [offset, duration, f, end, level, texture = 0, attack = 0.0015] of layers) {
    const n = Math.floor(duration * sr),
      start = Math.floor(offset * sr),
      bend = Math.pow(end / f, 1 / n),
      fade = Math.exp(-6 / n),
      rise = sr * attack
    let phase = 0,
      low = 0,
      slow = 0,
      hz = f,
      amplitude = level
    for (let j = 0; j < n; j++, hz *= bend, amplitude *= fade) {
      let x
      if (texture) {
        const k = Math.min(0.93, hz * step)
        low += k * (random() * 2 - 1 - low)
        slow += k * 0.29 * (low - slow)
        x = texture === 2 ? low - slow : low
      } else {
        phase += step * hz
        x = Math.sin(phase)
      }
      a[start + j] += amplitude * x * (j < rise ? j / rise : 1)
    }
  }
  return b
}
function play(id, layers, v = 1, p = 0, rate = 1, delay = 0, dry = false, blocked = false) {
  if (!audible() || v < 0.008 || (dry && !cues)) return
  if (voices.size >= 48 || (voices.size >= 32 && v < 0.4)) return
  if (!bank.has(id)) bank.set(id, synth(layers))
  const s = ctx.createBufferSource(),
    amp = gain(panTo(dry ? ui : blocked ? screened : world, p), v)
  s.buffer = bank.get(id)
  s.playbackRate.value = rate
  s.connect(amp)
  voices.add(s)
  s.onended = () => {
    voices.delete(s)
    s.disconnect()
    amp.disconnect()
  }
  s.start(ctx.currentTime + delay)
}
function note(f, d, v, l = 0) {
  play(
    'n' + f + '/' + d,
    [
      [0, d, f, f, 0.82, 0, 0.004],
      [0, d * 0.48, f * 2.01, f * 2, 0.18],
      [0, d * 0.8, f * 0.997, f, 0.18],
    ],
    v,
    0,
    1,
    l,
    true,
  )
}
export function tone(f = 610, d = 0.08, v = 0.12, l = 0) {
  note(f, d, v, l)
}
// Story cues use the interface bus so a silent score does not hide
// puzzle feedback. The score itself shares the master peak limiter.
export function score(index = -1, progress = 0, elapsed = 0) {
  if (!audible() || !music || index < 0 || (index < 6 && !running)) {
    ensemble?.stop()
    return
  }
  ensemble ??= conductor(ctx, master, synth, gain, fade, panTo)
  ensemble.play(index, progress, music, elapsed)
}
export function page() {
  play(
    'fold',
    [
      [0, 0.163, 3180, 1050, 0.133, 2, 0.026],
      [0.014, 0.121, 324, 161, 0.144, 1, 0.008],
      [0.082, 0.297, 696, 4644, 0.123, 2, 0.06],
      [0.152, 0.16, 1439, 560, 0.241, 1, 0.013],
      [0.165, 0.221, 183, 119, 0.082],
    ],
    0.53,
    0,
    0.91 + 0.11 * random(),
    0,
    true,
  )
}
const scale = [0, 4, 7, 9, 12, 14, 16, 19]
function glass(key, v, delay = 0, pan = 0) {
  play(
    'glass',
    [
      [0, 1.417, 587.33, 587.33, 0.721, 0, 0.003],
      [0, 0.81, 1180, 1172, 0.114, 0, 0.004],
      [0.003, 1.692, 582, 587, 0.248, 0, 0.023],
      [0, 0.19, 2524, 2422, 0.127, 0, 0.002],
      [0, 0.16, 4723, 417, 0.094, 2],
    ],
    v,
    pan,
    2 ** (key / 12),
    delay,
    true,
  )
}
// A rising hum and the lower answer from above the aqueduct. The same
// breath and overtones carry the six notes the couriers play together.
export function whaleCall(n, mother = false) {
  const pitch = [7, 0, 9, 4, 12, 0][n]
  const pan = n % 2 ? 0.283 : -0.283
  play(
    'skyCall',
    [
      [0, 1.48, 423, 639, 0.169, 2, 0.123],
      [0.021, 0.381, 184, 296, 0.484, 0, 0.143],
      [0.131, 0.476, 390, 583, 0.213, 0, 0.134],
      [0.278, 1.64, 294, 288, 0.493, 0, 0.161],
      [0.281, 1.44, 296, 293, 0.214, 0, 0.169],
      [0.296, 1.21, 588, 576, 0.181, 0, 0.198],
      [0.341, 0.984, 886, 859, 0.088, 0, 0.167],
      [0.56, 1.279, 706, 182, 0.122, 1, 0.171],
    ],
    mother ? 0.663 : 0.516,
    pan,
    2 ** (pitch / 12) * (mother ? 0.517 : 1),
    0,
    true,
  )
  glass(pitch, mother ? 0.059 : 0.098, 0.018, pan)
  glass(pitch + 12, 0.047, 0.488, -pan)
}
export function songbell(n, wait = 0) {
  const pitch = [0, 4, 7][n]
  glass(pitch, 0.207, wait, (n - 1) * 0.372)
  glass(pitch - 12, 0.128, wait + 0.007, -0.078)
}
export function guide() {
  play(
    'whistle',
    [
      [0, 0.28, 989, 1540, 0.18, 0, 0.014],
      [0.071, 0.29, 1321, 967, 0.143, 0, 0.017],
      [0.128, 0.32, 986, 1011, 0.071],
    ],
    0.64,
    0.17,
    1,
    0,
    true,
  )
}
export function letter(kind, n) {
  const pitch = scale[n % scale.length]
  if (kind === 'letter' || kind === 'secret' || kind === 'box') page()
  if (kind === 'shell') {
    // Air drawn through a shell, with a second, slightly sharp overtone.
    play(
      'conch',
      [
        [0, 2.58, 481, 267, 0.593, 1, 0.151],
        [0.071, 1.748, 1391, 513, 0.259, 2, 0.14],
        [0.037, 2.219, 280, 294, 0.344, 0, 0.212],
        [0.113, 1.651, 576, 593, 0.127, 0, 0.162],
        [0.27, 1.193, 1618, 720, 0.176, 1, 0.28],
      ],
      0.63,
      (n - 1) * 0.235,
      2 ** (pitch / 12),
      0,
      true,
    )
    glass(pitch + 12, 0.065, 0.28)
    return
  }
  if (kind === 'bee')
    play(
      'buzz',
      [
        [0, 0.432, 246, 428, 0.06, 0, 0.06],
        [0.012, 0.422, 487, 858, 0.028, 0, 0.06],
        [0.027, 0.42, 713, 1219, 0.023, 0, 0.11],
      ],
      0.86,
      n % 2 ? -0.48 : 0.48,
      1,
      0,
      true,
    )
  if (kind === 'dew')
    play(
      'drip',
      [
        [0, 0.146, 618, 2453, 0.185, 0, 0.007],
        [0.02, 0.067, 1253, 3711, 0.081],
      ],
      0.87,
      -0.16,
      2 ** (pitch / 24),
      0,
      true,
    )
  glass(pitch, 0.135, 0.021, -0.162)
  glass(pitch + 7, 0.086, 0.131, 0.139)
  if (kind === 'keeper' || kind === 'secret') {
    const call = kind === 'keeper' ? [4, 9, 12, 7, 16, 19, 12] : [12, 16, 19]
    call.forEach((key, i) => glass(key, 0.109, 0.26 + i * 0.154, i % 2 ? 0.42 : -0.39))
    if (kind === 'keeper') glass(-12, 0.105, 0.454)
  }
}
export function menu(kind) {
  if (!ctx) return
  if (kind === 'hover') {
    if (ctx.currentTime < nextHover) return
    nextHover = ctx.currentTime + 0.065
    play(
      'hover',
      [
        [0, 0.036, 3100, 900, 0.13, 2],
        [0, 0.045, 1060, 920, 0.034],
      ],
      0.68,
      0,
      1,
      0,
      true,
    )
  } else {
    play(
      'tap',
      [
        [0, 0.056, 3600, 920, 0.24, 2],
        [0.009, 0.098, 340, 114, 0.12],
        [0.027, 0.06, 1720, 880, 0.13, 2],
      ],
      0.89,
      0,
      kind === 'back' ? 0.78 : 1,
      0,
      true,
    )
  }
}
// Classic resolves on Edge. Marathon climbs two octaves before the Crown.
const shortRun = [294, 330, 370, 440, 494, 587, 659, 740, 880]
const longRun = [
  220, 247, 277, 294, 330, 370, 392, 440, 494, 554, 587, 659, 740, 784, 831, 880, 988, 1109, 1175,
]
export function promote(points, total = 10) {
  const pitch = (total === 20 ? longRun : shortRun)[points - 1]
  if (!pitch) return
  note(pitch / 2, 0.21, 0.115, 0.084)
  note(pitch, 0.31, 0.104, 0.162)
  if (points === total - 1) note(1320, 0.52, 0.074, 0.29)
}
export function round(result, final = false) {
  const notes =
    result === undefined
      ? [294, 440]
      : result === 0
        ? [440, 554, 659]
        : result === 1
          ? [330, 294, 220]
          : [330, 330]
  if (final) {
    const victory = result === 0
    const root = victory ? 110 : 82.41
    // Short stereo cadence with a soft mallet transient and a sustained fifth.
    for (const side of [-1, 1]) {
      play(
        'cadence' + side + root,
        [
          [0, 1.48, root * 1.004, root, 0.29, 0, 0.021],
          [0.02, 1.36, root * (1.5 + side * 0.006), root * 1.5, 0.112, 0, 0.039],
          [0.167, 1.47, root * (3 + side * 0.013), root * 3, 0.144, 0, 0.054],
          [0.35, 1.15, root * (4 + side * 0.007), root * 4, 0.125, 0, 0.073],
          [0.326, 0.85, 5000, 375, 0.081, 2, 0.03],
          [0.465, 1.12, root * 6.01, root * 6, 0.057, 0, 0.092],
        ],
        0.68,
        side * 0.67,
        1,
        0.013 * (side + 1),
        true,
      )
    }
    notes.push(victory ? 880 : 165)
  }
  notes.forEach((f, i) => note(f, i === notes.length - 1 ? 0.78 : 0.32, 0.115, i * 0.114))
  play(
    'round',
    [
      [0, 0.54, 132, 48, 0.25],
      [0.008, 0.39, 2800, 410, 0.12, 2, 0.04],
    ],
    0.83,
    0,
    1,
    0,
    true,
  )
}
export function shot(k = 2, v = 1, p = 0) {
  const variant = random() < 0.5 ? 0 : 1,
    rate = 0.963 + random() * 0.074
  if (!k) {
    // The quiet harmonic reaches its crest with the hand, 80 ms in.
    play(
      'swish',
      [
        [0, 0.29, 2400, 340, 0.47, 2, 0.038],
        [0.012, 0.3, 490, 105, 0.23, 1, 0.049],
        [0.053, 0.32, 950, 880, 0.102, 0, 0.027],
        [0.058, 0.21, 1420, 1318, 0.045, 0, 0.021],
      ],
      v,
      p,
      rate,
    )
    return
  }
  const voice = weapons[k]?.voice
  if (voice) {
    // A short noisy attack and a different pitched tail on each arcade voice.
    // Share the samples between near and distant plays. Distance only changes gain.
    const w = weapons[k]
    const tail = w.burst ? 0.086 : w.wind ? 0.31 : w.side ? 0.17 : 0.13
    play(
      'chime-' + k + ':' + variant,
      [
        [0, 0.043, 4912, 835, 0.381, 2, 0.0011],
        [0, 0.089, voice * 0.49, 62, 0.46],
        [0.006, 0.126, 662, 171, 0.554, 1],
        [0.009, tail, voice * 1.52, voice, 0.22, 0, 0.004],
        [0.023, tail * 0.89, voice * 2.02, voice * 1.5, 0.086, 0, 0.016],
        [0.071, tail + 0.112, 828, 284, 0.158, 1, 0.014],
      ],
      v,
      p,
      rate,
    )
    return
  }
  const f = [1, 1.3, 1.07, 0.76, 0.91, 1.19, 0.85, 0.69, 1.44, 0.98][k] || 1
  const far = v < 0.38
  play(
    'report' + k + variant + far,
    [
      [0, 0.054, far ? 1460 : 7200, 1040, far ? 0.47 : 0.73, 2, 0.00038],
      [0.001, 0.21 / f, (far ? 840 : 1430) * f, 156, 0.98, 1],
      [0.001, 0.2 / f, 167 * f, 43, 0.4],
      [0.009, 0.18, 740, 175, 0.48, 2],
      [0.032, 0.15, far ? 1350 : 4230, 410, 0.28, 2],
      [0.052, 0.46 / f, 950, 290, 0.36, 1, 0.01],
      [0.074, 0.094, far ? 1400 : 3100, 870, 0.14, 2],
      [0.106, 0.32, 700, 185, 0.24, 1, 0.016],
    ],
    v,
    p,
    rate,
  )
}
// Each contact has a low heel, a softer forefoot and a surface-specific tail.
// Share the recipes. Only the two noise variations per material are synthesized.
const sole = [
  [0, 0.19, 342, 88, 0.58, 1, 0.006],
  [0.004, 0.162, 119, 55, 0.186, 0, 0.005],
  [0.014, 0.126, 1950, 580, 0.16, 2],
  [0.061, 0.17, 1140, 345, 0.26, 2, 0.012],
  [0.046, 0.162, 420, 138, 0.42, 1, 0.009],
]
const steps = {
  carpet: [
    [0, 0.184, 317, 87, 0.474, 1, 0.012],
    [0.013, 0.172, 101, 45, 0.126, 0, 0.013],
    [0.037, 0.166, 741, 302, 0.237, 2, 0.034],
    [0.078, 0.131, 1264, 633, 0.187, 2, 0.027],
    [0.107, 0.086, 1800, 1380, 0.089, 2, 0.022],
  ],
  stone: [...sole, [0.028, 0.178, 3860, 620, 0.104, 2], [0.071, 0.086, 1700, 910, 0.135, 2]],
  metal: [
    ...sole,
    [0, 0.14, 4800, 1250, 0.29, 2],
    [0.004, 0.235, 474, 467, 0.058],
    [0.01, 0.263, 728, 724, 0.029],
    [0.022, 0.42, 283, 278, 0.034, 0, 0.007],
  ],
  wood: [
    ...sole,
    [0.007, 0.148, 227, 174, 0.13],
    [0.024, 0.18, 1350, 690, 0.24, 2],
    [0.044, 0.31, 148, 139, 0.062, 0, 0.005],
    [0.091, 0.14, 711, 505, 0.13, 1, 0.012],
  ],
  // A duller heel than stone, followed by grit rolling under the toe.
  dirt: [
    ...sole,
    [0.009, 0.131, 520, 164, 0.23, 1],
    [0.016, 0.077, 2510, 930, 0.28, 2, 0.006],
    [0.043, 0.052, 4720, 1860, 0.12, 2],
    [0.071, 0.118, 3300, 820, 0.29, 2, 0.018],
    [0.098, 0.046, 5120, 2520, 0.09, 2],
  ],
  grass: [
    ...sole,
    [0.008, 0.16, 2920, 975, 0.18, 2, 0.01],
    [0.025, 0.22, 4800, 2300, 0.116, 2, 0.014],
    [0.067, 0.21, 2200, 640, 0.21, 2, 0.02],
    [0.108, 0.11, 5530, 2710, 0.098, 2],
  ],
  wet: [
    ...sole,
    [0.009, 0.171, 4700, 1310, 0.21, 2, 0.015],
    [0.065, 0.155, 2180, 5910, 0.117, 2, 0.023],
    [0.113, 0.089, 1230, 1920, 0.021, 0, 0.009],
    [0.084, 0.102, 890, 1540, 0.039, 0, 0.005],
    [0.157, 0.082, 1660, 2820, 0.024],
  ],
}
const rustle = [
  [0, 0.242, 1730, 740, 0.14, 2, 0.042],
  [0.047, 0.21, 3700, 1280, 0.074, 2, 0.037],
  [0.131, 0.125, 880, 413, 0.093, 1, 0.015],
]
export function step(v, p = 0, surface = 'stone', foot = 0, blocked = false) {
  if (surface === 'grass') v *= 0.78
  if (surface === 'dirt') v *= 0.87
  if (foot) {
    p = foot * 0.135
    if (v > 0.49) play('cloth' + foot, rustle, 0.62 * v, -p * 1.44, 0.84 + random() * 0.32, 0.036)
  }
  play(
    'sole' + surface + (random() < 0.5 ? 0 : 1),
    steps[surface] || steps.stone,
    v * (blocked ? 0.49 : 0.87),
    p,
    0.91 + random() * 0.17,
    0,
    false,
    blocked,
  )
}
export function takeoff(surface) {
  step(0.51, 0, surface)
  play('lift', rustle, 0.77, -0.13, 1.21)
}
export function land(surface, speed, level = 1, pan, blocked = false) {
  const weight = Math.min(1.18, speed / 7)
  step(1.06 * weight * level, pan ?? -0.09, surface, 0, blocked)
  const impact = weight * level * (blocked ? 0.56 : 1)
  play(
    'land',
    [
      [0, 0.26, 110, 42, 0.25],
      [0.024, 0.285, 690, 120, 0.58, 1],
      [0.056, 0.23, 130, 51, 0.12],
      [0.09, 0.19, 1850, 380, 0.23, 2],
    ],
    0.91 * impact,
    pan ?? 0.1,
    1.17 - 0.17 * weight,
    0,
    false,
    blocked,
  )
  play('settle', rustle, 0.82 * impact, pan ?? 0.19, 0.77, 0.079, false, blocked)
}
export function click(stage = 0) {
  play(
    'gear',
    [
      [0, 0.076, 6100, 1370, 0.35, 2],
      [0, 0.089, 820, 188, 0.51, 1],
      [0.028, 0.095, 3450, 1150, 0.42, 2],
      [0.03, 0.113, 322, 142, 0.12],
      [0.04, 0.071, 1624, 1622, 0.024],
    ],
    stage === 1 ? 0.76 : 1,
    0.1,
    [1, 0.82, 1.16][stage],
  )
  if (stage === 1) play('cloth', [[0, 0.28, 2400, 310, 0.26, 2, 0.021]], 1, 0.15)
}
// A soft falling interval, distinct from the rising score cue.
export function deflect() {
  play(
    'deflect',
    [
      [0, 0.09, 2400, 720, 0.2, 2, 0.002],
      [0, 0.25, 1332, 1292, 0.18],
      [0.024, 0.26, 672, 636, 0.22],
      [0.038, 0.2, 667, 632, 0.13],
    ],
    0.35,
    0,
    1,
    0,
    true,
  )
}
export function hit(dead) {
  play(
    'hit',
    [
      [0, 0.088, 3970, 1290, 0.53, 2],
      [0.006, 0.08, 1800, 580, 0.21, 1],
    ],
    1,
    0,
    1,
    0,
    true,
  )
  note(dead ? 880 : 740, 0.1, 0.127)
  if (dead) note(1320, 0.26, 0.105, 0.058)
}
export function hurt() {
  play('hurt', [
    [0, 0.31, 510, 114, 0.79, 1],
    [0, 0.27, 114, 45, 0.29],
    [0.012, 0.18, 2850, 210, 0.22, 2],
  ])
}
export function test(map) {
  if (!ctx || !volumeLevel) return
  air(false, map)
  play(
    'testLeft',
    [
      [0, 0.21, 340, 96, 0.73, 1],
      [0.01, 0.14, 149, 65, 0.2],
      [0.02, 0.15, 1950, 620, 0.32, 2],
    ],
    1,
    -0.82,
  )
  play(
    'testRight',
    [
      [0, 0.23, 415, 96, 0.74, 1],
      [0.006, 0.24, 470, 460, 0.094],
      [0.02, 0.13, 3400, 890, 0.34, 2],
    ],
    1,
    0.82,
    1,
    0.34,
  )
  note(440, 0.32, 0.13, 0.67)
  note(659, 0.5, 0.12, 0.78)
}
export function zoom(on) {
  play(
    'lens',
    [
      [0, 0.101, 1800, 460, 0.19, 2, 0.014],
      [0.032, 0.062, 365, 180, 0.09],
      [0.04, 0.09, 820, 1220, 0.06, 2],
    ],
    0.74,
    0,
    on ? 1.19 : 0.86,
    0,
    true,
  )
}
export function purchase() {
  note(660, 0.092, 0.09, 0)
  note(990, 0.14, 0.073, 0.058)
}
export function utility(i) {
  const f = [450, 320, 620, 523, 392][i]
  note(f, 0.24, 0.11, 0)
  note(f * 1.5, 0.22, 0.086, 0.117)
  note(f * 2, 0.24, 0.063, 0.205)
}
export function charge() {
  play(
    'glide',
    [
      [0, 0.142, 92, 750, 0.25, 0, 0.018],
      [0, 0.12, 430, 1700, 0.22, 2, 0.022],
    ],
    0.8,
    0,
    1,
  )
}
