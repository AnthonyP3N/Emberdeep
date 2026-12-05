# QA Review - Round 3
Verdict: PASS
Gates: CHECK PASS (20 checks) / PLAYTEST PASS (39 checks)
Scores: brief 5/5, principles 5/5, design 5/5, correctness 5/5, floors 4/5, feel 5/5 (total 29/30)

This is a quick round (task 09):
- QA-07, the only open issue, is fixed in `output/game-design.md` 4.1. I confirmed it against the build with real `Shift+R` presses in TARGETING and in TRANSITION.
- The build is byte-for-byte the one I reviewed in round 2.
- Both gates and my unchanged round-2 real-keys script pass. All 170 checks have the same names and results as in round 2.
- There is no blocker, no major and no open issue, and every principle is met.

## Acceptance criteria (from brief.md)
The build is unchanged since round 2 (see "Build unchanged" below), and the round-3 gates and `play.mjs` pass. So each verdict carries forward from `reviews/round-2.md`. `play-output.txt:N` below means line N of `reviews/playtest/round-3/play-output.txt` from this round's run.

| AC | PASS/FAIL | Evidence |
|---|---|---|
| AC-01 | PASS | round-2 AC-01. Round 3: gate "zero console errors / page errors / network requests" PASS; play-output.txt:190-192 the same for the full session. |
| AC-02 | PASS | round-2 AC-02. Round 3: `CHECK PASS (20 checks)`; gate "no U+FFFD" PASS. |
| AC-03 | PASS | round-2 AC-03. Round 3: typed seed R1QAM starts the run (play-output.txt:7); `?seed=abc123` shows ABC123 and gives the same 5 floors as the typed seed (148-149); a different seed differs (150); 200 floor pairs regenerate identically (165). |
| AC-04 | PASS | round-2 AC-04. Round 3: gate "exit reachable on 150 floors" and "no enemy spawns within 6 tiles" PASS. play-output.txt:162-164: 1000 floors, unreachable 0, Chebyshev under 6: 0, walk under 6: 0. Lines 177-178: 10000 more floors, 0 errors, 0 under Chebyshev 6. |
| AC-05 | PASS | round-2 AC-05. Round 3: idle 1.5 s with no change (play-output.txt:10); 15 movement keys each move 1 tile for 1 turn (13); a key pressed during the animation is ignored (27). |
| AC-06 | PASS | round-2 AC-06. Round 3: fog luminance 30.1 / 11.5 / 0 (play-output.txt:151-153). |
| AC-07 | PASS | round-2 AC-07. Round 3: bump kill +2 MP, 7 -> 9 (play-output.txt:20). `Space` and `.` each give +1 MP and -1 Torch (11-12). |
| AC-08 | PASS | round-2 AC-08. Round 3: for all 4 spells, preview, `Esc` and right-click cancel with no MP or turn spent, and the casts cost 3 / 4 / 5 / 4 (play-output.txt:22-44; gate casting checks PASS). |
| AC-09 | PASS | round-2 AC-09. Round 3: pickup does not identify (48, 51); use does (52, 54); `G` with a full pack does (59); throw does not (68); elimination (84); per-seed disguises (85); Thunderclap at 1 HP leaves 1 (81). |
| AC-10 | PASS | round-2 AC-10. Round 3: Warden windup at distance 2 marks the 3x3 before any damage (play-output.txt:122); Sentry lock before fire (110); trap deals 2 only when it showed red (161). |
| AC-11 | PASS | round-2 AC-11. Round 3: Wisp (104-107), Leech (108-109), Sentry (110-115). |
| AC-12 | PASS | round-2 AC-12. Round 3: Warden fight and bypass on QAW25, then victory (117-134); real-keys damage-free bypass and victory on SW10O7, SW1P43 and SW2VVW (181, 184, 187; r34c-sw10o7-on-altar.png); gate god-mode bot wins (turn 239). |
| AC-13 | PASS | round-2 AC-13. Round 3: `R` from death in 5 ms (141), from victory in 4 ms (137); gate death screen and restart PASS. |
| AC-14 | PASS | round-2 AC-14. Round 3: localStorage records unchanged after a reload (146); reload returns to the title (147). |
| AC-15 | PASS | round-2 AC-15. Round 3: gate layout checks (map / HUD / log rects) all PASS; the log sits below the map in every screenshot I opened (r06-hit-plus-1s.png, r15c-shift-r-in-transition.png, r34c-sw10o7-on-altar.png). |
| AC-16 | PASS | round-2 AC-16. Round 3: shake 1.98 right after the hit, 0 at 307 ms, fx 0/0 at 1 s (play-output.txt:17-19; r06-hit-plus-1s.png). |
| AC-17 | PASS | round-2 AC-17. Round 3: gate "every control key runs without a page error" (72 entries). `Shift+R` works in TARGETING (145) and in TRANSITION (102-103); `M` and `?` work (136, 140, 143-144). |
| AC-18 | PASS | round-2 AC-18. Round 3: the potion stops at the first rat; the rat behind is untouched (play-output.txt:67; aim view r11-throw-aim.png); gate throw check PASS. |
| AC-19 | PASS | round-2 AC-19. Round 3: Torch 300 -> 0 with warnings (86-87); FOV 2 at 0 (89); -1 HP on the 5th and 10th dark turn (90); Oil +80, cap 300 (91-93). |
| AC-20 | PASS | round-2 AC-20: all 10 SHOULD features present. Round 3 re-ran them: Frost Ward (38), Mending Light (44), Longsword (100), Warhammer (115), Rune Trap (159-161), floating numbers / hit flash / shake (17), transition (96, 823 ms), Web Audio with mute (5, 143). |
| AC-21 | PASS | round-2 AC-21. Round 3: enemy budgets 4/6/9/12/14 with per-floor types (166); kit on F2/F3 (167); F1 potion within 12 steps on 200/200 (171); gate non-god bot dies on Floor 2 at turn 88. |

