# What the runs tell us

December 14, 2026 · Evidence through pt050

**The December 14 matched study predates the Harvest.** On the same opening bodies, the bot passed the three market tests about 13 percentage points more often than the three check tests at Depth 1. The difference was small by Depth 3. The study measured individual tests. It gives no estimate of the chance of finishing a playthrough.

## Historical pt050 rules

In the study build, one body faced three distinct big tests drawn from six. A final pass with a short key left a body on the road. Escape required all five pieces and a final pass. That ending has been retired. The playable now draws two distinct big tests and ends in a four-turn Harvest. Surviving with 25 or more is enough. See the [current guide](playtesting.md#rules-in-this-checkout).

| Build | What changed |
| --- | --- |
| pt043–044 | Three Depths, then the ability to encounter your own earlier bodies. |
| pt045–048 | The longer playthrough, conversations, boons, and the tracks that lead to them. |
| pt049 | The key, revised parts, and a market roll that normally lands on the part used. |
| pt050 | Three distinct big tests drawn from six for each body. The road reveals the next test before preparation. Practice and the local results log are separate from normal run progress. |

### December 14 matched comparison

The archived study took 400 bodies per Depth at the last stop before a big test. Each faced all six tests with eight matched random starts. That gives 3,200 attempts per cell and 57,600 attempts overall. The unit of comparison is the body within its Depth. Later Depths contain survivors. The Depth 3 column compares the same six earlier variants at target 25. None of those attempts faced the Harvest.

| Big test | Depth 1 · target 13 | Depth 2 · target 19 | Depth 3 · target 25 |
| --- | ---: | ---: | ---: |
| Stress Test | 44.1% | 38.0% | 44.6% |
| Multiple Checks | 44.9% | 35.3% | 44.7% |
| Accumulating Pressure | 43.2% | 35.4% | 48.9% |
| Open Market | 56.4% | 38.0% | 41.9% |
| Unfavourable Market | 56.1% | 40.3% | 45.1% |
| Falling Market | 58.3% | 42.4% | 47.0% |

The paired market advantage was **+12.8 points** at Depth 1 (95% interval +11.1 to +14.6), **+4.0** at Depth 2 (+2.6 to +5.5), and **−1.4** at Depth 3 (−2.8 to 0.0). Multiple Checks cost the most Condition at each Depth. That damage could matter later even on a pass.

The bot never used doses or armed the Valve. It also ignored second aims, varying check strength and individual Open Market prices when choosing actions. These limits make the first test a useful subject for human playtesting. The study cannot establish human difficulty or the chance of completing a key.

The source is `analysis/2026-12-14-pt050-matched/` in the local archive. Its README, report, manifest, matched rows and paired contrasts remain together. The original engine and content hashes are in [Development](development.md). See the [playtest guide](playtesting.md) for how to read new results.

## The earlier six-Depth game

The September and October figures below count **whole runs under the older Appraisal rules**. The creator's roughly 30% to low-40s bot clear range belonged to that design. A pt050 big-test pass measures a different outcome.

| Date in 2026 | Study | Bot result | What to keep in mind |
| --- | --- | ---: | --- |
| Sept 23 | First full simulation | 24 / 316,800 (0.008%) | Default Appraisal sets only. The greedy bot struggled. Only aggregate evidence survives for this study. |
| Sept 26–27 | Planning baselines | 8,588 / 40,000 (21.47%) and 7,421 / 40,000 (18.55%) | The opening pool, rules and planner changed. Treat these as separate reference points. |
| Sept 29 | Integrated D | 335 / 1,000 (33.5%) | Planning maintenance and protecting production mattered. |
| Oct 3 | Salvage supply, D-S1 | 95 → 87 clears on 200 pairs | Fewer intact parts made salvage feel scarcer. The paired difference of −4 points had a 95% interval of −12.1 to +4.1. |
| Oct 5 | Prepared baseline | 2,547 / 6,000 (42.45%) | The corrected report includes 3,219 retained games plus 2,781 completed after recovery. Count them once. |
| Oct 5 | Bot fixes on unchanged rules | 650 → 952 clears on 1,500 pairs | Better Protection use and planning shifted clears from 43.3% to 63.5%. The creator stopped the comparison after viewing interim results. |
| Oct 7 | Candidate confirmation | 744 / 1,500 (49.6%) | The older package cleared 630 on those seeds. Both rules and bot changed. |
| Oct 8–9 | Revised targets, working candidate, then v2b +1 | 582 / 1,500 (38.8%), 651 / 1,500 (43.4%), 506 / 1,400 (36.1%) | Separate comparisons. The v2b spread between easiest and hardest sets narrowed to 3.9 points. |
| Oct 10 | Complication confirmation | 646 / 1,400 (46.1%) | Full package at five seconds per decision. Isolating complications shifted clears by +0.9 points, with an interval spanning zero. |
| Oct 10–11 | Overtime experiments, then v2h | 70 / 200 (35.0%) for v2h | The same 200 openings were reused. v2h changed several settings together. This was exploratory. |

**Why the bot version matters.** The October 5 comparison gained 302 clears with unchanged game rules. Compare results only after identifying the rules, bot, sample, endpoint and whether openings were shared. Rates from different rows do not form a difficulty trend.

### What human play added

- **September 26.** A player held through Depth 1 with a support-heavy opening. A separate run spent heavily chasing Depth 3. The logs show different responses to pressure and include a session that ended mid-decision.
- **October 3.** After three early misses the player passed twice and lost the final Appraisal 73 to 74. They liked the extra pressure from scarce salvage. Full D-S1 stayed the default at that point. The 2-Credit recovery fee stayed in place.
- **October 9.** A market-led body passed all six Appraisals. The export ends at the final Viability prompt, so the outcome remains incomplete. One experienced player's run cannot establish the difficulty for a newcomer.

## Finding the evidence

The local project archive holds the original reports, human logs, seed exclusions and simulation records. Its `run-archive/README.md` indexes all 89 analysis folders and links to the 49 ZIPs. Use `run-archive/restore.py` to verify or recover individual studies. The repository contains this digest. For a historical audit, begin with the study directory under `analysis/` and the report named below. For player accounts use the dated folders under `playtest-runs/`.

| Question | Local source |
| --- | --- |
| Early baselines and integrated D | `2026-10-05-baseline-6000-recovery/REPORT.md`, historical comparison and corrected tables |
| Salvage and the independent corrections | `2026-10-03-d-salvage-supply/REPORT.md` and the independent review under `playtest-runs/2026-10-02-design-review/` |
| Bot changes | `2026-10-05-policy-fixes/REPORT.md` and `2026-10-06-bot-round2/REPORT.md` |
| Candidate comparisons | `SUMMARY.md` in `2026-10-07-confirmation`, `2026-10-08-revision-package`, `2026-10-09-working-candidate` and `2026-10-10-candidate-v2b-confirmation` |
| Complications, Overtime and v2h | October 10 folders ending in `complication-confirmation/SUMMARY.md`, `overtime-pilot-extension/SUMMARY.md` and `v2h-quick-check/README.md` |

For future comparisons, record the commit, player or policy, sample size, reuse of openings, outcome definition, limitations and decision alongside the results. Keep the original human accounts and protected seed lists local. A table can answer “what happened?” while individual records let us audit a count, inspect an anomaly or compute a measure we had not thought to ask for.
