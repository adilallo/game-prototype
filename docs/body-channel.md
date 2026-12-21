# Body channel

Run `npm start` from this checkout. Open [the game](http://127.0.0.1:8079/) in a fresh browser profile. Use the plain address to resume. If another checkout uses 8079, serve this one with `python3 -m http.server 8176 --bind 127.0.0.1 --directory game` and open [port 8176](http://127.0.0.1:8176/). Each address has separate progress. The playable serves only `game/`.

## Try it

1. Play until a missed test or fatal bill. Choosing **New run** before finishing test 1 retries the same body number. Leaving after that test keeps a tag and advances the body number. Neither departure starts a question or counts as a fall for later contact. A waiting exchange survives both.
2. The System’s name for this body appears in **Messages** and updates without creating an unread notice. A cyan **Messages** button in the header means only system notices are waiting. A lavender **Reply** button means a new question. The red badge counts all unread notices and questions. Tap **Reply** to read the question. For a longer exchange, choose one reply. Close with **×**, **Escape**, **Reply later** or a tap outside the window. An outlined **Reply** button stays available until you finish the exchange, even when another notice comes in. Start another run, reload the plain address and tap **Reply** to resume.
3. Finish a reply on a loss screen. You can leave a boon unassigned, earn another and choose either later. A green dot marks an available boon when no messages or replies are waiting. Scroll up in **Messages** after waking. Earlier opened questions and replies remain, divided by body. **Latest** brings you back to the newest message.
4. Pass test 2 or 4 and compare the open places with the next body's limit. On a future body, pass that test again for the extra place and a heap. Leave a message waiting through an opening. It keeps its place with no backlog.
5. Check **Dev → Conversation trace** and the [big test log](http://127.0.0.1:8079/log.html). Opening Dev alone leaves the run unassisted. Practice has no channel.
6. After escape, **Messages** shows read-only history and **Review run** opens the log. During play, expand the last turn or **What happened** to inspect recent events. The big test summaries persist across games.

Messages opens in a floating window over the game. The numbered badge marks new arrivals without opening the window. Each run remembers how many System notices have been seen. Opening the chat reads the pending question once. Closing it, reloading or waking keeps your place. Open **What you know** to review discoveries. The eye marks the System’s performance reviews. Purple dashed lines and the signal icon mark the other sender. Your replies are indented with a dark right edge. Only a completed exchange adds a mark to its final track. The third exchange lets you explore a new subject. New questions from Bodies 5 and 6 can grant the first boon on a track with at least three marks including the new one. From Body 7 two suffice. Later boons require three, keeping earlier progress. The offer threshold stays with the saved question. A connection changes the next opening and earns no mark. The outcome appears below the final reply.

## For the writing session

The System writes LinkedIn updates about the player’s body. It sincerely believes a promotion is worth celebrating even when the next body has to interview for it. Start with the actual event, then let the praise reveal who benefits. Keep it short enough to read between turns. The unknown sender asks questions, remembers choices and offers connections. Only that sender invites a reply. What you know records the rules the player encounters. Leave tutorial instructions out of both voices.

New messages use provisional track and branch labels until the writing session supplies copy. Edit [lines.js](../game/lines.js). Keep the IDs and the variables in braces. Each menu saves the displayed text along with the ID when first shown. A saved prompt keeps the wording from delivery. New wording can appear in later menus. The playable uses [dialogue.js](../game/dialogue.js) for branches and [channel.js](../game/channel.js) for events, menus and history. The old TALK lines in [data.js](../game/data.js) remain for legacy saves.

| Numeric choice | Catalog prefix | Boon effect |
| --- | --- | --- |
| 0 | mask | worth |
| 1 | ghost | unseen |
| 2 | glitch | twice |
| 3 | occult | bind |

Each track has a topic, an intermediate `via` line, a first landing `Start`, middles `A` and `B`, and endings `A1`, `A2`, `B1`, `B2`. The second mark sets the branch. It stays in place while you wait for an ending. A first boon earned on the second mark goes straight from Start to an ending. A callback such as `mask.callback.B1` displays “Recall Mask · B1” and points to the original exchange. A connection uses `reply.link` and supplies two topics. The next opening remembers both.

In Dev, each completed exchange has a one-based `run` number. Use `sent`, `opened`, `steps[].body` and `answered` for bodies and attempts. Within a step, `choices` preserves sibling order and `choice` is the exact selection, including `link` or `end2:3`. Use `selected.id` to find the line. The normalized `route` alone cannot distinguish alternate endings. Follow `reference.exchange` for a follow-up, `choices[].from` for a returning option, `choices[].callback` for the resolved exchange and `link.from` for a connection. An unopened message and its plan live in `pending`. The trace is for development and can reveal unread content.

### Example trace

The [route fixture](../tests/channel.test.js) uses layout 24. Exchange 1 is an extended branch, sent after test 1 in Body 1. The live example opens and answers all three steps in Body 1. The regression test also defers the last step to Body 2.

**The System** · Your body gave out before your work ethic did. Read that again. #Ownership

**Unrecognized communication** · Body 1 · Fell at test 1 (`source.fall`)

**Choose a track.** (`prompt.fall.0`)

| Step | Offered lines in order | Selected |
| --- | --- | --- |
| 1 | Mask / Ghost / Glitch / Occult | 2 · `glitch.via` |
| 2 | Occult / Ghost / Mask | 0 · `mask.via` |
| 3 | Mask · Start / Ghost · Start | 1 · `ghost.Start` |

The saved route is `[2,0,1]`. Ghost alone starts, with counts `[0,1,0,0]`. No boon is awarded. In the six-body test, exchange 5 follows up on exchange 1. Exchange 6 earns Mask A1 and exchange 7 can recall it.

## Persistence and integration decisions

- Version 50 and its keys stay unchanged. The run and its carried `way` share the same channel state. The initial layout uses the opening seed as an unsigned integer. Branch and opportunity draws never advance the deal, market or check generator. Reloading or retrying preserves the layout. Counted falls advance the body number. Stopping after a completed test shows the loss screen before the next wake.
- A legacy save retains the old ceiling for its current body. Future eligibility keeps that ceiling and any higher qualification evidenced by the current step, settled pass or retained fallen body tags. Reaching step 3 proves test 2 passed. Falling at test 2 alone proves no such thing. For a completed counted body, it also keeps the old entitlement of the next body. Migration sends no retrospective messages. Only openings supported by those records count as used. If the immediately preceding fall is known, it can trigger a return.
- Old transcripts and spoken counts remain on the save. A queued legacy Harvest report moves to history. A conversation or sign screen already under way can finish once. Finishing a waking sign leaves other awards available for later. Old assigned, held and outstanding offers close their tracks. An offer waiting for its legacy yes stays there. Other outstanding offers become unassigned awards. No invented choices, middle, ending or points are added. A callback to an imported award uses a generic line.
- Boons earned in the channel are permanent. Assigning during setup, a test, its result or a loss reserves the sign until the next step or deal. Assigning between tests equips it for the upcoming test. The existing rules determine eligible signs, certification and which duplicate moves to reserve. A persona first displayed by an immediate channel assignment uses a separate draw. Channel actions skip the normal turn, settlement and result recording paths.
- The full run save carries the draft through waking even if separate storage keys are missing. Clicking in a stale tab reloads the newer save and discards the stale click. A Dev boon preset cannot close a track during a pending exchange.
- Escape ends the game without another payout or a message from the System. Prior receipts and transcripts stay in storage. The win screen omits the old permission line and payout.
- The welcome, first passing valuation and approach to Harvest each get a one-time System message. Qualification, growth and falls get their own reactions. The other sender’s question carries its own badge without a separate announcement. An active banner from an older save moves into the current thread with its saved wording. Dismissed tips stay dismissed. The merged deal, later parts, route bookings, tests, Harvest condition, records and log keep their existing rules.

Use Node 22 and run `env -u PLEB_RULES npm test` and `env -u PLEB_RULES npm run test:design`. The game tests use fixed outcomes and canvas choices. The design suite in this checkout retains the historical conversation comparison through the legacy turning code. Neither command needs the live canvas server.
