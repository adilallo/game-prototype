# Session 2 · Tests, bills and the Harvest

**Implementation authorized for the coordinated pass.** Use the decisions in this handoff. Keep open comparisons separate from shipped changes. Read the [coordination and preservation rules](README.md). Own test targeting, resolution, protection, meter timing, test feedback and previews. Coordinate action generation and costs with Session 1. Keep the losing body record and general help with Session 3.

## Does another big test already take the most valuable part?

No. Stress Test changes damage, Multiple Checks changes the number of aims, and Accumulating Pressure changes damage after a hit. Open Market, Unfavourable Market and Falling Market change price formation. The current Harvest uses the ordinary random aim with certified priority. The disabled former Clutch rule protected the most valuable part from a market loss. Open Market's Plate prioritizes the largest negative movement. Neither selects a check victim by total value.

See [test definitions](../../game/data.js#L9), [aim selection](../../game/engine.js#L940), [collection](../../game/engine.js#L1059) and [the older Clutch](../../game/engine.js#L1098).

## Harvest proposal B · collect the most valuable exposed part

The player spends five tests making the body valuable. The System then tries to take what it has taught the player to build. A surviving value of 25 after four turns represents what it failed to possess. Preserve the current escape rule, including the possibility of a boon-free win. No key, required boon count or second score.

**Approved trial for implementation.** The Harvest checks the highest eligible value at collection, after the player's action, market settlement, extra actions and any responses. Higher value outranks certification. Other tests retain their current targeting rules.

1. Consider shown, working parts. Skip Ghost and move down to the next highest eligible value. Ignore reserves and broken parts even if a bond keeps their value. If none qualify, aim at nothing. Preserve deliberate Ghost Membrane interception.
2. Include Mask, certification's value bonus, inherited value and test gains or losses. For equal highest values, prefer certified among ties as a provisional convention, then use stable seeded selection. State this assumption in the hand-back. Avoid changes to randomness from redraws, previews and reloads.
3. Show the current projected target when visible and refresh it as values change. Hold needs a market recipient before settlement. Use the then-current aim for that roll, then recalculate collection without paying the market twice. Preserve explicit Shunt redirection and all normal protection. Respect Offload. Preserve already drawn legacy turns and document the transition.
4. Preserve Shunt, deliberate Membrane interception, whole-turn protection, Plate, bonds and later reserve entry. A Ghost Membrane may still intercept deliberately under this proposal. Skip Ghost during selection only. Do not repeatedly retarget after a defense works.
5. Consider whether visible values make Offload's hidden aim too predictable. Check whether a cheap certified part can serve as a decoy, whether spreading value becomes useful, and whether the final market is still interesting. Avoid introducing another resource or permanent rule switch.

| Fixed situation | Expected result under the proposal |
|---|---|
| Ghost worth 11, unprotected 8 and 5 | Aim at 8. If it is collected, consider 5 on the next turn. |
| Same body with 5 certified | Take aim at 8 despite certification on 5. |
| Only Ghost and a broken, scoring partner remain | No eligible initial target. No collection, and no invented Hold recipient. |
| Two parts tied at 7 | The tie survives reload. Payroll rising to 10 after acting becomes the target, even over a certified 7. |
| Membrane deliberately intercepts | Resolve protection at the destination. If it is Ghost, the check fails. No second collection attempt. |
| Bound 9 and unbound 6 | If 9 is targeted, normal bond rules can keep its value at zero Condition. Exclude it from next turn's initial aim. |

Compare against the current draw on identical constructed states. A prepared three-slot body with certified Payroll Spool, Governor, Plate and one Insulation can go 14 → 18 → 22 → 24 → 25 with prices +1, +1, +1, 0, using Spool twice and Governor twice. Plate and Insulation cover the first two turns. This demonstrates a possible finale only. It says nothing about how often that body arrives.

## Are the bills comparable?

At 2 or 3, Debt removes one Credit from each payout, Load can cost one Condition at entry to every test, and Offload hides the roll and aim before the first action of **every** qualifying turn. All end a run at 4. A player can pay down Load before the next test. Retain that opportunity. The reduced future cost of Debt and Load near escape can reward a final spending push.

**Recommendation to compare:** Conceal only the first turn of each test that starts with Offload at 2 or 3. This preserves pressure while making one event per test the common pattern. One hidden action can still decide a run. Frequency alone cannot establish equivalent penalties.

| Example | Current rule | Proposed comparison |
|---|---|---|
| Enter a three-turn test at 2 | Three blind turns if the bill stays high | Turn 1 blind |
| Reach 2 by using Cortex on turn 1 | Turns 2 and 3 blind | Turn 2 blind |
| Reach 2 on the last action | No retroactive blindness | Same. The next test qualifies if still at 2. |
| Enter Harvest at 3 | Up to four blind turns | Turn 1 blind, with a potentially inferable aim |

Keep the alternative distinct from one blind turn ever when crossing 2. In the proposed version, each test checks afresh, with at most one blind turn per test. Keep commitment timing, visible established information, post-action responses and the immediate limit at 4. Compare Offload separately. Implement the approved Harvest rule. Leave Offload unchanged pending selection.

## Corrections for the coordinated pass

- **Protection.** A collected or broken Glitch Membrane's pending repeat must not disable a working Governor or another legal defense. Distinguish scheduled repeats from same-turn protection. Ordinary Insulation promises this turn only. Prevent a redundant same-turn dose from silently buying the next turn. Retain explicit Glitch protection and whole-turn coverage of Multiple Checks.
- **Terminal bills.** At Debt 3, Eye's cost ends the run. No production, market movement or further part effects after termination. Check that Valve can still avert a covered cost. Reconcile event log, final body and score preview.
- **One market settlement.** Cortex sets +2 before settlement. Used second via Clutch it earns its own gain without rewriting a settled price or receipt. Preserve a future Falling Market price and applicable Glitch repeats. Open Market sets Cortex's own price. Preserve the order-sensitive interaction where Redline before a negative movement can save Plate and Redline afterward cannot restore spent protection. Show the actual sequence.
- **Preview.** Currently the hover projection includes the check only when no response remains. Give the same forecast for the same committed action whether an unused dose is present or absent. Prefer the end-of-turn result assuming no further action, with no hidden information revealed. Verify blind play and pending choices.
- **Irrecoverable turns.** Skip only empty forced turns when no remaining action or response could affect the result. Do not end a test simply because all shown parts are broken. Check reserves, doses, bonds, future market moves and structured results. Preserve four-turn scoring and log integrity. If the shortcut creates another ambiguous rule, report it before changing it.

Use [big-test fixtures](../../tests/bigtests.test.js), [page checks](../../tests/page.test.js) and the [playtest guide](../playtesting.md). Verify normal play, practice, saves already at setup or mid-turn, and old completed outcomes. Return the corrections separately from the two rule comparisons, with no inferred win rates. Run the [shared checks](README.md#shared-boundaries).
