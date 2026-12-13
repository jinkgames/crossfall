import { arenas, slug } from './arenas.js'
import { emblems, tints } from './badges.js'
import { circuit, marathon, courseLink, watch } from './circuit.js'

// The link contains only the course and an optional time to chase.
// If clipboard access is unavailable leave a selected, readable link.
export async function copyCourse(button, url, field) {
  try {
    await navigator.clipboard.writeText(url)
    button.textContent = 'Link copied'
  } catch {
    field.hidden = false
    field.value = url
    field.select()
    button.textContent = 'Select & copy'
  }
}

const ink = '#0d202a',
  paper = '#f5ead4',
  ice = '#fef9e9'

function press(canvas) {
  const c = canvas.getContext('2d')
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
  return { c, rect, type, crest, disk }
}

// Compose from the embedded scene and the player's own result. This also
// works from disk after the original room and the other players are gone.
function printCard(canvas, image, player, result) {
  const { c, rect, type, crest, disk } = press(canvas)
  const { map, run, score, other, race, friends, kills, deaths, when } = result
  const won = race ? score === 1 : score > other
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

// This is a view of the existing records. A new best updates the card
// immediately, even if the original match has left Recent matches.
function printCircuit(canvas, images, player, route, times, course) {
  const { c, rect, type, crest, disk } = press(canvas)
  const color = tints[player.tint][1]
  const earned = times.filter(Boolean).length
  const complete = earned === route.length
  const accent = complete ? '#ffc466' : color
  const muted = '#9eb7bf'
  rect(ink, 0, 0, 1440, 900)
  rect(accent, 48, 38, 1344, 6)
  crest(0, 97, 118, 2.03, accent)
  type('CROSSFALL', 157, 149, 79, ice, 'Anton', 360, 'left', true)
  type('DAILY CIRCUIT', 553, 105, 25, muted)
  type(course.toUpperCase() + (route === marathon ? '  /  20' : '  /  10'), 550, 155, 48, ice, 'Barlow')
  type(complete ? 'CIRCUIT COMPLETE' : 'STOPS WON', 1392, 100, 24, accent, 'Plex', 300, 'right')
  type(earned + ' / ' + route.length, 1392, 157, 49, ice, 'Plex', 296, 'right')
  route.forEach((stop, i) => {
    const x = 48 + (i % 5) * 272
    const y = i < 5 ? 201 : 458
    const time = times[i]
    c.save()
    c.translate(x, y)
    rect('#1d333d', 0, 0, 256, 238)
    if (!time) c.globalAlpha = 0.38
    c.drawImage(images[i], 0, 0, 256, 162)
    c.globalAlpha = 1
    const shade = c.createLinearGradient(0, 40, 0, 162)
    shade.addColorStop(0, '#08101900')
    shade.addColorStop(1, '#081019f5')
    rect(shade, 0, 40, 256, 122)
    rect(time ? accent : ink, 0, 0, 56, 41)
    type(stop.number, 28, 29, 24, time ? ink : muted, 'Plex', 48, 'center')
    if (time) {
      disk(222, 31, 20, ink)
      c.beginPath()
      c.moveTo(212, 31)
      c.lineTo(220, 39)
      c.lineTo(233, 23)
      c.strokeStyle = accent
      c.lineWidth = 5
      c.stroke()
    }
    type(arenas[stop.map].name.toUpperCase(), 16, 145, 40, time ? ice : muted, 'Barlow', 222)
    type(time ? watch(time) : '—', 16, 215, 41, time ? accent : muted, 'Plex', 224)
    c.restore()
  })
  for (let x = 51; x < 1392; x += 21) rect(muted, x, 733, 10, 2)
  disk(100, 813, 49, paper)
  crest(player.emblem, 100, 813, 1.47, ink)
  const next = route.find((s, i) => !times[i])
  type(next ? 'NEXT STOP' : 'SUM OF BEST TIMES', 1392, 790, 23, muted, 'Plex', 390, 'right')
  type(
    next ? arenas[next.map].name.toUpperCase() : watch(times.reduce((sum, n) => sum + n, 0)),
    1392,
    853,
    60,
    accent,
    next ? 'Barlow' : 'Plex',
    435,
    'right',
  )
  return (named) => {
    rect(ink, 165, 747, 775, 142)
    type(named ? 'CALLSIGN' : 'INSIGNIA', 181, 790, 23, muted)
    type(
      (named ? player.name : emblems[player.emblem][0]).toUpperCase(),
      180,
      853,
      60,
      ice,
      'Barlow',
      731,
    )
  }
}

export function circuitCard(player, route, postcards, from) {
  const course = route === marathon ? 'Marathon' : 'Classic'
  const times = route.map((s) => player.records[s.record])
  const scores = route.map(
    ({ map }, i) => arenas[map].name + ' ' + (times[i] ? watch(times[i]) : 'open'),
  )
  openCard(player, from, {
    heading: 'Circuit card',
    file: 'Circuit-' + course,
    alt:
      course +
      '. ' +
      scores.join(', ') +
      (times.every(Boolean) ? '. Total ' + watch(times.reduce((a, b) => a + b, 0)) : ''),
    pictures: route.map((s) => postcards[s.map]),
    print: (canvas, images) => printCircuit(canvas, images, player, route, times, course),
  })
}

export function matchCard(player, result, source, from) {
  const target = result.score === 1 ? result.run : 0
  const link =
    result.run &&
    courseLink(
      location.href,
      (result.stages === 20 ? marathon : circuit).find((s) => s.map === result.map),
      target,
    )
  openCard(player, from, {
    heading: 'Match card',
    file: slug(arenas[result.map]),
    target,
    link,
    pictures: [source],
    print: (canvas, [image]) => printCard(canvas, image, player, result),
    alt:
      arenas[result.map].name +
      (result.race ? ', place ' + result.score + ' of ' : ', score ' + result.score + ' to ') +
      result.other +
      (result.stages === 20 ? ', Marathon' : '') +
      (result.run ? ', time ' + watch(result.run) : ''),
  })
}

// Keep the result screen mounted under the print. A friend can still
// leave or start a rematch while a player is looking at their card.
function openCard(player, from, { heading, file, alt, link, target, pictures, print }) {
  const root = document.getElementById('panel')
  const title = document.getElementById('panelTitle')
  const back = document.getElementById('back')
  const previous = { title: title.textContent, close: back.onclick, top: root.scrollTop }
  const page = document.createElement('section')
  page.className = 'matchCard'
  page.innerHTML =
    '<div class="proof"><canvas width="1440" height="900" role="img"></canvas></div>' +
    '<div class="cardActions"><button id="cardName" class="opt" aria-pressed="false">Add name</button>' +
    (link
      ? '<button id="sendRun" class="opt">' +
        (target ? 'Copy time link' : 'Copy course link') +
        '</button>'
      : '') +
    '<button class="opt" id="cardShare" hidden>Share</button>' +
    '<button class="primary" id="cardSave" disabled>Save PNG</button></div>' +
    '<input type="text" aria-label="Challenge link" readonly hidden>' +
    '<p role="status">Your callsign stays hidden unless you choose Add name.</p>'
  title.textContent = heading
  root.append(page)
  root.scrollTop = 0
  const find = (q) => page.querySelector(q)
  const canvas = find('canvas'),
    save = find('#cardSave'),
    share = find('#cardShare'),
    name = find('#cardName')
  const note = find('p')
  const filename = 'Crossfall-' + file + '.png'
  let revision = 0,
    named = false,
    label
  const draw = () => {
    label(named)
    canvas.setAttribute('aria-label', alt + (named ? ', ' + player.name : ''))
    if (!navigator.share || !navigator.canShare) return
    // Prepare before the click so the native sheet opens on the gesture.
    // Never let a slower named export replace the anonymous version.
    const current = ++revision
    share.disabled = true
    share.onclick = null
    canvas.toBlob((png) => {
      if (current !== revision || !page.isConnected || !png) return
      const data = { files: [new File([png], filename, { type: 'image/png' })] }
      try {
        if (!navigator.canShare(data)) return
      } catch {
        return
      }
      share.hidden = share.disabled = false
      share.onclick = async () => {
        try {
          await navigator.share(data)
        } catch (error) {
          if (error.name !== 'AbortError')
            note.textContent = 'Sharing is unavailable. Use Save PNG instead.'
        }
      }
    })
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
    a.download = filename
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
  const images = pictures.map((src) => {
    const image = new Image()
    image.src = src
    return image
  })
  Promise.all([...images.map((image) => image.decode()), document.fonts.ready])
    .then(() => {
      if (!page.isConnected) return
      label = print(canvas, images)
      draw()
      name.disabled = save.disabled = false
    })
    .catch(() => {
      note.textContent = 'The image could not load. Close this card and try again.'
    })
  back.focus({ preventScroll: true })
}
