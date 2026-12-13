import { arenas } from './arenas.js'
import { circuit, marathon, courseLink, readTime, today, watch } from './circuit.js'

const $ = (id) => document.getElementById(id)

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
    const featured = today().map
    const times = new Map()
    if (target) times.set(first, watch(target))
    panel(
      'circuit',
      'Daily Circuit',
      '<div class="travel"><img id="courseImage" alt=""><div aria-live="polite"><small id="courseTag"></small><strong id="courseName"></strong><span id="courseRules"></span></div><em id="courseNumber"></em></div>' +
        '<div class="routeHead"><div class="distances" role="group" aria-label="Course length"><button id="shortRun">Classic · 10</button><button id="longRun">Marathon · 20</button></div><small id="courseWins"></small></div>' +
        '<div class="routeGrid" role="group" aria-label="Choose a stop">' +
        circuit.map((stop) => '<button>' + stop.number + '</button>').join('') +
        '</div>' +
        '<div class="timings"><div><small>Personal best</small><span id="bestTime"></span></div><div><small><label for="paceTime">Time to beat</label></small><input type="text" id="paceTime" maxlength="10" autocomplete="off" placeholder="Optional" aria-describedby="timeHint" inputmode="decimal"></div></div>' +
        '<p id="timeHint" class="routeNote" aria-live="polite">Win as fast as you can. Today’s stop changes at midnight UTC. Every stop stays open.</p>' +
        '<div class="startLine">' +
        option('inviteRun', 'Copy challenge') +
        action('beginRun', 'Start run') +
        '</div>' +
        '<input type="text" id="runLink" aria-label="Challenge link" readonly hidden>',
      resume,
    )
    const buttons = [...document.querySelectorAll('.routeGrid button')]
    const time = $('paceTime'),
      hint = $('timeHint'),
      help = hint.textContent
    const copy = $('inviteRun'),
      start = $('beginRun')
    function choose(stop) {
      const { map, diff, size, health } = stop
      const long = stop.mode === 2
      const route = long ? marathon : circuit
      const best = S.records[stop.record]
      const wins = route.filter((s) => S.records[s.record]).length
      const complete = wins === route.length
      $('courseWins').textContent = complete ? 'Complete' : wins + ' / ' + route.length + ' won'
      $('courseWins').parentElement.classList.toggle('complete', complete)
      $('shortRun').setAttribute('aria-pressed', String(!long))
      $('longRun').setAttribute('aria-pressed', String(long))
      const index = route.indexOf(stop)
      $('shortRun').onclick = () => choose(circuit[index])
      $('longRun').onclick = () => choose(marathon[index])
      buttons.forEach((button, i) => {
        const s = route[i]
        const won = !!S.records[s.record]
        button.classList.toggle('featured', s.map === featured)
        button.classList.toggle('cleared', won)
        button.setAttribute(
          'aria-label',
          arenas[s.map].name + (s.map === featured ? ', today' : '') + (won ? ', won' : ''),
        )
        button.setAttribute('aria-pressed', String(s === stop))
        button.onclick = () => choose(s)
      })
      warm(stop)
      $('courseTag').textContent =
        map === featured ? 'Today’s stop' : arenas[map].caption.split('  /  ')[0]
      $('courseName').textContent = arenas[map].name
      $('courseRules').textContent =
        2 * size - 1 + ' ' + difficulties[diff + 1][0] + ' bots  /  ' + health + '% HP'
      const image = $('courseImage')
      if (image.src !== postcards[map]) {
        image.classList.remove('arrive')
        image.onload = () => image.classList.add('arrive')
        image.src = postcards[map]
      }
      $('courseNumber').textContent = stop.number
      $('bestTime').textContent = best ? watch(best) : '—'
      time.value = times.get(stop) ?? ''
      time.oninput = () => {
        times.set(stop, time.value)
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
    }
    choose(first)
  }
  return { open }
}

export function finishSlip({ best, target }, { run, score }) {
  const win = score === 1
  let caption = win ? 'New personal best' : 'Circuit time'
  const goal = target || best
  if (goal && win) {
    const margin = (Math.abs(goal - run) / 100).toFixed(2) + 's'
    if (run === goal) caption = target ? 'Matched target' : 'Matched best'
    else if (target) caption = (run < goal ? 'Ahead by ' : 'Missed by ') + margin
    else caption = margin + (run < goal ? ' faster' : ' slower')
  }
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
