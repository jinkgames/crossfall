import { artwork } from './signage.js'

const amber = '#ffad23',
  ice = '#7de9f7',
  ink = '#142833',
  paper = '#f4f7e8',
  teal = '#078395'
const tau = 2 * Math.PI
export function stationArt(solid) {
  const { a, tile, rect, line, disc, draw } = artwork(solid)
  const label = (text, x, y, size, color, width) => {
    a.save()
    a.textAlign = 'center'
    a.fillStyle = color
    a.font = '900 ' + size + 'px Arial, sans-serif'
    a.fillText(text, x, y, width)
    a.restore()
  }
  const bolts = (x, y, w, h) => {
    for (const u of [x, x + w])
      for (const v of [y, y + h]) {
        disc(u, v + 1, 5, ink)
        disc(u, v, 3.5, '#ced4ce')
        line(ink, 1.5, [u - 2, v + 2], [u + 2, v - 2])
      }
  }
  function stripes(y, h, w) {
    rect(0, y, w, h, amber)
    for (let x = -24; x < w + h; x += 60) {
      line(ink, 23, [x, y - 10], [x - h - 20, y + h + 10])
    }
  }
  tile('station', 0, 0, 640, 224, () => {
    rect(0, 0, 640, 224, ink)
    rect(8, 8, 624, 6, teal)
    rect(8, 210, 624, 6, teal)
    // The sun and the caldera beneath it are cut from the same disc.
    disc(121, 108, 78, amber)
    disc(119, 93, 42, '#ffdb54')
    line(ink, 24, [36, 139], [91, 88], [119, 111], [145, 84], [201, 135])
    rect(33, 132, 174, 62, ink)
    for (let i = 0; i < 3; i++) rect(45 + i * 11, 141 + 14 * i, 151 - 22 * i, 7, i ? teal : ice)
    label('CALDERA', 404, 122, 91, paper, 379)
    label('G E O T H E R M A L', 405, 168, 33, ice, 374)
    bolts(23, 23, 594, 178)
  })
  tile('glass', 0, 224, 640, 288, () => {
    const sky = a.createLinearGradient(0, 0, 0, 288)
    sky.addColorStop(0, '#172f3a')
    sky.addColorStop(0.6, '#386175')
    sky.addColorStop(1, '#768c8e')
    rect(0, 0, 640, 288, sky)
    // Reflected roof lights and the hollow space between offices.
    for (let j = 0; j < 3; j++) {
      const x = 4 + j * 212
      rect(x + 9, 59, 165, 172, '#152635')
      rect(x + 15, 66, 151, 149, '#274457')
      rect(x + 18, 64, 8, 149, '#101f2b')
      for (let k = 0; k < 6; k++) {
        rect(x + 41 + 17 * k, 79, 9, 106, '#486881')
        rect(x + 41 + 17 * k, 98, 9, 4, k % 3 ? paper : amber)
      }
      line('#78bcc2', 5, [x + 16, 0], [x + 35, 52], [x + 170, 52])
      line('#b7ebf2', 9, [x + 42, 11], [x + 148, 11])
      rect(x + 104, 156, 67, 48, ink)
      rect(x + 110, 163, 53, 34, '#386680')
      rect(x + 117, 174, 35, 2, ice)
      rect(x + 136, 200, 6, 18, ink)
    }
    rect(0, 213, 640, 85, '#182935')
    line('#c9ffff39', 71, [-30, 254], [608, -2])
    line('#e0ffff24', 15, [163, 222], [707, 5])
    line('#9af1ff21', 130, [467, 300], [332, -21])
    for (let x = 0; x < 651; x += 160) {
      rect(x - 9, 0, 15, 288, '#0c1b21')
      rect(x + 5, 0, 4, 288, '#849fa0')
    }
    rect(0, 239, 640, 8, '#bbcccd')
    rect(0, 22, 640, 7, ink)
  })
  const dial = (x, y, r, angle) => {
    a.save()
    a.translate(x, y)
    a.scale(r / 150, r / 150)
    for (const [rad, c] of [
      [150, ink],
      [139, '#80929b'],
      [132, '#253845'],
      [120, paper],
      [112, '#e9ebd9'],
    ])
      disc(0, 0, rad, c)
    for (let j = -24; j <= 24; j++) {
      a.save()
      a.rotate(j * 0.1)
      rect(-2, -112, 4, j % 4 ? 14 : 28, j > 15 ? '#ec5128' : ink)
      if (j < 16 && j > -15) rect(-6, -112, 12, 10, '#008f94')
      a.restore()
    }
    label('MPa', 0, 58, 27, ink, 89)
    a.rotate(angle)
    rect(-4, -97, 8, 119, '#ff4324')
    disc(0, 0, 15, ink)
    disc(0, 0, 7, '#b4b0a0')
    a.restore()
  }
  tile('gauge', 640, 0, 384, 384, () => {
    rect(0, 0, 384, 384, '#29404b')
    dial(192, 192, 174, 0.873)
    bolts(29, 29, 326, 326)
  })
  tile('hazard', 640, 384, 384, 128, () => stripes(0, 128, 384))
  tile('meter', 0, 512, 384, 512, () => {
    rect(0, 0, 384, 512, '#1e3542')
    rect(27, 25, 330, 223, '#446472')
    rect(32, 29, 319, 210, '#0b1e2c')
    label('C O O L I N G    /    L O O P', 192, 62, 19, ice, 277)
    line(ice, 5, [52, 137], [108, 137], [108, 93], [275, 93], [275, 137], [330, 137])
    line(amber, 5, [52, 151], [108, 151], [108, 195], [275, 195], [275, 151], [330, 151])
    for (let i = 0; i < 4; i++) {
      const x = 85 + i * 69
      rect(x - 21, 114, 42, 60, ink)
      disc(x, 145, 21, i === 1 ? amber : ice)
      disc(x, 145, 16, ink)
      for (let j = -1; j <= 1; j++) rect(x - 6, 143 + j * 7, 12, 4, i === 1 ? amber : ice)
    }
    label('187.5', 192, 129, 22, paper, 57)
    dial(99, 335, 80, -0.763)
    dial(282, 335, 80, 0.516)
    for (let i = 0; i < 6; i++) {
      const x = 57 + i * 54
      disc(x, 455, 24, ink)
      disc(x, 453, 16, [teal, teal, amber, paper, '#d34d22', '#ff5c31'][i])
      disc(x - 5, 447, 5, '#fff9')
    }
    bolts(18, 18, 348, 477)
  })
  tile('door', 384, 512, 256, 512, () => {
    rect(0, 0, 256, 512, ink)
    rect(24, 24, 208, 466, teal)
    rect(38, 44, 180, 197, ink)
    rect(51, 57, 154, 169, '#739cac')
    line('#ffffff42', 38, [65, 178], [192, 104])
    for (let y = 70; y < 225; y += 11) rect(51, y, 154, 4, '#263e51')
    rect(47, 267, 131, 53, '#ffc152')
    label('POWER', 112, 305, 30, ink, 113)
    rect(181, 260, 18, 87, '#a9bcc6')
    rect(157, 285, 45, 12, paper)
    for (let i = 0; i < 9; i++) rect(56, 378 + i * 9, 144, 5, ink)
    rect(24, 461, 208, 25, '#769098')
  })
  for (let i = 0; i < 2; i++)
    tile('bay' + i, 640 + 192 * i, 512, 192, 288, () => {
      rect(0, 0, 192, 288, i ? teal : '#c94a22')
      label('U N I T', 96, 66, 33, paper, 133)
      label('0' + (i + 1), 96, 222, 161, paper, 156)
      rect(25, 239, 142, 9, amber)
      bolts(19, 19, 154, 250)
    })
  tile('vent', 640, 800, 384, 224, () => {
    rect(0, 0, 384, 224, '#3e5b65')
    for (let i = 0; i < 9; i++) {
      rect(24, 24 + 20 * i, 336, 19, ink)
      rect(24, 24 + 20 * i, 336, 6, '#b5c5bc')
      rect(24, 30 + 20 * i, 336, 5, '#57717b')
    }
    rect(127, 19, 6, 186, '#44545f')
    rect(252, 19, 6, 186, '#44545f')
    bolts(18, 18, 348, 188)
  })
  return draw
}

