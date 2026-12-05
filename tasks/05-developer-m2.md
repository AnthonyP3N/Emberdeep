status: done
owner: dev
round: 1

# Task 05: Developer M2 - meters, spells, items, throw

## Goal
Add the M2 systems to the existing M1 build in `output/game/index.html`: MP and Torch meters, the 2 starting spells with targeting preview and cancel, the pack (inventory), use, throw, item placement and identification exactly as `output/game-design.md` specifies, so the full playtest (no `--skip`) passes.

## Inputs
- `output/game-design.md` (sections 3 controls, 4.1 state machine incl. `TARGETING`, 4.2 turn order, 4.5 spells, 5 rules incl. Torch, 6.1 meters, 6.2 spells (Ember Bolt and Shadow Step rows), 8 items and identification: 8.1 item table, 8.2 pack and pickup, 8.3 disguise per seed, 8.4 identification and throw rules, 9.2 guaranteed healing and Torch supply, 9.4 names and `debug.give`)
- `output/levels.json` (`itemCount`, `itemTable`, `resourcePickups`, `fairness.guaranteedPerFloor`)
- `brief.md` (`<roguelike_fundamentals>` items 4 and 6, `<combat_and_magic_system>` resources and spells, `<controls>`, `<technical_contract>` test hook)
- `docs/roguelike-principles.md`, `docs/test-hook.md`, `agents/developer.md`
- `reviews/m1.md` ("Notes for later" item 1 only)
- Your M1 work: `output/game/index.html`, `output/game/DEV_NOTES.md`, `tasks/03-developer-m1.md`

## Deliverables
- `output/game/index.html` (updated)
- `output/game/levels.js` (unchanged unless `output/levels.json` changed; must still match it)
- `output/game/DEV_NOTES.md` (updated: what M2 added, what is still M3)

## Acceptance criteria (M2 scope)
Meters (AC-07, AC-19, R7)
- [ ] MP per design 6.1: start and max values, +2 MP per melee hit that lands, +1 MP per wait, spell costs.
- [ ] Torch per design 6.1 / 5: starts at its design value, drains 1 per turn (waiting included), refills only from Oil Flasks (design amount); at 0 Torch FOV radius shrinks to 2 and the knight loses 1 HP every 5 turns; never instantly fatal. HUD shows HP, MP and Torch meters and the spells with costs.
- [ ] Oil Flasks placed per floor from `resourcePickups` (at least 1 per floor) and reachable.

Spells (AC-08, AC-17)
- [ ] Ember Bolt and Shadow Step in slots 1 and 2 with design 6.2 costs, ranges and effects (Ember Bolt: 8 directions, range 6, first enemy hit, stops at walls; Shadow Step: visible empty tile within 4).
- [ ] Key `1` / `2` enters `TARGETING` (`state().screen === "targeting"`) and draws the preview of affected tiles; movement keys aim; `Enter` or the same key casts; `Esc` or right-click cancels with no MP and no turn spent. Not enough MP: no cast, no turn, log says why.
- [ ] Casting spends exactly the listed MP and exactly one turn; `GAME_TEST.act({type:"cast",...})` resolves through the same cast function with no TARGETING step.

Items and identification (AC-09, AC-18, R2, R3, R4, R6, D1)
- [ ] The 2 unidentified categories and all 8 effects from design 8.1, with the design's numbers; no effect kills on use from any HP (R2); every bad effect does its niche use (R6).
- [ ] Disguise per seed exactly as design 8.3 (shuffled scroll titles / potion colors from the run seed; same seed = same disguises; clues as designed).
- [ ] Items placed from `itemCount` / `itemTable`; `fairness.guaranteedPerFloor` `Mend Wounds` on Floor 1 within the design's distance (D1). (Tome and weapon kit entries are M3.)
- [ ] Pack per design 8.2: size, auto-pickup on step, `G` pickup and its full-pack rule, `I` / `E` opens the pack, a number uses that item, `T` + direction throws a potion.
- [ ] Identification exactly per design 8.4: only the actions marked "yes" identify; a visible "IDENTIFIED!" log message; identified for the rest of the run. Throw does not identify unless the design says so, and `GAME_TEST.rules.throwIdentifies` matches the design.
- [ ] Throw: the item travels tile by tile up to `throwRange` (6) and stops at the first enemy or wall in its path; on-impact effect per design 8.4.
- [ ] Test hook: `act` `use`, `throw`, `cast` and `pickup` work through the real functions; `state()` reports real `mp`, `maxMp`, `resource`, `spells`, `items [{x,y,category,known}]`, `inventory [{slot,category,name,known,throwable}]`; `debug.give(name)` and `debug.setMp(n)` work per design 9.4.

