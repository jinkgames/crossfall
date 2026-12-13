import * as T from 'three'
import { plate } from './signage.js'
import { seedGen } from './terrain.js'

const tau = 2 * Math.PI
// Compass pavement. The inlaid axis links both libraries to the orrery.
export function meridian(a, rand) {
  const cobalt = '#1c4164',
    gold = '#d7a34e',
    azure = '#26798b'
  function compass(radius) {
    a.save()
    a.scale(radius, radius)
    for (const [r, c] of [
      [1, cobalt],
      [0.986, gold],
      [0.975, cobalt],
      [0.9, gold],
      [0.89, azure],
      [0.864, '#f2cb87'],
    ]) {
      a.fillStyle = c
      a.beginPath()
      a.arc(0, 0, r, 0, tau)
      a.fill()
    }
    for (let i = 0; i < 96; i++) {
      a.rotate(tau / 96)
      const long = i % 8 === 7
      a.fillStyle = long ? '#ffe2a2' : gold
      a.fillRect(-0.005, 0.915, 0.01, long ? 0.06 : 0.031)
      if (i % 4 === 3) {
        for (const s of [-1, 1]) {
          a.fillStyle = s < 0 ? cobalt : azure
          a.beginPath()
          a.moveTo(0, long ? 0.86 : 0.7)
          a.lineTo(0, 0.38)
          a.lineTo(s * 0.091, 0.43)
          a.fill()
        }
      }
    }
    for (const [r, c] of [
      [0.46, gold],
      [0.435, cobalt],
      [0.365, azure],
      [0.28, gold],
    ]) {
      a.fillStyle = c
      a.beginPath()
      a.arc(0, 0, r, 0, tau)
      a.fill()
    }
    a.restore()
  }
  for (const s of [-1, 1]) {
    a.save()
    a.scale(s, s)
    for (const [x, z, h] of [
      [3, 4.8, 22.72],
      [-7.52, 6.1, 21.44],
      [7.5, 18.45, 9.1],
      [16.8, 4.6, 22.9],
    ]) {
      a.fillStyle = cobalt
      a.fillRect(x - 0.238, z, 0.476, h)
      for (const u of [-1, 1]) {
        a.fillStyle = gold
        a.fillRect(x + u * 0.196 - 0.022, z, 0.044, h)
      }
      for (let v = z + 0.22; v < z + h; v += 0.49) {
        if (rand() < 0.07) continue
        a.save()
        a.translate(x, v)
        a.rotate(0.7854)
        a.fillStyle = rand() < 0.41 ? '#c9b482' : azure
        a.fillRect(-0.102, -0.102, 0.204, 0.204)
        a.restore()
      }
    }
    a.translate(3, 20.73)
    compass(2.06)
    a.restore()
  }
  compass(5.26)
}

