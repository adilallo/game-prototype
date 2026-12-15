# Playtesting the big tests and the Harvest

Start the game with `npm start` and open [the road](http://127.0.0.1:8079/). Use **Dev** to reach practice or the log.

## Practice

[Pick a test](http://127.0.0.1:8079/?try=stress) to start at Depth 1 with three parts and target 13. Switching tests or retrying keeps the opening body and gives fresh rolls. **New body** deals another. Practice keeps the current run intact and logs completed attempts separately.

[Try the Harvest](http://127.0.0.1:8079/?try=harvest) to start at Step 6 with five parts at full Condition. Play once without a boon. Retry with the same body, select a boon effect and the part whose sign should carry it, and choose **Apply** before beginning. If two parts share that sign, the other starts in reserve under the normal one-per-sign rule. You can bind parts during setup. Practice uses fresh rolls and skips the earlier stops, wear and accumulated bills. Compare these results separately from regular runs.

## Reading the log

Open [the log](http://127.0.0.1:8079/log.html) alongside the game. Completed big tests are recorded even when Dev is closed.

Compare one Depth at a time. Check the number scored, how close each result was to target, and the change from the starting value after Load wear. The attempt rows show the working parts in view and starting Offload. The Offload filter uses that opening value even if bills change later. Check loss counts actual Condition lost to checks before repairs. Doses count uses, even if a part kept the dose.

The log lists bill limits and deliberate stops separately and excludes them from scored averages. Practice links from a specific body's log repeat that deal. Select **Depth 3** and read the **Harvest** row separately from any earlier final tests. Compare **No boons** with **With boons**. The filter uses boons held at entry, even if no matching part is active. The attempt row lists working parts with boons and the number of parts taken. An ordinary removal counts as a part taken, while a bound part loses Condition. Older results missing boon information appear only under **Any boons**. Switching away before finishing practice leaves no result. Seeded, preconfigured and shortcut-assisted tests have their own view. Simply opening Dev does not mark an attempt assisted.

Results stay in this browser at this address. The log reads the saved event lines and can recover earlier scores from the current save. It cannot recover overwritten runs, past shortcut use or entry details never recorded. Export the selection as CSV to keep a copy. **Forget everything** also clears the log. Starting another run keeps it.

## Rules in this checkout

These are the default rules in the records branch, dated December 14, 2026. [Pending changes](#pending-integration) are listed separately. The [matched pt050 study](run-history.md) used an earlier schedule and ending.

### The road

The first two Depths draw two distinct tests from six, giving 30 possible orders. The final Depth always ends in the Harvest. The same order may recur on a different body. The shuffle uses a separate stream seeded with the run seed XOR 0x5054050. The schedule lives on the run. A normal reload preserves it. Opening a seeded link starts a run.

At steps 1, 3 and 5 the road names the upcoming big test, including when an old body appears first. A line beneath the road gives its symbol, name, target and short cue. That line stays available at the stops and ordinary test. The symbol returns in the big test heading. Future tests keep their generic labels until the player reaches that Depth. What you know retains rules already encountered.

The ordinary targets remain 12, 17, 23 and the big targets 13, 19, 25. The first five tests last three turns. Step 6 lasts four.

### Building the body

Wake with 3 Credit, zero bills and one producer, defender and support. A part’s role governs the deal. Its sign belongs to one of six families. Two kinds from each family are available at first. The third of each arrives on body 3. Every body starts with three places. Bodies 1 and 2 stay at three, bodies 3 and 4 can reach four, and body 5 onward can reach five. The fourth place opens after test 2 and the fifth after test 4 when unlocked.

- A free heap at waking and after each increase in places offers a choice of parts. Heaps are the only source of new parts. A carried part contributes no value or abilities. Carry up to two, swap between tests or fill a vacancy before acting on a later turn. A broken part still occupies a place.
- From step 2, Look again costs 1 Credit and replaces the place. Up to two looks per stop are allowed. A 1 or 2 on the die finds nothing. The Certifier adds 2 value for this body. Ghost cannot be certified.
- The Assistant routes to a service for 1 Offload. A working Transit Joint in view routes for free and can also choose the desk. A guaranteed heap precedes a promised service. No route starts at step 6. This branch still allows a pending choice to be overwritten at a heap.
- The System gives one changing name from waking. It asks nothing and pays nothing. The first body is silent. On later bodies a turning follows the first stop. A third matching opening reply can earn a boon. If none has been offered by conversation four, the most spoken track gets the offer, with the latest breaking ties. Choose a sign you have met that has no boon. Only one part of that sign can be shown at a time. The dialogue canvas separately explores earned capacity.

### Turns and bills

Use a part or Hold. The ordinary market rolls −2, −1, 0, 0, +1 or +2. It settles once per turn, normally on the first part used. On Hold it lands on the primary aim if available. Open Market rolls for each working part in view. Checks ordinarily aim at working parts in view, certified first, and take 1 Condition. The score after the **last check** decides the test. A miss ends the run.

Eye, Payroll and Furnace each give +3 for 1 Debt, 1 Credit or 1 Condition respectively. Reusing a part costs 1 additional Condition each time in that test and must leave at least 1. An armed, working Valve can refuse a bill or Credit payment for 1 wear. Condition costs stand. Cortex currently offers five prices. Transit Joint and Vault each need to be working and in view. Glitch repeats a part’s own benefit for one activation cost, with no extra market or check phase. Transit Joint gets no extra route. Mask doubles printed worth alone.

A pass pays 3 Credit. At 2 or 3, Debt cuts each payout by 1, Load risks 1 Condition on a working part at each test entry and Offload hides each qualifying turn’s new roll and aim until commitment. **Any bill at 4 ends the run.** Repay a point for 3 Credit at the Lender, Dispensary or Assistant’s desk respectively.

### Harvest

This branch uses the ordinary certified-first draw and market. An unblocked hit takes the entire part and its value. Governor, Metabolic Reserve and Insulation stop the check. Membrane intercepts it. Plate can prevent collection if its protection remains. A bound part drops to zero Condition instead of leaving. It scores while its working partner is also in view. Healing can restore the pair.

Finish turn four with at least 25 to escape. No key, boon count, minimum body number or fifth place is required. Escape leaves no body. A miss or fatal bill leaves one. A voluntary stop leaves one only after finishing test 1. You can read each fall once at its step. The latest twelve remain. There is no reward menu. New tags preserve the final headline, risk and working words, including Ghost gaps, Glitch repeats and Occult joins. Mask replaces the headline and words with a persona while its sign is in view. Older tags retain their recorded text.

Saved runs keep their first two big tests, dialogue, boons and bodies. A legacy final test already drawn at setup or in progress keeps its original rolls and rules for that test. A pass still wins. Old completed runs retain their outcomes.

## Pending integration

These changes belong to the [parts](handoffs/01-parts-and-road.md) and [resolution](handoffs/02-tests-and-harvest.md) sessions. Verify them together before treating them as current.

- **Approved Harvest trial.** After actions, a single market settlement and responses, target the highest current eligible value. Include Mask’s doubled printed worth, certification, inheritance and test changes. Skip Ghost, carried and broken parts, including scoring broken partners. A lower certified part cannot divert collection. With no eligible part there is no automatic target. For equal highest values the provisional convention prefers certification, then a stable seeded choice. Hold settles on the aim before the market change. Reassess collection afterward. Preserve Shunt, deliberate Ghost Membrane interception and normal protection without retargeting after a stop. Other tests keep certification priority. Preserve already drawn turns.
- **Cortex.** One action sets +2 and keeps +1 value, +1 Offload and reuse strain. Open Market sets only its own price. A later action cannot change a settled receipt or pay again. Falling Market can carry the new standing price forward. Honor the chosen face on legacy pending repeats.
- **Other corrections to verify.** A route waits through heaps without another charge or replacement. Valve can cover Payroll even at zero Credit. A terminal bill stops further effects. Check the resulting name after actual losses, especially on a failed Harvest.

Changes to the opening deal, carried passives, a protected look for Transit Joint, shorter Offload concealment, abandonment and a wider role for fallen bodies remain open. No comparison here establishes a win rate.

## Six big tests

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
