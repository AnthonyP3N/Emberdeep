# QA Review - Round 2
Verdict: PASS
Gates: CHECK PASS (20 checks) / PLAYTEST PASS (39 checks)
Scores: brief 5/5, principles 5/5, design 5/5, correctness 5/5, floors 4/5, feel 5/5 (total 29/30)

Reason for PASS: I re-tested all six round-1 issues (QA-01 to QA-06) by playing or sweeping, and saw each one fixed. The full regression run passes. I found one new issue, QA-07: a minor documentation inconsistency in the design. There is no blocker or major, every principle is met, both gates pass, and the total is 29/30.

- Gate FAIL lines: none in either gate.
- My `play.mjs` final line: `PLAY PASS (170 checks)`. The 4 game-finding FAILs from round 1 now pass.

## Acceptance criteria (from brief.md)
| AC | PASS/FAIL | Evidence |
|---|---|---|
| AC-01 | PASS | Opened from `file://`. Gate: "zero console errors", "zero page errors" and "zero network requests" all PASS. play.mjs: the same 3 lines PASS for the whole 170-check session (r01-title.png). |
| AC-02 | PASS | `CHECK PASS (20 checks)` (ASCII scan of every output file and `node --check`). The gate also passes "no U+FFFD". |
| AC-03 | PASS | Typed seed R1QAM is shown in the HUD (r04-floor1-start-hud.png). `?seed=abc123` shows ABC123 and gives the same 5 floors as the typed seed (r31-url-seed-hud.png). A different seed differs. 200 floor pairs regenerate identically (mismatches 0). |
| AC-04 | PASS | Gate: "exit reachable on 150 floors" and "no enemy spawns within 6 tiles". My sweep: 1000 floors with exit and items unreachable 0, and every enemy at Chebyshev >= 6 (minimum 6, minimum 8-direction walk 6). 10000 more floors: 0 under Chebyshev 6. |
| AC-05 | PASS | Idle 1.5 s: no change. All 15 tested movement keys move 1 tile and cost 1 turn. A move key pressed during the bolt animation is ignored. |
| AC-06 | PASS | Canvas luminance: visible 30.1, remembered 11.5, never-seen 0 (r32-fog.png). |
| AC-07 | PASS | Bump kill gives +2 MP (7 -> 9). `Space` and `.` each give +1 MP and cost 1 Torch (r05-hit.png). |
| AC-08 | PASS | All 4 spells show a preview (r07-preview-ember-bolt.png, r07-preview-shadow-step.png, r07-preview-frost-ward.png, r07-preview-mending-light.png). `Esc` and right-click cancel with MP and turn unchanged. Casts cost exactly 3 / 4 / 5 / 4 MP and 1 turn. |
| AC-09 | PASS | Disguises are per seed. Pickup and throw do not identify; use and `G` with a full pack do (r10-after-use-identified.png). Potions are 3 good + 1 bad, scrolls 2 + 2. Thunderclap at 1 HP leaves 1 HP. |
| AC-10 | PASS | The largest hit is the Warden slam at 4 (40%), marked 2 turns ahead (r21-warden-mark-2.png, r22-warden-mark-1.png). The Sentry's 3 is telegraphed a turn ahead (r19-sentry-lane.png). A trap deals 2 only on the red turn. |
| AC-11 | PASS | Wisp warded, then broken by a spell, then killed by melee (r16-wisp-warded.png, r17-wisp-unwarded.png). Leech: -2 MP, never below 0 (r18-leech.png). Sentry: lock, fire, cooldown; never moves. Warden: see AC-12. |
| AC-12 | PASS | Seed QAW25: bypass and win (r24-shadow-step-into-alcove.png, r25-victory.png). Seeds SW10O7, SW1P43 and SW2VVW, which broke the bypass in round 1: real-keys bypass with no damage, then victory (r34-sw10o7-aim.png, r34b-sw10o7-landing.png, r34c-sw10o7-on-altar.png). The gate's god-mode bot also wins. |
| AC-13 | PASS | The death summary shows floor, turns, kills, cause, seed and score (r26-death-summary.png). `R` starts a new seed with full HP in 5 ms (r28-after-r.png); from victory, 2 ms. |
| AC-14 | PASS | After a reload the localStorage record is unchanged (runs 4, wins 1, best 1229 QAW25, achievements). The title shows it (r30-title-records-after-reload.png). |
| AC-15 | PASS | The gate's layout rects do not overlap. Every opened screenshot keeps the log below the map with at most 4 lines (r13-torch-zero.png, r15b-longsword-equipped.png, r23-warden-recover.png). |
| AC-16 | PASS | Right after a hit, fx is `{shake:1.99, active:4}`. Shake is 0 at 307 ms and fx is 0/0 at 1 s (r06-hit-plus-1s.png). |
| AC-17 | PASS | Every brief key works in play (72 control entries). `Shift+R` now also works during the transition (QA-05 fixed), and the pack closes after a use (QA-02 fixed). The title's `Shift+M` stays accepted, as in round 1. |
| AC-18 | PASS | A thrown potion stops at the first rat (2 -> 1 HP); the rat behind it is untouched (r11-throw-aim.png). The gate's throw check also passes. |
| AC-19 | PASS | 300 waits take Torch to 0, with warnings at 100, 50 and 0 (r13-torch-zero.png). At 0: FOV 2 (a tile 4 away dims from 26.8 to 10.4) and -1 HP on the 5th and 10th turns. Oil gives 0 -> 79 after the turn, capped at 299. |
| AC-20 | PASS | All 10 SHOULD features are present (list below). |
| AC-21 | PASS | Budgets rise 4 / 6 / 9 / 12 / 14; F2-F4 each add an enemy type; traps from F3; the Warden on F5. Floor 1 is rats only, with a potion within 12 steps on 200/200 floors. The gate's non-god bot clears Floor 1 and dies on Floor 2 at turn 88. |

