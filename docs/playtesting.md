# Playtesting the big tests and the Harvest

Start the game with `npm start` and open [the road](http://127.0.0.1:8079/). Use **Dev** to reach practice or the log.

## First wake

Use a fresh browser profile or a separate port to see the introduction without clearing progress. At first you know only that you have a body. Look at its three parts and compare their total with the target. Walk to the heap. **What you know** should contain just You, Parts and Stops. Can you tell how taking a part differs from putting it in view?

The opening heap starts without meters. At a test, check the costs on working parts in view and any doses in hand. The matching meters should appear before the first turn. An offer, a broken part or a part in reserve cannot introduce a meter. At stops, borrowing previews Debt and the paid route previews Offload. Transit Joint’s free route introduces neither. Select a meter to open **Bills** in **What you know**. Check the threshold, limit and repayment terms. Looking up a cost should leave the turn untouched and earn no discovery. Once a bill goes up, its meter stays visible even after repayment or a change of body.

Moving on reveals the first test, the System and its name for you. Beginning the test reveals the market and checks. **Skip intro** appears only on the two opening screens. Skipping keeps the same deal and shows the upcoming big test cue. Practice, seeded links and existing games open as usual.

Finish the first test without opening the map. After the last check the portrait returns with the result and three basics, **Tests**, **Market** and **Checks**. If a bill ends the test early, the review focuses on that bill. Other observations stay on the map. After the first use of a part, check the card for the cost of using it again. A worn Furnace should explain why another use is unavailable. The repeat rule is available in **Tests** after the first use. It becomes a lasting discovery on reuse.

Hover over **Hold** or focus it with the keyboard. The meter previews the total after the check, assuming no further action. A positive roll can still leave you below target if a part breaks. For a targeted action, point at the final target. Check that the current score, meter and controls stay in place as the preview changes or clears. Expand the last turn to compare the result with the preview. The rule for Hold lives under **Market**. A hidden roll must keep its target hidden until commitment. While visible dice are spinning, try to use a part or dose. The controls should become available once the numbers settle. With reduced motion there is no wait.

Later tests gather new rules from the stop and the test. A preview waits until its own test. **Continue** clears the dots for the listed rules. **Later** or Escape keeps their dots on the map without repeating the cut. Read a drawing before the test ends and its rules drop out of the recap. With nothing new, play goes straight to the result.

Compare the recap with **Messages**. What did the test cost your body? What does the System praise? Open a question, reply or leave it waiting. Closing the thread should never trigger a second recap. Start another run and check that discoveries persist and the introduction stays finished.

## Practice

[Pick a test](http://127.0.0.1:8079/?try=stress) to start at Depth 1 with three parts and target 13. Switching tests or retrying keeps the opening body and gives fresh rolls. **New body** deals another. Practice keeps the current run intact and logs completed attempts separately.

[Try the Harvest](http://127.0.0.1:8079/?try=harvest) to start at Step 6 with five parts at full Condition. Play once without a boon. Retry with the same body, select a boon effect and the part whose sign should carry it, and choose **Apply** before beginning. If two parts share that sign, the other starts in reserve under the normal one-per-sign rule. You can bind parts during setup. Practice uses fresh rolls and skips the earlier stops, wear and accumulated bills. Compare these results separately from regular runs.

## Reading the log

Open [the log](http://127.0.0.1:8079/log.html) alongside the game. Completed big tests are recorded even when Dev is closed.

Compare one Depth at a time. Check the number scored, how close each result was to target, and the change from the starting value after Load wear. The attempt rows show the working parts in view and starting Offload. The Offload filter uses that opening value even if bills change later. Check loss counts actual Condition lost to checks before repairs. Doses count uses, even if a part kept the dose.

The log lists bill limits and deliberate stops separately and excludes them from scored averages. Practice links from a specific body's log repeat that deal. Select **Depth 3** and read the **Harvest** row separately from any earlier final tests. Compare **No boons** with **With boons**. The filter uses boons held at entry, even if no matching part is active. The attempt row lists working parts with boons and the number of parts taken. An ordinary removal counts as a part taken, while a bound part loses Condition. Older results missing boon information appear only under **Any boons**. Switching away before finishing practice leaves no result. Seeded, preconfigured and shortcut-assisted tests have their own view. Simply opening Dev does not mark an attempt assisted.

Results stay in this browser at this address. The log reads the saved event lines and can recover earlier scores from the current save. It cannot recover overwritten runs, past shortcut use or entry details never recorded. Export the selection as CSV to keep a copy. **Forget everything** also clears the log. Starting another run keeps it.

## Rules in this checkout

The [matched pt050 study](run-history.md) used an earlier schedule and ending.

### The road

The first two Depths draw two distinct tests from six, giving 30 possible orders. The final Depth always ends in the Harvest. The same order may recur on a different body. The shuffle uses a separate stream seeded with the run seed XOR 0x5054050. The schedule lives on the run. A normal reload preserves it. Opening a seeded link starts a run.

The stop shows the current step, value and target. Add the values of the counted parts and compare the total with the stop and the map. Gains and losses for the previous test expire. Bonuses for this body remain. The next big test has one preview with its symbol, name, target and short cue. On the guided opening it waits until the second stop. Later bodies see the preview on entering each Depth, even at an old body. The symbol returns in the big test heading. The map records the length of the road and the escape condition when Harvest comes into view.

The ordinary targets remain 12, 17, 23 and the big targets 13, 19, 25. The first five tests last three turns. Step 6 lasts four.

### Building the body

Wake with 3 Credit, zero bills and one producer, defender and support. A part’s role governs the deal. Its sign belongs to one of six families. Two kinds from each family are available at first. The third of each arrives on body 3. Every body starts with three places. Passing test 2 qualifies future bodies for four and passing test 4 qualifies them for five. Each body keeps its waking limit and must pass those tests again to open the places.

- A free heap at waking and after each increase in places offers a choice of parts. Heaps are the only source of new parts. A carried part contributes no value or abilities. Swap between tests or fill a vacancy before acting on a later turn. [Assigning a boon can force extra parts into reserve](cohesion-audit.md#reserve-overflow). Keep them all. With two or more in reserve, you can only take a part that goes directly into view. A broken part still occupies a place.
- From step 2, **Replace stop** costs 1 Credit. You can replace the stop twice per step. A 1 or 2 on the die finds nothing. The Certifier adds 2 value for this body. Ghost cannot be certified.
- Each destination lists a service below its name. The Assistant routes to a service for 1 Offload. A working Transit Joint in view routes for free and can also choose the desk. A guaranteed heap precedes a promised service. No route starts at step 6. The booking stays in place until arrival. You cannot book another destination while waiting.
- The System gives one changing name from waking. It asks nothing and pays nothing. Open **What you know** for help. Open [Messages](body-channel.md) in the header to see the current name. A cyan button indicates system notices. A lavender **Reply** button appears for a question and stays outlined for an unfinished reply. The red badge counts unread messages. The first unidentified message arrives at a fall. Leave a reply unfinished across bodies or ignore every message and escape. Assign each earned boon to an unused sign you have met. If none is available, choose any unused sign. Only one matching part can be shown at a time.

### Turns and bills

Use a part or Hold. The ordinary market rolls −2, −1, 0, 0, +1 or +2. It settles once per turn, normally on the first part used. On Hold it lands on the primary aim if available. Open Market rolls for each working part in view. Checks ordinarily aim at working parts in view, certified first, and take 1 Condition. The score after the **last check** decides the test. A miss ends the run.

Each part counts up in green or down in red. The signed number beside it shows the net change including the market roll. For example, Work +3 and a −1 roll show a gain of +2. Reduced motion shows the final value immediately.

Eye, Payroll and Furnace each give +3 for 1 Debt, 1 Credit or 1 Condition respectively. Reusing a part costs 1 additional Condition each time in that test and must leave at least 1. An armed, working Valve can refuse a bill or Credit payment for 1 wear. Valve can cover Payroll at zero Credit. Condition costs stand. Cortex costs 1 Offload, adds 1 value and sets the roll to +2 before settlement. Transit Joint and Vault each need to be working and in view. Glitch repeats a part’s own benefit for one activation cost, with no extra market or check phase. Transit Joint gets no extra route. Mask doubles printed worth alone.

Each of the first five passes pays 3 Credit. Passing Harvest ends the game without a payout. At 2 or 3, Debt cuts each payout by 1, Load risks 1 Condition on a working part at each test entry and Offload hides the roll and aim on the first turn that starts at 2 or more in each test. **Any bill at 4 ends the run immediately**, before the action grants its benefit. Repay a point for 3 Credit at the Lender, Dispensary or Assistant’s desk respectively.

### Harvest

The System targets the highest-value working part in view after your actions, market changes and responses. Count bonuses and temporary changes. Skip Ghost, carried parts and broken parts, even if a bond keeps their value. Certification breaks ties for highest value. A saved random draw settles any remaining tie. If nothing qualifies, nothing is collected.

Hold puts the ordinary roll on the current target once. The target can change afterward. For example, Payroll Spool rising from 4 to 7 overtakes a certified part worth 6. Shunt can still redirect collection and a Ghost Membrane can intercept it. A stopped check does not seek a second target.

An unblocked hit takes the entire part and its value. Governor, Metabolic Reserve and Insulation stop the check. Membrane intercepts it. Plate can prevent collection if its protection remains. A bound part drops to zero Condition instead of leaving. It scores while its working partner is also in view. Healing can restore the pair.

Finish turn four with at least 25 to escape. No key, boon count, minimum body number or fifth place is required. Escape leaves no body. A miss or fatal bill leaves one. A voluntary stop leaves one only after finishing test 1. Leaving by choice never starts a question. You can read each tag once at its step. The latest twelve remain. There is no reward menu. New tags preserve the final headline, risk and working words, including Ghost gaps, Glitch repeats and Occult joins. Mask replaces the headline and words with a persona while its sign is in view. Older tags retain their recorded text.

Saved runs keep their first two big tests, dialogue, boons and bodies. A Harvest turn drawn before the targeting change keeps its original aim for that turn. A saved Cortex repeat keeps its original price. A legacy final test already drawn at setup or in progress keeps its original rolls and rules for that test. A pass still wins. Old completed runs retain their outcomes.

## Open questions

Changes to the opening deal, carried passives, a protected look for Transit Joint and a wider role for old bodies remain open. Watch whether players notice the six new parts on body 3 and deliberately spend down Debt or Load during Harvest. Both bills still end the run at 4, even on the last action. No comparison here establishes a win rate.

## Six big tests

| Practice | What changes |
|---|---|
| [Stress Test](http://127.0.0.1:8079/?try=stress) | The check spins alongside the market. One hit rolls 1, 1, 1, 1, 2 or 3 Condition. |
| [Multiple Checks](http://127.0.0.1:8079/?try=multiple) | Each turn has a 50% chance of a second distinct aim, certified first. Both destinations show a diamond. |
| [Accumulating Pressure](http://127.0.0.1:8079/?try=pressure) | Start at 1. A check that actually takes Condition sets the next to 2. Otherwise return to 1. Costs and Load wear do not count. |
| [Open Market](http://127.0.0.1:8079/?try=open) | All working parts in view roll independently from −2, −1, −1, 0, +1, +2. They all land once even on Hold. |
| [Unfavourable Market](http://127.0.0.1:8079/?try=unfavourable) | Two ordinary market dice roll. The higher is crossed out. The lower lands once, including ties. |
| [Falling Market](http://127.0.0.1:8079/?try=falling) | After the first draw the market keeps the lower of the standing price and the new draw. Tender resets the price and Cortex sets it. Redline lasts one turn. |

Offload hides the roll and aim once per test, until the first action or Hold. Entering at 2 or 3 hides turn one. Reaching 2 during a test hides the next turn if no turn has been hidden yet. The known strength in Accumulating Pressure and previously established Falling Market price remain visible. A blind Tender reset hides the replacement. A dose or free move does not reveal the turn. Existing post-action responses remain available. The previous turn has a compact, expandable summary.

## Interaction details

- Multiple Checks uses one turn of protection. Governor, Insulation or Metabolic Reserve can stop both hits. Shunt moves the primary, swapping destinations on a collision. Hold uses the primary. Membrane intercepts in order while working. If it breaks on the first hit, the second returns to its original eligible part. Ghost and Plate apply per hit.
- Open Market fixes rolls to part IDs. A part newly eligible before commitment gets a roll. Broken, carried and sacrificed parts get no payout. Plate covers the worst loss first, breaking ties in card order. Tender redraws the field. Cortex sets its own price. Redline follows the first part used or the Hold aim. Extra actions and Glitch never create another market phase.
- In Unfavourable Market, Tender redraws both and Cortex replaces the result. In Falling Market, a repeated Cortex sets the next turn again. A subsequent Tender reset replaces that standing price. A second-action Cortex sets the future standing price without a second payout.
- Configurable faces, second-aim chance, names and cues are in `data.js` under `BIG`. Draws, check resolution and effects live in `engine.js`. The road, practice links, marker animations and revealed information live in `ui.js` and `style.css`.
