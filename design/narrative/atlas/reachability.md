# Reading the current connections

[Connected map](http://127.0.0.1:8072/narrative/atlas/?view=connected) · [Play conversation](http://127.0.0.1:8072/narrative/connected.html) · [Individual exchanges](http://127.0.0.1:8072/narrative/atlas/) · [All lines](http://127.0.0.1:8072/narrative/)

The connected map includes spoken lines, observations, actions and boon descriptions. Each card can be previewed and edited in the reader via its Atlas link. Lines within an exchange follow the preceding speaker. On a fork, the alternatives answer the same preceding line. In the return conversation the reply depends on the player’s earlier disclosure. Select a card to see the condition.

The connected map follows one conversation across five rounds, with a sixth for players who discover a boon. Some replies determine the next encounter. A request for silence can skip the second encounter of round four. The fifth round can recall the first reply and whether the speakers listened together. A boon follows a particular exchange. When the player returns the next body can show the same sign, or the player can decide about a sign they left unassigned. [The dialogue check](connected-check.cjs) walks every route and verifies that every map line can be previewed.

The individual exchanges map keeps the four trajectories separate for review. Neither map assigns rewards or changes test outcomes. The [saved-route fixture](replay-fixture.cjs) exercises an older simulation only. Its counts and earlier playthrough links do not describe this draft.

Run `npm run test:design` to verify the current graph, the possible recollections and the separate historical regressions.
