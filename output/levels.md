# Emberdeep floor generation

The 48 x 26 grid at 20 px gives a 960 x 520 map and a 960 x 676 canvas with the HUD and log. Enemy power is the floor's budget divided by Floor 1's budget (4), times 100. Base player power is weapon damage plus spells known on entry, divided by Floor 1's total (4), times 100. The player estimates assume the Longsword is picked up in the Ossuary and kept for Floors 3 to 5, and the guaranteed tomes are learned (design 6.4 and 10, R8).

Torch starts at 300 and carries over. Each turn spent costs 1 Torch, and each Oil Flask grants 80 up to the 300 cap. The estimates below include movement, fights, pickups, using oil and exiting. Use oil at 220 Torch or less to get the full refill, and collect reachable flasks in rooms along the route before tackling the final arena (R7).

## 1. Flooded Cellars

- **Difficulty 1/5.** Learn the first strike by letting a Grave Rat move adjacent, then bumping it with the Chipped Sword. The sword's 2 damage kills a rat in one hit. Four rats deal 1 damage each per hit, and the knight starts at 10 HP with no traps on the floor. Use corridor mouths to fight one at a time and save the guaranteed Mend Wounds for recovery (+4 HP).
- **Enemy power 100 / player power 100 (1.00).** Four points buy four rats. The starting sword, Ember Bolt and Shadow Step cover this floor without an equipment find.
- **Torch (R7).** 140 turns of drain and 1 flask (+80) give `300 - 140 + 80 = 240` on exit.
- **Twist.** An enemy can step next to the knight without spending that action on an attack, giving a new player the opening strike.

## 2. Ossuary

- **Difficulty 2/5.** Line up an Ember Bolt on a Warded Wisp to break its ward and leave it at 1 HP for a melee finish. The hit refunds 2 of the bolt's 3 MP.
- **Enemy power 150 / player power 100 (1.50).** Six points mix rats and wisps at 3:2 weight. The starting kit can strip wards, and Frost Ward and the Longsword are guaranteed finds for deeper floors.
- **Torch (R7).** 150 turns of drain and 2 flasks (+160) give `240 - 150 + 160 = 250` on exit.
- **Twist.** The wisp's visible ward turns the opening strike into a spell-and-melee sequence.

## 3. Sunken Chapel

- **Difficulty 3/5.** Spend MP before a Mana Leech can take 2 on a hit. An Ember Bolt kills it at range, and Frost Ward can stun a group long enough for a melee follow-up.
- **Enemy power 225 / player power 150 (1.50).** Nine points favor leeches over rats and wisps at 3:2:2 weight. The entering Longsword and Frost Ward support safer kills, while the guaranteed Mending Light and Warhammer offer recovery and a weapon choice.
- **Torch (R7).** 160 turns of drain and 2 flasks (+160) give `250 - 160 + 160 = 250` on exit.
- **Twist.** The first two Rune Traps make the timing of a retreat matter when a leech closes in.

## 4. Ember Forge

- **Difficulty 4/5.** Read the Gargoyle Sentry's red lane and approach diagonally or step around it. Positioning and timed consumables help cross a floor with four Rune Traps.
- **Enemy power 300 / player power 175 (1.71).** Twelve points weight each harder enemy at 2 and rats at 1. Mending Light restores 3 HP for 4 MP, which competes with the spells that keep fights short.
- **Torch (R7).** 170 turns of drain and 2 flasks (+160) give `250 - 170 + 160 = 240` on exit.
- **Twist.** A locked stone bolt can hit the first enemy in its lane if the knight steps aside.

## 5. Heart Sanctum

- **Difficulty 5/5.** Read the Warden's two-turn slam and choose an approach. Fire Ember Bolts from three tiles out and punish recovery, or save 4 MP for a Shadow Step into the alcove and walk two tiles to the altar before the marked area resolves. Relight the altar from its tile to win.
- **Enemy power 350 / player power 175 (2.00).** The Heart Warden uses 6 of 14 points. Wisps, leeches and sentries share the other 8, with no rats and three Rune Traps. Base power holds steady, so a player can save mana and consumables for the Warden or keep enough MP for the bypass.
- **Torch (R7).** 160 turns of drain and 1 flask (+80) give `240 - 160 + 80 = 160` at the end of the route.
- **Twist.** The Warden occupies the only entrance, and the visible first alcove tile gives Shadow Step a second route to the Heartflame.

The careful route spends about 780 Torch. Starting oil plus eight flasks provide `300 + 8 x 80 = 940`, leaving 160 in the modeled run with full-value refills. Spending 60 extra turns waiting or wandering on each of the first four floors consumes the whole 240-point reserve shown on entry to Floor 5. At 0 Torch, sight drops from radius 7 to 2 and the knight loses 1 HP every five dark turns. Elapsed time between actions spends zero Torch (G3, R7).

## Fairness

- **Seeded reachability (G1, G5, D2).** Seed room placement and all draws with the run seed, depth and attempt index. Place non-overlapping rectangles with wall space between them, connect successive centers by orthogonal, one-tile-wide L corridors, and add one or two seeded loop links. Use the farthest room by four-directional path length for the stairs or the core arena. After placement, flood-fill from the start in four directions with walls blocking and creatures ignored. Require every room, the exit, all items and every Oil Flask to be reached, and regenerate with the next seeded attempt when any placement or check fails.
- **Quiet start and early kit (D1, D2).** Start at the first room center. Keep enemies and traps out of the start room. Pickups may appear there. Every enemy must spawn at least 6 tiles from the start by Chebyshev distance (`max(abs(dx), abs(dy))`). On Floor 1, place one Mend Wounds within 12 walking steps of the start, including eligible tiles inside the start room. Place one Frost Ward tome and one Longsword on Floor 2, and one Mending Light tome and one Warhammer on Floor 3. These guaranteed placements are in addition to the unknown item draws. The unknown pool on each floor includes both helpful and risky outcomes in both categories (R4).
- **Spawn budgets (R8).** On Floor 5, place exactly one Heart Warden using the arena rule and debit 6 points from the budget before weighted draws. Draw only types that fit the remaining points and leave a remainder that can be filled from that floor's table. All enemies start idle.
- **Sentries and traps (D2).** Place Gargoyle Sentries inside rooms with a usable diagonal approach, at least 8 Manhattan tiles from the start and from the Warden's threshold on Floor 5. Keep them off corridor mouths so they can be walked around. Rune Traps stay inside rooms, off stairs, the altar, the threshold and items (including oil), with no two traps adjacent. Leave room to step off a locked lane and around a trap.
- **Core arena (D2).** Enclose a 3 x 3 alcove with a single opening on the farthest room. Reserve its threshold for the Warden and center the altar on the far wall, three tiles straight past the threshold. Extend the core room floor at least four tiles straight out from the threshold. Keep the approach and alcove route free of other spawns and traps. From three tiles out, the first alcove floor tile is visible at Shadow Step's range of four. The next two tiles lead to the altar and out of the slam area. Preserve the alcove walls when joining rooms and adding loops. The flood fill verifies the terrain path, while the occupied threshold gives the player the fight-or-bypass choice.
