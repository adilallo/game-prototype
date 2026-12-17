# Harvest · The Descent

This is a presentation experiment on `codex/third-depth`. The 2D playtest baseline is the December 17 merge at `5c218c4`. Both entry points use the same engine and action handlers. No model downloads, package installation or build step are required.

Run `npm run start:3d` and visit [the passage](http://127.0.0.1:8093/journey.html). Use a browser with hardware-accelerated WebGL 2. The page at the server root is the ordinary 2D game. Its usual server still starts with `npm start` on 8079.

## A first visit

1. Turn on the speaker if you want sound. Inspect the opening body and compare its value with the target. Each orbiting part wears its family sign.
2. At the scrap heap, **drag on the water** or use **WASD** or the **arrow keys**. Steer left or right toward the salvage. Moving forward selects the way onward. Click or tap a part to inspect its cost and actions.
3. Hover only lights the rim. The readout stays open after an explicit selection. Select the same object again, press Escape or use × to release. Objects on plinths are available at this stop. The lower arc shows equipped parts. Doses sit on the left and carried parts on the right. **1–5** selects by position in the arc. Point directly at an orbiting part to find its larger counterpart.
4. Choose an action from the readout. **E** confirms the single available action, a highlighted legal target or the forward button when it displays E. For several actions, choose the one you want from the readout. To swap a carried part into view, choose **Swap in** and select a lit replacement. On small displays, **More** expands the turn details and log.
5. Choose **Travel to test**. Explore the water as described below, then enter the test at the ring. Compare Hold with using a part. Inspect the gauge preview and watch the ring close with each turn. Open **Messages** or **What you know**. After a fall, leave a reply half finished and wake again. Look for the remnant on the road and finish your reply later.
6. For a closer look, **H** or the eye hides the HUD. Drag horizontally or use left and right to orbit. Scroll or use up and down to zoom. Press **H**, Escape or the eye to return.
7. Open [practice](http://127.0.0.1:8093/journey.html?try=stress) to compare the six big tests, or jump straight to [Harvest](http://127.0.0.1:8093/journey.html?try=harvest). Practice omits conversations and keeps an independent record in the [journey log](http://127.0.0.1:8093/log.html?view=journey). Escape in the real game keeps the body and the System’s last price in view.

Hardware rendering runs the passage continuously. Reduced motion and detected software rendering draw a fresh perspective on changes and camera input. Without WebGL 2 the game remains playable using the illustrated controls over a still from the opening scene. Steering requires WebGL 2. Sound is optional per visit. The log is the existing diagnostic table.

## On the water

Each of the six stops leads to a test. The first five tests also have an outbound passage to the next stop. These eleven named crossings reuse the canal and its instruments. The way back stays open until you confirm arrival.

- Hold **W/S** or up/down to go forward or reverse. **A/D** or left/right steers across the channel. On touch, hold the water ahead to advance and drag left or right to steer. Hold below the body to reverse.
- **Cruise** or Space starts and pauses travel. The curved arrow sails back to the start. Choose **Return** there to revisit your departure point. With normal motion the body glides to the first instrument and waits. With reduced motion it waits at departure.
- Click a distant object to approach. Tap it again or use **E** in range. At a lens or a bank of pipes, select parts on the HUD or press **1–5** to project their shapes or play their values. Turn on sound for the pipes. Open the shell to hear a chord and read a fragment specific to this stretch of water. The diamonds on the line fill as you find things.
- Select **Enter test** or **Dock** at the ring, or press **E** with the part readout closed. Only that confirmation sends the original departure action to the shared UI. Inspecting a part pauses cruise. Explicit part actions still use normal rules and prices.
- Position and discoveries for the current crossing resume after a same-tab refresh where session storage is available. They are separate from the body save, conversation, knowledge map and run log. These discoveries are optional and carry no rule rewards. Practice starts directly at a test.

## Design choices

- The pacing follows the original GDD sections 7, 8 and 20 and the later decision about the clock. The operator can spend time with a message while the body hangs in the current. Steering moves through the passage independently of turn timing. Ambience consumes no encounter or game draws.
- A single environment changes as the operator goes deeper. The warm passage gathers a second skin of floating readouts. By the third Depth, cold light and repeated market patterns cover the ribs. The gate shows a price assembled from the same information as the HUD. No future aim, price or unopened message is used to drive it.
- The project notes on Trevor Paglen and *Non-Playable Characters* informed the distinction between the public assessment and the other voice. The System’s career notices survive intact. The body’s surface registers damage, and replying to a message can wait beyond a body's lifetime. The new responses and naming fragments are provisional writing for this branch. No new outcome or reward depends on them.
- The drawing and the measured thing meet in a ring, taking a cue from the wheel in *Unplayable* and the organic framing in *Terminal Sequence*. The flooded passage and reflective seed are made from geometry. On escape the measuring frame drops away and the last valuation survives, following the cave reading of *Gamer Theory* in [development notes](development.md).
- The October 3 continuity document and later pt050 record give historical context. The [merged rules](playtesting.md) and [channel](body-channel.md) govern play. There is no new balance pass, movement challenge, timer, extra key or return loop.

## Replace the art

All paths below are relative to [game/journey](../game/journey/). [journey.html](../game/journey.html) loads the catalogues before the shared consumers. [journey.js](../game/journey/journey.js) wires the scene factories to one renderer.

| Layer | Entry point | Replacement contract |
| --- | --- | --- |
| World | `passage.js` | `passage(scene, mirrorTexture, drawingBufferSize)` adds the scenery and returns a reflective `pool` mesh plus `update(camera, seconds, depthIndex, escapeFraction)`. The waterline is y = 0 and travel is toward negative z. Hide the surface in the mirror pass. |
| Materials | `materials.js` | The first three palettes set sky, dusk, haze, stone and light. The fourth is the exit. Custom shaders use display RGB and a private procedural texture. |
| Body | `vessel.js` | `vessel(scene)` returns an update function. Return a group centered on the local origin, roughly three units across. The director sets its position, scale and inspection angle. The satellite loop receives only the exposed parts. |
| Parts and doses | `organs.js` | `organ(id)` returns an independently movable group centered at the origin and two units across its longest axis. Replace an assembly by public ID. Meshes share geometry and materials across mounts. |
| 3D controls | `rig.js`, `spatial.js`, `spatial.css` | Place offers in the mirrored world and project their hit targets. Draw the other models through a second perspective camera after clearing depth. Transparent buttons set their positions. Keep the original availability, preview, costs, target selection and action handlers. |
| Crossings | `route.js`, `voyage.js` | The route table supplies names, optional fragments and positions. The voyage controller owns the projected controls and tab checkpoint. |
| Instruments | `landmarks.js` | Each instrument returns a scene group and update function. The active part drives the lens and pipes. The camera projects the interaction targets from world positions. |
| Gate and stops | `apparatus.js` | Replace the station meshes or the `layouts` entries. Each row sets the number of arms, concentric sets and reach. Use the current public test ID. |
| Drawings | `glyphs.js` | Replace an entry by ID with trusted inline SVG contents in a 48-unit square. The same drawing follows an object into the notebook and messages. Unspecified secondary marks use the shared icon library. |
| Sound | `sound.js` | The speaker imports `score.toggle(currentView)`. Return the enabled state and use the journey event to follow public changes. The current instrument uses Web Audio oscillators. |
| Text | `voices.js` | Change draft strings while retaining IDs, interpolation keys, and persona row lengths. Branching and assignment remain in the shared dialogue system. Saved menus, old tags and transcripts retain their original words. |
| Controls | `hud.css`, `hud.js`, `flight.js`, `camera.js` | Replace palette, layout, instruments and view controls here. Preserve the engine’s action keys, buttons and dialog behavior. `still.jpg` is the static fallback. |

Three.js 0.182.0 is bundled locally under [vendor](../game/journey/vendor/). The two minified ES modules come from the same release of the npm package. Replace them together and keep its MIT license.

## State boundary and verification

`ui.js` calls the optional presentation after rendering. It passes fresh scalar fields and an array of visible parts, never the engine state. Input still goes through the shared UI. The 3D page and its log use `journey-pt050-` for all saves and records. The baseline uses `plebtown-pt050-`. There is no import, migration or cross-write. Keep the URL and browser profile consistent to resume.

Run `env -u PLEB_RULES npm test` under Node 22. [Journey checks](../tests/journey.test.js) compare a fixed deal, check the projection and exercise the draft, icon and 3D asset catalogues. They also check crossing endpoints, reversing and discovery checkpoints. For browser checks use isolated storage, including on the 3D port. Compare desktop and phone widths, the practice log, a mid-turn reload, a fall with a waiting reply and a final score. Avoid running campaigns.
