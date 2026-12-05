# QA Review - Round 1
Verdict: FAIL
Gates: CHECK PASS (20 checks) / PLAYTEST PASS (39 checks)
Scores: brief 4/5, principles 4/5, design 4/5, correctness 4/5, floors 4/5, feel 5/5 (total 25/30)

Reason for FAIL: QA-01 is a major issue. On about 1 Floor 5 in 15, the generator puts an enemy inside the sealed Heartflame alcove. That breaks the designed Shadow Step bypass. Everything else is minor. Both gates pass, every G principle is met, and the total is 25/30.

- Gate FAIL lines: none in either gate.
- My `play.mjs` final line: `PLAY FAIL (4 of 157 checks failed)`. All 4 FAILs are real game findings, not script errors. They are logged as QA-01 and QA-03 (see "play.mjs" below).

## Acceptance criteria (from brief.md)
| AC | PASS/FAIL | Evidence |
|---|---|---|
| AC-01 | PASS | Opened from `file://`. Gate: "zero console errors", "zero page errors" and "zero network requests" all PASS. play.mjs: the same 3 lines PASS for the whole 157-check session. See r01-title.png. |
| AC-02 | PASS | `CHECK PASS (20 checks)` (ASCII scan and `node --check`). The gate also passes "no U+FFFD (corrupted text) in the page". |
| AC-03 | PASS | Typed seed R1QAM is shown in the HUD (r03-title-typed-seed.png, r04-floor1-start-hud.png). `?seed=abc123` shows ABC123 and gives the same 5 floors as the typed seed (r31-url-seed-hud.png). A different seed gives a different Floor 1. 200 floor pairs regenerate identically (mismatches 0). |
| AC-04 | PASS | Gate: "exit reachable on 150 floors" and "no enemy spawns within 6 tiles". My sweep of 1000 floors (200 seeds x 5): exit and items unreachable 0; no enemy within 6 Manhattan (the metric design 9.2 defines). The metric itself is weak, see QA-04. |
| AC-05 | PASS | Idle 1.5 s: no change. All 15 tested movement keys move 1 tile and cost 1 turn. A movement key pressed during the Ember Bolt animation is ignored (player stays at 24,17). |
| AC-06 | PASS | Canvas luminance: visible floor 30.1, remembered 11.5, never-seen 0 (r32-fog.png). |
| AC-07 | PASS | Bump kill gives +2 MP (7 -> 9). `Space` and `.` each give +1 MP and cost 1 Torch (6 -> 7 -> 8; 300 -> 299 -> 298). See r05-hit.png. |
| AC-08 | PASS | All 4 spells show a preview (r07-preview-ember-bolt.png, r07-preview-shadow-step.png, r07-preview-frost-ward.png, r07-preview-mending-light.png). `Esc` and right-click each cancel with MP and turn unchanged. Casting costs exactly 3 / 4 / 5 / 4 MP and 1 turn. |
| AC-09 | PASS | Disguises are fixed per seed and differ between seeds. Picking up and throwing do not identify. Using an item, or `G` with a full pack, does (r10-after-use-identified.png). Each category mixes good and bad: potions 3 + 1, scrolls 2 + 2. Thunderclap at 1 HP leaves 1 HP. |
| AC-10 | PASS | The largest hit is 4 (40%): the Warden slam, marked 2 turns ahead (r21-warden-mark-2.png, r22-warden-mark-1.png). The Sentry bolt deals 3, with its lane tinted red the turn before (r19-sentry-lane.png). A trap deals 2 only on the red turn. Rats show a red `!`. |
| AC-11 | PASS | Wisp: melee "WARDED!" for 0, then a bolt breaks the ward and melee kills it (r16-wisp-warded.png, r17-wisp-unwarded.png). Leech: 1 damage and -2 MP, never below 0 (r18-leech.png). Sentry: lane lock, then fire, then cooldown; never moves. Warden: see AC-12. |
| AC-12 | PASS | Floor 5 has one Heart Warden (14 HP) on the alcove threshold. Shadow Step bypass, then `Enter` on the altar, gives victory (r24-shadow-step-into-alcove.png, r25-victory.png). The gate's god-mode bot also wins by destroying it. QA-01 breaks the bypass on some seeds. |
| AC-13 | PASS | The death summary shows floor, turns, kills, cause (Grave Rat), seed, score and items identified (r26-death-summary.png). `R` starts a new seed with full HP in 6 ms (r28-after-r.png); from victory, 11 ms. |
| AC-14 | PASS | After a page reload the localStorage record is unchanged (runs 3, wins 1, deepest 5, best 1229 QAW25, achievements). The title shows it (r30-title-records-after-reload.png). |
| AC-15 | PASS | The gate's layout rects do not overlap. In every opened screenshot the log sits below the map and shows at most the last 4 lines (r13-torch-zero.png, r15b-longsword-equipped.png, r23-warden-recover.png). |
| AC-16 | PASS | Right after a hit, fx is `{shake:1.97, active:4}`. Shake is 0 at 309 ms and fx is 0/0 at 1 s (r06-hit-plus-1s.png). The shake duration is capped at `min(250, 100 + 50*dmg)` (index.html:864). |
| AC-17 | PASS | Every brief key works in play (72 control entries). The title uses `Shift+M` for sound because plain `m` types a seed letter. This is shown on the title (r01-title.png) and in help (r02-help-on-title.png), so I accept it. Gaps: QA-02 (pack stays open) and QA-05 (`Shift+R` during the transition). |
| AC-18 | PASS | A thrown potion stops at the first rat (2 -> 1 HP); the rat behind it is untouched (r11-throw-aim.png). The gate's throw check also passes. |
| AC-19 | PASS | Torch: 300 waits take it to 0, with warnings at 100, 50 and 0 (r13-torch-zero.png). At 0, FOV is 2: a tile 4 away dims from 26.8 to 10.4 while a tile 1 away stays 26.8. The dark takes 1 HP on the 5th and 10th turns. Oil gives 0 -> 80 (79 after the turn), capped at 300. |
| AC-20 | PASS | All 10 SHOULD features are present (list below). |
| AC-21 | PASS | Budgets rise 4 / 6 / 9 / 12 / 14, with a new enemy on F2, F3 and F4, traps from F3, and the Warden on F5. Floor 1 is Grave Rats only and the Mend Wounds is within 12 steps. The gate's non-god bot clears Floor 1 and dies on Floor 2 at turn 89. |

