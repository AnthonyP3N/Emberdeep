# Test hook contract (`window.GAME_TEST`)

The Developer must expose this object in `output/game/index.html`. `scripts/playtest.mjs` uses it to play the game headlessly in Chromium (Playwright): it reads the state, takes actions, runs a bot through all 5 floors, and checks for the bugs that sank earlier builds. QA uses the same hook. It must not change normal play; it only reads state and calls the same functions the keyboard handler calls.

All returned values must be plain JSON (no class instances, no circular references).

```js
window.GAME_TEST = {
  version: 1,

  // Start a fresh run on floor 1 with this seed (alphanumeric string), skipping the title screen.
  newRun(seed) {},

  // One player action, exactly as the matching key would do it. Returns nothing.
  //   {type:"move", dx, dy}       dx, dy in -1..1 (moving into an enemy attacks it)
  //   {type:"wait"}
  //   {type:"pickup"}
  //   {type:"use", slot}          slot = inventory index (0-based)
  //   {type:"throw", slot, dx, dy}
  //   {type:"cast", spell, dx, dy, x, y}   spell = spell slot; directional spells use dx/dy,
  //                                        targeted spells use x/y, self spells ignore both.
  //                                        Resolves instantly (no TARGETING step, no animation wait).
  //   {type:"descend"}            on stairs: go down; on the core (floor 5): restart it and win
  act(action) {},

  // Simulate one key press through the real keyboard handler (same as a KeyboardEvent).
  press(key) {},

  // Snapshot of the game. See the field list below.
  state() {},

  // The controls table from game-design.md, e.g. [{key:"ArrowUp", action:"move up"}, ...]
  controls: [],

  // Rules the harness must not guess. Copy the values from game-design.md.
  rules: {
    hasThrow: true,           // false if the design has no throwing (the throw test is skipped)
    throwIdentifies: false,   // does throwing an unknown item identify its kind?
    throwRange: 6             // max tiles a thrown item travels
  },

  // Debug helpers. Only used by tests; never bound to keys.
  debug: {
    godMode(on) {},           // player takes no damage and resource never runs out
    gotoFloor(n) {},          // regenerate and jump to floor n (1..5) of the current seed
    setHp(n) {},
    setMp(n) {},
    place(enemyType, x, y) {},  // spawn an enemy on a walkable tile; return true or false
    give(itemName) {}           // add an item (by its game-design.md name) to the inventory; return slot or -1
  }
};
```

## `state()` fields

| Field | Type | Meaning |
|---|---|---|
| `screen` | `"title" \| "playing" \| "targeting" \| "transition" \| "dead" \| "victory"` | current screen. `targeting` = a spell is selected and being aimed. `transition` must end by itself within 1.5 s or on Enter. |
| `seed` | string | run seed shown on screen (alphanumeric) |
| `floor` | 1..5 | current floor |
| `turn` | number | turns taken this run (increments only on player actions) |
| `hp`, `maxHp` | number | player health |
| `mp`, `maxMp` | number | magic points |
| `resource` | number | the R7 resource (Torch) |
| `spells` | `[{slot, name, cost}]` | equipped spells; slot 0 = key `1` |
| `player` | `{x, y}` | tile coordinates |
| `map` | `{cols, rows, tiles}` | `tiles` is an array of `rows` strings of length `cols`; `#` = blocks movement, anything else = walkable |
| `exit` | `{x, y, kind}` | `kind` is `"stairs"` or `"core"` |
| `enemies` | `[{type, x, y, hp}]` | living enemies on this floor |
| `items` | `[{x, y, category, known}]` | items lying on the floor |
| `inventory` | `[{slot, category, name, known, throwable}]` | `name` is the displayed (possibly disguised) name |
| `log` | string[] | message log, newest last |
| `fx` | `{shake, active}` | current screen-shake offset in px and the number of running visual effects. Both must return to 0 once nothing is happening. |
| `layout` | `{canvas, map, hud, log}` | each `{x, y, w, h}` in canvas pixels. `map`, `hud` and `log` must not overlap each other and must lie inside `canvas`. |

## What the playtest checks with it

1. Page loads from `file://` with zero console errors, zero page errors, zero network requests.
2. Same seed gives the same floor 1 to 5 maps; a different seed gives different maps (G1, G5).
3. 30 seeds x 5 floors: the exit is reachable from the player and no enemy starts within `fairness.minSpawnDistanceFromPlayer` (D2).
4. Nothing changes while the player does nothing for 1.5 s (G3), and `fx.shake` and `fx.active` are back to 0.
5. Layout: map, HUD and log rectangles do not overlap.
6. A god-mode bot walks floor 1 to 5 and wins; a screenshot is saved for every floor and the victory screen.
7. A normal bot plays with real rules until it dies or wins. After the first hit, the shake must stop within 1.5 s. After death, `R` starts floor 1 of a new seed within 1 s (D3).
8. Spells: key `1` enters `targeting`; `Esc` leaves it with no turn or MP spent; casting each starting spell through `act` spends its listed MP and exactly one turn.
9. Throw (skipped if `rules.hasThrow` is false): an enemy placed 3 tiles away in a straight line stops a thrown item (it lands on or before the enemy's tile, or the enemy takes the hit). Throwing identifies the item only if `rules.throwIdentifies` is true.
10. Every key in `controls` can be pressed without a page error.
