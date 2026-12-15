# Session 3 · Body records and current rules

**Implementation authorized for the coordinated pass.** Use the decisions in this handoff. Keep open comparisons separate from shipped changes. Read the [coordination and preservation rules](README.md). Own the System name and tag, death record, player help, README, docs and decision tree. Leave test behavior to Session 2, part actions to Session 1 and the dialogue canvas and its README to the narrative session.

For the integrated rules, Andy approved Harvest targeting the highest current eligible value after actions and market changes, skipping Ghost and superseding lower certified parts. Other tests still prioritize certification. Coordinate tied targets with Session 2. Session 1 simplifies Cortex to +2. Leave carried abilities and Offload timing at their current defaults. Label any documentation awaiting integration clearly.

## A body's final record

Andy wants the fallen body to retain its state at death, including the distortions in the System's name. The live name uses structured word groups, but the stored tag currently flattens them. A concealed Ghost word can reappear in plain text. Use the existing record as the starting point. Preserve enough information to reproduce that final identity without saving a second playable run.

1. Compare [name calculation and plain text](../../game/engine.js#L730), [recording a fall](../../game/engine.js#L105), [the live display](../../game/ui.js#L303) and [the old-body encounter](../../game/ui.js#L484). Use one consistent rendering rule for a live identity and a newly stored identity.
2. Use the final body after actual losses and bill changes. Preserve the displayed Mask persona, Ghost gap, Glitch repetition, Occult joining, family headline where applicable, risk, cause, run and step. A part collected before the fall should stay gone. If death occurs during a test, distinguish the refreshed final name from a stale pre-test label.
3. Keep the tag independent of the next body's boons, language choices and part arrangement. Reopening or reading a record must not generate a new name or consume gameplay randomness. Escape any stored display content. Support old plain tags and incomplete legacy records without rewriting them or guessing lost information.
4. Keep the current once-only reading, twelve-record limit and existing fallen-body behavior. The larger carcass role is shelved. Do not add rewards, extraction, keys, resurrection, dialogue triggers or an opacity statistic. Hand questions about voluntary abandonment to narrative.

**Check** a plain death, each boon, Ghost and Glitch on different signs, a joined pair, a broken bound partner, a Mask that leaves view, a fatal bill, a failed Harvest after collection and an old string-only tag. Reload before and after the encounter. Verify that the record stays faithful and that a successful escape leaves no corpse.

## Make it possible to read the current game without reconstructing its history

The [decision tree](../../design/decisions/tree.json) records December 12 decisions and earlier proposals. Its historical status is useful. Preserve source references, stable IDs, Andy's quoted decisions, dates and earlier evidence. Make the current view unambiguous. A historical “Built” label can be accurate for its cited prototype and misleading for today's playable. If a status or filter changes, update the [tree viewer](../../design/decisions/index.html), legend, validation and stale design-canvas link together. Check duplicate IDs, missing parents, cycles, detached nodes, filters and deep links.

| Review area | Current baseline to verify against the integrated build |
|---|---|
| Escape and ending | Two distinct big tests drawn from six, then a four-turn Harvest. Survive with 25 or more. No required key, boon count, run number or five-place body. No win-rate claims. |
| Old bodies | Read a prior fall once. Historical harvesting, menus and key pieces are superseded. Preserve old outcomes and compatibility handling. |
| Availability and growth | Twelve types initially, six more from body 3. Playable ceilings by body are 3, 3, 4, 4, 5 and then 5. Additional slots become usable after tests 2 and 4 when unlocked. The narrative canvas separately explores earned capacity. |
| Stops | Heaps supply parts. Certification applies to this body. Check the actual route policy, cost, growth heaps and Look again after Session 1. |
| Tests | Value is assessed after the last check. One market settlement, usually on the first part used or the primary aim on Hold. Open Market has its own rule. Broken bound parts can still score. Ordinary checks differ from the big tests. |
| Bills and parts | All three bills act at 2 and end the run at 4. Check the selected Offload timing, repeat strain, Valve, Cortex, Transit Joint and Glitch before describing outcomes. |
| The System | One changing name from waking. No active naming demands or bonus payment. Distinguish family identity from dealing roles. |
| Dialogue | First body silent. Currently a turning follows the first stop on later bodies. Third matching opening reply can earn a boon. The fourth conversation is a fallback if none has been offered. The experiment uses different rules. Old challenges and the mandatory key are historical. |

Check especially `wake-nine`, `wake-three`, `body`, `body-today`, `body-track-line`, `stop-scene`, `turn-hold`, `test-big`, `end-bill`, `end-through`, `lean-three`, `default-restart`, `win-key` and their conflicting descendants. Update the tree's top-level summary and date. Keep proposals visible as proposals. Do not convert open decisions into current rules.

## Player-facing language and evidence

- Keep What you know concise and progressive. Clarify market placement, Hold, what a reserve can do after a vacancy, repeat uses, bill limits and which endings leave a body. Avoid explaining the fiction through a tutorial. Ensure hints agree with actions, including the final agreed rules from the other sessions.
- Reconcile [README](../../README.md), [playtesting](../playtesting.md), [development](../development.md) and [run history](../run-history.md). Label the pre-Harvest pt050 study as historical. Keep its numerical tables, limitations, source paths and provenance intact. The old Depth 3 table compares six earlier variants. It does not measure today's Harvest or the chance of finishing a playthrough. Preserve earlier build names where they identify evidence, storage or compatibility.
- Preserve the original archive, saves and logs. Check that old “passed and was taken” text remains available only where a legacy result needs it. Avoid deleting old data because a mechanic was retired.

Return an inventory of current versus superseded rules and outstanding disagreements. Verify the final merged behavior before marking anything built. Run the [shared checks](README.md#shared-boundaries), including the design checks and isolated browser inspection of the tree and game.