AC-20 SHOULD features (all present):

| Feature | Evidence |
|---|---|
| Frost Ward | 5 MP; kills the rat; breaks the Wisp's ward; stun 2 (r07-preview-frost-ward.png) |
| Mending Light | 4 MP; HP 5 -> 8 (r07-preview-mending-light.png) |
| Longsword | Deals 3; equip with G (r15b-longsword-equipped.png) |
| Warhammer | Deals 2 with a stun chance; damage vs the Sentry was 1, 1, 1, 2 |
| Rune Trap | 3-turn colour cycle; deals 2 only when red (r33-rune-trap.png) |
| Floating numbers | `-1`, `+1 MP`, `IDENTIFIED!`, `CRIT!` (r05-hit.png, r10-after-use-identified.png, r24-shadow-step-into-alcove.png). Cosmetic: two texts on one tile in the same turn overlap (r24); they fade in 600 ms, so no issue. |
| Hit flash | r05-hit.png: white knight sprite |
| Screen shake | 1.97 right after a hit, 0 at 309 ms |
| Floor transition | Stairwell fade (r14-transition.png); 831 ms; Enter skips it |
| Web Audio SFX with M mute | Starts on the first trusted key; `M` logs mute/unmute and stores it |

## Playtest evidence
| What I did | Result | Screenshot |
|---|---|---|
| Opened `index.html` from `file://` and read the title | Legend (move, diagonals, wait, stairs, spells/pack/help) and the Shift+M sound toggle are readable well within 30 s. Best stats are shown. | r01-title.png, r03-title-typed-seed.png |
| `?` on the title; closed it with `x` | Field Guide lists every key, 5 enemies with sprites and tips, and the glyph legend. `x` only closed it (seed unchanged). | r02-help-on-title.png |
| Typed `r1qam`, then Enter | Floor 1 started with seed R1QAM: HP 10/10, MP 6/10, Torch 300, spells 1-2 with costs. | r04-floor1-start-hud.png |
| Idled 1.5 s; Space, `.`; 15 movement keys | No change while idle. Each wait gave +1 MP and -1 Torch. Each key moved 1 tile for 1 turn. | - |
| Fight: Grave Rat next to me, then a bump | Bite for 1 (HP 10 -> 9). Right after the hit: `-1`, `+1 MP`, flash, shake 1.97. One second later: no shake, no effects. The bump kill gave +2 MP. | r05-hit.png, r06-hit-plus-1s.png |
| Spells 1-4: preview, `Esc`, right-click, cast | Bolt preview box; Shadow Step tiles in blue with a white cursor; Frost Ward 3x3; Mending Light on self. No MP or turn spent on cancel. Shadow Step onto a wall: "No footing there." and it stays in targeting. Ember Bolt stops at the first rat. | r07-preview-ember-bolt.png, r07-preview-shadow-step.png, r08-shadow-step-cursor.png, r07-preview-frost-ward.png, r07-preview-mending-light.png |
| Walked onto an unknown potion and scroll; `I`+1, `E`+2 | Picked up as part of the move, unidentified. Used for 1 turn each: "Verdant Potion is Mend Wounds - IDENTIFIED!" and "Scroll 'VOTHTIR VOTHDRA' is Clairvoyance - IDENTIFIED!". | r09-pack-open.png, r10-after-use-identified.png |
| Pack full, stepped on a potion, then `G` | "Pack full. G uses it here." `G` drank and identified it (Azure Potion is Mana Surge). | - |
| Throw: `T`, slot, aim, `Esc`, then `T`, slot, Enter | Aim line shown. `Esc` kept the potion. The throw cost 1 turn, gave the splash clue "shudders", stopped at the first rat and identified nothing. `T` + a scroll: "Only potions can be thrown." | r11-throw-aim.png |
| Used every effect | Mend Wounds +4 (+1 max at full). Mana Surge +5. Haste bites 0,1,0,1,0,1,1. Confusion: 4 mirrored moves. Stoneskin bite for 0. Thunderclap: 2 to self, 3 to the rat. Rust: melee 1. Clairvoyance reveals the map. The 4th scroll is identified by elimination. | r12-clairvoyance.png |
| `I`+1 (Oil Flask), then `2` | The pack stayed open, so `2` used item 2 instead of selecting Shadow Step (QA-02). | r10b-pack-after-use.png |
| 300 waits, then an Oil Flask | Torch 0 with the 3 warnings, FOV 2, -1 HP per 5 turns. Oil 0 -> 79, cap 299. | r13-torch-zero.png |
| `>` on the stairs; Enter on the stairs; second Enter | Stairwell fade "FLOOR 2 Ossuary" ends in 831 ms, then the floor logs its name. A second Enter skips the fade. | r14-transition.png, r15-floor2.png |
| Floor 2 kit | The tome is learned on step (key 3). The Longsword shows "press G to equip"; `G` equips it and the old sword crumbles. | r15b-longsword-equipped.png |
| Warded Wisp, Mana Leech, Gargoyle Sentry | Behaved as in AC-11. Sentry lane tinted red; stepping out dodges; staying takes 3. Warhammer vs armor 1: 1, 1, 1, 2. | r16-wisp-warded.png, r17-wisp-unwarded.png, r18-leech.png, r19-sentry-lane.png |
| Heart Warden (seed QAW25) | Ready at distance 3; winds up at 2 (orange `2`, then red `1` on the 3x3). Slam 4 after 2 actions, then RECOVER: a hit deals 3 (CRIT). Leaving the 3x3 made the slam miss. Rust removed its armor (Longsword hits 1 -> 2). | r20-floor5-warden.png, r21-warden-mark-2.png, r22-warden-mark-1.png, r23-warden-recover.png |
| Shadow Step past the Warden, 2 steps, Enter | 0 damage, then victory. Records saved: First Light and Shadow Pilgrim. `M` toggles sound on the victory screen. `R` starts a new run in 11 ms. | r24-shadow-step-into-alcove.png, r25-victory.png |
| Died to rats; `?`; `R` | Full summary. Help opens over it. `R` gave a new seed with full HP in 6 ms. | r26-death-summary.png, r27-help-on-death.png, r28-after-r.png |
| `M`, `?` and `Shift+R` during play | `M` logs "Sound muted." / "Sound on.". Help swallows the key that closes it. `Shift+R` while targeting records the run (runs 2 -> 3) and restarts in 6 ms. | r29-help-in-play.png |
| `Shift+R` during the stairwell transition | Ignored: still the F2 transition with seed QAQ0 (QA-05). | - |
| Reloaded the page | Records unchanged; back on the title (no saved run). | r30-title-records-after-reload.png |
| Loaded `?seed=abc123` | HUD shows ABC123 and the same floors as the typed seed. | r31-url-seed-hud.png |
| Fog | Visible, remembered and unseen tiles are clearly different. | r32-fog.png |
| Walked next to a Rune Trap (seed QAT11, Floor 3) | Cycle dormant -> charging -> active. Stepping on it dealt 2 only when it showed red. | r33-rune-trap.png |
| Seed SW10O7, Floor 5: Shadow Step bypass with real keys | The landing tile looks empty while aiming. A Mana Leech hidden inside the alcove bites on landing and again on the altar. HP 10 -> 7, MP 10 -> 0 (QA-01). | r34-alcove-enemy-blocks-bypass.png, r34b-alcove-landing-next-to-leech.png, r34c-alcove-on-altar.png |
| Seed SWD, Floor 1 start | A potion and a scroll are in the start room. The design allows this; levels.md does not (QA-03). | r35-start-room-item.png |

