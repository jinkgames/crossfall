# Astra handoff for Crossfall

Continue [parsakhaz/crossfall](https://github.com/parsakhaz/crossfall) on [astra/grounded-motion](https://github.com/parsakhaz/crossfall/tree/astra/grounded-motion). Read this whole file and any repository instructions before editing. Fetch the branch and compare the current tip, open work and working tree with this handoff. The original baseline is `62ae667`. The [public game](https://crossfall-spillway.parsakhaz.chatgpt.site/) is the earlier release. Development works locally without hosting credentials. Keep the repository private. The owner authorized pushes to the development branch. A merge or a public deployment requires a separate decision.

## Checkpoint · December 13, 2026

- **Playable build.** The branch includes ten original arenas, five AI difficulties, display sync, 60/120/240 FPS and unlimited rendering. Story has six deliveries, a wardrobe, checkpoints and a Sky Mail side story. The [README](README.md) includes the downloadable standalone game, gameplay preview and a [48-second film](play/Crossfall.mp4).
- **Gun Game.** [2f56991](https://github.com/parsakhaz/crossfall/commit/2f569914909a946a941aee087243d5a65121774b) added Marathon, 20 distinct guns, two new utilities and the Beacon optic. Keep the Classic ladder and Daily Circuit times intact. Course IDs 0, 1 and 2 select Elimination, Classic and Marathon. Keep the original item IDs stable across network packets and remembered matches.
- **Spawn protection.** [2db702b](https://github.com/parsakhaz/crossfall/commit/2db702bcf572b49631eb7187cfe2b57c27d1be9a) makes the existing 1.25-second shield visible in solo and party races. The shader reuses the posed body. A shield symbol and a descending cue respond to local contact. Normal damage feedback still follows the host. In a staged Night Line check, health stayed at 100 for two contacts and fell to 77 after expiry. Reduced motion removes the sweep. In one 1440 × 900 Spillway scene, the same 42 draws took a median 3.75 ms before and 3.77 ms after with two protected players. These are GPU timings for that scene only.
- **Performance.** [7f1ba3b](https://github.com/parsakhaz/crossfall/commit/7f1ba3b132f4d3c6b620299acb371c96c4ff681b) embeds the model shadow fields. In 20 paired Chrome launches across ten arenas, median time from Play to the first frame followed by five intervals under 24 ms fell from 541 to 397 ms. The paired gain was 157 ms at the median. This was a local M1 Pro, 1440 × 900, Detail with Cinema, 12 players, 500 HP, about 420 ms in the menu. Re-measure on the target machine. The HTML grew by 98,878 bytes. All 21 fields matched the live WebAssembly fallback.
- **Daily Circuit.** [2128dff](https://github.com/parsakhaz/crossfall/commit/2128dfff8d6fe84378b9ff708e97e14fd6896bee) added the Marathon route. Existing URLs and records 0–9 stay Classic. Marathon uses a `-20` suffix and slots 10–19. A short example is `?circuit=vesper-20&beat=6000`. Default to the course of the most recent timed run in Recent matches. Solo and friend matches keep their settings. [8969e6d](https://github.com/parsakhaz/crossfall/commit/8969e6dd850848f14efea49e7b7f627c6cedc139) adds a card computed from records. It turns gold at ten wins. Sharing includes only the current PNG and hides callsigns by default.
- **Circuit checks.** Scripted runs at a fixed 90 Hz simulation step cleared ten Classic and ten Marathon stops. A 12th-place finish earned no win or target. A virtual passkey recovered two timed wins after sign-out and clearing browser storage. The standalone HTML ran offline in Chrome. Firefox and WebKit launched the timed course over loopback. All three exported 1440 × 900 PNGs. Checked 15 course layouts, 17 result sizes and 18 card and selector views. A simulated share sheet verified the PNG contents, including a delayed redraw after hiding a name. Test native sharing on a real phone.
- **Ready alerts.** [4664971](https://github.com/parsakhaz/crossfall/commit/46649714acb6f71edcea7f81c13ca4b721d79a14) adds an optional one-time background alert to hosted duel, party and Sky Mail lobbies. Permission follows a host click. Room and player data stay out of the notification. Crossfall stores no subscription. Real browser rooms with a simulated Notification API covered late and declined permission, tab fallback, one delivery, cancellation, map changes and focus return. Verify OS delivery separately with a consenting host. Checked 33 lobby layouts from 320 × 568 to 1440 × 900.
- **Gameplay checks.** Scripted Chrome runs won Marathon on all ten maps. Two local browsers finished a 20–19 duel and started a clean rematch. Three browsers and seven bots finished Vesper and rotated arenas. Another guest reloaded on stage 15, returned with the same position and ammo and finished with one saved win. The local suites passed, including 250 isolated in-memory rooms. These runs exercise clients on one machine. Earlier Classic play also crossed a Mac/Windows LAN.
- **Still to verify.** Test two independent networks, interrupted joins, real touch devices, physical controllers and high-refresh displays. Two independent Chrome processes using the standalone HTML exchanged codes and played Marathon on the same Mac. Two isolated Mac app instances on that machine exchanged direct codes but failed to connect. The log showed a local peer name lookup failure. Retest on two physical devices without changing privacy settings. Safari and Chrome may behave differently in fullscreen. Online saves and passkeys work on the same origin with a configured database. Prior local passkey tests used virtual authenticators. Test recovery with physical keys before a public release. The desktop packages are test builds. Steam integration, distribution signing, public matchmaking and host migration remain open.

## Your assignment

Continue improving an original browser FPS that captures the immediacy and atmosphere of classic Nplay BeGone. Keep Crossfall’s own maps, art, sound and identity. Prioritize how it feels to move, look and listen in first person. Aim for believable lighting and reflections, smooth character motion, responsive controls and high frame rates on desktop and mobile. Preserve the short path from opening a link to playing with a friend.

Start from one measurable player problem. For the next test, time a first-time player and a friend from opening the same hosted build to playing a match across two networks. Record the failure or longest delay, test a focused fix, then repeat. Keep any room codes and private identifiers out of logs. Preserve the improvements to foot planting, jumping and camera clearance. Exercise both views at a fixed FOV when touching movement.

## Start from a clean checkout

Use Node.js 22.13 or newer, npm and a hardware-accelerated WebGL 2 browser. Run these commands from the repository root.

```sh
git rev-parse HEAD
npm ci
npm test
npm run test:rooms
npm run preview
```

Open [the preview](http://localhost:8731/) in two tabs. Try [Marathon](http://localhost:8731/?gun=20), [Classic](http://localhost:8731/?gun=10), [Story](http://localhost:8731/?story) and [Sky Mail](http://localhost:8731/?sky). The preview saves to SQLite on disk. Use localhost for passkeys. See [the build notes](GUIDE.md#build) for the data path. Rebuild with `npm run build` and reload after client edits. Restart the preview after server edits. Read [README.md](README.md) for the release overview and [GUIDE.md](GUIDE.md) for controls, movement measurements, design assumptions, references and build commands.

## Where to work

| Concern | Files |
| --- | --- |
| Optional macOS and Windows builds | `desktop/`, [desktop instructions](GUIDE.md#desktop-app) |
| Game loop, input, camera, bots, HUD, Supply and match state | `game.js`, `gamepad.js`, `shell.html` |
| Gun Game courses and shared equipment | `race.js`, `armory.js`, `game.js`, `audio.js`, `scripts/gameplay.mjs` |
| Character rigs, poses and first-person models | `models.js`, `animateActor` and `render` in `game.js` |
| GPU rendering | `scripts/renderer.cpp`, `cinema.js`, `finish.js`, `sun.js` |
| Scenery and geometry | `world.js`, `cargo.js`, `terrain.js`, `grove.js`, `flora.js`, `districts.js`, `coast.js` |
| Arena list and the five new locations | `arenas.js`, `saffron.js`, `vesper.js`, `caldera.js`, `orchard.js`, `annex.js` |
| Story title, animated preview and Pip’s greeting | `lantern.js`, `railway.js`, `turntable.js` |
| Story chapters and checkpoints | `journey.js`, `dispatches.js`, `delivery.js`, `journal.js`, `post-hud.js`, `guide-bird.js` |
| Sky Mail side story and two-player rooms | `sky-mail.js`, `sky-swim.js`, `sky-whale.js`, `duet.js`, `link.js` |
| Courier, wardrobe and the restored world | `courier.js`, `tailor.js`, `turntable.js`, `lamplight.js`, `fireflies.js` |
| Interactive chapters and final train | `carillon.js`, `tide.js`, `clockwork.js`, `airmail.js`, `epilogue.js`, `express.js`, `keepsake.js` |
| Synthesized stereo sound | `audio.js`, `score.js`, [20-second listening sample](play/Crossfall-stereo.wav) |
| Daily Circuit, time links and downloadable match cards | `circuit.js`, `challenge.js`, `match-card.js` |
| Player saves, account service and insignia | `roster.js`, `progress.js`, `accounts.js`, `locker.js`, `badges.js`, `drizzle/0001_players.sql`, `drizzle/0002_passkeys.sql` |
| Parties, seating and match snapshots | `party.js`, `party-rules.js`, `party-state.js`, `return.js`, `friends.js`, `attention.js`, `scripts/party.mjs` |
| Friend duels and shared connections | `link.js`, `worker.js`, `drizzle/0000_duels.sql`, `preview.mjs`, `scripts/db.mjs` |
| Bundling and verification | `build.mjs`, `package.json`, `scripts/*.mjs` |

C++17 compiled to WebAssembly schedules GPU passes, supplies GLSL and computes visibility fields. Three.js submits geometry through WebGL 2. The normal build embeds the committed `scripts/renderer.wasm`. It does **not** recompile C++. After C++ edits use the Zig 0.14.1 command in GUIDE.md, commit both files and test shader compilation in a real browser. The Node renderer tests check the scheduling and meshes only. Keep the direct rendering fallback and reduced-motion behavior. The newest desktop light pass uses scene depth and the sun shadow map. Check close-object edges and the transition between sun and shadow.

## Acceptance checks

- Play every arena. Use Alder Mill for foliage, Foundry for skylight shadows, Night Line for rain and reflections, Sunport for water and directional surf, and Spillway for outdoor sightlines. Also check water and shade in Saffron, the orrery in Vesper, steam in Caldera, the glasshouse in Orchard and the model railway in Annex. Compare the gameplay captures in `screens/` at the same camera angle, resolution and settings. Use gameplay with HUD for comparisons. Photo mode in Free roam is for scenery inspection.
- Preserve 3v3, 5v5 and 6v6 with bots, 100/200/500% health, adjustable FOV, right-click or Q toggle and Hold zoom, touch controls, camera switching and the 44 Supply entries. Verify keyboard, pointer lock, pause, resume and touch layouts in both orientations.
- Start Quick Match immediately and again after a second in the menu. Switch Daily Circuit stops before starting. Pause to confirm the course, return home and check that Quick Match still opens the saved arena. With the sky held back or the graphics context restored, the reflection should acquire a single complete mip chain after the last cube face renders.
- For a desktop change, launch the packaged app. Play a chapter and a match, quit to desktop, reopen and check the profile. Verify a fine pointer on a touch-capable PC, a touch-first screen and the manual input override.
- Try the controller alone from the title screen. Visit **Settings → Controller**, adjust both sliders, use the triggers in a match and in Story, and disconnect while moving. Verify that a held input never fires after a menu closes. Check browser audio activation and keyboard fallback without a gamepad.
- Create a room at 500% HP, join through its invite, ready up and start. Confirm synchronized health, movement, pause, outcomes, rematch and room closure. Check WebRTC and relay behavior. A duel has two human seats. A party has two to six, plus optional bots. Verify a mixed direct and relay party, guest departure, host exit, rematch, shared standings and individual saves. Reload one guest mid-match. Confirm the same tab can return within 20 seconds, the guest keeps their score and a fresh copy of the invitation cannot take that seat. Verify the timer runs out and a bot takes over if the guest stays away.
- Host a room without opting in and check for zero permission prompts. With **Notify me** on, leave the tab, ready the last guest, then come back. Check that the title resets, a stale notice is withdrawn if the map changes and a later match requires a fresh opt-in.
- Run Classic through an Edge tag, then Marathon from Firefly through Crown. Reload at a late stage in a party, check that a guest’s solo mode survives, then restart at zero. Try Refill on a full and a partial item and Slipstream on a sprint.
- Check the shield on a respawn, on early cancellation and in Night Line’s wet reflections. Mute interface cues and try reduced motion. One-on-one duels use round starts without this shield.
- Finish both Daily Circuit lengths on one map, then reopen the record in Recent matches. Download cards with and without a callsign. Check a target link on a second profile and enter the same target by hand offline. Confirm that a slower win and an older tab both preserve the best time. Switching lengths should restore the correct target, record and completion marks. Double-check a copy of an old ten-record save before shipping and refresh older browser tabs after an update.
- Move a player file from the browser to the offline game. Verify the outfit, letters, match history and times after a reload. Check the destination slot, hardware settings and ability to cancel without touching a save.
- Check an existing local slot, a new player and an online profile separately. Confirm a finished match survives a preview restart and a fresh sign-in. Sign out and check that the local player still has their own scores. On a test server, verify an existing passkey, add a second one with another provider and sign in on a fresh client. Keep only the newer key and confirm the other session can no longer save.
- Set the start screen to Story, reload, then enter both the journal and Quick match. Check a second profile and `?story` as a one-off bookmark. Try a short hover, an interrupted load and reduced motion. The title, wardrobe and train share one renderer.
- Start **Story** with a fresh profile. Finish a delivery and reopen the journal after reload. Try a restored visit, a replay and a normal match on the same map. Check the change in color, outfit, dialogue, hints, pause, photo mode and both cameras. Confirm that the last train ride preserves the first wish and the postcard stays local.
- Play Sky Mail from a blank save with Pip and with two couriers on the hosted version. Try each route, play the six notes, leave from either seat and check the handoff to Pip. Confirm the pin persists after reload without changing the six main deliveries, letters or hats.
- Record browser, device, resolution, graphics preset and frame-time percentiles. Listen on headphones for movement, stereo direction, cue timing and clipping. Log any untested devices or paths. A prior short desktop sample showed 60 FPS at 1000 × 590. Physical mobile performance and production concurrency remain unverified. The local 250-room test simulates 500 seats and 10,000 updates. It cannot establish million-user capacity.
- The prior blind still comparison scored Crossfall 8.4 outdoors and 8.3 indoors against 7.7 and 7.4. Those scores predate the latest lighting, trees and crates. The 9.9 goal is paused and unmet. If the owner resumes it, use independent blind comparisons with consistent framing and criteria. Rate motion and sound separately from stills.

## Deliver your changes

Run both test commands again. Fix regressions, refresh affected screenshots and update GUIDE.md for changed behavior. Run `npm run package:offline` to refresh `play/Crossfall.html`. Keep the README in launch-announcement style. Commit a focused change and report the branch, commit, before/after evidence, test results, outstanding risks and next recommendation.

The standalone HTML supports offline solo play with local profiles. Hosted room links and passkeys require the same-origin `/duel` and `/player` handlers respectively and a D1 database bound as `DB`. Apply the numbered migrations in order. Keep all preview databases private. The build produces `dist/server/index.js`, `dist/index.html` and migrations under `dist/drizzle/`. GitHub pushes and live deployments are separate. Use the owner’s authorized publishing workflow for deploys. Keep credentials, local hosting metadata, room tokens and private invites out of Git.
