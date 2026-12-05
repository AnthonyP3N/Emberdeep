# Emberdeep - Game Design Document (round 1)

Owner: Game Designer. Consumers: Level Designer (task 02, `levels.json` / `levels.md`), Developer (M1, M2, M3), QA.
Every number the code needs is in a table below. Canonical names are written in `code` style and must be used
exactly (case included) in `levels.json`, `state()` and `debug.give()` / `debug.place()`.

## 1. Title and one-line pitch

**Emberdeep**

> A battered knight descends a cursed keep, rationing torchlight and mana, to relight the dying Heartflame. (16 words)

## 2. Core loop

1. **Explore** a seeded floor under a torch (FOV radius 7) while the Torch meter burns 1 per turn.
2. **Read and answer threats**: every enemy shows its intent one turn ahead; fight with bump melee (each landed hit +2 MP) and spend MP on spells, or step around the danger.
3. **Find and gamble on items**: unknown potions and scrolls (disguised per seed) are used, thrown or saved; Oil Flasks refill the Torch.
4. **Descend** the stairs before the light runs out; each floor adds one new enemy idea.
5. **Floor 5**: destroy the Heart Warden or Shadow Step past it, stand on the Heartflame altar and relight it to win. Death is permanent; `R` starts a new seed in under 1 s.

## 3. Controls

Keyboard only (plus right-click as a second cancel). `Key string` is the exact `KeyboardEvent.key` value the Developer puts in `GAME_TEST.controls`.

| Key | Key string(s) for `GAME_TEST.controls` | Action | Turn cost |
|---|---|---|---|
| Arrow keys | `ArrowUp` `ArrowDown` `ArrowLeft` `ArrowRight` | move / bump-attack north, south, west, east | 1 |
| `W` `A` `S` `D` | `w` `a` `s` `d` | move / bump-attack N, W, S, E | 1 |
| `h` `j` `k` `l` (vi-keys) | `h` `j` `k` `l` | move / bump-attack W, S, N, E | 1 |
| `y` `u` `b` `n` | `y` `u` `b` `n` | move / bump-attack NW, NE, SW, SE | 1 |
| `Space` or `.` | ` ` (space) `.` | wait one turn (focus: +1 MP) | 1 |
| `1` `2` `3` `4` | `1` `2` `3` `4` | select spell in that slot -> `TARGETING` (only if known and MP >= cost) | 0 until cast |
| movement keys (in `TARGETING`) | as above | aim: set direction (Ember Bolt, throw) or move cursor (Shadow Step) | 0 |
| `Enter` or the same spell key (in `TARGETING`) | `Enter` | cast / throw at the previewed target | 1 |
| `Esc` or right-click (in `TARGETING`, inventory or throw prompt) | `Escape` (right-click is mouse, not listed in `controls`) | cancel: no MP, no turn, no item spent | 0 |
| `I` or `E` | `i` `e` | open / close the inventory (pack line in the HUD is highlighted) | 0 |
| `1`-`6` (inventory open) | `1`..`6` | use (drink / read) the item in that slot | 1 |
| `T` (in play or inventory open) | `t` | throw: then a number picks the potion, then movement keys aim and `Enter` or `T` throws (potions only) | 1 on throw |
| `G` | `g` | pick up the item on your tile (equip a weapon; if the pack is full, use the item on the spot) | 1 (0 if nothing here) |
| `>` or `Enter` | `>` `Enter` | descend stairs / relight the Heartflame on the altar (Floor 5) | 1 |
| `Enter` (in `TRANSITION`) | `Enter` | skip the floor transition | 0 |
| `?` | `?` | help overlay; any key closes it (that key does nothing else) | 0 |
| `M` | `m` | mute / unmute audio | 0 |
| `R` (death or victory screen) | `r` | new run: new seed, Floor 1, full meters | - |
| `Shift+R` (mid-run) | `R` | abandon this run and start a new seed on Floor 1 at once (no confirm) | - |
| Title screen: `A-Z` `0-9`, `Backspace`, `Enter` | (title only) | type a custom seed (max 12 chars, uppercased), delete, start | - |

Notes
- Items (potions, scrolls, Oil Flasks, spell tomes) are picked up automatically when you step on them if the pack has a free slot. Weapons are never auto-picked (see section 8).
- Keys with no meaning in the current state are ignored and spend no turn (e.g. `>` off the stairs logs `No stairs here.`).
- While `ANIMATING` every key is ignored. While the help overlay is open, the next key only closes it.
- Inventory mode is a sub-mode of `PLAYER_INPUT` (`screen` stays `"playing"`); in it number keys `1`-`6` use items (not spells), `T` starts a throw, and `Esc`, `I`, `E` or any other key close it (that key does nothing else). An empty slot does nothing.
- Throw prompt: after `T`, a number naming a non-potion logs `Only potions can be thrown.` and keeps the prompt open; `Esc` cancels.

## 4. Turn and combat rules

### 4.1 State machine

| State | `state().screen` | Input accepted | Notes |
|---|---|---|---|
| `TITLE` | `"title"` | seed typing, `Enter`, `?`, `M` | shows legend, seed box (prefilled from `?seed=` or auto seed), best stats |
| `PLAYER_INPUT` | `"playing"` | all play keys | the only state where a turn can start; inventory mode and help overlay are flags inside it |
| `TARGETING` | `"targeting"` | movement keys, `Enter`, same spell key / `T`, `Esc`, right-click, `Shift+R` (abandon run, new run on Floor 1) | preview tiles drawn; nothing in the world changes |
| `ANIMATING` | `"playing"` | none (ignored) | blocking cosmetic animation, at most 250 ms; game state is already resolved |
| `ENEMY_TURN` | `"playing"` | none (resolves in the same frame) | each enemy acts once, hazards fire, Torch drains |
| `TRANSITION` | `"transition"` | `Enter` (skip), `Shift+R` (abandon run, new run on Floor 1) | stairwell fade, 800 ms total, ends by itself (cap 1000 ms) |
| `GAME_OVER` | `"dead"` | `R`, `?`, `M` | death summary |
| `VICTORY` | `"victory"` | `R`, `?`, `M` | victory summary |

| From | Trigger | To |
|---|---|---|
| `TITLE` | `Enter` (or `GAME_TEST.newRun(seed)`) | `PLAYER_INPUT` (Floor 1 generated) |
| `PLAYER_INPUT` | move, bump attack, wait, use, `G` pickup, cast confirm, throw confirm | `ANIMATING` (if the action has a blocking animation) else `ENEMY_TURN` |
| `PLAYER_INPUT` | spell key `1`-`4` (known, MP >= cost) | `TARGETING` |
| `PLAYER_INPUT` | `T` + potion slot | `TARGETING` (throw line) |
| `PLAYER_INPUT` | `>` / `Enter` on stairs (Floors 1-4) | `TRANSITION` (next floor generated at its start) |
| `PLAYER_INPUT` | `>` / `Enter` on the altar (Floor 5) | `VICTORY` |
| `PLAYER_INPUT` | `Shift+R` | `PLAYER_INPUT` (new run, Floor 1) |
| `TARGETING` | `Esc` / right-click | `PLAYER_INPUT` (no MP, no turn, no item spent) |
| `TARGETING` | `Enter` / same key with a valid target | `ANIMATING` (spell beam, blink, ring, throw flight) |
| `TARGETING` | `Enter` with an invalid target (Shadow Step only) | stays `TARGETING`, log `No footing there.` |
| `TARGETING` | `Shift+R` (abandon run; targeting dropped, no MP spent) | `PLAYER_INPUT` (new run, Floor 1) |
| `ANIMATING` | animation ends (<= 250 ms) or `GAME_TEST.act` (instant) | `ENEMY_TURN` |
| `ENEMY_TURN` | resolved, player HP > 0 | `PLAYER_INPUT` |
| `ENEMY_TURN` | player HP <= 0 (any step) | `GAME_OVER` |
| `TRANSITION` | 800 ms elapsed or `Enter` | `PLAYER_INPUT` |
| `TRANSITION` | `Shift+R` (abandon run; the fade is cancelled) | `PLAYER_INPUT` (new run, Floor 1) |
| `GAME_OVER` / `VICTORY` | `R` | `PLAYER_INPUT` (new seed, Floor 1, < 1 s, no title) |

