# Game Prototype revision · review packet

December 14, 2026 · Based on `3961d80` and the seven outstanding narrative changes in the working directory. **For review only.** Andy will confirm the implementation scope after reading these handoffs. No session launch, branch creation, gameplay change or narrative integration is part of this packet.

## Four handoffs

| Session | Responsibility | Deliverable after approval |
|---|---|---|
| [1 · Parts, families and the road](01-parts-and-road.md) | Opening deal, family identity, Cortex, Glitch, Transit Joint and routing | Consistent part choices and stop behavior, with fixed examples |
| [2 · Tests, bills and the Harvest](02-tests-and-harvest.md) | Targeting, consequences, protection, market timing and previews | A predictable order of events and a decision on the finale |
| [3 · Body records and current rules](03-records-and-rules.md) | System names, fallen-body tags, player help, decision tree and evidence | Faithful records and one accurate account of current play |
| [Narrative · Timing, growth and agency](04-narrative.md) | Separate handoff for Andy to take to **Clarify narrative track progression** | A dialogue experiment and a proposed agreement with the playable |

## Decisions for review

Keep six families and eighteen parts, the three producers and their prices, four distinct boons, one shown part per boon-bearing sign, fixed targets and one implementation. Keep the separation between the body and the System's representation. Preserve the final distorted name. Leave the future purpose of fallen bodies open. Keys have been retired.

The following are **recommendations for discussion**. Approval to fix discrepancies alone leaves these rules at their current defaults.

| Question | Starting recommendation | What would change the recommendation |
|---|---|---|
| What does the Harvest collect? | Consider the most valuable eligible part. Skip Ghost at selection. Keep a deliberate Ghost interception possible. | If predictability eliminates too much risk, retain the current draw. Decide certification priority explicitly. |
| How long does Offload obscure information? | Compare the first qualifying turn of each test with every qualifying turn. | If a single hidden turn has little consequence, especially with predictable targeting, keep the current duration. |
| What distinguishes Transit Joint? | Compare carried access to one protected free look with free routing. Choose one function. | Does it change an actual stop decision even with ample Credit? Can Glitch repeat it naturally? |
| How should the opening deal vary? | Preserve at least two useful action choices and reduce forced Cortex openings if feasible. | Check the effect on family exposure, player agency and complexity before changing weights or roles. |
| What makes a body count? | Separate a life from a completed exchange. Resolve abandonment with narrative timing. | Decide whether to allow delayed, optional or post-death replies before fixing persistence. |

## Coordination after approval

1. Recheck Git status and the narrative session. Preserve the then-current narrative work, including deletions, in a reviewed local branch snapshot. Verify the snapshot against the working files. Avoid sweeping unrelated changes into it. Leave Andy's narrative session on its own checkout.
2. From the agreed common snapshot, plan three isolated worktrees under `~/.codex/worktrees/<name>/game-prototype`, one branch each for `codex/parts-road`, `codex/tests-harvest` and `codex/records-rules`. Integrate reviewed changes on a separate `codex/game-consolidation` branch. No publishing or pushing is implied.
3. Work by function in the shared JavaScript files. Session 1 owns action generation, part costs, part text and stops. Session 2 owns market settlement, aiming, check resolution, bill timing and test displays. Session 3 owns names, old bodies, help and reference material. Agree any shared action shape before editing it. Use separate scenario files where practical. No parallel rewrites of the same function.
4. Integrate parts, then resolution, then records and documentation. Recheck the interactions across branches. The dialogue canvas stays independent until Andy approves its connection to the playable. Send the narrative handoff through Andy.
5. Report which proposals remain open, what changed, tests, and any save or evidence implications. Verify the combined game with the same checks as each session.

## Shared boundaries

Read [AGENTS.md](../../AGENTS.md) and [development notes](../development.md). For historical review, begin with the [archive instructions](/Users/Andy/Archives/Plebtown/AGENTS.md) and [October 3 continuity handoff](/Users/Andy/Archives/Plebtown/PLEBTOWN_DESIGN_REVIEW_CONTINUITY_2026-10-03.md), then check later records and the working game. Old proposals are evidence of intent only.

Keep the playable in `game/` and experiments in `design/`. Preserve version 50 saves and keys, already drawn turns, completed outcomes, logs, practice isolation, human and reserved seeds, and original evidence. No bot campaigns, balance tuning or changes to the archive. Use hand-built scenarios and the existing synthetic fixtures. Run `npm test` under Node 22 with `PLEB_RULES` unset after changes, plus `npm run test:design` for design work. Check interface changes at phone and desktop widths with isolated browser storage. Never use a player's live progress for testing.
