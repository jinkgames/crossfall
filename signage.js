import * as T from 'three'

const tau = 2 * Math.PI
function disc(a, x, y, r, color) {
  a.fillStyle = color
  a.beginPath()
  a.arc(x, y, r, 0, tau)
  a.fill()
}

function lettering(a, text, font, x, w, h, color) {
  a.save()
  a.font = font
  const bounds = a.measureText(text)
  if (Number.isFinite(bounds.width) && bounds.width > 0) {
    const rise = bounds.actualBoundingBoxAscent || 72,
      fall = bounds.actualBoundingBoxDescent || 0
    a.translate(x, 0)
    a.scale(w / bounds.width, h / (rise + fall))
    a.textAlign = 'center'
    a.fillStyle = color
    a.fillText(text, 0, (rise - fall) / 2)
  }
  a.restore()
}

// Three firs in the setting sun, cut out of the painted enamel.
function mill(a, w, bg, fg) {
  const gold = '#e3a046'
  disc(a, 0, 0, 40, fg)
  disc(a, 0, 0, 37, bg)
  disc(a, 0, 0, 33, gold)
  a.save()
  a.clip()
  for (const x of [-18, 18, 0]) {
    const y = x ? -5 : -26
    a.fillStyle = bg
    for (let i = 0; i < 3; i++) {
      const width = 8 + i * 4,
        top = y + i * 12
      a.beginPath()
      a.moveTo(x, top)
      a.lineTo(x + width, top + 20)
      a.lineTo(x - width, top + 20)
      a.fill()
    }
    a.fillRect(x - 2, y + 39, 4, 14)
  }
  a.restore()
  for (const side of [-1, 1]) {
    const title = side < 0 ? 'ALDER' : 'MILL'
    const x = side * (w * 0.25 + 17),
      width = w * 0.5 - 70
    a.save()
    a.translate(1.5, 2.7)
    lettering(a, title, 'bold 100px Georgia', x, width, 55, '#121c17')
    a.translate(-1.5, -2.7)
    lettering(a, title, 'bold 100px Georgia', x, width, 55, fg)
    a.restore()
  }
}

// Work in units of one hundredth of the height, irrespective of the aspect
// ratio of the storefront. Keep the edge color in the mipmap gutters.
function paint(a, tile, arena) {
  const { text, bg, fg, width, height, y, w, h } = tile
  const span = (100 * w) / h
  a.fillStyle = bg
  a.fillRect(0, y - 8, width + 16, height + 16)
  a.save()
  a.translate(8 + width / 2, y + height / 2)
  a.scale(width / span, height / 100)
  a.beginPath()
  a.rect(-span / 2, -50, span, 100)
  a.clip()
  const metro = arena === 3,
    coast = arena === 4
  const trim = arena === 2 ? '#e0af63' : fg
  a.strokeStyle = trim
  a.lineWidth = metro ? 1.35 : 2
  a.strokeRect(5 - span / 2, -45, span - 10, 90)
  if (arena === 2) mill(a, span, bg, fg)
  else if (metro && text === 'CENTRAL') {
    disc(a, 51 - span / 2, 0, 35, fg)
    lettering(a, 'M', '100px Anton', 51 - span / 2, 38, 39, bg)
    lettering(a, text, '100px Barlow', 38, span - 124, 59, fg)
  } else if (coast) {
    const ink = text === 'PORTO SOLE' ? '#f2ad4b' : '#bf582b'
    lettering(a, text, 'bold 100px Georgia', 0, Math.min(span - 184, text.length * 53), 54, fg)
    for (const side of [-1, 1]) {
      a.save()
      a.translate(side * (span / 2 - 54), 0)
      disc(a, 0, 0, 14, ink)
      for (let i = 0; i < 12; i++) {
        a.rotate(tau / 12)
        a.fillRect(-2, 18, 4, 11)
      }
      a.restore()
    }
  } else {
    const serial = arena < 2 && h < 0.7,
      letter = text.length === 1
    const width = letter ? 52 : Math.min(span - (serial ? 63 : 40), text.length * (metro ? 50 : 48))
    lettering(
      a,
      text,
      letter ? '100px Anton' : '100px Barlow',
      serial ? -16 : 0,
      width,
      letter ? 73 : 58,
      fg,
    )
    a.fillStyle = fg
    if (serial) {
      for (let i = 0; i < 14; i++) a.fillRect(span / 2 - 43, -30 + i * 4.4, 24, i % 3 === 0 ? 3.5 : 1.6)
    } else if (metro) {
      for (const side of [-1, 1])
        for (let i = -1; i <= 1; i++) {
          const len = (span - width) / 2 - 52
          a.fillRect((side * (span + width)) / 4 - len / 2, i * 9, len, 3)
        }
    }
  }
  if (metro) {
    a.fillStyle = '#02132733'
    for (let i = -50; i < 50; i += 2.5) a.fillRect(-span / 2, i, span, 0.65)
  } else {
    let seed = 137
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < span * 2; i++) {
      a.fillStyle = i % 2 ? '#fff4d82c' : '#2417044a'
      a.fillRect((random() - 0.5) * span, (random() - 0.5) * 100, 1 + random() * 4, random() * 1.8)
    }
  }
  for (const x of [11 - span / 2, span / 2 - 11])
    for (const v of [-39, 39]) {
      disc(a, x, v + 0.6, 2.45, '#171711bd')
      disc(a, x, v - 0.5, 1.7, '#ebdbc6')
    }
  a.restore()
}

