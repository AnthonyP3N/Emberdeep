status: done
owner: designer
round: 3

# Task 01: Emberdeep full design doc

## Goal
Write `output/game-design.md`, the complete, number-exact design for the Emberdeep roguelike described in `brief.md`, so the Level Designer and Developer never have to guess a rule or a number.

## Inputs
- `brief.md` (team mode; you own `<objective>`, `<roguelike_fundamentals>`, `<combat_and_magic_system>`, `<visuals_audio_and_juice>`, `<controls>`, `<scope_priorities>`)
- `docs/roguelike-principles.md` (G1-G5, D1-D4, R1-R8)
- `docs/test-hook.md` (so the `rules` values and item names you define fit the test hook)
- `agents/game-designer.md` (required headings, method, quality bar)

## Deliverables
- `output/game-design.md` (the only file you write besides this task file's status and completion report)

## Acceptance criteria
Structure
- [ ] Uses exactly the 15 headings listed in `agents/game-designer.md` ("Required structure"), in order, plus an appendix with 3 scored concepts (fun, clarity, fit with principles, buildable in one HTML file).
- [ ] Covers every item of the brief's `<deliverables>` row for `game-design.md`: pitch, core loop, controls, state machine, combat formulas, final meter / spell / enemy / item / weapon tables with numbers, identification rules, generation goals, per-floor difficulty curve, juice list with durations, screen layout, scope tiers kept or cut, assumptions.

Controls and turns (AC-05, AC-17, G3)
- [ ] Controls table lists every key in the brief's `<controls>` table with its action (arrows / WASD / `h j k l`, `y u b n`, `Space` / `.`, `1`-`4`, `Enter`, `Esc`, right-click cancel, `I` / `E`, number to use, `T` + direction to throw, `>` / `Enter`, `?`, `M`, `R`, `Shift+R`).
- [ ] State machine names all 8 states (`TITLE`, `PLAYER_INPUT`, `TARGETING`, `ANIMATING`, `ENEMY_TURN`, `TRANSITION`, `GAME_OVER`, `VICTORY`), every transition and its trigger, and turn order (player acts, each enemy acts once, Torch drains). States that `docs/test-hook.md` reports as `screen` values are mapped (e.g. `GAME_OVER` -> `"dead"`).
- [ ] States that input is ignored while `ANIMATING`, no animation exceeds 250 ms, and nothing changes while the player is idle.

Meters, melee, spells, weapons (AC-07, AC-08, AC-19, R7)
- [ ] Final meter table for HP, MP, Torch: start, max, every gain, every loss. Includes +2 MP per landed melee hit, +1 MP per wait, wait costs 1 Torch, Torch drains 1 per turn, Oil Flask refill amount, and the 0-Torch rule (FOV radius 2, 1 HP lost every 5 turns, never instantly fatal).
- [ ] Melee damage formula, including any randomness and its range (G4).
- [ ] Spell table for Ember Bolt and Shadow Step (MUST, start) and Frost Ward and Mending Light (SHOULD): key, MP cost, range, targeting shape, preview tiles, effect, tier, and how the 2 SHOULD spells are found. States that `Esc` or right-click cancels targeting with no MP and no turn spent, and that casting spends exactly the listed MP and one turn.
- [ ] Weapon table: Longsword and Warhammer (SHOULD), Rapier and Bloodthorn Blade (COULD), each with numbers, tier and kept/cut.

Enemies and hazards (AC-10, AC-11, R1, D2)
- [ ] Enemy table using exactly these names: Grave Rat, Warded Wisp, Mana Leech, Gargoyle Sentry, Heart Warden. Each row: silhouette and color, HP, damage, AI rule, tool it tests, telegraph, first floor.
- [ ] Every rule from the brief holds and is stated testably: Warded Wisp takes no melee damage until hit by a spell; Mana Leech drains 2 MP per hit; Gargoyle Sentry is stationary, telegraphs a row/column lane, fires next turn; Heart Warden is armored with a 2-turn telegraphed slam.
- [ ] No single hit deals more than 40% of max HP (state the max hit per enemy); every heavy attack is telegraphed 1 turn ahead on the target tiles; for each enemy, one sentence on how a perfect player avoids all damage (D2).
- [ ] Rune Trap (SHOULD): visible 3-turn cycle, 2 dmg on the active turn.

Items and identification (AC-09, AC-18, R2, R3, R4, R5, R6, D1)
- [ ] 2 unidentified categories (e.g. scrolls read, potions drink or throw) with at least 6 effects in total; each category mixes good and bad effects (R4); no effect kills on use from any HP (R2); every bad effect has a niche use (R6).
- [ ] Item table: category, canonical item name, true effect with numbers, good use, bad side, niche use. Oil Flask is listed as an identified pickup (Torch refill).
- [ ] One canonical name per item and enemy, written exactly as the Level Designer must put it in `levels.json` and the test hook's `debug.give(itemName)` will receive it.
- [ ] Disguise rule per seed (R3): how scroll titles / potion colors are shuffled from the seed, and what clues an observant player gets.
- [ ] **Identification and throw rules** table: for use, throw, pick up, step on, say whether each identifies the item (yes/no); thrown max range in tiles; a thrown item stops at the first enemy or wall in its path; what a thrown potion does on impact. Give the exact values for the test hook: `rules.hasThrow`, `rules.throwIdentifies`, `rules.throwRange`.
- [ ] States that Floor 1 or Floor 2 always has one guaranteed Mend Wounds potion (D1).
- [ ] States what the test hook's `{type:"pickup"}` action and any pickup key do, given that stepping on an item picks it up automatically (e.g. inventory full case), and the inventory size.

Floors, difficulty, meta (AC-12, AC-13, AC-14, AC-21, R8, D3, D4)
- [ ] Generation goals: what every floor contains, no enemy within 6 tiles of the player at floor start, exit reachable (flood fill, regenerate if not), and which parameters the Level Designer controls in `levels.json`.
- [ ] Difficulty curve table for floors 1-5 using the brief's names (Flooded Cellars, Ossuary, Sunken Chapel, Ember Forge, Heart Sanctum): enemy pool, expected enemy power vs. expected player power, showing threats rise slightly faster than base power and a skilled player always has a path (R8); Floor 1 clearable by a careful new player (AC-21).
- [ ] Floor 5 win rule: Heart Warden present; the Heartflame can be relit only after it is destroyed or bypassed with Shadow Step; relighting shows the victory screen.
- [ ] Run summary contents (floor reached, turns, kills, cause of death, seed); localStorage keys and values (deepest floor, best turns, total kills, wins, best seed); `R` on death/victory and `Shift+R` mid-run start a new seed on Floor 1 at full HP in under 1 s.

Juice, audio, layout (AC-15, AC-16, AC-20)
- [ ] Juice table with a fixed duration in ms for each effect, using the brief's values: floating numbers 600 ms, hit flash 120 ms, screen shake scaled to damage at most 250 ms and back to exactly 0, spell beam 200 ms, floor transition at most 1000 ms and skippable with Enter. (The brief's 250 ms shake limit overrides the 300 ms in the role file.)
- [ ] Audio list (sword clash, spell, pickup, identify, low-HP heartbeat), started on first key press, `M` mutes.
- [ ] Screen layout sketch with pixel rectangles for map, HUD strip and 4-line log (log below the map), none overlapping, total canvas at most 1000 x 700 px; help overlay contents (`?`, any key closes).