### Gates (run by me this round)
- `npm run check` -> `CHECK PASS (20 checks)`. No FAIL lines.
- `npm run playtest -- --out reviews/playtest/round-1` -> `PLAYTEST PASS (39 checks)`. No FAIL lines. Results are in `reviews/playtest/round-1/report.json`.
- The gate measured restart at 437 ms, and 488 ms on a re-run. That time is the first trusted key press creating the AudioContext (`handleKey` index.html:1470 -> `startAudio`). My first trusted key measured 456 ms. Every later restart took 6-11 ms (`R`) or 6 ms (`Shift+R`). This is under the 1 s limit, so it is not an issue.

### play.mjs (`reviews/playtest/round-1/play.mjs`)
- `node reviews/playtest/round-1/play.mjs` -> `PLAY FAIL (4 of 157 checks failed)`. Full output: `play-output.txt`; data: `play-report.json`.
- I used `GAME_TEST.newRun`, `debug.place`, `debug.give`, `debug.setHp`, `debug.setMp`, `debug.gotoFloor` and god mode only to stage situations. God mode was on only while walking to the stairs or the arena. Every action under test went through `page.keyboard.press` or a real right-click.
- The 4 FAIL lines:
  1. `FAIL  Floor 1 has a potion within 12 steps that lies outside the start room (levels.md: Mend Wounds outside the start room)  -- missing 142` -> QA-03
  2. `FAIL  F5: no other enemy inside the alcove or on the 4 approach tiles (design 7.2 / levels.md core arena)  -- alcove 13/200 (landing tile blocked 1), approach 8/200` -> QA-01
  3. `FAIL  the start room is clear of pickups (levels.md fairness: 'keep the room clear of enemies, traps and pickups')  -- 639/1000 floors` -> QA-03
  4. `FAIL  SW10O7: the designed Shadow Step bypass (land, walk 2 tiles to the altar) takes no damage (design 7.2 / 7.4, D2)  -- HP 10 -> 7; ... The Mana Leech bites you for 1. | The Heart Warden slams the marked tiles. | Heart Warden slays the Mana Leech.` -> QA-01
