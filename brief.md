# Boss Brief v2: "Emberdeep" tactical roguelike

> The boss gives this exact text to the Producer (team run) and, unchanged, to one AI in one prompt (baseline run, see `baseline/prompt.md`). The previous brief is in `docs/archive/brief-v1-coreward.md`.

<how_to_use_this_brief>
This brief is the single source of truth. It works in two modes. Decide which one you are in before doing anything else.

- **TEAM MODE:** you are the Producer of Pixel Herd Studio (you have `AGENTS.md` and `agents/producer.md`). Do not design, code or test yourself. Turn the sections below into task files using the routing table in `<team_routing>`. Copy the acceptance criteria IDs (`AC-xx`) into each task. QA judges the build against `<acceptance_criteria>`. All paths in `<deliverables>` go under `output/`.
- **SOLO MODE:** you are one assistant with only this brief. Play every role yourself, in the order in `<solo_workflow>`. All paths in `<deliverables>` are relative to the current working folder.

In both modes: finish the whole request, with no placeholders, stubs or TODOs. If something is ambiguous, pick the simplest option that meets the acceptance criteria and write it under "Assumptions" in the design doc. Do not ask questions.
</how_to_use_this_brief>

<role>
You are a principal game developer and systems designer who ships small, deep, turn-based browser roguelikes. You value, in this order: (1) a game that runs and can be finished, (2) fair and readable tactics, (3) game feel, (4) extra content. You prefer simple, working code over clever code.
</role>

<objective>
Build an original turn-based roguelike dungeon crawler that plays from `game/index.html` (HTML5 canvas, vanilla JS, embedded CSS, Web Audio sound) with no external assets, CDNs, libraries or build step. Opening the file by double-click must work.

- **Theme (dark fantasy):** a lone, battered knight descends through 5 increasingly dangerous floors of a ruined, cursed keep to reach Floor 5 and relight the dying Heartflame that holds the curse back.
- **Pacing:** a new player understands the controls and core loop in under 30 seconds from an on-screen legend; a winning run takes 5 to 15 minutes; after death or victory one key (`R`) starts a new run in under 1 second.
- **Originality:** invent all names, enemies, items and art. Nothing from existing games.
</objective>

<scope_priorities>
Build in priority order. Finish and self-check every MUST before starting any SHOULD, and every SHOULD before any COULD. If time or length runs short, cut COULD first, then SHOULD; never ship a broken MUST. Budget: about 1,800 lines of JS in total.

| Tier | Contents |
|---|---|
| MUST | seeded generation of 5 connected floors, turn loop with the state machine, FOV and fog memory, bump melee, HP / MP / Torch meters, 2 starting spells with targeting preview and cancel, unidentified items (2 categories, 6 effects), 4 enemy types with telegraphs, Floor 5 Heart Warden and relighting the Heartflame, death and victory summaries, `R` restart, seed display and custom seed, localStorage best stats, HUD + 4-line log in their own screen regions, help overlay, the test hook |
| SHOULD | 2 more discoverable spells (4 total), 2 weapons, 1 environmental hazard type, floating numbers, hit flash, screen shake, floor transition, Web Audio SFX with mute |
| COULD | 2 more weapons (4 total), a second hazard, third item category, particles, lunge/recoil animation, low-HP alarm, scrollable log |
</scope_priorities>

<roguelike_fundamentals>
Bracketed IDs refer to `docs/roguelike-principles.md` (team mode); solo mode can ignore the IDs and just follow the rule.

