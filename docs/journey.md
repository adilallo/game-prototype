# Harvest · The Descent

This is a presentation experiment on `codex/third-depth`. The 2D playtest baseline is the December 17 merge at `5c218c4`. Both entry points use the same engine and action handlers. No model downloads, package installation or build step are required.

Run `npm run start:3d` and visit [the passage](http://127.0.0.1:8093/journey.html). Use a browser with hardware-accelerated WebGL 2. The page at the server root is the ordinary 2D game. Its usual server still starts with `npm start` on 8079.

## A first visit

1. Turn on the speaker if you want sound. Inspect the opening body and compare its value with the target. Each orbiting part wears its family sign.
2. Approach the scrap heap. **Drag on the water** or use **WASD** or the **arrow keys**. At the heap, choose one of the two named parts held in the flesh. Click or tap to inspect its condition and actions. Recovering one leaves a gap in the heap and moves the part to your HUD.
3. Hover only lights the rim. The readout stays open after an explicit selection. Select the same object again, press Escape or use × to release. The lower arc shows equipped parts. Doses sit on the left and carried parts on the right. **1–5** selects by position in the arc. Point directly at an orbiting part to find its larger counterpart.
4. Choose an action from the readout. **E** confirms the single available action, a highlighted legal target or the forward button when available. For several actions, choose the one you want from the readout. To swap a carried part into view, choose **Swap in** and select a lit replacement. Open **Details** for more about a part. The upper left menu holds the test name, turn count, market and check details, controls, turn history and the log.
5. Choose **Travel to test**. Explore the water as described below, then enter the test at the ring. Compare Hold with using a part. The fixed bar shows the current value and target. The arrow and striped segment preview a selected action when its result is known. The 3D disc moves to the part that would receive the market roll. A pointed stone marks each visible check. On commitment the gate sends the disc to its recipient, then the check strikes or glances away. Open Market sends a disc to each recipient. Hidden rolls stay hidden until commitment. Open **Messages** or **What you know**. After a fall, leave a reply half finished and wake again. Look for the remnant on the road and finish your reply later.
6. For a closer look, **H** or the eye hides the HUD. Drag horizontally or use left and right to orbit. Scroll or use up and down to zoom. Press **H**, Escape or the eye to return.
7. Open [practice](http://127.0.0.1:8093/journey.html?try=stress) to compare the six big tests, or jump straight to [Harvest](http://127.0.0.1:8093/journey.html?try=harvest). Practice omits conversations and keeps an independent record in the [journey log](http://127.0.0.1:8093/log.html?view=journey). Escape in the real game keeps the body and the System’s last price in view.

Hardware rendering runs the passage continuously. Reduced motion and detected software rendering draw a fresh perspective on changes and camera input. Without WebGL 2 the game remains playable using the illustrated controls over a still from the opening scene. Steering requires WebGL 2. Sound is optional per visit. The log is the existing diagnostic table.

## On the water

The shell next to the bar represents body Value. The crosshair and pin mark the target. The Lender’s coin shows spendable Credit. Debt, Offload and Load stay in that order below Value. Each lit bead represents one point. Select a bill to read its effects. A checkmark replaces the crosshair after a pass. The gain beside the coin is already included in the balance. Open the upper left menu for the receipt, any deduction and the scores by turn.

In a test, watch the part that responds. A turquoise arc leads from a defender to the shield that stops a roll or check. The Membrane opens and moves into the hit, so it can still lose Condition. Gold travels between parts when they share Value. A turquoise sweep marks a repair. These movements play on committed actions with hardware acceleration and motion enabled.

At zero Condition the part splits into six fragments. It stays in its socket and can still be selected for repairs. Restoring even one Condition draws the pieces back together. The same broken pose appears on a saved body and in reduced motion. An unbound part taken by Harvest leaves the socket entirely.

Before a big test, the diagram shows the rule. Open the upper left menu for the full explanation, including during play. In Harvest practice, **Practice boon** is in the same menu.

- [Stress Test](http://127.0.0.1:8093/journey.html?try=stress) shows the odds below each possible hit. [Multiple Checks](http://127.0.0.1:8093/journey.html?try=multiple) shows the chance that a second part faces a check.
- [Open Market](http://127.0.0.1:8093/journey.html?try=open) pairs an unrolled disc with each working part in view. [Unfavourable Market](http://127.0.0.1:8093/journey.html?try=unfavourable) compares two sample rolls. [Falling Market](http://127.0.0.1:8093/journey.html?try=falling) tracks the lowest roll across three example turns. These examples reveal no future rolls.
- [Accumulating Pressure](http://127.0.0.1:8093/journey.html?try=pressure) shows a fork. The first check threatens 1 Condition. Follow the upper path whenever a check takes Condition. The next check threatens 2. If the check takes nothing, follow the lower path back to 1. During play the pointed stone shows the current threat.

Each stop leads to a test. After passing a test, **Continue** commits the existing Continue action at departure. The game can then show the destination it actually dealt. Reversing on that approach moves you back along the passage without undoing the decision. There are no extra encounters between stops.

- Hold **W/S** or up/down to go forward or reverse. **A/D** or left/right steers across the channel. On touch, hold the water ahead to advance and drag left or right to steer. Hold below the body to reverse.
- **Cruise** or Space starts and pauses travel. The curved arrow sails back to the start. On the way to a test, choose **Return** at the start to revisit the stop. Normal motion starts cruise automatically. With reduced motion, choose **Approach** or **Cruise** to start moving.
- Select **Enter test** at the ring, or press **E** with the part readout closed. Only this confirmation sends the original Leave action. Inspecting a part pauses cruise.
- Approaching a stop brings its controls into reach automatically. Select the Clinic’s stitched heart or the Certifier’s glowing star, then choose a lit part in the HUD or on the body. Press Escape to cancel. Choose doses inside the Dispensary’s glands or borrow between the Lender’s hands. Select the eye at the Assistant’s desk to open the route choices. Prices and available actions come from the shared UI.
- Your position on the current crossing resumes after a same-tab refresh where session storage is available. This checkpoint is separate from the body save, conversation, knowledge map and run log. Practice starts directly at a test.

## Design choices

- The pacing follows the original GDD sections 7, 8 and 20 and the later decision about the clock. The operator can spend time with a message while the body hangs in the current. Steering moves through the passage independently of turn timing. Ambience consumes no encounter or game draws.
- Each service grows out of the passage. The heap shows the remains of other bodies. The Clinic shows the passage mending its own tissue. Gold sutures bridge a beating heart and a thread of light runs to the part you heal. The hands, eye, glands and teeth at the other stops echo their functions. These forms add no actions or encounters.
- A single environment changes as the operator goes deeper. The warm passage gathers a second skin of floating readouts. By the third Depth, cold light and repeated market patterns cover the ribs. With the HUD hidden, the gate shows a price assembled from the same information as the HUD. No future aim, price or unopened message is used to drive it.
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
| Parts and doses | `organs.js` | `organ(id)` returns an independently movable group centered at the origin and two units across its longest axis. Replace an assembly by public ID. Meshes share geometry and materials across mounts. Wrap moving pieces in a joint. `articulate` drives its local transform and restores the rest pose. |
| Breakage | `fracture.js` | Cut the assembled model in its rest pose and cache the geometry by part ID. The HUD and orbit share one timeline per part UID. A check starts the split at impact. |
| 3D controls | `rig.js`, `spatial.js`, `spatial.css` | Place offers in the mirrored world and project their hit targets. Draw the other models through a second perspective camera after clearing depth. Transparent buttons set their positions. Keep the original availability, preview, costs, target selection and action handlers. |
| Readout | `readout.js`, `readout.css` | Arrange the original gauge, rolls and menu controls. The HUD uses variable Space Grotesk from `vendor/space-grotesk/` with its [OFL license](../game/journey/vendor/space-grotesk/LICENSE). |
| Meters | `rig.js`, `vessel.js`, `growths.js` | The gauge mounts `valueMark()` with the same casing as the vessel. The balance and payout use the Lender’s `creditCoin()`. Their positions follow the two symbol sockets in the readout. |
| Rolls and checks | `counters.js`, `settlement.js`, `defense.js` | Replace the disc and cut stone in `counter(check)`. The foreground pass uses the visible UI for previews and committed effects for landings. Match part UIDs even when a check is intercepted. |
| Crossings | `route.js`, `voyage.js` | The route sets the distance between encounters. The voyage controller owns the controls and tab checkpoint. |
| Passage | `landmarks.js` | Draw the arrival ring and lights along the water. |
| Stops | `stations.js` | Each public stop ID has a builder. Local coordinates place the site, controls and parts together. Update `socket` when moving the two heap parts or the three dispensary bottles. |
| Anatomy | `anatomy.js`, `heap.js`, `clinic.js`, `growths.js` | The heap, heart and other service models use common materials and tapered paths batched by tissue. Use `moving(x,y,z)` for a separately animated assembly. Builders may return a function of `{time, armed, healed}` to pose it. |
| Services | `services.js` | Project existing stop actions onto each site. Targeted devices delegate to the original part buttons. |
| Test gate | `apparatus.js` | Replace the gate meshes or the `layouts` entries. Each row sets the number of arms, concentric sets and reach. Use the current public test ID. |
| Drawings | `glyphs.js` | Replace an entry by ID with trusted inline SVG contents in a 48-unit square. The same drawing follows an object into the notebook and messages. Unspecified secondary marks use the shared icon library. |
| Sound | `sound.js` | The speaker imports `score.toggle(currentView)`. Return the enabled state and use the journey event to follow public changes. The current instrument uses Web Audio oscillators. |
| Text | `voices.js` | Change draft strings while retaining IDs, interpolation keys, and persona row lengths. Branching and assignment remain in the shared dialogue system. Saved menus, old tags and transcripts retain their original words. |
| Controls | `hud.css`, `hud.js`, `flight.js`, `camera.js` | Replace palette, layout, instruments and view controls here. Preserve the engine’s action keys, buttons and dialog behavior. `still.jpg` is the static fallback. |

Three.js 0.182.0 is bundled locally under [vendor](../game/journey/vendor/). The two minified ES modules come from the same release of the npm package. Replace them together and keep its MIT license.

## State boundary and verification

`ui.js` calls the optional presentation after rendering. It passes fresh scalar fields and an array of visible parts, never the engine state. Input still goes through the shared UI. The 3D page and its log use `journey-pt050-` for all saves and records. The baseline uses `plebtown-pt050-`. There is no import, migration or cross-write. Keep the URL and browser profile consistent to resume.

Run `env -u PLEB_RULES npm test` under Node 22. [Journey checks](../tests/journey.test.js) compare a fixed deal, check the projection and exercise the draft, icon and 3D asset catalogues. They also check crossing endpoints, reversing and position checkpoints. For browser checks use isolated storage, including on the 3D port. Compare desktop and phone widths, the practice log, a mid-turn reload, a fall with a waiting reply and a final score. Avoid running campaigns.