Rules
- **One action = one turn.** Game state changes only inside a turn. Nothing moves, drains or animates while the player is idle (no real-time timers touch game state).
- Keyboard input is ignored while `ANIMATING`. No blocking animation exceeds 250 ms. Floating numbers (600 ms), hit flash and screen shake are non-blocking overlays and never hold the state (see section 12).
- `GAME_TEST.act` runs the same functions as the keys and resolves every animation instantly.

### 4.2 Turn order (one turn)

1. **Player action** resolves (move / attack / wait / use / throw / cast / pickup / descend). `turn += 1`.
2. **Enemy phase** (`ENEMY_TURN`): every living enemy acts exactly once, in spawn order: stunned -> skip and count down; otherwise attack if its attack condition holds, else move. (Skipped after a descend; see Haste in section 8 for skipped phases.)
3. **Hazards**: every Rune Trap whose phase is *active* deals 2 dmg to the creature standing on it.
4. **Torch**: `torch = max(0, torch - 1)`. If `torch == 0`, `darkTurns += 1`; every time `darkTurns` reaches a multiple of 5, the player loses 1 HP (cause `the dark`).
5. **Status timers** tick down by 1 (player and enemy statuses).
6. Death check (any step that drops HP to 0 ends the run at once -> `GAME_OVER`), then intents are recomputed and drawn.

### 4.3 Movement and distance

- 8-directional movement. A diagonal step is blocked if **either** orthogonal neighbour is a wall (no corner cutting). Same rule for enemies, melee attacks (no hitting across a blocked corner) and projectiles (a projectile that would cut a corner stops as if it hit a wall).
- Enemies block movement; the player and enemies never share a tile. Moving into an enemy = melee attack.
- Distances: **Chebyshev** (max(|dx|,|dy|)) for spell ranges, Warden trigger, enemy sight and the spawn-safety check (section 9.2: every enemy starts at Chebyshev distance >= 6, so at least 6 moves away with 8-direction movement).
- Line of sight: walls block it; creatures do **not** block sight or Shadow Step targeting (they do block bolts, thrown items and movement).

### 4.4 Melee (bump to attack)

`damage = max(1, weaponDamage + stagger - armor)`, where `stagger = 1` if the target is stunned or the Heart Warden is recovering, else 0.
- Exception: a **Warded Wisp** that still has its ward takes **0** melee damage (`WARDED` floating text, no MP gain).
- A hit that deals >= 1 damage is a *landed hit*: player gains **+2 MP** (cap 10). A staggered hit shows `CRIT!`.
- Randomness: none in base melee. Only the Warhammer rolls a 30% stun (seeded combat RNG, see 4.7). Enemy damage is fixed.

### 4.5 Spells (full table in section 6)

- Pressing a spell key with too little MP logs `Not enough MP (N needed).` and stays in `PLAYER_INPUT` (no turn).
- In `TARGETING` the preview shows exactly the tiles that will be affected. `Enter` or the same key casts: spend exactly the listed MP, then one turn. `Esc` / right-click cancels: no MP, no turn.
- Spell damage **ignores armor** and always breaks a Warded Wisp's ward. A cast that hits nothing (bolt into an empty corridor) still costs its MP and one turn.

### 4.6 Enemy resolution

- Idle enemies wake when they are within 6 tiles (Chebyshev) of the player with clear line of sight, checked at the end of each player action. Awake enemies hunt until killed. `debug.place` spawns awake enemies.
- Melee enemies: if adjacent (8-dir) at the start of their action -> attack; else step one tile along a BFS distance map toward the player. Moving and attacking are separate actions, so a melee enemy that steps next to you cannot hit you until its next action: this is its telegraph (red `!` over it while it is adjacent).
- Ranged and heavy attacks (Gargoyle Sentry bolt, Heart Warden slam) mark their **target tiles one or more full turns ahead** (section 7).
- Status effects on enemies: `stunned N` (skip N actions), `confused N` (moves to increase its distance from the player, never attacks; a confused Gargoyle Sentry neither locks nor fires; the Heart Warden is immune to both).

### 4.7 Randomness and its range (G4)

| Source | RNG stream | Range / rule |
|---|---|---|
| Floor layout, enemy/item/trap placement | `mulberry32(hash(seed + ":F" + n + ":" + attempt))` | per floor, so `gotoFloor(n)` and descending give identical floors |
| Item disguise (potion colors, scroll titles) | `mulberry32(hash(seed + ":names"))` | fixed for the whole run |
| Rune Trap phase offsets | floor stream | offset 0, 1 or 2 per trap |
| Warhammer stun | `mulberry32(hash(seed + ":combat"))` | 30% per landed hit (roll < 0.30) |
| Auto seed (new run) | `Date.now()` + run counter, base36, 8 chars uppercase | not gameplay randomness; re-rolled if equal to the previous seed |

`Math.random` is never used. All combat damage is deterministic; the only combat roll is the Warhammer stun.

## 5. Rules

| Rule | Exact behaviour |
|---|---|
| Win | On Floor 5, stand on the Heartflame altar (`exit.kind = "core"`) and press `>` or `Enter` -> `VICTORY`. The altar sits in a sealed alcove whose only entrance is held by the Heart Warden, so it can be reached only after the Warden is **destroyed** or **bypassed with Shadow Step** (section 7). |
| Lose (permadeath, G2) | HP 0 from any source -> `GAME_OVER` at once. No saves, lives or checkpoints; a run in progress is never written to storage. The next run starts on Floor 1 with a new seed and full meters. |
| Cause of death | name of the last damage source: enemy canonical name, `Rune Trap` or `the dark` (`Thunderclap` can never kill, R2). |
| Score | `score = 100 x deepestFloor + 10 x kills + (won ? 500 + torchLeft : 0)` |
| Torch (R7) | Start 300, max 300. Drains 1 per turn, every turn-spending action (waiting included). Refilled only by **Oil Flask** (+80, capped at 300). |
| Torch at 0 | Darkness: FOV radius drops from 7 to **2**, and the player loses **1 HP every 5 turns** spent at 0 Torch (`darkTurns` counter, resets when Torch > 0). Never instantly fatal: from 10 HP it takes 50 turns to die. Log warnings at Torch 100, 50 and 0 (`Your torch gutters.`, `The flame is failing!`, `Darkness swallows you.`). |
| Floor change | Meters, inventory, spells, weapon, statuses and the darkness counter carry over. Shake and effects reset to 0. |

## 6. Player, spells and weapons

### 6.1 Meters (final values)

| Meter | Start | Max | Gains | Losses |
|---|---|---|---|---|
| HP (Vitality) | 10 | 10 (12 with Mend Wounds bonus) | `Mend Wounds` +4 (at full HP: +1 max HP, max 12); `Mending Light` +3 | enemy hits (1-4, section 7), Rune Trap 2, darkness 1 per 5 turns, `Thunderclap` 2 (never below 1) |
| MP (Mana) | 6 | 10 | +2 per landed melee hit; +1 per wait (`Space` / `.`); `Mana Surge` +5 | spell costs (3 / 4 / 5 / 4); Mana Leech -2 per hit (not below 0) |
| Torch | 300 | 300 | `Oil Flask` +80 (cap 300) | 1 per turn (waiting included) |

Gains above max are lost. A wait therefore gives +1 MP and costs 1 Torch, which makes MP-for-Torch a real trade (R7).

### 6.2 Spells

| Slot / key | Spell (canonical) | Tier | MP | Range | Targeting shape | Preview tiles | Effect | How obtained |
|---|---|---|---|---|---|---|---|---|
| 0 / `1` | `Ember Bolt` | MUST (start) | 3 | 6 | line in one of 8 directions; stops at the first enemy or wall | the line up to range 6 or the first wall (yellow tint), the first enemy outlined; tiles past it not tinted | 4 dmg to the first enemy hit, ignores armor, breaks a ward | known at start |
| 1 / `2` | `Shadow Step` | MUST (start) | 4 | 4 (Chebyshev) | single tile: visible, walkable, no creature | every valid tile tinted blue; cursor outlined white (valid) or red (invalid) | teleport there; auto-pickup / traps apply on landing | known at start |
| 2 / `3` | `Frost Ward` | SHOULD | 5 | self | the 8 adjacent tiles | 8 tiles tinted cyan | 3 dmg to each enemy there, ignores armor, breaks wards, stun 2 (Heart Warden: damage only, no stun) | `Frost Ward` tome, guaranteed on Floor 2 |
| 3 / `4` | `Mending Light` | SHOULD | 4 | self | own tile | own tile tinted green | restore 3 HP (cap max HP) | `Mending Light` tome, guaranteed on Floor 3 |