// Painted plates use an inset on the source rectangle so distant
// mip levels can reach the border without picking up a neighboring tile.
export function plate(root, material, x, y, z, w, h, angle, u, v, width, height) {
  const g = new T.PlaneGeometry(w, h),
    uv = g.attributes.uv,
    sheet = material.map.image
  for (let i = 0; i < 4; i++) {
    uv.setXY(
      i,
      (u + uv.getX(i) * width) / sheet.width,
      1 - (v + (1 - uv.getY(i)) * height) / sheet.height,
    )
  }
  const o = new T.Mesh(g, material)
  o.position.set(x, y, z)
  o.rotation.y = angle
  root.add(o)
  return o
}

export function signage(root, boards, arena) {
  if (!boards.length) return
  // Identical faces share a strip. Size each strip to the board and leave
  // eight pixels of bleed on every edge for distant oblique views.
  const tiles = new Map()
  let atlasWidth = 0,
    atlasHeight = 0
  for (const board of boards) {
    const { w, h, text, bg, fg } = board
    const key = [text, w, h, bg, fg].join('|')
    if (!tiles.has(key)) {
      const width = Math.ceil(Math.min(1024, w * 196))
      const height = Math.ceil(Math.min(288, h * 196))
      tiles.set(key, { ...board, width, height, y: atlasHeight + 8 })
      atlasWidth = Math.max(atlasWidth, width + 16)
      atlasHeight += height + 16
    }
    board.tile = tiles.get(key)
  }
  const c = document.createElement('canvas')
  c.width = atlasWidth
  c.height = atlasHeight
  const a = c.getContext('2d')
  for (const tile of tiles.values()) paint(a, tile, arena)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshStandardMaterial({ map, roughness: 0.72 })
  if (arena === 3) {
    material.emissive.set(0xffffff)
    material.emissiveMap = map
    material.emissiveIntensity = 0.95
  }
  for (const { x, y, z, w, h, angle, tile } of boards) {
    plate(root, material, x, y, z, w, h, angle, 8, tile.y + 8, tile.width, tile.height)
  }
}

// Keep each arena’s illustrated panels in one texture and one batch.
// An eight-pixel inset keeps neighboring colors out of distant mip levels.
export function artwork(solid) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 1024
  const a = sheet.getContext('2d')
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
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const panel = new T.MeshStandardMaterial({ map })
  function draw(name, x, y, z, w, h, angle = 0, light = 1) {
    const item = plate(solid, panel, x, y, z, w, h, angle, ...tiles[name])
    if (light !== 1) {
      item.material = panel.clone()
      item.material.color.multiplyScalar(light)
    }
    return item
  }
  return { a, rect, line, disc, tile, draw }
}