AC-20 SHOULD features (all present, same as round 1):

| Feature | Evidence |
|---|---|
| Frost Ward | 5 MP; kills the rat; breaks the Wisp's ward; stun 2 (r07-preview-frost-ward.png) |
| Mending Light | 4 MP; HP 5 -> 8 (r07-preview-mending-light.png) |
| Longsword | Deals 3; G equips it (r15b-longsword-equipped.png) |
| Warhammer | Damage vs the Sentry 1, 1, 1, 2 (stun and stagger) |
| Rune Trap | 3-turn colour cycle; deals 2 only when red (r33-rune-trap.png) |
| Floating numbers | `-1`, `+1 MP`, `IDENTIFIED!` (r05-hit.png, r10-after-use-identified.png) |
| Hit flash | White knight sprite in r05-hit.png |
| Screen shake | 1.99 right after a hit, 0 at 307 ms |
| Floor transition | Stairwell fade (r14-transition.png); 825 ms; Enter skips it |
| Web Audio SFX with M mute | Starts on the first trusted key; `M` logs and stores mute |

## Playtest evidence
| What I did | Result | Screenshot |
|---|---|---|
| QA-01: Shadow Step bypass with real keys on SW10O7, SW1P43 and SW2VVW (the round-1 failures) | All three: no enemy on the 14 protected tiles. Landing, 2 steps to the altar, HP 10 -> 10, MP 10 -> 6 (only the spell cost), then Enter gives victory. On SW10O7 the aim view shows an empty alcove, the knight lands alone, and the Leeches stay outside. | r34-sw10o7-aim.png, r34b-sw10o7-landing.png, r34c-sw10o7-on-altar.png |
| QA-01: Floor 5 sweeps | 200 seeds: enemies 0, items 0, threshold 0, landing blocked 0 on the protected tiles. 200 more seeds read from the canvas after Clairvoyance: traps on protected tiles 0, and all 3 traps were seen on 200/200. 2000 more seeds: protected-tile hits 0. | - |
| QA-02: `I`+1 (Oil Flask), then `2`; `E`+2, then `2`; `I`+5 (empty slot), then 3 | Each use cost 1 turn and closed the pack; the next `2` entered Shadow Step targeting with no turn, no MP and no second item used. An empty slot does nothing and leaves the pack open, so `3` then used the last flask. | r10b-pack-closed-after-use.png |
| QA-05: `>` on the stairs, then `Shift+R` during the fade | 5 ms later: Floor 1 of new seed MX9PCCJU, turn 0, HP 10/10, runs 0 -> 1. One second later the run is unchanged (the old fade timer did not fire). | r15c-shift-r-in-transition.png |
| QA-06: walked onto a potion, a scroll and an Oil Flask | "You pick up a Verdant Potion.", "You pick up a Scroll 'VOTHTIR VOTHDRA'.", "You pick up an Oil Flask." | r09-pack-open.png, r15-floor2.png |
| QA-03 / QA-04: generation sweep, 200 seeds x 5 floors | Every enemy at Chebyshev >= 6 (minimum 6) and >= 6 moves away. Every Floor 1 has a potion within 12 walking steps (200/200). Start-room pickups on 642/1000 floors, now allowed. | - |
| Regression: title, legend, help, typed seed, idle, waits, 15 movement keys | All as in round 1. The legend is readable well within 30 s. | r01-title.png, r02-help-on-title.png, r04-floor1-start-hud.png |
| Regression: fight with screenshots after the hit and 1 s later | Bite for 1; effects running, then gone at 1 s; bump kill gives +2 MP. | r05-hit.png, r06-hit-plus-1s.png |
| Regression: 4 spells (preview, Esc, right-click, cast) | All pass, with the same numbers as round 1. | r07-preview-ember-bolt.png, r07-preview-shadow-step.png, r07-preview-frost-ward.png, r07-preview-mending-light.png |
| Regression: unknown items of each category (pick up, use, throw, every effect) | Identification and every effect match design 8.1-8.4. The throw stops at the first rat. | r10-after-use-identified.png, r11-throw-aim.png, r12-clairvoyance.png |
| Regression: Torch to 0, Oil | Matches AC-19. | r13-torch-zero.png |
| Regression: descend, F2 kit, Enter skip | Fade 825 ms. Tome learned on step; Longsword equipped with G. | r14-transition.png, r15b-longsword-equipped.png |
| Regression: MUST enemies and the Heart Warden (QAW25) | Wisp, Leech and Sentry behave as in AC-11. Warden: windup at 2, `2` then `1`, slam 4, RECOVER hit 3, a dodge makes it miss, Rust removes its armor. | r16-wisp-warded.png, r17-wisp-unwarded.png, r18-leech.png, r19-sentry-lane.png, r21-warden-mark-2.png, r22-warden-mark-1.png, r23-warden-recover.png |
| Regression: win, die, `R`, `M`, `?`, `Shift+R`, reload, `?seed=` | Victory and death summaries. `R` 2-5 ms. `M` toggles; help swallows the closing key; `Shift+R` while targeting in 3 ms. Records survive a reload. The URL seed matches. | r25-victory.png, r26-death-summary.png, r28-after-r.png, r29-help-in-play.png, r30-title-records-after-reload.png, r31-url-seed-hud.png |
| Regression: Rune Trap honesty | Cycle `active, dormant, charging`. Stepped damage `active:2 charging:0 dormant:0` twice. | r33-rune-trap.png |