Compliance and scope
- [ ] Principles compliance table covers all 17 IDs (G1-G5 with no "n/a", D1-D4, R1-R8) and maps AC-07, AC-08, AC-09, AC-10, AC-11, AC-16, AC-19, AC-21 to the design element that satisfies each.
- [ ] Every brief feature from `<scope_priorities>` is tagged MUST / SHOULD / COULD and marked kept or cut. The studio builds MUST then SHOULD only (no milestone builds COULD), so COULD features go under "Out of scope" unless the design says why one is free. Estimated total JS stays under about 1,800 lines.
- [ ] All glyphs listed as plain ASCII or `\uXXXX` code points. Everything original (no names, monsters or art from existing games).

## Out of scope for this task
- `output/levels.json` and `output/levels.md` (task 02, Level Designer). Give goals and names, not per-floor JSON.
- Any code, `output/game/`, reviews, `STATUS.md`.
- Editing `brief.md`, `docs/`, `scripts/`, `agents/` or any other role's files.
- COULD-tier features beyond naming them as cut.

## Self-test (required before done)
- Commands (run from the project folder):
  - `node -e "const b=require('fs').readFileSync('output/game-design.md');const i=b.findIndex(x=>x>127||(x<32&&x!==9&&x!==10&&x!==13));console.log(i<0?'ASCII PASS ('+b.length+' bytes)':'ASCII FAIL at byte '+i)"`
  - `node -e "const t=require('fs').readFileSync('output/game-design.md','utf8');console.log('H2 headings: '+(t.match(/^## /gm)||[]).length)"` (must be at least 15)
- Paste the final output lines here:

