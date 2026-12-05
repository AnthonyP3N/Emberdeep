# Studio Board

_Maintained by the Producer._

- Project: **Emberdeep** (brief v2, `brief.md`), team mode
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`
- Current phase: **SHIPPED** (round 3 PASS, no open issues); release notes in `output/RELEASE_NOTES.md`
- Review round: 3 of max 5 (round 1: FAIL 25/30; round 2: PASS 29/30; round 3: PASS 29/30)

| # | Task file | Owner | Status | Round | Last gate line |
|---|---|---|---|---|---|
| 01 | `tasks/01-game-designer.md` | designer | done (round 3 accepted, QA-07) | 3 | self-test: ASCII PASS (60707 bytes); H2 headings: 16; npm run check: CHECK PASS (20 checks) |
| 02 | `tasks/02-level-designer.md` | level | done (round 2 accepted, QA-03) | 2 | npm run check:levels: CHECK PASS (7 checks) (round 2 re-run) |
| 03 | `tasks/03-developer-m1.md` | dev | done (accepted) | 1 | CHECK PASS (20 checks) / PLAYTEST PASS (32 checks) (reviews/playtest/gate-m1) |
| 04 | `tasks/04-qa-tester-m1.md` | qa | done (accepted) | 1 | reviews/m1.md Verdict: PASS; CHECK PASS (20 checks) / PLAYTEST PASS (32 checks) / PLAY PASS (57 checks) |
| 05 | `tasks/05-developer-m2.md` | dev | done (accepted) | 1 | CHECK PASS (20 checks) / PLAYTEST PASS (39 checks) (reviews/playtest/gate-05) |
| 06 | `tasks/06-developer-m3.md` | dev | done (round 2 accepted) | 2 | CHECK PASS (20 checks, 2277 lines) / PLAYTEST PASS (39 checks) (reviews/playtest/gate-06-r2) |
| 07 | `tasks/07-qa-tester.md` | qa | done | 1 | reviews/round-1.md Verdict: FAIL, 25/30; CHECK PASS (20 checks) / PLAYTEST PASS (39 checks); play.mjs PLAY FAIL (4 of 157) |
| 08 | `tasks/08-qa-tester-round-2.md` | qa | done | 2 | reviews/round-2.md Verdict: PASS, 29/30; CHECK PASS (20 checks) / PLAYTEST PASS (39 checks); PLAY PASS (170 checks) |
| 09 | `tasks/09-qa-tester-round-3.md` | qa | done | 3 | reviews/round-3.md Verdict: PASS, 29/30, no open issues; CHECK PASS (20 checks) / PLAYTEST PASS (39 checks); PLAY PASS (170 checks) |

## Gate plan
| After | Gate command | Must end in |
|---|---|---|
| 02 level | `npm run check:levels` | `CHECK PASS` |
| 03 dev M1 | `npm run check` then `npm run playtest -- --skip throw,spells --out reviews/playtest/gate-m1` | `CHECK PASS` / `PLAYTEST PASS` |
| 05 dev M2 | `npm run check` then `npm run playtest -- --out reviews/playtest/gate-05` | `CHECK PASS` / `PLAYTEST PASS` |
| 06 dev M3 | `npm run check` then `npm run playtest -- --out reviews/playtest/gate-06` | `CHECK PASS` / `PLAYTEST PASS` |
| 06 dev round 2 | `npm run check` then `npm run playtest -- --out reviews/playtest/gate-06-r2` | `CHECK PASS` / `PLAYTEST PASS` |
| revisions | `npm run check` then `npm run playtest -- --out reviews/playtest/gate-<task>` | `CHECK PASS` / `PLAYTEST PASS` |

## Log
- Round 1 planned. Task 01 written and dispatched to `designer`.
- Task 01 done; gate: status done, self-test pasted (ASCII PASS, 16 H2 headings). Producer re-ran ASCII check: PASS. Task 02 written and dispatched to `level`.
- Producer wait on task 02 was stopped by low system memory; boss said resume. Task 02 done; Producer gate npm run check:levels: CHECK PASS (7 checks); levels.md ASCII PASS. Task 03 written and dispatched to `dev`.
- Task 03 done (self-test pasted). Producer gate: npm run check -> CHECK PASS (20 checks); npm run playtest -- --skip throw,spells --out reviews/playtest/gate-m1 -> PLAYTEST PASS (32 checks). Task 04 written and dispatched to `qa`.
- Task 04 done: reviews/m1.md Verdict: PASS, no blockers/majors. 3 minor notes routed: note 1 -> task 05 (M2), notes 2 and 3 -> task 06 (M3). Task 05 written and dispatched to `dev`.
- Task 05 done (self-test pasted). Producer gate: CHECK PASS (20 checks, script 1558 lines); npm run playtest -- --out reviews/playtest/gate-05 -> PLAYTEST PASS (39 checks). Task 06 written and dispatched to `dev`.
- Task 06 done (self-test pasted; all SHOULD built, none cut). Producer gate: CHECK PASS (20 checks, script 2259 lines); npm run playtest -- --out reviews/playtest/gate-06 -> PLAYTEST PASS (39 checks), restart 433 ms. Task 07 written and dispatched to `qa` (review round 1).
- Task 07 done: reviews/round-1.md Verdict: FAIL (25/30). Issues: QA-01 major (dev), QA-02/05/06 minor (dev), QA-03 minor (level), QA-04 minor (designer). Round 2: tasks 01, 02, 06 set to changes_requested; order designer -> level -> dev -> qa.
- Round 2: designer fixed QA-04 (spawn safety = Chebyshev >= 6); Producer ASCII re-check PASS (60405 bytes). Task 02 reopened for QA-03 and dispatched to `level`.
- Round 2: level fixed QA-03; Producer gate npm run check:levels -> CHECK PASS (7 checks); levels.md ASCII PASS (7376 bytes). Task 06 reopened for QA-01, QA-02, QA-05, QA-06 and the QA-04 rule; dispatched to `dev`.
- Round 2: dev fixed QA-01, QA-02, QA-05, QA-06 and the QA-04 rule. Producer gate: CHECK PASS (20 checks, 2277 lines); npm run playtest -- --out reviews/playtest/gate-06-r2 -> PLAYTEST PASS (39 checks). Task 08 written and dispatched to `qa`.
- Task 08 paused mid-review: QA agent hit its usage limit (auto-resumes 4:50pm). Gates re-run by QA: CHECK PASS (20 checks) / PLAYTEST PASS (39 checks). Not shipped: no round-2 verdict yet.
- QA resumed after its usage limit and finished task 08: reviews/round-2.md Verdict: PASS (29/30), QA-01 to QA-06 confirmed fixed; QA-07 minor (designer, doc only) left open. Build unchanged since QA gates (index.html 15:02). output/RELEASE_NOTES.md written. SHIPPED.
- Boss asked for 1 more quick round. Round 3 scope: QA-07 (designer, doc only), then QA round 3 quick review. Task 01 reopened and dispatched to `designer`.
- Round 3: designer fixed QA-07 (4.1 tables). Producer gate: design ASCII PASS (60707 bytes), 16 H2; npm run check -> CHECK PASS (20 checks); build unchanged (index.html 15:02). Task 09 written and dispatched to `qa`.
- Task 09 done: reviews/round-3.md Verdict: PASS (29/30), QA-07 confirmed fixed, no new issues. output/RELEASE_NOTES.md updated. SHIPPED.
