import { lineup, partySize } from './party-rules.js'
import { arenas } from './arenas.js'
import { crest } from './badges.js'
import { offerAlert, checkAlert } from './attention.js'
const $ = (id) => document.getElementById(id)

export function inviteButtons(url, text) {
  $('url').value = url
  $('url').onclick = () => $('url').select()
  const button = $('copy')
  offerAlert(button)
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url)
      button.textContent = 'Link copied'
    } catch {
      if (!button.isConnected) return
      $('url').select()
      button.textContent = document.execCommand('copy') ? 'Link copied' : 'Select & copy'
    }
  }
  if ($('share'))
    $('share').onclick = () => navigator.share({ title: 'Crossfall', text, url }).catch(() => {})
}

// Where a friend types the code: this server's own address, so a LAN
// server shows its LAN address and the hosted game shows jinkgames.com.
export const codeAddress = () => location.host + location.pathname.replace(/\/(index\.html)?$/, '')

export function formation(player, difficulties, teams) {
  const box = $('formation')
  function change() {
    const choices = player.mode
      ? [
          ['together', 'Fill with bots'],
          ['private', 'Friends only'],
        ]
      : [
          ['together', 'Co-op'],
          ['split', 'Rivals'],
          ['private', 'Friends only'],
        ]
    if (player.mode && teams === 'split') teams = 'together'
    box.innerHTML = choices
      .map(
        ([k, label]) =>
          '<button class="choice' +
          (teams === k ? ' on' : '') +
          '" data-team="' +
          k +
          '" aria-pressed="' +
          (teams === k) +
          '">' +
          label +
          '</button>',
      )
      .join('')
    box.dataset.teams = teams
    for (const button of box.children)
      button.onclick = () => {
        teams = button.dataset.team
        change()
      }
    const count = player.size
    const diff = difficulties[player.diff + 1][0]
    $('partyBrief').textContent =
      teams === 'private'
        ? player.mode
          ? 'Start with just your party. A bot replaces anyone who leaves.'
          : 'Two teams of friends. A bot replaces anyone who leaves.'
        : (player.mode
            ? 'Free-for-all · ' + count * 2 + ' players'
            : teams === 'together'
              ? 'Squad up against bots · ' + count + 'v' + count + ' or larger'
              : 'Split into two teams · ' + count + 'v' + count) +
          ' · ' +
          diff +
          ' bots. Adjust in Match setup.'
  }
  change()
  return change
}

