import { fullPostbag } from './journey.js'
import { wishPlate } from './wish-plate.js'
import { motifs } from './twilight.js'
import * as fx from './audio.js'

const lines = [
  'I’m glad you waited for me.',
  'I saved you the window, too.',
  'I’ll keep writing to you.',
]
const memories = [
  '',
  'Seven geese flew beside our train. I counted them twice.',
  'A whole forest grew beside the train. I still have the first leaf.',
  'We caught a falling star. I put it in the pocket where your wish used to be.',
]
const ink = '#182b47',
  wine = '#932f32'

// The print can be saved from the offline file. Keep the caption, art
// and stamps local, with no profile handle or room code on the card.
export function keepsake(host, S, photo) {
  const memory = memories[S.wish] || memories[1]
  host.innerHTML = `<div class="answerPage"><small class="locator"><span>Morrow Air Post &nbsp; · &nbsp; </span>One last line</small>
     <strong class="inscription">Write back to your younger self</strong>
     <div class="paperProof"></div>
     <p class="shortLetter" aria-hidden="true">Dear little me,<br>${memory}</p>
     <div class="signatureLines">${lines.map((line) => `<button>${line}</button>`).join('')}<button id="composeLine">Write my own…</button></div>
     <div class="inkwell" hidden>
       <label><input id="yourWords" type="text" maxlength="52" autocomplete="off" spellcheck="false" aria-label="Your last line, just for this postcard"><output for="yourWords"></output></label>
       <button id="suggestions">Suggestions</button>
     </div>
     <div class="sendOff"><button id="rideAgain">Ride again</button><button id="toPost">Journal</button><a id="getPrint" href="#" download="Crossfall-The-Lost-Hours.png">Save postcard ↓</a></div></div>`
  const stamp = wishPlate(S.wish, 320)
  const canvas = document.createElement('canvas')
  canvas.width = 1680
  canvas.height = 982
  canvas.setAttribute('role', 'img')
  const c = canvas.getContext('2d')
  host.querySelector('.paperProof').append(canvas)
  const suggestions = host.querySelector('.signatureLines')
  const choices = [...suggestions.querySelectorAll('button:not(#composeLine)')]
  const pen = host.querySelector('.inkwell')
  const words = pen.querySelector('input')
  const save = host.querySelector('#getPrint')
  function text(label, x, y, font, color = ink, max = 1520) {
    c.font = font
    c.fillStyle = color
    c.fillText(label, x, y, max)
  }
  function rule(x, y, x1, y1, color, w = 2) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x1, y1)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function line(words, x, y) {
    let row = ''
    c.font = '42px Georgia'
    for (const word of words.split(' ')) {
      const next = row ? row + ' ' + word : word
      if (row && c.measureText(next).width > 611) {
        text(row, x, y, c.font)
        row = word
        y += 58
      } else row = next
    }
    text(row, x, y, c.font)
    return y + 58
  }
  let index = 0
  function closing(sentence, y) {
    const font = '42px Georgia'
    c.font = font
    const letters = Array.from(sentence)
    // Keep the words together when possible. Long strings without a
    // break still fit the two lines reserved above the signature.
    if (c.measureText(sentence).width > 600) {
      const mid = Math.ceil(letters.length / 2)
      let split = mid
      for (let d = 0; d < mid * 0.54; d++) {
        if (letters[mid + d] === ' ') {
          split = mid + d
          break
        }
        if (letters[mid - d] === ' ') {
          split = mid - d
          break
        }
      }
      text(letters.slice(0, split).join(''), 1005, y, font, ink, 590)
      y += 48
      sentence = letters.slice(split).join('').trimStart()
    }
    text(sentence, 1005, y, font, ink, 590)
  }
  function paint() {
    const ending = (!pen.hidden && words.value.trim()) || lines[index]
    save.setAttribute('href', '#')
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)))
    const paper = c.createLinearGradient(0, 0, 1432, 982)
    paper.addColorStop(0, '#f1d8a1')
    paper.addColorStop(0.35, '#fff6de')
    paper.addColorStop(1, '#f0dcb0')
    c.fillStyle = paper
    c.fillRect(0, 0, 1680, 982)
    c.save()
    c.strokeStyle = '#efcca1'
    c.lineWidth = 8
    c.strokeRect(31, 31, 1618, 920)
    c.lineWidth = 15
    c.setLineDash([41, 43])
    c.strokeStyle = wine
    c.strokeRect(26, 26, 1628, 930)
    c.lineDashOffset = 42
    c.strokeStyle = ink
    c.strokeRect(26, 26, 1628, 930)
    c.restore()
    rule(938, 86, 938, 898, '#b18b60')
    text('C R O S S F A L L    /    M O R R O W    A I R    P O S T', 91, 114, '24px Plex', wine, 787)
    c.fillStyle = ink
    c.fillRect(90, 158, 796, 565)
    if (photo) c.drawImage(photo, 91, 159, 794, 563)
    else c.drawImage(stamp, 214, 165, 548, 548)
    c.strokeStyle = '#edcd84'
    c.lineWidth = 3
    c.strokeRect(103, 171, 770, 539)
    text('The Lost Hours', 88, 823, 'italic 79px Georgia')
    text('04.18     THE NIGHT LINE    /    TWO PASSENGERS', 94, 886, '26px Plex', wine, 780)
    c.save()
    c.translate(1494, 190)
    c.rotate(0.113)
    c.fillStyle = ink
    c.fillRect(-105, -115, 210, 230)
    c.strokeStyle = '#f6e3bc'
    c.lineWidth = 5
    c.setLineDash([4, 6])
    c.strokeRect(-98, -108, 196, 216)
    c.drawImage(stamp, -86, -96, 172, 172)
    text('THE NIGHT LINE', -74, 99, '17px Plex', '#ffd486')
    c.restore()
    c.save()
    c.translate(1363, 225)
    c.rotate(-0.175)
    c.globalAlpha = 0.74
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.moveTo(-98, i * 18)
      c.bezierCurveTo(-64, -23 + i * 18, -38, 22 + i * 18, 15, i * 18)
      c.strokeStyle = wine
      c.lineWidth = 3
      c.stroke()
    }
    c.restore()
    text('To the window seat', 1003, 165, '27px Plex', wine)
    text('Dear little me,', 1001, 336, 'italic 60px Georgia')
    const next = line(memory, 1006, 425)
    closing(ending, Math.min(612, next + 22))
    text('Love, bigger me', 1005, 727, 'italic 49px Georgia', wine)
    const sealed = fullPostbag(S)
    rule(1006, 782, 1588, 782, '#b18b60')
    for (let i = 0; i < 6; i++) {
      c.save()
      c.translate(1046 + i * 100, 859)
      c.strokeStyle = sealed ? '#95650b' : S.keepsakes & (1 << i) ? '#116c81' : '#ac906a'
      c.lineWidth = 3
      c.beginPath()
      c.arc(0, 0, 38, 0, 2 * Math.PI)
      c.stroke()
      c.scale(1.875, 1.875)
      c.translate(-16, -16)
      c.stroke(new Path2D(motifs[i]))
      c.restore()
    }
    canvas.setAttribute('aria-label', 'Dear little me, ' + memory + ' ' + ending + ' Love, bigger me')
  }
  // Encode only on request, so edits never block on a full-size PNG.
  save.onclick = () => {
    save.href = canvas.toDataURL('image/png')
  }
  choices.forEach(
    (b, i) =>
      (b.onclick = () => {
        fx.page()
        index = i
        paint()
      }),
  )
  words.oninput = () => {
    pen.querySelector('output').value = words.value.length + '/' + words.maxLength
    paint()
  }
  host.querySelector('#composeLine').onclick = () => {
    suggestions.hidden = true
    pen.hidden = false
    words.placeholder = lines[index]
    words.oninput()
    words.focus()
  }
  function preset() {
    pen.hidden = true
    suggestions.hidden = false
    choices[index].focus()
    paint()
  }
  words.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      preset()
    } else if (e.key === 'Enter') words.blur()
  }
  host.querySelector('#suggestions').onclick = preset
  paint()
}
