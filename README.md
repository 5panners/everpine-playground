# Everpine Playground

A Christmas "Only Up" style climb: 124 props spiralling 250 m up a giant decorated tree, from golden hour to the northern lights.

Play: https://5panners.github.io/everpine-playground/

`dist/everpine-playground.html` is the whole game in one file. Open it in a browser, or put it on any static host.

## Music
In a friends game, music plays only on the big-screen host. Climbers still hear wind and effects, so a friends game with no big screen has no music. Solo and the menus are unchanged.

## Name tags
Only the big-screen host shows a name above each climber, including those on another level.

## Snowboarding
Walk to the board stand just behind the start and choose **Go snowboarding**. There are four runs down the valley walls, with kickers, rails and open powder between them. There is no clock. In the air, steer to spin, push up or down to flip and hold Jump to grab; let go and the board levels itself. Ride the chairlift from the bottom to try the next run.

## Roaming
Walk or drive a snowmobile anywhere in the valley, up the snowboard runs and hills included. Snowmobiles stop only at near-cliffs. Height counts as climbing only near the tree.

## Time of day
In Settings, **Climb** (the default) turns golden hour into night as you go up. **Cycle** turns day to night on its own, over 2, 6 or 15 minutes, and friends on the same length see the same sky. **Day**, **Sunset** and **Night** hold still.

## Falls
When a climber falls more than 8 m, the big screen says so, with the distance, a joke and a slide whistle.

## Three levels
All three go up the same tree to the same star. Pick one on the character screen, or press **Climb level 2/3** after reaching the star. Each keeps its own best times.

| Level | Jumps | Lanterns |
|---|---|---|
| 1 Everpine | the original climb | 7 |
| 2 Frostbite | longer and higher, smaller ledges, quicker rides | 3 |
| 3 Midnight | tiny ledges, very fast rides | 2 |

In multiplayer, friends can be on different levels: they show in the list, but not up each other's routes. Starting a race brings everyone to your level.

## Build number
Shown in the corner of the title screen and in Settings. `build.mjs` raises it in `build.json` when the source has changed, so commit that file with each build.

## Multiplayer
Up to 6 climbers, plus one big screen.

1. On a computer or TV, choose **Play with friends** and type a password. That screen shows everyone's climb and doesn't play.
2. Friends scan its QR code with their phones (or open the game and choose **Play with friends**), then type the same password.

To climb from a computer, choose **Join as a climber instead** on the password screen. Browsers connect directly over WebRTC. The password names the room and encrypts the handshake. Public Nostr relays (through the Trystero library) introduce the browsers, and no game data passes through them. There is no TURN server, so a player behind a strict corporate or mobile network may fail to connect.

To run your own introduction server, for example on a LAN: `node test/relay.mjs 7777`, then open the game with `?relay=ws://HOST:7777`.

## Develop
```
npm install
node build.mjs           # src/ -> dist/everpine-playground.html and index.html
node test/reach.mjs      # proves every jump is possible with the real physics
node test/smoke.mjs      # plays through the UI (needs Playwright)
node test/net.mjs        # six browsers over real WebRTC with a local relay
node test/views.mjs OUTDIR title sel start top   # renders named views
```
Level 1's route is `REGIONS` in `src/level.js`; levels 2 and 3 are in `src/levels.js`. After changing any, run `reach.mjs` (or `reach.mjs 3` for one level).

## Village and snowmobiles
- Every house at ground level is open. Walk in and press **E** (tap the button on a phone, LB on a gamepad) to unwrap its present.
- Snowmobiles: **E** to hop on or off, WASD to drive, Shift to boost, Space to hop. Two are parked by the start for roaming; two more wait on the race grid behind the tree.
- Friends see each other riding. Each player has their own presents to unwrap.

## Everything else to play
- **Snowmobile Grand Prix:** a two-lap circuit of about 1.4 km behind the tree and round past the lake (roughly two minutes a race), from the title screen, the pause menu, or by riding over. Up accelerates, down brakes (touch screens hold the throttle for you), and the sled turns heavier at speed. Hold Jump through a corner to drift and let go for a boost, hit the boost pads and jumps, and drive through presents for one of seven pickups: rocket, star, snowball, reindeer leap (a big jump with a boost), deep freeze (slows your rival), blizzard (whites out their view) or a lump of coal dropped on the road behind you. A star blocks the attacks. A held item shows on screen with its button and floats over the sled; using it shows a banner, a coloured screen edge and a countdown bar. Alone you race Rusty the elf; with a friend on the other race sled, one press starts you both.
- **Microlight and balloon:** E to board, Space up, Shift down, F drops a present you can unwrap on foot.
- **Playground:** swings, slide, seesaw and roundabout, by the other signpost.
- **Snowball balance:** jump onto the giant snowball by the playground and steer toward the way you're tipping.

Tests: `node test/<name>.mjs` for reach, smoke, touch, camera, net, homes, extras, fun, pad, flicker and levels.

## 2 player split screen
From the title screen on a computer or TV: Snowmobile Grand Prix, tree climb race, snowboard race (the four runs twice over, first to finish), snowball balance (stay on longest). Not offered on touch screens.

| | Move | Jump / drift / cast | Item | Back to lantern | Turn camera |
|---|---|---|---|---|---|
| Player 1 | WASD | Space | E | R | Q / C |
| Player 2 | Arrows | Enter | / | . | M / , |

With two controllers each player has one (press a button on each so the browser sees it; the first pressed is Player 1), LB and RB pick your character, and either one works the menus. With one controller it belongs to Player 2 and Player 1 uses the keyboard. Esc or Start pauses.

## Controller and keyboard
Every screen works without a mouse. **Controller:** stick or D-pad moves the highlight, A chooses, B goes back, LB/RB change character, and A on a text field opens an on-screen keyboard. In game: A jumps (hold to climb), LB interacts, X throws or drops, Y returns to the lantern, View starts a race, Start pauses. **Keyboard:** arrows or WASD move, Enter or Space chooses, Esc goes back.

A button guide in the lower right always shows what the controls do at that moment, one for each half in split screen. It shows controller buttons when a controller is connected and keys otherwise. Touch screens use their on-screen buttons instead.
