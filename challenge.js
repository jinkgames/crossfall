import { arenas } from './arenas.js'
import { circuit, courseLink, readTime, today, watch } from './circuit.js'

const $ = (id) => document.getElementById(id)
const number = (stop) => String(1 + circuit.indexOf(stop)).padStart(2, '0')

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

export function tour({ warm, panel, action, option, resume, postcards, S, difficulties, startRun }) {
  function open(first, target) {
    const featured = today()
    const total = circuit.filter((stop) => S.records[stop.map]).length
    panel(
      'circuit',
      'Daily Circuit',
      '<div class="travel"><img id="courseImage" alt=""><div aria-live="polite"><small id="courseTag"></small><strong id="courseName"></strong><span id="courseRules"></span></div><em id="courseNumber"></em></div>' +
        '<div class="routeHead"><small>Choose a stop</small><small>' +
        (total === circuit.length ? 'Circuit complete' : total + ' / ' + circuit.length + ' won') +
        '</small></div>' +
        '<div class="routeGrid">' +
        circuit
          .map(
            (stop) =>
              '<button class="' +
              (featured === stop ? 'featured ' : '') +
              (S.records[stop.map] ? 'cleared' : '') +
              '" aria-label="' +
              arenas[stop.map].name +
              (featured === stop ? ', today' : '') +
              (S.records[stop.map] ? ', won' : '') +
              '">' +
              number(stop) +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<div class="timings"><div><small>Personal best</small><span id="bestTime"></span></div><div><small><label for="paceTime">Time to beat</label></small><input type="text" id="paceTime" maxlength="10" autocomplete="off" placeholder="Optional" aria-describedby="timeHint" inputmode="decimal"></div></div>' +
        '<p id="timeHint" class="routeNote" aria-live="polite">Win Gun Game as fast as you can. Today’s stop changes at midnight UTC. Every stop stays open.</p>' +
        '<div class="startLine">' +
        option('inviteRun', 'Copy challenge') +
        action('beginRun', 'Start run') +
        '</div>' +
        '<input type="text" id="runLink" aria-label="Challenge link" readonly hidden>',
      resume,
    )
    const buttons = [...document.querySelectorAll('.routeGrid button')]
    $('panel')
      .querySelector('.routeHead')
      .classList.toggle('complete', total === circuit.length)
    const time = $('paceTime'),
      hint = $('timeHint'),
      help = hint.textContent
    const copy = $('inviteRun'),
      start = $('beginRun')
    function choose(stop) {
      const { map, diff, size, health } = stop
      warm(map)
      const best = S.records[map],
        goal = first === stop ? target : 0
      $('courseTag').textContent =
        stop === featured ? 'Today’s stop' : arenas[map].caption.split('  /  ')[0]
      $('courseName').textContent = arenas[map].name
      $('courseRules').textContent =
        2 * size - 1 + ' ' + difficulties[diff + 1][0] + ' bots  /  ' + health + '% HP'
      const image = $('courseImage')
      image.classList.remove('arrive')
      image.onload = () => image.classList.add('arrive')
      image.src = postcards[map]
      $('courseNumber').textContent = number(stop)
      $('bestTime').textContent = best ? watch(best) : '—'
      time.value = goal ? watch(goal) : ''
      time.oninput = () => {
        const value = readTime(time.value)
        const link = courseLink(location.href, stop, value || best)
        $('runLink').hidden = true
        copy.hidden = !link
        copy.textContent = value || best ? 'Copy time link' : 'Copy link'
        copy.onclick = () => copyCourse(copy, link, $('runLink'))
        start.onclick = () => startRun(stop, value)
        copy.disabled = start.disabled = value === null
        time.setAttribute('aria-invalid', String(value === null))
        hint.textContent =
          value === null
            ? 'Enter a time like 1:05.30 or 65.3 seconds. Clear it to race your own best.'
            : help
      }
      time.oninput()
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(circuit[i] === stop)))
    }
    buttons.forEach((button, i) => (button.onclick = () => choose(circuit[i])))
    choose(first)
  }
  return { open }
}

export function finishSlip({ best, target }, { run, score }) {
  const win = score === 1
  let caption = win ? (!best || run < best ? 'New personal best' : 'Course won') : 'Circuit time'
  if (target && win && run < target) caption = 'Target beaten'
  const goal = target || best
  return (
    '<div class="finishSlip"><span>' +
    caption +
    '</span><strong>' +
    watch(run) +
    '</strong>' +
    (goal ? '<small>' + (target ? 'Target ' : 'Best ') + watch(goal) + '</small>' : '') +
    '</div>'
  )
}
