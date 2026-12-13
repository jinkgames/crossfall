import { arenas } from './arenas.js'
import { matchCard } from './match-card.js'
import { watch } from './circuit.js'
import { callsign, profile, playerFile, readPlayerFile } from './progress.js'
import { delivered, stops } from './journey.js'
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
          '<button class="historyItem"><img alt=""><div><strong>' +
          arenas[m.map].name +
          '</strong><small>' +
          (m.run
            ? (m.stages === 20 ? 'Marathon · ' : 'Circuit · ') + watch(m.run)
            : (m.stages === 20 ? 'Gun Game · 20' : m.race ? 'Gun Game' : 'Elimination') +
              ' · ' +
              (m.friends ? 'Friends' : 'Bots')) +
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
          '</small></div></button>'
        )
      })
      .join('')
    panel(
      'history',
      'Recent matches',
      rows
        ? '<p class="historyNote">Pick a result to make a card.</p><div class="history">' +
            rows +
            '</div>'
        : note('Complete a match in Elimination or Gun Game to see your results here.'),
      open,
    )
    document.querySelectorAll('.historyItem img').forEach((img, i) => {
      const button = img.parentElement
      const result = S.history[i]
      img.src = postcards[result.map]
      button.onclick = () => matchCard(S, result, img.src, button)
    })
  }
  function downloadPlayer() {
    const blob = new Blob([playerFile(S)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'Crossfall-' + S.name + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  function previewPlayer(copy) {
    const target = roster.destination()
    const slot = target.slot + 1
    const old = profile(target.before)
    const back = () => storage()
    panel(
      'confirm',
      target.replace ? 'All slots in use' : 'Load this player?',
      '<div class="storage"><div class="tagArt"><img alt=""><div id="crest">' +
        crest(copy) +
        '</div>' +
        '<div class="tagName"><small>From file</small><strong>' +
        copy.name +
        '</strong></div></div>' +
        '<div class="tagStats"><div><small>Wins</small><strong>' +
        copy.wins +
        '</strong></div>' +
        '<div><small>Deliveries</small><strong>' +
        delivered(copy) +
        ' / ' +
        stops.length +
        '</strong></div><div><small>Letters</small><strong>' +
        stops.filter((_, i) => copy.keepsakes & (1 << i)).length +
        ' / ' +
        stops.length +
        '</strong></div></div>' +
        (target.replace
          ? note(
              'Loading this file permanently replaces ' +
                old.name +
                ' in slot ' +
                slot +
                '. Save a copy first if you want to keep both.',
            ) + option('exportPlayer', 'Save current player to file')
          : note(
              'Play as ' +
                copy.name +
                ' in local slot ' +
                slot +
                '. Your display, sound and controller settings stay the same.',
            )) +
        option('cancelImport', 'Cancel') +
        action('confirmImport', target.replace ? 'Replace slot ' + slot : 'Load player') +
        '</div>',
      back,
    )
    document.querySelector('.tagArt img').src = postcards[copy.map]
    $('cancelImport').onclick = back
    if ($('exportPlayer')) $('exportPlayer').onclick = downloadPlayer
    $('confirmImport').onclick = () => {
      try {
        roster.importPlayer(copy, target)
      } catch (error) {
        return storage(error.message)
      }
      storage('', copy.name + ' loaded in slot ' + slot + '.')
    }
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
          'Match history, story progress and insignia follow you when you sign in. Display, sound and stick calibration stay on this device.',
        ) +
        (roster.expired
          ? option('login', 'Sign in to save')
          : roster.issue
            ? option('retry', 'Try saving again')
            : '') +
        (roster.expired ? '' : option('manageKeys', 'Manage passkeys')) +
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
                  (i === roster.slot ? (roster.stale ? 'Reload' : 'Playing') : row.wins + ' wins') +
                  '</small>'
                : '<span>+ New profile</span><small>Slot ' + (i + 1) + '</small>') +
              '</button>'
            )
          })
          .join('') +
        '</div>'
      if (roster.stale)
        body += note(
          'Another tab changed this slot. Save this tab to a file before choosing a profile to continue.',
        )
      else if (!roster.stored)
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
          !roster.hosted
            ? 'Local profiles work offline. Open the hosted game to sign in with a passkey.'
            : 'To use a passkey, open the hosted game in a browser that supports passkeys.',
        )
      }
      body += '</section>'
    }
    body +=
      '<section><h3>Player file</h3>' +
      note(
        'Copy your callsign, outfit, letters and records to another device. The file can’t sign you in.',
      ) +
      (signed || roster.stale || !roster.stored
        ? option('exportPlayer', 'Save to file')
        : '<input type="file" hidden accept=".json,application/json" id="choosePlayer"><div class="pair">' +
          option('exportPlayer', 'Save to file') +
          option('importPlayer', 'Load file') +
          '</div>') +
      '</section>'
    panel(
      'saves',
      signed ? 'Account & saves' : 'Profiles & saves',
      '<div class="storage"><div id="syncNote" role="status" hidden></div>' + body + '</div>',
      open,
    )
    $('exportPlayer').onclick = downloadPlayer
    const input = $('choosePlayer')
    if (input) {
      $('importPlayer').onclick = () => input.click()
      input.onchange = async () => {
        const file = input.files[0]
        if (!file) return
        if (file.size > 32768)
          return storage('That file is too large. Choose a Crossfall player file (.json).')
        try {
          const copy = readPlayerFile(await file.text())
          if (input.isConnected) previewPlayer(copy)
        } catch (error) {
          if (input.isConnected) storage(error.message)
        }
      }
    }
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
      if ($('manageKeys')) $('manageKeys').onclick = () => connect('keys')
      $('signOut').onclick = () => {
        if (!roster.expired || !roster.pending) return connect('logout')
        panel(
          'confirm',
          'Discard unsaved changes?',
          note(
            'This session ended. Sign in to the same profile to save recent changes, or discard them and return to your local player.',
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
              note('You can add a backup under Manage passkeys. There’s no email or password reset.') +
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
  function manage(count) {
    const pair = count === 2
    panel(
      'passkeys',
      'Passkeys',
      '<div class="storage"><section><h3>' +
        (pair ? 'Two passkeys saved' : 'One passkey saved') +
        '</h3>' +
        (pair
          ? note(
              'Either passkey opens this profile. If you lose one, verify the one you still have. You can then make a new backup.',
            ) + option('reduceKeys', 'Keep just one passkey')
          : note(
              'First verify your existing passkey. Then save a second one with another provider or a security key.',
            ) + action('addBackup', 'Add a backup')) +
        '</section><section><h3>Other devices</h3>' +
        note('End other sessions and stay signed in here. All saved passkeys will still work.') +
        option('endOthers', 'Sign out elsewhere') +
        '</section></div>',
      () => storage(),
    )
    if (pair)
      $('reduceKeys').onclick = () => {
        panel(
          'confirm',
          'Keep one key',
          note(
            'Use the passkey you want to keep in the next prompt. The other passkey will stop working. All other sessions will end. Synced copies of the key you keep will still work.',
          ) +
            option('cancelKeys', 'Cancel') +
            action('verifyOnly', 'Choose key'),
          () => manage(count),
        )
        $('cancelKeys').onclick = () => manage(count)
        $('verifyOnly').onclick = () => connect('keep')
      }
    else $('addBackup').onclick = () => connect('backup')
    $('endOthers').onclick = () => connect('others')
  }
  async function connect(kind, options) {
    const leaving = kind === 'logout'
    panel(
      'saving',
      leaving ? 'Signing out' : 'Passkey',
      note(
        leaving
          ? 'Saving your changes…'
          : kind === 'keys'
            ? 'Checking this profile…'
            : 'Follow your browser’s prompt to continue.',
      ),
      () => {},
    )
    $('back').disabled = true
    try {
      if (kind === 'keys') return manage((await roster.access('keys')).count)
      if (leaving) await roster.logout()
      else {
        const next = await roster.passkey(kind, options)
        // The second prompt gets its own button so the browser sees
        // a fresh gesture. No backup is saved if the player goes back.
        if (kind === 'backup') {
          panel(
            'confirm',
            'Second passkey',
            note(
              'Verified. Choose a different password manager or a security key. You have three minutes to finish.',
            ) + action('makeBackup', 'Save backup'),
            () => storage(),
          )
          $('makeBackup').onclick = () => connect('add', next)
          return
        }
      }
      storage(
        '',
        {
          create: 'Passkey created. Your profile is synced. Add a backup under Manage passkeys.',
          login: 'Welcome back, ' + S.name + '.',
          logout: 'Signed out. Your local profile is active.',
          add: 'Backup saved. Both passkeys now open this profile.',
          keep: 'One passkey kept. Other sessions have ended.',
          others: 'Signed out everywhere else. Your passkeys still work.',
          erase: 'Online profile deleted. Remove its passkeys in your device settings.',
        }[kind],
      )
    } catch (error) {
      storage(error.message)
    }
  }
  return { open, identity }
}
