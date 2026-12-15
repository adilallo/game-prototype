# Development

## Follow a move

1. [data.js](../game/data.js) defines the parts, stops, dialogue, big tests and rule settings.
2. [engine.js](../game/engine.js) creates a body with `newRun`. The interface asks `legalActions` for choices and passes one to `apply`. The engine also runs in Node.
3. [ui.js](../game/ui.js) draws the resulting state, handles input and saves progress. [style.css](../game/style.css) handles layout and motion.
4. [testlog.js](../game/testlog.js) records completed attempts from observed state and public events. [log.js](../game/log.js) filters and exports those records. The browser keeps this information locally.

## Checks

Run `npm test` with Node 22 and default rules. Clear any local `PLEB_RULES` override first. This suite uses synthetic cases and in-memory storage.

- [Rules](../tests/rules.test.js) covers parts, bills, openings and encounters with fallen bodies.
- [Big tests](../tests/bigtests.test.js) covers scheduling, damage, prices, part effects, Harvest removal, bound parts, escape and save compatibility.
- [Page](../tests/page.test.js) draws fixed states, clicks actions and reloads across six tests, three Depths and both visibility states.
- [Log](../tests/testlog.test.js) checks practice isolation, storage failures, duplicate entries and cross-tab updates.

For interface work, also check the game and log in a browser at phone and desktop widths. Use an isolated profile for test progress. Keep version 50 storage keys stable across title changes. A seeded link starts a run, so use the plain address to resume.

## Import record

The local archive contains the original `prototype/pt050-six-big-tests/`. The December 14 matched comparison identified these SHA-256 hashes at import.

| File | SHA-256 |
| --- | --- |
| engine.js | `95c2ef94097aba952254f72ece6f2f9abb7066fd47787d7e9225decb2e5e0d19` |
| data.js | `88c5095005a1bf592e098836751ecca43db7be8e78e5772da350255ab8ad2121` |

The original build names remain in provenance, storage keys, code comments and earlier design citations. The player-facing title and CSV filenames use the working name.

Historical builds, handoffs, research, human runs, seed registries and simulation programs remain in the local archive. The fixed scenarios were extracted from the earlier test harnesses so ordinary tests never start a bot campaign. Protect human and reserved seeds. Any future simulation needs separate authorization and the complete up-to-date exclusions from the archive.