### Gates (run by me first this round)
- `npm run check` -> `CHECK PASS (20 checks)`; script size 2277 lines (same as round 2). No FAIL lines.
- `npm run playtest -- --out reviews/playtest/round-3` -> `PLAYTEST PASS (39 checks)`. No FAIL lines. Results are in `reviews/playtest/round-3/report.json`.
- The gate's restart measured 468 ms. As in rounds 1 and 2, that is the first trusted key creating the AudioContext: my first key measured 435 ms (play-output.txt:2). Later restarts took 4-5 ms. Under 1 s; not an issue.

### play.mjs (`reviews/playtest/round-3/play.mjs`)
- It is a copy of `reviews/playtest/round-2/play.mjs`. `diff` shows that only the two header comment lines differ. The output path is the script's own folder, so it writes to round-3 with no code change.
- `node reviews/playtest/round-3/play.mjs` -> `PLAY PASS (170 checks)`, exit 0, no FAIL lines. Full output: `play-output.txt`; data: `play-report.json`.
- Regression diff: the round-2 and round-3 outputs, with the detail text stripped, are identical. That covers 170 PASS lines plus the INFO lines, with the same names and the same results.

### Build unchanged since round 2
| File | Size | Last modified | SHA-256 |
|---|---|---|---|
| `output/game/index.html` | 86561 bytes (round 2: 86561) | 2026-12-04 15:02:42 (round 2: 15:02:42) | `92a1dd139462bb94bd992977e2b2f773633726387930c8eb33dbfc34cb4839c1` |
| `output/game/levels.js` | 6676 bytes | 2026-12-04 13:37:00 | `2685fc28e34f76663f999e92fe8507f3502fda628a6792f83d05e69204c7ad2a` |

- Both files were last modified before my round-2 gate run (report.json 15:05:34) and round-2 `play.mjs` run (16:57:15). So the round-2 evidence and the round-3 runs cover the same bytes.
- The gate's "levels.js matches levels.json" check also passes.
- The only round-3 change is `output/game-design.md` (60707 bytes, 0 non-ASCII bytes, no BOM; modified 17:04:08).

