status: done
owner: level
round: 2

# Task 02: Emberdeep floor generation data and notes

## Goal
Write `output/levels.json` and `output/levels.md`: the data-driven generation parameters and per-floor notes for Emberdeep's 5 floors, using only names and rules from `output/game-design.md`.

## Inputs
- `output/game-design.md` (sections 7.2 Warden arena, 8.1 items, 9 generation goals, 9.3 recommended values, 9.4 canonical names, 10 difficulty curve, 12.3 screen layout)
- `brief.md` (`<roguelike_fundamentals>` items 2, 5, 6, 7; `<technical_contract>` data-driven floors)
- `docs/roguelike-principles.md` (G1, G5, D1, D2, R7, R8)
- `agents/level-designer.md` (exact `levels.json` schema, `levels.md` format, quality bar)

## Deliverables
- `output/levels.json`
- `output/levels.md`

## Acceptance criteria
levels.json (AC-03, AC-04, G1, G5)
- [ ] Valid JSON, plain ASCII, follows the schema in `agents/level-designer.md` exactly (extra fields only where listed in Notes below).
- [ ] `grid` is `{ "cols": 48, "rows": 26, "tileSize": 20 }` as fixed by `output/game-design.md` 9.1 / 12.3 (fits the 1000 x 700 canvas with HUD and log).
- [ ] Exactly 5 floors, `depth` 1-5, named in order `Flooded Cellars`, `Ossuary`, `Sunken Chapel`, `Ember Forge`, `Heart Sanctum`; `exit` is `stairs` on floors 1-4 and `core` on floor 5; floor 5 `special` describes the core room with the Heart Warden and the altar alcove from design 7.2.
- [ ] `generator.notes` states how rooms are placed and connected so every room is reachable with 4-directional steps, and that the generator verifies the exit, every item and every Oil Flask by flood fill and regenerates (seeded) if not.
- [ ] Every `enemyTable`, `itemTable`, `hazardTable`, `lootTable` type and every `guaranteedPerFloor` item is spelled exactly as in design 9.4.

Fairness (AC-04, D1, D2)
- [ ] `fairness.minSpawnDistanceFromPlayer` is 6 and `maxEnemiesInStartRoom` is 0.
- [ ] `fairness.guaranteedPerFloor` includes one `Mend Wounds` on Floor 1 (or 2), plus the guaranteed kit from design 9.2.
- [ ] Every floor has at least 1 Oil Flask (`resourcePickups` >= 1) and every floor's `itemTable` lists at least one helpful and one risky item (R4).