- Generation sweep (1000 floors) counters:
  - unreachable 0; near6 0;
  - budget 0, types 0, kit 0, oil 0, unknown 0;
  - sentries 421, sentryBad 0; alcove geometry bad 0;
  - nondeterministic 0;
  - startRoomItem 639, f1HealFar 142;
  - alcoveEnemy 13, landingBlocked 1, approachEnemy 8, approachItem 12;
  - closest enemy at floor start: minimum Chebyshev 3, minimum 8-direction walk 3; 26 enemies start under 6 walking steps.
  - Separate check: Rune Traps on the F5 approach or in the alcove on 4 of 40 floors (QAF0 40,8; QAF8 38,8; QAF13 40,5).

### Spec check (game-design.md, levels.json)
| Area | Result |
|---|---|
| Controls (design 3) | All present, including `G`, `T`, the inventory sub-mode and Enter to skip. Deviation: `Shift+R` is not accepted in TRANSITION, against design 11.3 "at any time during a run" (QA-05). |
| Meters (6.1) | HP 10/10, MP 6/10, Torch 300. +2 per melee hit, +1 per wait, -1 Torch per turn, Oil +80 capped at 300. Warnings at 100, 50 and 0. Darkness: FOV 2 and 1 HP per 5 turns. All match. |
| Spells (6.2) | Costs 3 / 4 / 5 / 4. Bolt deals 4 and stops at the first enemy. Step range 4. Ward deals 3 and stuns 2. Light heals 3. All match. |
| Enemies (7) | Rat (2 HP, 1 dmg), Wisp (5 HP, 2 burn, ward), Leech (4 HP, 1 dmg, -2 MP), Sentry (armor 1, 3 dmg, lock/fire/cooldown) and Warden (14 HP, armor 2, slam 4, RECOVER and stagger, Rust strips armor) all match. |
| Items (8.1-8.4) | All 8 effects have the designed numbers. Identify rules, splash clues and elimination match. Deviation: the pickup log reads "You pick up Verdant Potion." where design 8.2 says "You pick up an Amber Potion." (QA-06). |
| Weapons (8) | Chipped Sword 2, Longsword 3, Warhammer 2 with stun. G to equip; the old weapon crumbles. Match. |
| Hazard (Rune Trap) | 3-turn cycle, 2 damage. Counts F3 2, F4 4, F5 3 match the hazardTable on 12 floors. |
| Floors (levels.json) | All match: enemyBudget 4 / 6 / 9 / 12 / 14 and enemy tables, resourcePickups, itemCount, F2/F3 kit, and sentries in rooms 8+ from the start and the threshold. |
| Fairness (9.2, levels.md) | Manhattan 6 holds. No traps in room 0 (`placeTraps` uses `rooms.slice(1)`). The F1 Mend Wounds is within 12 steps (index.html:380-381). Deviations: F5 alcove and approach spawns (QA-01). levels.md:47 conflicts with design 9.2 and the build (QA-03). The Manhattan metric is too loose for 8-way movement (QA-04). |