1. **Turn-based grid and state machine [G3].** One action = one turn. An explicit finite state machine with these states: `TITLE`, `PLAYER_INPUT`, `TARGETING`, `ANIMATING`, `ENEMY_TURN`, `TRANSITION`, `GAME_OVER`, `VICTORY`. Game state changes only on turns; animations are cosmetic. Keyboard input is ignored while `ANIMATING`, and no animation lasts longer than 250 ms. Nothing moves while the player does nothing.
2. **Seeded procedural generation [G1, G5].** A seeded PRNG (for example mulberry32 fed by a string hash) drives every random choice; `Math.random` is never used. The seed is an alphanumeric string shown in the HUD. It is auto-generated, can be typed on the title screen, and `?seed=ABC123` in the URL replays it. Same seed = same 5 floors. Rooms and corridors are generated from the `LEVELS` data (see `<technical_contract>`); a flood fill verifies the stairs or core are reachable, and the floor is regenerated if not. No hand-made maps.
3. **Field of view and fog [G1].** Recursive shadowcasting or raycasting, radius about 7. Unseen tiles are hidden, remembered tiles are dimmed, visible tiles are clear and show enemy intent markers.
4. **Unidentified items [R3, R4, R6, R2].** Two MUST categories, for example *Unmarked Scrolls* (read) and *Murky Potions* (drink or throw). Scroll titles and potion colors are shuffled per seed. Using an item identifies its type for the rest of the run with a visible "IDENTIFIED!" message (and a sound if audio exists). Each category mixes good effects (Mend Wounds, Mana Surge, Haste, Clairvoyance, Stoneskin) with risky ones (Confusion, Thunderclap, Rust). No unknown item is ever fatal on use [R2], and every bad effect has a niche use, for example Thunderclap hits adjacent enemies too [R6]. Write down exactly which actions identify an item.
5. **Fairness [D1, D2, R1].** No enemy within 6 tiles of the player at floor start. No single hit deals more than 40% of max HP. Every heavy attack is telegraphed 1 turn ahead on the target tiles. Floor 1 or 2 always has one guaranteed Mend Wounds potion.
6. **Anti-grind [R7].** A **Torch** meter (lamp oil) drains 1 per turn (waiting included) and refills only from Oil Flasks placed on floors. At 0 Torch the knight is in darkness: FOV shrinks to radius 2 and it loses 1 HP every 5 turns, so waiting forever is never safe but never instantly fatal.
7. **Escalation [R8].** 5 floors (Floor 1 Flooded Cellars, 2 Ossuary, 3 Sunken Chapel, 4 Ember Forge, 5 Heart Sanctum) with distinct enemy pools. Enemy strength rises slightly faster than the player's base power, so the player must use spells, items and positioning. A skilled player always has a plausible path.
8. **Permadeath and progress [G2, D3, D4].** HP 0 ends the run: no saves, no lives. The summary shows floor reached, turns, kills, cause of death and seed. localStorage keeps deepest floor, best turns, total kills, wins and the best seed.
</roguelike_fundamentals>

<combat_and_magic_system>
Starting numbers are defaults. The design may tune them, but must state the final values in a table.

**Resources**
| Meter | Start / max | Gain | Loss |
|---|---|---|---|
| HP (Vitality) | 10 / 10 | Mend Wounds, Mending Light, Bloodthorn Blade | enemy hits, hazards, 0 Torch |
| MP (Mana) | 6 / 10 | +2 per melee hit that lands, +1 per wait, Mana Surge | spell costs, Mana Leeches |
| Torch | 300 / 300 | Oil Flask +80 | 1 per turn |

