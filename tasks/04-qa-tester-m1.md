status: done
owner: qa
round: 1

# Task 04: QA M1 gate review

## Goal
Play and check the M1 core build and write a short gate report `reviews/m1.md` that lists only blockers and majors within M1 scope, each with an owner, file and concrete expected fix.

## Inputs
- `brief.md` (`<acceptance_criteria>`, `<controls>`, `<technical_contract>`)
- `docs/roguelike-principles.md`
- `docs/test-hook.md`
- `output/game-design.md`, `output/levels.json`, `output/levels.md`
- `output/game/index.html`, `output/game/levels.js`, `output/game/DEV_NOTES.md`
- `tasks/03-developer-m1.md` (M1 scope, acceptance criteria and out-of-scope list)
- `agents/qa-tester.md` (how to review, verdict rule)

## Deliverables
- `reviews/m1.md`
- `reviews/playtest/m1/` (playtest screenshots, `report.json`, your `play.mjs` and its screenshots)

## Acceptance criteria
- [ ] Gates run first, final lines and every FAIL line pasted: `npm run check` and `npm run playtest -- --skip throw,spells --out reviews/playtest/m1`.
- [ ] A real-keys Playwright script `reviews/playtest/m1/play.mjs` opens the game from `file://`, starts from the title screen with the keys a new player would press (including typing a custom seed), moves with arrows, WASD, `h j k l` and `y u b n`, waits with `Space` and `.`, fights a Grave Rat (screenshot right after a hit and 1 s later), descends a floor with `>` and with `Enter` (transition screenshot), reaches Floor 5 and relights the Heartflame (you may use `GAME_TEST.debug.gotoFloor` / `godMode` to get there), dies and presses `R`, and uses `Shift+R` mid-run. Load once with `?seed=ABC123` and confirm the seed shown.
- [ ] You opened every screenshot you cite and checked: map, HUD and log do not overlap; log shows the last 4 messages; text not garbled; sprites distinct (not bare letters); unseen tiles hidden and remembered tiles dimmed (AC-06).
- [ ] M1-scope AC table with PASS / FAIL and evidence for: AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07 (melee part only), AC-12 (Heartflame part only), AC-13, AC-15, AC-16 (fx at rest), AC-17 (M1 keys only). Mark the rest "not in M1".
- [ ] Principles check for the M1-relevant IDs: G1, G2, G3, G5, D2, D3 (met / partly / no, with evidence).
- [ ] Static code read of `output/game/index.html` for M1 bugs: softlocks, undefined variables, `Math.random`, separate test-hook code paths, generation edge cases, hard-coded maps.
- [ ] Issues table lists **only blockers and majors** (IDs `QA-01`, `QA-02`, ... unique), each with owner (designer / level / dev), file, problem and expected fix. Missing M2/M3 features are **not** issues.
- [ ] Verdict line: `Verdict: PASS` if no blocker or major in M1 scope and both gates pass; `FAIL` otherwise; `BLOCKED` if the playtest cannot run.

## Out of scope for this task
- M2 features (MP gain/spend, Torch drain, spells, targeting, items, identification, throw) and M3 features (other enemies, Heart Warden, SHOULD tier, juice, audio, localStorage, help overlay): do not report them missing.
- Minor issues and polish (keep them out of the issues table; you may list up to 3 under a "Notes for later" line).
- The 6-criterion rubric score (that is for the full review, task 07).
- Editing any file outside `reviews/`.

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check`
  - `npm run playtest -- --skip throw,spells --out reviews/playtest/m1`
  - `node reviews/playtest/m1/play.mjs`
- Paste the final output lines here (both gate lines and the last line your `play.mjs` prints):
  - `npm run check` -> `CHECK PASS (20 checks)` (no FAIL lines)
  - `npm run playtest -- --skip throw,spells --out reviews/playtest/m1` -> `PLAYTEST PASS (32 checks)` (no FAIL lines)
  - `node reviews/playtest/m1/play.mjs` -> `PLAY PASS (57 checks)`

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only in `reviews/m1.md` and `play.mjs`; never save through a PowerShell pipeline.
- Report format: use the `reviews/round-N.md` structure from `agents/qa-tester.md` with heading `# QA Review - M1 gate`, minus the Scores line.
- The Producer's own gate on this build: `CHECK PASS (20 checks)` / `PLAYTEST PASS (32 checks)` (`reviews/playtest/gate-m1/`). Re-run your own; do not copy these.

## Completion report
_Filled in by the assignee when done._
- Files written:
  - `reviews/m1.md`: the M1 gate report. Verdict PASS. It contains the M1 AC table, playtest evidence, the G1/G2/G3/G5/D2/D3 checklist, the static code read, an issues table (none) and 3 notes for later.
  - `reviews/playtest/m1/play.mjs`: the real-keys Playwright script (57 checks), plus `play-report.json` and screenshots `p01`-`p19`, `p10a` and `p13a`.
  - `reviews/playtest/m1/` also holds the gate playtest output: `report.json` and `00`-`09` screenshots.
- Summary:
  - Both gates and play.mjs pass. No blocker or major issue was found in M1 scope, so `Verdict: PASS`.
  - play.mjs covered the full new-player path with real keys: title, typed seed, all 16 move keys, waits, a first-strike rat fight with screenshots after the hit and 1 s later, the staged-rat telegraph, stairs via `>` and `Enter` (transition screenshots, auto end 837 ms, Enter skip), the F5 altar and victory, death and `R`, `Shift+R`, and `?seed=ABC123`.
  - It also swept 1000 generated floors with 0 failures and measured fog-of-war luminance from canvas pixels for AC-06.
  - I opened every cited screenshot.
- Assumptions:
  - God mode was used only while walking to the stairs and the altar, as the task allows for reaching Floor 5. Every move and descend was a real key press.
  - `debug.place` was used only to stage a Grave Rat for the telegraph test and the death. The bites, the kill and the death all happened through real keys.
  - "Notes for later" holds the 3 minor findings. The task keeps minor issues out of the issues table, so no QA IDs were assigned and `QA-01` stays free for the next review.
- Known issues: none in M1 scope.
  - 3 minor notes for later are in `reviews/m1.md`: the lowercase `?seed=` is not uppercased; `state().fx` is a constant that M3 must wire to real effects; remembered floor tiles are only slightly brighter than unseen black.
