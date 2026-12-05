status: done
owner: qa
round: 1

# Task 07: QA full review - round 1

## Goal
Review the finished Emberdeep build against the brief, the design, the level data and the roguelike principles, by running the gates and playing it with real keys, and write `reviews/round-1.md` with a verdict, scores, AC table, principles checklist and owned issues.

## Inputs
- `brief.md` (`<acceptance_criteria>` AC-01 to AC-21, `<scope_priorities>`, `<controls>`, `<technical_contract>`, `<visuals_audio_and_juice>`)
- `docs/roguelike-principles.md` (G1-G5, D1-D4, R1-R8)
- `docs/test-hook.md`
- `output/game-design.md`, `output/levels.json`, `output/levels.md`
- `output/game/index.html`, `output/game/levels.js`, `output/game/DEV_NOTES.md`
- `reviews/m1.md` (M1 gate and its 3 notes for later; notes 1-3 were routed to tasks 05 and 06)
- Completion reports in `tasks/01-game-designer.md`, `tasks/02-level-designer.md`, `tasks/03-developer-m1.md`, `tasks/05-developer-m2.md`, `tasks/06-developer-m3.md` (claims to verify, not evidence)
- `agents/qa-tester.md` (how to review, rubric, required report format, verdict rule)

## Deliverables
- `reviews/round-1.md`
- `reviews/playtest/round-1/` (gate playtest output, your `play.mjs`, its screenshots and report)

## Acceptance criteria
- [x] Gates run first and both final lines plus every FAIL line pasted: `npm run check`, `npm run playtest -- --out reviews/playtest/round-1`.
- [x] Real-keys Playwright script `reviews/playtest/round-1/play.mjs` covering at least everything in `agents/qa-tester.md` step 4:
  - title screen and legend readable in 30 s;
  - fight with screenshots right after a hit and 1 s later (shake gone);
  - pick up, use and throw an unknown item of **each** category, checking the log and whether it identified per design 8.4;
  - each of the 4 spells: preview, `Esc` and right-click cancel (no MP or turn), cast, MP spent;
  - a landed melee hit gives +2 MP and a wait gives +1 MP and costs Torch;
  - Torch at 0 (FOV 2, 1 HP per 5 turns);
  - descend with transition;
  - meet each MUST enemy (Warded Wisp vs melee before and after a spell, Mana Leech MP drain, Gargoyle Sentry lane telegraph, Heart Warden 2-turn slam telegraph);
  - win via the Heartflame, die, press `R`;
  - reload the page and confirm localStorage best stats persisted;
  - `?` help, `M` mute, `Shift+R`, `?seed=`.
  You may use `GAME_TEST.debug` to stage situations; the actions themselves go through real keys where a key exists.
- [x] You opened every screenshot you cite and checked layout (map / HUD / log never overlap; log shows last 4 messages), garbled text, sprite distinctness, visible feedback.
- [x] AC table for **all** of AC-01 to AC-21 with PASS / FAIL and evidence (command line, code line, or screenshot path). For AC-20 list each SHOULD feature present / missing.
- [x] Principles checklist: every ID G1-G5, D1-D4, R1-R8 marked yes / partly / no with evidence.
- [x] Spec check against `output/game-design.md` and `output/levels.json`: every control, rule, enemy, spell, item, weapon, hazard and floor parameter exists with the designed numbers; deviations become issues.
- [x] Static code read for bugs: softlocks, undefined variables, effects with no end, identification by a wrong action, generation edge cases, test-hook code paths separate from the keyboard path.
- [x] Regression list from `agents/qa-tester.md` checked: non-ASCII text, never-ending shake, log over map, throws passing enemies, wrong-action identification. Also confirm `reviews/m1.md` notes 1-3 are resolved (by playing, not by reading reports).
- [x] Issues table with unique IDs starting at `QA-01`; each issue has severity (blocker / major / minor), exactly one owner (designer / level / dev), file, problem and concrete expected fix.
- [x] Rubric scores (6 criteria, 1 to 5, total /30) and a verdict per the verdict rule in `agents/qa-tester.md` (FAIL on any blocker or major, any G not met, CHECK FAIL, PLAYTEST FAIL, or total < 24; BLOCKED if the playtest cannot run).
- [x] Report follows the exact `reviews/round-N.md` format in `agents/qa-tester.md`.

