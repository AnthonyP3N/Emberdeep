status: done
owner: qa
round: 2

# Task 08: QA full review - round 2

## Goal
Re-review the revised Emberdeep build: confirm by playing that every round-1 issue (QA-01 to QA-06) is fixed, re-check the whole build for regressions against the brief, design, level data and principles, and write `reviews/round-2.md` with a verdict.

## Inputs
- `reviews/round-1.md` (your round-1 report: issues QA-01 to QA-06, AC table, principles checklist)
- `reviews/playtest/round-1/play.mjs` (your round-1 real-keys script; reuse and extend it)
- Round 2 revisions and their reports (claims to verify, not evidence):
  - `tasks/01-game-designer.md` "Round 2" sections: QA-04, spawn safety redefined as Chebyshev distance >= 6 in `output/game-design.md` 9.2.
  - `tasks/02-level-designer.md` "Round 2" sections: QA-03, `output/levels.md`:47.
  - `tasks/06-developer-m3.md` "Round 2" sections: QA-01, QA-02, QA-05, QA-06 and the QA-04 rule in `output/game/index.html`.
- `brief.md`, `docs/roguelike-principles.md`, `docs/test-hook.md`, `agents/qa-tester.md`
- `output/game-design.md`, `output/levels.json`, `output/levels.md`, `output/game/index.html`, `output/game/levels.js`, `output/game/DEV_NOTES.md`

## Deliverables
- `reviews/round-2.md`
- `reviews/playtest/round-2/` (gate playtest output, your `play.mjs`, its screenshots and report)

## Acceptance criteria
- [x] Gates run first, both final lines and every FAIL line pasted: `npm run check`, `npm run playtest -- --out reviews/playtest/round-2`.
- [x] Each of QA-01 to QA-06 re-tested **by playing or sweeping**, not by reading reports, with evidence:
  - QA-01: a Floor 5 sweep of at least 200 seeds, plus a real-keys Shadow Step bypass of the Warden on a seed that failed in round 1 (e.g. SW10O7), with a screenshot.
  - QA-02, QA-05, QA-06: real key presses.
  - QA-03 and QA-04: document consistency, plus a spawn-distance sweep using the design's Chebyshev rule.
  - Each is listed under "Fixed since last round" only if you saw it fixed; otherwise re-open it with the same ID.
- [x] Full regression with `reviews/playtest/round-2/play.mjs` (your round-1 coverage from `agents/qa-tester.md` step 4, plus the checks above). You opened every screenshot you cite.
- [x] AC table for all of AC-01 to AC-21 and principles checklist for all of G1-G5, D1-D4, R1-R8, each with evidence, refreshed for this build.
- [x] Regression list from `agents/qa-tester.md` checked again.
- [x] Any new issue gets a new unique ID starting at `QA-07`, with severity, exactly one owner, file, problem and concrete expected fix.
- [x] Rubric scores (total /30) and a verdict per the verdict rule in `agents/qa-tester.md`; report in the exact `reviews/round-N.md` format.

