status: done
owner: dev
round: 1

# Task 03: Developer M1 - core game loop

## Goal
Build the M1 core of Emberdeep in `output/game/index.html` + `output/game/levels.js`: a seeded, data-driven, turn-based 5-floor crawl with one enemy type, FOV, HUD and log, title/death/victory screens, `R` restart and the full `window.GAME_TEST` hook, so that `npm run check` and the M1 playtest both pass.

## Inputs
- `output/game-design.md` (sections 3 controls, 4 turn and combat rules, 4.1 state machine, 5 rules, 7.1 Grave Rat row, 9 generation, 11.1 summary, 11.3 restart, 12.3 screen layout, 12.4 visual legend)
- `output/levels.json` (all generation parameters, including `enemyCosts`)
- `brief.md` (`<technical_contract>`, `<roguelike_fundamentals>` items 1, 2, 3, 5, 8)
- `docs/roguelike-principles.md`
- `docs/test-hook.md` (the exact `window.GAME_TEST` contract)
- `agents/developer.md` (technical requirements, method, quality bar)

## Deliverables
- `output/game/index.html` (whole game: HTML + CSS + inline JS, canvas, no libraries, no network)
- `output/game/levels.js` (exactly `window.LEVELS = <contents of output/levels.json>;`, generated from the JSON with Node so `npm run check` sees it match)
- `output/game/DEV_NOTES.md` (how to run, file structure, how to replay a seed, what M1 does not include yet)

## Acceptance criteria (M1 scope)
Files and platform (AC-01, AC-02)
- [ ] Opens by double-click from `file://` with zero console errors, zero page errors and zero network requests; only external file is `levels.js` via `<script src="levels.js">`.
- [ ] Starts with `<!DOCTYPE html>` and `<meta charset="utf-8">`; all files plain 7-bit ASCII (symbols as `\uXXXX` escapes / HTML entities); inline JS parses; no `Math.random`, no `fetch`/XHR/WebSocket; no TODO / stub / placeholder text.

Seed and generation (AC-03, AC-04, G1, G5, D2)
- [ ] One seeded PRNG (e.g. mulberry32 fed by a string hash) drives every random choice. Seed is an alphanumeric string, auto-generated, shown in the HUD, typeable on the title screen, and `?seed=ABC123` in the URL replays it.
- [ ] All 5 floors are generated from `window.LEVELS` (grid, rooms, enemyBudget + `enemyCosts`, enemyTable, itemTable placement data where M1 needs it, fairness). No hard-coded maps. Same seed = identical floors 1-5; different seed = different floors.
- [ ] Flood fill verifies the exit is reachable and the floor is regenerated (seeded) if not; no enemy within `fairness.minSpawnDistanceFromPlayer` (6) of the player at floor start and none in the start room. Must hold over 30 seeds x 5 floors.
- [ ] Floors 1-4 have stairs; Floor 5 has the Heartflame altar (`exit.kind "core"`) in the core room geometry from design 7.2 (the Heart Warden itself is M3).

Turns and state machine (AC-05, G3)
- [ ] Explicit FSM with states `TITLE`, `PLAYER_INPUT`, `TARGETING`, `ANIMATING`, `ENEMY_TURN`, `TRANSITION`, `GAME_OVER`, `VICTORY` and transitions as in design 4.1 (`TARGETING` may exist with no entry path until M2). One action = one turn; nothing changes while the player is idle; input ignored while `ANIMATING`; no animation longer than 250 ms; floor transition ends by itself within 1 s or on `Enter`.

Play (AC-06, AC-07 melee part, AC-12 Heartflame part, AC-13, AC-15, AC-16, AC-17 M1 keys)
- [ ] Movement in 8 directions with arrows / WASD / `h j k l` / `y u b n`; `Space` / `.` waits; `>` / `Enter` descends on stairs and, on Floor 5, relighting the Heartflame on the altar shows the victory screen.
- [ ] Bump melee with the design's formula (design 4.4) against the one M1 enemy: **Grave Rat** (design 7.1 numbers, AI rule and telegraph). Other enemy types in `enemyTable` are not spawned in M1 (draw only from implemented types; a floor whose table has none gets no regular enemies until M3). No placeholder enemies.
- [ ] FOV by shadowcasting or raycasting, radius per design (about 7): unseen tiles hidden, remembered tiles dimmed, visible tiles clear.
- [ ] Death (HP 0) is permanent and shows the run summary (floor reached, turns, kills, cause of death, seed); victory shows its summary. `R` on those screens and `Shift+R` mid-run start Floor 1 of a new seed at full HP in under 1 s.
- [ ] HUD strip, map and 4-line log in their own fixed, non-overlapping rectangles from design 12.3 (canvas at most 1000 x 700, devicePixelRatio handled). Log shows the last 4 messages. Nothing but entities and effects is drawn over the map. Knight, Grave Rat, walls, floor, stairs and altar are procedural sprites with distinct silhouettes (not bare letters).
- [ ] `state().fx.shake` and `fx.active` are 0 at rest and return to 0 by themselves.
- [ ] Every key in `GAME_TEST.controls` can be pressed without a page error; keys for M2/M3 features do nothing harmful in M1.

