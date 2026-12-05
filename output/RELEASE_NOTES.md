# Emberdeep - Release Notes

**Status: SHIPPED** (QA round 3 `Verdict: PASS`, 29/30, no open issues; latest playtest `PLAYTEST PASS (39 checks)`)

A lone knight descends 5 floors of a cursed keep to relight the dying Heartflame. Turn-based, seeded, permadeath roguelike in one HTML file.

## How to play
- Open `output/game/index.html` by double-click (no server, no install, no network).
- Replay a seed: type it on the title screen, or open `index.html?seed=ABC123`.
- Controls: on the title screen and `?` in game (full table in `output/game-design.md` section 3).

## Final gates
| Gate | Result | Source |
|---|---|---|
| `npm run check` | `CHECK PASS (20 checks)` (inline script 2277 lines) | `reviews/round-3.md`, Producer gate `reviews/playtest/gate-06-r2/` |
| `npm run playtest` | `PLAYTEST PASS (39 checks)` | `reviews/playtest/round-3/report.json` |
| QA real-keys play | `PLAY PASS (170 checks)` | `reviews/playtest/round-3/play-output.txt` |
| QA review | `Verdict: PASS`, total 29/30 (brief 5, principles 5, design 5, correctness 5, floors 4, feel 5) | `reviews/round-3.md` |

## Review history
| Round | Verdict | Score | Issues |
|---|---|---|---|
| M1 gate | PASS | n/a | none (3 notes for later, routed to M2/M3) |
| 1 | FAIL | 25/30 | QA-01 major (dev); QA-02, QA-05, QA-06 minor (dev); QA-03 minor (level); QA-04 minor (designer) |
| 2 | PASS | 29/30 | QA-01 to QA-06 all confirmed fixed by play/sweep; QA-07 minor (designer) open |
| 3 (quick) | PASS | 29/30 | QA-07 confirmed fixed (design 4.1 + real-keys Shift+R); no new issues; build unchanged since round 2 |

## Scope delivered
| Tier | Status |
|---|---|
| MUST | All built and verified (AC-01 to AC-19 PASS in `reviews/round-3.md`) |
| SHOULD | All built (AC-20 PASS): Frost Ward, Mending Light, Longsword, Warhammer, Rune Trap, floating numbers, hit flash, screen shake, floor transition, Web Audio SFX with mute |
| COULD | Cut by design (`output/game-design.md` section 14): Rapier, Bloodthorn Blade, second hazard, third item category, particles, lunge/recoil, low-HP alarm, scrollable log |

## Known issues
| ID | Severity | Owner | Problem |
|---|---|---|---|
| - | note | dev | Inline script is 2277 lines: under the 2400-line gate, above the brief's "about 1,800" budget. |
| - | note | qa | QA did not play a full unassisted 5-floor run (floor walks used god mode); "Floors" scored 4/5 for that reason. |

## Deliverables
- Game: `output/game/index.html`, `output/game/levels.js`, `output/game/DEV_NOTES.md`
- Design: `output/game-design.md`
- Levels: `output/levels.json`, `output/levels.md`
- Reviews: `reviews/m1.md`, `reviews/round-1.md`, `reviews/round-2.md`, `reviews/round-3.md`, evidence in `reviews/playtest/`
- Board: `STATUS.md`
