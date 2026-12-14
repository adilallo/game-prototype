# Design tools

Run `npm run design` from the repository root. Both views are separate from the playable and its saves.

| View | What to look for |
| --- | --- |
| [Decision tree](http://127.0.0.1:8072/decisions/) | Open a box to read a choice and its consequences. Filter by status at the top. |
| [Dialogue branches](http://127.0.0.1:8072/narrative/) | Choose replies, compare key rules and undo a turn to try a different path. |

The [decision tree](decisions/tree.json) records design work through December 12, 2026. Its statuses reflect the builds cited at the time. Source paths in the entries refer to the local archive. For the current game, check [the rules](../game/data.js) and [engine](../game/engine.js).

To update the tree, edit the JSON. Each node needs a unique stable ID, a parent ID (null for the root), a label, a line of explanation, a status and a source. Sibling order follows file order. Update the date and reload to check for missing parents, duplicates and unknown statuses.

The dialogue tool explores proposed timing and alternative key lengths. Its defaults are experimental. Run `npm run test:design` to check dialogue routes and compare shared assumptions with the current game. The comparison originally used pt049. The imported version checks the same expectations against pt050. The separate pacing model and its saved estimates are in [narrative](narrative/).
