# Narrative handoff · When the story reaches the player

> Historical handoff. For the current direction on both speakers, player interaction, Opacity and narrative resolution, use [The voice and the player](../../design/narrative/voice.md). The suggested ending remains exploratory.

For Andy to bring to **Clarify narrative track progression**. December 14, 2026. **Review draft. Wait for confirmation before making changes.** This is a parallel design investigation. Keep the experiment in [design/narrative](../../design/narrative/) and [design/README.md](../../design/README.md). The playable remains independent. Read [AGENTS.md](../../AGENTS.md), [development notes](../development.md) and the [shared boundaries](README.md#shared-boundaries). Preserve the outstanding canvas edits and deletions. Check the live working state before starting.

## The design question

How does the story find the player as they move through successive bodies? Andy is open to a dialogue-heavy game, an inbox the player can leave unanswered, a mix, or a different rhythm altogether. Nothing requires the voice to arrive at the same point each run. The player should be able to understand what happened through playing, while the game manages the underlying complexity.

The larger frame is one self accumulating experience across bodies. The voice can remember what the System does not. The System's current classification and the player's developing understanding may disagree. Preserve that distinction. The future purpose of carcasses is shelved. A conversation when a body falls does not require a new interaction with its remains.

## What exists now

| Playable | Current dialogue experiment |
|---|---|
| First body silent. On subsequent bodies the first stop precedes the turning and test 1 follows it. | Run 1 is silent. Multi-reply conversations vary in length and shape. |
| The opening reply scores. A further reply can add dialogue. A third matching reply can earn a boon. The fourth conversation supplies a fallback. Both acceptance replies say yes. | The ending scores. Earlier replies can matter later. Two points earn the first boon and three earn each later one. The early convergence currently ensures a first boon by run 4. |
| Messages is a read-only history. A yes permanently grants a boon and the sign can be owed if the player leaves. | Connecting two tracks scores no point, can raise capacity and influences the next opening. Each pair can connect once. |
| Capacity depends on run number. Every body begins with three places. | Capacity can grow through revisiting an earlier exchange, even an unscored reply. Growth starts a fresh history window for the next increase. The experiment ends after all four boons. |

Check [playable conversation](../../game/engine.js#L296), [sign commitment](../../game/engine.js#L369), [messages](../../game/ui.js#L508), [canvas model](../../design/narrative/scenes.js) and [current examples](../../design/narrative/map.js). Keep the revised canvas as a comparison point. Its current pacing is provisional.

## Explore the timing and the player's agency together

Compare a small number of concrete paths before deciding how many controls the canvas needs.

| Approach to explore | What the player might experience | What to look for |
|---|---|---|
| Required exchange at a natural pause | A voice arrives after a fall, before a new body, or at a break between tests. | Can the reveal feel timely without interrupting a tactical decision? Which body owns the response? |
| Optional correspondence | A message waits while the player keeps playing. It can be answered later, potentially in another body. | What if it is ignored for several lives? Can the player recover the thread without an accumulating chore list? |
| Mixed rhythm | Some contact is initiated by events. The player chooses when to continue a conversation. | Can the game make the opportunity clear without forcing a click every run or losing the urgency of a fall? |

Consider whether delivery, reading, replying, completing an exchange, earning a boon, assigning its sign and activating it need to coincide. Keep the smallest number of distinct moments that create a meaningful difference. Decide whether a player can decline, defer or skip an exchange. If dialogue is required, explain what gives the interruption its value. If optional, show what a player who never replies can still experience. A pending message should never conceal or rewrite a tactical outcome.

## The abandoned-body example

In the current game the player can reach body 2, reply, then press New run before finishing test 1. The story and reply survive while the displayed body number remains 2. Repeating this can earn a permanent boon during several attempts all labelled Run 2. A player can also leave after the voice speaks but before replying. Starting the exchange already advances the story.

This is a question about **what persists and when**. Andy has not decided that quitting must count as a death, that an abandoned body must leave remains, that every body must have one conversation, or that passing a test is necessary for dialogue progress.

Work through the following situations. For each, show what the player sees, what persists and what the next body inherits.

- Reroll before receiving anything, restart with an unread message, or leave halfway through a conversation.
- Accept a boon and leave before choosing its sign. Reload partway through sign selection. Preserve the entitlement exactly once.
- Receive a message on death while still in the previous body's ending. Reply immediately, or answer during a later body.
- Fail test 1 after answering, fail several bodies without replying, or survive several tests before opening the inbox.
- Earn capacity or a boon after the relevant stop or test has passed. Preserve existing offers, draws, announced results and previous decisions.
- Escape with an unread message, few explored tracks or no boon. Continue through further bodies after all four boons are held if escape has not occurred.

## How growth meets the playable

The direction is for narrative history to determine potential capacity, while ordinary survival determines how much of it a particular body realizes. Start at three places. An earned fourth or fifth can become usable after passing tests 2 or 4. Keep growth distinct from earning a boon. Clarify late unlocks, whether they give a heap, and how old saves retain earned opportunities.

The suggestion to unlock all six additional part types with the first growth is open. The existing deal and first heap precede the turning. Consider making new kinds eligible on future draws only. Do not implement changes to the main deal here.

The earlier first-boon guarantee and the fourth boon on run 12 plus one run per connection assume exactly one completed exchange per body after the silent first. With six unique track pairs this gives up to run 18 in that model. Revisit these assumptions if timing changes. Count conversations and lives separately. A structural bound is not a pacing forecast.

Also explore whether a connection remains interesting at maximum capacity, whether the last unearned track should become the only scoring ending, and how partial exploration can remain a satisfying conclusion. Keys, a compulsory boon count and a replacement carcass currency are outside this handoff.

## Return to Andy and the playable sessions

1. Show two or three short example journeys, including a frequent responder and a player who delays or avoids conversation. Include a fall, a restart and a growth or boon event.
2. Recommend a timing model and give its main tradeoff. Identify decisions still requiring Andy's judgment. Keep alternative ideas separate from adopted rules.
3. Describe the minimum information the game and dialogue must exchange. Include which life an event belongs to, what is pending, what is permanently earned, when it becomes usable and how reload prevents duplicate awards. Let the narrative model determine this contract before the game implements it.
4. Once authorized to edit the experiment, preserve undo, replay and the examples that still apply. Run `npm run test:design` and `npm test` with default rules. Check the canvas in isolated browser storage. Keep the comparison with the live dialogue rules separate and leave the playable and saves untouched.
