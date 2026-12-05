status: done
owner: dev
round: 2

# Task 06: Developer M3 - enemies, Heart Warden, SHOULD tier, meta, help

## Goal
Finish Emberdeep on top of the M2 build: the other 3 MUST enemies and the Heart Warden, localStorage best stats and the help overlay (MUST), then the SHOULD tier (Frost Ward, Mending Light, Longsword, Warhammer, Rune Trap, juice with fixed durations, Web Audio with mute), so the full playtest still passes and every brief MUST is present.

## Inputs
- `output/game-design.md` (sections 3 controls, 6.2 spells (Frost Ward, Mending Light rows and how they are found), 6.3 weapons, 6.4 power growth, 7 enemies and hazards: 7.1 table, 7.2 Heart Warden arena, 7.3 max hit, 7.4 no-damage answers, 7.5 Rune Trap, 9.2 guaranteed kit, 10 difficulty curve, 11 meta and localStorage, 12.1 effects and durations, 12.2 audio, 12.4 visual legend, 12.5 help overlay, 14 scope tiers)
- `output/levels.json` (`enemyTable`, `enemyCosts`, `hazardTable`, `lootTable`, `fairness.guaranteedPerFloor`, floor 5 `special`)
- `brief.md` (`<scope_priorities>`, `<combat_and_magic_system>`, `<visuals_audio_and_juice>`, `<controls>`, `<acceptance_criteria>`)
- `docs/roguelike-principles.md`, `docs/test-hook.md`, `agents/developer.md`
- `reviews/m1.md` ("Notes for later" items 2 and 3)
- Your earlier work: `output/game/index.html`, `output/game/DEV_NOTES.md`, `tasks/03-developer-m1.md`, `tasks/05-developer-m2.md`

## Deliverables
- `output/game/index.html` (updated, finished game)
- `output/game/levels.js` (must still match `output/levels.json`)
- `output/game/DEV_NOTES.md` (final: how to run, structure, seed replay, tiers built and anything not implemented)

## Acceptance criteria
Build order: finish and self-check every MUST block below before any SHOULD block. If the line budget runs short, cut SHOULD items (report which), never a MUST.

MUST - enemies and the Heart Warden (AC-10, AC-11, AC-12, R1, R8, D2)
- [ ] Warded Wisp, Mana Leech and Gargoyle Sentry with design 7.1 HP, damage, AI rule, telegraph, silhouette, color and first floor, spawned from `enemyTable` with `enemyCosts` (no enemy type is filtered out any more):
  - Warded Wisp takes no melee damage until hit by a spell;
  - Mana Leech drains 2 MP per hit;
  - Gargoyle Sentry is stationary, telegraphs its row/column lane on the map, fires its stone bolt next turn.
- [ ] Heart Warden on Floor 5 per design 7.2: armored, 2-turn telegraphed slam shown on the target tiles, placed by the floor 5 `special` rule; the Heartflame can be relit only after the Warden is destroyed or bypassed with Shadow Step; relighting shows the victory screen.
- [ ] Every heavy attack is telegraphed 1 turn ahead on its target tiles; no single hit exceeds 40% of max HP (design 7.3); no enemy acts except on a player turn (G3).

MUST - meta and help (AC-14, AC-17, D4)
- [ ] localStorage per design 11.2 (deepest floor, best turns, total kills, wins, best seed); persists across page reloads; shown on the title, death and victory screens; a localStorage error (e.g. blocked storage on `file://`) never throws to the console.
- [ ] Help overlay on `?` per design 12.5 (any key closes it); title screen legend readable in under 30 s.
- [ ] Every key in the design's controls table (section 3) works as listed, including `M` (once audio exists) and `Shift+R`.

SHOULD - content (AC-20)
- [ ] Frost Ward and Mending Light per design 6.2, found as designed (tomes from `fairness.guaranteedPerFloor` / `lootTable`), cast in slots 3 and 4 with targeting preview and `Esc` cancel like slots 1 and 2.
- [ ] Longsword and Warhammer per design 6.3 (Warhammer stun chance from the seeded RNG), placed per design 9.2.
- [ ] Rune Trap per design 7.5: visible 3-turn glow cycle, 2 dmg on the active turn, placed from `hazardTable` with the design's placement rules.

SHOULD - feel (AC-16, AC-20)
- [ ] Juice exactly per design 12.1, each with a fixed duration that ends by itself: floating numbers (`-3`, `+2 MP`, `IDENTIFIED!`, `CRIT!` where relevant) 600 ms; hit flash 120 ms; screen shake scaled to damage, at most 250 ms, back to exactly 0 and reset on floor change and new run; spell beam 200 ms; floor transition (stairwell fade) at most 1 s, skippable with `Enter`. No blocking animation over 250 ms; input ignored while `ANIMATING`; `GAME_TEST.act` resolves animations instantly.
- [ ] `reviews/m1.md` note 2: `state().fx.shake` reports the real current shake offset in px and `fx.active` the real number of running effects (both 0 at rest).
- [ ] Web Audio SFX per design 12.2 (sword clash, spell, pickup, identify, low-HP heartbeat), synthesized only, started on the first key press, `M` toggles mute; no audio error reaches the console.