### QA-07 re-check: design 4.1 against 11.3
| Place in `output/game-design.md` | Now reads |
|---|---|
| 4.1 state table, TARGETING row (line 63) | Input accepted: "... `Esc`, right-click, `Shift+R` (abandon run, new run on Floor 1)" |
| 4.1 state table, TRANSITION row (line 66) | Input accepted: "`Enter` (skip), `Shift+R` (abandon run, new run on Floor 1)" |
| 4.1 transition table (line 82) | `TARGETING` + `Shift+R` (abandon run; targeting dropped, no MP spent) -> `PLAYER_INPUT` (new run, Floor 1) |
| 4.1 transition table (line 87) | `TRANSITION` + `Shift+R` (abandon run; the fade is cancelled) -> `PLAYER_INPUT` (new run, Floor 1) |
| 11.3 (line 446) | "`Shift+R` at any time during a run" starts a new run. It now agrees with 4.1. |

The PLAYER_INPUT row (line 78), the controls table (line 45) and D3 (line 558) were already consistent. 4.1, 11.3 and brief.md:102 now all say the same thing, and the build does it (next table).

### Regression list
| Regression | Result |
|---|---|
| Corrupted non-ASCII text | None. CHECK PASS (ASCII scan); gate "no U+FFFD" PASS; clean text in every opened screenshot. |
| Screen shake that never stops | None. 0 at 307 ms, fx 0/0 at 1 s (play-output.txt:18-19; r06-hit-plus-1s.png). Gate "shake stops within 1.5 s" PASS. |
| Message log covering map rows | None. Gate layout checks PASS; the log is below the map in every in-play screenshot I opened (r06-hit-plus-1s.png, r11-throw-aim.png, r15c-shift-r-in-transition.png, r34c-sw10o7-on-altar.png). |
| Thrown items flying past enemies | None. The potion stopped at the first rat (play-output.txt:67); gate throw check PASS. |
| Items identified by a disallowed action | None. Pickup and throw do not identify; use and `G` do (play-output.txt:48-59, 68). |

## Playtest evidence
| What I did | Result | Screenshot |
|---|---|---|
| QA-07 / TARGETING: in play, pressed `1` (screen checked to be `targeting`), then `Shift+R` | The run was abandoned and recorded (runs 3 -> 4). Floor 1 of a new seed, turn 0, in 4 ms (play-output.txt:145). | - (no shot; the check asserts `screen === "targeting"` before the press, play.mjs:1197-1205) |
| QA-07 / TRANSITION: `>` on the F1 stairs, then `Shift+R` during the fade | Floor 1 of new seed MX9POZV4, turn 0, HP 10/10, runs 0 -> 1, in 8 ms. One second later the run is unchanged: the old fade timer did not fire (play-output.txt:102-103). | r15c-shift-r-in-transition.png (fresh F1 HUD, seed MX9POZV4, turn 0, single "You enter the Flooded Cellars.") |
| Full round-2 real-keys regression (`play.mjs`, 170 checks) | `PLAY PASS (170 checks)`; the check list and results are identical to round 2. | r01-title.png, r06-hit-plus-1s.png, r11-throw-aim.png |
| QA-01 still fixed: real-keys Shadow Step bypass on SW10O7 (plus SW1P43 and SW2VVW) | Protected-tile enemies 0. HP 10 -> 10, MP 10 -> 6. Victory on all three (play-output.txt:181, 184, 187). The 200-seed and 2000-seed sweeps are clean (154, 174, 178). | r34c-sw10o7-on-altar.png (knight on the altar at 10/10; the Leeches stay outside the alcove) |
| Gates | `CHECK PASS (20 checks)` / `PLAYTEST PASS (39 checks)`. The god-mode bot wins on turn 239; the normal bot dies on F2, turn 88. | reviews/playtest/round-3/report.json |