### Gates (run by me this round)
- `npm run check` -> `CHECK PASS (20 checks)`; script size 2277 lines. No FAIL lines.
- `npm run playtest -- --out reviews/playtest/round-2` -> `PLAYTEST PASS (39 checks)`. No FAIL lines. Results are in `reviews/playtest/round-2/report.json`.
- The gate measured restart at 391 ms. As in round 1, that is the first trusted key creating the AudioContext; my first key measured 409 ms. Later restarts took 2-5 ms.

### play.mjs (`reviews/playtest/round-2/play.mjs`)
- `node reviews/playtest/round-2/play.mjs` -> `PLAY PASS (170 checks)`. Full output: `play-output.txt`; data: `play-report.json`.
- It is the round-1 script plus round-2 checks, each labelled `QA-0n` in the output:
  - QA-06: the pickup text.
  - QA-02: the pack after `I` and `E` uses, plus the empty-slot case.
  - QA-05: `Shift+R` in the transition, plus the stale-timer check.
  - QA-04: Chebyshev and walk sweeps.
  - QA-03: the levels.md:47 rule.
  - QA-01: enemies, items and traps on the 14 protected tiles, and the real-keys bypass on 3 seeds.
  - New: a 2000-seed generation-robustness sweep.
- Round-1 checks that tested the withdrawn levels.md rule ("start room clear of pickups", "potion outside the start room") are now INFO lines. The new levels.md:47 rule is checked instead. The other two round-1 FAILs (the alcove sweep and the SW10O7 bypass) were kept unchanged and now pass.
- `debug` and `newRun` were used only for staging, and god mode only for walks. Every tested action was a real key press or right-click.

