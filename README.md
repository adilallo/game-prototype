# Harvest · The Descent

[Play in your browser](https://adilallo.github.io/game-prototype/) · [3D guide](docs/journey.md)

The game saves progress in your browser on this site. A local playtest and the public game keep separate saves.

A browser game about building a body, wearing it out and meeting it again on the road. Prepare at each stop, survive two different big tests, then finish the four-turn Harvest with at least 25 value to escape. Escape requires no key, boon, minimum run number or five-place body. Losing a body or leaving it after the first test leaves a tag you can read once at that step. Only a loss can trigger a question about falling.

## 3D journey

Run `npm run start:3d` and open [Harvest · The Descent](http://127.0.0.1:8093/journey.html). Drag across the water or use **WASD** to steer. Approach the scrap heap and select a part in the flesh to inspect or recover it. Choose **Travel to test** when ready. After a test, **Continue to next stop** reveals the destination. Steer up to it to use its services. Use **W/S** to move forward or back, **A/D** to steer and Space to toggle cruise. Confirm arrival at the ring with **E**. Sound starts with the speaker button.

Select the shell to talk to the System assistant. After a fall, listen to the creature on the water. Open **What you know** from either conversation to see what changed.

The [3D presentation guide](docs/journey.md) covers the three Depths, camera, writing, asset replacement and checks. The [2D game](game/index.html) and [3D journey](game/journey.html) share one rules engine and the same actions. The 2D page runs without the 3D assets. Each version keeps its own saves, discoveries and log. The tag `baseline-2d-5c218c4` preserves the 2D build from before the 3D work.

## Play locally

Use Python 3.9+ and Node.js 22 with npm. The game is plain HTML, CSS and JavaScript. There are no packages to install or assets to build.

```sh
npm start
```

Open [the game](http://127.0.0.1:8079/). Open **What you know** and choose a drawing to unfold its notes. Click the center drawing or press Escape to return to the map. Solid lines connect rules. Dashed violet threads trace open questions. After a test, the opening portrait returns once if you discovered new rules. Choose **Continue** to mark them read or **Later** to keep their red dots on the map. Select a meter to open **Bills** in **What you know**. Expand the last turn to see the event log. **Messages** holds the System’s name for this body, its performance reviews and optional exchanges with an unknown sender. You can [practice a big test](http://127.0.0.1:8079/?try=stress) separately, [try the Harvest](http://127.0.0.1:8079/?try=harvest) with or without a boon, or [review the log](http://127.0.0.1:8079/log.html). Press Ctrl+C in the terminal to stop the server.

**Resuming a pt050 save?** Browser storage belongs to the exact address and browser profile. If you played at `http://127.0.0.1:8078/`, stop the old preview, run `npm run start:resume` here and return to [that address](http://127.0.0.1:8078/) in the same browser. Port 8079 has separate progress. There is no automatic transfer between addresses.

## Work on the game

| Location | Contents |
| --- | --- |
| [game](game/) | The playable, practice mode and local log. Serve just this folder. |
| [tests](tests/) | Fixed scenarios for the engine, interface, saves and log. Run `npm test`. |
| [December 17 audit](docs/cohesion-audit.md) | How the game, messages and map fit together, with open decisions and playtest checks. |
| [Run history](docs/run-history.md) | Historical pre-Harvest pt050 comparison, earlier simulations and human observations. |
| [Playtest guide](docs/playtesting.md) | Test rules, interactions, practice and interpreting results. |
| [Design tools](design/) | Decision tree and dialogue experiments. Run `npm run design` to explore them. |

The [playtest guide](docs/playtesting.md#rules-in-this-checkout) covers Harvest targeting, Cortex and how to read the local log. Run `npm run design` to browse the [current rules](http://127.0.0.1:8072/decisions/#rules) alongside the December 12 record. The dialogue canvas is a separate experiment.

The starting point is the December 14, 2026 import of **pt050 · Six big tests**. Its original rules and content hashes identify the imported files only. [Development notes](docs/development.md) cover the code, provenance and testing boundaries.

Keep one working copy of the game in `game/`. Use Git commits and branches for revisions.
