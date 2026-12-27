# Crossfall player guide

Use a WebGL 2 browser. [Run this build locally](README.md#run-locally) for the full game or [download the standalone game](play/Crossfall.html) for offline solo play. It contains all scripts, fonts, generated audio and art. The [original release](https://crossfall-spillway.parsakhaz.chatgpt.site) has a smaller lineup.

## The Lost Hours

Select **Story** on the home screen. It shows your current chapter once you’ve started. Open the first letter, choose a wish and press **Begin the story**. You can play all six chapters offline. There’s no combat or time limit on the deliveries.

Want to come back to Morrow every time? Select **Settings → Start screen → Story**. Your outfit appears on the balcony, and the first button opens your journal. **Quick match** stays one tap away. Choose **Match** to put **Play now** first again.

In a browser, append `?story` to the game address for a Story bookmark. It opens that view without changing your saved preference. On the regular title screen you can preview the balcony by hovering over **Story** or focusing it with the controller.

Tap Pip, press **Q** or select the bird with your controller. Try three beats about half a second apart. Reduced motion keeps the image still while the bells play.

- **Dress up** opens the fitting room. Drag your courier to see the back of a coat, try **Surprise me** or pick each detail yourself. Your scarf shares its color with your player badge. A new hat arrives with each reply.
- **Journey** keeps your place. Each of the four diamonds is a checkpoint. Finish a task before you leave to keep that diamond. A partly finished group of objects resets when you return. Select **Pause → Return to story** to change clothes, reread a reply or revisit a place.
- **Letters** keeps the original wish and any blue envelopes you find. After a delivery, choose the corresponding letter for a clue and **Find letter**. A blue marker appears close to the hiding place. Use **Visit** on a finished chapter to explore it in color, or **Replay** to do the delivery again. Replaying keeps your progress.

| Action | Keyboard and mouse | Touch | Controller |
| --- | --- | --- | --- |
| Walk and look | WASD, mouse or arrow keys to look | Left stick, drag on the right | Left and right sticks |
| Call Pip for a hint | Q or right click | Diamond | LT |
| Use the lantern or interact | E or left click | Star | RT or X |
| Switch between first and third person | V | Camera | Click right stick |
| Take a photo | H | Pause, then photo mode | Y |

On a controller, the bells, clock rings and flight paths use **LB, X and RB** from left to right. The lighthouse has four mirrors, so use **LB, X, Y and RB**. You can also highlight a choice with the D-pad and press A.

Look for the gold diamond. Walk up to it and turn to face it. Hold the lantern on a lily or tap it several times. At the bells, try **Listen again**. The **Hint** buttons also help at the lighthouse and observatory. On Pip’s flight, use the numbered keys, left and right arrows or tap a lane. **Wait for me** lets you steer at your own pace. The system’s reduced motion setting enables that assistance automatically and turns the train ride into still scenes.

The wish in your first letter changes what you see outside the train. After the last stop, select **Write my own…** to add a short line, then **Save postcard** for a PNG. The line stays in this card and isn’t part of your online save. **New wish** lets you see another ending without replacing your first wish.

Local and signed-in profiles each keep their own journey, wardrobe and blue letters. For the soundtrack use **Settings → Sound → Story music**. Story progress is separate from match records.

### Sky Mail

Open **Story → Sky Mail** or add `?sky` to the game address. You can open this letter at any point in the six chapters. Pick **High notes** to walk through Mill Court or **Low notes** to take the East Canal. Each route has three shells. Select **Play with Pip** and he’ll take the other part.

For two players, open the hosted browser game and select **Invite a friend → Create invite**. Send the private link to one friend. They choose **Join Sky Mail → Ready up**, then you choose **Open the letter**. Both couriers bring their own outfit. The browser shares your callsign and appearance with the other player. Use an invitation with someone you trust and see [Connections and privacy](#connections-and-privacy). An invite created on localhost works on the same computer. In the desktop and standalone editions, Pip sings the other part.

1. Each courier opens the envelope with the lantern. Gather the three notes on your route. Call Pip if you lose the way.
2. Meet at the bells by the far fountain. The high voice goes first. Use the lantern at your own bell when **Your note** appears. The turn display and the gold and blue lights work with the sound off.
3. Shine both lights on the calf. Read the return letter and look for the enamel pin on your satchel.

There’s no countdown. If a friend leaves, Pip takes their part. **Pause → Leave duet & finish with Pip** also lets both players carry on separately. Leaving for the journal before the reunion restarts this short delivery next time. The pin belongs to your profile and travels in a player file. The main journey, hidden letters and ending stay as you left them.

## Your profile

Select your callsign on the home screen. Pick an insignia and color, then select **Save changes**. The same patch appears on your glove and pack. **Recent matches** shows the last eight completed games, your place or team score, and your eliminations and deaths. Select a result to make a [match card](#match-cards). Circuit personal bests stay on the profile even after those games leave this list.

- **Play locally.** You can start playing straight away. Open **Profiles & saves** to switch among three slots or to name a new player. Existing players keep their original save in the first slot. Each slot has its own controls, match setup, appearance, results and lifetime totals. A local slot is visible to anyone using the same browser profile.
- **Keep a copy online.** On a server running this build, open **Profiles & saves → Create passkey**. The first save copies your active local player. Your original local slot stays separate. On another device open the **same site** and select **Sign in** with that passkey. Callsigns can repeat and can change.
- **Check the save label.** Wait for **Synced** before closing the tab or leaving a shared computer. A disconnected tab retries when it comes back online. A pending change can survive a reload of the same tab. With an expired session, select **Account & saves → Sign in to save**. Display, audio, touch mode and controller calibration stay on this device.
- **Leave a shared computer.** Select **Account & saves → Sign out**. A sign-in applies across tabs in the same browser. **Delete online profile** requires a passkey again and deletes the server save, its registered keys and its sessions. Remove saved passkeys separately from your device. Both actions keep local profiles.

The offline file has local slots only. Clearing browser data can erase local progress. Browsers keep local saves separate for different addresses, including `127.0.0.1` and `localhost`.

### Move a player between devices

1. Select your callsign, then **Profiles & saves → Save to file**. A signed-in player can use **Account & saves → Save to file**. Keep the JSON file somewhere private. It includes your callsign, outfit, story progress, Circuit times, recent results and play preferences. It cannot sign anyone in.
2. On the other device, open the game with a local profile. Pick **Profiles & saves → Load file**. Choose the JSON, then check the name, insignia, wins, deliveries, letters and destination slot before you load it. Your graphics, audio and controller calibration stay as they were.
3. Start playing. This is an independent copy. Moving it back takes another transfer. To use a passkey with that copy, create a new online profile from the local slot. Loading a file never changes an existing online save.

A new player can use the untouched starting slot. Otherwise Crossfall offers the first empty slot. If all three are occupied, it offers to replace only the selected local player. Back them up first, or cancel and choose another slot. If another tab changes a slot, save your current progress to a file before reloading that slot.

### Keep access to your profile

Open **Account & saves → Manage passkeys** while signed in. Crossfall accepts up to two passkeys per profile. Add the second while you still have the first. There’s no email reset if you lose access to both.

- **Add a backup** asks for your existing passkey first. After you verify it, choose **Save backup** and select a different password manager or security key. You have three minutes to finish. You can go back without changing your existing passkey.
- **Sign out elsewhere** ends your other sessions. Both passkeys still work. If another device has a game open, the next save or account check will ask that player to sign in again. This cannot clear data already stored on another device.
- **Keep just one passkey** opens a confirmation. Use the passkey you want to **keep**. Crossfall stops accepting the other key and ends all other sessions. Synced copies of the key you kept can still sign in. To remove a passkey from a device, use that device’s password manager.

## Daily Circuit

Select the stopwatch on the home screen. Every day at midnight UTC, the orange marker moves to another arena. All ten stops stay open. Each has its own fixed bot count, difficulty and starting health. Your usual Match setup stays intact.

Choose **Classic · 10** to finish with Edge or **Marathon · 20** to finish with Crown. Beat the bots through every stage. Each course has separate records. The stopwatch opens the course from your most recent Circuit result in Recent matches, or Classic if you have none. The clock measures active play, including respawns. Pauses stop it. The fastest win on each stop becomes your personal best. A blue underline marks each win. The bots play each match live, so different runs can unfold differently.

- To chase a friend's score, open their challenge link or choose the same course and stop, then enter a **Time to beat**. Both `1:05.30` and `65.3` mean 65.30 seconds. Leave the field empty to race your own best.
- **Copy link** includes the course and stop. **Copy time link** adds the target, using your best time if you left the field empty. Anybody with access to the same site can try it. A localhost link works only on that machine. For the standalone file, send a card and enter the target by hand.
- After a win, **Send your ghost** copies a link that carries your time and the path you ran. Your friend sees a faint runner take your route through the same course. It can’t be hit or heard, and it doesn’t block anyone. When they win, **Reply with your ghost** sends their run back to you. The link holds only the course, time and path.
- Use **Retry course** for another run or **All stops** to change arenas. A slower win keeps your faster time. When signed-in devices save different wins, the faster one on each stop survives.

After your first win, select **Card** beside the course selector. Each win lights up a stop. Clear all ten stops on one course to earn a gold card with the sum of your best times. Records stay on your profile after the match leaves Recent matches. You can improve a single stop without replaying the others.

## Match cards

Select **Match card** after a game or open your profile and pick a result in **Recent matches**. **Save PNG** downloads a 1440 × 900 ticket with your current insignia, the arena, your result and the match date in UTC. Select **Add name** to include your current callsign. Each new card starts with it hidden. Room codes and other players’ names stay out of the image. On browsers that support file sharing, **Share** opens the device share sheet with the PNG alone. **Save PNG** works on Circuit cards too.

On a winning Circuit card, **Copy time link** uses that specific finish time. After a loss, **Copy course link** shares the settings alone. These are friendly challenges with player-supplied times.

## Host a party

1. Set squad size and bot difficulty in **Match setup**. Select **Play with friends**. Your party opens at once. Select **Match rules** to pick an arena, health, game mode and how to fill the seats.
2. Your lobby shows a 4-digit room code. Friends on the same server choose **Join with room code** and type it, or open the short link from **Copy link**. Copy the link for up to five friends. They can play as guests. The link first tells them that you may learn their IP address. Nothing connects until they select **Join party**. In your lobby they check the rules and choose **Ready up**. A localhost link works only on the host machine. At home, use the network address that `npm start` prints. For play over the internet you need a reachable site running this build.
3. Select **Start match**. The party locks until the match ends. Pausing stops play for everyone. If a guest leaves mid-match a bot takes their place for the rest of the match. Leaving as host closes the room.
4. Select **Back to party** at the end. The host can rotate arenas with **Next map**. Guests ready up again, then the host selects **Rematch**. If the map or rules change just as you confirm, check them and select **Ready up** again. Your own solo setup stays intact.

In **Elimination**, **Co-op** puts all friends on the same team against bots and expands the team size if necessary. **Rivals** alternates friends between teams and fills the empty seats with bots. **Friends only** splits friends between two teams, so invite an even number of players including the host for equal sides. Everyone starts with the same equipment.

In **Gun Game**, pick **Fill with bots** to race with up to 12 players or **Friends only** for a smaller field. Choose **Classic** for 10 stages or **Marathon** for 20. The first player to clear the final stage wins.

**Accidental refresh** — In a running party match, select **Return to match** in the same tab within 20 seconds. The group sees your name and a countdown while the match waits. You return at the host’s last confirmed position with the same score. The game can play over the relay while it restores the direct link.

The host needs to stay connected. This works when the browser can save a handoff in temporary tab storage as the game exits. Use the same profile. Opening the invite in a new tab won’t reclaim a seat. Leaving deliberately frees it immediately. If the window runs out, a bot takes over. A crash or an abrupt network loss can prevent recovery.

Each guest connects to the host separately. **Mixed** on the host’s HUD means some friends are direct and some are on the relay. Select **Manage** in the lobby or **Party members** while paused to see each connection or release a seat. Share the link only with people you trust. A removed guest can use it again once the lobby opens.

## Play a friend

1. Open the web game and select **Play with friends → Match rules → Duel · 1v1**. Choose an arena, **Elimination** or **Gun Game**, and starting health. Set your callsign and select **Create duel**.
2. Use **Copy link** to send the room link privately to one friend. Keep your tab open. The main game URL alone opens the menu.
3. Your friend opens the invite, selects **Join duel**, checks the host’s rules and selects **Ready up**. Choose **Start duel** to begin the countdown.
4. In **Elimination**, both players start each round with the same equipment and one life. Higher health wins at timeout. Equal health draws. First to four rounds wins. In **Gun Game**, the host picks **Classic** (10 stages) or **Marathon** (20). Race to finish the course.
5. Either mode supports a rematch if both players opt in. Pausing stops the match for both players. Leaving closes the room.

### Ready alerts

Hosting a party, duel or Sky Mail duet on a shared server? Select **Notify me** next to **Copy link**. If your browser asks for permission, you decide whether to allow it. Switch tabs or windows and keep Crossfall open. When everyone is ready, the tab title changes and supported browsers show one quiet notification. Select it to return, then start when you’re ready.

If you decline or your browser can’t send notifications, **Tab alert** lets you opt into the title change alone. Some mobile browsers only support the title change. Select the active button again to cancel. Returning to Crossfall or changing the map clears the notice. You can opt in again for the next match. Browser permissions can persist, but the game never signs you up for future alerts. Notices contain no names or invitation links.

## Connections and privacy

Keep the match in the foreground. Hosted rooms expire after an hour. If the host disconnects or a duel closes, create a fresh room. Play only with people you trust. A direct WebRTC connection can expose your IP address to the other player. The game uses Cloudflare STUN to establish the connection. The room service stores connection details and the latest game state for each seat, removing closed rooms on leave and clearing expired records on the next room creation. It also counts wrong room codes by network address, up to 20 a minute, and clears those counts the same way. The host resolves scores. This mode is for casual games among friends.

**Direct** in the HUD means the browsers are exchanging updates directly. **Relay** means updates travel through the game service and may have more delay. On the standalone file, choose **Play with friends** and use **Host duel** on one device and **Join with code** on the other. Send the initial code privately, paste the reply back into the host window and select **Connect**. Code mode only works if the browsers can reach each other directly.

**Check the label.** Both players should see the same arena and six characters. Exchange the complete text using **Copy code** each way. The label alone won’t connect you. If you see **Earlier version**, one download predates the labels. Use the most recent reply.

**If the reply belongs to another duel**, keep the host window open. Send its current code and paste the new reply over the old one. For a connection failure, **New direct duel** on the download starts a fresh exchange. A hosted game offers **Use a hosted room** so you can create a private link and use the relay.

## Listen in stereo

In **Settings → Sound**, try **Test sound** with headphones. A dull footstep plays to the left, a metallic step to the right, and a two-note chime in the center. Master volume scales everything. Ambience adjusts wind, water, machinery, forest birds, rain, distant thunder and gulls. UI and cues adjusts the menus, hit confirmations, countdowns and round results. The speaker on the main menu mutes the entire game. Only the active arena plays background loops. Pausing, muting or turning Ambience to zero fades them out and stops them. With Ambience at zero, footsteps and other players are still audible.

[Listen to 20 seconds of Free roam](play/Crossfall-stereo.wav). You’ll hear footsteps through Alder Mill, a train passing from right to left in Night Line and the surf as you turn at Sunport’s sea wall. The three gameplay recordings are crossfaded at a shared listening level.

At Alder Mill, listen for wrens in the trees and the change from soft grass to grit as you cross the trail. On Night Line, follow the train in stereo as it crosses the station. Its headlights sweep the wet road, and each pair of wheels sets the rhythm over the rail joints. The rain softens under the bridge. At Sunport, turn as you approach the sea wall to hear the surf shift between your ears. The red bell buoy by each seawall moves with the waves. Turn while it rings and the note stays with the buoy. When stamina runs low, you can hear your breathing. A wall between you and another player mutes the high frequencies of their footsteps.

## Arena guide

| Arena | Routes and landmarks | Sound |
| --- | --- | --- |
| Rosewater | Cross the shallow pool between the two pearl fountains or take the covered galleries. Free roam starts at the waterline. | Echoing footsteps on stone, splashes and two springs |
| Saffron | Take either staircase to the aqueduct or follow the market at street level. | Fountains, a paddle wheel and doves |
| Vesper | Four staircases lead to two raised galleries. The brass orrery marks the center. | Clockwork, chimes, crickets and an owl |
| Caldera | Four staircases lead to three bridges. Try the lower crossing beneath the turbine. | Steam, turbine blades and a winch |
| Orchard | Cross beneath the glasshouse clock or climb to the freight cars on either side. | Moving baskets, birds and leaves |
| Annex | Follow the letter racks to the balconies around the globe. | Model railway, scanners and lifts |
| Alder Mill | The covered bridge crosses a forest path between two stacks of logs. | Grass, grit, birds and wood |
| Night Line | Find the platform stairs on opposite sides of the pedestrian bridge. A train passes overhead. | Passing trains, rain, distant thunder and splashes |
| Sunport | The market arches overlook the central square. The stairs by the water lead up to the terraces. | Surf and gulls |
| Spillway | Container lanes lead to a raised crossing at the dam. | Wind and running water |
| Foundry | The side galleries and central stairs sit beneath an open roof. | Machinery and longer echoes |

Alder Mill is the default for new players. Saved arena choices carry over. In duels and parties, the host picks the map. At the end of a bot match, select **Next map** to rotate arenas. The results strip shows each round’s outcome and duration in seconds.

## Play with a controller

Connect a gamepad, bring the game to the front and press a button. The first press wakes the menu. If a browser asks for a keyboard or touch gesture for sound, press **Shift** or tap the prompt once. Use a keyboard or touch screen for typing, browser permissions and passkeys.

Xbox, PlayStation and Switch Pro controllers are supported. Many generic USB controllers should work too. Some label or order their buttons differently, so try yours before a match. A, B, X and Y mean the bottom, right, left and top face buttons. Open **Controls → Controller** for the current bindings.

| Action | Gamepad |
| --- | --- |
| Move through a menu, choose, go back | Left stick or D-pad, A, B |
| Read a long letter or settings list | Right stick |
| Walk, look, sprint until you stop | Left stick, right stick, click left stick |
| Jump, crouch, change camera | A, hold B, click right stick |
| Pause or resume | Menu |
| In a match, fire and zoom | RT, hold LT |
| Switch equipment or spectate | LB and RB |
| Reload, switch to the last item, check standings | X, Y, hold View |
| Supply, utility, resupply, binoculars | D-pad up, left, right, hold down |
| Photo mode in Free roam or Story | Y, then pause for **Save photo** |

Open **Settings → Controller** to try the sticks. The white ring shows what the controller sends. The orange dot shows what the game uses. If your view moves at rest, increase the dead zone. Adjust turn speed or invert vertical look here. Use the D-pad while testing. These choices stay on this device.

![Both sticks on the calibration screen with the dead zone set to 16 percent](screens/controller.jpg)

Disconnecting a controller during solo play pauses the game. During a live match you can reconnect or switch to keyboard and mouse without pausing the other players.

## Share one screen

Two to four people can play on one computer, laptop or TV.

1. Connect the controllers and choose **Same screen** on the title screen.
2. Press **A** on each controller to join, or **B** to leave. The keyboard and mouse hold the first seat. Select **×** on that seat if everyone has a controller.
3. Choose **Map** and **Mode**, then **Start match**.

Two players get one half of the screen each. Three or four get a quarter each. In Elimination you share a team against bots. In Gun Game everyone plays for themselves. The pause button on any controller pauses the match for everyone. The supply counter and utilities are off on a shared screen, so everyone keeps the starting loadout.

A shared screen leaves out mirror reflections in water and wet floors, which keeps the picture smooth.

### Use a phone as a controller

Open **Same screen** and scan the QR code with the phone's camera. Tap **Join** and the phone takes the next free seat. There is nothing to install and no account.

- Move with the left side of the phone. Drag on the right side to look.
- With **Motion on**, turn the phone to aim. Tap **Center** to make the way you hold it now the middle. Tap **Motion** to switch it off.
- Hold the phone sideways for the most room.
- If the phone reloads or loses its connection during a match, open the same page again to get your seat back.

The number in the corner is the delay in milliseconds. It is lowest when the phone and the big screen are on the same Wi-Fi. Android phones that support it vibrate when you fire or get hit. The phone's screen also flashes when you get hit, which is the only signal on an iPhone.

The QR code needs a game server: the online game, or `npm start` on your own computer. With `npm start`, open the game at the network address it prints, so the phone can reach it. Browsers allow motion only on `https` addresses, so turning the phone to aim is for the online game and not a plain home address. Dragging works in both.

## Adjust the view

Press **V** or tap the camera button to switch between first person and a shoulder view. The camera pulls forward as you approach a wall. Zooming or getting too close to the floor or a wall returns you to first person so you can see the crosshair. Moving clear restores the shoulder view. Turn down **View motion** to reduce head movement. The browser’s reduced-motion preference also quiets the camera and environmental animation.

Try a sideways run, a crouch and a jump in Foundry. Look down to follow your boots on the stairs. Photo mode keeps your gear out of the frame. Footsteps alternate with the supporting leg, with a shorter stride on stairs. The view and hands settle at slightly different times after a landing. These movements follow the distance you travel, so walking into a wall stops the footfalls.

Select **Pause → Field of view** during play to see the scene as you adjust it. Drag the slider, use the minus and plus buttons, or press **[** and **]** on a keyboard. The scene stays frozen while you frame the shot, even if you rotate the screen or change graphics settings. **Resume** returns to the match. The same control sits at the top of **Settings**. The two angle readings show how much of the world fits across and down your screen at rest.

**Auto** starts at 76° vertically on wide screens and widens to as much as 88° on narrow screens. A manual choice from 53° to 110° holds the vertical angle steady when you resize the window. Each browser saves its own settings where local storage is available. Previous saves at the old 67° default start on Auto. Other custom values carry forward.

## Choose a frame rate

Open **Settings → Frame rate** before a match or while paused. **Display** follows the browser’s refresh callbacks and is the default. **60**, **120** and **240** set targets in frames per second. **Unlimited** removes the game’s cap. Each browser saves its own choice. Extra frames use more power, especially on a laptop or phone.

The **Frame counter** shows how many frames the game renders per second. Your browser and display determine how many you see. Try **Fast** for the highest rate, **Adaptive** to adjust resolution to the selected target, or **Detail** for a fixed rendering scale. Display and Unlimited keep Adaptive’s usual 60 FPS goal for scaling. None of these choices change the match clock or the rate of network updates.

## Play

**Play now** starts your last setup. New players begin with 5v5 **Elimination** against bots. Each round lasts up to 90 seconds. The first team to four wins takes the match. Your purchases last for the match. At timeout the team with more survivors wins. If the counts match, the team with more health left wins. Equal health draws the round. Choose **Match setup** to change the arena, skill level, and squad size. **Free roam** opens any arena without a clock or opponents.

In **Match setup → Bot difficulty**, choose **Rookie**, **Casual**, **Regular**, **Veteran** or **Elite**. Start with Rookie for a slower pace or Regular for the default match. At higher levels opponents react sooner, change direction more often and follow you more closely. Your teammates adjust too, to a lesser extent. Starting health is a separate choice. Crossfall remembers your selection and shows it on pause. Difficulty has no effect on friend duels or Free roam.

If you’re out in team Elimination, you can watch a surviving teammate. Click, scroll or use the left and right arrow keys to switch players. On touchscreens tap the scene or **Next**. The camera button and **V** work while spectating.

### Gun Game

In **Match setup** pick **Gun Game · Classic** or **Gun Game · Marathon**. Choose an arena and a field of 6, 10 or 12 players including yourself. Select **Play now**. Everyone plays for themselves. Each elimination advances you one stage. Crossfall switches your equipment automatically and gives you unlimited reserves. Reload between bursts. There’s no Supply, manual switching or time limit in this mode.

**Classic** has ten stages. Vector 32 → Kestrel → Torrent → Triptych → Helio → Summit → Gemini → Flare → Pulsar → Edge. The first player to land a close-range Edge tag wins, even at 500% health. Look for an orange ring in a rival’s hand and the **EDGE** marker above them when they come into view.

**Marathon** has twenty stages and twenty different guns. Finish with Crown to win. The lit bars on each new item show how much of the current fill remains.

| Stages | Order |
| --- | --- |
| 1–5 | Firefly → Vector 32 → Rivet → Kestrel → Tempest |
| 6–10 | Torrent → Cascade → Triptych → Orbit → Helio |
| 11–15 | Petal → Summit → Comet → Gemini → Chorus |
| 16–20 | Flare → Lumen → Pulsar → Cinder → Crown |

You can open setup with [Marathon](http://127.0.0.1:8731/?gun=20) or [Classic](http://127.0.0.1:8731/?gun=10) already selected on a running local preview. On another host, add `?gun=20` or `?gun=10` to the game URL. To play together use **Play with friends** and send the private invitation.

Against bots, you return after a knockout in under two seconds with your progress intact. The top bar shows your progress beside your leading rival’s. Press **Tab** or tap the scoreboard to see the standings. Fewer deaths break a tie.

**Why did I see a shield?** In solo and party races, players glow blue for up to 1.25 seconds when they return. Attacking ends protection immediately. A shield beside your crosshair and a soft descending chime mean you made contact during protection. Only a regular hit marker confirms damage. Reduced motion keeps the blue outline and removes the moving band.

![A staged Night Line playtest. Two players on the left glow blue. The player on the right has no protection. A small shield appears above and to the right of the crosshair.](screens/shield.jpg)

Playing a friend? Choose **Gun Game** when hosting a room or creating a connection code. Each point advances the winner one stage. Both players restart at full health in a new part of the arena. In Classic they restart closer together once either player reaches Edge. Make sure both players are on a build that supports the selected course. The guest’s solo settings stay intact.

### Free roam

**Photo mode** is available in Free roam. Press **H** or choose **Pause → Photo mode**. Walk and look around as usual. Press **P** or tap the pause icon and choose **Save photo → Download JPEG** to save a picture at your current rendering resolution. The exported image leaves out the interface, touch controls and first-person gear. Use **H** or **Exit photo mode** to return to normal play.

- Use WASD to move, Shift to sprint, C to crouch, and Space to jump. Move forward against the yellow ladders at the outer service buildings to climb. A small jump window after stepping off a ledge lets you carry momentum.
- Aim with the mouse, use left click to fire and right-click or press Q to toggle zoom. Settings → Zoom input also supports Hold. Use R to reload, E at base to refill, Z for binoculars, and 1 through 3 for equipment, X to switch back and 4 to activate a utility. B opens supply. New equipment requires the first ten seconds at base. Field upgrades are available through the round. Shopping pauses the offline simulation.
- Tab shows scores. F requests fullscreen in supporting browsers. Press P or Esc to pause. If your browser temporarily loses its graphics context, Crossfall pauses the match and rebuilds the lighting. Choose Resume when the picture returns. Lift and touch again to move after pausing. If pointer capture is blocked in an embedded view, open the play link directly in your browser.
- On a hybrid computer, the primary pointer decides the default. You can switch between **Mouse** and **Touch** in Settings.
- On touch screens, push the stick up to the double chevron to sprint. A blue rim shows when you’re running. Drag the view or fire button to look around. The small crosshair uses the same Toggle or Hold setting. Tap the utility name to use it. Tap the current equipment name to cycle. Landscape works best.
- Settings include look sensitivity and aim multiplier as percentages, vertical field of view in degrees, view motion, render quality and an optional frame counter. Adaptive changes internal resolution with frame time. Fast uses a lower fixed scale. Detail gives the clearest edges. Depending on your device, Adaptive can go lower than Fast. [Player profiles](#your-profile) keep your settings and progress.

## Build

Install dependencies with `npm ci`. Run `npm test` to check the build, simulate all arenas and exercise the room service. Run `npm run build` to bundle the HTML and game service in `dist/`. With Node 22.13 or newer, run `npm run preview` and open [localhost](http://localhost:8731/) in two browser tabs. The preview listens on loopback. `npm start` builds first, then also answers on your home network. After a rebuild, the next page load picks up the new game and service together. Restart the preview after a database migration or an edit to the preview script. Use `localhost` for passkeys. The file-backed SQLite preview applies pending numbered migrations on start. Set `PORT` to override 8731 and `CROSSFALL_DB` for a private database path. The default is `.crossfall/crossfall-8731.sqlite` or the equivalent under `PANE_SCRATCH_DIR` in Pane. Keep that file out of Git. A Pane’s scratch database goes away when the Pane is archived.

Host the Worker on the same origin as the game, bind D1 as `DB` and apply the numbered migrations from `dist/drizzle` in order. The server routes invites through `/duel` and profile requests through `/player`. Use a stable HTTPS hostname. [SimpleWebAuthn](https://simplewebauthn.dev/docs/packages/server) handles registration and authentication with [discoverable passkeys](https://simplewebauthn.dev/docs/advanced/passkeys). Verification requires the expected origin, site ID and a one-use challenge. [Session cookies](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) use HttpOnly, SameSite=Strict and, on HTTPS, Secure and a `__Host-` prefix. Sessions last up to 30 days.

Online storage includes a credential ID, public key and verification counter per passkey, hashed session identifiers, a random player ID, up to 16 recent save IDs to recognize retries, and the portable profile. No opponent names or invites go into match history. The profile stores one personal best per Circuit map because the eight-match history can’t reconstruct older wins. Totals and results come from the game client. Treat these as personal records. Before opening sign-ups to the public, test physical passkeys on the chosen hostname, plan recovery and backups, review privacy and abuse limits, and measure hosted capacity.

The third migration (`0002_passkeys.sql`) moves each existing sign-in key into its own row while preserving the player ID, save history and sessions. Apply it with the new server during a maintenance window. The previous server expects the old columns. Back up the database before updating any hosted instance. Profile creation and revocation use [D1 batches](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch). The two-step backup flow follows the guidance on [managing passkeys](https://web.dev/articles/passkey-management) and [verifying an existing factor before a change](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html#changing-mfa-factors).

 The reusable game source uses Three.js. Original geometry, textures and audio are generated by the modules here. The included HTML contains the Three.js, SimpleWebAuthn browser and font licenses. No commercial game files or extracted video frames are included.

### Install the web app

If the [local preview](http://localhost:8731/) or another current Crossfall server is already running, open it in a regular Chrome or Edge window and go straight to step 3. Installing from the full server keeps its rooms and accounts available when you’re online.

1. [Download the PWA](play/Crossfall-PWA.zip?raw=1) and extract it into its own folder. With Python 3 installed, open a terminal in that folder. Run `python3 -m http.server 8733 --bind 127.0.0.1` on Mac or Linux, or `py -3 -m http.server 8733 --bind 127.0.0.1` on Windows.
2. Open [Crossfall on port 8733](http://127.0.0.1:8733/) in a regular window. Opening the HTML directly plays the game but does not install the web app.
3. Let the game finish loading. Use the install icon in the address bar or [Chrome’s Install page as app command](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DDesktop&hl=en). Launch Crossfall from your apps. You can now stop the temporary server with **Ctrl+C** and play solo offline.
4. To update, serve the new version at the same address, open the app and let it finish loading. Reopen it after the update. Reserve that address and port for Crossfall. [Export your player](#move-a-player-between-devices) before changing browsers, clearing site data or uninstalling.

The static download uses local profiles. The browser keeps an offline copy of just the game, manifest and two icons. Invite URLs, account requests and room traffic stay out of the service worker cache. The browser can reclaim storage, in which case you’ll need the original address again.

From a checkout, `npm ci` and `npm run package:pwa` produce `play/Crossfall-PWA.zip`. To serve the static app yourself, publish the contents of `dist/pwa/` together over HTTPS. For rooms and accounts serve the Worker instead. Keep its manifest, icons and service worker accessible on the same origin.

### Lightweight desktop app

The [Apple silicon Mac](play/Crossfall-Mac-arm64.zip?raw=1) and [Windows x64](play/Crossfall-Windows-x64.zip?raw=1) downloads contain the game and a small Tauri launcher. Extract the entire ZIP before opening it. On Windows keep `WebView2Loader.dll` beside `Crossfall.exe`. If needed, install the [Microsoft WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/). These test builds have no updater. The Mac app is locally signed and unnotarized. The Windows build is unsigned. If your OS blocks the app, use the [standalone HTML](play/Crossfall.html?raw=1).

The app stores local profiles separately from the web game and Electron. Use the system window controls to quit. Your [player file](#move-a-player-between-devices) can move between builds. Try Chrome with the HTML download for direct duels. Parties and passkeys need a shared server.

To build locally, install [Tauri’s platform prerequisites](https://v2.tauri.app/start/prerequisites/) including Rust and the native build tools. Use a Mac or Windows x64 with Node.js 22.13 or later. From the repository root, run `npm ci` and `npm run package:lite`. The build reads `src-tauri/Cargo.lock`, embeds the copy in `dist/lite/` and writes the platform ZIP to `play/`. It uses the operating system webview, so graphics, input and frame rates can differ from your browser.

### Desktop app

The Electron app bundles the offline game. You can play Story, Daily Circuit and solo matches without starting a server. Three local slots belong to this app and operating system user. A browser tab has its own save. You can [transfer a player](#move-a-player-between-devices) in either direction. Use the hosted browser game for party links, relay connections and passkeys.

Build from the repository root with Node.js 22.13 or later. The first build downloads Electron. The desktop dependencies live separately so the web build needs no desktop runtime.

```sh
npm ci
npm ci --prefix desktop
npm run package:desktop
```

The default target is the build machine on macOS and x64 on Windows. On a Mac, use `npm run package:desktop -- darwin arm64` for Apple silicon. Use `npm run package:desktop -- win32 x64` for the Windows build. Look in `desktop/out`. Launch **Crossfall.app** or **Crossfall.exe**. Keep the complete output folder including its notices.

- **Quit** from the title screen with the power button, Esc or the east controller button. Confirm with **Quit to desktop**. A second launch brings back your existing game window.
- **Play with friends** opens Direct duel. Exchange the first code and the reply privately. These are live connection details. A direct connection can expose your IP address. On a Mac, local duels may need [local network access](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy). If the devices cannot connect, use a hosted browser room with relay support.
- **Package contents** include just the local page, launcher and manifest inside the game archive. The app uses a sandboxed renderer, a private scheme and a content policy scoped to the bundled game. See [Electron security](https://www.electronjs.org/docs/latest/tutorial/security) and [Electron fuses](https://www.electronjs.org/docs/latest/tutorial/fuses).
- **Distribution** is a separate step. These are development builds. The Mac bundle has a local ad hoc signature. The Windows executable is unsigned. Plan for [release signing and notarization](https://www.electronjs.org/docs/latest/tutorial/code-signing) before public distribution. No Steamworks account, SDK or store upload is involved.

### Sky and map art

The game includes a 4096 × 1024 upper-hemisphere cloud panorama. The sky renderer samples by view direction and varies haze and color by arena. Wind moves the grass, pennants and spruce boughs. In Spillway and Alder Mill, snow settles on the ledges of a procedurally built mountain range. With reduced motion enabled, the boughs stay still. Night Line uses a lower-resolution reflected view of the scene on wet surfaces. The screenshots in `screens/` show the running game.

To regenerate the included sky on macOS, run these commands from the project root. The normal build uses the supplied JPEG.

```sh
clang++ -std=c++17 -O3 -ffast-math scripts/sky.cpp -o skygen
./skygen 4096 > sky.bmp
sips -s format jpeg -s formatOptions 94 sky.bmp --out sky.jpg
```

### Testing and scale

`npm test` checks the artifact, map simulation, room handshakes, packet ordering and transport fallback. `npm run test:rooms` exercises 250 simulated rooms with 500 seats and 10,000 state updates against local in-memory SQLite. It checks for crossed room states. It excludes deployment latency, database quotas, browser rendering and Internet connections.

During a direct session each browser sends peer updates roughly 30 times per second and checks in with the service about every 12 seconds. A lost direct stream restarts relay polling. During relay play, each side waits for the current response and aims to send up to 21 updates per second per connection. A host with five guests on the relay has five such connections. Remote players move at their reported pace between updates and stop at the last known position if the connection stalls.

Before a large public launch, measure real concurrency, bandwidth, fallback rates, regional latency and storage throughput on staging, set service limits, and add abuse protection and monitoring. The host-trusted match model is intended for friends.

## Reference notes

This is an independent game with eleven original arenas, local AI, duels and invite-only parties. It has no online matchmaking. Movement and handling are tuned approximations. First to four, difficulty presets, early spawn grace, purchase prices and touch aim assist are Crossfall design choices.

- [2011 match](https://www.youtube.com/watch?v=PJOFfvpcL-0&t=265s) shows the transition to a team win with separate rewards for surviving and winning. [2011 review screenshot](https://www.swiftworld.net/wp-content/uploads/2011/03/BeGone-Browser-FPS-gameplay.jpg) shows the outdoor lighting and foliage.
- [2013 match](https://www.youtube.com/watch?v=PJrz5fDf0_U&t=255s) shows the change in view while sprinting. During one 30-step sample at about 4m16s, stamina dropped from 43 to 26 while the clock advanced one second. Crossfall uses a drain of 17 units per second. Video compression, duplicated frames, camera angle and unknown world scale limit precision. The chosen walk and sprint rates are 4.02 and 6.45 scene units per second. These are estimates. Mouse DPI and physical input distance cannot be recovered from screen recordings.
- [Controls guide](https://begone.fandom.com/wiki/Controls) and [community tips](https://begone.fandom.com/wiki/Tips) describe stamina, keyboard defaults, and restrictions on buying. The ten-second base window follows the guide. Other versions show a different countdown.
- [Warehouse tutorial](https://www.youtube.com/watch?v=zs9Pt-qvr5w&t=240s) discusses the shop and upgrades. [The same tutorial at 9m12s](https://www.youtube.com/watch?v=zs9Pt-qvr5w&t=552s) describes leaving a ledge before pressing jump. Crossfall gives 115 ms of grace. [TimberTown tutorial](https://www.youtube.com/watch?v=dZyo5z0lGug&t=53s) shows climbing and elevated traversal.
- Additional visual samples came from [osswaldy's tutorial](https://www.youtube.com/watch?v=wghdR6jkPaU) and [a beginner video](https://www.youtube.com/watch?v=_9F4UaazeVE&t=232s). Reference playback was muted. Crossfall audio is original Web Audio synthesis.

## Cover art

The title illustration was generated using the built-in image generation tool and saved as cover.jpg. The game draws all 3D content separately. The final image prompt follows.

> Original cinematic key art for a premium old-school tactical FPS, ultra wide 16:9 2048x1152 horizontal full bleed cover artwork, no type or UI at all. Striking painterly photorealistic digital illustration with gritty printed fine film grain textures, sharp inky shapes, energetic dry brush edge details, high contrast, art-directed. On RIGHT half only, a single imposing anonymous athletic adult tactical operator shown close from waist up in three-quarter profile facing to LEFT, dramatic silhouette, slightly hunched, wearing worn dark charcoal combat helmet with headset, dark cloth face mask and big reflective smoky amber ballistic goggles glowing orange, tactical vest with pouches, black gloves, vivid burnt orange strip of fabric tied on upper arm. Holding dark fictional carbine diagonally across chest down towards lower left edge. Center his head at x=73%, y=31%, helmet fully visible. Dramatic bright warm rim light, exquisite texture and sharp gear details. Behind him luminous pale cream sunlit smoke and dusty desaturated cyan sky, silhouetted industrial hydro dam concrete brutalist buildings, power pylons, wires, tiny birds and mountains at middle distance, streaks of burnt orange paint and a few orange embers blowing in the air. Entire left third is quiet negative space of deep dark cool petrol blue shadows and atmospheric smoky haze, abstract distant industrial silhouettes fading into near black at left and bottom. Color grade steel blue teal and orange, moody, iconic, epic, handcrafted. No letters, no writing, no logos, no borders, no watermarks, no existing characters.


## The supply counter

Press **B** in team Elimination against bots or choose **Free roam** to try everything at no cost. Open the five tabs to browse 44 entries. In team matches you can spend your in-game earnings on 41 of them. Every player starts with Vector 32, Pulsar and the standard sight, plus Edge in slot 1. In duels both players keep the same starting kit. You can adjust zoom input in all modes.

- Pick one of 14 primaries and one of six sidearms. Triptych plays in three beats, Gemini in pairs. Helio charges for a moment before each pulse.
- Choose one utility. Pulse briefly marks visible opponents. Surge keeps stamina full. Patch restores up to 35 health. Refill fills your current item instantly without spending reserves. Slipstream boosts sprint speed by 15% for five seconds. Use your choice once per round, or as often as you like in Free roam. Press **4** on a keyboard, **D-pad left** on a controller or tap the utility on a touch screen.
- The seven optics range from a clean dot to a 4.5× scope. Beacon adds a gold dial at 2.2× that drains with each shot. Magnification is relative to your chosen field of view. The twelve permanent upgrades stack until the end of the match. Optics and upgrades stay available away from base.
- At the end of 90 seconds, the team with more players standing wins. Total remaining health breaks a tie. In Match setup or when hosting a room, set everyone's starting health to 100%, 200% or 500%. Guests keep their own solo arena and health settings when they return from a duel.

The [community equipment list](https://begone.fandom.com/wiki/Weapons) was a reference for category breadth. Crossfall uses its own items, progression and abilities.

## Graphics and rendering

In **Settings → Crosshair**, choose White, Cyan, Lime or Dot. Moving players cast shadows in Detail and in Adaptive on desktop when the frame rate allows. For touch controls, choose Detail to enable these shadows. Fast omits them.

On Night Line, Cinema adds droplets at the edges of the view. They fade under shelter and when zooming. The system setting for reduced motion turns the droplets off.

**Settings → Lens effects** includes Cinema, Subtle and Off. Cinema follows visible highlights with soft bloom and horizontal streaks. Subtle reduces the streaks. Off returns to a direct view. Fast also uses the direct path. The frame counter displays HDR when the renderer is working in high dynamic range before mapping the image to a standard display. Adaptive reduces the rendering resolution when the frame rate falls. On large displays it scales down from a budget of 2.15 million pixels. It can turn off HDR and moving shadows if the lowest scale still runs slowly. After ten steady seconds it tries to restore those effects before increasing the resolution. If a change slows the game down again, Adaptive restores the last smooth setting and waits longer before retrying.

On desktop, Crossfall uses spare menu frames to prepare the character models. The selected Circuit stop or story chapter can prepare its own surfaces even when your usual arena is elsewhere. You can press Play immediately. If you start partway through preparation, the game finishes the remaining pieces behind the loading image. Touch mode skips this extra model preparation in the menu.

The build also prepares the soft contact shadows on each first-person model. Gun Game and Daily Circuit can unpack all 21 shapes in the menu. The renderer keeps the first level it samples, a 48 × 48 × 96 field per model. If you start before the data arrives, or the browser lacks deflate support, the same WebAssembly routine calculates the fields locally.

Crossfall uses Three.js for geometry and WebGL 2 submission. A custom freestanding C++17 renderer in `scripts/renderer.cpp` schedules the HDR buffers and GPU shader passes through `cinema.js`. It also bakes a two-channel 3D visibility texture when a map loads. A second, finer field built from first-person triangles lets the GPU shade folds and narrow crevices as the hands move. A six-face environment capture supplies local reflections on first-person surfaces. Sunport and Night Line draw a low-resolution mirrored view before the main scene. The renderer skips rows that can’t be seen in the water, allowing for ripples and camera roll. Bloom and light streaks use compact 32-bit HDR color buffers. The main scene retains half-float precision. On supported desktop GPUs, the C++ compositor samples the sun’s shadow map at 32 points along each reduced-resolution camera ray in Alder Mill, Foundry and Sunport. A depth-aware filter keeps that scattered light behind the hands and nearby walls. Browsers without WebAssembly or floating-point render targets use direct rendering. Match setup uses embedded snapshots so that you can compare arenas before the game initializes WebGL.

The precompiled WebAssembly module is included in the repository and embedded into the standalone game. To change the C++ source, rebuild with Zig 0.14.1, then run the normal test suite.

```sh
zig c++ -target wasm32-freestanding -std=c++17 -O3 -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all scripts/renderer.cpp -o scripts/renderer.wasm
npm test
```
