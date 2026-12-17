# Development

## Follow a move

1. [data.js](../game/data.js) defines parts, stops, legacy dialogue, big tests and rule settings. See the [Body channel guide](body-channel.md) for current dialogue, provisional lines, traces and migration.
2. [engine.js](../game/engine.js) creates a body with `newRun`. The interface asks `legalActions` for choices and passes one to `apply`. The engine also runs in Node.
3. [ui.js](../game/ui.js) draws the resulting state, handles input and saves progress. [style.css](../game/style.css) handles layout and motion.
4. [knowledge.js](../game/knowledge.js) builds the map from encountered facts. New rules wait in `arrivals`. When a test ends, `settle` saves one `recap` for that run, seed and step, even if empty. Reloading preserves an open recap. Later messages cannot reopen it. The separate `recent` list keeps map dots until the player confirms those clues or unfolds their pin. [knowledge.css](../game/knowledge.css) shares the palette of the road and Messages.
5. [testlog.js](../game/testlog.js) records completed attempts from observed state and public events. [log.js](../game/log.js) filters and exports those records. The browser keeps this information locally.

## Temporary art direction

[icons.js](../game/icons.js) holds the temporary SVG objects. The reflective player bust takes its cue from the Terminal Sequence character selector. The same object follows each stop, test and track across views. Shared metal, glass and pearl gradients can be replaced together. Use the 48-unit view box to replace individual drawings without changing interactions. The six family signs remain flat and separate so role, family and individual part can be read independently.

The eventual HUD includes the entire playable interface over a 3D journey. Whether the player walks or moves automatically remains open. The prototype uses its existing status strip to preview relevant bills. A preview does not add a discovery. Once incurred, a bill stays visible through the saved knowledge record.

The backdrop in [game/art](../game/art/terminal-study.png) is the existing depth 3 Terminal Sequence reference study, copied unchanged from `depth-3-reference-v2-terminal-sequence.png`. It is a placeholder for the art pass. Replace `--world` in [style.css](../game/style.css) to swap the still. Keep text and controls out of the image. A centered crop must work in both portrait and landscape.

On the road the System measures the body in public. [Terminal Sequence](https://andydilallo.com/terminalsequence-game/) keeps its objects inside an organic frame. The [Unplayable](https://andydilallo.com/unplayable/) manual groups symbols around a central wheel. In this prototype the landscape surrounds the portrait and new discoveries gather around it. On escape the landscape comes forward. The last valuation remains beside the same portrait. This is the visual cue for the cave in McKenzie Wark’s *Gamer Theory*, Agony §§006–007. There is no additional test or return loop.

## Checks

Run `npm test` with Node 22 and default rules. Clear any local `PLEB_RULES` override first. This suite uses synthetic cases and in-memory storage.

- [Rules](../tests/rules.test.js) covers parts, bills, openings and encounters with fallen bodies.
- [Big tests](../tests/bigtests.test.js) covers scheduling, damage, prices, part effects, Harvest removal, bound parts, escape and save compatibility.
- [Page](../tests/page.test.js) draws fixed states, clicks actions and reloads across six tests, three Depths and both visibility states.
- [Body records](../tests/records.test.js) covers final names, bills, lost parts, legacy news, retention and reading once. The page tests also compare the rendered tag with the final name and exercise incomplete records.
- [Body channel](../tests/channel.test.js) covers timing, capacity, canvas examples, partial replies and version 50 migration.
- [Knowledge](../tests/knowledge.test.js) covers the visible rules, discovery markers, prior bodies and unread messages.
- [Log](../tests/testlog.test.js) checks practice isolation, storage failures, duplicate entries and cross-tab updates.

For interface work, also check the game and log in a browser at phone and desktop widths. Use an isolated profile for test progress. Keep version 50 storage keys stable across title changes. A seeded link starts a run, so use the plain address to resume.

## Saves and fallen bodies

At a fall, `end` refreshes the System’s name after the loss or bill change. `leaveBody` stores the displayed title, word groups and standing in `tag` alongside a plain `name` fallback. A null piece is a gap. The persona replaces the entire headline and word list. The displayed language is fixed at death. The reader uses no part lookup, new persona draw or gameplay randomness to render a tag. The existing encounter draw still selects among unread bodies.

Keep version 50 and the original storage keys. Plain and incomplete records use the available text. Never infer a missing distortion from the new body. The encounter marks one record read on arrival. The latest twelve records remain, including those read. Escape adds none. Practice never writes bodies to the main save. A legacy completed return or queued `harvest` message can still say that a body passed and was taken. A new Harvest pass wins and a miss generates a fall.

## Rule references

Run `npm run test:design` for the [decision tree](../design/decisions/tree.json) and independent dialogue checks. The viewer shares [tree validation](../design/decisions/tree.js) with the tests. Earlier entries inherit the nearest ancestor’s `today` reference unless they specify one. Preserve historical IDs, sources, dates and quotations when adding current rules.

See the [playtest guide](playtesting.md#harvest) for collection timing and the [parts and road review](parts-and-road-review.md) for deal comparisons. A saved Harvest turn without a tie draw keeps its original aim through that turn. New turns use the saved tie draw when the highest values are equal. Use separate browser storage and ports for each active checkout.

## Import record

The local archive contains the original `prototype/pt050-six-big-tests/`. The historical December 14 matched comparison identified these SHA-256 hashes at import. It predates the Harvest. Later edits in this repository change the hashes.

| File | SHA-256 |
| --- | --- |
| engine.js | `95c2ef94097aba952254f72ece6f2f9abb7066fd47787d7e9225decb2e5e0d19` |
| data.js | `88c5095005a1bf592e098836751ecca43db7be8e78e5772da350255ab8ad2121` |

The original build names remain in provenance, storage keys, code comments and earlier design citations. The player-facing title and CSV filenames use the working name.

Historical builds, handoffs, research, human runs, seed registries and simulation programs remain in the local archive. The fixed scenarios were extracted from the earlier test harnesses so ordinary tests never start a bot campaign. Protect human and reserved seeds. Any future simulation needs separate authorization and the complete up-to-date exclusions from the archive.