### Static code read (`output/game/index.html`, 2293 lines)
- **RNG.** No `Math.random` (CHECK PASS). Every `place*` function takes the seeded `random`.
- **Test hook.** `act` (2236) calls the same `act` as the keyboard; `instant` only skips the animation. `press` dispatches a real keydown into `handleKey`. `debug` is not bound to keys.
- **Effects end.** `liveEffects` (1213) prunes ended effects. The shake is capped at 250 ms (864). `state().fx` is now live (2224-2227).
- **Softlocks: none found.**
  - TARGETING exits by `Esc`, right-click (1553) or casting.
  - TRANSITION ends by its own timer or on Enter.
  - Help closes on any key.
  - ANIMATING lasts at most 250 ms; ENEMY_TURN resolves in the same frame.
- **Identification.** Only in `consume` (a use, or `G` with a full pack) and through elimination in `identify` (533). `throwPotion` (1160) never identifies.
- **Bugs found.**
  - `placeEnemies` (329-333) skips only the exit and threshold tiles, and `placeTraps` (401-411) does not exclude the alcove or approach (QA-01).
  - `act` closes the pack only after a cast or throw (1328-1334); after a use it stays open (QA-02).
  - `handleKey` returns for TRANSITION (1506) before reaching the `Shift+R` branch (1517) (QA-05).
- **Generation edge cases.** `placeItems` returns `null` (forcing a regenerate) when a guarantee cannot fit (382). Sentries need an open room tile 8+ away. Every case was clean in the 1000-floor sweep except QA-01.

### Regression list
| Regression | Result |
|---|---|
| Corrupted non-ASCII text | None. CHECK PASS, gate "no U+FFFD", and clean text in every screenshot r01-r35. |
| Screen shake that never stops | None. Shake 0 at 309 ms; fx 0/0 at 1 s (r06-hit-plus-1s.png). |
| Message log covering map rows | None. Separate layout rects (gate); the log is below the map in every screenshot. |
| Thrown items flying past enemies | None. The potion stopped at the first rat; the rat behind was untouched. |
| Items identified by a disallowed action | None. Pickup and throw do not identify; use and `G` with a full pack do (design 8.4). |