```
ASCII PASS (59735 bytes)
H2 headings: 16
```
Extra check (not required): a table column-count script over `output/game-design.md` printed `TABLE PASS` (every table row has as many cells as its header).

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only (no arrows, box-drawing, smart quotes, em dashes in the doc; use `->`, `-`, `x`), never save through a PowerShell pipeline.
- When the brief and a role file disagree on a number, the brief wins; record the choice under Assumptions.
- Next consumers: Level Designer (task 02) builds `levels.json` from your names and generation goals; the Developer builds in three milestones (M1 core, M2 meters/spells/items/throw, M3 enemies, Warden, SHOULD tier, meta, help).

## Completion report
_Filled in by the assignee when done._
- Files written: `output/game-design.md` (675 lines, 59,735 bytes, ASCII only). Only the status line, Self-test and this report were changed in this task file.
- Summary:
  - 15 required headings in order (sections 1-15) plus `Appendix A. Concepts considered` (3 concepts scored on fun, clarity, fit and buildability; A "Torch and Mana" chosen, 19/20).
  - Controls (section 3): every brief key with its `GAME_TEST.controls` key string, plus `G` pickup.
  - State machine (4.1): all 8 states, mapped to `screen` values (`GAME_OVER` -> `"dead"`, `VICTORY` -> `"victory"`, `TARGETING` -> `"targeting"`, and so on), every transition with its trigger. Turn order is in 4.2; input is ignored in `ANIMATING` and the longest blocking animation is 200 ms.
  - Formulas: melee `max(1, weapon + stagger - armor)` (4.4); randomness sources and ranges (4.7).
  - Final tables:
    - meters (6.1): +2 MP per landed hit, +1 MP per wait, Torch -1 per turn, Oil Flask +80, at 0 Torch FOV 2 and 1 HP per 5 turns
    - spells (6.2): Ember Bolt 3 MP, Shadow Step 4, Frost Ward 5, Mending Light 4
    - weapons (6.3): Longsword and Warhammer kept; Rapier and Bloodthorn Blade cut
    - enemies (7.1), max hit per source (7.3, max 4 = 40%), no-damage answers (D2, 7.4), Rune Trap (7.5)
    - items (8.1): 8 effects in 2 categories plus Oil Flask
  - Identification and throw (8.3-8.4): disguise rule and clues; `rules = {hasThrow:true, throwIdentifies:false, throwRange:6}`.
  - Floors: generation goals and fairness rules (9.1-9.2); recommended `levels.json` values for the Level Designer (9.3); canonical names for `levels.json` and the test hook (9.4); difficulty curve with the EP / P ratio 1.00 -> 2.00 (10).
  - Meta and restart (11): summary contents, localStorage key `emberdeep.meta.v1` and its fields, `R` / `Shift+R` restart.
  - Juice: durations (12.1); audio (12.2); screen layout rects hud `{0,0,960,66}`, map `{0,68,960,520}`, log `{0,592,960,84}` inside a 960 x 676 canvas (12.3); help overlay (12.5).
  - Compliance (13): all 17 IDs plus a table mapping AC-05 and AC-07 to AC-21.
  - Scope (14): MUST / SHOULD / COULD table, kept or cut, with milestones (all COULD cut); JS estimate 1,700 lines.
- Assumptions (full list: `output/game-design.md` section 15):
  - The brief's 250 ms shake cap overrides the role file's 300 ms.
  - The 250 ms animation limit applies only to blocking animations; floating numbers (600 ms) are non-blocking.
  - Warden bypass is enforced by geometry: the Warden stands still on the only entrance to the altar alcove.
  - Grid is 48 x 26 at 20 px (not 48 x 30) so the HUD, map and log fit 700 px.
  - Spawn distance is Manhattan, matching the playtest.
  - Pack size is 6. `G` with a full pack uses the item on the spot, so repeated pickups always make progress.
  - Oil Flasks are carried in the pack. Descending costs 1 turn and skips the enemy phase.
- Known issues:
  - None blocking.
  - For the Level Designer: the grid must be 48 x 26, and the Floor 5 core room must have the 3x3 alcove geometry in 7.2 (one threshold tile, altar 3 tiles in, 4 clear tiles in front).
  - Enemy point costs (9.1) are code constants, not `levels.json` fields.

### Round 2 self-test
Commands re-run after the QA-04 change (final lines):

```
ASCII PASS (60405 bytes)
H2 headings: 16
```
Extra check (not required): the table column-count script printed `TABLE PASS`.

