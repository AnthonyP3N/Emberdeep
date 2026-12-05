# Emberdeep

Open `index.html` directly in a browser and press Enter to start. The game runs
from disk with no server or runtime dependencies.

## Controls

| Keys | Action |
|---|---|
| Arrows, WASD, HJKL | Move or bump-attack in the four cardinal directions |
| Y, U, B, N | Move or bump-attack northwest, northeast, southwest, southeast |
| Space or . | Wait and regain 1 MP |
| 1-4 | Aim Ember Bolt, Shadow Step, Frost Ward or Mending Light |
| Movement keys while aiming | Aim along a line or move the Shadow Step cursor |
| Enter or the same spell key | Cast the aimed spell |
| Esc or right-click | Cancel aim, the pack or the throw prompt |
| I or E | Open or close the pack |
| 1-6 with the pack open | Drink a potion, read a scroll or refill the Torch |
| T, then 1-6 | Select a potion to throw. Aim and press Enter or T |
| G | Pick up the item at your feet or use it on the spot if the pack is full |
| Enter or > | Descend on stairs or relight the Heartflame on the altar |
| Enter | Skip a floor transition |
| ? | Open the field guide. Any key closes it |
| M | Toggle synthesized sound. Use Shift+M on the title screen |
| Shift+R | Start a fresh run during play |
| R | Start a fresh run after death or victory |

The red mark on an adjacent melee enemy warns that it can attack on its next
action. Bump melee earns 2 MP when it lands. Use spell damage to break a
Warded Wisp's shield. Step off a Gargoyle's locked lane and out of the
Warden's marked area before the attack. You can Shadow Step past the Warden
from the core room or defeat it and walk into the alcove.

Every turn uses one Torch point. At zero, sight shrinks to two tiles and the
dark deals one damage every five turns. Oil Flasks refill up to 80 points.

The six-slot pack picks up items when you step on them and space is available.
Using a potion or scroll identifies its type for the run. The fourth type in a
category is identified once the other three are known. Thrown potions shatter
at the first obstacle, first enemy or end of their six-tile range. The splash
description is a clue to the potion's effect.

## Replay a seed

Type an alphanumeric seed on the title screen, then press Enter. Your first
character replaces the suggested seed. Backspace edits the field. To prefill a
seed, open `index.html?seed=ABC123` and press Enter. Typed and URL seeds are
displayed in uppercase. The same seed replays the floors and item disguises.

## Files

- `index.html` contains canvas rendering, input, seeded floors, enemy turns,
  spells, items, generated audio, local records and the `window.GAME_TEST` interface.
- `levels.js` wraps the studio's `output/levels.json` as `window.LEVELS` for
  local browser loading.

Local records keep wins, depth, turns, kills, best score and seed, achievements,
and the mute setting when the browser allows storage. A run in progress is
never saved.

## Scope

- MUST includes the five seeded floors, four regular enemies and the Heart
  Warden, both starting spells, unidentified potions and scrolls, throwing,
  permadeath, the field guide and local records.
- SHOULD includes Frost Ward and Mending Light tomes, Longsword and Warhammer,
  Rune Traps, timed visual feedback and synthesized audio with mute.
- COULD features are outside the shipped scope.