## Principles checklist
| ID | Met? (yes/partly/no) | Evidence |
|---|---|---|
| G1 | yes | Seeded generation from LEVELS; 1000 floors swept. A different seed gives different floors. No hard-coded maps (CHECK PASS). |
| G2 | yes | HP 0 ends the run (r26-death-summary.png). A reload returns to the title with no run saved. `R` starts again on Floor 1. |
| G3 | yes | Nothing changes while idle. One key = one turn. Input is ignored during animations. Enemies act only after the player. |
| G4 | yes | Outcomes come from decisions. Every enemy has a verified answer: lane dodge, 3x3 dodge, spell vs ward, bypass. ID clues exist. |
| G5 | yes | Seed in the HUD (r04-floor1-start-hud.png, r31-url-seed-hud.png). Same seed gives the same floors (200 pairs). Typed and URL seeds match. |
| D1 | yes | F1 Mend Wounds is guaranteed within 12 steps (index.html:380-381). F2 and F3 each guarantee a tome and a weapon. |
| D2 | partly | Telegraphs are honest (rat `!`, Sentry lane, Warden `2`/`1`, trap colours) and no enemy spawns adjacent. But a hidden alcove enemy turns the designed bypass into forced damage (QA-01), and the Manhattan rule lets an enemy start 3 moves away (QA-04). |
| D3 | yes | `R` restarts in 6-11 ms and `Shift+R` in 6 ms, with no menus. The gate's 437-488 ms is the first-key audio start. |
| D4 | yes | Summaries (r25-victory.png, r26-death-summary.png); localStorage best stats and achievements survive a reload (r30-title-records-after-reload.png). |
| R1 | yes | The biggest hit is 4/10 (Warden slam, marked 2 turns ahead). The Sentry's 3 is telegraphed a turn ahead. Thunderclap never drops below 1 HP. |
| R2 | yes | No drink or read kills: Thunderclap at 1 HP leaves 1. Confusion and Rust deal no damage and end by themselves. |
| R3 | yes | Colours and titles shuffle per seed. Clues: splash text, Mend Wounds frequency, elimination. |
| R4 | yes | Potions: 3 helpful + Confusion. Scrolls: 2 helpful + Thunderclap and Rust. |
| R5 | yes | Mend Wounds at full HP gives +1 max HP. Longsword vs Warhammer is final (the old weapon crumbles). Oil timing competes with pack space. |
| R6 | yes | Rust strips the Warden's armor (Longsword 1 -> 2). A thrown Mana Surge breaks a ward. Thunderclap kills adjacent rats. A thrown Confusion breaks contact. |
| R7 | yes | Torch drains 1 per turn, waits included, and refills only from Oil. At 0: FOV 2 and -1 HP per 5 turns. |
| R8 | yes | Budgets rise 4 to 14 while base power stays at 10 HP and 2-3 damage. The gate's non-god bot dies on F2; skilled answers exist for every enemy (verified). |