Carried from the M1 gate
- [ ] `reviews/m1.md` note 3: remembered (explored, not visible) tiles are clearly visible but dimmed, per design 12.4.

Regression and limits
- [ ] Everything from M1 and M2 still works; the god-mode bot still wins through the Warden; no `Math.random`; ASCII only; no TODO / stub / placeholder text.
- [ ] `npm run check` script size must stay under its 2,400-line limit (it is a hard gate). The brief's budget is about 1,800 lines; prefer compact code over extra features.

## Out of scope for this task
- Every COULD-tier feature (Rapier, Bloodthorn Blade, second hazard, third item category, particles, lunge/recoil, low-HP alarm beyond the SHOULD heartbeat, scrollable log), as cut in design section 14.
- Rebalancing numbers that differ from the design or `levels.json` (report them under Notes instead).
- Editing `output/game-design.md`, `output/levels.json`, `output/levels.md`, `scripts/`, `docs/`.

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check` (must end in `CHECK PASS`)
  - `npm run playtest -- --out reviews/playtest/dev-06` (must end in `PLAYTEST PASS`)
- Paste the final output lines here (and any FAIL lines you fixed). Name the screenshots you opened: one on Floor 5 showing the Heart Warden, one showing a telegraph (Gargoyle lane or Warden slam), and the victory screen. List which SHOULD items you built and which (if any) you cut.
  - `CHECK PASS (20 checks)`
  - `PLAYTEST PASS (39 checks)`
- FAIL lines fixed: none.
- Opened `reviews/playtest/dev-06/m3-warden.png` with the Warden on its threshold, `reviews/playtest/dev-06/m3-slam-warning.png` with the orange 3x3 countdown after Shadow Step, and `reviews/playtest/dev-06/m3-victory.png` with the victory summary and Shadow Pilgrim achievement. The two play screenshots show a distinct HUD, map and log, with remembered tiles visible against black fog.
- SHOULD built: Frost Ward, Mending Light, Longsword, Warhammer, Rune Trap, timed combat effects, stairwell and summary fades, and synthesized Web Audio with mute.
- SHOULD cut: none.
- Supplemental Chromium checks:
  - `PASS  Wisp ward, Leech drain, Sentry lock/dodge, Warden windup/slam, modal help and persistent records`
  - `PASS  exact budgets and boss placement on 150 floors, guaranteed kit, both tomes and seeded Warhammer (M3HAMMER4)`
  - `PASS  real shake and effect counts, independent expiry and reset on floor change`
  - `PASS  damage-free Shadow Step bypass, Warden slam telegraph, victory records and screenshots (M3SANCTUM0)`
  - `PASS  trusted-key audio, persistent mute, seed typing with M and turn-driven heartbeat`
  - `PASS  rune sprites and three-phase glow agree with 2 damage only on red`
  - `PASS  stairwell fade ends within one second, Enter skips and clears transition effects`

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only (symbols as `\uXXXX`); never save through a PowerShell pipeline (`Set-Content`, `Out-File`, `>`, `>>`); use your apply-patch / file edit tool or Node `fs.writeFileSync(path, text, "ascii")`.
- Current size after M2 (Producer gate): `script size -- 1558 lines`, `CHECK PASS (20 checks)` / `PLAYTEST PASS (39 checks)` (`reviews/playtest/gate-05/`).
- If a design or level number blocks you, write it under `## Notes` in your completion report; do not edit their files.

## Completion report

### Files written

- `output/game/index.html` contains the finished game and test hook.
- `output/game/DEV_NOTES.md` documents local play, replay, controls, records and scope.
- The static gate verified that `output/game/levels.js` matches `output/levels.json`.

### Summary

- Implemented the MUST enemy roster with weighted budgets and the Floor 5 Warden at `output/game/index.html:320`. The Sentry lane and Warden slam resolve at lines 883 and 913 (D2, R1, R8).
- Added persistent local records and the modal field guide at `output/game/index.html:728` and line 2090 (D4). Verified storage across reloads and with storage blocked.
- Added guaranteed kit, spell effects and seeded weapon and trap rules at `output/game/index.html:401`, line 557, line 1017 and line 1125.
- Added synthesized sound at `output/game/index.html:781`, timed effects at line 1213, and map-only shake and readable fog at line 1982. The hook reports the live effects at line 2207.
- The full playtest reached the Heartflame through the Warden in 246 turns, restarted from death within one second, and recorded zero console errors, page errors and network requests. The static gate measured 2,259 inline script lines.

### Assumptions