## Principles checklist
Carried forward from `reviews/round-2.md` (build unchanged); the round-3 evidence is from this round's runs.

| ID | Met? (yes/partly/no) | Evidence |
|---|---|---|
| G1 | yes | Seeded generation; 11000 floors with 0 errors (play-output.txt:177); a different seed differs (150; gate G1 PASS). |
| G2 | yes | Death ends the run (gate "death screen is reached"); a reload returns to the title with no run saved (147). |
| G3 | yes | Idle 1.5 s with no change (play-output.txt:10; gate G3 PASS); one key = one turn (13). |
| G4 | yes | Every enemy has a verified answer: Wisp via spell (106-107), Sentry lane (110-114), Warden telegraph, RECOVER and bypass (121-133, 181-187). |
| G5 | yes | Seed in the HUD (r15c-shift-r-in-transition.png); same seed gives the same floors (149, 165; gate G5 PASS). |
| D1 | yes | F1 potion within 12 steps on 200/200 floors (play-output.txt:171); F2/F3 kit guaranteed (167). |
| D2 | yes | Enemies start 6+ moves away (163-164, 176); the alcove is always empty (174); telegraphs are honest (122, 161). |
| D3 | yes | `R` in 4-5 ms (137, 141); `Shift+R` in 4-8 ms, in TARGETING and TRANSITION (145, 102). |
| D4 | yes | Summaries plus persisted records and achievements (135, 146). |
| R1 | yes | The biggest hit is 4/10, telegraphed 2 turns ahead (round-2 R1); a rat bites for exactly 1 (16). |
| R2 | yes | Thunderclap at 1 HP leaves 1 HP (play-output.txt:81). |
| R3 | yes | Per-seed disguises (85); splash clue (66); elimination (84). |
| R4 | yes | Potions 3 good + 1 bad, scrolls 2 + 2 (round-2 R4; build unchanged). |
| R5 | yes | Weapon choice is final (100); Oil competes for pack space (round-2 R5). |
| R6 | yes | Rust strips the Warden's armor (130); a thrown Mana Surge breaks a ward (72); Thunderclap kills an adjacent rat (80). |
| R7 | yes | Torch drains 1 per turn, and at 0: FOV 2 and -1 HP per 5 turns (86-90). |
| R8 | yes | Budgets 4 -> 14 with the same base power (166); a skilled path on every Floor 5 (174, 181-187). |

## Issues
| ID | Severity (blocker/major/minor) | Owner (designer/level/dev) | File | Problem | Expected fix |
|---|---|---|---|---|---|
| - | - | - | - | No new issues. No FAIL in either gate or in `play.mjs`, and no new finding in the design re-read or the opened screenshots. | - |

## Fixed since last round
- **QA-07 (minor, designer): fixed.**
  - Design 4.1 now lists `Shift+R` as accepted input in TARGETING (`output/game-design.md:63`) and TRANSITION (66), with matching transition rows (82, 87). This agrees with 11.3 (446) and brief.md:102.
  - Seen in the build with real keys: `Shift+R` in TARGETING restarts in 4 ms (play-output.txt:145). In TRANSITION it restarts in 8 ms, and the old fade timer stays dead 1 s later (102-103; r15c-shift-r-in-transition.png).

## What is good
- **A stable build across rounds.** The same bytes pass 20 + 39 gate checks and 170 real-keys checks, with results identical to round 2 and 0 errors over 10000 generated floors.
- **The design now matches the build.** Section 4.1 agrees with 11.3, so the spec and the game describe the same `Shift+R` behaviour in every state.
- **A fair boss floor with instant restarts.** The damage-free Shadow Step bypass still works on the round-1 failing seeds (r34c-sw10o7-on-altar.png), and every restart takes under 10 ms after the first key.

Floors stay at 4, as in round 2: the ramp and fairness are verified by sweeps and bots, but this quick round adds no full unassisted 5-floor play-through.