Test hook (all of `docs/test-hook.md`)
- [ ] `window.GAME_TEST` exactly per `docs/test-hook.md`: `version`, `newRun`, `act` (all action types accepted; `use`, `throw`, `cast` may be no-ops that spend no turn until M2), `press` (through the real keyboard handler), `state()` (every listed field present as plain JSON; M2 values like `mp`, `maxMp`, `resource`, `spells`, `inventory` report the design's start values), `controls` (design section 3 table), `rules` (`{hasThrow:true, throwIdentifies:false, throwRange:6}` per design 9.4), `debug` (`godMode`, `gotoFloor`, `setHp`, `setMp`, `place`, `give`; `give` may return -1 until M2). The hook calls the same functions as the keyboard handler; never a separate code path.

## Out of scope for this task (later milestones; do not start them)
- **M2 (task 05):** MP gains and spending, Torch drain and Oil Flasks, the 0-Torch rule, Ember Bolt and Shadow Step with targeting and cancel, inventory, use, throw, unidentified items and identification.
- **M3 (task 06):** Warded Wisp, Mana Leech, Gargoyle Sentry, Heart Warden; Frost Ward and Mending Light; Longsword and Warhammer; Rune Trap; floating numbers, hit flash, screen shake, spell beam, transition polish, Web Audio and mute; localStorage meta stats; help overlay.
- Any COULD-tier feature. Editing `output/game-design.md`, `output/levels.json`, `output/levels.md`, `scripts/`, `docs/`.

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check` (must end in `CHECK PASS`)
  - `npm run playtest -- --skip throw,spells --out reviews/playtest/dev-03` (must end in `PLAYTEST PASS`)
- Paste the final output lines here (and any FAIL lines you fixed), and name two screenshots from `reviews/playtest/dev-03/` you opened to confirm HUD, log and map look right:
  - `CHECK PASS (20 checks)`
  - `PLAYTEST PASS (32 checks)`
- FAIL lines fixed: none.
- Opened `reviews/playtest/dev-03/01-floor1-start.png` and `reviews/playtest/dev-03/05-first-hit.png`. The HUD, map and log occupy distinct regions in both. The second screenshot shows the rat's red intent mark, dim remembered terrain and the bite in the log.
- Additional Chromium checks:
  - `PASS  URL replay, keyboard seed edit, Shift+R and DPR 2 backing store`
  - `PASS  keyboard stairs, 800 ms auto-transition, ignored inputs, Enter skip, floor replay`
  - `PASS  Grave Rat move, bite and bump sequence plus 150 exact altar alcoves`

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only; never save through a PowerShell pipeline (`Set-Content`, `Out-File`, `>`, `>>`); use your apply-patch / file edit tool or Node `fs.writeFileSync(path, text, "ascii")`. Generate `levels.js` with Node from `output/levels.json`.
- Build so M2 and M3 can be added without rewrites (plan comment block at the top of the script listing modules: rng, mapgen, entities, turns/AI, items, fov, render, ui, meta, testhook). JS budget for the finished game is about 1,800 lines; `npm run check` fails above 2,400.
- If the playtest cannot launch Chromium in your sandbox, write `PLAYTEST BLOCKED (sandbox)`, still run `npm run check`, and say so; the Producer runs the playtest as the gate.
- If a design or level number blocks you, write it under `## Notes` in your completion report; do not edit their files.

## Completion report

### Files written

- `output/game/index.html` contains the complete M1 game and test hook.
- `output/game/levels.js` wraps `output/levels.json` for local file loading. The static gate verified the data match.
- `output/game/DEV_NOTES.md` documents controls, local play, seed replay and milestone scope.

### Summary

- Seeded rooms, corridors, spawn filtering and flood-fill validation start at `output/game/index.html:206`. The playtest verified reachability and spawn distance on 150 floors. Additional checks verified the single entrance and altar geometry on 150 Floor 5 maps.
- Grave Rat turns and bump melee start at `output/game/index.html:412`. The playtest reached victory in 231 turns with god mode, recorded a normal death on Floor 4 and restarted in 7 ms with a fresh seed and full HP.
- The HUD, fogged map and four-line log start at `output/game/index.html:706`. The test hook is at `output/game/index.html:889`. The playtest reported zero console errors, page errors and network requests.

### Assumptions

- FOV uses a circular radius of seven tiles. Rays stop between two touching wall corners.
- Item placement and use are scheduled for M2. The M1 item and inventory snapshots are empty, and mana and Torch remain at their starting values during regular play.
- Both commands ran through `npm.cmd` because PowerShell's execution policy rejects `npm.ps1`.

### Known issues

- None within M1 scope.