| Issue | What changed | Section and line in `output/game-design.md` |
|---|---|---|
| QA-04 | Spawn safety is now one metric: **Chebyshev distance >= 6** (`max(abs(dx), abs(dy))`). It matches 8-direction movement: walking distance is never shorter than Chebyshev, so every enemy starts at least 6 moves away. `minSpawnDistanceFromPlayer` stays 6. | 9.2 "Safe start" row, line 355 |
| QA-04 | Same metric restated where the doc names distance rules (was "Manhattan for the spawn-fairness check"). | 4.3 Distances bullet, line 106 |
| QA-04 | The `fairness` row now names the metric next to the value 6. | 9.3 `fairness` row, line 369 |
| QA-04 | The D2 compliance row now says Chebyshev >= 6, at least 6 moves away. | 13.1 D2 row, line 555 |
| QA-04 | Assumption 5 rewritten: Chebyshev >= 6, stricter than the playtest's Manhattan >= 6 check, which therefore still passes. | 15 assumption 5, line 654 |

- Why Chebyshev and not BFS walking distance:
  - Chebyshev >= 6 implies both "at least 6 moves" and Manhattan >= 6, so it satisfies the brief, QA-04 and the playtest gate together.
  - Walk >= 6 alone could leave an enemy behind a wall at Manhattan < 6, which would fail the gate's check.
- No other design changes. Grep shows every "Manhattan" mention is now inside a Chebyshev explanation.
- For the Producer to route:
  - The generator still checks Manhattan (QA-04 sweep: min Chebyshev 3), so the Developer must switch it to Chebyshev >= 6.
  - The Level Designer's `levels.md` should name the same metric.

## Round 2 changes
Source: `reviews/round-1.md` (Verdict: FAIL, 25/30). Fix only this issue ID; change nothing else in the design.

| Issue | Severity | Where | What to do |
|---|---|---|---|
| QA-04 | minor | `output/game-design.md` 9.2 "Safe start" row and section 15 assumption 5 | Apply the "Expected fix" of QA-04 in `reviews/round-1.md`: define the spawn-safety distance so it matches 8-direction movement (choose one: 8-direction walking distance by BFS >= 6, or Chebyshev distance >= 6). |

Acceptance criteria (round 2)
- [ ] QA-04: the design states exactly one spawn-safety metric that is consistent with 8-direction movement, and every place in the doc that states it (9.2, section 13 compliance rows, section 15 assumptions) says the same. `fairness.minSpawnDistanceFromPlayer` stays 6.
- [ ] No other design changes.
- [ ] Self-test commands re-run after the change; paste the new final lines under `### Round 2 self-test` in the completion report, plus a table: issue ID, what changed, section and line.

Next: the Level Designer (QA-03) aligns `levels.md` with it, and the Developer implements it in the generator.

### Round 3 self-test
Commands re-run after the QA-07 change (final lines):

```
ASCII PASS (60707 bytes)
H2 headings: 16
```
Extra check (not required): the table column-count script printed `TABLE PASS`.

| Issue | What changed | Section and line in `output/game-design.md` |
|---|---|---|
| QA-07 | The TARGETING row's "Input accepted" now ends with `Shift+R` (abandon run, new run on Floor 1). | 4.1 state table, line 63 |
| QA-07 | The TRANSITION row's "Input accepted" now reads `Enter` (skip), `Shift+R` (abandon run, new run on Floor 1). | 4.1 state table, line 66 |
| QA-07 | New row: `TARGETING` + `Shift+R` (abandon run; targeting dropped, no MP spent) -> `PLAYER_INPUT` (new run, Floor 1). | 4.1 transition table, line 82 |
| QA-07 | New row: `TRANSITION` + `Shift+R` (abandon run; the fade is cancelled) -> `PLAYER_INPUT` (new run, Floor 1). | 4.1 transition table, line 87 |

- 4.1 now agrees with 11.3 (line 446, "`Shift+R` at any time during a run") and with the build as QA saw it.
- No other design changes. The two inserted rows push section 11.3 down 2 lines (444 -> 446).

## Round 3 changes
Source: `reviews/round-2.md` (Verdict: PASS, 29/30; one open minor). Fix only this issue ID; change nothing else in the design.

| Issue | Severity | Where | What to do |
|---|---|---|---|
| QA-07 | minor | `output/game-design.md` 4.1 state table (TARGETING and TRANSITION rows) and 4.1 transition table | Apply the "Expected fix" of QA-07 in `reviews/round-2.md`: add `Shift+R` (abandon run, new run on Floor 1) to the accepted input of TARGETING and TRANSITION, and add the matching transition rows, so 4.1 agrees with 11.3 and the build. |

Acceptance criteria (round 3)
- [ ] QA-07: section 4.1 lists `Shift+R` as accepted in `TARGETING` and `TRANSITION` and has transition rows from both states to a new run, consistent with 11.3.
- [ ] No other design changes.
- [ ] Self-test commands re-run; paste the new final lines under `### Round 3 self-test` in the completion report, plus a table: issue ID, what changed, section and line.