- Plain M can appear in a typed title seed. Shift+M toggles sound on the title and M toggles sound during play or on a run summary.
- The Heart Warden's slam can hit the player and other creatures on marked tiles. The Warden is the attack source.
- PowerShell blocks `npm.ps1`, so both gates used `npm.cmd` with the requested arguments.

### Known issues

- None within M3 scope.

### Round 2 fixes

| Issue | Change | File and line | Verification |
|---|---|---|---|
| QA-01 | Reserved all 14 bypass tiles during enemy, trap and item placement. The seeded generator retries a layout if a placement violates the reservation. | `output/game/index.html:265`, lines 327, 365, 408 and 465 | 201 Floor 5 seeds had no forbidden placements. Chromium replay of SW10O7 reached victory via Shadow Step and two steps at 10 HP. |
| QA-02 | A successful use closes the pack. Selecting an empty slot leaves it open. | `output/game/index.html:1333` | With real I and E keys, slot 1 used the Oil Flask and the next 2 aimed Shadow Step without spending a turn or using slot 2. |
| QA-04 | Applied the configured Chebyshev minimum to regular enemy placement and the Warden threshold (D2). | `output/game/index.html:343` and line 455 | Minimum distance was 6 across 30 seeds and all five floors. |
| QA-05 | Accepted Shift+R before the transition's input return. Starting the new run cancels the pending fade. | `output/game/index.html:1529` | Real Enter then Shift+R recorded one abandoned run and started a fresh Floor 1. The old timer did not affect that run. |
| QA-06 | Added the matching indefinite article to the pickup log. | `output/game/index.html:612` | Real arrow-key pickups logged `an Oil Flask` and `a Scroll`. |

### Round 2 self-test

- `npm run check` ended with `CHECK PASS (20 checks)`. The inline script is 2,277 lines.
- `npm run playtest -- --out reviews/playtest/dev-06-r2` ended with `PLAYTEST PASS (39 checks)`. The god-mode bot won on turn 239.
- FAIL lines fixed in the official gates: none. Both commands ran through `npm.cmd`.
- `PASS  QA-01 sweep: 201 Floor 5 seeds, 14 protected tiles each, 0 other enemies, 0 traps, 0 items`
- `PASS  QA-04 sweep: 30 seeds x 5 floors, minimum spawn Chebyshev distance 6`
- Opened `reviews/playtest/dev-06-r2/07a-targeting.png` and `reviews/playtest/dev-06-r2/05-first-hit.png`. The HUD and four-line log stay clear of the map on both screens.

## Round 2 changes
Source: `reviews/round-1.md` (Verdict: FAIL, 25/30). Fix exactly these issue IDs and nothing else (no new features, no refactors). Each issue's full problem and expected fix is in the `reviews/round-1.md` Issues table.

| Issue | Severity | Where (from the review) | What to do |
|---|---|---|---|
| QA-01 | **major** | `output/game/index.html` placeEnemies / placeTraps / placeItems | Apply QA-01's expected fix: on the core floor, exclude the 9 alcove tiles, the threshold and the 4 approach tiles from enemy, trap and item candidates, and add a generation check that rejects (regenerates, seeded) any Floor 5 with an enemy or trap there. The Shadow Step bypass of the Warden must be damage-free on every seed (design 7.2, 7.4; `output/levels.md` fairness section). |
| QA-02 | minor | `output/game/index.html` act / handleKey pack branch | Apply QA-02's expected fix: close the pack after a successful use, as cast and throw already do. |
| QA-05 | minor | `output/game/index.html` handleKey | Apply QA-05's expected fix: `Shift+R` also works during the stairwell transition (design 11.3). |
| QA-06 | minor | `output/game/index.html` pickUp | Apply QA-06's expected fix: pickup log text matches design 8.2 ("You pick up a/an <name>."). |
| QA-04 (rule change, designer fixed the doc) | minor | `output/game/index.html` spawn-safety check | Implement the updated `output/game-design.md` 9.2 "Safe start" rule: every enemy starts at **Chebyshev distance >= 6** (`max(abs(dx), abs(dy))`) from the player, with `fairness.minSpawnDistanceFromPlayer` from `levels.json`. |

Acceptance criteria (round 2)
- [x] QA-01: over at least 200 Floor 5 seeds, 0 enemies, 0 traps and 0 items on the alcove tiles, threshold or approach tiles (other than the Warden on its threshold); give the sweep's result line.
- [x] QA-02, QA-05, QA-06 fixed as described, each verified in Chromium with real key presses.
- [x] QA-04: over 30 seeds x 5 floors, minimum Chebyshev distance from the player start to any enemy is >= 6; give the sweep's result line.
- [x] No regressions: full self-test re-run after the last fix (`npm run check`, `npm run playtest -- --out reviews/playtest/dev-06-r2`), both final lines pasted under `### Round 2 self-test`; script size stays under 2,400 lines.
- [x] Completion report gets a `### Round 2 fixes` table: issue ID, what you changed, file and approximate line, how you verified it (playtest line, sweep line or screenshot path).
