# Roguelike design principles (studio reference)

Every agent that designs, builds or reviews the game uses this file. QA checks each rule by its ID.
Sources:
- Daniel Doan, "Gamedev Protips: How to Design a Truly Compelling Roguelike Game" (Medium)
- "Analysis: The Eight Rules of Roguelike Design" (Game Developer)

## Core genre requirements (non-negotiable)
| ID | Requirement | What it means for our game |
|---|---|---|
| G1 | Procedural generation | Every run builds new floors (rooms, corridors, enemy and item placement) from a seeded RNG. No hand-placed maps. |
| G2 | Permadeath | Death ends the run. No saves, no lives, no checkpoints. The next run starts from floor 1. |
| G3 | Turn-based, grid-based | The world moves only when the player acts. One keypress = one turn. Everything lives on a tile grid. |
| G4 | Some randomness, skill first | Randomness creates variety; outcomes are decided by player decisions. |
| G5 | Seeded runs | The seed is shown on screen. The same seed produces the same floors, so bugs and good runs can be replayed. |

## Doan's four principles (compelling roguelike)
| ID | Principle | Design consequence |
|---|---|---|
| D1 | Run quality depends on skill, not luck | When randomness is unavoidable, bias it toward the player (e.g. guarantee a healing item on early floors). |
| D2 | Every floor is beatable without taking damage | A perfect player can always avoid or out-think every hit: enemies are telegraphed, never spawn adjacent, and follow readable rules. Keep HP small (about 5 to 10) so each hit matters. |
| D3 | Near-instant restart | After death or victory, one key (`R`) starts a new run in under 1 second. No menus in the way. |
| D4 | Sessions feel like progress | Show a run summary (floor reached, kills, cause of death, seed) and keep a local best (localStorage): deepest floor, best score, and simple unlocks or achievements. |

## The eight rules of roguelike design
| ID | Rule | Design consequence |
|---|---|---|
| R1 | No beheading | No single enemy attack, trap or effect can kill or cripple the player from reasonable health. Dangerous effects are delayed or telegraphed so the player can react. |
| R2 | No cyanide | Using an unidentified item is never instantly fatal. Bad items have counterplay (wait it out, cure, throw away). |
| R3 | Item masquerade | Items of a category (e.g. potions or data chips) are unidentified at run start and look alike (random color/label per run). Leave small clues for observant players. |
| R4 | Situational ID advantage | Each unknown category mixes helpful and harmful effects so using an unknown item is a real decision, especially mid-fight. |
| R5 | Meaningful item choices | Known items still involve trade-offs (e.g. permanent upgrade now vs. save it; heavy armor vs. speed). |
| R6 | Two-sided coin | No item is useless with full knowledge: every "bad" item has a niche use (throw at enemies, escape, counter a specific enemy). |
| R7 | Reduce grind | A limited resource drains over time (energy, oxygen, battery), so the player cannot farm forever. It is refilled only by items found while progressing. |
| R8 | A race you can't win | Enemy strength rises slightly faster than the player's base power, so the player must use items and tactics to survive deeper floors. A good player must always have a plausible path. |

## Scope guard for a class prototype
- 5 floors deep (floor 5 has the exit or boss), runs of about 5 to 15 minutes.
- 4 enemy types plus the Core Guardian, 2 to 4 spells, 6 to 8 item effects in 2 or 3 unidentified categories, 0 to 4 weapons (the brief's MUST / SHOULD / COULD tiers decide).
- `game/index.html` + `game/levels.js`, procedural canvas sprites, no libraries, no assets, about 1,800 lines of JS.