// Painted paths turn off at the landings. A pair of tire marks and the
// drain covers carry straight through the service road under the turbine.
export function flow(a, rand) {
  const hazard = '#f7aa21',
    navy = '#253344',
    sun = '#fff2cc',
    blue = '#027e95'
  const strip = (x, y, w, h, c) => {
    a.fillStyle = c
    a.fillRect(x, y, w, h)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 8 + rand() * 5
    a.save()
    a.translate(x, rand() - 0.5)
    a.rotate((rand() - 0.5) * 0.39)
    for (let j = 0; j < 2; j++) {
      const top = rand() * 20 - 28
      for (let y = top; y < top + 15; y += 0.24) {
        for (const v of [-1, 1]) {
          const t = j * 1.816 + v * 0.069
          strip(t, y, 0.071, 0.154, '#1b28342f')
        }
      }
    }
    a.restore()
  }
  function hatch(x, z, w, d) {
    a.save()
    a.translate(x, z)
    strip(-w * 0.5, -d * 0.5, w, d, navy)
    a.beginPath()
    a.rect(-w * 0.5, -d * 0.5, w, d)
    a.clip()
    a.rotate(0.67)
    for (let i = -w; i < w; i += 0.48) strip(i, -w, 0.241, w * 2, hazard)
    a.restore()
  }
  function arrow(x, z, r, c) {
    a.save()
    a.translate(x, z)
    a.rotate(r)
    for (const u of [-1, 1]) {
      a.save()
      a.rotate(0.705 * u)
      strip(u < 0 ? -0.254 : 0, -0.104, 0.232, 1.289, c)
      a.restore()
    }
    strip(-0.173, 0.368, 0.346, 1.37, c)
    a.restore()
  }
  function drain(x, z, w, d) {
    strip(x - w / 2 - 0.062, z - d / 2 - 0.062, w + 0.124, d + 0.124, '#657685')
    strip(x - w / 2, z - d / 2, w, d, navy)
    for (let i = -d / 2 + 0.06; i < d / 2; i += 0.184) strip(x - w / 2, z + i, w, 0.082, '#8e9ea4')
  }
  for (const s of [-1, 1]) {
    a.save()
    if (s < 0) a.rotate(Math.PI)
    const c = s > 0 ? hazard : blue
    strip(-2.512, 10.818, 7.863, 0.255, c)
    hatch(1.42, 11.237, 7, 0.548)
    for (const v of [-1, 1]) {
      const x = 1.431 + v * 3.928
      a.beginPath()
      a.moveTo(x, 10.821)
      a.lineTo(x, 14.624)
      a.lineTo(x + 1.295 * v, 16.016)
      a.lineTo(x + 1.295 * v, 27.48)
      a.strokeStyle = c
      a.lineWidth = 0.172
      a.stroke()
      strip(x + 1.622 * v, 18.689, 0.073, 8.778, sun)
      strip(x, 1.22, 0.117, 5.427, sun)
    }
    drain(-1.83, 5.45, 0.59, 10.9)
    drain(4.67, 17.84, 0.614, 10.917)
    strip(-2.342, 0, 0.117, 7.31, hazard)
    strip(2.342, 0, 0.117, 7.31, hazard)
    for (let z = 0.5; z < 6; z += 1.699) strip(-0.059, z, 0.118, 0.779, sun)
    for (const x of [9.4, -12.6]) {
      hatch(x, 17.526, 3.951, 0.528)
      arrow(x, 18.287, 0, '#fee6ab')
    }
    for (const x of [6.11, -8.31]) {
      arrow(x, 12.29, 0, c)
      for (let z = 1.69; z < 9.7; z += 1.633) strip(x - 0.066, z, 0.136, 0.771, hazard)
    }
    for (const dz of [1.184, 2.662, 4.141, 5.621]) strip(-5.296, 17.418 + dz, 1.771, 0.2, sun)
    a.font = '900 76px Arial, sans-serif'
    a.textAlign = 'center'
    a.save()
    a.translate(1.242, 16.743)
    a.scale(0.041, 0.039)
    a.fillStyle = c
    a.fillText(s > 0 ? '01' : '02', 0, 0, 118)
    a.restore()
    strip(-1.154, 17.014, 4.812, 0.159, c)
    for (const x of [-19.69, 14.795]) {
      strip(x, 0, 0.168, 26.63, blue)
      for (let i = 1; i < 26; i += 2.4) strip(x + 0.316, i, 0.1, 1.283, sun)
    }
    strip(-20.46, 25.578, 40.92, 0.19, sun)
    for (let x = -18; x <= 18; x += 3.4) strip(x, 25.793, 0.159, 1.627, hazard)
    a.restore()
  }
}
