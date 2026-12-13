import { swimming, spring } from './sky-swim.js'
import { echoBell } from './carillon.js'
import { scallop } from './tide.js'
import * as fx from './audio.js'

export const skyTitle = 'A Whale in the Post'

export function skyMail(link) {
  // Each courier carries one half. A mark only moves forward. A note
  // is an ordinal in a duet, so retransmission cannot play it twice.
  const local = link?.local ?? { mark: 0, notes: 0, shells: 0 }
  const side = link?.side ?? 0
  const high = side === 0
  const partner = () => link?.peer?.name ?? 'Pip'
  let beat = 0,
    echo = 0,
    together = !!link?.peer
  const mine = () => local.notes % 2 === side
  function sing() {
    fx.whaleCall(local.notes++)
    beat = 0
    echo = 0.868
  }
  const task = {
    goal: 'Play the call',
    action: high ? 'High note' : 'Low note',
    kind: 'call',
    range: 4.4,
    build: (parent, i, p) => echoBell(parent, high ? 2 : 0, p),
    points: [high ? [-0.15, 0, -9.66] : [6.86, 0, -9.66]],
    line: high
      ? 'Her mother will know that tune. You start. Take turns, one note at a time.'
      : 'Listen for the high note. Each time you hear one, answer with a low note.',
    hint: 'Go to your bell by the far fountain. Listen for the other courier, then answer.',
  }
  return {
    link,
    title: skyTitle,
    map: 5,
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
    get waiting() {
      return local.mark > (link?.peer?.mark ?? 4)
    },
    get listening() {
      return !mine() || beat < 0.721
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
      return this.waiting
    },
    update(step, dt, say) {
      const peer = link?.peer
      if (together && !peer) {
        together = false
        say('Your friend left. I know their part. Let’s finish it together.', 'Pip')
      }
      echo = Math.max(0, echo - dt)
      if (step === 2) {
        beat += dt
        if (local.notes < 6 && !mine() && (peer ? peer.notes > local.notes : beat > 1.148)) sing()
        if (local.notes === 6) {
          local.mark = 3
          return true
        }
        task.goal = (mine() ? 'Your note' : partner() + '’s turn') + ' · ' + (local.notes + 1) + ' / 6'
        return false
      }
      return local.mark > step && !this.waiting
    },
    waitingFor(step) {
      if (!this.waiting) return ''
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
