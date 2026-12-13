import { arenas, slug } from './arenas.js'
import { emblems, tints } from './badges.js'
import { circuit, marathon, courseLink, watch } from './circuit.js'
import { copyCourse } from './challenge.js'

// Compose from the embedded scene and the player's own result. This also
// works from disk after the original room and the other players are gone.
function printCard(canvas, image, player, result) {
  const c = canvas.getContext('2d')
  const { map, run, score, other, race, friends, kills, deaths, when } = result
  const won = race ? score === 1 : score > other
  const ink = '#0d202a',
    paper = '#f5ead4',
    ice = '#fef9e9'
  const color = tints[player.tint][1]
  const stop = circuit.findIndex((s) => s.map === map)
  const mode = run
    ? result.stages === 20
      ? 'CIRCUIT · MARATHON'
      : 'DAILY CIRCUIT'
    : race
      ? result.stages === 20
        ? 'GUN GAME · 20'
        : 'GUN GAME'
      : 'ELIMINATION'
  const place = race ? '#' + score + ' / ' + other : score + ' – ' + other
  const day = new Date(when)
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .toUpperCase()
  const rect = (fill, x, y, w, h) => {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  function type(text, x, y, size, fill, face = 'Plex', max = 840, align = 'left', slant = false) {
    c.save()
    c.translate(x, y)
    if (slant) c.transform(1, 0, -0.095, 1, 0, 0)
    c.font = size + 'px ' + face + ', sans-serif'
    c.fillStyle = fill
    c.textAlign = align
    c.fillText(text, 0, 0, max)
    c.restore()
  }
  function crest(index, x, y, scale, fill) {
    c.save()
    c.translate(x - 24 * scale, y - 24 * scale)
    c.scale(scale, scale)
    c.fillStyle = fill
    c.fill(new Path2D(emblems[index][1]), 'evenodd')
    c.restore()
  }
  function disk(x, y, r, fill) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = fill
    c.fill()
  }
  rect(ink, 0, 0, 1440, 900)
  c.save()
  c.beginPath()
  c.rect(22, 22, 1006, 856)
  c.clip()
  c.imageSmoothingQuality = 'high'
  c.drawImage(image, -100, 22, 1280, 720)
  const shade = c.createLinearGradient(0, 22, 0, 738)
  shade.addColorStop(0, '#061320d9')
  shade.addColorStop(0.28, '#0d1a2307')
  shade.addColorStop(0.53, '#0b162491')
  shade.addColorStop(0.97, ink)
  rect(shade, 22, 22, 1006, 720)
  c.restore()
  rect(color, 22, 22, 1006, 7)
  crest(0, 99, 100, 1.32, color)
  type('CROSSFALL', 141, 124, 62, ice, 'Anton', 290, 'left', true)
  type(mode, 980, 113, 39, ice, 'Barlow', 400, 'right')
  c.save()
  c.translate(69, 382)
  c.transform(1, 0, -0.16, 1, 0, 0)
  for (let i = 0; i < 3; i++) rect(color, 24 * i, 0, 16, 32)
  c.restore()
  const label = arenas[map].name.toUpperCase()
  const headline = run ? watch(run) : won ? 'VICTORY' : race ? 'PLACE ' + score : 'DEFEAT'
  const qualifier = run ? (won ? '  /  VICTORY' : '  /  PLACE ' + score) : ''
  c.save()
  c.shadowColor = '#030d18b0'
  c.shadowBlur = 14
  type(label + qualifier, 160, 416, 46, ice, 'Barlow', 805)
  type(headline, 62, 646, 226, ice, 'Anton', 880, 'left', true)
  c.restore()
  rect('#adced960', 66, 697, 910, 2)
  const stats = [
    [race ? 'FINISH' : 'ROUNDS', place],
    [run ? 'STAGES' : 'KILLS', kills],
    ['DEATHS', deaths],
  ]
  stats.forEach(([key, value], i) => {
    const x = [72, 476, 765][i]
    type(key, x, 756, 29, color)
    type(String(value), x, 840, 80, ice, 'Barlow', i ? 198 : 365)
    if (i) rect('#94b6c04d', x - 46, 743, 2, 93)
  })
  // A perforated ticket stub in the player's colors. No room code,
  // opponent names or tracking data are drawn into the print.
  rect(paper, 1028, 22, 390, 856)
  const cx = 1223
  for (let y = 34; y < 875; y += 19) rect('#33495180', 1028, y, 2, 10)
  disk(1028, 22, 18, ink)
  disk(1028, 878, 18, ink)
  const center = (s, y, size, face = 'Plex', width = 321) =>
    type(s, cx, y, size, ink, face, width, 'center')
  center(run ? 'STOP  ' + String(stop + 1).padStart(2, '0') : 'MATCH CARD', 106, 36)
  rect(ink, 1064, 140, 318, 3)
  const cy = 358
  disk(cx, cy, 154, ink)
  disk(cx, cy, 149, paper)
  disk(cx, cy, 128, ink)
  for (let i = 0; i < 60; i++) {
    c.save()
    c.translate(cx, cy)
    c.rotate((i * Math.PI) / 30)
    rect(ink, -1.3, -146, 2.6, i % 5 === 0 ? 15 : 6)
    c.restore()
  }
  crest(player.emblem, cx, cy, 3.8, color)
  rect(ink, 1064, 697, 318, 3)
  center(day, 767, 31)
  center(run ? 'GUN GAME' : friends ? 'FRIENDS' : 'BOTS', 835, 51, 'Barlow')
  // Leave the image intact when the callsign is toggled.
  return (named) => {
    rect(paper, 1048, 517, 351, 163)
    center(named ? player.name.toUpperCase() : emblems[player.emblem][0].toUpperCase(), 603, 78, 'Anton')
    center(named ? 'CALLSIGN' : 'INSIGNIA', 651, 26)
  }
}