### Spec check (game-design.md, levels.json, levels.md)
| Area | Result |
|---|---|
| Spawn safety (design 9.2:355, 4.3:106, 13.1:555, assumption 5:654; levels.md:47) | All five places state Chebyshev >= 6. The code uses `tileDistance` (Chebyshev) at index.html:340 and 454. Sweep minimum: 6. |
| Start room and F1 heal (design 9.2:355 and 359; levels.md:47) | Both now say no enemies or traps in the start room, pickups allowed, and the F1 Mend Wounds within 12 steps. The build matches: 0 start-room enemies, a potion within 12 steps on 200/200. |
| Core arena (design 7.2; levels.md:50) | The alcove, threshold and approach are reserved (index.html:290-302) and excluded from enemies (339), items (372) and traps (417). There is a regenerate guard (465-470). Swept clean as above. |
| Pickup text (design 8.2) | "You pick up a/an <name>." (index.html:612). Matches. |
| Controls, meters, spells, enemies, items, weapons, hazard, floor parameters | Unchanged from round 1 and still matching. All 170 play checks and the 1000-floor parameter sweep pass (budget, types, oil, itemCount, kit, sentries). |
| State tables (design 4.1:63, 66 and 78) | Deviation: TARGETING and TRANSITION do not list `Shift+R`, but design 11.3 (444) says "`Shift+R` at any time during a run" and the build accepts it in both states (QA-07). |

### Static code read (round-2 changes in `output/game/index.html`, 2311 lines)
- **QA-01.** `coreAlcove` reserves the 4 approach tiles, the threshold and the 9 alcove tiles (290-302). `placeEnemies`, `placeItems` and `placeTraps` skip reserved tiles (339, 372, 417). `generateFloor` rejects any floor with a misplaced enemy, trap or item (465-470). Over 10000 floors this never exhausted the retries (0 errors, slowest floor 1 ms).
- **QA-02.** `act` sets `packOpen = false` after a successful use (1335). A failed use (empty slot) returns before that line, so the pack stays open as design 3 allows.
- **QA-04.** The spawn filter uses `tileDistance` (Chebyshev, 858) at 340, and the threshold check at 454. Sentries keep the levels.md:49 rule (8 Manhattan).
- **QA-05.** The `Shift+R` branch (1529) now runs before the TRANSITION early return (1534). `startRun` calls `clearTransition()` (709), so the old 800 ms timer cannot fire into the new run (verified by play).
- **QA-06.** The article comes from the first letter of the name (612).
- **Other checks.** No `Math.random` and no network calls (CHECK PASS). The test hook still routes through `act` and `handleKey`. No new softlock paths: help, targeting, transition and pack each still exit by their own keys.

### Regression list
| Regression | Result |
|---|---|
| Corrupted non-ASCII text | None. CHECK PASS, gate "no U+FFFD", clean text in every opened screenshot. |
| Screen shake that never stops | None. 0 at 307 ms; fx 0/0 at 1 s (r06-hit-plus-1s.png). |
| Message log covering map rows | None. Gate layout checks pass; every screenshot shows the log below the map. |
| Thrown items flying past enemies | None. The potion stopped at the first rat (r11-throw-aim.png). |
| Items identified by a disallowed action | None. Pickup and throw do not identify; use and `G` with a full pack do; elimination works. |

## Principles checklist
| ID | Met? (yes/partly/no) | Evidence |
|---|---|---|
| G1 | yes | Seeded generation from LEVELS; 11000 floors swept with 0 errors. A different seed differs. No hard-coded maps (CHECK PASS). |
| G2 | yes | HP 0 ends the run (r26-death-summary.png). A reload returns to the title with no saved run. |
| G3 | yes | Idle: no change. One key = one turn. Input is ignored during animations. |
| G4 | yes | Every enemy has a verified answer: lane dodge, 3x3 dodge, spell vs ward, damage-free bypass on 4 seeds. |
| G5 | yes | Seed in the HUD (r04-floor1-start-hud.png, r31-url-seed-hud.png). Same seed gives the same floors (200 pairs). |
| D1 | yes | Floor 1 potion within 12 steps on 200/200 floors. The F2 and F3 kit is guaranteed. |
| D2 | yes | Round-1 "partly" is resolved. Every enemy starts 6+ moves away (QA-04). The bypass alcove is always empty, so the damage-free route exists on every Floor 5 (QA-01). Telegraphs are honest. |
| D3 | yes | `R` restarts in 2-5 ms and `Shift+R` in 3-5 ms, including during the fade. |
| D4 | yes | Summaries plus a persisted localStorage record and achievements (r25-victory.png, r30-title-records-after-reload.png). |
| R1 | yes | The biggest hit is 4/10, telegraphed 2 turns ahead. Thunderclap never drops below 1 HP. |
| R2 | yes | No drink or read can kill (Thunderclap at 1 HP leaves 1). |
| R3 | yes | Per-seed disguises; splash, frequency and elimination clues. |
| R4 | yes | Potions 3 + Confusion; scrolls 2 + Thunderclap and Rust. |
| R5 | yes | Mend Wounds at full HP raises max HP; the weapon choice is final; Oil competes for pack space. |
| R6 | yes | Rust strips the Warden's armor (Longsword 1 -> 2). A thrown Mana Surge breaks a ward. Thunderclap kills adjacent rats. |
| R7 | yes | Torch drains 1 per turn and refills only from Oil. At 0: FOV 2 and -1 HP per 5 turns. |
| R8 | yes | Budgets rise 4 to 14 while base power stays the same. A skilled path exists on every enemy and on every Floor 5. |