Targeting details
- Ember Bolt: initial direction = toward the nearest visible enemy that lies on one of the 8 lines, else the last move direction (default east). A movement key sets the direction.
- Shadow Step: cursor starts on the valid tile nearest the player (ties: east first); movement keys move it 1 tile, clamped to range 4. Invalid target + `Enter` = no cast, stay in `TARGETING`.
- Frost Ward / Mending Light: movement keys are ignored; `Enter` or the spell key casts.
- Other spell keys are ignored in `TARGETING`. Unknown spell slot: log `You have not learned that spell.` (no turn).
- `state().spells` lists only known spells (`[{slot:0,name:"Ember Bolt",cost:3},{slot:1,name:"Shadow Step",cost:4}]` at start).
- Spell tomes are learned automatically on stepping onto them (no pack slot) and fill their fixed slot.

### 6.3 Weapons

| Weapon (canonical) | Tier | Kept / cut | Damage | Special | Where |
|---|---|---|---|---|---|
| `Chipped Sword` | MUST (start) | kept | 2 | none | equipped at start |
| `Longsword` | SHOULD | kept | 3 | balanced, no special | guaranteed on Floor 2 |
| `Warhammer` | SHOULD | kept | 2 | 30% chance on a landed hit to stun the target 1 action (seeded); next hit on it gets stagger +1 (`CRIT!`) | guaranteed on Floor 3 |
| `Rapier` | COULD | **cut** | (3, 15% crit x2, ignores armor) | not built | - |
| `Bloodthorn Blade` | COULD | **cut** | (2, +1 HP on kill) | not built | - |

- Weapons lie on the floor and are **not** auto-picked. Stepping on one logs `Longsword (3 dmg) here - press G to equip.` `G` equips it (1 turn); the old weapon crumbles (it is not dropped), so the choice between Longsword and Warhammer is final (R5).
- One weapon at a time; the HUD shows its name and damage.

### 6.4 How power grows

| Floor entered | Expected kit (base power, no consumables) | Base power index `P = weapon dmg + spells known` |
|---|---|---|
| 1 | Chipped Sword 2, Ember Bolt, Shadow Step | 4 |
| 2 | same | 4 |
| 3 | + Longsword 3 (or Warhammer 2 + stun), + Frost Ward | 6 |
| 4 | + Mending Light | 7 |
| 5 | same (+1 max HP per Mend Wounds drunk at full HP) | 7 |

Power grows in steps from guaranteed finds; consumables (2-4 per floor) and tactics cover the rest of the gap (R8, section 10).

## 7. Enemies and hazards

Max HP is 10, so the R1 cap is 4 dmg per hit (40%). Every hit in the game is listed in 7.3.

### 7.1 Enemy table

| Enemy (canonical) | Sprite silhouette and color | Glyph | HP | Armor | Damage | AI rule | Tests | Telegraph | First floor | Budget cost |
|---|---|---|---|---|---|---|---|---|---|---|
| `Grave Rat` | low oval body, pointed snout, long thin tail; dusty brown `#9a8470`, red eye dot | `r` | 2 | 0 | 1 | wakes at 6 tiles with LOS; steps toward the player (BFS); attacks if adjacent at the start of its action | melee basics, first strike | adjacent = red `!` above it (it hits on its next action if you stay adjacent) | 1 | 1 |
| `Warded Wisp` | floating teardrop flame with a halo ring; ice blue `#7fe0ff` (ring drawn while warded), pale `#d8f0ff` when unwarded | `w` | 5 | ward | 2 | same chase as the rat (1 tile per action); **takes 0 melee damage until hit by a spell**; once hit by a spell the ward is gone for good | spells | adjacent = red `!`; halo ring = ward up | 2 | 2 |
| `Mana Leech` | fat segmented worm, round sucker mouth; violet `#a060d0` with magenta mouth | `l` | 4 | 0 | 1 + **drains 2 MP** | same chase; each hit deals 1 dmg and removes 2 MP (not below 0) | MP management (spend MP before it bites, or kill it at range) | adjacent = red `!` plus a blue drip mark | 3 | 2 |
| `Gargoyle Sentry` | hunched winged statue on a square plinth; stone grey `#8a8f96`, red eyes `#ff4040` | `G` | 5 | 1 | 3 (stone bolt) | **stationary, never moves**. Lock: if the player is in its row or column within 6 tiles with no wall between, it locks that lane. Fire: on its **next** action it fires along the locked lane: 3 dmg to the first creature in it. Then 1 action cooldown (no lock). | positioning | locked lane tiles tinted red for the whole turn before the shot; red `!` on the statue | 4 | 3 |
| `Heart Warden` | huge armored knight-shape filling the tile, plated shoulders, glowing ember core in the chest; dark bronze `#b07030`, core `#ff7a20` | `W` | 14 | 2 | 4 (slam, 3x3 area) | **stationary on the altar threshold**. If READY and the player is within 2 tiles (Chebyshev, LOS): WINDUP marks the 3x3 square centered on the player's tile. Two Warden actions later the SLAM hits every creature on the marked tiles for 4. Next action: RECOVER (armor 0, stagger). Then READY. Immune to stun and confusion. | everything (spells, positioning, MP, Shadow Step) | 2-turn telegraph: marked tiles orange with `2`, then red with `1`, then slam | 5 | 6 |

Testable rules
- **Grave Rat**: never moves and attacks in the same action; 1 dmg per hit.
- **Warded Wisp**: melee on a warded Wisp deals 0 and gives no MP; after any spell damage (`Ember Bolt`, `Frost Ward`, `Thunderclap`, thrown `Mana Surge`) the ward flag is false and melee deals normal damage.
- **Mana Leech**: each landed Leech hit: `hp -= 1`, `mp = max(0, mp - 2)`.
- **Gargoyle Sentry**: `x, y` never change. A lane locked on enemy action N fires on enemy action N+1 along the same tiles even if the player has left (it can hit other enemies). It cannot fire without a lock shown for one full player turn. Lane = tiles from the statue outward, up to 6 tiles or the first wall. If it is stunned while locked, the lock is cancelled.
- **Heart Warden**: `x, y` never change (it guards the single threshold tile of the altar alcove). Cycle `READY -> WINDUP(2) -> WINDUP(1) -> SLAM -> RECOVER -> READY`. Marked tiles are fixed at windup start; the player always has 2 actions to leave them. During RECOVER its armor counts as 0 and melee gets stagger +1. `Rust` removes its armor permanently.
- Telegraph timers count the enemy's **actions**, not turns (Haste can stretch them; they never shorten).
- Telegraph tints (Gargoyle lanes, Warden marks) are drawn even on tiles outside the player's FOV, and Rune Traps on remembered tiles still show their current color, so darkness never hides a telegraph.

### 7.2 Heart Warden arena (Floor 5)

- The Heartflame altar stands in a 3x3 **alcove** whose only entrance is one wall gap (the **threshold**). The Warden spawns on the threshold and never leaves it, so the altar cannot be reached on foot while it lives.
- The altar is the middle tile of the alcove's far side: 3 tiles from the threshold in a straight line.
- The threshold opens into the core room, which extends at least 4 tiles straight out from the threshold (room to stand at range 3 and bolt, and to Shadow Step in).
- **Bypass with Shadow Step**: from 3 tiles in front of the threshold, the first alcove tile is 4 away and visible (creatures do not block sight). Step in; the Warden winds up on you; walk 2 tiles to the altar (leaving the marked 3x3 before the slam lands on it) and relight on the next action.
- **Destroy**: 14 HP. Example: 3 Ember Bolts from range 3 (12 dmg, 9 MP) + 1 melee hit during RECOVER.
- Relighting the Heartflame: stand on the altar and press `>` / `Enter` -> `VICTORY` (log `The Heartflame roars back to life!`).

### 7.3 Max hit per source (R1, AC-10)