// Keep the result screen mounted under the print. A friend can still
// leave or start a rematch while a player is looking at their card.
export function matchCard(player, result, source, from) {
  const root = document.getElementById('panel')
  const title = document.getElementById('panelTitle')
  const back = document.getElementById('back')
  const previous = { title: title.textContent, close: back.onclick, top: root.scrollTop }
  const page = document.createElement('section')
  page.className = 'matchCard'
  const target = result.score === 1 ? result.run : 0
  const link =
    result.run &&
    courseLink(
      location.href,
      (result.stages === 20 ? marathon : circuit).find((s) => s.map === result.map),
      target,
    )
  page.innerHTML =
    '<div class="proof"><canvas width="1440" height="900" role="img"></canvas></div>' +
    '<div class="cardActions"><button id="cardName" class="opt" aria-pressed="false">Add name</button>' +
    (link
      ? '<button id="sendRun" class="opt">' +
        (target ? 'Copy time link' : 'Copy course link') +
        '</button>'
      : '') +
    '<button class="primary" id="cardSave" disabled>Save PNG</button></div>' +
    '<input type="text" aria-label="Challenge link" readonly hidden>' +
    '<p role="status">The image stays on your device. Other players’ names are never included.</p>'
  title.textContent = 'Match card'
  root.append(page)
  root.scrollTop = 0
  const find = (q) => page.querySelector(q)
  const canvas = find('canvas'),
    save = find('#cardSave'),
    name = find('#cardName')
  const image = new Image()
  const note = find('p')
  let named = false,
    label
  const draw = () => {
    label(named)
    canvas.setAttribute(
      'aria-label',
      arenas[result.map].name +
        (result.race ? ', place ' + result.score + ' of ' : ', score ' + result.score + ' to ') +
        result.other +
        (result.stages === 20 ? ', Marathon' : '') +
        (result.run ? ', time ' + watch(result.run) : '') +
        (named ? ', ' + player.name : ''),
    )
  }
  name.disabled = true
  if (link) find('#sendRun').onclick = (event) => copyCourse(event.currentTarget, link, find('input'))
  name.onclick = () => {
    named = !named
    name.textContent = named ? 'Hide name' : 'Add name'
    name.setAttribute('aria-pressed', String(named))
    draw()
  }
  save.onclick = () => {
    const a = document.createElement('a')
    a.download = 'Crossfall-' + slug(arenas[result.map]) + '.png'
    a.href = canvas.toDataURL('image/png')
    a.click()
  }
  back.onclick = () => {
    page.remove()
    title.textContent = previous.title
    back.onclick = previous.close
    root.scrollTop = previous.top
    from.focus({ preventScroll: true })
  }
  image.src = source
  Promise.all([image.decode(), document.fonts.ready])
    .then(() => {
      if (!page.isConnected) return
      label = printCard(canvas, image, player, result)
      draw()
      name.disabled = save.disabled = false
    })
    .catch(() => {
      note.textContent = 'The image could not load. Close this card and try again.'
    })
  back.focus({ preventScroll: true })
}