## Issues
| ID | Severity (blocker/major/minor) | Owner (designer/level/dev) | File | Problem | Expected fix |
|---|---|---|---|---|---|
| QA-07 | minor | designer | output/game-design.md:63, 66 and 78 (4.1 state and transition tables) | In the 4.1 state table, the TARGETING row (63) lists only movement keys, `Enter`, same key / `T`, `Esc` and right-click. The TRANSITION row (66) lists only `Enter` (skip). The 4.1 transition table has `Shift+R` only from `PLAYER_INPUT` (78). But design 11.3 (444) says "`Shift+R` at any time during a run", and brief.md:102 lists `Shift+R` as the mid-run restart. The build accepts it in both states: play showed `Shift+R` while targeting restarts in 3 ms, and during the fade in 5 ms (r15c-shift-r-in-transition.png). The design contradicts itself; the build follows 11.3. No gameplay impact. | Add `Shift+R` (abandon run) to the "Input accepted" cells of the TARGETING and TRANSITION rows. Add `TARGETING` / `TRANSITION` + `Shift+R` -> `PLAYER_INPUT` (new run, Floor 1) rows to the transition table, so 4.1 matches 11.3 and the build. |

## Fixed since last round
Each one I saw fixed by playing or sweeping:
- **QA-01 (major): fixed.**
  - 200 Floor 5s: 0 enemies, 0 items and 0 on the threshold among the 14 protected tiles; landing blocked 0.
  - 200 canvas-read Floor 5s: 0 traps on protected tiles (all 3 traps seen on 200/200).
  - 2000 more Floor 5s: 0 hits.
  - A real-keys bypass with no damage, ending in victory, on SW10O7, SW1P43 and SW2VVW (r34-sw10o7-aim.png, r34b-sw10o7-landing.png, r34c-sw10o7-on-altar.png).
- **QA-02 (minor): fixed.** After `I`+1 and after `E`+2, the next `2` entered Shadow Step targeting with no turn and no item used (r10b-pack-closed-after-use.png).
- **QA-03 (minor): fixed.** levels.md:47 now matches design 9.2: start-room pickups allowed, F1 Mend Wounds within 12 walking steps. The build satisfies it: a potion within 12 steps on 200/200 Floor 1s, 0 start-room enemies.
- **QA-04 (minor): fixed.** Design 9.2, 4.3, 13.1 and assumption 5, plus levels.md:47, all state Chebyshev >= 6. Across 11000 floors: 0 enemies under Chebyshev 6; minimum walk 6.
- **QA-05 (minor): fixed.** `Shift+R` during the fade started Floor 1 of a new seed in 5 ms, recorded the run (runs 0 -> 1), and the old timer did not touch the new run 1 s later (r15c-shift-r-in-transition.png).
- **QA-06 (minor): fixed.** "You pick up a Verdant Potion.", "You pick up a Scroll 'VOTHTIR VOTHDRA'.", "You pick up an Oil Flask." (r09-pack-open.png, r15-floor2.png).

## What is good
- **Precise fixes.** All six round-1 issues were fixed at the right place with no regressions: 170 real-keys checks and 11000 generated floors are clean.
- **A fair boss floor.** Every Floor 5 now offers both brief routes: bolt the Warden down, or a damage-free Shadow Step bypass (r34-sw10o7-aim.png, r34c-sw10o7-on-altar.png).
- **Readable, honest combat with instant restarts.** Telegraphs deal damage exactly when shown (r21-warden-mark-2.png, r22-warden-mark-1.png, r33-rune-trap.png), and every restart takes 2-5 ms.

Floors score 4, not 5: the ramp and fairness are verified, but I did not play a full unassisted 5-floor run (walks used god mode). So "tense but winnable" for a human player is not proven by my own play.
