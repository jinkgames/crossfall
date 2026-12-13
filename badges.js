// Each insignia has a single cut-out path so it can be stitched onto a
// character or displayed at menu size without downloading an image.
export const emblems = [
  ['Crossfall', 'M1 5h46l-5 8H6zM8 17h15l-4 7h-7zm20 0h12L24 44l-6-10z'],
  ['Compass', 'M24 0l6 16 16-7-13 13 15 5-18 3-6 18-6-18L0 27l15-5L2 9l16 7zM24 15l-6 10 6 8 6-8z'],
  [
    'Eclipse',
    'M35 38A21 21 0 1 1 17 4a18 18 0 0 0 18 34M32 3l3.5 10.5L46 17l-10.5 3.5L32 31l-3.5-10.5L18 17l10.5-3.5Z',
  ],
  ['Kestrel', 'M0 4l17 8 7 11 7-11 17-8-7 14-12 5 11 1-9 6-7 14-7-14-9-6 11-1-12-5Z'],
  [
    'Fox',
    'M3 2l13 11 8-3 8 3L45 2l-3 17 4 7-11 6-11 13-11-13-11-6 4-7zM9 19l5 8 7 1-3-6zM39 19l-9 3-3 6 7-1zM20 35l4 5 4-5z',
  ],
  [
    'Tide',
    'M1 34C13 28 13 4 31 5c10 0 15 8 14 15-8-7-18-5-17 3 1 8 11 5 15 0-2 14-18 16-26 6L9 35ZM2 39l15-5c11 7 20 5 29-1l-8 10H2Z',
  ],
]
export const tints = [
  ['Ember', '#ff832e'],
  ['Lagoon', '#61e0ed'],
  ['Citrine', '#ffd462'],
  ['Iris', '#c2a0ff'],
  ['Rose', '#ff7f99'],
  ['Fern', '#79e7ab'],
]
export function crest({ emblem, tint }) {
  return (
    '<svg class="crest" aria-hidden="true" viewBox="0 0 48 48" style="color:' +
    tints[tint][1] +
    '"><path fill-rule="evenodd" d="' +
    emblems[emblem][1] +
    '"/></svg>'
  )
}