// The star charts, bindings, tiles and leaded glass all share one drawing
// surface. Leave an eight pixel margin inside each panel on the sheet.
export function almanac(solid) {
  const rand = seedGen(2169)
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 1024
  const a = sheet.getContext('2d')
  const gilt = '#f3bc62',
    ink = '#142840',
    brass = '#9d5b28',
    ivory = '#fff4cb'
  const rect = (x, y, w, h, c) => {
    a.fillStyle = c
    a.fillRect(x, y, w, h)
  }
  const line = (c, w, ...points) => {
    a.strokeStyle = c
    a.lineWidth = w
    a.beginPath()
    for (const [x, y] of points) a.lineTo(x, y)
    a.stroke()
  }
  const disc = (x, y, r, c, width = 0) => {
    a.beginPath()
    a.arc(x, y, r, 0, tau)
    if (width) {
      a.lineWidth = width
      a.strokeStyle = c
      a.stroke()
    } else {
      a.fillStyle = c
      a.fill()
    }
  }
  const star = (x, y, r, c) => {
    a.fillStyle = c
    a.beginPath()
    for (let j = 0; j < 16; j++) {
      const u = (j * tau) / 16,
        d = j % 2 === 1 ? 0.31 : j % 4 ? 0.63 : 1
      a.lineTo(x + Math.cos(u) * r * d, y + Math.sin(u) * r * d)
    }
    a.fill()
  }
  const tiles = {}
  function tile(name, x, y, w, h, paint) {
    tiles[name] = [x + 8, y + 8, w - 16, h - 16]
    a.save()
    a.translate(x, y)
    a.beginPath()
    a.rect(0, 0, w, h)
    a.clip()
    paint()
    a.restore()
  }
  function field(dark) {
    for (let j = 0; j < 190; j++) {
      disc(
        15 + rand() * 480,
        rand() * (dark ? 512 : 237),
        rand() * 1.75 + 0.25,
        dark ? '#e1f1ffab' : '#7c534083',
      )
    }
    for (let j = 0; j < 10; j++) {
      let x = rand() * 393 + 16,
        y = rand() * (dark ? 355 : 127) + 40
      for (let k = 0; k < 5; k++) {
        const u = x + 16 + rand() * 21,
          v = y + rand() * 84 - 42
        line(dark ? '#d5e8ff83' : '#66372985', 1.8, [x, y], [u, v])
        if (k === 0) star(x, y, 10, dark ? gilt : brass)
        disc(u, v, 2 + rand() * 3, dark ? ivory : ink)
        x = u
        y = v
      }
    }
  }
  tile('dial', 0, 0, 512, 512, () => {
    rect(0, 0, 512, 512, ink)
    rect(15, 15, 482, 482, brass)
    rect(19, 19, 474, 474, gilt)
    rect(22, 22, 468, 468, '#174867')
    disc(256, 256, 223, ink)
    field(true)
    a.translate(256, 256)
    for (const r of [98, 152, 187, 197, 221]) disc(0, 0, r, gilt, r === 221 ? 6 : 2)
    for (let i = 0; i < 120; i++) {
      a.rotate(tau / 120)
      const long = i % 10 === 9
      rect(-1.6, 200, 3.2, long ? 21 : 8, gilt)
      if (long) line('#dbbc7899', 1, [0, 60], [0, 192])
      if (i % 30 === 29) {
        star(188, 188, 28, gilt)
        disc(188, 188, 5, ink)
      }
    }
    disc(0, 0, 60, ink)
    star(0, 0, 105, gilt)
    disc(0, 0, 26, ink)
    disc(0, 0, 18, ivory)
  })
  tile('archive', 512, 0, 512, 512, () => {
    rect(0, 0, 512, 512, '#271a1b')
    const leather = [
      '#a94029',
      '#e2a963',
      '#137389',
      '#564157',
      '#b76637',
      '#d7bc89',
      '#708484',
      '#74402d',
    ]
    for (let j = 0; j < 4; j++) {
      const y = 118 + 121 * j
      for (let x = 20; x < 478; ) {
        const w = 9 + rand() * 23,
          h = 55 + rand() * 49,
          c = leather[Math.floor(rand() * leather.length)]
        a.save()
        a.translate(x, y)
        if (x < 440 && rand() < 0.085) {
          a.rotate(0.21)
          x += 18
        }
        rect(0, -h, w - 1, h, c)
        rect(1, -h, 3, h, '#ffe5ad66')
        rect(w - 5, -h, 5, h, '#170b1469')
        for (const k of [7, 14, h - 9]) rect(0, -k, w - 1, 2, rand() < 0.5 ? brass : gilt)
        if (rand() < 0.58) {
          rect(2, 23 - h, w - 5, 19, ink)
          rect(3, 26 - h, w - 7, 2, gilt)
          rect(3, 30 - h, w - 7, 2, ivory)
        }
        a.restore()
        x += w
      }
      rect(0, y - 11, 512, 10, '#10091a64')
      rect(0, y, 512, 13, '#6b391c')
      rect(0, y, 512, 4, '#d29457')
    }
    for (const x of [0, 245, 492]) {
      rect(x, 0, 20, 512, '#7a3923')
      rect(x, 0, 5, 512, '#3f292a')
      rect(x + 14, 0, 3, 512, '#c4825d')
    }
  })
  tile('tile', 0, 512, 512, 256, () => {
    rect(0, 0, 512, 256, '#0d4054')
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const x = 8 + 124 * i,
          y = 8 + 120 * j
        line(ivory, 5, [x - 64, y], [x, y - 60], [x + 64, y], [x, y + 60], [x - 64, y])
        for (const [k, c] of [
          [52, gilt],
          [45, '#28658f'],
          [30, ivory],
          [21, '#8a4333'],
        ])
          star(x, y, k, c)
        disc(x + 62, y + 60, 21, '#048686')
        disc(x + 62, y + 60, 19, gilt, 4)
        star(x + 62, y + 60, 14, ivory)
      }
    for (let j = 0; j < 160; j++)
      rect(rand() * 512, rand() * 256, rand() * 7 + 1, rand() * 6 + 2, '#aaa09856')
  })
  tile('chart', 0, 768, 512, 256, () => {
    rect(0, 0, 512, 256, brass)
    rect(18, 18, 476, 220, '#e1b57e')
    rect(23, 23, 466, 210, '#f6d49f')
    for (let v = 0; v < 2; v++) {
      const x = v * 232 + 143
      a.save()
      disc(x, 128, 96, brass, 3)
      a.clip()
      for (let i = 1; i < 5; i++) disc(x, 128, 21 * i, '#6e3c335c', 2)
      field(false)
      for (let j = 0; j < 5; j++) line('#8a493999', 1, [x - 94, j * 36 + 56], [x + 94, j * 36 + 56])
      a.restore()
    }
  })
  for (const glass of [true, false]) {
    tile(glass ? 'glass' : 'door', glass ? 512 : 768, 512, 256, 512, () => {
      rect(0, 0, 256, 512, ink)
      rect(18, 18, 220, 476, brass)
      rect(24, 24, 208, 464, '#132e41')
      a.beginPath()
      a.moveTo(35, 486)
      a.lineTo(35, 173)
      a.quadraticCurveTo(35, 101, 128, 31)
      a.quadraticCurveTo(221, 101, 221, 173)
      a.lineTo(221, 486)
      a.closePath()
      a.strokeStyle = gilt
      a.lineWidth = 9
      a.stroke()
      a.clip()
      if (glass) {
        const fade = a.createLinearGradient(0, 70, 28, 480)
        fade.addColorStop(0, '#ff7442')
        fade.addColorStop(0.39, '#ffda7c')
        fade.addColorStop(1, '#cf6231')
        rect(0, 0, 256, 512, fade)
        for (let i = -460; i < 512; i += 52) {
          line('#4f262a', 4, [10, i], [246, i + 236])
          line('#4f262a', 4, [246, i], [10, i + 236])
        }
        for (let i = 0; i < 4; i++) {
          star(128, 125 + i * 104, 56, ink)
          star(128, 125 + i * 104, 41, ivory)
        }
      } else {
        rect(0, 0, 256, 512, '#266081')
        for (let j = 0; j < 11; j++) {
          rect(26 + 20 * j, 0, 5, 512, '#143446')
          rect(31 + 20 * j, 0, 2, 512, '#387e9e')
        }
        for (let y of [168, 235, 404, 463]) {
          rect(0, y, 256, 19, ink)
          rect(0, y, 256, 4, brass)
          for (let x = 52; x < 218; x += 38) disc(x, y + 11, 4, gilt)
        }
        for (const x of [91, 165]) {
          star(x, 309, 37, brass)
          disc(x, 308, 9, gilt)
          disc(x, 327, 19, gilt, 5)
        }
        disc(128, 117, 29, gilt, 5)
        star(128, 117, 21, ivory)
        rect(124, 129, 7, 356, '#141b23')
      }
    })
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const panel = new T.MeshStandardMaterial({ map })
  const pane = panel.clone()
  pane.color.multiplyScalar(3.27)
  return (name, x, y, z, w, h, angle = 0) =>
    plate(solid, name === 'glass' ? pane : panel, x, y, z, w, h, angle, ...tiles[name])
}