Carried from the M1 gate
- [ ] `reviews/m1.md` "Notes for later" item 1 (URL seed casing, G5): a seed from `?seed=` and the same seed typed on the title screen produce the same run and show the same seed.

Regression (must still hold)
- [ ] Everything M1 delivered still works; `fx.shake` and `fx.active` still 0 at rest; no `Math.random`; ASCII only; JS stays well under 2,400 lines (budget about 1,800 for the finished game).

## Out of scope for this task (M3, task 06; do not start)
- Warded Wisp, Mana Leech, Gargoyle Sentry, Heart Warden; Frost Ward and Mending Light (tomes); Longsword and Warhammer; Rune Trap.
- Floating numbers, hit flash, screen shake, spell beam animation beyond what targeting/casting needs, Web Audio and mute, localStorage meta stats, help overlay.
- `reviews/m1.md` notes 2 and 3 (they go to M3). Any COULD-tier feature.
- Editing `output/game-design.md`, `output/levels.json`, `output/levels.md`, `scripts/`, `docs/`.

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check` (must end in `CHECK PASS`)
  - `npm run playtest -- --out reviews/playtest/dev-05` (no `--skip`; must end in `PLAYTEST PASS`)
- Paste the final output lines here (and any FAIL lines you fixed), and name two screenshots from `reviews/playtest/dev-05/` you opened (one should show the HUD with HP, MP, Torch and spells):
  - `CHECK PASS (20 checks)`
  - `PLAYTEST PASS (39 checks)`
- Official FAIL lines fixed: none. A supplemental healing check initially stopped after two movement attempts per tile. Allowing the walking check to clear consecutive rats verified the guarantee across all 30 tested seeds.
- Opened `reviews/playtest/dev-05/07a-targeting.png`, which shows HP, MP, Torch, both spell costs and the Ember Bolt preview. Opened `reviews/playtest/dev-05/05-first-hit.png`, which shows items and rat intent on the map and four messages below it. Neither screenshot shows overlap between the HUD, map and log.
- Supplemental Chromium checks:
  - `PASS  lowercase URL and typed seed replay the same initial state`
  - `PASS  MP gain and cap, Torch warnings, radius 2 targeting, five-turn darkness and Oil Flask reset`
  - `PASS  eight consumable effects, 1 HP Thunderclap floor and timed status behavior`
  - `PASS  fixed slots, seeded disguises, identification by elimination and full-pack G`
  - `PASS  reachable seeded loot on 150 floors and 30 nearby Mend Wounds potions`
  - `PASS  first-target bolt and throw, occupied Shadow Step, right-click and animation input lock`

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only (symbols as `\uXXXX`); never save through a PowerShell pipeline (`Set-Content`, `Out-File`, `>`, `>>`); use your apply-patch / file edit tool or Node `fs.writeFileSync(path, text, "ascii")`.
- Producer's M1 gate: `CHECK PASS (20 checks)` / `PLAYTEST PASS (32 checks)`; QA M1 gate (`reviews/m1.md`): `Verdict: PASS`.
- If a design or level number blocks you, write it under `## Notes` in your completion report; do not edit their files.

## Completion report

### Files written

- `output/game/index.html` adds M2 to the existing game.
- `output/game/DEV_NOTES.md` documents M2 controls, resource use, identification and seed replay.
- `output/game/levels.js` continues to match `output/levels.json`, as verified by the static gate.

### Summary

- Canonicalized seed casing for URL and typed seeds at `output/game/index.html:136` (G5).
- Added weighted reachable pickups, Oil Flasks and guaranteed healing at `output/game/index.html:312` (D1, R7).
- Added the eight consumable effects, fixed inventory slots and seeded identification at `output/game/index.html:420` (R2, R3, R4, R6).
- Added spellcasting, throwing and turn resolution at `output/game/index.html:767`, with shared targeting previews at line 1299 and the test snapshot at line 1515 (G3, R7).
- The unskipped playtest exercised both spells and throwing, reached Floor 5 victory, and restarted from death in 8 ms. It recorded zero console errors, page errors and network requests.

### Assumptions

- The Floor 1 healing guarantee uses four-directional walk distance. This keeps the potion within 12 actual walking steps (D1).
- Haste and Stoneskin affect the enemy phase on the drink or read turn. Confusion and Rust affect the next four and fifteen player turns respectively.
- PowerShell blocks `npm.ps1`, so both checks used `npm.cmd` with the requested arguments.

### Known issues

- None within M2 scope.
