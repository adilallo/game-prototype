# Design tools

Run `npm run design` from the repository root. Both views are separate from the playable and its saves.

| View | What to look for |
| --- | --- |
| [Decision tree](http://127.0.0.1:8072/decisions/) | Open a box to read a choice and its consequences. Filter by status at the top. |
| [Dialogue branches](http://127.0.0.1:8072/narrative/) | Choose replies, connect tracks and compare when the body grows or earns a boon. |

The [decision tree](decisions/tree.json) records design work through December 12, 2026. Its statuses reflect the builds cited at the time. Source paths in the entries refer to the local archive. For the current game, check [the rules](../game/data.js) and [engine](../game/engine.js).

To update the tree, edit the JSON. Each node needs a unique stable ID, a parent ID (null for the root), a label, a line of explanation, a status and a source. Sibling order follows file order. Update the date and reload to check for missing parents, duplicates and unknown statuses.

The dialogue tool explores narrative growth independently of the playable. Choose **Try an example → Grow without a boon point** to compare endings on run 6. Connecting Occult and Glitch raises capacity to five while leaving boon totals unchanged. Undo or change an earlier conversation to compare paths.

A track ending scores one point and a connection scores none. Both can raise capacity by returning to a track from an earlier conversation since the last increase. Each pair can connect once. The body starts at three places and the fourth and fifth become usable after tests 2 and 4 if unlocked. The preview tracks capacity only. It does not simulate tests or escape.

Run `npm run test:design` to check the branches and the separate comparison with the playable’s dialogue rules.
