import { seedGen } from './terrain.js'

// One painted pane for the clock rings and the stamp in the last letter.
// The bright horizon and the flight paths run across all three cuts.
export function wishPlate(wish, size = 896) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const p = canvas.getContext('2d')
  const rand = seedGen(1731),
    tau = 2 * Math.PI
  p.scale(size / 640, size / 640)
  p.lineJoin = p.lineCap = 'round'
  const ivory = '#fff3c7',
    gold = '#ffbc56',
    night = '#0b1b3a',
    honey = '#ffe197'
  function wash(path, fill, ink, width = 2) {
    const shape = new Path2D(path)
    if (fill) {
      p.fillStyle = fill
      p.fill(shape)
    }
    if (ink) {
      p.strokeStyle = ink
      p.lineWidth = width
      p.stroke(shape)
    }
  }
  function disc(x, y, r, fill) {
    p.beginPath()
    p.arc(x, y, r, 0, tau)
    p.fillStyle = fill
    p.fill()
  }
  function star(x, y, r, c) {
    p.save()
    p.translate(x, y)
    p.scale(r / 10, r / 10)
    wash('M0-14Q1-1 9 0Q1 1 0 14Q-1 1-9 0Q-1-1 0-14', c)
    p.restore()
  }
  const sky = p.createLinearGradient(0, 0, 0, 515)
  for (const [stop, color] of [
    [0, '#0c143d'],
    [0.39, '#253870'],
    [0.61, '#286380'],
    [0.78, '#47a2ab'],
    [0.898, '#ff9863'],
    [1, '#ffe8a1'],
  ])
    sky.addColorStop(stop, color)
  p.fillStyle = sky
  p.fillRect(0, 0, 640, 640)
  for (let i = 0; i < 245; i++) {
    const x = rand() * 640,
      y = rand() * 427
    disc(x, y, 0.46 + rand() * 1.47, i % 4 ? ivory : gold)
    if (i % 14 === 0) star(x, y, 4 + rand() * 6, ivory)
  }
  // Sunburst engraved through the blue enamel.
  const cx = wish === 3 ? 165 : 464,
    cy = wish === 2 ? 131 : 158
  const glow = p.createRadialGradient(cx, cy, 24, cx, cy, 142)
  glow.addColorStop(0, '#ffefd280')
  glow.addColorStop(1, '#ffba5e00')
  disc(cx, cy, 142, glow)
  p.save()
  p.translate(cx, cy)
  for (let i = 0; i < 60; i++) {
    p.rotate(tau / 60)
    wash('M0 -34V-' + (i % 5 ? 48 : 72), null, honey, i % 5 ? 0.83 : 1.64)
  }
  p.restore()
  disc(cx, cy, 32, honey)
  disc(cx - 6, cy - 6, 23, ivory)
  // Water, distant ridges and a warm line of reflected sky.
  wash('M0 366L90 419L169 396L201 404L304 384L432 422L578 352L650 409V660H0Z', '#2a6283')
  wash('M0 387L102 444L190 418L316 462L491 387L524 407L652 354V640H0Z', '#193760')
  wash('M0 453Q239 448 652 452V650H0Z', '#14627c')
  for (let i = 0; i < 73; i++) {
    const x = 328 + (rand() - 0.5) * 0.89 * 376,
      y = 453 + rand() * 165
    p.fillStyle = Math.abs(x - 320) < 64 ? ivory : i % 2 ? '#42a6a6' : '#3888a6'
    p.fillRect(x, y, 5 + rand() * 47, 1 + rand() * 2)
  }
  for (let s of [-1, 1]) {
    p.save()
    if (s === -1) {
      p.translate(640, 0)
      p.scale(-1, 1)
    }
    wash('M0 396C125 395 161 503 285 524L150 547L367 623V657H0Z', night)
    for (let i = 0; i < 34; i++) {
      const x = rand() * 267
      const y = 431 + 0.335 * x
      p.save()
      p.translate(x, y)
      const sc = (0.36 + 1.496 * rand()) * (1.1 - x / 321)
      p.scale(sc, sc)
      wash('M0-143L-12-84L-7-89L-24-44L-12-51L-33-9L-5-15V7H5V-16L31-10L12-51L25-44L8-90L14-84Z', night)
      p.restore()
    }
    p.restore()
  }
  if (wish === 1) geese()
  else if (wish === 2) orchard()
  else comet()

  function geese() {
    for (const [x, y, r] of [
      [391, 242, 0.62],
      [469, 218, 0.53],
      [494, 328, 0.47],
      [140, 232, 0.58],
      [208, 180, 0.62],
      [224, 418, 0.44],
    ]) {
      p.save()
      p.translate(x, y)
      p.scale(r, r)
      wash('M-50-21Q-12-22 4-3Q29-24 47-12Q22-10 2 9Q-20-12-50-21', ivory)
      p.restore()
    }
    // One wing is behind the neck. The other sweeps into the foreground.
    wash(
      'M238 364C258 308 260 228 271 201L352 78Q357 112 316 183L364 114Q370 137 335 189L378 155Q374 192 333 223L316 330Z',
      '#a7e0de',
      ivory,
      4,
    )
    wash(
      'M114 377L208 345Q254 308 337 316C372 318 405 309 428 283Q461 244 488 277L493 295C472 306 469 297 451 303Q379 377 269 392Q224 396 190 373L143 389L147 377Z',
      ivory,
      night,
      3,
    )
    wash('M116 355L226 372Q300 383 384 342Q320 400 203 375L139 389L149 369L120 369Z', '#7eb8ca')
    wash('M479 276Q505 275 531 299L481 296Q475 286 479 276Z', gold, night)
    disc(462, 279, 6.6, night)
    disc(460, 277, 2, ivory)
    wash(
      'M225 355Q210 313 180 284L84 190Q109 188 182 241Q85 153 99 135Q164 185 214 207Q150 146 145 100Q217 172 283 213Q308 241 333 308L298 343Z',
      ivory,
      night,
      3,
    )
    wash(
      'M107 150L237 243Q210 215 160 125Q225 203 264 224Q262 239 293 284Q265 272 249 245Q259 282 294 302Q247 288 223 248Q232 273 257 298Q209 277 184 244L204 246Z',
      '#a4d9da',
    )
    wash('M186 244L275 316M204 255L142 203M252 224L197 164', null, '#568a9d', 3)
    wash('M238 357Q284 375 342 337M258 344Q301 354 323 334', null, '#d49239', 5)
  }
  function orchard() {
    // Three tiers of copper foliage with windows cut by the branches.
    const tufts = [
      [124, 242, 55],
      [163, 190, 72],
      [232, 144, 71],
      [309, 124, 69],
      [387, 157, 69],
      [471, 215, 65],
      [523, 264, 48],
      [268, 212, 126],
      [389, 236, 98],
      [175, 273, 87],
      [442, 273, 79],
    ]
    for (const [j, [x, y, r]] of tufts.entries()) {
      const hue = ['#e44937', '#e1602b', '#fc9044'][j % 3]
      disc(x, y, r, hue)
      for (let i = 0; i < 109; i++) {
        const a = (i * tau) / 109,
          d = Math.sqrt(rand()) * r
        disc(x + d * Math.cos(a), y + d * Math.sin(a), 1 + rand() * 9, i % 3 ? hue : '#fca23d')
      }
    }
    const trunk = '#491934'
    wash(
      'M117 266Q150 318 238 307Q267 304 300 346Q299 272 254 242Q207 217 198 173Q245 240 290 238Q270 147 311 93Q289 193 320 244Q313 204 384 150Q341 209 349 254Q416 249 450 202Q443 258 367 285Q337 309 342 351Q385 298 441 308Q489 302 499 252Q508 312 431 334Q355 360 346 428Q334 485 438 536H193Q297 478 289 402Q272 351 207 333Q133 331 117 266Z',
      trunk,
    )
    wash(
      'M200 522Q321 494 315 399Q319 308 274 260M247 324Q302 349 306 409M340 509Q314 477 333 381Q353 328 424 322M334 306Q364 270 413 245',
      null,
      '#bd6442',
      5,
    )
    for (const [i, [x, y]] of tufts.entries()) {
      disc(x, y, 10, ivory)
      disc(x + 3, y - 1, 8, gold)
      star(x + 4, y - 6, 7, ivory)
      if (i % 2) star(x + 23, y + 12, 8, ivory)
    }
    for (let i = 0; i < 52; i++) {
      const x = 50 + rand() * 533,
        y = 303 + rand() * 159
      if (Math.abs(x - 321) > 79) {
        p.save()
        p.translate(x, y)
        p.rotate(6 * rand())
        wash('M0 6Q-6 0 0-9Q8-2 0 6', i % 2 ? gold : '#f3793a')
        p.restore()
      }
    }
  }

  function comet() {
    for (const [i, hue] of ['#ea5556', '#ff8b4f', '#ffcf64', ivory].entries()) {
      p.save()
      p.translate(247, 327)
      p.rotate(0.13 * (i - 1))
      wash('M-33-31Q42-37 173-177Q248-260 404-298Q277-248 179-131Q106-20 0 33Z', hue)
      p.restore()
    }
    for (const [i, [x, y]] of [
      [417, 128],
      [468, 93],
      [338, 188],
      [451, 240],
      [541, 139],
      [530, 211],
      [163, 368],
      [159, 280],
      [318, 326],
    ].entries())
      star(x, y, 10 + 3 * (i % 3), honey)
    wash('M232 157Q252 316 355 330Q248 344 232 461Q216 347 86 330Q221 314 232 157', gold, ivory, 4)
    disc(232, 330, 46, gold)
    star(232, 330, 72, ivory)
    star(232, 330, 30, honey)
    disc(232, 330, 12, ivory)
    wash('M149 390L205 339M252 357L291 399M160 251L206 301', null, ivory, 5)
  }
  // A small compass at twelve gives the outer pane a fixed landmark.
  star(320, 29, 15, gold)
  disc(320, 29, 5, ivory)
  return canvas
}
