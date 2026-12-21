# Bring Two voices into the playable

> Historical handoff. For the current direction on both speakers, player interaction, Opacity and narrative resolution, use [The voice and the player](../../design/narrative/voice.md). The suggested ending remains exploratory.

December 15, 2026 · Implementation handoff from Andy’s narrative session

**Goal** — Play the real game with the canvas’s two voices, optional conversations, finite branches, boon awards and test-based body growth. A player can ignore every message and still escape by passing the Harvest. Another can begin a reply after a fall, finish it in a later body and see that choice affect future conversations.

Use provisional text. Andy will develop the four stories separately after this works in play.

## Start with the live reference

Read [AGENTS.md](../../AGENTS.md), [development notes](../development.md) and [playtesting guidance](../playtesting.md). Check the assigned playable checkout and its status before editing. Preserve parallel changes to parts, stops, tests, Harvest and records.

**The full reference currently exists in the working directory at** `/Users/Andy/Documents/GitHub/game-prototype/design/narrative/` **on** `codex/narrative-progress`. At handoff, HEAD is `6c45cef` and several canvas files are modified or untracked. A fresh checkout of that commit misses them. If working elsewhere, read the files directly from this path. Leave Andy’s working files intact.

Run `npm run design` from that repository root and try [six bodies](http://127.0.0.1:8072/narrative/?example=six#map), [a delayed message](http://127.0.0.1:8072/narrative/?example=delayed) and [a callback](http://127.0.0.1:8072/narrative/?example=callback#map).

| Reference | What to carry over |
| --- | --- |
| [Two voices guide](../../design/README.md) and [journey.js](../../design/narrative/journey.js) | Event order, body limits, contact timing, channel state and history |
| [scenes.js](../../design/narrative/scenes.js) | Current `dialogue → deal → options → resolve/advance` logic, including reply IDs, ordering and history |
| [canvas.js](../../design/narrative/canvas.js) and [tree.js](../../design/narrative/tree.js) | Player interactions and the detail needed to reconstruct choices |
| [check.js](../../design/narrative/check.js) | Fixed examples and expected behavior for parity tests |

This assignment supersedes the earlier [timing proposal](04-narrative.md) for integration. Skip the legacy comparison, including dialogue-driven growth and old replay modes. Keep simulated results, map, branch previews, rewinds, layout controls and scoring labels in the design tool. The playable runs from `game/` alone via `npm start`. Port the current rules into that one implementation without runtime dependencies on the design server.

## What the player experiences

Replace the mandatory later-body conversation before the first small test. Remove its scheduled prompt, scoring and fallback awards from new play. Use **one Body channel** accessible during play, between tests and after a fall. Report the settled game result first. Keep it visible when a message arrives. The player can always proceed without replying.

- **System assistant** — Help the player keep valuable parts working. The System genuinely helps build the body it will eventually harvest. Keep the tone routine. Give brief notices on waking, changes in capacity or future eligibility, falling and escape. Leave ordinary results in the log. Offer occasional relevant advice and a single-answer help action with no branching or rewards. Show assistant history for this attempt only.
- **First-time guidance** — Show tips directly on screen at the introduction, first big test approach, first growth heap and Harvest approach. Remember each tip across bodies and reloads. Keep tips outside the transcript.
- **Unrecognized communication** — Flag the unidentified interruption once. Use that same sender label forever, including history. Never display “Entity” or have the assistant discuss the replies. Let players recognize the recurring voice through its presentation and memory of their answers.
- **Read, answer or choose Later** — Keep a single waiting message. Opening it reveals the original question. Closing it restores assistant controls. Preserve unread, read and partially answered states across tests, attempts, bodies and reloads. Never replace it or queue missed prompts. Retain opened questions and replies across bodies.

## Growth comes from passing tests

Use actual settled test results. Test numbers below are one-based. In [engine.js](../../game/engine.js), `s.step` starts at zero.

| Event | Current body | Future bodies |
| --- | --- | --- |
| Wake | Open three places. Freeze this body’s limit at the highest qualification already earned. | Initial qualification is three. |
| Pass test 2 | Open the fourth place only if eligible at wake. | Qualify for four permanently. |
| Pass test 4 | Open the fifth place only if eligible at wake. | Qualify for five permanently. |

Both qualifications can be earned in one body that stays at three. The next starts at three and must pass the tests again to expand. Grant a growth heap exactly once per actual expansion. Preserve the opening heap. Update capacity previews and notices to distinguish “open now” from “next body”.

Replace run-count capacity logic around `ceilingByBody`, `slotsAt`, `slotsOf`, `finishTest` and `reachStop`. Preserve unrelated late-part availability and explicitly retain the five-place Harvest practice setup.

## When the voice reaches out

Follow `journey.js` for exact event order and random draws. First ordinary contact comes on the first real fall. For later bodies use a stable layout and body number to choose one opportunity independently of gameplay randomness. These are opportunity weights.

| Weight | Opportunity |
| ---: | --- |
| 35% | Pass the test where the previous body fell, before Harvest. |
| 25% | Follow up on an earlier exchange with at least one newer completed exchange. Prefer an unscored mention of a still-open track. Use each source exchange once. |
| 15% | Ask a question at an ordinary pause. |
| 25% | Wait for the fall. |

For follow-up and pause, draw one of tests 1, 3 or 5. Skip a match with the previous fall position. If an early opportunity fails, fall remains the fallback. An early delivery uses the ordinary contact even if answered immediately.

The first actual opening of places four and five can each send an extra message once per playthrough. Mark the opening used even if a pending message prevents delivery. Give first openings priority. Wait for all first openings available to this body before trying ordinary early contact. Leave a full intervening test between non-fall contacts. Falls bypass spacing. Cap deliveries at two per body, including growth. Stop sending after all tracks resolve or the player escapes.

## How an exchange changes the story

- Generate one to four replies using the canvas rules and full completed history. Preserve the choices offered at each step. For example, [Glitch → Mask → Ghost](http://127.0.0.1:8072/narrative/?example=route#map) narrows from four options to three to two. Ghost alone gets one point. Opening, leaving and intermediate replies award nothing.
- The first boon takes two points on one track. If the first two landings differ, the third exchange lands on one of those two. Later boons require three points each. Keep earlier points.
- Point one starts the track. Point two fixes A for a direct route or B if the player crossed another track in that exchange or used a resolved callback on point one. Offer endings 1 and 2 on the reached branch. The first boon combines middle and ending. Later boons separate them. Each of A1, A2, B1 and B2 awards that track’s same boon and closes it.
- After the first boon, connecting two open tracks gives no point and changes the next opening. Allow each unordered pair once. A closed track can appear as an intermediate callback once per remaining destination, at most one callback per exchange. It cannot be the landing. Preserve meaningful choices with one track left. After four resolutions the assistant and game continue.

Map canvas IDs 0–3 to the existing tracks in [data.js](../../game/data.js) in order. Mask uses `worth`, Ghost `unseen`, Glitch `twice` and Occult `bind`. Award once on completion. Let the player assign each earned boon separately and later, retaining all unassigned awards. Use the playable’s `signsOpen` eligibility and fallback with one shown part per boon-bearing sign.

## Integration decisions and safeguards

The following are proposed defaults where the canvas simplifies real play. Document any adjustments.

1. **Safe actions.** Trace `turningAt`, `startTurning`, `applyTurning`, `applySign`, `legalActions` and `apply` in the engine and `inboxOpen`, `inboxSheet`, `turningStage` and `sync` in [ui.js](../../game/ui.js). The engine currently blocks actions after a loss. Permit only channel and award actions there. They must never start a test, settle again, advance a draw, alter a fallen body or duplicate a result or log. Apply assignments to future tests only. Keep the win final.
2. **Body identity.** Treat an early abandonment marked `over.nobody` as a retry with the same timing. Use the engine’s counted losses for later abandonment and bill failures. Record where play actually ended. Never invent a passed test.
3. **Persistence.** Migrate version 50 saves additively. Preserve storage keys, drawn turns, qualifications already available, earned and pending awards, signs, old transcripts and completed records. Let an in-progress legacy conversation finish once before switching. Avoid fabricating past choices or awarding twice. Keep practice isolated.
4. **Future writing.** Separate mechanics from a provisional text catalog with stable IDs for triggers, prompts, replies, callbacks and distinct endings. Use readable, distinguishable choices without inventing lore. Record the layout, source event, sent and reply bodies, offered IDs, selections, references and outcome. Preserve special choices such as `end2:t` and connections. Make the trace inspectable in development so we can follow a real exchange back to its lines.

Keep the existing Harvest victory condition, fallen-body records and other game rules intact. No keys, required boon count, new endings, balance tuning or bot campaigns.

## Verify and report

Use hand-built fixtures and isolated browser storage. Protect player saves, evidence and human or reserved seeds.

- Compare the six-body example with the canvas, including seven exchanges and Mask and Occult awards. Check all timing types, missed opportunities, spacing and message limits.
- Reload mid-reply, defer across a fall, finish on a loss screen and assign later. Check old saves, repeat clicks, unchanged gameplay draws and a single completed record.
- Exercise both first-boon paths, connections, callbacks, the last track and silence. Verify both qualifications in one body, later expansion heaps and a Harvest win with the first message unread.
- Run `npm test` under Node 22 with `PLEB_RULES` unset and `npm run test:design`. The design checks include a comparison against the old playable conversation. Preserve that historical coverage with a fixed fixture if needed and add current parity checks. Check game and log at phone and desktop widths.

Return launch instructions, a short playtest route, checks and any migration decisions. Point Andy’s narrative session to the text catalog and one example trace showing exactly which lines a player saw.
