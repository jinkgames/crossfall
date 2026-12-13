import { bram } from './bram.js'

// A checkpoint starts on stable ground, facing the next part of the story.
// The position of a target marks the walkable surface beneath it.
export const dispatches = [
  {
    resident: bram,
    name: 'Bram',
    home: [0, 0, 3.89],
    angle: Math.PI,
    secret: [-14, 0, -20.78],
    note: 'Bram’s timetable',
    keepsake:
      '4.10  Dry the stamps.   4.12  Pack two buns.   4.15  Leave the last seat by the window for the small person in the paper hat.',
    steps: [
      {
        start: [4, 0, 24, 0, -0.095],
        goal: 'Wake the folded letter',
        action: 'Shine the lantern',
        kind: 'letter',
        points: [[4, 0, 19.91]],
        range: 4.8,
        line: 'My name. My handwriting. But I was seven when I wrote this.',
      },
      {
        start: [4, 0, 19.67, 0, 0.063],
        goal: 'Find the winged postbox',
        action: 'Open the postbox',
        kind: 'box',
        points: [[0.71, 3.6, 8.33]],
        range: 2.76,
        line: 'Air! At last! I’m Pip. You folded me a little tight.',
        hint: 'Just up those stairs. Look for a red box with wings.',
      },
      {
        start: [2.7, 3.6, 8.23, 1.57, -0.061],
        goal: 'Catch the ink moths',
        action: 'Shine',
        kind: 'moth',
        points: [
          [-3.8, 3.6, 8],
          [-8.84, 3.6, 5.2],
          [-14, 2.025, 4.2],
          [-19, 0, 7],
          [-11, 0, 12],
        ],
        range: 5.6,
        line: 'They ate the ink off Bram’s stamps! Catch them in your light.',
        hint: 'Look for bright eyes. Keep shining as you walk.',
      },
      {
        start: [-11, 0, 12, -1.53, -0.081],
        goal: 'Wake the postmaster',
        action: 'Deliver the stamps',
        kind: 'keeper',
        range: 3,
        line: 'Bram’s asleep beside the model railway. I’ll show you.',
        hint: 'Round the far side of the little train. He has ears a mile long.',
      },
    ],
    greeting: 'Four seventeen! Still? I had time to dream an entire winter.',
    message:
      'A small passenger asked us to hold the last train. I did. Then all of Morrow stopped with it. Take this seed to the glasshouse. Fig was there. She’ll remember the child.',
  },
]