**Melee (bump to attack).** Moving into an enemy attacks it. Base damage 2 (the knight's chipped sword). Found weapons replace it: *Longsword* (3 dmg, balanced) and *Warhammer* (2 dmg, 30% stun 1 turn) are SHOULD; *Rapier* (crit, ignores armor) and *Bloodthorn Blade* (+1 HP on kill) are COULD.

**Spells (keys 1 to 4).** The knight starts with 2 spells and can find the others. Pressing a spell key enters `TARGETING`, which shows the tiles it will affect; movement keys aim, `Enter` or the same key casts, `Esc` or right-click cancels without spending a turn or MP.

| Spell | Tier | Cost | Effect |
|---|---|---|---|
| Ember Bolt | MUST (start) | 3 MP | bolt in one of 8 directions, range 6, 4 dmg to the first enemy hit; stops at walls |
| Shadow Step | MUST (start) | 4 MP | teleport to a visible empty tile within 4 |
| Frost Ward | SHOULD | 5 MP | 3 dmg to all adjacent tiles and stun 2 turns |
| Mending Light | SHOULD | 4 MP | restore 3 HP |

**Enemies (4 MUST + guardian).** Each one tests a different tool. The design gives every enemy HP, damage, AI rule, telegraph and the floor it first appears on.

| Enemy | Tests | Rule |
|---|---|---|
| Grave Rat | melee basics | walks to the player, 1 dmg |
| Warded Wisp | spells | takes no melee damage until hit by a spell |
| Mana Leech | MP management | each hit drains 2 MP |
| Gargoyle Sentry | positioning | stationary; locks a row or column (telegraphed lane) and fires a stone bolt next turn |
| Heart Warden (Floor 5) | everything | armored boss with a 2-turn telegraphed slam; the Heartflame can be relit only after it is destroyed or bypassed with Shadow Step |

**Hazard (SHOULD).** Rune Trap tiles glow on a visible 3-turn cycle and deal 2 dmg on the active turn.
</combat_and_magic_system>

<visuals_audio_and_juice>
- **Readability first.** Draw the knight, enemies, items, walls and hazards as procedural vector or pixel sprites (cached on offscreen canvases), each with a distinct silhouette and color. Do not rely on bare letters alone. Handle devicePixelRatio so the canvas is sharp.
- **Screen layout.** Three fixed, non-overlapping regions: the map, a HUD strip (HP, MP, Torch, floor, seed, spells 1 to 4 with costs), and a 4-line message log below the map. Nothing but entities and effects is drawn over the map.
- **Juice (each with a fixed duration that ends by itself).** Floating numbers (`-3`, `+2 MP`, `IDENTIFIED!`, `CRIT!`) 600 ms; hit flash 120 ms; screen shake scaled to damage, at most 250 ms, back to exactly 0 afterwards; spell beam 200 ms; floor transition (stairwell fade) up to 1 s (skippable with Enter); COULD: particles, lunge and recoil.
- **Audio (SHOULD).** Web Audio synthesized SFX for sword clash, spell, pickup, identify and a low-HP heartbeat, started on the first key press, with `M` to mute.
</visuals_audio_and_juice>

<controls>

| Key | Action |
|---|---|
| Arrows, WASD, or vi-keys `h j k l` | move / attack in 4 directions |
| `y u b n` | move / attack diagonally |
| `Space` or `.` | wait one turn (focus: +1 MP) |
| `1` `2` `3` `4` | select spell, then aim; `Enter` or same key casts; `Esc` cancels |
| `I` or `E` | open inventory; then a number uses that item, `T` + direction throws it (potions only) |
| `>` or `Enter` | descend stairs / relight the Heartflame on Floor 5 |
| `?` | help overlay (any key closes it) |
| `M` | mute |
| `R` | new run (on the death and victory screens; mid-run `Shift+R`) |

Items are picked up automatically by stepping on them.
</controls>

<technical_contract>
- **ASCII-only source.** Every file is plain 7-bit ASCII without BOM. Write symbols in JS as `\u` escapes and in HTML as entities. Start `index.html` with `<!DOCTYPE html>` and `<meta charset="utf-8">`.
- **Data-driven floors.** All generation parameters (grid size, room counts, enemy and item tables per floor, spawn budgets, fairness numbers) live in `levels.json`. `game/levels.js` contains exactly `window.LEVELS = <the same JSON>;` and is loaded by `index.html` with `<script src="levels.js">`. The grid fits a canvas of at most 1000 x 700 px including HUD and log.
- **Test hook.** Expose `window.GAME_TEST` so the build can be playtested headlessly (team mode: full spec in `docs/test-hook.md`). It calls the same functions as the keyboard handler and resolves any animation instantly:
  - `newRun(seed)`: start Floor 1 with this seed string, skipping the title.
  - `act(a)`: one action, where `a` is `{type:"move",dx,dy}`, `{type:"wait"}`, `{type:"pickup"}`, `{type:"use",slot}`, `{type:"throw",slot,dx,dy}`, `{type:"cast",spell,dx,dy}` (directional) or `{type:"cast",spell,x,y}` (targeted), or `{type:"descend"}`.
  - `press(key)`: send one key through the real keyboard handler.
  - `state()`: plain JSON with `screen` (`"title"|"playing"|"targeting"|"transition"|"dead"|"victory"`), `seed`, `floor`, `turn`, `hp`, `maxHp`, `mp`, `maxMp`, `resource` (Torch), `player {x,y}`, `map {cols, rows, tiles}` (array of strings, `#` blocks movement), `exit {x,y,kind:"stairs"|"core"}` (`"core"` = the Heartflame altar), `enemies [{type,x,y,hp}]`, `items [{x,y,category,known}]`, `inventory [{slot,category,name,known,throwable}]`, `spells [{slot,name,cost}]`, `log`, `fx {shake, active}` (both 0 at rest), `layout {canvas, map, hud, log}` (rects `{x,y,w,h}`).
  - `controls`: the controls table as `[{key, action}]`. `rules`: `{throwIdentifies, hasThrow}`.
  - `debug`: `godMode(on)`, `gotoFloor(n)`, `setHp(n)`, `setMp(n)`, `place(enemyType,x,y)`, `give(itemName)`; never bound to keys.
- **Forbidden:** `Math.random`, network requests, external files other than `levels.js`, hard-coded maps, TODO / stub / placeholder code.
</technical_contract>

<deliverables>

| Path | Contents |
|---|---|
| `game-design.md` | design doc: pitch, core loop, controls, state machine, combat formulas, final meter / spell / enemy / item / weapon tables with numbers, identification rules, generation goals, per-deck difficulty curve, juice list with durations, screen layout, scope tiers kept or cut, assumptions |
| `levels.json` | generation parameters for 5 floors (enemy and item names exactly as in the design) |
| `levels.md` | per-floor notes: what it teaches, enemy power vs. player power, Torch drain vs. Oil Flasks, twist; plus a fairness section |
| `game/index.html`, `game/levels.js` | the game |
| `VERIFY.md` (solo) or `reviews/round-N.md` (team) | the acceptance criteria table with PASS/FAIL and evidence for each, plus known issues |

</deliverables>

<acceptance_criteria>
The build ships only if every MUST criterion passes. Evidence is a command output, a code reference, or a screenshot.

| ID | Criterion | Tier |
|---|---|---|
| AC-01 | Opens from `game/index.html` by double-click with zero console errors and zero network requests | MUST |
| AC-02 | All source files are pure ASCII; inline JS parses (`node --check` on the extracted script) | MUST |
| AC-03 | Same seed gives identical floors 1 to 5; a different seed gives different floors; seed shown, typed seed and `?seed=` work [G1, G5] | MUST |
| AC-04 | Over 30 seeds x 5 floors, the exit is always reachable and no enemy starts within 6 tiles [D2] | MUST |
| AC-05 | Nothing changes while the player is idle; one key = one turn; input ignored during animations [G3] | MUST |
| AC-06 | FOV hides unseen tiles and dims remembered ones | MUST |
| AC-07 | Bump melee works and a landed hit gives +2 MP; waiting gives +1 MP and costs Torch | MUST |
| AC-08 | Both starting spells show a targeting preview, `Esc` cancels with no MP or turn spent, casting spends the listed MP | MUST |
| AC-09 | Unknown items are disguised per seed, identify only by the actions the design lists, mix good and bad, and none kills on use [R2, R3, R4] | MUST |
| AC-10 | Every heavy attack is telegraphed 1 turn ahead; no hit exceeds 40% max HP [R1, D2] | MUST |
| AC-11 | Each MUST enemy behaves as its rule says (Warded Wisp ignores melee until hit by a spell, etc.) | MUST |
| AC-12 | A full run can be won: Floor 5 has the Heart Warden and relighting the Heartflame shows the victory screen | MUST |
| AC-13 | Death shows the summary; `R` starts Floor 1 of a new seed in under 1 s with full HP [G2, D3] | MUST |
| AC-14 | localStorage best stats persist across page reloads [D4] | MUST |
| AC-15 | Map, HUD and log never overlap; the log shows the last 4 messages | MUST |
| AC-16 | Every effect ends by itself; screen shake is 0 within 250 ms of the last hit | MUST |
| AC-17 | Every key in `<controls>` works as listed | MUST |
| AC-18 | A thrown potion stops at the first enemy or wall in its path | MUST (if throw exists) |
| AC-19 | Torch drains per turn, refills only from Oil Flasks, and at 0 shrinks FOV and deals 1 HP per 5 turns [R7] | MUST |
| AC-20 | SHOULD features present and working (list which) | SHOULD |
| AC-21 | Difficulty rises floor to floor; a careful new player can clear Floor 1 on the first try [R8, D1] | SHOULD |
</acceptance_criteria>

<solo_workflow>
SOLO MODE only. Work through these steps in order, and do not skip the checks.
1. **Concept (brief).** List 3 one-line concepts for this theme, score each 1 to 5 on fun, clarity and buildability in one file, pick the best, and keep the scores in a `game-design.md` appendix.
2. **Design.** Write `game-design.md` with the contents listed in `<deliverables>`. Every number the code needs is in a table, so the code and the doc cannot drift.
3. **Levels.** Write `levels.json` and `levels.md`. Use only names from the design.
4. **Build in three milestones**, checking each one before you start the next:
   - M1 core: RNG and seed, generation and flood-fill check, state machine, movement, melee, FOV, HUD / log layout, stairs, Heartflame, death, victory, restart, the test hook.
   - M2 systems: MP, Torch, spells with targeting, items and identification, throw.
   - M3 content and feel: all enemies and the Heart Warden, hazard, weapons, juice, audio, help, localStorage.
   After each milestone, if you can run commands, run `node --check` on the extracted script and a quick headless generation loop; if you cannot, trace one full turn of the code by hand and say so.
5. **Verify.** Write `VERIFY.md`: one row per acceptance criterion (PASS / FAIL, evidence). Fix every MUST failure, then re-check it. Only then finish.
6. **Final answer.** Files written, the AC table summary, the scope tiers you cut, and the known issues. Nothing else.
</solo_workflow>

<team_routing>
TEAM MODE only. The Producer maps the brief to roles (see `agents/producer.md` for the task plan).

| Role | Sections it owns | ACs it is responsible for |
|---|---|---|
| designer | `<objective>`, `<roguelike_fundamentals>`, `<combat_and_magic_system>`, `<visuals_audio_and_juice>`, `<controls>`, scope tiers -> `game-design.md` | design side of AC-07 to AC-11, AC-16, AC-19, AC-21 |
| level | generation and fairness rules -> `levels.json`, `levels.md` | AC-03, AC-04, AC-21 |
| dev | `<technical_contract>` and building everything in the design (M1, M2, M3) | AC-01 to AC-19 |
| qa | `<acceptance_criteria>` -> `reviews/round-N.md` | verifies all |

</team_routing>
