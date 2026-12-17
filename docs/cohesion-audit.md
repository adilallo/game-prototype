# One body, three views

December 17, 2026 · Review of the merged playable at `b54426b` and the accompanying interface changes

**Keep the six families and 18 parts for the next playtest.** The game has a clear sequence of decisions. Choose what to show, decide which price you can afford, then see what survived the market and the check. A part's role, sign and ability each answer a different question. The three producers are a good example. Each buys the same gain with a different resource. The choice changes as the player runs out of Credit, takes on Debt or wears down a part.

The biggest risk to that simplicity is that a decision in one place can silently change the meaning of a decision somewhere else. Three cases deserve attention.

## Follow-up on codex/cohesion

The observations below describe the original audit. The branch now implements the following decisions.

- **Reserves** — A boon can displace any number of parts. Keep them. When two or more are carried, a new part must go directly into view. The heap checks again when you take it, since assigning a boon can change the offer’s eligibility.
- **Departure** — Before the first pass, retry the same body number. After that pass, leave a readable tag and advance to the next body. Neither choice creates a fall, a question or a later reference to a fall. Keep unfinished exchanges and earned qualifications.
- **Harvest** — Keep the existing prices. The map explains why Debt and Load have less time to matter, with the fatal limit still in force.
- **Body 3** — Keep the six later parts. The map records their arrival when they become available and distinguishes the larger pool from opening a place.
- **Visual cue** — A chrome bust, System eye and unidentified signal recur across views. All 18 parts have distinct icons. Discoveries return to the opening portrait. The same face and its final valuation remain visible after escape. See the [art direction](development.md#temporary-art-direction) for the replaceable Terminal Sequence study.

## Reserve overflow

**A permanent boon can shrink the active body and exceed the two-part reserve.** This is reproducible in the [fixed example](../tests/parts-road.test.js). Give a five-place body Payroll Spool, Reciprocal Membrane, Reciprocal Relay, Refusal Valve and Transit Joint, with Reciprocal Lung carried. Assign Mask to the diamond. Relay moves into reserve alongside Lung. Assign Ghost to the cross. Valve and Joint join them. The two parts left in view occupy the only signs that these four reserves can use. Three places are open but none of the four can fill one.

[The equipment rule](../game/engine.js) tries to bring another part out first. It preserves all six when that fails. The new confirmation previews displacement, loss of certification and excess reserves before the player commits. During a test it uses the current parts as an estimate. A future deal cannot be previewed.

**Recommendation** — Treat two as a limit on taking new reserves. Let forced overflow stand until an eligible swap, loss or new body resolves it. This preserves every part and avoids introducing a discard step. Test whether a player can predict the consequence of the second sign before confirming.

## What counts as a fall

A voluntary restart before completing test 1 retries the same body number and gives no new contact. A stop just after passing test 1 records a fall at that step. It can send a question and contribute to a permanent boon. In that case a message can say the player fell at a test they just passed. The [engine](../game/engine.js) and [channel](../game/channel.js) agree on the event. Its meaning is ambiguous to a player.

**Recommendation** — Separate the reason for stopping from the location of the tag. Keep the location. Describe a voluntary stop as leaving the body, and reserve a new fall-triggered conversation for a missed test or a fatal bill so stopping cannot serve as a shortcut. An already waiting reply should survive either event.

## The final turn

Debt cuts a future payout. Load threatens wear at a future test entry. Harvest has neither. Both prices can still be fatal at four. Offload can still conceal later turns, but raising it on the final action cannot hide a roll already shown. Credit also has no later stop to spend it at.

**Recommendation** — Keep this asymmetry for now. Spending down a body at the end is consistent with escape. Watch whether players intentionally save a dangerous action for Harvest or simply stop looking at the prices. That observation is more useful than adding a second damage rule to the ending.

## What changed in the original interface pass

| Question | What the player sees |
| --- | --- |
| What counts right now? | The working count covers parts in view. A carried part cannot inflate it. The status strip separates open places from a higher current or future limit. A working count is distinct from value since a broken bound part can still score. |
| What am I buying? | Glitched Work, Give, Guard and Shield show the repeated gain before the market. The printed card describes the basic action. The signed value change shows the net outcome. Pressure, Relay, Vault, Ghost and Glitch explanations now describe their conditions more precisely. |
| What is this symbol? | Each part has its own ink study. The small colored shape still identifies the family. The notebook explains the number, red diamonds, role and sign. The System eye and the unidentified signal recur in the map and messages. |
| What changed while I was away? | Opening the map leaves unseen discoveries marked. Unfolding one drawing clears only its own markers. Replies update the map immediately. An unread question remains private. On narrow screens, notes appear in reading order under their drawing. |
| Which rules are current? | The [current decision tree](../design/decisions/tree.json) now describes test-based qualification, optional conversations, final-reply progress and the five payouts. The December 12 record and older dialogue experiments are preserved. |

## Keep the boundaries clear

- **Road** — Value, Condition, cost and the next threat belong here. A player should be able to make a move without opening either other view.
- **Messages** — The System praises performance. The other voice asks questions and remembers replies. Opening a conversation, postponing it or looking through history must not roll the market, change a result or consume a turn.
- **What you know** — Record what can be learned from play and gather new rules once at the end of the test. Keep questions distinct from rules. The map should never expose the next hidden test, an unopened reply or a future branch. Keep the detailed conversation in Messages.
- **Progress** — Tests qualify future bodies. Replies earn boons. Passing Harvest ends the game even if no question was read. Body 3 still introduces six late parts independently. That is the one remaining unlock based purely on body number. Keep it under observation before tying it to another milestone.

## Short playtest

1. At the heap, compare the two offers with the three parts in view. Take one. Check whether it is obvious why its value is absent and how to bring it out.
2. Open **What you know**, read just one marked drawing, then return later. Find the still-unread discovery. During a test, predict the value change from an action and its roll.
3. After a loss, open the map before the waiting question. Open **Reply**, start a longer exchange and leave it unfinished. Wake in another body and complete it. Check which mark changed and what the map remembers.
4. Pass test 2 in an unqualified body and again in a qualified one. Explain when the fourth place actually opens. Compare a voluntary stop with a miss at the same step.
5. In Harvest practice, compare a certified part with a lower producer that becomes more valuable after acting. Look for the changed target and compare the effect of the three bills near the end.

The review used fixed game states, isolated browser sessions and the repository checks. It did not estimate win rates, run a bot campaign, change balance or replace the provisional story and name fragments.
