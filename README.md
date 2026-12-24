# Everpine Playground

A Christmas "Only Up" style climb: 124 props spiralling 250 m up a giant decorated tree, from golden hour to the northern lights.

Play: https://5panners.github.io/everpine-playground/

`dist/everpine-playground.html` is the whole game in one file. Open it in a browser, or put it on any static host.

## Multiplayer
Up to 6 players. Everyone opens the file, chooses **Climb with friends** and types the same password. Browsers connect directly over WebRTC. The password names the room and encrypts the handshake. Public Nostr relays (through the Trystero library) introduce the browsers, and no game data passes through them. There is no TURN server, so a player behind a strict corporate or mobile network may fail to connect.

To run your own introduction server, for example on a LAN: `node test/relay.mjs 7777`, then open the game with `?relay=ws://HOST:7777`.

## Develop
```
npm install
node build.mjs           # src/ -> dist/everpine-playground.html
node test/reach.mjs      # proves every jump is possible with the real physics
node test/smoke.mjs      # plays through the UI (needs Playwright)
node test/net.mjs        # six browsers over real WebRTC with a local relay
node test/views.mjs OUTDIR title sel start top   # renders named views
```
Level layout lives in `REGIONS` in `src/level.js`. After changing it, run `reach.mjs`.

## Village and snowmobiles
- Every house at ground level is open. Walk in and press **E** (tap the button on a phone, LB on a gamepad) to unwrap its present.
- Snowmobiles: **E** to hop on or off, WASD to drive, Shift to boost, Space to hop. Four are parked by the start.
- Friends see each other riding. Each player has their own presents to unwrap.

## Everything else to play
- **Avalanche run:** from the title screen, or ride a snowmobile through the gate by the start. A and D steer, Space jumps, Shift is turbo, hold Q to look back. Golden bells refill turbo. Friends in your room join in.
- **Microlight and balloon:** E to board, Space up, Shift down, F drops a present you can unwrap on foot.
- **Ice fishing:** follow the signpost to the frozen lake. Hold to reel, let go when the fish pulls.
- **Playground:** swings, slide, seesaw and roundabout, by the other signpost.
- **Snowball balance:** jump onto the giant snowball by the playground and steer toward the way you're tipping.

Tests: `node test/<name>.mjs` for reach, smoke, touch, camera, net, homes, extras, fun, pad and flicker.

## Controller and keyboard
Every screen works without a mouse. **Controller:** stick or D-pad moves the highlight, A chooses, B goes back, LB/RB change character, and A on a text field opens an on-screen keyboard. In game: A jumps (hold to climb or reel), LB interacts, X throws or drops, Y returns to the lantern, View starts a race, Start pauses. **Keyboard:** arrows or WASD move, Enter or Space chooses, Esc goes back.
