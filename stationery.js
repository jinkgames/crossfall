import { artwork } from './signage.js'
import { seedGen } from './terrain.js'

const navy = '#152d40',
  ink = '#081d2a',
  sea = '#19666f',
  rust = '#b34326',
  orange = '#fc7641',
  sand = '#f2b562',
  paper = '#ffedc6'

// Printed ephemera from the offices of Morrow Air Post. The same fold
// appears on a notice, a package seal and the two travel posters.
export function stationery(solid) {
  const { tile, a, draw, disc, line, rect } = artwork(solid)
  const rand = seedGen(769)
  function type(t, x, y, h, w, c, face = 'Arial') {
    a.textAlign = 'center'
    a.fillStyle = c
    a.font = 'bold ' + h + 'px ' + face + ',sans-serif'
    a.fillText(t, x, y, w)
  }
  function poly(c, ...p) {
    a.fillStyle = c
    a.beginPath()
    for (const v of p) a.lineTo(...v)
    a.closePath()
    a.fill()
  }
  function tooth(w, h) {
    for (let i = 0; i < w * h * 0.049; i++)
      rect(
        rand() * w,
        rand() * h,
        0.4 + rand() ** 4 * 6,
        rand() * 1.3,
        i % 2 ? '#36261d42' : '#fff2cb4c',
      )
  }
  function fold(x, y, r, c, d) {
    a.save()
    a.translate(x, y)
    a.scale(r, r)
    poly(c, [-1.1, 0.031], [0.086, 0.39], [0.896, -0.56], [-0.195, 0.127])
    poly(d, [-0.193, 0.091], [-0.797, -0.664], [0.211, -0.177])
    poly(d, [0.189, 0.432], [0.883, -0.509], [1.103, -0.383], [0.93, -0.333], [0.681, 0.054])
    poly(c, [0.845, -0.532], [1.174, -0.151], [0.889, -0.294])
    a.restore()
  }
  function edge(w, h, c) {
    a.strokeStyle = c
    a.lineWidth = 4
    a.strokeRect(15, 15, w - 30, h - 30)
    a.lineWidth = 1
    a.strokeRect(21, 21, w - 42, h - 42)
  }
  tile('morrow', 0, 0, 512, 256, () => {
    rect(0, 0, 512, 256, navy)
    edge(512, 256, sand)
    disc(256, 86, 52, sea)
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = 256 + 94 * s,
          y = 79 + 11 * j
        line(sand, 4, [x, y], [x + s * (113 - j * 32), y])
      }
    fold(256, 90, 76, paper, sand)
    type('M O R R O W', 256, 189, 57, 366, paper, 'Georgia')
    type('A I R    P O S T      •      1 9 5 2', 256, 222, 22, 315, sand)
    tooth(512, 256)
  })
  tile('chart', 512, 0, 512, 256, () => {
    rect(0, 0, 512, 256, sea)
    for (let j = 0; j < 24; j++) {
      a.strokeStyle = '#b1d5bb46'
      a.lineWidth = 1
      a.beginPath()
      a.ellipse(256, 128, 14 + j * 12, 121, 0, 0, 6.283)
      a.stroke()
      line('#b1d5bb4a', 1, [0, j * 18], [512, j * 18])
    }
    // Craggy shorelines enclosing seven fictional destinations.
    const places = [
      [84, 67],
      [170, 112],
      [141, 184],
      [256, 64],
      [307, 168],
      [393, 98],
      [425, 192],
    ]
    for (const [x, y] of places) {
      let r = 24 + rand() * 22,
        p = []
      for (let i = 0; i < 99; i++) {
        const a = (i * Math.PI * 2) / 99
        const l = r * (0.68 + rand() * 0.41 + 0.19 * Math.cos(i * 0.41))
        p.push([x + l * 1.29 * Math.sin(a), y + l * 0.76 * Math.cos(a)])
      }
      poly('#b7c19b', ...p)
      for (let i = 0; i < 6; i++)
        disc(x + rand() * 84 - 34, y - 26 + rand() * 56, 2 + 3 * rand(), '#c2cb9e')
    }
    a.lineWidth = 3
    a.strokeStyle = rust
    for (const [i, j] of [
      [0, 1],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
      [3, 5],
      [4, 5],
      [4, 6],
      [5, 6],
    ]) {
      const [x, y] = places[i],
        [u, v] = places[j]
      a.beginPath()
      a.moveTo(x, y)
      a.quadraticCurveTo((x + u) / 2, (y + v) / 2 - 53, u, v)
      a.stroke()
    }
    for (const [x, y] of places) {
      disc(x, y, 9, paper)
      disc(x, y, 6, rust)
    }
    rect(22, 211, 203, 28, navy)
    type('WINTER   /   ROUTES', 123, 232, 19, 181, paper)
    fold(454, 49, 34, paper, sand)
    edge(512, 256, paper)
    tooth(512, 256)
  })
  tile('books', 0, 256, 512, 256, () => {
    rect(0, 0, 512, 256, '#392116')
    const covers = [
      '#28666d',
      '#9b462c',
      '#dbab6f',
      '#b38344',
      '#442c2d',
      '#784438',
      '#174251',
      '#c1c0a0',
      '#605533',
    ]
    for (let i = 0; i < 3; i++) {
      const y = 84 + i * 79
      let x = 11
      while (x < 491) {
        const w = 9 + rand() * 18,
          h = 44 + rand() * 25
        const fabric = covers[Math.floor(rand() * covers.length)]
        rect(x, y - h, w - 1, h, fabric)
        rect(x, y - h, w * 0.12, h, '#fff8c048')
        rect(x + w - 4, y - h, 3, h, '#1f140d58')
        for (const v of [y - 9, y - h + 9]) rect(x + 2, v, w - 4, 2, sand)
        const cover = rand() > 0.42 ? paper : navy
        if (w > 19) {
          rect(x + 4, y - h + 13, w - 9, 16, cover)
          rect(x + 6, y - h + 17, w - 13, 2, '#51362d')
          disc(x + w / 2, y - 19, 2.216, sand)
        }
        x += w + rand() ** 5 * 7
      }
      rect(0, y, 512, 7, '#784426')
      rect(0, y, 512, 2, '#c58148')
    }
    tooth(512, 256)
  })
  tile('pigeonholes', 512, 256, 512, 256, () => {
    rect(0, 0, 512, 256, '#76402a')
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const x = 13 + i * 82,
          y = 12 + 58 * j
        rect(x, y, 77, 53, ink)
        const n = Math.floor(rand() * 7)
        for (let k = 0; k < n; k++) {
          const q = x + 6 + rand() * 5,
            t = y + 50 - k * 5
          rect(q, t - 4, 54 + rand() * 13, 3.92, k % 2 ? '#d1ad78' : paper)
          rect(q + 5, t - 3, rand() * 24, 1.8, '#6f4837')
        }
        if (i === 3 || (!n && rand() > 0.58)) {
          rect(x + 2, y + 2, 73, 49, '#4c3021')
          rect(x + 17, y + 12, 43, 15, sand)
          rect(x + 21, y + 15, 35, 9, paper)
          rect(x + 28, y + 34, 20, 4, sand)
        }
        rect(x, y + 52, 77, 2, '#d18b4d')
      }
    tooth(512, 256)
  })
  for (let season = 0; season < 2; season++)
    tile('poster' + season, 256 * season, 512, 256, 512, () => {
      const warm = season === 1
      const blue = warm ? '#be5025' : '#19638b'
      rect(0, 0, 256, 512, blue)
      disc(155, 161, 96, warm ? sand : '#8fd1df')
      disc(155, 161, 67, paper)
      for (const [x, y, h] of [
        [37, 153, 101],
        [191, 127, 147],
        [136, 183, 104],
        [77, 111, 193],
      ]) {
        const b = warm ? '#d77431' : '#43849f'
        poly(b, [x - 0.661 * h, y + h], [x, y], [x + h * 0.871, y + h])
        poly(blue, [x + h * 0.035, y + 16], [x + h * 0.112, y + 123], [x + h * 0.862, y + h])
        if (!warm)
          poly(
            paper,
            [x - 0.331 * h, y + h * 0.5],
            [x, y],
            [x + 0.29 * h, y + 0.333 * h],
            [x + 6, y + 0.156 * h],
            [x - 14, y + 0.377 * h],
            [x - 18, y + 0.291 * h],
          )
      }
      rect(0, 283, 256, 203, warm ? rust : sea)
      for (let i = 0; i < 93; i++)
        rect(rand() * 249, 283 + rand() * 76, 3 + rand() * 38, rand() * 2.3, '#fff3cd76')
      const dark = warm ? '#552d28' : '#103451'
      for (const s of [-1, 1]) {
        a.save()
        if (s === 1) {
          a.translate(256, 0)
          a.scale(-1, 1)
        }
        for (let i = 0; i < 17; i++) {
          const x = rand() * 64,
            y = 322 + x * 0.68,
            h = rand() * 76 + 34 - x * 0.84
          poly(dark, [x - 0.216 * h, y], [x, y - h], [x + 0.217 * h, y])
        }
        a.restore()
      }
      poly(dark, [0, 307], [48, 335], [162, 362], [256, 315], [256, 512], [0, 512])
      fold(133, 243, 76, paper, sand)
      type('M O R R O W', 128, 53, 22, 182, paper)
      type(warm ? 'SUNPORT' : 'NORTH', 128, 413, 46, 205, paper, 'Georgia')
      type(warm ? 'S U M M E R  /  7' : 'W I N T E R  /  3', 128, 453, 21, 173, sand)
      tooth(256, 512)
      edge(256, 512, paper)
    })
  tile('flights', 512, 512, 512, 256, () => {
    rect(0, 0, 512, 256, ink)
    rect(8, 12, 486, 38, navy)
    fold(44, 33, 24, paper, sand)
    type('D E P A R T U R E S', 216, 40, 25, 249, paper)
    type('18 : 42', 442, 41, 24, 77, sand)
    const list = ['ALDER MILL', 'VESPER', 'SAFFRON', 'CALDERA', 'ORCHARD']
    for (let i = 0; i < 5; i++) {
      const y = 65 + i * 36
      rect(16, y, 476, 31, i % 2 ? navy : '#123344')
      type('M' + (271 + i * 87), 66, y + 24, 21, 78, paper)
      type(list[i], 222, y + 24, 23, 163, paper)
      type(
        i === 1 ? 'DELAYED' : i > 2 ? 'NEXT' : 'ON TIME',
        411,
        y + 24,
        19,
        120,
        i === 1 ? orange : sand,
      )
      for (let j = 0; j < 24; j++) rect(23 + 20 * j, y, 1, 32, '#110a0949')
    }
  })
  tile('monitor', 512, 768, 256, 128, () => {
    rect(0, 0, 256, 128, navy)
    rect(13, 14, 226, 101, '#204a5a')
    rect(16, 17, 91, 94, '#334758')
    fold(61, 59, 34, paper, sand)
    type('MORROW', 61, 94, 12, 71, paper)
    for (let j = 0; j < 6; j++) {
      const y = 26 + j * 14
      disc(123, y, 3.713, j === 4 ? orange : '#72ed9d')
      rect(132, y - 2, 23 + rand() * 54, 4, '#babda4')
      rect(213, y - 2, 11, 4, '#ffe3a7')
    }
  })
  tile('keys', 768, 768, 128, 256, () => {
    rect(0, 0, 128, 256, '#10232f')
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 12; j++) {
        const x = 12 + i * 21,
          y = 13 + j * 19
        rect(x, y, 18, 16, '#526067')
        rect(x + 5, y + 6, 3, 3, paper)
      }
    rect(95, 86, 20, 92, '#788280')
  })
  tile('letter', 896, 768, 128, 256, () => {
    rect(0, 0, 128, 256, paper)
    fold(36, 33, 17, navy, rust)
    type('AIR POST', 82, 37, 11, 55, ink)
    for (let j = 0; j < 21; j++) rect(22, 65 + j * 6.2, 27 + rand() * 58, 1.7, '#706963')
    disc(89, 202, 22, rust, 3)
    fold(89, 206, 15, rust, orange)
  })
  tile('stamp', 512, 896, 256, 128, () => {
    rect(0, 0, 256, 128, paper)
    for (let x = -2; x < 16; x++) {
      for (const y of [14, 106]) line(x % 2 ? navy : rust, 8, [x * 21, y + 8], [x * 21 + 7, y])
    }
    fold(58, 67, 37, navy, rust)
    type('A I R   M A I L', 165, 57, 20, 121, navy)
    for (let i = 0; i < 24; i++) rect(114 + i * 4.5, 69, 1 + rand() * 2, 21, ink)
  })
  return draw
}
