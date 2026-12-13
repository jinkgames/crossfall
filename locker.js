import { arenas } from './arenas.js'
import { callsign, profile } from './progress.js'
import { crest, emblems, tints } from './badges.js'

const $ = (id) => document.getElementById(id)
const note = (text) => '<p class="saveNote">' + text + '</p>'

export function locker(roster, { panel, resume, action, option, refresh, postcards }) {
  const S = roster.settings
  function identity() {
    $('name').textContent = S.name
    $('identity').textContent = roster.label
    $('player').setAttribute('aria-label', 'Player profile, ' + S.name + ', ' + roster.label)
    const symbol = $('player').firstElementChild
    const code = S.emblem + '-' + S.tint
    if (symbol.dataset.symbol !== code) {
      symbol.outerHTML = crest(S)
      $('player').firstElementChild.dataset.symbol = code
    }
    if ($('saveLabel')) $('saveLabel').textContent = roster.label
  }
  function open() {
    if (roster.loading) {
      panel('name', 'Player profile', '<p id="loadingSave">Opening your save…</p>')
      const waiting = $('loadingSave')
      const ready = () => {
        if (!waiting.isConnected) return
        resume()
        open()
      }
      roster.loading.then(ready, ready)
      return
    }
    const outfit = { emblem: S.emblem, tint: S.tint }
    const picker = (field, items) =>
      '<div class="marks" id="' +
      field +
      '">' +
      items
        .map(
          ([name, color], i) =>
            '<button aria-label="' +
            name +
            '" title="' +
            name +
            '" data-value="' +
            i +
            '">' +
            (field === 'tint'
              ? '<i style="background:' + color + '"></i>'
              : crest({ emblem: i, tint: S.tint })) +
            '</button>',
        )
        .join('') +
      '</div>'
    panel(
      'name',
      'Player profile',
      '<div class="locker"><div class="playerSide"><div class="tagArt">' +
        '<img alt=""><div id="crest"></div><div class="tagName"><small id="saveLabel"></small><strong id="tagName"></strong></div>' +
        '</div><div class="tagStats">' +
        '<div><small>Wins</small><strong>' +
        S.wins +
        '</strong></div><div><small>Eliminations</small><strong>' +
        S.kills +
        '</strong></div>' +
        '</div>' +
        option('results', 'Recent matches <b>' + S.history.length + ' ›</b>') +
        '</div>' +
        '<div class="editSide"><label for="call">Callsign</label><input aria-label="Callsign" type="text" autocomplete="off" spellcheck="false" maxlength="14" id="call">' +
        '<h3>Insignia <span id="markName"></span></h3>' +
        picker('emblem', emblems) +
        '<h3>Color <span id="tintName"></span></h3>' +
        picker('tint', tints) +
        '</div></div><div class="lockerFoot">' +
        option('saves', roster.row ? 'Account & saves' : 'Profiles & saves') +
        (roster.enabled && !roster.row ? option('login', 'Sign in') : '') +
        action('go', 'Save changes') +
        '</div>',
    )
    const input = $('call')
    input.value = S.name
    $('saveLabel').textContent = roster.label
    document.querySelector('.tagArt img').src = postcards[S.map]
    input.oninput = () => {
      const name = callsign(input.value)
      $('tagName').textContent = name
      $('tagName').style.setProperty('--length', name.length)
    }
    input.oninput()
    const dress = () => {
      $('crest').innerHTML = crest(outfit)
      $('markName').textContent = emblems[outfit.emblem][0]
      $('tintName').textContent = tints[outfit.tint][0]
      for (const field of ['emblem', 'tint'])
        for (const el of $(field).children) {
          const v = Number(el.dataset.value)
          el.setAttribute('aria-pressed', String(v === outfit[field]))
          if (field === 'emblem')
            el.firstElementChild.style.color = v === outfit.emblem ? tints[outfit.tint][1] : '#cad6dc'
          el.onclick = () => {
            outfit[field] = v
            dress()
          }
        }
    }
    dress()
    const save = () => {
      Object.assign(S, outfit, { name: callsign(input.value) })
      roster.save()
      refresh()
    }
    $('go').onclick = () => {
      save()
      resume()
    }
    $('results').onclick = () => {
      save()
      history()
    }
    $('saves').onclick = () => {
      save()
      storage()
    }
    if ($('login'))
      $('login').onclick = () => {
        save()
        connect('login')
      }
  }
  function history() {
    const rows = S.history
      .map((m) => {
        const win = m.race ? m.score === 1 : m.score > m.other
        const result = m.race ? '#' + m.score + ' / ' + m.other : m.score + ' – ' + m.other
        return (
          '<div class="historyItem"><img alt=""><div><strong>' +
          arenas[m.map].name +
          '</strong><small>' +
          (m.race ? 'Gun Game' : 'Elimination') +
          ' · ' +
          (m.friends ? 'Friends' : 'Bots') +
          '</small></div>' +
          '<div class="takedowns">' +
          m.kills +
          ' K &nbsp; ' +
          m.deaths +
          ' D</div>' +
          '<div class="rank ' +
          (win ? 'blue' : '') +
          '">' +
          result +
          '<small>' +
          (win ? 'Victory' : m.race ? 'Place' : 'Defeat') +
          '</small></div></div>'
        )
      })
      .join('')
    panel(
      'history',
      'Recent matches',
      rows
        ? '<div class="history">' + rows + '</div>'
        : note('Complete a match in Elimination or Gun Game to see your results here.'),
      open,
    )
    document
      .querySelectorAll('.historyItem img')
      .forEach((img, i) => (img.src = postcards[S.history[i].map]))
  }
  function storage(warning = '', success = '') {
    const signed = !!roster.row
    let body = ''
    if (signed) {
      body =
        '<div class="connected">' +
        crest(S) +
        '<div><strong>' +
        S.name +
        '</strong><small id="saveLabel"></small></div></div>' +
        note(
          'Your passkey opens this profile on supported devices. Match history, personal controls and insignia follow you. Display and sound preferences stay here.',
        ) +
        (roster.expired
          ? option('login', 'Sign in to save')
          : roster.issue
            ? option('retry', 'Try saving again')
            : '') +
        option('signOut', 'Sign out') +
        option('removeCloud', 'Delete online profile')
    } else {
      body =
        '<section><h3>On this device</h3><div class="localSlots">' +
        roster.slots
          .map((slot, i) => {
            const row = profile(slot)
            return (
              '<button class="opt' +
              (i === roster.slot ? ' on' : '') +
              '" data-slot="' +
              i +
              '" aria-pressed="' +
              (i === roster.slot) +
              '">' +
              (slot || i === roster.slot
                ? crest(row) +
                  '<span>' +
                  row.name +
                  '</span><small>' +
                  (i === roster.slot ? 'Playing' : row.wins + ' wins') +
                  '</small>'
                : '<span>+ New profile</span><small>Slot ' + (i + 1) + '</small>') +
              '</button>'
            )
          })
          .join('') +
        '</div>'
      if (!roster.stored)
        body += note('This browser did not allow local saves. Progress lasts until you close the tab.')
      body += '</section><section><h3>Play on another device</h3>'
      if (roster.enabled) {
        body +=
          note(
            'Create a passkey to copy ' +
              S.name +
              ' to an online profile. The local copy stays here. Sign in elsewhere with the same passkey.',
          ) +
          '<div class="pair">' +
          option('login', 'Sign in') +
          action('signUp', 'Create passkey') +
          '</div>'
      } else if (location.hostname === '127.0.0.1') {
        body +=
          note('Passkeys work on localhost. Local profiles stay at this address.') +
          option('localhost', 'Open localhost')
      } else {
        body += note(
          location.protocol === 'file:'
            ? 'Local profiles work offline. Open the hosted game to sign in with a passkey.'
            : 'To use a passkey, open the hosted game in a browser that supports passkeys.',
        )
      }
      body += '</section>'
    }
    panel(
      'saves',
      signed ? 'Account & saves' : 'Profiles & saves',
      '<div class="storage"><div id="syncNote" role="status" hidden></div>' + body + '</div>',
      open,
    )
    const message = warning || success || roster.issue || roster.message
    if (message) {
      $('syncNote').textContent = message
      $('syncNote').hidden = false
      $('syncNote').classList.toggle('success', !!success)
    }
    if (signed) {
      $('saveLabel').textContent = roster.label
      if ($('retry'))
        $('retry').onclick = async () => {
          if (await roster.flush()) storage('', 'Changes saved.')
          else storage(roster.issue)
        }
      if ($('login')) $('login').onclick = () => connect('login')
      $('signOut').onclick = () => {
        if (!roster.expired || !roster.pending) return connect('logout')
        panel(
          'confirm',
          'Discard unsaved changes?',
          note(
            'Your session expired. Sign in with the same passkey to save recent changes, or leave them behind and return to your local profile.',
          ) +
            option('login', 'Sign in to save') +
            action('discard', 'Discard and sign out'),
          () => storage(),
        )
        $('login').onclick = () => connect('login')
        $('discard').onclick = () => connect('logout')
      }
      $('removeCloud').onclick = () => {
        panel(
          'confirm',
          'Delete online profile?',
          note(
            'This permanently removes ' +
              S.name +
              ', their online scores and settings, and signs out every device. You’ll need your passkey. Local profiles are kept.',
          ) +
            option('keep', 'Keep profile') +
            action('erase', 'Verify and delete'),
          () => storage(),
        )
        $('keep').onclick = () => storage()
        $('erase').onclick = () => connect('erase')
      }
    } else {
      for (const el of document.querySelectorAll('[data-slot]'))
        el.onclick = () => {
          const i = Number(el.dataset.slot)
          const fresh = !roster.slots[i]
          roster.select(i)
          open()
          if (fresh) {
            $('call').focus()
            $('call').select()
          }
        }
      if ($('login')) $('login').onclick = () => connect('login')
      if ($('signUp'))
        $('signUp').onclick = () => {
          panel(
            'confirm',
            'Create a passkey',
            note(
              'Save a copy of ' +
                S.name +
                ' and future results online. Choose a passkey you can use on your other devices. Anyone with that passkey can open your profile.',
            ) +
              note('Keep access to your passkey. Crossfall has no password or email recovery.') +
              action('createKey', 'Continue'),
            () => storage(),
          )
          $('createKey').onclick = () => connect('create')
        }
      if ($('localhost'))
        $('localhost').onclick = () => {
          const dest = new URL(location.href)
          dest.hostname = 'localhost'
          dest.search = dest.hash = ''
          location.assign(dest)
        }
    }
  }
  async function connect(kind) {
    const leaving = kind === 'logout'
    panel(
      'saving',
      leaving ? 'Signing out' : 'Passkey',
      note(leaving ? 'Saving your changes…' : 'Follow your browser’s prompt to continue.'),
      () => {},
    )
    $('back').disabled = true
    try {
      if (leaving) await roster.logout()
      else await roster.passkey(kind)
      storage(
        '',
        {
          create: 'Passkey created. Your profile is synced.',
          login: 'Welcome back, ' + S.name + '.',
          logout: 'Signed out. Your local profile is active.',
          erase: 'Online profile deleted. You can remove its passkey in your device settings.',
        }[kind],
      )
    } catch (error) {
      storage(error.message)
    }
  }
  return { open, identity }
}