## Issues
| ID | Severity (blocker/major/minor) | Owner (designer/level/dev) | File | Problem | Expected fix |
|---|---|---|---|---|---|
| QA-01 | major | dev | output/game/index.html:320-345 (placeEnemies), 401-411 (placeTraps), 358-368 (placeItems) | On Floor 5 the generator spawns other enemies and Rune Traps inside the sealed 3x3 altar alcove and on the 4 approach tiles. Over 200 Floor 5s: an enemy in the alcove 13 times (once on the landing tile, so the bypass is impossible); an enemy on the approach 8 times; items on the approach 12 times. Traps sat on the approach or in the alcove on 4 of 40. The alcove enemy cannot leave (the Warden holds the only entrance) and stays hidden until the Shadow Step lands (r34 vs r34b). So the designed damage-free bypass (design 7.2 / 7.4) costs HP and MP: on SW10O7, HP 10 -> 7 and MP 10 -> 0 (r34c-alcove-on-altar.png). This breaks levels.md:50 ("Keep the approach and alcove route free of other spawns and traps") and D2, and on 1 seed in 200 it removes one of the brief's two win routes. | On the core floor, exclude the 9 alcove tiles, the threshold and the 4 approach tiles from enemy, trap and item candidates. Add a generation check that rejects any Floor 5 with an enemy or trap there. The 200-seed sweep should then show alcove 0 and approach 0. |
| QA-02 | minor | dev | output/game/index.html:1328-1334 (act), 1538 (handleKey pack branch) | After using an item from the pack (`I`/`E` + number) the pack stays open (r10b-pack-after-use.png). The next number key uses another item instead of selecting a spell: after `I`+1, pressing `2` used item 2 (turn 1 -> 2) instead of entering Shadow Step targeting. A player can waste a turn or drink a risky unknown potion mid-fight. The brief reads "open inventory; then a number uses that item". | Close the pack after a successful use: call `resetInput()` (or set `packOpen = false`) when `act({type:"use"})` succeeds, as cast and throw already do. |
| QA-03 | minor | level | output/levels.md:47 | levels.md says to keep the start room clear of pickups and to place the F1 Mend Wounds outside the start room. Design 9.2 (lines 355 and 359) bans only enemies and traps there and places the Mend Wounds "within 12 tiles of the start". The build follows the design: start-room pickups on 639 of 1000 floors (r35-start-room-item.png, r15-floor2.png), and no potion outside the start room within 12 steps on 142 of 200 Floor 1s. The two documents contradict each other. Items near the start favour the player (D1), so no gameplay harm was found. | Edit levels.md:47 to match design 9.2: the start room has no enemies or traps (pickups allowed), and the F1 Mend Wounds is within 12 walking steps of the start, possibly inside the start room. |
| QA-04 | minor | designer | output/game-design.md:355 and assumption 5 (line 654) | The spawn-safety rule uses Manhattan distance, but the knight and enemies move in 8 directions. An enemy at offset (3,3) passes "6 tiles" yet is only 3 moves away. Sweep: minimum 8-direction walk to the nearest enemy is 3, and 26 of 1000 floors start an enemy under 6 walking steps away (SWICA F2 rat at walk 5; SW1J04 F4 rat at offset -3,4). That is a looser reading of the brief's "no enemy within 6 tiles" than players will expect. | Define the rule in 9.2 as 8-direction walking distance (BFS) of at least 6, or Chebyshev of at least 6, and route the change to dev and the gate. |
| QA-05 | minor | dev | output/game/index.html:1506-1509 (handleKey) | `Shift+R` is ignored during the stairwell transition (play: still the F2 transition, seed QAQ0). Design 11.3 says `Shift+R` works "at any time during a run", and the brief lists `Shift+R` as the mid-run restart. The TRANSITION branch returns before the `Shift+R` branch at 1517. | Handle `Shift+R` (record the run, then `startRun()`) before the TRANSITION early return, so it also works during the fade. |
| QA-06 | minor | dev | output/game/index.html:596 (pickUp) | Pickup log text differs from design 8.2. The build logs "You pick up Verdant Potion." / "You pick up Oil Flask."; the design specifies "You pick up an Amber Potion." | Add the article: "You pick up a/an <name>." (use "an" before a vowel), matching design 8.2. |

## Fixed since last round
- There are no earlier QA IDs: `reviews/m1.md` had no issues. Its 3 "notes for later" are all resolved, confirmed by play:
  - Note 1 (lowercase URL seed): fixed. `?seed=abc123` shows ABC123 and gives the same 5 floors as the typed seed (r31-url-seed-hud.png).
  - Note 2 (constant fx): fixed. `state().fx` is live: `{shake:1.97, active:4}` right after a hit, shake 0 at 309 ms, 0/0 at 1 s.
  - Note 3 (remembered floor too dark): fixed. Never-seen tiles are now 0 (was 9.8) against 11.5 for remembered ones, so explored floor stands out from unexplored (r32-fog.png).

## What is good
- **Honest, readable telegraphs.** Rat `!`, the red Sentry lane, the Warden's orange `2` / red `1` 3x3 and the trap colour cycle all deal damage exactly when shown and never otherwise (r19-sentry-lane.png, r21-warden-mark-2.png, r22-warden-mark-1.png, r33-rune-trap.png).
- **A complete identification game.** Per-seed disguises, identification by use only, splash clues, elimination, and a niche use for every bad effect (Rust strips the Warden's armor; a thrown Mana Surge breaks a ward).
- **Strong feel and pace.** Restart in 6-11 ms, every effect ends by itself, the 3-region layout is clean, and the Field Guide explains every enemy in one screen (r27-help-on-death.png).
