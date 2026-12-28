// A paper conductor's waltz, counted in six eighth notes. Pitches are
// semitones from D. The three notes in the letter become the mill bells.
const journal = [
  [0, , 4, 7, , 9],
  [4, , , 2, , 0],
  [-1, , 2, 7],
  [4, , , 2],
  [0, , 4, 9, 7, 4],
  [2, , , 0, , -3],
  [-5, , 0, 2, , 4],
  [0],
]
const fig = [
  [7, , 9, 12, , 7],
  [9, 7, 4, 2, , 0],
  [4, , 0, 7, 4],
  [2, , , , -1, 2],
  [0, , 7, 9, , 7],
  [4, , 2, 0, , -3],
  [-5, , 7, 4, , 2],
  [0],
]
const lantern = [
  [12, , , 9, , 7],
  [4, , , 2, , 4],
  [7, , 2, 0],
  [-1, , , 2],
  [7, , 4, 9, , 11],
  [12, , 9, 7, , 4],
  [2, , 0, -1, , 2],
  [0],
]
const stars = [
  [9, , , 7, 4, 2],
  [4, , , 0],
  [7, , 11, 14, , 9],
  [11, , , 7],
  [14, , 9, 12, , ,],
  [7, , 4, 2, , 0],
  [-1, , 2, 4, , 7],
  [9],
]
const train = [
  [0, , 4, 7, , 9],
  [12, , 7, 4, , 2],
  [7, , 4, 9],
  [7, , , 2],
  [4, , 7, 9, , 12],
  [14, , 12, 9, , 7],
  [9, , 4, 7, , 2],
  [0],
]
const chords = [
  [0, 4, 7],
  [-3, 0, 4],
  [5, 9, 12],
  [-5, -1, 2],
  [-3, 0, 4],
  [5, 9, 12],
  [-5, 2, 7],
  [0, 4, 7],
]
const lullaby = [
  [7, , 0, 9, , 4],
  [12, , , 0],
  [9, 7, , 4, 0],
  [2, , , 7],
  [7, , 0, 9, , 4],
  [12, , , 0],
  [4, , 7, 2, , 4],
  [0],
]
// [tempo, transposition, melody]. The book and the first room
// introduce the tune in the same key.
const arrangements = [
  [71, 0, journal],
  [88, 3, fig],
  [64, 0, journal],
  [68, -2, lantern],
  [63, 5, stars],
  [79, 0, train],
  [73, 0, journal],
  [109, 5, train],
  [80, 0, train],
  [61, 0, lullaby],
]

// Let the audio device sustain the two string voices. Only the short
// envelope is sampled here, independent of the device's output rate.
const envelope = Float32Array.from(
  { length: 128 },
  (_, i) => Math.sin(Math.PI * (i / 127) ** 0.73) ** 1.63,
)

