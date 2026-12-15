# Playtesting the big tests and the Harvest

Start the game with `npm start` and open [the road](http://127.0.0.1:8079/). Use **Dev** to reach practice or the log.

## Practice

[Pick a test](http://127.0.0.1:8079/?try=stress) to start at Depth 1 with three parts and target 13. Switching tests or retrying keeps the opening body and gives fresh rolls. **New body** deals another. Practice keeps the current run intact and logs completed attempts separately.

[Try the Harvest](http://127.0.0.1:8079/?try=harvest) to start at Step 6 with five parts at full Condition. Play once without a boon. Retry with the same body, select a boon effect and the part whose sign should carry it, and choose **Apply** before beginning. If two parts share that sign, the other starts in reserve under the normal one-per-sign rule. You can bind parts during setup. Practice uses fresh rolls and skips the earlier stops, wear and accumulated bills. Compare these results separately from regular runs.

## Reading the log

Open [the log](http://127.0.0.1:8079/log.html) alongside the game. Completed big tests are recorded even when Dev is closed.

Compare one Depth at a time. Check the number scored, how close each result was to target, and the change from the starting value after Load wear. The attempt rows show the working parts in view and starting Offload. The Offload filter uses that opening value even if bills change later. Check loss counts actual Condition lost to checks before repairs. Doses count uses, even if a part kept the dose.

The log lists bill limits and deliberate stops separately and excludes them from scored averages. Practice links from a specific body's log repeat that deal. Select **Depth 3** for the Harvest and compare **No boons** with **With boons**. The filter uses boons held at entry, even if no matching part is active. The attempt row lists working parts with boons and the number of parts taken. An ordinary removal counts as a part taken, while a bound part loses Condition. Older results missing boon information appear only under **Any boons**. Switching away before finishing practice leaves no result. Seeded, preconfigured and shortcut-assisted tests have their own view. Simply opening Dev does not mark an attempt assisted.

Results stay in this browser at this address. The log reads the saved event lines and can recover earlier scores from the current save. It cannot recover overwritten runs, past shortcut use or entry details never recorded. Export the selection as CSV to keep a copy. **Forget everything** also clears the log. Starting another run keeps it.

## The road

The first two Depths draw two distinct tests from six, giving 30 possible orders. The final Depth always ends in the Harvest. The same order may recur on a different body. The shuffle uses a separate stream seeded with the run seed XOR 0x5054050. The schedule lives on the run. A normal reload preserves it. Opening a seeded link starts a run.

At steps 1, 3 and 5 the road names the upcoming big test, including when an old body appears first. A line beneath the road gives its symbol, name, target and short cue. That line stays available at the stops and ordinary test. The symbol returns in the big test heading. Future tests keep their generic labels until the player reaches that Depth. What you know retains rules already encountered.

The ordinary targets remain 12, 17, 23 and the big targets 13, 19, 25. The first five tests last three turns. Step 6 lasts four.

## Harvest

The market and targeting follow the ordinary rules, including certification and blind turns. Each check that lands takes the entire part and its value. The marker is a solid diamond. The other parts stay in place, and you can bring out a reserve before acting on a later turn. Governor, Metabolic Reserve and Insulation stop the check. Membrane intercepts it. Plate can prevent collection if its protection is still available. A bound part drops to zero Condition instead of leaving the board. It counts while its working partner is in view and can be healed normally.

Finish the fourth turn with at least 25 value to escape. There is no key or boon requirement. A failed run leaves a body on the road to read once. Saved runs keep their first two big tests, dialogue, boons and bodies. A legacy final test already drawn at setup or in progress keeps its original rolls and rules for that test. A pass still wins. Old completed runs retain their outcomes.

## Rules and cues

| Practice | What changes |
|---|---|
| [Stress Test](http://127.0.0.1:8079/?try=stress) | The check spins alongside the market. One hit rolls 1, 1, 1, 1, 2 or 3 Condition. |
| [Multiple Checks](http://127.0.0.1:8079/?try=multiple) | Each turn has a 50% chance of a second distinct aim, certified first. Both destinations show a diamond. |
| [Accumulating Pressure](http://127.0.0.1:8079/?try=pressure) | Start at 1. A check that actually takes Condition sets the next to 2. Otherwise return to 1. Costs and Load wear do not count. |
| [Open Market](http://127.0.0.1:8079/?try=open) | All working parts in view roll independently from −2, −1, −1, 0, +1, +2. They all land once even on Hold. |
| [Unfavourable Market](http://127.0.0.1:8079/?try=unfavourable) | Two ordinary market dice roll. The higher is crossed out. The lower lands once, including ties. |
| [Falling Market](http://127.0.0.1:8079/?try=falling) | After the first draw the market keeps the lower of the standing price and the new draw. Tender resets the price and Cortex sets it. Redline lasts one turn. |

Offload at 2 or 3 hides new outcomes and aims until the first action or Hold. The known strength in Accumulating Pressure and previously established Falling Market price remain visible. A blind Tender reset hides the replacement. A dose or free move does not reveal the turn. Existing post-action responses remain available. The previous turn has a compact, expandable summary.

## Interaction details

- Multiple Checks uses one turn of protection. Governor, Insulation or Metabolic Reserve can stop both hits. Shunt moves the primary, swapping destinations on a collision. Hold uses the primary. Membrane intercepts in order while working. If it breaks on the first hit, the second returns to its original eligible part. Ghost and Plate apply per hit.
- Open Market fixes rolls to part IDs. A part newly eligible before commitment gets a roll. Broken, carried and sacrificed parts get no payout. Plate covers the worst loss first, breaking ties in card order. Tender redraws the field. Cortex sets its own price. Redline follows the first part used or the Hold aim. Extra actions and Glitch never create another market phase.
- In Unfavourable Market, Tender redraws both and Cortex replaces the result. In Falling Market, a repeated Cortex sets the next turn again. A subsequent Tender reset replaces that standing price. A second-action Cortex sets the future standing price without a second payout.
- Configurable faces, second-aim chance, names and cues are in `data.js` under `BIG`. Draws, check resolution and effects live in `engine.js`. The road, practice links, marker animations and revealed information live in `ui.js` and `style.css`.