// Distant houses are too small to need separate window meshes. Each
// course on the facade is one floor with a mix of lit and dark rooms.
export function windows() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d'),
    rand = seedGen(1104)
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  rect(0, 0, 512, 512, '#ac8276')
  for (let i = 0; i < 6000; i++)
    rect(rand() * 512, rand() * 512, rand() * 12, rand() * 6, rand() < 0.6 ? '#371a260c' : '#e4b8870c')
  for (let j = 0; j < 4; j++) {
    const y = j * 128
    rect(0, y, 512, 17, '#522e455c')
    rect(0, y + 115, 512, 6, '#dfb37c')
    rect(0, y + 121, 512, 7, '#5b424a')
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5) * 512) / 6
      rect(x - 23, y + 27, 46, 69, '#573f41')
      const glow = rand() > 0.6
      g.fillStyle = glow ? '#ffc676' : '#302b43'
      g.beginPath()
      g.arc(x, y + 51, 16, Math.PI, 2 * Math.PI)
      g.lineTo(x + 16, y + 90)
      g.lineTo(x - 16, y + 90)
      g.fill()
      rect(x - 2, y + 32, 4, 59, '#613634')
      rect(x - 18, y + 51, 36, 4, '#693330')
      if (rand() < 0.66)
        for (const side of [-1, 1]) {
          rect(x + side * 25 - 9, y + 35, 18, 56, '#203b49')
          for (let k = 0; k < 7; k++) rect(x + side * 25 - 7, y + 39 + k * 7, 14, 2, '#325354')
        }
      rect(x - 27, y + 94, 54, 5, '#ddbe9a')
      rect(x - 27, y + 99, 54, 5, '#3023386c')
    }
  }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map })
}