// A short lookahead keeps the beat on the audio clock when rendering
// fluctuates. Suspend scheduling with the match and let old notes fade.
export function conductor(ctx, master, synth, gain, fade, panTo) {
  let bus,
    pulse = 0,
    cursor = 0,
    scene = -1,
    echo,
    volume
  const harp = synth(
    [
      [0, 2.81, 294.7, 293.6, 0.64, 0, 0.012],
      [0, 1.41, 589, 586, 0.31, 0, 0.005],
      [0, 0.785, 882, 879, 0.11, 0, 0.004],
      [0, 0.153, 2100, 480, 0.048, 2],
    ],
    24000,
  )
  const box = synth(
    [
      [0, 2.83, 587.33, 587.33, 0.68, 0, 0.007],
      [0, 0.77, 1181, 1174, 0.135, 0, 0.002],
      [0, 0.354, 2548, 2503, 0.078],
      [0, 0.197, 4035, 4029, 0.031],
      [0.003, 2.29, 590, 587.32, 0.212, 0, 0.011],
    ],
    24000,
  )
  const strings = ctx.createPeriodicWave(
    new Float32Array(5),
    Float32Array.from([0, 0.73, 0.12, 0.063, 0.034]),
    { disableNormalization: true },
  )
  function note(voice, index, level, pan, start) {
    const rate = 2 ** (index / 12)
    const amp = gain(panTo(bus, pan), level)
    amp.connect(echo)
    if (voice === strings) {
      const duration = Math.min(4.65, 3.68 / rate)
      // Slow drift at the start and end of the bow stroke.
      amp.gain.setValueCurveAtTime(
        envelope.map((v) => level * v),
        start,
        duration,
      )
      let remaining = 2
      for (const detune of [-4, 3]) {
        const src = ctx.createOscillator()
        src.setPeriodicWave(strings)
        src.frequency.value = rate * 293.665
        src.detune.setValueAtTime(detune, start)
        src.detune.linearRampToValueAtTime(detune * 0.48, start + duration * 0.53)
        src.detune.linearRampToValueAtTime(detune * 1.23, start + duration)
        src.connect(amp)
        src.onended = () => {
          src.disconnect()
          if (!--remaining) amp.disconnect()
        }
        src.start(start)
        src.stop(start + duration)
      }
    } else {
      const src = ctx.createBufferSource()
      src.buffer = voice
      src.playbackRate.value = rate
      src.connect(amp)
      src.onended = () => {
        src.disconnect()
        amp.disconnect()
      }
      src.start(start)
    }
  }
  function stop() {
    if (!bus) return
    fade(bus, 0, 0.057)
    echo = bus = null
    scene = -1
  }
  let wheels, whistle
  function nightLine(bar, eighth, t) {
    // Two axles pass the rail joint on the first and fourth eighths.
    // The train is part of the arrangement and follows its fader.
    if (!wheels)
      wheels = synth(
        [
          [0, 0.218, 132, 77, 0.354, 0, 0.005],
          [0, 0.188, 2548, 391, 0.493, 2, 0.006],
          [0.009, 0.391, 432, 177, 0.31, 1, 0.012],
          [0.093, 0.243, 83, 61, 0.246, 0, 0.004],
          [0.091, 0.134, 1732, 392, 0.514, 2, 0.002],
          [0.089, 0.256, 364, 247, 0.17, 1, 0.006],
          [0.112, 0.548, 1420, 4032, 0.104, 2, 0.104],
        ],
        24000,
      )
    const near = eighth === 0
    const level = (bar < 3 || bar >= 18 ? 0.094 : 0.053) * (near ? 1 : 0.76)
    note(wheels, near ? 0 : 1, level, near ? -0.452 : 0.342, t)
    if (!near || (bar !== 0 && bar !== 18)) return
    // Steam finds the note with a breath before the whistle opens.
    if (!whistle)
      whistle = synth(
        [
          [0, 1.721, 3286, 491, 0.317, 2, 0.138],
          [0.08, 3.523, 293, 297, 0.39, 0, 0.176],
          [0.101, 3.215, 436, 449, 0.381, 0, 0.221],
          [0.128, 3.39, 584, 597, 0.251, 0, 0.29],
          [0.14, 2.939, 877, 871, 0.088, 0, 0.229],
          [0.191, 2.623, 1764, 1748, 0.049, 0, 0.262],
          [0.222, 2.126, 147, 145, 0.187, 0, 0.232],
        ],
        24000,
      )
    note(whistle, 0, 0.151, -0.28, t + 0.147)
    note(whistle, -0.08, 0.031, 0.63, t + 0.451)
  }
  function play(index, warmth, v, elapsed) {
    const [tempo, key, melody] = arrangements[index]
    const time = ctx.currentTime
    if (scene !== index) {
      stop()
      scene = index
      bus = gain(master, 0)
      volume = -1
      // Resume from the film's playhead after seeking, pausing or
      // coming back from a different tab.
      const position = (elapsed * tempo) / 20
      cursor = Math.ceil(position - 0.12)
      pulse = time + 0.036 + ((cursor - position) * 20) / tempo
      echo = ctx.createDelay(1)
      echo.delayTime.value = 0.388
      echo.connect(gain(panTo(bus, -0.47), 0.216))
      const returnPath = ctx.createDelay(1)
      returnPath.delayTime.value = 0.314
      echo.connect(returnPath).connect(gain(panTo(bus, 0.54), 0.087))
    }
    if (v !== volume) {
      fade(bus, v, 0.113)
      volume = v
    }
    if (index === 8 && cursor >= 144) return
    if (pulse < time) pulse = time + 0.017
    if (pulse - time > 0.23) return
    const bar = Math.floor(cursor / 6)
    const eighth = cursor % 6
    const row = bar % 8
    const [root, third, fifth] = chords[row]
    const full = warmth >= 2 || index === 6
    const t = pulse
    if (index === 8 && (eighth === 0 || eighth === 3)) nightLine(bar, eighth, t)
    const tune = (bar < 8 ? melody : bar < 16 ? lantern : journal)[row][eighth]
    if (eighth === 0) {
      note(harp, key + root - 12, 0.097, -0.38, t)
      if (full) {
        note(strings, key + third, 0.023, 0.53, t)
        note(strings, key + fifth - 12, 0.026, -0.47, t + 0.046)
      }
    }
    if (eighth === 3) note(harp, key + fifth, 0.052, 0.34, t + 0.016)
    if ((eighth === 1 || eighth === 5) && full && row !== 7)
      note(harp, key + (eighth === 1 ? third : root + 12), 0.027, -0.22, t + 0.012)
    if (tune !== undefined) {
      const level = (eighth === 0 ? 0.112 : eighth === 3 ? 0.099 : 0.071) * (index === 6 ? 1 : 0.82)
      note(box, key + tune, level, 0.129, t + 0.007)
      if (warmth >= 3) note(harp, key + tune, level * 0.46, -0.13, t + 0.014)
    }
    cursor = index === 8 ? cursor + 1 : (cursor + 1) % 144
    pulse += 20 / tempo
  }
  return { play, stop }
}
