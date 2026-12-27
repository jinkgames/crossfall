# Crossfall verification

## Automated checks

[CI](.github/workflows/checks.yml) runs these checks on Ubuntu and Windows with Node 24 after `npm ci`.

| Command | What to check |
| --- | --- |
| `npm run package:offline` | Build the game and copy the standalone page to `play/Crossfall.html`. |
| `npm test` | Build again, validate the server artifact and run the room, profile, gameplay, connection and rendering suites. CI compares the new `dist/index.html` byte for byte with the offline copy. |
| `npm run test:rooms` | Exercise 250 isolated rooms and 500 simulated seats in memory. Measure hosted capacity separately. |

The [download links](README.md) use the files in `play/`. The [Jink hub](https://github.com/jinkgames/jink/blob/main/DEPLOY.md) routes hosted play to the Crossfall server. Keep the download paths working until replacement assets are published and the links have been checked.

## Manual checks

These checks remain open until someone records a result for the build under review. Use the [handoff scenarios](ASTRA_HANDOFF.md#acceptance-checks) for detailed steps. Record the commit, OS, device, browser or app version, result and evidence in the PR.

| Status | Setup | Pass criteria |
| --- | --- | --- |
| Open | Windows x64 and Apple silicon downloads | Install and launch in the foreground. Check focus, pointer lock, pause and resume. Finish a chapter and a match. Quit and reopen with progress intact. |
| Open | Physical phones and a touch-capable PC | Play Rosewater in both orientations. Check touch, mouse and manual override. Compare fullscreen in Safari and Chrome. Install the PWA and reopen offline. |
| Open | Physical gamepad | Navigate from the title, adjust both sliders and use triggers in Story and a match. Disconnect while moving. Keyboard control resumes without stuck inputs. |
| Open | High-refresh display and mobile hardware | Compare frame times across presets and refresh rates. Record resolution and frame-time percentiles. Check movement, directional audio and foot contacts on headphones. |
| Open | Two devices on separate networks | Exchange direct codes in the offline browser game and desktop apps. Retry interrupted joins. Retest Mac peer discovery on separate machines. Check Rosewater movement, scoring and exit on both screens. |
| Open | Hosted duel and mixed direct and relay party | Check 500% health, rematch and saves. Rejoin within 20 seconds and keep the score. Repeat after timeout and confirm bot takeover. Check host exit. |
| Open | Background lobby with OS notifications | With consent, opt in and ready the last guest. Check one alert, cancellation on map change and focus return. |
| Open | Test profiles and physical passkeys | Add a second provider, sign in on a fresh device, recover access and retire the old key. Check session expiry and local saves after sign-out. |
| Open | Hosted load test | Agree on traffic targets and an authorized environment before testing. Record concurrency, latency percentiles and failures. |

Distribution signing, Steam support, public matchmaking and host migration are separate product work.
