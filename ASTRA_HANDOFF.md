# Astra handoff for Crossfall

You are taking over [parsakhaz/crossfall](https://github.com/parsakhaz/crossfall), a private repository. Work from the current `main` branch. This prompt and the repository are the full handoff. The [public game](https://crossfall-spillway.parsakhaz.chatgpt.site/) is a reference. Development and testing work locally without hosting credentials.

## Your assignment

Continue improving an original browser FPS that captures the immediacy and atmosphere of classic Nplay BeGone. Keep Crossfall’s own maps, art, sound and identity. Prioritize how it feels to move, look and listen in first person. Aim for believable lighting and reflections, smooth character motion, responsive controls and high frame rates on desktop and mobile. Preserve the short path from opening a link to playing with a friend.

Start with one measured improvement. Record the baseline, build the change, play it and compare the result. The strongest next candidate is character motion. Record a start, stop, strafe, stair ascent, jump and landing in both views at a fixed FOV. Check planted feet for sliding, camera motion for abrupt changes and teammate silhouettes for stiffness. Improve the most visible defect without changing collision or input timing unintentionally. If a reproducible blocker appears, fix it first.

## Start from a clean checkout

Use Node.js 22.13 or newer, npm and a hardware-accelerated WebGL 2 browser. Run these commands from the repository root.

```sh
git rev-parse HEAD
npm ci
npm test
npm run test:rooms
npm run preview
```

Open http://localhost:8731 in two tabs. The preview saves to SQLite on disk. Use localhost for passkeys. See [the build notes](GUIDE.md#build) for the data path. Rebuild with `npm run build` and reload after client edits. Restart the preview after server edits. Read [README.md](README.md) for the release overview and [GUIDE.md](GUIDE.md) for controls, movement measurements, design assumptions, references and build commands.

## Where to work

| Concern | Files |
| --- | --- |
| Optional macOS and Windows builds | `desktop/`, [desktop instructions](GUIDE.md#desktop-app) |
| Game loop, input, camera, bots, HUD, Supply and match state | `game.js`, `gamepad.js`, `shell.html` |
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
| Parties, seating and match snapshots | `party.js`, `party-rules.js`, `party-state.js`, `return.js`, `friends.js`, `scripts/party.mjs` |
| Friend duels and shared connections | `link.js`, `worker.js`, `drizzle/0000_duels.sql`, `preview.mjs`, `scripts/db.mjs` |
| Bundling and verification | `build.mjs`, `package.json`, `scripts/*.mjs` |

C++17 compiled to WebAssembly schedules GPU passes, supplies GLSL and computes visibility fields. Three.js submits geometry through WebGL 2. The normal build embeds the committed `scripts/renderer.wasm`. It does **not** recompile C++. After C++ edits use the Zig 0.14.1 command in GUIDE.md, commit both files and test shader compilation in a real browser. The Node renderer tests check the scheduling and meshes only. Keep the direct rendering fallback and reduced-motion behavior. The newest desktop light pass uses scene depth and the sun shadow map. Check close-object edges and the transition between sun and shadow.

## Acceptance checks

- Play every arena. Use Alder Mill for foliage, Foundry for skylight shadows, Night Line for rain and reflections, Sunport for water and directional surf, and Spillway for outdoor sightlines. Also check water and shade in Saffron, the orrery in Vesper, steam in Caldera, the glasshouse in Orchard and the model railway in Annex. Compare the gameplay captures in `screens/` at the same camera angle, resolution and settings. Use gameplay with HUD for comparisons. Photo mode in Free roam is for scenery inspection.
- Preserve 3v3, 5v5 and 6v6 with bots, 100/200/500% health, adjustable FOV, right-click or Q toggle and Hold zoom, touch controls, camera switching and the 30 Supply entries. Verify keyboard, pointer lock, pause, resume and touch layouts in both orientations.
- Start Quick Match immediately and again after a second in the menu. Switch Daily Circuit stops before starting. Pause to confirm the course, return home and check that Quick Match still opens the saved arena. With the sky held back or the graphics context restored, the reflection should acquire a single complete mip chain after the last cube face renders.
- For a desktop change, launch the packaged app. Play a chapter and a match, quit to desktop, reopen and check the profile. Verify a fine pointer on a touch-capable PC, a touch-first screen and the manual input override.
- Try the controller alone from the title screen. Visit **Settings → Controller**, adjust both sliders, use the triggers in a match and in Story, and disconnect while moving. Verify that a held input never fires after a menu closes. Check browser audio activation and keyboard fallback without a gamepad.
- Create a room at 500% HP, join through its invite, ready up and start. Confirm synchronized health, movement, pause, outcomes, rematch and room closure. Check WebRTC and relay behavior. A duel has two human seats. A party has two to six, plus optional bots. Verify a mixed direct and relay party, guest departure, host exit, rematch, shared standings and individual saves. Reload one guest mid-match. Confirm the same tab can return within 20 seconds, the guest keeps their score and a fresh copy of the invitation cannot take that seat. Verify the timer runs out and a bot takes over if the guest stays away.
- Finish a Daily Circuit run, then reopen the record in Recent matches. Download cards with and without a callsign. Check a target link on a second profile and enter the same target by hand offline. Confirm that a slower win and an older tab both preserve the best time.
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
