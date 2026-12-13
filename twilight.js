// The cover shows the night train above Morrow, just before departure.
// All six postmarks share a small set of engraved line drawings.
export const motifs = [
  'M4 8h24v17H4z M5 9l11 9L27 9 M4 24l8-9m8 0 8 9 M12 4l4-2 4 2',
  'M16 28v-9 Q9 20 5 10q13-1 11 9 0-13 11-14-1 11-11 12 M11 28h10',
  'M6 22q3-2 3-8c0-12 14-12 14 0q0 6 3 8z M13 25q3 5 6 0 M16 3v2 M3 7l2 2m22 0 2-2',
  'M6 25q5-4 10 0t10 0 M11 21l2-10h6l2 10 M12 11V7l4-3 4 3v4 M3 8l5 1m16 0 5-1 M7 16l-4 2m22-2 4 2',
  'M3 24Q11 19 22 9 M6 28Q15 22 23 11 M23 3l1.9 5L30 10l-5.1 2-1.9 5-2-5-5-2 5-2z M9 6v6M6 9h6',
  'M7 22V9Q7 4 16 4t9 5v13z M8 15h16M16 5v10M11 19h1m8 0h1M11 23l-4 5m14-5 4 5m-15-2h12',
  'M3 21Q8 16 14 15L5 6q8 1 12 7l4-1 4-6 5 5-4-1-6 10-15 4 6-4z',
  'M3 18q2-11 12-6c5 2 9 6 12-1-4 1-6-4-6-4q6 0 6 4 1-6 4-6-1 7-4 6-4 21-22 11z M8 16h.5 M3 19q5 3 7 1 M11 11Q10 5 7 7m4 4q0-6 4-5',
]
export function engraving(i) {
  return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="' + motifs[i] + '"/></svg>'
}

const star = (cx, cy, s) =>
  '<path transform="translate(' +
  cx +
  ' ' +
  cy +
  ') scale(' +
  s +
  ')" d="M0-14Q1-1 8 0 1 1 0 14-1 1-8 0-1-1 0-14" fill="#fff1b4"/>'

export function twilight() {
  let stars = '',
    houses = '',
    tracks = '',
    lamps = ''
  for (let i = 0; i < 72; i++) {
    const x = 13 + ((i * 97) % 458),
      y = 53 + ((i * i * 17) % 359)
    if (y < 152 && x > 67 && x < 417) continue
    stars +=
      i % 9
        ? '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          ((i % 3) * 0.32 + 0.63) +
          '" fill="#fcf3cc" opacity=".71"/>'
        : star(x, y, 0.69)
  }
  for (let i = 0; i < 46; i++) {
    let x = i * 11,
      y = 458 - ((i * 7) % 43) - (i % 6 === 0 ? 25 : 0)
    houses +=
      '<path d="M' +
      x +
      ' 486V' +
      y +
      'l6 -' +
      (i % 7 === 0 ? 31 : 8) +
      ' 7 8v76z" fill="' +
      (i % 3 === 0 ? '#1c3454' : '#243251') +
      '"/><path d="M' +
      (x + 2) +
      ' ' +
      (y + 5) +
      'v4m5 5v4" stroke-width="2.5" stroke="#f5af6e"/>'
  }
  for (let x = -20; x < 490; x += 74)
    tracks += '<path d="M' + x + ' 427v90h10v-36a27 27 0 1 1 54 0v36h10v-90z" fill="#2a3f5d"/>'
  for (let i = 0; i < 18; i++)
    lamps += '<rect x="' + (31 + 9 * i) + '" y="414" width="5" height="8" fill="#ffda8a"/>'
  return `<svg class="twilight" aria-hidden="true" viewBox="0 0 480 640" preserveAspectRatio="none">
 <defs>
 <linearGradient id="dawn" x2="0" y2="1">
 <stop stop-color="#101c35"/><stop offset=".24" stop-color="#152e50"/><stop offset=".48" stop-color="#326087"/><stop offset=".62" stop-color="#e89c74"/><stop offset=".73" stop-color="#faa965"/><stop offset="1" stop-color="#172137"/>
 </linearGradient>
 <radialGradient id="streetlight"><stop stop-color="#fff3bb" stop-opacity=".8"/><stop offset="1" stop-color="#fc9454" stop-opacity="0"/></radialGradient>
 <linearGradient id="night" x2="0" y2="1"><stop stop-color="#11233e" stop-opacity="0"/><stop offset=".57" stop-color="#101f36"/><stop offset="1" stop-color="#091932"/></linearGradient>
 </defs>
 <rect width="480" height="640" fill="url(#dawn)"/>
 ${stars}
 <path d="M42 292c46 20 44 61 128 33S316 177 438 166 M2 243c47 14 91 43 167 41 120-3 157-94 286-88" fill="none" stroke="#ffd993" stroke-opacity=".41" stroke-width="1" stroke-dasharray="2 6"/>
 <circle cx="380" cy="257" r="99" fill="url(#streetlight)" opacity=".37"/>
 <path d="M385 223a34 34 0 1 0 32 47q-50 5-32-47" fill="#ffedb5"/>
 ${star(402, 244, 0.77)}${star(69, 244, 1.21)}
 <path d="M0 343H103l-17-3-8-4-4-8q-5-9-13-3-24-27-47 2L0 316zm480-45h-92l22-4q8-14 18-8 14-28 42-3l10-3z" fill="#ffd8a6" opacity=".4"/>
 <path d="M0 412l37-29 27 9 59-48 39 32 14-6 42 41 37-17 44-38 15 12 21-18 13 6 44-34 23 24 9-2 38 29 23-9v130H0z" fill="#8d6a80"/>
 <path d="M0 365l54 42 42-5 37 22 109-54 108 58 86-38 44-34v162H0z" fill="#594e6a"/>
 ${houses}${tracks}
 <path d="M0 428h480" stroke="#142743" stroke-width="5"/>
 <path d="M0 431h480" stroke="#f8b574" stroke-width="2"/>
 <path d="M26 427v-17h134l8 9h34l7 8z" fill="#452f43"/>
 ${lamps}
 <path d="M0 467q67 9 103 30c83 38 120 26 216 10 69-12 94-5 161-58v191H0Z" fill="#192741"/>
 <rect y="402" width="480" height="238" fill="url(#night)"/>
 ${star(109, 398, 0.63)}${star(419, 375, 0.58)}
 <g stroke="#efcc85" fill="none" stroke-opacity=".6">
 <path d="M16 622V18H464V622Z"/><path d="M12 618V23H468V618Z" stroke-opacity=".35"/>
 <path d="M16 58q34 0 34-40m414 40q-34 0-34-40M16 582q34 0 34 40m414-40q-34 0-34 40"/>
 </g></svg>`
}