export function lounge(
  party,
  { panel, action, option, back, postcards, difficulties, warm, chime, go, manage, rules: edit, rename },
) {
  const host = party.host
  panel(
    'party',
    'Private party',
    '<div class="lounge"><div id="stageCard"><img alt=""><div><strong></strong><small></small></div>' +
      (host ? '<button id="rotate" aria-label="Next arena">Next map ›</button>' : '') +
      '</div><div class="row partyHeader"><h3 id="headcount"></h3>' +
      (host ? '<button id="editRules">Match rules</button><button id="manage">Manage</button>' : '') +
      '<small id="sessionRules"></small></div>' +
      '<div id="seats"></div>' +
      (host ? '<div class="shareRow">' : '') +
      (host && party.code
        ? '<div class="roomCode"><div><small>Room code</small><strong id="roomCode"></strong></div>' +
          '<p id="codeWhere">Enter it at <b></b> with <span>Join with code</span></p></div>'
        : '') +
      (host
        ? '<div class="invites"><input id="url" aria-label="Private party invite" type="text" readonly>' +
          option('copy', 'Copy link') +
          (navigator.share ? option('share', 'Share') : '') +
          '</div></div>'
        : '') +
      '<div class="partyFoot"><p id="ready" role="status"></p>' +
      action('go', host ? 'Start match' : 'Ready up') +
      '</div></div>',
    back,
  )
  if (host) {
    $('manage').onclick = manage
    $('editRules').onclick = edit
    $('rotate').onclick = () => party.nextMap()
    if (party.code) {
      $('roomCode').textContent = party.code
      $('roomCode').setAttribute('aria-label', 'Room code ' + party.code.split('').join(' '))
      $('codeWhere').querySelector('b').textContent = codeAddress()
    }
    inviteButtons(
      party.url,
      party.code
        ? 'Join my Crossfall party with code ' + party.code + ' at ' + codeAddress()
        : 'Join my private party in Crossfall',
    )
    checkAlert(party.canStart && !party.offline)
  }
  $('go').onclick = go
  let last,
    previousMap = -1,
    confirmed = false,
    readyCount = -1
  function redraw() {
    if (!$('seats')) return
    const { members, rules, you, ready, locking } = party
    const flag = JSON.stringify([members, rules, you, ready, locking, !!party.offline])
    if (flag === last) return
    last = flag
    const waiting = !host && you < 1
    const field = lineup(rules, members)
    const noBots = rules.teams === 'private'
    const readyNow = members.filter((p) => p.ready).length
    if (readyCount >= 0 && readyNow > readyCount) chime()
    readyCount = readyNow
    if (host) {
      $('rotate').disabled = locking
      $('manage').disabled = $('editRules').disabled = locking
      $('manage').hidden = members.length < 2
    }
    if (!waiting && previousMap !== rules.map) {
      previousMap = rules.map
      const card = $('stageCard')
      card.querySelector('img').src = postcards[rules.map]
      card.querySelector('strong').textContent = arenas[rules.map].name
      card.querySelector('small').textContent = arenas[rules.map].caption
      warm()
    }
    $('headcount').textContent = 'Friends  ·  ' + members.length + ' / ' + partySize
    const size = field.filter((p) => !p.team).length
    const mode = rules.mode
      ? rules.mode === 2
        ? 'Gun Game · 20'
        : 'Gun Game · 10'
      : (rules.teams === 'together' ? 'Co-op' : 'Elimination') + ' ' + size + 'v' + (field.length - size)
    $('sessionRules').textContent = waiting ? '' : mode + '  ·  ' + rules.health + ' HP'
    const typed = document.activeElement?.id === 'alias' ? $('alias').value : null
    $('seats').innerHTML = Array.from({ length: partySize }, (_, i) => {
      const m = members[i]
      if (!m) return '<div class="emptySeat"><b>+</b> Open seat</div>'
      const side = field[i].team !== field[you]?.team
      const active = i === you ? host || ready : m.ready
      const status =
        i === 0
          ? 'Host'
          : !m.route
            ? 'Joining…'
            : m.update
              ? 'Update needed'
              : active
                ? 'Ready'
                : 'Getting set'
      return (
        '<div class="seat' +
        (i === you ? ' localSeat' : '') +
        '">' +
        crest(m) +
        '<div>' +
        (i === you
          ? '<input id="alias" type="text" maxlength="14" aria-label="Your callsign" value="' + m.name + '">'
          : '<strong>' + field[i].name + '</strong>') +
        '<small class="' +
        (active ? 'present' : '') +
        '">' +
        status +
        (i === you ? ' · You' : '') +
        (rules.mode || rules.teams === 'together' ? '' : side ? ' · Rival' : ' · Ally') +
        '</small></div></div>'
      )
    }).join('')
    const alias = $('alias')
    if (alias) {
      alias.onchange = () => rename(alias.value)
      alias.onkeydown = (e) => e.key === 'Enter' && alias.blur()
      // Someone joined while this player was typing.
      if (typed !== null) {
        alias.focus()
        alias.value = typed
      }
    }
    const extra = field.length - members.length
    const bots =
      noBots || !extra
        ? ''
        : ' · ' + extra + ' ' + difficulties[rules.diff + 1][0] + ' bot' + (extra === 1 ? '' : 's')
    // A guest may have confirmed the old map just before the host's
    // update reached them. Make a second confirmation explicit.
    if (ready) confirmed = true
    const label = party.offline
      ? 'Reconnecting to lobby…'
      : waiting
        ? 'Waiting for the host…'
        : host
          ? locking
            ? 'Starting…'
            : members.length === 1
              ? 'Share the ' +
                (party.code ? 'code or link' : 'link') +
                ' with up to five friends you trust. Direct links can reveal your IP address.'
              : members.some((m) => m.update)
                ? 'Ask friends marked above to reopen the invite in the latest Crossfall.'
                : party.canStart
                  ? 'Everyone is ready' + bots
                  : 'Waiting for friends · ' + readyNow + ' / ' + members.length + ' ready' + bots
          : ready
            ? 'Ready · Waiting for the host' + bots
            : confirmed
              ? 'Match changed · Ready up again' + bots
              : 'Ready when you are' + bots
    $('ready').textContent = label
    $('go').disabled = host ? !party.canStart || locking : waiting || ready
    $('go').textContent = host
      ? party.match
        ? 'Rematch'
        : 'Start match'
      : ready
        ? 'Ready ✓'
        : 'Ready up'
  }
  redraw()
  return redraw
}

// Round-trip estimates are local to one link. No addresses or session
// identifiers are shown, sent to other players or written to profiles.
export function connections(party, { panel, action, option, back }) {
  const host = party.host
  function open() {
    const links = party.links.slice()
    const field = party.players || lineup(party.rules, party.members)
    const rows = links
      .map((link, i) => {
        const player = field[host ? (party.players ? link.seat : i + 1) : 0]
        const route = link.peer ? (link.direct ? 'Direct' : 'Relay') : 'Connecting…'
        const ms = Number.isFinite(link.rtt) ? ' · ' + Math.max(1, Math.round(link.rtt)) + ' ms' : ''
        const name = player?.name || 'Joining…'
        return (
          '<div class="member">' +
          crest(player || party.local) +
          '<div><strong>' +
          name +
          '</strong><small>' +
          route +
          ms +
          '</small></div>' +
          (host
            ? '<button class="opt" data-drop="' +
              i +
              '" aria-label="Remove ' +
              name +
              ' from party">Remove</button>'
            : '') +
          '</div>'
        )
      })
      .join('')
    panel(
      'connections',
      host ? 'Party members' : 'Connection to host',
      (rows ? '<div class="members">' + rows + '</div>' : '<p>Waiting for your friends to join.</p>') +
        '<p class="note">Times are estimated round trips. A bot takes over if a guest leaves during a match. The party closes if the host leaves.</p>' +
        action('go', party.players ? 'Back to pause' : 'Back to party'),
      back,
    )
    $('go').onclick = back
    for (const button of document.querySelectorAll('[data-drop]'))
      button.onclick = () => {
        const link = links[+button.dataset.drop]
        if (!party.links.includes(link)) return open()
        const name = button.parentElement.querySelector('strong').textContent
        panel(
          'remove',
          'Remove ' + name + '?',
          '<p>' +
            (party.players
              ? 'A bot will take this seat until the match ends.'
              : 'Their seat will be open for another friend.') +
            ' Anyone with your ' +
            (party.code ? 'code or link' : 'link') +
            ' can rejoin an open lobby.</p>' +
            option('keep', 'Keep player') +
            action('remove', 'Remove from party'),
          open,
        )
        $('keep').onclick = open
        $('remove').onclick = () => {
          party.drop(link)
          open()
        }
      }
  }
  open()
}
