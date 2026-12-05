status: done
owner: qa
round: 3

# Task 09: QA quick review - round 3

## Goal
Run a quick round-3 review: confirm QA-07 is fixed in `output/game-design.md`, re-run the gates and your round-2 real-keys script against the unchanged build to show no regression, and write `reviews/round-3.md` with a verdict.

## Inputs
- `reviews/round-2.md` (your round-2 report; QA-07 was the only open issue)
- `reviews/playtest/round-2/play.mjs` (your round-2 real-keys script)
- `tasks/01-game-designer.md` "Round 3" sections (claims to verify, not evidence): QA-07 fixed in `output/game-design.md` 4.1 (state table lines 63 and 66, transition table lines 82 and 87)
- `brief.md`, `docs/roguelike-principles.md`, `agents/qa-tester.md`
- `output/game-design.md`, `output/game/index.html` (unchanged since round 2; last modified 15:02)

## Deliverables
- `reviews/round-3.md`
- `reviews/playtest/round-3/` (gate playtest output, your `play.mjs` copy and its output)

## Acceptance criteria
- [x] Gates run first, both final lines and every FAIL line pasted: `npm run check`, `npm run playtest -- --out reviews/playtest/round-3`.
- [x] QA-07 re-checked by reading `output/game-design.md` 4.1 against 11.3, and confirmed against the build with one real-keys `Shift+R` press in `TARGETING` and one in `TRANSITION`. Listed under "Fixed since last round" only if seen fixed.
- [x] Your round-2 `play.mjs` copied to `reviews/playtest/round-3/play.mjs` (output path set to round-3) and run unchanged otherwise; final line pasted. Every FAIL becomes an issue.
- [x] Confirm the build files (`output/game/index.html`, `output/game/levels.js`) are unchanged since round 2, e.g. by timestamp or hash.
- [x] Report in the exact `reviews/round-N.md` format from `agents/qa-tester.md`. The AC table and principles checklist may carry the round-2 verdicts forward, citing `reviews/round-2.md`, wherever the build is unchanged and the round-3 gates and `play.mjs` still pass. Scores and verdict follow the verdict rule.
- [x] Any new issue gets a new unique ID starting at `QA-08`, with severity, exactly one owner, file, problem and expected fix.

## Out of scope for this task
- A full new play-through or new test coverage beyond the items above (this is a quick round).
- Fixing anything, or editing any file outside `reviews/`.
- COULD-tier features (cut in design section 14).

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check`
  - `npm run playtest -- --out reviews/playtest/round-3`
  - `node reviews/playtest/round-3/play.mjs`
- Paste the final output lines here:
  - `npm run check` -> `CHECK PASS (20 checks)` (script size 2277 lines). No FAIL lines.
  - `npm run playtest -- --out reviews/playtest/round-3` -> `PLAYTEST PASS (39 checks)`. No FAIL lines; restart measured 468 ms (first-key AudioContext start, as in rounds 1-2).
  - `node reviews/playtest/round-3/play.mjs` -> `PLAY PASS (170 checks)` (exit 0, no FAIL lines). Full output: `reviews/playtest/round-3/play-output.txt`.
  - ASCII check (node byte scan) on `reviews/round-3.md`, `play.mjs` and `play-output.txt`: 0 non-ASCII bytes, no BOM.

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only in your report and script; never save through a PowerShell pipeline.
- Producer gate after the round-3 design edit: `npm run check` -> `CHECK PASS (20 checks)`; design ASCII PASS (60707 bytes), 16 H2 headings. Re-run your own; do not copy.

## Completion report
_Filled in by the assignee when done._
- Files written:
  - `reviews/round-3.md`: the quick review in the qa-tester.md format. It contains:
    - Verdict PASS, scores 5/5/5/5/4/5 = 29/30;
    - the AC-01..AC-21 table, carried forward from round 2 with round-3 evidence lines;
    - gate, play.mjs, build-unchanged, QA-07 and regression subsections;
    - the G/D/R checklist, no new issues, and QA-07 under "Fixed since last round".
  - `reviews/playtest/round-3/play.mjs`: a copy of the round-2 script.
    - `diff` shows only the two header comment lines changed. Its output path is its own folder.
    - Output: `play-output.txt`, `play-report.json` and screenshots r01-r34d.
  - `reviews/playtest/round-3/`: gate playtest output (`report.json`, `00`-`09` screenshots).
- Summary:
  - Both gates pass and `play.mjs` passes 170/170. The check names and results are identical to round 2 (detail-stripped diff).
  - The build is unchanged since round 2:
    - `index.html`: 86561 bytes, modified 15:02:42, sha256 92a1dd13...;
    - `levels.js`: 6676 bytes, modified 13:37:00, sha256 2685fc28...;
    - both last modified before the round-2 gate (15:05:34) and play run (16:57:15).
  - QA-07 is fixed:
    - design 4.1 lines 63, 66, 82 and 87 now list `Shift+R` in TARGETING and TRANSITION, matching 11.3 (line 446);
    - real keys: `Shift+R` in TARGETING restarts in 4 ms (play-output.txt:145), and in TRANSITION in 8 ms with the old timer dead 1 s later (102-103, r15c).
  - No new issues.
- Assumptions:
  - The AC table and principles checklist carry the round-2 verdicts forward, as the task allows, because the build bytes are unchanged and the round-3 gates and `play.mjs` pass. Each row still cites round-3 evidence lines.
  - The QA-07 real-keys presses are the existing `play.mjs` checks:
    - TARGETING: `1`, then `Shift+R`; the check asserts the screen is `targeting` before the press (play.mjs:1197-1205);
    - TRANSITION: `>`, then `Shift+R` (QA-05 check).
    - No new test code was written (quick round; out of scope).
  - I did not diff the whole design against its round-2 text: there is no saved round-2 copy, and the files are untracked in git. I verified the QA-07 lines and the design ASCII (60707 bytes, 0 non-ASCII bytes).
  - Same staging rules as round 2: `debug` and `newRun` were used only for staging, and god mode only for walks.
- Known issues:
  - None open.
