# Two voices · Narrative Atlas

Run `npm run design`. Open the [Atlas](http://127.0.0.1:8072/narrative/atlas/) or [read all exchanges](http://127.0.0.1:8072/narrative/). Select an exchange in the sidebar to fit its replies in the view. Double-click a line to edit it. **Read in context** opens the script at that line. Changes sync to open tabs on the same origin and can be downloaded under **Edits**.

The [connected map](http://127.0.0.1:8072/narrative/atlas/?view=connected) and [playthrough](http://127.0.0.1:8072/narrative/connected.html) use the same graph from [connected.js](../connected.js). The connected map groups exchanges by round. **Preview in play** picks a valid example path to the selected line. [framework.js](../framework.js) supplies shared wording by ID and the individual exchanges shown by [reading.js](../reading.js). [graph.js](graph.js) groups identical wording for each map. **All links** shows the connections across exchanges. [Review scope](reachability.md) · [Writing direction](../voice.md)

The optional 3D reference and the prior simulation’s regression fixture do not supply the current dialogue. Editing the imported 3D text affects its local reading view only.

To refresh the 3D snapshot, use Node 22 with Acorn 8 available to the importer and pass the local journey directory. The browser and tests use the checked-in snapshot and don't need Acorn.

```sh
env -u PLEB_RULES node design/narrative/atlas/import-journey.cjs ~/.codex/worktrees/third-depth/game-prototype/game/journey
npm run test:design
```
