# Crossfall player guide

[Open Crossfall](https://crossfall-spillway.parsakhaz.chatgpt.site) in a WebGL 2 browser. The standalone Crossfall.html file also works offline for solo play. It contains all scripts, fonts, generated audio and art.

## Play a friend

1. Open the web game and select **Play a friend**. Set your callsign, choose an arena, and select **Create room**.
2. Use **Copy link** to send the room link privately to one friend. Keep your tab open. The main game URL alone opens the menu.
3. Your friend opens the invite, selects **Join duel** and then **Ready up**. Choose **Start duel** to begin the countdown.
4. Each player has one life and identical starting equipment. Higher health wins when the clock runs out. Equal health draws. First to four rounds wins. Both players can opt into a rematch. Pausing stops the match for both players. Leaving closes the room.

Keep the match in the foreground. Rooms expire after an hour. If disconnected, create a fresh room. Play only with people you trust. A direct WebRTC connection can expose your IP address to the other player. The game uses Cloudflare STUN to establish the connection. The room service stores connection details and the latest game state for each seat, removing closed rooms on leave and clearing expired records on the next room creation. The host resolves scores. This mode is for casual games among friends.

**Direct** in the HUD means the browsers are exchanging updates directly. **Relay** means updates travel through the game service and may have more delay. On the standalone file, choose **Play a friend** and use **Host duel** on one device and **Join with code** on the other. Send the initial code privately, paste the reply back into the host window and select **Connect**. Code mode only works if the browsers can reach each other directly.

## Listen in stereo

In **Settings → Sound**, try **Test sound** with headphones. A dull footstep plays to the left, a metallic step to the right, and a two-note chime in the center. Master volume scales everything. Ambience adjusts wind, water and machinery. UI and cues adjusts the menus, hit confirmations, countdowns and round results. The speaker on the main menu mutes the entire game.

## Adjust the view

Select **Pause → Field of view** during play to see the scene as you adjust it. Drag the slider, use the minus and plus buttons, or press **[** and **]** on a keyboard. **Resume** returns to the match. The same control sits at the top of **Settings**. The two angle readings show how much of the world fits across and down your screen at rest.

**Auto** starts at 76° vertically on wide screens and widens to as much as 88° on narrow screens. A manual choice from 53° to 110° holds the vertical angle steady when you resize the window. Each browser saves its own settings where local storage is available. Previous saves at the old 67° default start on Auto. Other custom values carry forward.

## Play

Choose **Play now** for 5v5 elimination against bots. Each round lasts up to 90 seconds. The first team to four wins takes the match. Your purchases last for the match. A tied survivor count at timeout draws the round. Choose **Match setup** to change the arena, skill level, and squad size. **Free roam** opens either arena without a clock or opponents.

- Use WASD to move, Shift to sprint, C to crouch, and Space to jump. Move forward against the yellow ladders at the outer service buildings to climb. A small jump window after stepping off a ledge lets you carry momentum.
- Aim with the mouse, use left click to fire and hold right click to zoom. Use R to reload, E at base to refill, Z for binoculars, and 1 through 3 for equipment. B opens supply. New equipment requires the first ten seconds at base. Field upgrades are available through the round. Shopping pauses the offline simulation.
- Tab shows scores. F requests fullscreen in supporting browsers. Press P or Esc to pause. If pointer capture is blocked in an embedded view, open the play link directly in your browser.
- On touch screens, push the stick forward fully to sprint. Drag the view or fire button to look around. The small crosshair toggles aim. Tap the current equipment name to cycle. Landscape works best.
- Settings include look sensitivity and aim multiplier as percentages, vertical field of view in degrees, view motion, render quality and an optional frame counter. Adaptive changes internal resolution with frame time. Fast uses a lower fixed scale. Detail gives the clearest edges. Depending on your device, Adaptive can go lower than Fast. Settings, kills and wins are stored in the local browser.

## Build

Install dependencies with `npm ci`. Run `npm test` to check the build, simulate both arenas and exercise the room service. Run `npm run build` to bundle the HTML and the room service in dist/. With Node 22.13 or newer, run `node preview.mjs` and open http://127.0.0.1:8731 in two browser tabs for a local test. The preview uses an in-memory SQLite database. Hosting room links requires the Worker and a D1 database bound as DB with the included migration. The reusable game source uses Three.js. Original geometry, textures and audio are generated by the modules here. The included HTML contains the Three.js and font licenses. No commercial game files or extracted video frames are included.

## Reference notes

This is an independent game with two original arenas, local AI and invite-only duels. It has no online matchmaking. Movement and handling are tuned approximations. First to four, difficulty presets, early spawn grace, purchase prices and touch aim assist are Crossfall design choices.

- [2011 match](https://www.youtube.com/watch?v=PJOFfvpcL-0&t=265s) shows the transition to a team win with separate rewards for surviving and winning. [2011 review screenshot](https://www.swiftworld.net/wp-content/uploads/2011/03/BeGone-Browser-FPS-gameplay.jpg) shows the outdoor lighting and foliage.
- [2013 match](https://www.youtube.com/watch?v=PJrz5fDf0_U&t=255s) shows the change in view while sprinting. During one 30-step sample at about 4m16s, stamina dropped from 43 to 26 while the clock advanced one second. Crossfall uses a drain of 17 units per second. Video compression, duplicated frames, camera angle and unknown world scale limit precision. The chosen walk and sprint rates are 4.02 and 6.45 scene units per second. These are estimates. Mouse DPI and physical input distance cannot be recovered from screen recordings.
- [Controls guide](https://begone.fandom.com/wiki/Controls) and [community tips](https://begone.fandom.com/wiki/Tips) describe stamina, keyboard defaults, and restrictions on buying. The ten-second base window follows the guide. Other versions show a different countdown.
- [Warehouse tutorial](https://www.youtube.com/watch?v=zs9Pt-qvr5w&t=240s) discusses the shop and upgrades. [The same tutorial at 9m12s](https://www.youtube.com/watch?v=zs9Pt-qvr5w&t=552s) describes leaving a ledge before pressing jump. Crossfall gives 115 ms of grace. [TimberTown tutorial](https://www.youtube.com/watch?v=dZyo5z0lGug&t=53s) shows climbing and elevated traversal.
- Additional visual samples came from [osswaldy's tutorial](https://www.youtube.com/watch?v=wghdR6jkPaU) and [a beginner video](https://www.youtube.com/watch?v=_9F4UaazeVE&t=232s). Reference playback was muted. Crossfall audio is original Web Audio synthesis.

## Cover art

The title illustration was generated using the built-in image generation tool and saved as cover.jpg. The game draws all 3D content separately. The final image prompt follows.

> Original cinematic key art for a premium old-school tactical FPS, ultra wide 16:9 2048x1152 horizontal full bleed cover artwork, no type or UI at all. Striking painterly photorealistic digital illustration with gritty printed fine film grain textures, sharp inky shapes, energetic dry brush edge details, high contrast, art-directed. On RIGHT half only, a single imposing anonymous athletic adult tactical operator shown close from waist up in three-quarter profile facing to LEFT, dramatic silhouette, slightly hunched, wearing worn dark charcoal combat helmet with headset, dark cloth face mask and big reflective smoky amber ballistic goggles glowing orange, tactical vest with pouches, black gloves, vivid burnt orange strip of fabric tied on upper arm. Holding dark fictional carbine diagonally across chest down towards lower left edge. Center his head at x=73%, y=31%, helmet fully visible. Dramatic bright warm rim light, exquisite texture and sharp gear details. Behind him luminous pale cream sunlit smoke and dusty desaturated cyan sky, silhouetted industrial hydro dam concrete brutalist buildings, power pylons, wires, tiny birds and mountains at middle distance, streaks of burnt orange paint and a few orange embers blowing in the air. Entire left third is quiet negative space of deep dark cool petrol blue shadows and atmospheric smoky haze, abstract distant industrial silhouettes fading into near black at left and bottom. Color grade steel blue teal and orange, moody, iconic, epic, handcrafted. No letters, no writing, no logos, no borders, no watermarks, no existing characters.
