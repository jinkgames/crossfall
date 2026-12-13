import { engraving } from './twilight.js'
import { Room } from './link.js'
import { inviteButtons } from './friends.js'
import { checkAlert, stopAlerts } from './attention.js'
import { profile } from './progress.js'
import { skyMail, skyMap, skyTitle } from './sky-mail.js'

const $ = (id) => document.getElementById(id)
const bounded = (value, limit) => (Number.isInteger(value) && value >= 0 && value <= limit ? value : 0)
// The receiver needs the clothes, never the save or the unlock history.
function outfit({ coat, skin, hat, hair, dye, tint, whale }) {
  return { coat, skin, hat, hair, dye, tint, whale }
}

export function skyRoom({ S, panel, enableAudio, openStory, beginStory }) {
  const action = (id, word) => '<button class="redInk" id="' + id + '">' + word + '</button>'
  function card(title, body) {
    panel(
      'duet',
      title,
      `<div class="vellum" id="replyPost"><div class="seal">${engraving(7)}</div>
      <small class="locator">Sky Mail · Saffron</small><strong class="inscription">${skyTitle}</strong>
      ${body}</div>`,
      back,
    )
  }
  let active
  function leave() {
    active?.close()
    if (location.search.includes('duet=')) history.replaceState(null, '', location.pathname + '?sky')
  }
  function back() {
    leave()
    openStory('sky')
  }
  function invite(id, side = 0) {
    const joining = typeof id === 'string'
    card(
      joining ? 'Sky Mail invite' : 'Two couriers',
      '<p>' +
        (joining
          ? 'A friend needs your voice to help a lost whale. Take turns playing her call at the fountain.'
          : `You’ll take the ${side ? 'low' : 'high'} notes. Send a private link to one friend to sing the ${side ? 'high' : 'low'} notes.`) +
        '</p>' +
        '<p>Play at your own pace. If either of you leaves, Pip can finish the song.</p>' +
        '<p class="duetFine">Your friend will see your callsign and outfit. Only play with someone you trust. A direct connection can reveal your IP address.</p>' +
        action('makeDuet', joining ? 'Join Sky Mail' : 'Create invite'),
    )
    $('makeDuet').onclick = () => connect(id, side)
  }
  async function connect(id, side) {
    enableAudio()
    const host = !id
    let ready = false,
      started = false
    const room = new Room(id, skyMap, S.name, receive, lost)
    const link = (active = {
      side,
      local: { mark: 0, notes: 0, shells: 0 },
      peer: null,
      get direct() {
        return room.direct
      },
      close() {
        link.peer = null
        if (active === link) {
          stopAlerts()
          active = null
        }
        room.close()
      },
    })
    const look = outfit(S)
    room.duet = 1
    room.source = () => ({
      duet: 1,
      side: link.side,
      mode: started ? 'game' : 'lobby',
      ready,
      ...link.local,
      look: !started ? look : undefined,
      ...link.movement?.(),
    })
    function lost(reason) {
      if (room.closed) return
      link.close()
      if (started) return
      card('Sky Mail', '<p id="duetError" role="status"></p>' + action('newDuet', 'Back to Sky Mail'))
      $('duetError').textContent = reason
      $('newDuet').onclick = back
    }
    function launch() {
      if (started || !link.peer || room.closed) return
      started = true
      if (!host) history.replaceState(null, '', location.pathname + '?sky')
      beginStory(6, 'replay', skyMail(link))
    }
    function receive(s) {
      if (!link.peer) {
        if (!host) link.side = s.side === 1 ? 0 : 1
        // Validate even the last hat without asking for proof of a trip.
        const look = profile({ ...outfit(s.look ?? {}), post: 24, keepsakes: 63 })
        link.peer = { name: s.name, look: outfit(look) }
      }
      const peer = link.peer
      peer.ready = s.ready === true
      peer.mark = bounded(s.mark, 4)
      peer.notes = bounded(s.notes, 6)
      peer.shells = bounded(s.shells, 3)
      peer.paused = s.paused === true
      if (s.mode === 'game') {
        if (!host && ready) launch()
        if (s.pose) link.move?.(s)
      }
      if (!started) status()
    }
    function status() {
      if (!$('goDuet')) return
      const peer = link.peer
      const name = peer?.name ?? '…'
      if ($('singWith').textContent !== name) {
        $('singWith').textContent = name
        $('yourPart').textContent = host || peer ? 'You · ' + (link.side ? 'Low' : 'High') : 'You'
        $('otherPart').textContent = host || peer ? (link.side ? 'High notes' : 'Low notes') : 'Friend'
      }
      if (host) checkAlert(peer?.ready)
      const go = $('goDuet')
      go.disabled = !peer || (host ? !peer.ready : ready)
      const status = !peer
        ? host
          ? 'Waiting for your friend…'
          : 'Connecting…'
        : host
          ? peer.ready
            ? 'Both parts are ready.'
            : 'Waiting for ' + peer.name + ' to get ready…'
          : ready
            ? 'Waiting for ' + peer.name + ' to start…'
            : 'Ready when you are.'
      if ($('duetStatus').textContent !== status) $('duetStatus').textContent = status
    }
    card('Sky Mail', '<p>Folding your letter…</p>')
    try {
      await room.open()
    } catch (e) {
      return lost(e.final ? e.message : 'Could not connect. Check your network and try again.')
    }
    if (room.closed) return
    card(
      'Sky Mail',
      '<div class="singers"><div><small id="yourPart"></small><strong id="singer"></strong></div><b>✦</b><div><small id="otherPart"></small><strong id="singWith"></strong></div></div>' +
        (host
          ? '<p>Share this link with one friend. Keep this tab open.</p><input id="url" aria-label="Sky Mail invite" type="text" readonly><div class="replyFoot"><button id="copy">Copy link</button>' +
            (navigator.share ? '<button id="share">Share</button>' : '') +
            '</div>'
          : '') +
        '<p id="duetStatus" role="status"></p>' +
        action('goDuet', host ? 'Open the letter' : 'Ready up'),
    )
    $('singer').textContent = S.name
    if (host)
      inviteButtons(
        location.origin + location.pathname + '?duet=' + room.id,
        'Sing with me in Crossfall · ' + skyTitle,
      )
    $('goDuet').onclick = () => {
      enableAudio()
      if (host) launch()
      else {
        ready = true
        status()
      }
    }
    status()
  }
  return { invite, leave }
}
