# Harvest · The Descent

The default 2D game and the optional 3D presentation use the same engine and action handlers. The tag `baseline-2d-5c218c4` preserves the December 17 playtest baseline. No model downloads, package installation or build step are required.

Run `npm run start:3d` and visit [the passage](http://127.0.0.1:8093/journey.html). Use a browser with hardware-accelerated WebGL 2. The page at the server root is the ordinary 2D game. Its usual server still starts with `npm start` on 8079.

## A first visit

1. Turn on the speaker if you want sound. Click or tap the glowing shell to meet your assistant. Ask where you are or choose **Can I see my body?** **Start guided practice** uses a separate body. Follow the highlighted models and controls to carry a part, swap it in and pass a three-turn test. The first turn pairs the roll with value and the check with Condition. The walkthrough moves between stops and tests automatically unless reduced motion is on. At the Lender you can borrow Credit or repay Debt. Pay off the Debt from Work, then choose **Replace stop**. In this walkthrough the next stop is always the Dispensary. Buy Insulation there. The striped circle previews a bill. Gold marks where its effect starts and red marks the end of the run. Read the Stress Test diagram and use Insulation against the first check. The assistant returns when the check lands. Choose **Start my run** to play your original deal. **Skip guidance** also takes you there. Nothing from the practice route carries over. Reloading during practice returns to the introduction. Existing runs bypass the introduction. Choose **Replay guided run** in the upper left menu to practice again. **Return to game** takes you back to the same turn or paused crossing. Reloading during a replay also resumes the saved run.
2. Approach the scrap heap. **Drag on the water** or use **WASD** or the **arrow keys**. At the heap, choose one of the two named parts held in the flesh. Click or tap to inspect its condition and actions. Recovering one leaves a gap in the heap and moves the part to your HUD.
3. Hover only lights the rim. The readout stays open after an explicit selection. Select the same object again, press Escape or use × to release. The lower arc shows equipped parts. Doses sit on the left and carried parts on the right. **1–5** selects by position in the arc. Point directly at an orbiting part to find its larger counterpart.
4. Choose an action from the readout. **E** confirms the single available action, a highlighted legal target or the forward button when available. For several actions, choose the one you want from the readout. To swap a carried part into view, choose **Swap in** and select a lit replacement. The open card shows the part’s role. A question mark holds the space for its family until you discover it. Then its name and sign appear on the card and the sign stays on the part. Look below an equipped part for its value and Condition diamonds. A carried part shows them on its card. In the main game, **What you know** in the inspector opens the selected part or dose in the notebook. Close it to return to the same selection. Discoveries accumulate quietly. The notebook keeps a recent example from your own play for each relevant rule. The upper left menu holds the stop or test name, turn count, market and check details, controls, turn history and the log.
5. Choose **Travel to test**. Explore the water as described below, then enter the test at the ring. Compare Hold with using a part. The fixed bar shows the current value and target. The introductory route previews end-of-turn value, including check damage. In real runs and standalone big test practice the score changes on commitment. The 3D disc moves to the part that would receive the market roll. A pointed stone marks each visible check. On commitment the gate sends the disc to its recipient, then the check strikes or glances away. Open Market sends a disc to each recipient. At 2 or more Offload, the first turn that starts at that level hides the roll and aim until commitment. This happens at most once per test. After a fall, the assistant gives you a recap. Close the first fall recap to meet the violet creature above the water.
6. Open [practice](http://127.0.0.1:8093/journey.html?try=stress) to compare the six big tests, or jump straight to [Harvest](http://127.0.0.1:8093/journey.html?try=harvest). Practice omits conversations and keeps an independent record in the [journey log](http://127.0.0.1:8093/log.html?view=journey). Escape in the real game keeps the body and the System’s last price in view.

Hardware rendering runs the passage continuously. Reduced motion and detected software rendering draw a fresh perspective on changes and camera input. Without WebGL 2 the game remains playable using the illustrated controls over a still from the opening scene. Steering requires WebGL 2. Sound is optional per visit. The log is the existing diagnostic table.

## Two voices on the road

The shell with the red center is the **System assistant**. Click or tap the shell itself anytime on the road. A gold ring and star appear when the assistant has something to tell you. The assistant names the kind of person it thinks it can make from your parts. It starts with the two visible families it sees at work most often, using part value to break ties. During this run, a family keeps its place in the name until it leaves view or another family gets at least two uses ahead of it. Yield followed by Mandate makes you **The Guaranteed Breadwinner**. Reverse them and you’re **The Paid Witness**. When your work changes your title, the assistant explains why in the recap. Swaps update your displayed name quietly. You can ask why the assistant chose it. What you know keeps the last explanation you heard under **My name**. Ask “Who gave me this name?” and “What are you counting on?” to hear what it expects from that combination. The exchange stops there. Once you’ve asked, you can ask about each new name once between tests. At the test you can ask what happens if you stop working. It can discuss the part you just picked up, a service you used, the last check, a result or what it can read on a tag by the road. **Talk later** keeps your place while the situation stays the same. Try “Promise you’ll remember me.” It offers to write your name on the tag. A new body or a retry gets a fresh assistant record.

Your questions carry over. The first exchange offers one question and one follow-up. Later conversations can offer two choices at a time. You can leave at any point. Finishing a thread and clicking the shell again keeps the last answer in place. The assistant has no access to other sessions. Your notebook remembers which lines you chose and takes them out of rotation. When the situation changes, opening questions you haven’t seen recently get priority. Passing over a question leaves it available and never unlocks its follow-ups.

For example, after you ask what the assistant is counting on, another body can ask if two people doing the same work would have the same name. Ask whether the assistant would notice if they traded places. In a later body, you can ask how it knows you belong to this one. If you asked to be remembered, look for a question about the handwriting when you encounter a tag.

After your **first fall**, choose **Back to the road** in the assistant’s recap. Look for the jellyfish with a violet star on the water. Select it to begin the first assessment exchange. Passing a test leaves the first encounter for a future fall.

You can start another body without listening. The jellyfish stays visible while there’s an unread exchange or a reply to make. After the last line of a visit it leaves the road until the next exchange is available. Opening the notebook or reloading never starts a conversation. If you listen, choose **Talk later** to leave a question unanswered. Talking pauses cruise. Resume with **Cruise** or Space.

The Atlas controls the order of exchanges. When you decide to ask the assistant where the value goes, you return to the road. Select the gold-ringed shell and ask the question when you’re ready. The question stays available across bodies. The jellyfish can pick up the thread once you’ve heard the answer and changed bodies, in either order. If your line ends the visit, you return to the road. New discoveries update the relevant question in **What you know**. **Continue** gives you time to read a response or inspect a demonstration before the next scene. The jellyfish offers only the connected Atlas dialogue. The shell keeps its guidance, results and practical questions about the road. At a break, resume in a later body. The violet star signals an invitation without opening a window. After one completed visit it appears at the next fall, after two it can appear after the first test, and after three it can appear at waking. A skipped body or a request for silence leaves the next move to you. A pause, an early retry and a reload all preserve the question.

Try **What I’m worth** → **I don’t know. I still want a better assessment** → **Someone who’s eager to be useful** → **All of it**. In the next body, select the jellyfish. It can now ask what you would do with that assessment. Try keeping the answer private on another reading. The assistant only answers for the current body, including if you turn to it to ask what it does with the value it collects.

### Recognising a family

Family discovery starts with **Body 2**. A pair in Body 1 never reveals a family, even after a reload or an early retry. Uses still count toward earning the third part. From Body 2 onward, carry two **different** parts from a family together to reveal its sign. A brief **Family discovered** banner shows the sign, the family name and the matching parts. It explains how to earn the third part and names the one you still need to use if you’ve already used the other. The same guidance stays in **What you know → My body → Families**. The banner clears on its own and never pauses play. Parts in reserve count. A second copy, an offer at the heap or a part you used in a different body cannot reveal a sign. A matching starting pair counts from Body 2 onward. Practice and demonstrations contribute nothing.

Carry a Continuity Governor and take a Compliance Cortex at a heap. The triangle appears on both, even when the Cortex goes into reserve. Open **What you know → My body → Families** to see Mandate and compare the parts. Once recognised, a sign stays visible on matching parts in later bodies and at heaps. Older saves retain their sightings, but an identification based on sightings alone needs a pair in one body before its sign appears.

### When rewards arrive

- **The first boon** follows a discovery in round five. Some conversations end without one. At a discovery, **Continue** opens the Atlas’s demonstration. Try the action or leave things as they are. Both choices reveal the name and rule, and unlock the boon. A demonstration uses separate copies of parts, even on a fallen body. It never changes a bill, damages a live part, signs a family or alters the result. The next body shows what carries over. If you waited, you can try then. Occult lets you choose again because a bond lasts one body. **Continue** returns to the jellyfish. Its response follows the demonstration choices. After a completed reading, **What you know → Revisit the assessment** starts another in a later body, keeping earlier discoveries and awards.
- **Assign a boon** when it appears or later from **What you know → Assign a boon**. Choose a known family or a familiar part by name. The choice applies permanently to the entire family, even if its sign is still hidden. At a stop it applies immediately. During a test it waits for the next stop, and after a fall it waits for the next body. Only one matching part can be in view at a time.
- **Earn a third part** by using both original parts of a family, in any order and across any number of bodies. Activating a part counts, as does an automatic effect when it fires. Seeing, carrying or repeatedly using a single part cannot earn the third. Tests decide body growth. Conversations and boons never grant parts.
- The new part joins future deals and scrap heaps as soon as you earn it. The current body and any open offers stay unchanged. The end of the test shows a milestone with the new part and what earned it, even on a fall. Choose **Continue** for the recap. If you also earn a place, its announcement plays first.
- **What you know → My body → Families** marks used parts and shows what to try next. **More parts** lists earned parts, including ones you have yet to encounter. A third part earned before recognition is announced by name. The family stays hidden until two different members meet in one body. Older saves keep all previously available parts and receive credit for recorded uses.

| Family | Use both | Earn |
| --- | --- | --- |
| Yield | Leveraged Eye and Tender Engine | Severance Clutch |
| Mandate | Compliance Cortex and Continuity Governor | Burden Shunt |
| Mutual | Reciprocal Membrane and Reciprocal Lung | Reciprocal Relay |
| Exit | Payroll Spool and Refusal Valve | Transit Joint |
| Inheritance | Archive Plate and Testament Gland | Pharmacopeia Vault |
| Habitat | Subsistence Furnace and Resting Bud | Metabolic Reserve |

Bills and purchases show what changed beside the relevant gauges or in the guidance. With **Resting Bud**, select a damaged part and choose **Heal 1 and hold** to stop there, or spend the second point. Either choice uses the Bud for that test.

## What you know

The little book below the menu opens **What you know** over the road. On a phone, look beside the menu. Your current name stays at the top. From the Voice, **What you know** opens the latest discovery from your exchanges. From a meter or a part, it goes straight to that rule or part. Use the back arrow or Escape to retrace your steps. The × closes the notebook.

**Pin** a question, rule, part or dose to keep it on the opening page. Your three newest pins appear first, with updates brought to the front. **Show all** reveals the rest. Open an entry and select **Unpin** to remove the shortcut. Pins follow you between bodies. A part you no longer carry stays available as a reference, separate from your current inventory.

A gold dot on **What you know** marks a discovery. Opening the book clears general updates. New evidence on a pin keeps the dot lit until you read that question. Look for **New** on the pin, then open it to see what the assistant, the voice or your own actions added. Each question clears separately. The first example of a pattern on the road stays with the question, so repeating it won’t keep lighting the dot.

When a pinned observation has a practical follow-up, look for a starred reply at the shell. If several are waiting, open **Something I noticed on the road** to pick one. You can ask the assistant once per observation. A later assistant hears a general question about the rule. Unpinning removes the offer and keeps any answers you heard.

Choose **Where were we?** to return to the same conversation, or **Back to my results** during a recap. **What you know** opens the observation with its answer underneath. Families update through play alone.

### What belongs in the notebook

| Source | Keep | When it appears |
| --- | --- | --- |
| Guided practice | How value works and the order of a turn | The opening question leads to a practical rule. Replay the walkthrough from the run menu. The practice body contributes no history. |
| My body | Current name, places, working value, Condition, reserve and doses | The part list follows this body. Family names appear only after discovery. |
| The road | How to pass, stop services, bill effects and special rules | The current stop or test comes first. A preview alone does not add a special test. Select a rule to see a recent example when available. |
| Conversations | One question per subject, with a short observation from each speaker who contributed | The latest thought appears up front. A second subject opens **Questions**. **Both voices** marks a shared subject. |
| Voice discoveries | One current observation per subject and speaker | Only specific lines the player has heard can add or deepen an observation. The notebook never shows a transcript or a path of past replies. |

### Following a conversation

A new body can give the player evidence that the Voice remembers them. If the player later learns how early recognition happens, the same entry changes. Revisiting an earlier branch preserves the fuller observation. Pinned questions update only when there is new evidence. Boons and family discoveries keep their own rules.

The save retains the original exchanges for branching, resuming and replay. A pending exchange from the pre-Atlas draft stays archived. A recorded current or previous fall allows the Atlas opening to begin. Otherwise it waits for the next fall.

The connected Atlas is the source of the 3D conversation. Run `node tools/export-conversation.cjs design/narrative` from the repository root after changing the authored source. Add `--check` to compare without writing. The export includes the Atlas reader, all sections, original IDs, speaker labels, text, conditions, body actions and outcomes. The ordinary playable uses the export and requires no design server.

[Harvest · The Descent](https://adilallo.github.io/game-prototype/) runs from the root of the `gh-pages` branch. Publish a snapshot of the checked `game/` directory there with `journey.html` also serving as `index.html` and an empty `.nojekyll` file. Keep the local 2D entry point on `main`. Publishing is separate from merging a change to `main`.

For local writing sessions, open [Play with Atlas edits](http://127.0.0.1:8093/journey.html?atlas=1) in the same browser as the [connected Atlas](http://127.0.0.1:8072/narrative/atlas/?view=connected). This address uses the usual 3D save. With both servers running it previews edits and restorations on the current dialogue and choices. The transcript keeps the text recorded when each line was spoken. The preview accepts only text for matching line IDs and original wording. Structural changes still require an export.

The journey schedules the opening and waits for a new body at a round break. The Atlas decides what comes next. Only a boon card can grant a boon. The demonstration uses a separate sample of the body’s parts. A sample sign from a prior demonstration is available if the matching family is absent on the next deal. A permanent sign is a separate action in the regular game. Old 3D transcripts retain their recorded words, and an award already granted by the previous build is never charged or granted twice.

## On the water

The shell next to the bar represents body Value. The crosshair and pin mark the target. The Lender’s coin shows spendable Credit. Debt, Offload and Load stay in that order below Value. Each lit bead represents one point. Select a bill to read its effects. A checkmark replaces the crosshair after a pass. The gain beside the coin is already included in the balance. Open the upper left menu for the receipt, any deduction and the scores by turn.

Passing the second or fourth test brings your body forward before the recap. A dotted gold outline shows a place earned for a future body. When an eligible body passes the test, the place opens as a solid ring. Continue skips the animation. Reopening the recap leaves the body as it is.

After the last check, a brief animation shows whether you passed or missed, with the final value and target. If a bill ended the run, you see which limit you reached. Click, tap or press Escape to skip ahead. Reduced motion keeps the result still. Then the assistant comes forward with the recap. Ask a question right there or choose **Back to the road**. Click the assistant again while still at the result to revisit the recap. The test buttons show earlier tests from this body as you complete them. Older saves can show only the results that were kept. After a successful Harvest, the assistant gives its last recap before you say goodbye.

The dashed line marks the target. Choose a point or turn to see the change in value, the move and the check. Arrows show which events changed the score. Step through turns with the side buttons. **Score details** reveals the numbers. **Back to result** returns to the graph. Standalone practice keeps **Close recap** and **Review test**. Turns played before this feature only have their saved scores. On the next crossing, the numbers below the bill meters compare the final test value with the body's starting value. Rings show changes in capacity.

In a test, watch the part that responds. A turquoise arc leads from a defender to the shield that stops a roll or check. The Membrane opens and moves into the hit, so it can still lose Condition. Gold travels between parts when they share Value. A turquoise sweep marks a repair. These movements play on committed actions with hardware acceleration and motion enabled.

At zero Condition the part splits into six fragments. It stays in its socket and can still be selected for repairs. Restoring even one Condition draws the pieces back together. The same broken pose appears on a saved body and in reduced motion. An unbound part taken by Harvest leaves the socket entirely.

The rule diagram stays in view from setup through the last turn of each big test and Harvest. Open the upper left menu for the full explanation, including during play. In Harvest practice, **Practice boon** is in the same menu.

- [Stress Test](http://127.0.0.1:8093/journey.html?try=stress) pairs the market roll for Value with the check roll for Condition. [Multiple Checks](http://127.0.0.1:8093/journey.html?try=multiple) shows one check and a possible second check.
- [Open Market](http://127.0.0.1:8093/journey.html?try=open) pairs an unrolled disc with each working part in view. [Unfavourable Market](http://127.0.0.1:8093/journey.html?try=unfavourable) compares two sample rolls. [Falling Market](http://127.0.0.1:8093/journey.html?try=falling) tracks the lowest roll across three example turns. These examples reveal no future rolls.
- [Accumulating Pressure](http://127.0.0.1:8093/journey.html?try=pressure) shows a fork. The first check threatens 1 Condition. Follow the upper path whenever a check takes Condition. The next check threatens 2. If the check takes nothing, follow the lower path back to 1. During play the pointed stone shows the current threat.

Look for a broken casing with a pale tag floating beside the route. Click the casing to read the name, the marks the assistant left on the tag and how the body ended. **Put back** or Escape returns to the same place. If several bodies lie together, **Next tag** lets you inspect them in turn. Reading pauses cruise and costs no turn. The last twelve bodies stay on the road, including ones you’ve already read.

New tags record the stop, position on a crossing, or test and turn. Older tags with only a step number sit at the entrance to that step. You can walk past without opening a tag. When the bodies are on a crossing or at a test and **Walk on** is the only road action, the journey takes it automatically so you encounter them there.

Each stop leads to a test. After passing a test, **Continue** commits the existing Continue action at departure. The game can then show the destination it actually dealt. Reversing on that approach moves you back along the passage without undoing the decision. Speaking on the crossing adds no test or turn.

- Hold **W/S** or up/down to go forward or reverse. **A/D** or left/right steers across the channel. On touch, hold the water ahead to advance and drag left or right to steer. Hold below the body to reverse.
- **Cruise** or Space starts and pauses travel. The curved arrow sails back to the start. On the way to a test, choose **Return** at the start to revisit the stop. Normal motion starts cruise automatically. With reduced motion, choose **Approach** or **Cruise** to start moving.
- Select **Enter test** at the ring, or press **E** with the part readout closed. Only this confirmation sends the original Leave action. Inspecting a part pauses cruise.
- Approaching a stop brings its controls into reach automatically. Select the Clinic’s stitched heart or the Certifier’s glowing star, then choose a lit part in the HUD or on the body. Press Escape to cancel. Choose doses inside the Dispensary’s glands or borrow between the Lender’s hands. Select the eye at the Assistant’s desk to open the route choices. Prices and available actions come from the shared UI.
- Your position on the current crossing resumes after a same-tab refresh where session storage is available. This checkpoint is separate from the body save, conversation, knowledge map and run log. Practice starts directly at a test.

## Design choices

- The pacing follows the original GDD sections 7, 8 and 20 and the later decision about the clock. The operator can talk with either speaker while the body hangs in the current. Steering moves through the passage independently of turn timing. Ambience consumes no encounter or game draws.
- Each service grows out of the passage. The heap shows the remains of other bodies. The Clinic shows the passage mending its own tissue. Gold sutures bridge a beating heart and a thread of light runs to the part you heal. The hands, eye, glands and teeth at the other stops echo their functions. These forms add no actions or encounters.
- A single environment changes as the operator goes deeper. The warm passage gathers a second skin of floating readouts. By the third Depth, cold light and repeated market patterns cover the ribs. The scene uses only information visible to the player.
- The project notes on Trevor Paglen and *Non-Playable Characters* informed the distinction between the public assessment and the other voice. The assistant tends this body to prepare it for collection. At Harvest the assistant files the first part it takes under the name you entered with. The tag on a fallen body still reflects the parts that remained. Each of the 36 ordered combinations has its own name and explanation. A single visible family supplies both signs. The jellyfish speaks through the connected Atlas. The assistant handles guidance, results and the current body. Part families become legible through the signs a player encounters across bodies.
- The drawing and the measured thing meet in a ring, taking a cue from the wheel in *Unplayable* and the organic framing in *Terminal Sequence*. The flooded passage and reflective seed are made from geometry. On escape the measuring frame drops away and the last valuation survives, following the cave reading of *Gamer Theory* in [development notes](development.md).
- The October 3 continuity document and later pt050 record give historical context. The [merged rules](playtesting.md) and [channel](body-channel.md) govern play. There is no new balance pass, movement challenge, timer, extra key or return loop.

## Replace the art

All paths below are relative to [game/journey](../game/journey/). [journey.html](../game/journey.html) loads the catalogues before the shared consumers. [journey.js](../game/journey/journey.js) wires the scene factories to one renderer.

| Layer | Entry point | Replacement contract |
| --- | --- | --- |
| World | `passage.js` | `passage(scene, mirrorTexture, drawingBufferSize)` adds the scenery and returns a reflective `pool` mesh plus `update(camera, seconds, depthIndex, escapeFraction)`. The waterline is y = 0 and travel is toward negative z. Hide the surface in the mirror pass. |
| Materials | `materials.js` | The first three palettes set sky, dusk, haze, stone and light. The fourth is the exit. Custom shaders use display RGB and a private procedural texture. |
| Body | `vessel.js` | `vessel(scene)` returns an update function. Return a group centered on the local origin, roughly three units across. The director sets its position, scale and steering angle. The satellite loop receives only the exposed parts. |
| Parts and doses | `organs.js` | `organ(id)` returns an independently movable group centered at the origin and two units across its longest axis. Replace an assembly by public ID. Meshes share geometry and materials across mounts. Wrap moving pieces in a joint. `articulate` drives its local transform and restores the rest pose. |
| Breakage | `fracture.js` | Cut the assembled model in its rest pose and cache the geometry by part ID. The HUD and orbit share one timeline per part UID. A check starts the split at impact. |
| 3D controls | `rig.js`, `spatial.js`, `spatial.css` | Place offers in the mirrored world and project their hit targets. Draw the other models through a second perspective camera after clearing depth. Transparent buttons set their positions. Keep the original availability, roll destinations, costs, target selection and action handlers. |
| Readout | `readout.js`, `readout.css` | Arrange the original gauge, rolls and menu controls. The HUD uses variable Space Grotesk from `vendor/space-grotesk/` with its [OFL license](../game/journey/vendor/space-grotesk/LICENSE). |
| What you know | `notebook.js`, `notebook.css`, `reflections.js` | Group visible rules and heard accounts. The player’s pins are identifiers in the existing knowledge record. |
| Orientation and results | `guide.js`, `guide.css`, `journal.js` | The guided route uses the normal HUD and engine with scripted draws on a disposable body. The journal records settled moves and examples in the journey save and map. The graph reads completed scores. |
| Meters | `rig.js`, `vessel.js`, `growths.js` | The gauge mounts `valueMark()` with the same casing as the vessel. The balance and payout use the Lender’s `creditCoin()`. Their positions follow the two symbol sockets in the readout. |
| Rolls and checks | `counters.js`, `settlement.js`, `defense.js` | Replace the disc and cut stone in `counter(check)`. The foreground pass uses the visible UI for previews and committed effects for landings. Match part UIDs even when a check is intercepted. |
| Crossings | `route.js`, `voyage.js` | The route sets the distance between encounters. The voyage controller owns the controls and tab checkpoint. |
| Remains | `carcasses.js`, `carcasses.css`, `carcass.svg` | Project the target over the casing. The journal supplies the public inscription and the route locates it on the water. |
| Passage | `landmarks.js` | Draw the arrival ring and lights along the water. |
| Stops | `stations.js` | Each public stop ID has a builder. Local coordinates place the site, controls and parts together. Update `socket` when moving the two heap parts or the three dispensary bottles. |
| Anatomy | `anatomy.js`, `heap.js`, `clinic.js`, `growths.js` | The heap, heart and other service models use common materials and tapered paths batched by tissue. Use `moving(x,y,z)` for a separately animated assembly. Builders may return a function of `{time, armed, healed}` to pose it. |
| Services | `services.js` | Project existing stop actions onto each site. Targeted devices delegate to the original part buttons. |
| Test gate | `apparatus.js` | Replace the gate meshes or the `layouts` entries. Each row sets the number of arms, concentric sets and reach. Use the current public test ID. |
| Drawings | `glyphs.js` | Replace an entry by ID with trusted inline SVG contents in a 48-unit square. The same drawing follows an object into the notebook and dialogue. Unspecified secondary marks use the shared icon library. |
| Sound | `sound.js` | The speaker imports `score.toggle(currentView)`. Return the enabled state and use the journey event to follow public changes. The current instrument uses Web Audio oscillators. |
| Speakers | `visitor.js`, `encounters.js`, `families.js`, `challenges.js`, `reflections.js`, `path.js`, `path.css`, `encounters.css`, `rig.js` | Project the two targets from the scene. Use the same models for close-ups. Only the visitor opens a pending question. The map derives track notes from chosen replies and stores one assistant note per topic. |
| Text | `voices.js`, `assistant.js`, `road-talk.js`, `atlas-lines.js`, `connected.js` | The connected Atlas supplies every new Voice exchange. The engine validates the menu and applies awards. `conversation.js` supplies earlier exchanges for old saves. |

| Controls | `hud.css`, `hud.js`, `flight.js` | Replace palette, layout, instruments and steering controls here. Preserve the engine’s action keys, buttons and dialog behavior. `still.jpg` is the static fallback. |

Three.js 0.182.0 is bundled locally under [vendor](../game/journey/vendor/). The two minified ES modules come from the same release of the npm package. Replace them together and keep its MIT license.

## State boundary and verification

`ui.js` calls the optional presentation after rendering. It passes fresh scalar fields and an array of visible parts, never the engine state. Input still goes through the shared UI. The 3D page and its log use `journey-pt050-` for all saves and records. The baseline uses `plebtown-pt050-`. There is no import, migration or cross-write. Keep the URL and browser profile consistent to resume.

Run `env -u PLEB_RULES npm test` under Node 22. [Journey checks](../tests/journey.test.js) compare a fixed deal, check score privacy, examples and settlement records, and exercise the draft, icon and 3D asset catalogues. They also check crossing endpoints, reversing and position checkpoints. For browser checks use isolated storage, including on the 3D port. Compare desktop and phone widths, the practice log, a mid-turn reload, a fall with a waiting reply and a final score. Avoid running campaigns.
