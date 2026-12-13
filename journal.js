import { ride } from './epilogue.js'
import { keepsake } from './keepsake.js'
import { complete, delivered, stops, wishes, hasGift, hatCount } from './journey.js'
import { dispatches } from './dispatches.js'
import { hats, styles, coats, fabrics, skins, dyes } from './tailor.js'
import { engraving, twilight } from './twilight.js'
import * as fx from './audio.js'
import { turntable } from './turntable.js'

const $ = (id) => document.getElementById(id)
const number = (i) => '0' + (i + 1)
const prize = (i) => hats[3 + i]
const next = (i) => (stops[i + 1] ? 'Next · ' + stops[i + 1].title : 'Board the night train')
const group = (key, label, items) => {
  const palette = typeof items[0] !== 'string'
  return `<div class="thread" data-thread="${key}">
 <span>${label}<small></small></span>
 <div role="group" aria-label="${label}">
 ${
   palette
     ? items
         .map(
           ([name, color], index) =>
             `<button data-swatch="${index}" title="${name}" aria-label="${name}" style="--thread:#${color.toString(16).padStart(6, '0')}"></button>`,
         )
         .join('')
     : `<button data-change="-1" aria-label="Previous ${label}">‹</button><span></span><button data-change="1" aria-label="Next ${label}">›</button>`
 }
 </div></div>`
}
const front = (word, txt = '') =>
  `<small class="locator">${word}</small><strong class="inscription">${txt}</strong>`