| Source | Max single hit | % of start max HP | Telegraphed 1+ turn ahead on target tiles? |
|---|---|---|---|
| Grave Rat | 1 | 10% | yes (adjacency `!`) |
| Warded Wisp | 2 | 20% | yes (adjacency `!`) |
| Mana Leech | 1 (+2 MP) | 10% | yes (adjacency `!`) |
| Gargoyle Sentry | 3 | 30% | yes (red lane, 1 turn) |
| Heart Warden slam | 4 | 40% | yes (marked 3x3, 2 turns) |
| Rune Trap | 2 | 20% | yes (orange = fires next turn, red = fires this turn) |
| Darkness | 1 per 5 turns | 10% | yes (Torch meter + warnings) |
| Thunderclap (self) | 2, never below 1 HP | 20% | n/a (player's own choice) |

Heavy attacks (3+ dmg) are only the Gargoyle bolt and the Warden slam, and both mark their exact target tiles at least 1 full turn before resolving. `Stoneskin` lowers every hit by 2.

### 7.4 Beatable without damage (D2)

| Threat | How a perfect player takes no damage |
|---|---|
| Grave Rat | Wait until it steps adjacent (it cannot hit that action), then strike first: 2 dmg kills it. |
| Warded Wisp | Ember Bolt it while it approaches (4 dmg, ward broken, 1 HP left), then strike first when it steps adjacent. |
| Mana Leech | Ember Bolt it at range (4 dmg = dead), or Frost Ward when it arrives (3 dmg + stun 2, then a free hit). |
| Gargoyle Sentry | Never end a turn in a red lane; approach on a diagonal (diagonal tiles are never in its row or column) and bolt it or hit it from a diagonal tile, or simply walk around it. |
| Heart Warden | Stay 3+ tiles away and Ember Bolt it; or Shadow Step into the alcove and walk to the altar while the slam is still counting down; leave the marked 3x3 within the 2 given actions. |
| Rune Trap | Never end a turn on a red (active) trap; orange means it fires next turn. |
| Darkness | Keep Torch above 0 with Oil Flasks and keep descending. |

### 7.5 Hazards

| Hazard (canonical) | Tier | Kept / cut | Sprite | Rule | Telegraph | First floor |
|---|---|---|---|---|---|---|
| `Rune Trap` | SHOULD | kept | circle with a 3-stroke rune drawn on the floor; dim purple `#503040` (dormant), orange `#ff9a30` (charging), bright red `#ff3030` (active); glyph `^` | 3-turn cycle `dormant -> charging -> active`, offset 0-2 per trap (seeded). On the active turn, step 3 of the turn order deals **2 dmg** to any creature (player or enemy) on it. Does not block movement. Visible and remembered like terrain. | the trap is drawn in the color of what it will do at the end of the turn you are about to take: dim = safe, orange = fires next turn, red = fires this turn | 3 |
| second hazard | COULD | **cut** | - | - | - | - |

Phase formula: for the turn being resolved (`turn` after the increment), `phase = (turn + offset) mod 3`; `2` = active, `1` = charging, `0` = dormant. Display uses `turn + 1`.

## 8. Items and identification

Two unidentified MUST categories with 8 effects (4 + 4), plus identified pickups. The `Item` column is the canonical name for `levels.json` `itemTable[].type`, `fairness.guaranteedPerFloor[].item` and `debug.give(itemName)`.

### 8.1 Item table

| Category (`state` category) | Item (canonical) | Suggested weight | True effect (drink / read) | Thrown impact (potions) | Good use | Bad side | Niche use (R6) |
|---|---|---|---|---|---|---|---|
| Murky Potion (`potion`) | `Mend Wounds` | 4 | +4 HP (cap max). At full HP: +1 max HP (max 12) and full heal | enemy healed 4 (no damage) | drink at 6 HP or less | thrown, it heals the enemy | drink at full HP for a permanent +1 max HP |
| Murky Potion (`potion`) | `Mana Surge` | 3 | +5 MP (cap 10) | 1 dmg, counts as a spell hit (breaks a ward) | refill before a spell-heavy fight or the Warden | MP above 10 is lost | throw at a Warded Wisp to strip its ward without spending MP |
| Murky Potion (`potion`) | `Haste` | 2 | for the next 6 turns enemies act only on turns 2, 4 and 6 (3 enemy phases skipped); hazards and Torch still run every turn | 1 dmg | get two actions per enemy action: escape, or hit twice | wasted if no enemy is awake; Torch still burns every turn | cross a Gargoyle lane or leave a Warden 3x3 with time to spare |
| Murky Potion (`potion`) | `Confusion` | 2 | Confused 4 turns: your move directions are mirrored (N<->S, E<->W, diagonals both); spells and throws aim normally; no damage | 1 dmg and the enemy is confused 5 actions (flees, never attacks) | none when drunk | you may walk into enemies or traps for 4 turns (wait it out: waiting is never mirrored) | throw at a Mana Leech or the nearest of a rat pack to break contact |
| Unmarked Scroll (`scroll`) | `Clairvoyance` | 2 | the whole floor layout becomes remembered, with stairs / altar, items and traps marked (not enemies) | not throwable | read on arrival and walk straight to the stairs (saves Torch) | wasted on an explored floor | find Oil Flasks when the Torch is low |
| Unmarked Scroll (`scroll`) | `Stoneskin` | 2 | 8 turns: every hit you take deals 2 less HP damage (min 0; a Mana Leech still drains MP) | not throwable | read before the Warden slam or a Gargoyle lane | wasted with no enemy near | stand on an active Rune Trap for 0 dmg; tank a slam for 2 |
| Unmarked Scroll (`scroll`) | `Thunderclap` | 2 | 2 dmg to you (never below 1 HP) and 3 dmg to every enemy on the 8 adjacent tiles (ignores armor, breaks wards) | not throwable | read when 2+ enemies are adjacent | 2 self dmg if read alone | break a ward with 0 MP; finish a recovering Warden |
| Unmarked Scroll (`scroll`) | `Rust` | 2 | your melee damage -1 (min 1) for 15 turns, **and every enemy you can see loses all armor permanently** | not throwable | none alone | weaker melee for 15 turns | read in sight of the Heart Warden (armor 2 -> 0) or a Gargoyle Sentry (1 -> 0) |
| Oil (`oil`, known) | `Oil Flask` | via `resourcePickups` | +80 Torch (cap 300) | not throwable | use at Torch 220 or less (no waste) | takes a pack slot; wasted above 220 | keep one in reserve for Floor 5 |
| Tome (`tome`, known) | `Frost Ward`, `Mending Light` | guaranteed only | learned on step (fills spell slot 3 / 4) | - | - | - | - |
| Weapon (`weapon`, known) | `Longsword`, `Warhammer` | guaranteed only | equipped with `G`, old weapon crumbles | - | see 6.3 | the other weapon is lost | Warhammer stun sets up `CRIT!` hits |

R2 check: no drink or read effect can kill. The only self-damage is `Thunderclap` (2, floored at 1 HP). `Confusion` and `Rust` deal no damage and end by themselves. R4 check: potions = 3 helpful + 1 harmful; scrolls = 2 helpful + 2 risky. R5: Mend Wounds heal-now vs +1 max HP, Oil Flask timing vs pack space, Longsword vs Warhammer is final, Rust's melee cost vs armor strip.

### 8.2 Pack and pickup

- Pack size **6** fixed slots (`slot` 0-5 = keys `1`-`6` in inventory mode). An item keeps its slot until it is used or thrown; new items take the lowest free slot. No stacking.
- Status effects on the player (`Haste`, `Confused`, `Stoneskin`, `Rust`) show in the HUD with turns left.

| Situation | What happens | Turn cost |
|---|---|---|
| Step on potion / scroll / Oil Flask, free slot | picked up automatically as part of the move; log `You pick up an Amber Potion.`, pickup sound | 0 extra (the move is the turn) |
| Step on potion / scroll / Oil Flask, pack full (6/6) | item stays; log `Pack full. G uses it here.` | 0 extra |
| Step on a spell tome | spell learned, tome removed; log `You learn Frost Ward (key 3).` | 0 extra |
| Step on a weapon | item stays; log `Longsword (3 dmg) here - press G to equip.` | 0 extra |
| `G` / `{type:"pickup"}` on a weapon | equip it; the old weapon crumbles (gone) | 1 |
| `G` / `{type:"pickup"}` on a pack item, free slot | pick it up (case: it was left while the pack was full) | 1 |
| `G` / `{type:"pickup"}` on a pack item, pack full | **use it on the spot** (drink / read / refill); identifies like a use | 1 |
| `G` / `{type:"pickup"}` on nothing | log `Nothing here.` | 0 |

Every `pickup` on an item removes that item from the tile, so a bot that keeps pressing pickup on an item tile always makes progress.

### 8.3 Disguise per seed (R3) and clues

- Potion colors: the list `Amber #e0a030, Crimson #d03040, Azure #3080e0, Verdant #40b060, Violet #9050d0, Ashen #a0a0a0` is shuffled with the `names` stream (Fisher-Yates); the first 4 colors go to `Mend Wounds`, `Mana Surge`, `Haste`, `Confusion` in that order. Unknown display name: `Amber Potion`. Sprite: round flask filled with that color.
- Scroll titles: each of the 4 scrolls gets a title of 2 words, each word = 2 syllables drawn from `KEL VOTH ZUN ARA MOR ITH SEP ULK DRA NEM OSH TIR` (names stream; re-roll on a duplicate). Unknown display name: `Scroll 'KELVOTH ZUNARA'`. Sprite: rolled parchment, title shown in the inventory.
- Known display names: `Potion of Mend Wounds`, `Scroll of Rust`, etc. Identification applies to every copy of that type for the rest of the run, with `IDENTIFIED!` floating text, a log line and the identify sound.
- Clues for observant players: (1) frequency: `Mend Wounds` is the most common potion (weight 4); (2) the guaranteed Floor 1 potion lies within 12 tiles of the start and is always `Mend Wounds`; (3) a thrown potion's splash is described without its name (`glows warmly` = Mend Wounds, `crackles with mana` = Mana Surge, `shudders` = Haste, `reels drunkenly` = Confusion); (4) elimination: when 3 of the 4 types in a category are identified, the 4th is identified automatically.

### 8.4 Identification and throw rules

| Action | Identifies the item type? |
|---|---|
| Use (drink / read from the pack, number key or `{type:"use",slot}`) | **yes** |
| `G` with a full pack (use on the spot) | **yes** (it is a use) |
| Throw (`T` or `{type:"throw",slot,dx,dy}`) | **no** (splash text is only a clue) |
| Pick up (automatic or `G` with a free slot) | **no** |
| Step on (item stays on the floor) | **no** |
| Elimination (3 of 4 types in the category known) | **yes**, the last one |

Throw rules
- Only potions are throwable (`throwable: true`); scrolls, Oil Flasks, tomes and weapons are not.
- Flight: tile by tile in one of 8 directions, **max range 6 tiles**. It **stops at the first enemy or wall in its path**: on an enemy it shatters on that enemy (thrown impact, section 8.1); on a wall it shatters on the last open tile; with nothing in the way it shatters on tile 6. A diagonal that would cut a corner counts as a wall.
- Thrown impact damage is exactly the listed value (armor ignored); it is not a melee hit (no MP) and only `Mana Surge` counts as a spell hit.
- A thrown potion is always destroyed (it never lands as a floor item). Throwing costs 1 turn. Flight animation 30 ms per tile (max 180 ms).
- Test hook values: `rules.hasThrow = true`, `rules.throwIdentifies = false`, `rules.throwRange = 6`.

## 9. Procedural generation goals

### 9.1 What every floor contains

- Grid **48 cols x 26 rows, tileSize 20 px** (fixed by the screen layout in section 12; 30 rows would not fit 700 px with HUD and log).
- Rooms (rectangles) joined by 1-tile-wide L-shaped corridors. Every room connects to the previous one (chain), plus 1 or 2 extra links for loops. Corridors join **orthogonally** so every room is reachable with 4-directional steps.
- A **start room**: the player starts on its center tile.
- Exit: Floors 1-4 = stairs (`exit.kind "stairs"`) in the room farthest (BFS steps) from the start. Floor 5 = the core room farthest from the start, with the 3x3 altar alcove, the threshold and the Heart Warden (section 7.2); the altar is `exit.kind "core"`.
- Enemies drawn from `enemyTable` by weight until `enemyBudget` is spent (costs: Grave Rat 1, Warded Wisp 2, Mana Leech 2, Gargoyle Sentry 3, Heart Warden 6 placed by the Floor 5 special rule). All spawn idle.
- `itemCount` unknown items from `itemTable`, `resourcePickups` Oil Flasks, `hazardTable` Rune Traps, and the guaranteed items below.

### 9.2 Fairness guarantees (D1, D2)

| Guarantee | Rule |
|---|---|
| Safe start | no enemy within **6 tiles (Chebyshev distance = max(abs(dx), abs(dy)))** of the player start: every enemy starts at Chebyshev distance >= 6 (`fairness.minSpawnDistanceFromPlayer = 6`). With 8-direction movement the walking distance is never shorter than the Chebyshev distance, so every enemy is at least 6 moves away; Chebyshev >= 6 also implies Manhattan >= 6, so the playtest's Manhattan check still holds. No enemy and no trap in the start room (`maxEnemiesInStartRoom = 0`) |
| Exit reachable | 4-directional flood fill from the start (creatures ignored, walls block) must reach the exit, every item and every Oil Flask; otherwise regenerate with `attempt + 1` (seeded, so the result is still deterministic) |
| Gargoyle placement | inside a room (never a corridor, so a diagonal approach exists); at least 8 tiles from the start and from the Warden threshold |
| Rune Trap placement | inside rooms only (never in a 1-wide corridor, so there is always a way around); never on stairs, altar, threshold or an item; never adjacent to another trap |
| Guaranteed healing (D1) | Floor 1 always has one `Mend Wounds` potion within 12 tiles of the start |
| Guaranteed kit | Floor 2: `Frost Ward` tome + `Longsword`; Floor 3: `Mending Light` tome + `Warhammer` (one each, reachable) |
| Torch supply | at least 1 Oil Flask on every floor |
| Telegraphs | every enemy and hazard follows its readable rule (section 7); nothing hits without a telegraph |

### 9.3 What the Level Designer controls (`levels.json`)

| Field | Meaning | Recommended F1 / F2 / F3 / F4 / F5 |
|---|---|---|
| `grid` | `{cols:48, rows:26, tileSize:20}` | fixed |
| `fairness` | `minSpawnDistanceFromPlayer: 6` (Chebyshev distance, 9.2), `maxEnemiesInStartRoom: 0`, `guaranteedPerFloor`: F1 `Mend Wounds` x1, F2 `Frost Ward` x1 and `Longsword` x1, F3 `Mending Light` x1 and `Warhammer` x1 | fixed |
| `floors[].name` | `Flooded Cellars`, `Ossuary`, `Sunken Chapel`, `Ember Forge`, `Heart Sanctum` | fixed |
| `rooms` | `{min, max, minSize, maxSize}` | 5-6 / 6-7 / 6-8 / 7-8 / 6-7 (sizes 4-9) |
| `enemyBudget` | points (costs in 9.1); never decreases | 4 / 6 / 9 / 12 / 14 |
| `enemyTable` | weights | F1 `Grave Rat` 1; F2 `Grave Rat` 3, `Warded Wisp` 2; F3 `Grave Rat` 2, `Warded Wisp` 2, `Mana Leech` 3; F4 `Grave Rat` 1, `Warded Wisp` 2, `Mana Leech` 2, `Gargoyle Sentry` 2; F5 `Warded Wisp` 2, `Mana Leech` 2, `Gargoyle Sentry` 1 (+ `Heart Warden` via `special`) |
| `itemCount` | unknown items per floor (guaranteed ones are extra) | 2-3 / 3 / 3 / 3-4 / 2-3 |
| `itemTable` | weights from section 8.1; every floor lists at least 1 helpful and 1 risky type (R4) | LD tunes |
| `resourcePickups` | Oil Flasks | 1 / 2 / 2 / 2 / 1 |
| `hazardTable` | `Rune Trap` count | 0 / 0 / 2 / 4 / 3 |
| `lootTable` | spells / weapons (only the guaranteed ones exist; may be empty or list the same names) | - |
| `special` | `none` on F1-F4, `core room with boss` on F5 | fixed |
| `exit` | `stairs` x4, then `core` | fixed |

Torch check (R7): careful play needs about 140-170 turns per floor (about 780 in total); supply = 300 + 8 flasks x 80 = 940, so a careful player never runs dry, while a player who waits for MP or wanders loses the light around Floor 4.

### 9.4 Names for `levels.json` and the test hook

| Kind | Canonical names (exact) |
|---|---|
| Enemies (`enemyTable[].type`, `state().enemies[].type`, `debug.place`) | `Grave Rat`, `Warded Wisp`, `Mana Leech`, `Gargoyle Sentry`, `Heart Warden` |
| Unknown items (`itemTable[].type`, `debug.give`) | `Mend Wounds`, `Mana Surge`, `Haste`, `Confusion`, `Clairvoyance`, `Stoneskin`, `Thunderclap`, `Rust` |
| Resource | `Oil Flask` |
| Loot (`lootTable[].type`, `guaranteedPerFloor`) | `Frost Ward`, `Mending Light`, `Longsword`, `Warhammer` |
| Hazard (`hazardTable[].type`) | `Rune Trap` |

- `debug.give(name)`: pack items (`potion`, `scroll`, `oil`) go to the lowest free slot and return the slot (or `-1` if the pack is full or the name is unknown); a tome is learned and a weapon equipped at once, both returning `-1`. Given items are **not** identified.
- `state().items[].category` / `inventory[].category`: `potion`, `scroll`, `oil`, `tome`, `weapon`. `inventory[].name` is the displayed (disguised) name; `throwable` is true only for potions.
- `GAME_TEST.rules = { hasThrow: true, throwIdentifies: false, throwRange: 6 }`.

## 10. Difficulty curve

Enemy power `EP = enemyBudget` and base player power `P` from 6.4, both normalised to Floor 1 = 100.

| Floor | Name | Teaches | Enemy pool (new in bold) | Hazards | Oil Flasks | EP | P | EP / P | Skilled player's path |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Flooded Cellars | bump melee, first strike, items, Torch | **Grave Rat** x4 | none | 1 | 100 | 100 | 1.00 | rats die to one hit; guaranteed Mend Wounds; worst case about 4 dmg |
| 2 | Ossuary | spells + melee combo | Grave Rat, **Warded Wisp** | none | 2 | 150 | 100 | 1.50 | bolt each Wisp once, finish in melee; pick up Frost Ward + Longsword |
| 3 | Sunken Chapel | MP management | Grave Rat, Warded Wisp, **Mana Leech** | **Rune Trap** x2 | 2 | 225 | 150 | 1.50 | bolt Leeches at range, Frost Ward packs; Mending Light + Warhammer here |
| 4 | Ember Forge | positioning | Rat, Wisp, Leech, **Gargoyle Sentry** | Rune Trap x4 | 2 | 300 | 175 | 1.71 | diagonal approaches, dodge red lanes, use stored items |
| 5 | Heart Sanctum | everything | Wisp, Leech, Gargoyle, **Heart Warden** | Rune Trap x3 | 1 | 350 | 175 | 2.00 | bolt the Warden from range 3, or Shadow Step past it; the Warden is 6 of the 14 points and is optional |

- R8: EP rises every floor (+50, +75, +75, +50) while base power rises in steps (+0, +50, +25, +0), so the EP / P ratio never falls and ends at 2.0. The gap is closed by consumables (about 15 unknown items + 8 Oil Flasks over a run), MP from melee, and telegraph-reading.
- A plausible path always exists: every enemy has a no-damage answer (7.4), the Warden can be bypassed, and the Torch supply exceeds careful play.
- AC-21: Floor 1 has only 4 Grave Rats (HP 2, 1 dmg) against 10 HP, the start kit and a guaranteed Mend Wounds, so a careful new player clears it on the first try.

## 11. Meta progression and restart

### 11.1 Run summary (death and victory screens)

Drawn over the whole canvas on `GAME_OVER` / `VICTORY`:
- Title: `YOU HAVE FALLEN` or `THE HEARTFLAME BURNS AGAIN`.
- Floor reached (number and name), turns, kills, cause of death (death only; e.g. `Slain by a Gargoyle Sentry`, `Claimed by the dark`), seed, score.
- Items identified this run, `NEW BEST` tags for any improved record, achievements earned this run.
- Best stats line (from storage) and `Press R for a new run`.

### 11.2 localStorage

One key, `emberdeep.meta.v1`, holding a JSON object. Read once at page load (invalid JSON -> defaults), written only when a run ends (death, victory or `Shift+R` abandon) and when `M` toggles mute. A run in progress is never saved (G2).

| Field | Type / default | Update rule |
|---|---|---|
| `runs` | number / 0 | +1 per ended run |
| `wins` | number / 0 | +1 per victory |
| `deepestFloor` | number / 0 | max floor reached |
| `bestTurns` | number or null / null | fewest turns in a winning run |
| `totalKills` | number / 0 | += kills of the run |
| `bestScore` | number / 0 | max score |
| `bestSeed` | string / "" | seed of the best-score run |
| `achievements` | string[] / [] | adds `First Light` (win a run), `Wardbreaker` (destroy the Heart Warden), `Shadow Pilgrim` (win with the Warden still alive) |
| `muted` | boolean / false | `M` toggles |

The title screen shows deepest floor, wins, best turns, best score with its seed, and the achievements (D4).

### 11.3 Restart (D3)

- `R` on the death or victory screen, and `Shift+R` at any time during a run, start a new run immediately: new auto seed (never equal to the previous one), Floor 1, HP 10/10, MP 6/10, Torch 300, empty pack, Chipped Sword, the 2 starting spells, statuses, fog and effects cleared, no title screen. Target: under 100 ms, hard limit 1 s.
- Custom seed: type it on the title screen (A-Z, 0-9, max 12) or open `index.html?seed=ABC123`, which prefills the title seed box; `Enter` starts. The same seed always gives the same 5 floors and the same item disguises.

## 12. Juice and feedback

### 12.1 Effects (each has a fixed duration and ends by itself)

`state().fx.active` counts running timed effects; `fx.shake` is the current shake offset in px. Both are exactly 0 at rest and are reset to 0 on floor change and new run. Telegraph tints and targeting previews are static state drawings, not effects (not counted). A new run or floor start spawns no effect.

| Effect | Trigger | Duration (ms) | Blocks input (`ANIMATING`)? | Look |
|---|---|---|---|---|
| Floating numbers / words | damage (`-3`), heal (`+4`), MP (`+2 MP`), `IDENTIFIED!`, `CRIT!`, `WARDED` | 600 | no | rise 16 px and fade; red on the player, white on enemies, green heals, blue MP, gold IDENTIFIED! |
| Hit flash | any creature takes damage | 120 | no | sprite drawn solid white |
| Screen shake | the player takes damage | `min(250, 100 + 50 x dmg)` | no | amplitude `min(6, 2 x dmg)` px, linear decay to exactly 0 |
| Ember Bolt beam | cast | 200 | yes | orange line from the knight to the impact tile |
| Frost Ward ring | cast | 200 | yes | cyan ring expanding over the 8 tiles |
| Mending Light glow | cast | 200 | yes | green pulse on the knight |
| Shadow Step blink | cast | 150 | yes | knight fades out at origin, in at target |
| Thrown potion flight | throw | 30 per tile, max 180 | yes | dot in the potion's color, then a splash ring |
| Gargoyle bolt / Warden slam impact | enemy attack resolves | 150 | no | grey streak along the lane / dust ring over the 3x3 |
| `IDENTIFIED!` message | any identification | 600 (floating) | no | floating text + log line `Amber Potion is Mend Wounds - IDENTIFIED!` + identify sound |
| Floor transition (stairwell fade) | descend | 800 total (400 fade out, floor name card, 400 fade in); cap 1000 | `TRANSITION` state, `Enter` skips | black fade with `Floor 2 - Ossuary` |
| Summary fade-in | death / victory | 300 | no (`R` works at once) | summary panel fades in |
| Message log | every event | persistent | no | last 4 lines, newest at the bottom and brightest |

The longest blocking animation is 200 ms (< 250 ms). The longest non-blocking effect is 600 ms, so `fx` is 0 well within 1.5 s of the last hit.

### 12.2 Audio (SHOULD, Web Audio, synthesized)

| Sound | Trigger | Synthesis | Length (ms) |
|---|---|---|---|
| Sword clash | any landed melee hit | square 440 -> 220 Hz plus a short noise burst | 90 |
| Spell | any spell cast | sine sweep 300 -> 900 Hz | 200 |
| Pickup | item picked up, tome learned, weapon equipped | two triangle blips 660 Hz, 880 Hz | 100 |
| Identify | any identification | arpeggio 523, 659, 784 Hz | 240 |
| Low-HP heartbeat | end of every turn while HP <= 3 (turn-driven: silent while idle) | two sine thumps at 60 Hz | 180 |

The `AudioContext` is created on the first key press (browser autoplay rule). `M` mutes / unmutes (master gain 0 / 0.3) and is stored in `muted`.

### 12.3 Screen layout

All sizes in CSS pixels (the canvas backing store is scaled by `devicePixelRatio` for sharpness; `state().layout` reports CSS pixels).

```
y=0   +----------------------------------------------------------------------------+
      | HUD 1: HP [#####] 10/10  MP [###--] 6/10  TORCH [#####] 300/300  F1 Flooded |
      |        Cellars   Seed K3J9QX2A   Turn 0   Score 0                           |
      | HUD 2: 1 Ember Bolt (3)  2 Shadow Step (4)  3 ---  4 ---   Chipped Sword 2  |
      |        Haste 4  Stoneskin 6                                                |
      | HUD 3: Pack: 1 Amber Potion  2 Scroll 'KELVOTH ZUNARA'  3 Oil Flask  4 - ... |
y=66  +----------------------------------------------------------------------------+
        (2 px gap)
y=68  +----------------------------------------------------------------------------+
      |                                                                            |
      |                MAP: 48 x 26 tiles @ 20 px = 960 x 520                      |
      |        (only tiles, entities, items, telegraphs, previews, effects)        |
      |                                                                            |
y=588 +----------------------------------------------------------------------------+
        (4 px gap)
y=592 +----------------------------------------------------------------------------+
      | LOG 1  (oldest of the last 4)                                              |
      | LOG 2                                                                      |
      | LOG 3                                                                      |
      | LOG 4  (newest, brightest)                                                 |
y=676 +----------------------------------------------------------------------------+
      x=0                                                                    x=960
```

| Region | Rect `{x, y, w, h}` | Contents |
|---|---|---|
| `canvas` | `{0, 0, 960, 676}` | whole game (<= 1000 x 700) |
| `hud` | `{0, 0, 960, 66}` | 3 lines, 13 px monospace, 20 px line height: meters as bars + numbers, floor + name, seed, turn, score; spells 1-4 with costs (unknown = `---`, unaffordable dimmed), weapon, statuses; pack line (highlighted while inventory mode is open), `? help` |
| `map` | `{0, 68, 960, 520}` | the 48 x 26 grid; nothing but entities and effects drawn over it |
| `log` | `{0, 592, 960, 84}` | last 4 messages, 14 px monospace, 20 px line height |

The three rects never overlap and all lie inside the canvas. The inventory never opens over the map (it is HUD line 3). The help overlay, title and summary screens are full-canvas modal screens shown only when not playing a turn.

### 12.4 Visual legend (procedural sprites; ASCII glyph = fallback / help legend)

| Thing | Sprite | Glyph |
|---|---|---|
| Knight (player) | helmet + kite shield, steel `#c8d0d8`, small orange torch flame | `@` |
| Wall / floor | stone blocks `#3a3440` / dark flags `#1c1a22` with a dot | `#` / `.` |
| Stairs | amber steps `#e0a040` | `>` |
| Heartflame altar | stone brazier, grey with a tiny ember (unlit), orange-gold flame (lit) | `*` |
| Fog | unseen = black; remembered = 40% brightness, terrain and items only; visible = full, with enemy intents | - |
| Enemies, potions (`!`), scrolls (`?`), Oil Flask (`&`, squat amber jar `#ffb040`), tomes (`+`), Longsword (`/`), Warhammer (`T`), Rune Trap (`^`) | see sections 7 and 8 | as listed |
| Melee intent | small red triangle with `!` above the enemy | - |
| Gargoyle lane / Warden marks | red tint `rgba(255,60,60,0.35)` / orange then red tint with a `2` / `1` countdown | - |
| Previews | Ember Bolt and throw: yellow line; Shadow Step: blue tiles; Frost Ward: cyan; Mending Light: green | - |

All glyphs are plain ASCII; the source needs no non-ASCII character.

### 12.5 Help overlay (`?`) and title legend

- `?` opens a full-canvas panel; the game is paused (no turn passes); **any key closes it** and does nothing else.
- Contents: the goal in one line (`Descend 5 floors and relight the Heartflame`); the controls table (section 3, condensed); the sprite legend (12.4) with each enemy's one-line rule; telegraph legend (red `!` = hits on its next action if you stay; red lane = Gargoyle fires next turn; orange `2` / red `1` squares = Warden slam countdown; trap colors); meters (`Torch burns 1 per turn; at 0 the dark closes in`; `melee +2 MP, wait +1 MP`); identification rules (use identifies, throw does not).
- The title screen shows a 5-line legend (move, attack by bumping, spells 1-4, `I` items, `>` stairs, `?` help) so a new player starts in under 30 s.

## 13. Principles compliance

### 13.1 Genre rules and principles (all 17 IDs)

| ID | Principle | Design element that satisfies it |
|---|---|---|
| G1 | Procedural generation | 9.1: rooms-and-corridors from `levels.json` per floor with a seeded floor stream; no hand-made maps; flood-fill check + seeded regeneration |
| G2 | Permadeath | 5: HP 0 -> `GAME_OVER`; no saves of a run (11.2 writes only at run end); next run is a new seed on Floor 1 |
| G3 | Turn-based, grid-based | 4.1-4.2: 8-state machine, one action = one turn, world changes only inside a turn; input ignored in `ANIMATING`; 48 x 26 tile grid |
| G4 | Some randomness, skill first | 4.7: randomness only in layout, placement, disguises and the 30% Warhammer stun; all damage fixed; every threat telegraphed |
| G5 | Seeded runs | 4.7 / 11.3: alphanumeric seed in the HUD, typed on the title or `?seed=`; per-floor streams give identical floors |
| D1 | Skill over luck; bias randomness to the player | 9.2: guaranteed Mend Wounds on Floor 1, guaranteed spells and weapons on Floors 2-3, an Oil Flask every floor, frequency clue for Mend Wounds |
| D2 | Every floor beatable without damage | 7.4 per-enemy answers; no enemy starts within 6 tiles (Chebyshev distance >= 6, so at least 6 moves away, 9.2); melee enemies cannot move and hit in one action; heavy attacks mark tiles 1-2 turns ahead |
| D3 | Near-instant restart | 11.3: `R` / `Shift+R` -> new seed, Floor 1, full meters, no title, < 1 s |
| D4 | Sessions feel like progress | 11.1 summary (floor, turns, kills, cause, seed, score); 11.2 localStorage bests + 3 achievements shown on the title |
| R1 | No beheading | 7.3: max hit 4 = 40% of 10 HP; heavy hits telegraphed; Thunderclap floored at 1 HP; darkness 1 HP per 5 turns |
| R2 | No cyanide | 8.1: no use effect can kill; Confusion and Rust deal no damage and expire (4 / 15 turns) |
| R3 | Item masquerade | 8.3: potion colors and scroll titles shuffled per seed by the `names` stream; 4 clues for observant players |
| R4 | Situational ID advantage | 8.1: potions 3 good + 1 bad, scrolls 2 good + 2 risky; using an unknown mid-fight is a real gamble but never fatal |
| R5 | Meaningful item choices | 6.3 / 8.1: Longsword vs Warhammer is final; Mend Wounds heal vs +1 max HP; Oil Flask timing vs pack slot; Rust trade |
| R6 | Two-sided coin | 8.1 niche column: thrown Confusion stops attackers, Rust strips Warden armor, Thunderclap breaks wards, Stoneskin walks over traps, etc. |
| R7 | Reduce grind | 5: Torch 300 drains 1 per turn (waits too), refilled only by Oil Flasks (+80); at 0, FOV 2 and 1 HP per 5 turns; MP from waiting costs Torch |
| R8 | A race you can't win | 10: EP / P ratio 1.00 -> 1.50 -> 1.50 -> 1.71 -> 2.00; gap closed by items and tactics; Warden bypass keeps a path open |

### 13.2 Acceptance criteria owned by the design

| AC | Design element |
|---|---|
| AC-05 | 4.1-4.2: no real-time state changes; one key = one turn; keys ignored in `ANIMATING` (max 200 ms blocking) |
| AC-07 | 4.4 / 6.1: bump melee `max(1, weapon + stagger - armor)`; landed hit +2 MP; wait +1 MP and costs 1 Torch |
| AC-08 | 4.5 / 6.2: `1` / `2` enter `TARGETING` with preview tiles; `Esc` / right-click cancel with no MP and no turn; cast spends exactly 3 / 4 MP and one turn |
| AC-09 | 8.3 disguise per seed; 8.4 identification table (only use, use-on-the-spot and elimination identify); 8.1 good/bad mix; R2 check |
| AC-10 | 7.3: max hit 4 (40%); Gargoyle lane 1 turn and Warden slam 2 turns marked on the target tiles |
| AC-11 | 7.1 testable rules: Wisp 0 melee damage until a spell hits it; Leech -2 MP per hit; Gargoyle never moves, locks a lane, fires next action; Warden 2-turn slam, armor 2 |
| AC-12 | 7.2 / 5: Warden on the alcove threshold; relight on the altar -> `VICTORY` |
| AC-13 | 11.1 / 11.3: death summary; `R` -> new seed, Floor 1, full HP, < 1 s |
| AC-14 | 11.2: `emberdeep.meta.v1` read at load, written at run end |
| AC-15 | 12.3: rects hud `{0,0,960,66}`, map `{0,68,960,520}`, log `{0,592,960,84}`; log shows the last 4 messages |
| AC-16 | 12.1: every effect has a fixed duration (max 600 ms); shake <= 250 ms, decays to exactly 0 |
| AC-17 | 3: controls table with `GAME_TEST.controls` key strings |
| AC-18 | 8.4: thrown potion stops at the first enemy or wall, range 6, `throwIdentifies = false` |
| AC-19 | 5 / 6.1: Torch -1 per turn, +80 only from Oil Flasks, at 0 FOV 2 and 1 HP per 5 turns |
| AC-20 | SHOULD kept: Frost Ward, Mending Light, Longsword, Warhammer, Rune Trap, floating numbers, hit flash, screen shake, floor transition, Web Audio SFX with `M` mute |
| AC-21 | 10: EP rises every floor; Floor 1 = 4 Grave Rats + guaranteed Mend Wounds |

## 14. Out of scope

### 14.1 Scope tiers from the brief (kept / cut)

The studio builds MUST, then SHOULD. No COULD feature is built.

| Tier | Feature | Kept / cut | Milestone |
|---|---|---|---|
| MUST | seeded generation of 5 connected floors (+ flood fill) | kept | M1 |
| MUST | turn loop with the 8-state machine | kept | M1 |
| MUST | FOV (shadowcasting, radius 7) and fog memory | kept | M1 |
| MUST | bump melee | kept | M1 |
| MUST | HP / MP / Torch meters | kept | M1 (HP), M2 (MP, Torch) |
| MUST | 2 starting spells with targeting preview and cancel | kept | M2 |
| MUST | unidentified items: 2 categories, 8 effects (brief asks 6), throw | kept | M2 |
| MUST | 4 enemy types with telegraphs | kept | M3 (Grave Rat in M1 for melee tests) |
| MUST | Floor 5 Heart Warden and relighting the Heartflame | kept | M1 (altar + victory), M3 (Warden) |
| MUST | death and victory summaries, `R` restart | kept | M1 |
| MUST | seed display and custom seed | kept | M1 |
| MUST | localStorage best stats (+ 3 achievements for D4) | kept | M3 |
| MUST | HUD + 4-line log in their own screen regions | kept | M1 |
| MUST | help overlay | kept | M3 |
| MUST | the test hook | kept | M1 (extended in M2) |
| SHOULD | 2 more discoverable spells: Frost Ward, Mending Light | kept | M3 |
| SHOULD | 2 weapons: Longsword, Warhammer | kept | M3 |
| SHOULD | 1 environmental hazard: Rune Trap | kept | M3 |
| SHOULD | floating numbers, hit flash, screen shake, floor transition | kept | M3 |
| SHOULD | Web Audio SFX with mute | kept | M3 |
| COULD | 2 more weapons (Rapier, Bloodthorn Blade) | **cut** | - |
| COULD | a second hazard | **cut** | - |
| COULD | third item category | **cut** | - |
| COULD | particles | **cut** | - |
| COULD | lunge / recoil animation | **cut** | - |
| COULD | low-HP alarm (visual) | **cut** (the SHOULD heartbeat sound is kept) | - |
| COULD | scrollable log | **cut** | - |

### 14.2 Also out of scope

- Mouse play (except right-click cancel), save / load of a run, difficulty settings, shops, gold, XP or levelling, more than one enemy per tile, ranged attacks other than the Gargoyle bolt, music.
- `levels.json` per-floor JSON and exact room layouts (task 02, Level Designer).

### 14.3 JS size estimate (budget about 1,800 lines)

| Module | Lines |
|---|---|
| rng, hash, seeds | 30 |
| map generation, alcove, placement, flood fill, retries | 200 |
| FOV and fog | 60 |
| state machine, input, turn loop | 170 |
| enemy AI (5 types) and telegraphs | 200 |
| melee, 4 spells, targeting | 190 |
| items, identification, pack, throw | 180 |
| Rune Trap, Torch, statuses | 60 |
| render: sprite cache, map, HUD, log, previews | 280 |
| juice: shake, flash, floating text, beams, transition | 80 |
| audio | 50 |
| title, seed input, summaries, help, localStorage | 120 |
| test hook | 80 |
| **Total** | **1,700** |

## 15. Assumptions

1. Where the brief and the role file disagree, the brief wins: screen shake is capped at **250 ms** (role file says 300 ms).
2. "No animation lasts longer than 250 ms" applies to blocking animations (`ANIMATING`). Floating numbers (600 ms, from the brief) are non-blocking overlays; the floor transition (800 ms) is its own `TRANSITION` state and skippable.
3. "Destroyed or bypassed with Shadow Step" is enforced by geometry: the Warden is stationary on the only entrance to the altar alcove, so walking in is impossible while it lives. This also lets the god-mode playtest bot win by bumping the Warden to death.
4. Grid is 48 x 26 (not the schema example's 48 x 30) so HUD + map + log fit in 960 x 676 <= 1000 x 700.
5. Spawn safety uses **Chebyshev distance >= 6** (round 2, QA-04), the metric that matches 8-direction movement: no enemy can start fewer than 6 moves from the player. It is stricter than the playtest's Manhattan >= 6 check, so that check still passes. Ranges, the Warden trigger and enemy sight also use Chebyshev distance.
6. Inventory size is 6; `G` exists as the pickup key because weapons are not auto-picked and a full pack leaves items on the floor; a full-pack `G` uses the item on the spot so repeated pickups always make progress.
7. Oil Flasks are carried in the pack (identified) rather than used on contact, to give a timing choice (R5).
8. Throwing exists (the brief says potions are drunk or thrown and lists `T`); thrown potions always shatter and do not identify.
9. Descending costs 1 turn (Torch -1) but skips the enemy phase.
10. Auto seeds come from `Date.now()` plus a run counter (this is not gameplay randomness; `Math.random` stays forbidden).
11. `Shift+R` abandons the run without a confirmation prompt; an abandoned run updates `runs`, `totalKills` and `deepestFloor`.
12. The low-HP heartbeat is turn-driven (plays at the end of a turn), so nothing sounds or changes while the player is idle.
13. Right-click cancels targeting but is not listed in `GAME_TEST.controls` (it is a mouse button, not a key).
14. Score and achievements are design inventions to satisfy D4 ("best score, simple unlocks"); they add about 20 lines.
15. Enemy budget point costs (Rat 1, Wisp 2, Leech 2, Gargoyle 3, Warden 6) are design constants in the code, not fields of `levels.json`.

## Appendix A. Concepts considered

| # | Concept | Hook | Fun | Clarity | Fit with principles | Buildable in one HTML file | Total |
|---|---|---|---|---|---|---|---|
| A | **Torch and Mana** (chosen) | Torch is the run clock; melee feeds MP, spells spend it; every threat telegraphs on tiles | 5 | 5 | 5 | 4 | **19** |
| B | Ash Pact | spells cost HP instead of MP; healing is scarce; enemies drop blood motes | 4 | 3 | 3 (HP-as-ammo fights R1 and the brief's MP meter) | 4 | 14 |
| C | Tidebound Keep | each floor floods a row every 10 turns, pushing the knight downward; water douses the torch | 4 | 3 | 4 | 2 (flood simulation, extra rendering) | 13 |

Concept A keeps every brief number, gives each meter one clear job (HP = mistakes, MP = tactics, Torch = time) and needs no system beyond the brief's list.

