import { group, vec } from './world.js'
import { swimming, spring } from './sky-swim.js'
import { echoBell } from './carillon.js'
import { scallop } from './tide.js'
import * as fx from './audio.js'

export const skyMap = 5
export const skyTitle = 'A Whale in the Post'

export function skyMail(link, side = link?.side ?? 0) {
  // Each courier carries one half. A mark only moves forward. A note
  // is an ordinal in a duet, so retransmission cannot play it twice.
  const local = link?.local ?? { mark: 0, notes: 0, shells: 0 }
  const high = side === 0
  const partner = () => link?.peer?.name ?? 'Pip'
  let beat = 0,
    echo = 0,
    crossing = 0,
    together = !!link?.peer
  const mine = () => local.notes % 2 === side
  function sing() {
    fx.whaleCall(local.notes++)
    beat = 0
    echo = 0.868
  }
  const pots = [
    [-0.15, 0, -9.66],
    [6.86, 0, -9.66],
  ]
  const chimes = pots.map((point) => ({ floor: vec(...point), at: vec() }))
  function bells(parent) {
    const root = group(parent)
    const voices = chimes.map(({ floor }, i) => echoBell(root, i ? 0 : 2, floor))
    return {
      root,
      move(t, at) {
        for (let i = 0; i < 2; i++) {
          const bell = voices[i]
          bell.move(t, chimes[i].at)
          if (t && (local.notes - 1) % 2 === i)
            bell.root.rotation.z += 0.61 * Math.sin(beat * 15) * Math.exp(-beat * 3.2)
        }
        at.copy(chimes[side].at)
      },
    }
  }
  // Each note crosses from the bell that sang it. Reuse the lantern
  // sparks so the six beads and their tails are still one instanced draw.
  function melody(add, t, quiet, gold, blue, white) {
    for (let i = 0; i < local.notes; i++) {
      const start = chimes[i % 2].at
      const endX = spring[0] + (i - 2.5) * 0.418
      const endY = 3.44 + 0.56 * Math.sin((i * Math.PI) / 5) + 0.072 * Math.cos(t * 4 + i)
      const shade = i % 2 ? blue : gold
      const journey = !quiet && i === local.notes - 1 && beat < 0.82
      const n = journey ? 17 : 1
      for (let j = 0; j < n; j++) {
        const s = journey ? Math.max(0, Math.min(1, beat * 1.8 - j * 0.026)) : 1
        const x = start.x + (endX - start.x) * s
        const y = start.y + (endY - start.y) * s + 0.651 * Math.sin(Math.PI * s)
        const z = start.z + (spring[2] - start.z) * s
        if (j) add(x, y, z, 0.032 - j * 0.00147, j % 3 ? shade : white, 1.423, t * 7)
        else {
          add(x, y, z, 0.077, shade, 1.63, 0.146 * Math.sin(t * 3 + i))
          add(x, y, z, 0.038, white, 1.821, Math.PI / 2)
        }
      }
    }
  }
  const task = {
    goal: 'Play the call',
    action: high ? 'High note' : 'Low note',
    kind: 'call',
    range: 4.4,
    build: bells,
    points: [pots[side]],
    line: high
      ? 'Her mother will know that tune. You start. Take turns, one note at a time.'
      : 'Listen for the high note. Each time you hear one, answer with a low note.',
    hint: 'Go to your bell by the far fountain. Listen for the other courier, then answer.',
  }
  return {
    link,
    melody,
    title: skyTitle,
    map: skyMap,
    place: 'Saffron',
    home: spring,
    angle: Math.PI,
    resident: swimming,
    name: 'Pip',
    greeting: 'There! She drew you a map. I think the wide blue bit is a hug.',
    steps: [
      {
        start: high ? [-2.38, 0, 14.25, 0, -0.12] : [0.94, 0, 14.25, 0, -0.12],
        goal: 'Open the humming letter',
        action: 'Unseal',
        range: 3.93,
        kind: 'letter',
        points: [high ? [-2.24, 0, 11.26] : [0.99, 0, 11.26]],
        line: 'This one came by sea. It’s warm. And… is it humming?',
        hint: 'Shine your lantern on the envelope by the fountain.',
      },
      {
        goal: high ? 'Catch the high notes' : 'Catch the low notes',
        action: 'Listen',
        kind: 'tune',
        build: scallop,
        range: 3.96,
        points: high
          ? [
              [-4.12, 0, 7.68],
              [-4, 0, 1.65],
              [-4, 0, -6.4],
            ]
          : [
              [4.7, 0, 7.6],
              [5.36, 0, 1.79],
              [9.3, 0, -6.25],
            ],
        line: 'A baby sky whale. Her song fell out along the way. Hear those shells?',
        hint: 'Look for three shells on your side of the aqueduct.',
        passages: [
          'One note! She could only hum that one before.',
          'Two. She’s trying to call someone.',
        ],
        voice: 'Pip',
      },
      task,
      {
        goal: 'Light her way home',
        action: 'Send the call',
        range: 5.1,
        kind: 'keeper',
        line: 'Something’s singing back. Shine your light on the little one!',
        hint: 'Face the whale above the fountain. She needs a little light to find her way up.',
      },
    ],
    duration: [0, 4.3, 0, 0, 16],
    get echo() {
      return Math.sin((echo / 0.868) * Math.PI)
    },
    waiting(step) {
      return local.mark > step && local.mark > (link?.peer?.mark ?? 4)
    },
    get listening() {
      return local.notes === 6 || !mine() || beat < 0.721
    },
    touch(step, count) {
      if (step === 2) {
        sing()
        return true
      }
      if (step === 1) {
        fx.whaleCall(local.shells++ * 2 + side)
      }
      if (count > 1) return false
      local.mark = step + 1
      return this.waiting(step)
    },
    perch(p, quiet) {
      if (!crossing) return
      const k = quiet ? +(crossing > 0.5) : crossing * crossing * (3 - 2 * crossing)
      p.lerp(chimes[1 - side].at, k)
      p.y += 1.037 * k + 1.62 * Math.sin(Math.PI * k)
      if (!quiet && local.notes && mine()) p.y -= k * 0.383 * this.echo
    },
    update(step, dt, say, target) {
      const peer = link?.peer
      if (together && !peer) {
        together = false
        if (step < 4) say('I know the other part. Let’s finish it together.', 'Pip')
      }
      echo = Math.max(0, echo - dt)
      // Pip waits for the courier before singing the first high note,
      // then crosses the fountain to ring the answering bell.
      const near = step === 2 && target.good && target.d < 6.4
      crossing = near && !peer ? Math.min(1, crossing + dt * 1.35) : Math.max(0, crossing - dt * 1.41)
      if (step === 2) {
        if (local.notes || peer || near || high) beat += dt
        if (local.notes < 6 && !mine() && (peer ? peer.notes > local.notes : beat > 1.148)) sing()
        if (local.notes === 6) {
          task.goal = 'The call · 6 / 6'
          if (beat < 0.836) return false
          local.mark = 3
          return true
        }
        task.goal = (mine() ? 'Your note' : partner() + '’s turn') + ' · ' + (local.notes + 1) + ' / 6'
        return false
      }
      return local.mark > step && !this.waiting(step)
    },
    waitingFor(step) {
      if (link?.peer?.paused && (this.waiting(step) || (step === 2 && !mine())))
        return partner() + ' · Paused'
      if (!this.waiting(step)) return ''
      return (
        partner() +
        (step === 1
          ? ' · ' + (link.peer.shells ?? 0) + ' / 3 shells'
          : step === 0
            ? ' · Opening letter'
            : ' · Sending light')
      )
    },
  }
}
