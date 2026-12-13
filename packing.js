import { artwork } from './signage.js'
import { seedGen } from './terrain.js'

const tau = 2 * Math.PI
const rind = '#f6931b',
  sun = '#ffd157',
  green = '#1b5448',
  forest = '#143632',
  leaf = '#aac344',
  red = '#ca5529',
  paper = '#ffedb6'
// Posters, crate labels and rippled panes share the same painted atlas.
export function packing(solid) {
  const { a, tile, rect, disc, line, draw } = artwork(solid)
  const rand = seedGen(953)
  const text = (caption, x, y, h, w, c) => {
    a.font = '900 ' + h + 'px Arial, sans-serif'
    a.textAlign = 'center'
    a.fillStyle = c
    a.fillText(caption, x, y, w)
  }
  const blade = (x, y, r, angle, c) => {
    a.save()
    a.translate(x, y)
    a.rotate(angle)
    a.fillStyle = c
    a.beginPath()
    a.moveTo(0, 0)
    a.quadraticCurveTo(r * 0.31, -r * 0.56, r, 0)
    a.quadraticCurveTo(r * 0.54, r * 0.41, 0, 0)
    a.fill()
    line(green, 1 + r * 0.031, [0, 0], [r * 0.77, -r * 0.038])
    a.restore()
  }
  const distress = (w, h, n) => {
    for (let j = 0; j < n; j++) {
      const x = rand() * w,
        y = rand() * h,
        l = 0.46 + rand() ** 3 * 6
      rect(x, y, l, 0.44 + rand() * 3, j % 2 ? '#2c111762' : '#fff6d452')
    }
  }
  function orange(x, y, r) {
    a.save()
    a.translate(x, y)
    a.scale(r, r)
    disc(0, 0, 1, paper)
    disc(0, 0, 0.955, rind)
    disc(0, 0, 0.823, '#fff3bc')
    for (let i = 0; i < 9; i++) {
      a.rotate(tau / 9)
      a.fillStyle = i % 2 ? rind : '#ee7822'
      a.beginPath()
      a.moveTo(0.062, 0)
      a.lineTo(0.707, -0.228)
      a.quadraticCurveTo(0.836, 0, 0.707, 0.228)
      a.closePath()
      a.fill()
      disc(0.575, 0.047, 0.055, sun)
      disc(0.441, 0.038, 0.033, sun)
    }
    a.restore()
  }
  tile('marque', 0, 0, 512, 512, () => {
    rect(0, 0, 512, 512, forest)
    rect(13, 13, 486, 486, paper)
    rect(24, 24, 464, 464, green)
    disc(256, 246, 196, paper)
    disc(256, 246, 185, forest)
    for (let i = 0; i < 33; i++) {
      const x = Math.sin((i * tau) / 33),
        y = Math.cos((i * tau) / 33)
      line(green, 17, [246, 225], [256 + x * 165, 251 + y * 165])
    }
    blade(234, 137, 121, 3.396, leaf)
    blade(219, 163, 145, -0.399, leaf)
    orange(231, 230, 109)
    blade(341, 258, 106, -1.232, leaf)
    blade(183, 208, 98, 3.713, '#67a34f')
    orange(324, 244, 61)
    for (let j = 0; j < 66; j++) {
      const x = Math.sin((j * tau) / 66),
        y = Math.cos((j * tau) / 66)
      disc(256 + 172 * x, 246 + 172 * y, 3.5, paper)
    }
    rect(43, 304, 426, 94, paper)
    rect(48, 310, 416, 82, red)
    text('ORCHARD', 256, 375, 78, 383, paper)
    text('F R U I T    C O - O P', 256, 462, 31, 343, paper)
    for (const x of [56, 454])
      for (const y of [56, 454]) {
        disc(x, y, 17, sun)
        disc(x, y, 10, green)
      }
    distress(512, 512, 1104)
  })
  tile('orchard', 512, 0, 512, 256, () => {
    rect(0, 0, 512, 256, '#245348')
    rect(15, 15, 482, 226, sun)
    rect(19, 19, 474, 218, forest)
    for (let i = 0; i < 4; i++) rect(214, 47 + i * 51, 241, 4, green)
    blade(74, 73, 97, -0.394, leaf)
    blade(77, 93, 59, 3.946, '#78a046')
    orange(118, 145, 79)
    text('ORCHARD', 340, 146, 62, 259, paper)
    text('·  C I T R U S  ·', 340, 187, 33, 255, sun)
    distress(512, 256, 758)
  })
  tile('window', 512, 256, 512, 256, () => {
    rect(0, 0, 512, 256, '#243537')
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) {
        const x = 12 + i * 61,
          y = 13 + j * 77
        a.save()
        const v = rand(),
          light = v < 0.104
        const g = a.createLinearGradient(x, y, x + 27, y + 69)
        g.addColorStop(0, light ? '#ffc559' : '#183b45')
        g.addColorStop(1, light ? '#fc9148' : '#578f99')
        rect(x, y, 60, 78, '#122020')
        rect(x, y, 56, 71, g)
        rect(x, y, 56, 71, 'rgba(193,227,223,' + v * 0.27 + ')')
        rect(x, y + 71, 56, 3, '#8e886a')
        rect(x + 53, y, 3, 70, '#c9d7c466')
        if (v > 0.83) {
          a.fillStyle = '#152325'
          a.beginPath()
          for (const [u, t] of [
            [0, 0],
            [51, 0],
            [32, 31],
            [7, 42],
            [19, 64],
            [0, 59],
          ])
            a.lineTo(x + u, y + t)
          a.fill()
        }
        a.restore()
      }
    line('#adcbbd54', 26, [12, 200], [398, -10])
    line('#faffc826', 65, [238, 258], [557, 49])
    rect(252, 0, 10, 256, '#142526')
    rect(253, 0, 3, 256, '#8a997c')
    distress(512, 256, 676)
  })
  tile('door', 0, 512, 256, 512, () => {
    rect(0, 0, 256, 512, forest)
    for (let x = 21; x <= 210; x += 24) {
      rect(x, 17, 21, 478, green)
      rect(x + 2, 26, 3, 453, '#406350')
    }
    rect(24, 37, 208, 172, paper)
    rect(32, 45, 192, 156, '#122931')
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) rect(39 + 61 * i, 52 + 47 * j, 55, 41, j ? '#496765' : '#ffc271')
    rect(33, 261, 26, 101, '#402b1e')
    rect(42, 293, 59, 16, sun)
    rect(70, 220, 118, 39, '#be4523')
    text('STAFF', 130, 251, 31, 93, paper)
    line(green, 21, [33, 424], [208, 341])
    rect(24, 427, 208, 52, '#384640')
    distress(256, 512, 1412)
  })
  for (let i = 0; i < 2; i++) {
    tile('side' + i, 256, 512 + 256 * i, 256, 256, () => {
      rect(0, 0, 256, 256, paper)
      rect(15, 15, 226, 226, i ? green : red)
      rect(27, 27, 202, 202, paper)
      rect(33, 33, 190, 190, i ? green : red)
      text(i ? 'W 2' : 'E 1', 128, 155, 116, 164, paper)
      text('F R E I G H T', 128, 203, 25, 151, paper)
      distress(256, 256, 1064)
    })
  }
  tile('car', 512, 512, 512, 256, () => {
    rect(0, 0, 512, 256, '#312e26')
    rect(13, 13, 486, 230, '#d0c789')
    rect(19, 19, 474, 218, '#202f2d')
    text('CF   19   87', 170, 107, 68, 251, paper)
    for (let j = 0; j < 4; j++) {
      rect(32, 128 + 24 * j, 277, 3, paper)
      rect(323, 35 + j * 45, 136, 3, paper)
    }
    for (let i = 0; i < 5; i++) rect(32 + i * 69, 129, 2, 71, paper)
    text('1847        6         81      4.8', 168, 147, 17, 246, paper)
    text('18 000      kg', 394, 72, 24, 128, paper)
    text('6 820      kg', 394, 117, 24, 128, paper)
    text('44       m³', 394, 159, 24, 128, paper)
    text('LOCAL', 393, 214, 29, 131, sun)
    distress(512, 256, 1647)
  })
  tile('shed', 512, 768, 512, 256, () => {
    rect(0, 0, 512, 256, rind)
    disc(396, 160, 143, '#ffde58')
    for (let j = 0; j < 3; j++) {
      a.beginPath()
      a.moveTo(-1, 267)
      a.lineTo(-1, 161 - j * 28)
      a.quadraticCurveTo(71, j * 18 + 19, 194, 93 + j * 42)
      a.quadraticCurveTo(368, 173 - j * 5, 516, 39 + j * 65)
      a.lineTo(516, 284)
      a.fillStyle = ['#d78b36', '#85a44a', green][j]
      a.fill()
    }
    for (let i = 0; i < 8; i++) {
      const x = 16 + rand() * 296,
        y = 92 + rand() * 89
      rect(x - 4, y, 8, 59, forest)
      disc(x, y, 23 + rand() * 12, forest)
      for (let k = 0; k < 6; k++) disc(x - 13 + rand() * 27, y - 14 + rand() * 30, 4 + rand() * 3, sun)
    }
    text('GLASSHOUSE', 260, 229, 61, 424, paper)
    distress(512, 256, 1741)
  })
  return draw
}