## Out of scope for this task
- Fixing anything, or editing any file outside `reviews/`.
- Treating COULD-tier features (cut in design section 14) as missing.
- Re-designing the game; design critique goes in the issues table only when it breaks an AC or principle (otherwise minor).

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check`
  - `npm run playtest -- --out reviews/playtest/round-1`
  - `node reviews/playtest/round-1/play.mjs`
- Paste the final output lines here (both gate lines and the last line your `play.mjs` prints):
  - `npm run check` -> `CHECK PASS (20 checks)`. No FAIL lines.
  - `npm run playtest -- --out reviews/playtest/round-1` -> `PLAYTEST PASS (39 checks)`. No FAIL lines; the restart check measured 437 ms, and 488 ms on a re-run.
  - `node reviews/playtest/round-1/play.mjs` -> `PLAY FAIL (4 of 157 checks failed)`.
    - All 4 FAILs are game findings, not script errors. They are logged in `reviews/round-1.md` as QA-01 (2 lines) and QA-03 (2 lines).
    - Full output: `reviews/playtest/round-1/play-output.txt`.
  - ASCII check (node byte scan) on `reviews/round-1.md`, `play.mjs` and `play-output.txt`: 0 non-ASCII bytes, no BOM.

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only in your report and script; never save through a PowerShell pipeline.
- Producer gates on this build (re-run your own, do not copy): M3 gate `CHECK PASS (20 checks)` (script size 2259 lines; brief budget about 1,800, check limit 2,400) / `PLAYTEST PASS (39 checks)` (`reviews/playtest/gate-06/`; restart measured 433 ms).
- Dev assumption to judge against the brief's `<controls>`: on the title screen plain `M` types into the seed box and `Shift+M` toggles sound (`tasks/06-developer-m3.md` Assumptions).
- Round 1 must be a genuine review: look hard.

## Completion report
_Filled in by the assignee when done._
- Files written:
  - `reviews/round-1.md`: the full review in the qa-tester.md format. It contains:
    - Verdict FAIL;
    - the AC-01..AC-21 table, with the AC-20 SHOULD list;
    - the playtest evidence;
    - gate, play.mjs, spec-check, static-read and regression subsections;
    - the G/D/R checklist and the issues QA-01..QA-06.
  - `reviews/playtest/round-1/play.mjs`: the real-keys Playwright script (157 checks). Its output is in `play-output.txt` and `play-report.json`. Screenshots are r01-r35, plus r07 previews, r10b, r15b, r34b and r34c. I opened every one.
  - `reviews/playtest/round-1/`: gate playtest output (`report.json`, `00`-`09` screenshots).
- Summary:
  - Both gates pass, and every MUST AC (AC-01..AC-19) passes. All 10 SHOULD features are present (AC-20), and AC-21 passes.
  - Every G principle is met; D2 is partly met. Scores 4/4/4/4/4/5 = 25/30.
  - Verdict FAIL because of 1 major issue, QA-01 (dev): on Floor 5 the generator places enemies and traps inside the sealed altar alcove and on the approach.
    - Over 200 Floor 5s: an enemy in the alcove 13 times (one on the landing tile).
    - On seed SW10O7 a hidden Mana Leech turns the designed damage-free Shadow Step bypass into HP 10 -> 7, MP 10 -> 0.
  - 5 minor issues:
    - QA-02 (dev): the pack stays open after a use.
    - QA-03 (level): levels.md:47 contradicts design 9.2 on start-room pickups.
    - QA-04 (designer): the Manhattan spawn rule lets an enemy start 3 moves away.
    - QA-05 (dev): `Shift+R` is ignored during the transition.
    - QA-06 (dev): the pickup log text differs from design 8.2.
  - All 3 m1 notes are confirmed fixed by play.
- Assumptions:
  - `GAME_TEST.newRun` and the `debug` calls (place, give, setHp, setMp, gotoFloor) were used only for staging. God mode was on only while walking to the stairs or the arena. Every tested action went through real key presses or a real right-click.
  - The generation sweeps (1000 floors) read `GAME_TEST.state()` after `newRun` / `gotoFloor`. This is a data check, not play.
  - AC-04 is judged by the metric the design defines (Manhattan 6), so it is a PASS. The weakness of that metric is filed as a minor design issue (QA-04).
  - Title `M` / `Shift+M` (dev assumption): accepted. Plain `m` must type a seed letter, and `Shift+M` is shown on the title and in help (r01, r02). So `M` still mutes everywhere a seed is not being typed. Not an issue.
  - The gate's 437-488 ms restart is the first trusted key creating the AudioContext (456 ms measured on the first key). Later restarts take 6-11 ms. Under the 1 s limit, so not an issue.
  - QA-05 is owned by dev, following design 11.3 and the brief, even though the design's 4.1 state table lists only `Enter` for TRANSITION.
- Known issues:
  - QA-01..QA-06 as listed in `reviews/round-1.md`. QA-01 must be fixed before a PASS.
  - The play.mjs final line stays `PLAY FAIL` until QA-01 is fixed and QA-03 is resolved (the levels.md rule is aligned, or the build changed).
