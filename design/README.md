# Design tools

Run `npm run design` from the repository root. These views are separate from the playable and its saves.

| View | What to look for |
| --- | --- |
| [Decision tree](http://127.0.0.1:8072/decisions/) | Open a box to read a choice and its consequences. Filter by status at the top. |
| [Animated scene studies](http://127.0.0.1:8072/trajectories/) | Try the [four proposed arcs](trajectories/README.md) across bodies. Isolated from the Atlas and playable. |
| [Connected conversation](http://127.0.0.1:8072/narrative/connected.html) | Play through a first boon and the next body, review the transcript or [edit the connected map](http://127.0.0.1:8072/narrative/atlas/?view=connected). |
| [Two voices](http://127.0.0.1:8072/narrative/) | Read the individual exchanges or try the replies. |
| [Text map](http://127.0.0.1:8072/narrative/atlas/) | Edit a line and see its direct connections. |

The [decision tree](decisions/tree.json) records design work through December 12, 2026. Its statuses reflect the builds cited at the time. Source paths in the entries refer to the local archive. For the current game, check [the rules](../game/data.js) and [engine](../game/engine.js).

To update the tree, edit the JSON. Each node needs a unique stable ID, a parent ID (null for the root), a label, a line of explanation, a status and a source. Sibling order follows file order. Update the date and reload to check for missing parents, duplicates and unknown statuses.

## Two voices

Start with the [connected conversation](http://127.0.0.1:8072/narrative/connected.html). Its [graph](narrative/connected.js) draws on the individual exchanges in [framework.js](narrative/framework.js). Shared words use the same browser edits in both maps. [The voice and the player](narrative/voice.md) holds the author’s direction and references. This draft tests the words and the relationship between speakers. Gameplay and reward timing remain separate.

**All lines** shows every reply beside its alternatives. **Try replies** lets you choose one. What the player says about the fall affects the voice’s answer in another body. [Review the exchanges](narrative/playthrough.md).

Double-click a card in the Atlas to edit it. Edits are local to the browser. Open reading views update in place. Use **Edits** to review or download your changes. Edits tied to retired wording remain in the download. Earlier tab histories and game saves are untouched.

The optional [3D reference](http://127.0.0.1:8072/narrative/atlas/?compare=3d#3d.prompt.fall.0) records a separate build. The earlier simulation is kept for saved-route and pacing tests only. Its conversation tables, old proposals and animation studies do not supply dialogue to the working draft.

Run `npm run test:design` and `npm test` from the repository root.