export function journal({
  S,
  save,
  releaseMesh,
  reduced,
  panel,
  resume,
  home,
  beginStory,
  postcards,
  refresh,
}) {
  let stage, page, spread, previous
  const found = (i) => !!(S.keepsakes & (1 << i))
  function turn(to, body, foot) {
    fx.page()
    page = to
    for (const el of $('chapters').children)
      el.setAttribute('aria-pressed', String(el.dataset.page === to))
    spread.innerHTML = '<div class="writing">' + body + '</div><div class="pageFoot">' + foot + '</div>'
    if (!reduced.matches)
      spread.firstChild.animate?.(
        [
          { opacity: 0.3, transform: 'translateX(-7px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 186 },
      )
  }
  function open(index, mail = false) {
    panel(
      'journal',
      'The Lost Hours',
      `<div id="notebook">
      <div class="binding">${twilight()}
        <div id="bookTitle"><small>✦ &nbsp; Morrow Air Post &nbsp; ✦</small><strong>The <em>Lost</em> Hours</strong></div>
        <div id="stand" tabindex="0" role="img" aria-label="Courier preview. Drag or use the arrow keys to turn."></div>
        <div id="courierName"><button id="turnLeft" aria-label="Turn left">‹</button><span></span><button id="turnRight" aria-label="Turn right">›</button></div>
      </div>
      <div class="vellum">
       <nav id="chapters" aria-label="Story journal">
        <button data-page="route">Journey</button><button data-page="dress">Dress up</button><button data-page="letters">Letters</button>
       </nav>
       <div id="spread"></div>
      </div>
    </div>`,
    )
    spread = $('spread')
    $('courierName').children[1].textContent = S.name
    $('turnLeft').onclick = () => stage?.turn(-0.65)
    $('turnRight').onclick = () => stage?.turn(0.65)
    $('chapters').onclick = (e) => {
      const to = e.target.closest('button')?.dataset.page
      if (to === 'dress') dress()
      if (to === 'letters') letters()
      if (to === 'route') journey()
    }
    if (Number.isInteger(index) && S.post >= 4 * (index + 1)) address(index, mail)
    else journey()
    stage = turntable($('stand'), S, releaseMesh, reduced)
  }
  function intro(letter = false) {
    const again = complete(S) && !letter
    let chosen = S.wish
    const wish = (n) =>
      `<button data-wish="${n}" aria-pressed="${S.wish === n}">${engraving([0, 6, 1, 4][n])}<span>${wishes[n]}</span><i></i></button>`
    turn(
      letter ? 'letters' : 'route',
      (again
        ? front('Another ride · From Pip', 'Dear dreamer,') +
          '<p>What if we looked out the other window?</p><p>Pick a wish for the ride. I’ll keep your first letter safe.</p>'
        : front('One letter · dated thirteen years ago', 'Dear bigger me,') +
          '<p>Did we ever take the night train? I made us a conductor. He likes the window.</p><p>I put our biggest wish in his pocket. Do you remember what it was?</p>') +
        `${
          letter
            ? '<p class="signature">' + wishes[S.wish] + '</p>'
            : '<div class="wishes">' + wish(1) + wish(2) + wish(3) + '</div>'
        }
     <p class="signature">${again ? 'Your conductor, Pip' : 'Love, me &nbsp;·&nbsp; age seven'}</p>`,
      letter
        ? '<button id="toShelf">All letters</button>'
        : (again ? '<button id="cancelRide">Back</button>' : '') +
            '<button id="beginLetter" class="redInk">' +
            (again ? 'Ride again' : 'Begin the story') +
            ' <span>→</span></button>',
    )
    if (letter) {
      $('toShelf').onclick = letters
      return
    }
    if (again) $('cancelRide').onclick = journey
    const choices = spread.querySelectorAll('[data-wish]')
    $('beginLetter').disabled = !S.wish
    if (!S.wish) $('beginLetter').textContent = 'Choose a wish'
    for (const el of choices)
      el.onclick = () => {
        chosen = +el.dataset.wish
        for (const btn of choices) btn.setAttribute('aria-pressed', String(btn === el))
        if (again) return
        S.wish = chosen
        save()
        $('beginLetter').disabled = false
        $('beginLetter').textContent = 'Begin the story →'
      }
    $('beginLetter').onclick = () => (again ? depart({ ...S, wish: chosen }) : beginStory(0))
  }
  function journey() {
    if (!S.post) return intro()
    const count = delivered(S)
    const current = Math.min(count, stops.length - 1)
    const rows = stops
      .map(({ title, place }, i) => {
        const arrived = i < count
        const here = i === count
        const note = here ? dispatches[i].steps[S.post % 4].goal : place
        return `<button class="routeRow" data-stop="${i}" ${here ? 'aria-current="step"' : !arrived ? 'disabled' : ''}>
       <span class="seal">${engraving(i)}</span>
       <span>${title}<small>${note}</small></span>
       <small>${arrived ? '✓' : here ? '→' : number(i)}</small>
      </button>`
      })
      .join('')
    turn(
      'route',
      '<small class="locator">Postmarks &nbsp; · &nbsp; ' +
        count +
        ' / ' +
        stops.length +
        '</small><div id="routes">' +
        rows +
        '</div>',
      (complete(S) ? '<button id="otherWish">New wish</button>' : '') +
        '<button class="redInk" id="beginLetter">' +
        (complete(S) ? 'Board the night train' : 'Continue · ' + stops[current].title) +
        ' <span>→</span></button>',
    )
    if (complete(S)) $('otherWish').onclick = () => intro()
    $('beginLetter').onclick = complete(S) ? () => depart() : () => beginStory(current)
    $('routes').onclick = (e) => {
      const btn = e.target.closest('button')
      if (!btn || btn.disabled) return
      const stop = +btn.dataset.stop
      if (stop === count) beginStory(stop)
      else address(stop)
    }
    if (count > 2)
      spread.querySelector('[data-stop="' + current + '"]').scrollIntoView({ block: 'nearest' })
  }
  function dress() {
    previous = page === 'letters' ? letters : journey
    const fields = [
      ['coat', 'Coat', coats],
      ['tint', 'Scarf', fabrics],
      ['hat', 'Hat', hats.slice(0, hatCount(S))],
      ['skin', 'Skin', skins],
      ['hair', 'Style', styles],
      ['dye', 'Hair', dyes],
    ]
    turn(
      'dress',
      front('The fitting room', 'Your courier') +
        fields.map((f) => group(...f)).join('') +
        '<small class="fineprint">Your scarf matches your player badge. Each delivery earns a new hat.</small>',
      '<button id="shuffle">Surprise me</button><button id="stitched" class="redInk">Done</button>',
    )
    function apply() {
      for (const [key, , items] of fields) {
        const field = spread.querySelector('[data-thread="' + key + '"]')
        const selected = items[S[key]]
        if (typeof selected === 'string') field.querySelector('[role=group] span').textContent = selected
        else {
          field.querySelector('small').textContent = selected[0]
          for (const el of field.querySelectorAll('button'))
            el.setAttribute('aria-pressed', String(+el.dataset.swatch === S[key]))
        }
      }
    }
    function update() {
      apply()
      stage?.dress()
      save()
      refresh()
    }
    apply()
    for (const [key, , items] of fields) {
      const row = spread.querySelector('[data-thread="' + key + '"]')
      row.onclick = (e) => {
        const btn = e.target.closest('button')
        if (!btn) return
        S[key] =
          btn.dataset.swatch !== undefined
            ? +btn.dataset.swatch
            : (S[key] + items.length + Number(btn.dataset.change)) % items.length
        update()
      }
    }
    $('shuffle').onclick = () => {
      for (const [key, , items] of fields) S[key] = Math.floor(Math.random() * items.length)
      update()
    }
    $('stitched').onclick = () => previous()
  }
  function letters() {
    const count = delivered(S)
    const picked = stops.filter((_, i) => found(i)).length
    const shelf = stops
      .map(({ place }, i) => {
        const job = dispatches[i]
        const ready = found(i) || count > i
        return `<button class="routeRow" data-mail="${i}" ${ready ? '' : 'disabled'}>
       <span class="seal">${engraving(i)}</span><span>${count > i ? 'From ' + job.name : place}
       <small>${found(i) ? job.note : 'Blue envelope'} · ${found(i) ? 'found' : 'missing'}</small></span>
       <small>${ready ? '→' : number(i)}</small></button>`
      })
      .join('')
    turn(
      'letters',
      front('Blue letters · ' + picked + ' / ' + stops.length, 'Postbag') +
        '<div id="shelf">' +
        shelf +
        '</div>',
      '<button id="firstLetter">' +
        (S.wish ? 'My first letter' : 'Choose a wish') +
        '</button>' +
        (hasGift(S) ? '<button id="fromPip" class="redInk">From Pip</button>' : ''),
    )
    if (hasGift(S)) $('fromPip').onclick = gift
    $('shelf').onclick = (e) => {
      const btn = e.target.closest('button')
      if (btn && !btn.disabled) address(+btn.dataset.mail, true)
    }
    $('firstLetter').onclick = () => intro(!!S.wish)
  }
  function gift() {
    turn(
      'letters',
      front('Six blue letters · From Pip', 'Dear both of you,') +
        '<p>You made me out of a railway timetable. There was a bit left over. I kept it under my wing in case you ever came back.</p>' +
        '<p>Well, here you are.</p><p>I made you a hat to match. I folded it a little looser this time.</p>' +
        '<p class="signature">Your conductor, Pip</p>',
      '<button id="outfit">Dress up</button><button id="paperHat" class="redInk"></button>',
    )
    $('outfit').onclick = dress
    const wear = $('paperHat')
    const hat = hats.length - 1
    const update = () => {
      wear.textContent = S.hat === hat ? 'Board the train →' : 'Wear paper hat'
    }
    wear.onclick = () => {
      if (S.hat === hat) return depart()
      fx.page()
      S.hat = hat
      stage?.dress()
      save()
      update()
    }
    update()
  }
  function address(i, mail = false) {
    const { title, place, map } = stops[i]
    const job = dispatches[i]
    const read = i < delivered(S)
    const search = mail && read && !found(i)
    turn(
      mail ? 'letters' : 'route',
      '<img class="cutout" alt="" src="' +
        postcards[map] +
        '">' +
        front(number(i) + ' · ' + place, title) +
        (read
          ? '<p>' +
            job.message +
            '</p><p class="signature">— ' +
            job.name +
            '</p><small class="fineprint">Hat earned · ' +
            prize(i) +
            '</small>'
          : '') +
        (found(i)
          ? '<div class="foundNote"><small class="locator">' +
            job.note +
            '</small><p>' +
            job.keepsake +
            '</p></div>'
          : '<p class="clue">' + job.clue + '</p>'),
      (read ? '<button id="repeatPost">Replay</button>' : '') +
        '<button id="visit" class="redInk">' +
        (search ? 'Find letter' : read ? 'Visit' : 'Continue') +
        ' <span>→</span></button>',
    )
    $('visit').onclick = () => beginStory(i, search ? 'find' : 'continue')
    if (read) $('repeatPost').onclick = () => beginStory(i, 'replay')
  }
  function showPostcard(print, player) {
    panel('journal', 'Dear little me', '<div id="lastLetter"></div>', () => open())
    page = 'postcard'
    keepsake($('lastLetter'), player, print)
    $('rideAgain').onclick = () => depart(player)
    $('toPost').onclick = () => open()
  }
  function depart(player = S) {
    panel('journal', 'The Night Line', '<div id="nightRide"></div>', () => open())
    page = 'train'
    stage = ride({
      host: $('nightRide'),
      S: player,
      release: releaseMesh,
      reduced,
      finish: (print) => showPostcard(print, player),
    })
  }
  function blueLetter(i) {
    const { note, keepsake } = dispatches[i]
    const count = stops.filter((_, j) => found(j)).length
    const next = stops.findIndex((_, j) => j < delivered(S) && !found(j))
    panel(
      'reply',
      note,
      `<div class="vellum" id="replyPost">
      <div class="seal">${engraving(i)}</div>
      ${front('Blue letters · ' + count + ' / ' + stops.length, note)}
      <p>${keepsake}</p>
      <button id="nextLetter" class="redInk">${hasGift(S) ? 'A note from Pip' : next < 0 ? 'Journal' : 'Next clue'} <span>→</span></button>
      <div class="replyFoot"><button id="listen">Stay here</button><button id="openJournal">Postbag</button></div>
    </div>`,
    )
    $('listen').onclick = resume
    $('openJournal').onclick = () => {
      home()
      open()
      letters()
    }
    $('nextLetter').onclick = () => {
      home()
      open(next < 0 ? undefined : next, true)
      if (hasGift(S)) gift()
    }
  }
  function reply(i, blue = false) {
    if (blue) return blueLetter(i)
    const { name, message } = dispatches[i]
    const hasNext = !!dispatches[i + 1]
    panel(
      'reply',
      name,
      `<div class="vellum" id="replyPost">
      <div class="seal">${engraving(i)}</div>
      ${front('04.17 · ' + stops[i].place, 'From ' + name)}
      <p>${message}</p>
      <div class="foundNote"><small class="locator">In the fitting room</small><span>${prize(i)}</span></div>
      ${!hasNext && hasGift(S) ? '<button id="notePip">✉ &nbsp; A letter from Pip</button>' : ''}
      <button id="nextLetter" class="redInk">${next(i)} <span>→</span></button>
      <div class="replyFoot"><button id="listen">Stay here</button><button id="openJournal">Journal</button></div>
    </div>`,
    )
    $('listen').onclick = resume
    if ($('notePip'))
      $('notePip').onclick = () => {
        home()
        open()
        gift()
      }
    $('openJournal').onclick = () => {
      home()
      open(i)
    }
    $('nextLetter').onclick = () => {
      home()
      if (hasNext && S.post >= 4 * (i + 1)) beginStory(i + 1)
      else if (!hasNext && complete(S)) depart()
      else open()
    }
  }
  return {
    open,
    reply,
    draw(t) {
      if (page !== 'train') fx.score(6)
      stage?.draw(t)
    },
    close() {
      fx.score()
      stage?.close()
      stage = null
      spread = null
    },
  }
}