## Out of scope for this task
- Fixing anything, or editing any file outside `reviews/`.
- Treating COULD-tier features (cut in design section 14) as missing.
- Re-raising round-1 "Notes for later" or design preferences as majors unless they break an AC or principle.

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check`
  - `npm run playtest -- --out reviews/playtest/round-2`
  - `node reviews/playtest/round-2/play.mjs`
- Paste the final output lines here (both gate lines and the last line your `play.mjs` prints):
  - `npm run check` -> `CHECK PASS (20 checks)` (script size 2277 lines). No FAIL lines. Re-run after the report was written: same result.
  - `npm run playtest -- --out reviews/playtest/round-2` -> `PLAYTEST PASS (39 checks)`. No FAIL lines; restart measured 391 ms. `report.json`: verdict PASS, 39 results, 0 failed.
  - `node reviews/playtest/round-2/play.mjs` -> `PLAY PASS (170 checks)`.
    - The 4 round-1 game-finding FAILs now pass, or became INFO lines where the levels.md rule they tested was withdrawn.
    - Full output: `reviews/playtest/round-2/play-output.txt`.
  - ASCII check (node byte scan) on `reviews/round-2.md`, `play.mjs` and `play-output.txt`: 0 non-ASCII bytes, no BOM.
  - `output/game/index.html` was last modified at 15:02, before the gates (15:05) and play.mjs (16:57). So all evidence is from the current build.

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only in your report and script; never save through a PowerShell pipeline.
- Producer gate on this build (re-run your own, do not copy): `CHECK PASS (20 checks)` (script size 2277 lines) / `PLAYTEST PASS (39 checks)` (`reviews/playtest/gate-06-r2/`, restart 398 ms).
- If a `play.mjs` check that failed in round 1 was a game finding, it must now pass or stay an open issue.

## Completion report
_Filled in by the assignee when done._
- Files written:
  - `reviews/round-2.md`: the full review in the qa-tester.md format. It contains:
    - Verdict PASS, scores 5/5/5/5/4/5 = 29/30;
    - the AC-01..AC-21 table, with the AC-20 SHOULD list;
    - the playtest evidence;
    - gate, play.mjs, spec-check, static-read and regression subsections;
    - the G/D/R checklist, issue QA-07, and "Fixed since last round" for QA-01..QA-06.
  - `reviews/playtest/round-2/play.mjs`: the round-1 real-keys script, extended with QA-01..QA-06 re-tests, a 200-seed Floor 5 trap scan, a 2000-seed generation-robustness sweep, and a real-keys bypass on SW10O7, SW1P43 and SW2VVW (170 checks).
    - Output: `play-output.txt`, `play-report.json`.
    - Screenshots r01-r34d. I opened every one cited in the report.
  - `reviews/playtest/round-2/`: gate playtest output (`report.json`, `00`-`09` screenshots).
- Summary:
  - Both gates pass; every AC (AC-01..AC-21) passes; every G, D and R principle is met. D2 moved from partly to yes.
  - All 6 round-1 issues were seen fixed by playing or sweeping:
    - QA-01: 0 enemies, items or traps on the 14 protected Floor 5 tiles, over 200 + 200 + 2000 seeds. A real-keys damage-free bypass and victory on SW10O7, SW1P43 and SW2VVW (r34-r34c).
    - QA-02: the pack closes after an `I` or `E` use; the next `2` aims Shadow Step (r10b).
    - QA-03: levels.md:47 now matches design 9.2. F1 potion within 12 steps on 200/200.
    - QA-04: Chebyshev >= 6 in all 5 doc places. 0 violations over 11000 floors.
    - QA-05: `Shift+R` during the fade starts a new run in 5 ms; the old timer is dead (r15c).
    - QA-06: "a/an" pickup text (r09, r15).
  - 1 new minor issue, QA-07 (designer): the design's 4.1 state and transition tables omit `Shift+R` in TARGETING and TRANSITION, contradicting 11.3. The build follows 11.3.
- Assumptions:
  - `GAME_TEST.newRun` and the `debug` calls (place, give, setHp, setMp, gotoFloor) were used only for staging. God mode was on only while walking to the stairs or the arena, and off before every tested action. Every tested action was a real key press or right-click.
  - Round-1 checks that tested the withdrawn levels.md rule (start room clear of pickups, potion outside the start room) are now INFO lines. The new levels.md:47 rule (F1 Mend Wounds within 12 walking steps, start room allowed) is checked instead.
  - The round-1 SWD seed note and its r35 screenshot were dropped. QA-01 is now covered by the 3-seed real-keys bypass and the sweeps.
  - The gate's 391 ms restart is the first trusted key creating the AudioContext (409 ms measured on my first key). Later restarts take 2-5 ms. Under the 1 s limit; not an issue (same as round 1).
  - Floors scored 4/5: I did not play a full unassisted 5-floor run, so "tense but winnable for a human" is supported by the sweeps and bots, not by my own play.
- Known issues:
  - QA-07 (minor, designer) is open. It does not block the PASS.