Escalation and anti-grind (AC-21, R7, R8)
- [ ] `enemyBudget` never decreases from floor 1 to 5, and enemy weights shift toward the harder enemies per design section 10, so threat rises slightly faster than expected player power while a skilled player keeps a plausible path.
- [ ] Floor 1 uses only `Grave Rat` (or the design's floor-1 pool) and is clearable by a careful new player on the first try.
- [ ] Oil Flask counts cover a careful player's Torch drain (Torch 1 per turn) but not an idle player's; the arithmetic is shown in `levels.md`.

levels.md
- [ ] One section per floor: name, what it teaches, intended difficulty (1 to 5), expected enemy power vs. expected player power at that depth (R8), resource balance (average Torch drain over the floor vs. Oil Flasks, R7), and one sentence on the twist.
- [ ] Ends with a **Fairness** section explaining how the generator guarantees D1 and D2: no spawn within 6 tiles of the player, nothing in the start room, guaranteed early Mend Wounds, exit always reachable (flood fill + regenerate), Gargoyle and Rune Trap placement rules from design 9.2.
- [ ] Plain ASCII (no arrows, dashes or quotes outside 7-bit ASCII).

## Out of scope for this task
- `output/game-design.md` (designer's file): if a name or number there blocks you, write it under `## Notes` here; do not edit it.
- Any code, `output/game/` (including `levels.js`: the Developer generates it from your JSON).
- Reviews, `STATUS.md`, `scripts/`, `brief.md`, `docs/`.

## Self-test (required before done)
- Commands (run from the project folder):
  - `npm run check:levels` (must end in `CHECK PASS`)
  - `node -e "const b=require('fs').readFileSync('output/levels.md');const i=b.findIndex(x=>x>127||(x<32&&x!==9&&x!==10&&x!==13));console.log(i<0?'ASCII PASS ('+b.length+' bytes)':'ASCII FAIL at byte '+i)"`
- `npm run check:levels` (Command Prompt): `CHECK PASS (7 checks)`
- `levels.md` byte check: `ASCII PASS (7280 bytes)`
- Supplemental cross-check: `LEVEL DATA CROSS-CHECK PASS (schema, canonical names, budgets, Torch and 5 floor notes)`

## Notes
- Project folder: `C:\School\CS4680\A5\a5-game-studio-v2\a5-game-studio`. Resolve every path against it.
- AGENTS.md hard rules apply: ASCII only; never save through a PowerShell pipeline (`Set-Content`, `Out-File`, `>`); use your apply-patch / file edit tool or Node `fs.writeFileSync(path, text, "ascii")`.
- Allowed extra field: the brief's `<technical_contract>` requires spawn budgets to live in `levels.json`, so add a top-level `"enemyCosts"` object with the point cost of each enemy from design 9.1 (keys = canonical enemy names). The Developer will read costs from it instead of hard-coding them.
- The design's 9.3 table gives recommended values; you own the final numbers, but they must keep the AC above true. Record any change from 9.3 and why under Assumptions.

## Completion report

- `output/levels.json:2` defines the 48 x 26 grid, seeded reachability checks, guaranteed kit and canonical enemy costs. Lines 27-159 define all five floors, including budget progression `4 / 6 / 9 / 12 / 14` and the Heart Warden's alcove.
- `output/levels.md:7` begins the floor notes with first-strike tactics for new players. Line 42 shows the Torch balance for careful play and extra waiting. Line 44 begins the spawn, path, trap, and arena rules.
- Runtime evidence for seed replay, reachability across seeds, and first-try clear rates depends on the Developer's generator and QA playtests. The checks above verify the level inputs and modeled progression.

### Assumptions

- Kept design 9.3's recommended room ranges, budgets, enemy weights, item counts, Oil Flask counts and Rune Trap counts. Used the permitted empty `lootTable` on every floor because the kit is already specified in `guaranteedPerFloor`.
- Tuned `itemTable` within design 9.3's delegated scope. Raised Mana Surge to 4 on Floors 2, 3 and 5 for ward and mana pressure. Kept Rust on Floors 4 and 5, where armor gives it a tactical use, and raised Stoneskin to 3 on Floor 5 for the Warden's slam. Confusion and Thunderclap keep both unidentified categories mixed throughout.
- Modeled careful floor lengths as 140, 150, 160, 170 and 160 turns, with each Oil Flask used at 220 Torch or less. Modeled the player power curve with the Longsword kept after Floor 2 and the guaranteed tomes learned.
- Treated Gargoyle distances as Manhattan and the early Mend Wounds limit as 12 orthogonal walking steps. Kept pickups outside the start room to satisfy the task's empty-start requirement.

### Round 2 completion

| Issue ID | What changed | File and line |
|---|---|---|
| QA-03 | Allowed pickups in the start room while keeping enemies and traps out. The guaranteed Floor 1 Mend Wounds can be inside the room and must be within 12 walking steps of the start. The six-tile enemy spawn rule now uses Chebyshev distance as specified in design 9.2. | `output/levels.md:47` |

### Round 2 self-test

- `npm run check:levels`: `CHECK PASS (7 checks)`
- `levels.md` byte check: `ASCII PASS (7376 bytes)`

## Round 2 changes
Source: `reviews/round-1.md` (Verdict: FAIL, 25/30). Fix only this issue ID.

| Issue | Severity | Where | What to do |
|---|---|---|---|
| QA-03 | minor | `output/levels.md` line 47 (and any other line that repeats the same rule) | Apply the "Expected fix" of QA-03 in `reviews/round-1.md`: make `levels.md` match design 9.2. The start room has no enemies or traps (pickups allowed), and the F1 Mend Wounds is within 12 walking steps of the start, possibly inside the start room. |

Acceptance criteria (round 2)
- [x] QA-03: `output/levels.md` agrees with `output/game-design.md` 9.2 on start-room contents and the F1 Mend Wounds distance.
- [x] Wherever `levels.md` names the spawn-safety distance metric, it uses the one now in design 9.2 (Chebyshev distance >= 6, changed this round under QA-04). `levels.json` `fairness.minSpawnDistanceFromPlayer` stays 6.
- [x] No other changes to `levels.json` or `levels.md`.
- [x] Self-test commands re-run after the change (`npm run check:levels` must end in `CHECK PASS`); paste the new final lines under `### Round 2 self-test` in the completion report, plus a table: issue ID, what changed, file and line.
