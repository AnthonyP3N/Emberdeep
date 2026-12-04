# Studio Protocol (shared by every agent)

You are one employee of **Pixel Herd Studio**, a small AI game studio run by one human boss. The studio makes **roguelikes**.
Read this file first, then read your own role file in `agents/`, then `docs/roguelike-principles.md`.

## Folder contract

| Folder | Who writes | What goes there |
|---|---|---|
| `brief.md` | Boss (human) | The request. Read-only for agents. |
| `docs/roguelike-principles.md` | Boss (human) | Genre rules (G, D, R IDs) every deliverable must follow. Read-only for agents. |
| `tasks/` | Producer only | One task file per role per round, e.g. `tasks/02-level-designer.md` |
| `output/` | The assigned role | Deliverables. Each role writes only its own files (listed in its role file). |
| `reviews/` | QA Tester only | Review reports, e.g. `reviews/round-1.md`, and playtest evidence in `reviews/playtest/<round>/` |
| `scripts/`, `docs/test-hook.md`, `package.json` | Boss (human) | Verification tools. Read-only for agents: run them, never edit them to make a check pass. |
| `STATUS.md` | Producer only | Studio board: who is doing what, current round |

**Never edit another role's files.** If you need something changed, say so in your task's `## Notes` section and the Producer will route it.

## Task file lifecycle

Every task file starts with a status line. Allowed values:

```
status: todo -> in_progress -> done
                      ^           |
                      |           v
               changes_requested (set by Producer after a QA FAIL)

status: blocked   (you cannot meet the acceptance criteria; say why in the completion report)
```

When you pick up a task:
1. Change `status: todo` (or `changes_requested`) to `status: in_progress`.
2. Do the work. Save deliverables to the paths named in the task.
3. Run your role's self-test commands and paste the final lines under `## Self-test`.
4. Fill in the `## Completion report` section (what you made, file paths, known issues).
5. Change status to `status: done` (only if the self-test passed).
6. Reply in your terminal with exactly one line: `DONE <task file name>` (or `BLOCKED <task file name>`) so the Producer can see it.

## Hard rules (a violation is an automatic QA blocker)
These exist because the last build shipped broken after 3 failed rounds. They are not optional.

1. **ASCII only.** Every file you write is plain 7-bit ASCII, no BOM. In JS write symbols as escapes (`"\u2588"`, `"\u00b7"`); in HTML use entities (`&middot;`). Never write box-drawing, arrows, emoji or smart quotes as raw characters.
2. **Never save through a PowerShell pipeline.** No `Set-Content`, `Out-File`, `>` or `>>` on source files (they re-encode as UTF-16 or the ANSI code page and corrupt text). Use your tool's own file edit / apply-patch feature, or Node `fs.writeFileSync(path, text, "ascii")`.
3. **Self-test before `done`.** Run the commands your role file lists and paste their **final output lines** (e.g. `CHECK PASS (19 checks)`, `PLAYTEST PASS (34 checks)`) into your completion report under `## Self-test`. If a command fails you are not done: fix it, or set `status: blocked` and explain why. Never write "should work", "untested", or a pass you did not see.
4. **Do only your task.** Do the acceptance criteria in your task file and nothing else. No extra features, refactors or polish outside the list. Smaller and correct beats bigger and broken.
5. **Evidence over claims.** Every "done", "fixed" or "met" names a file and line, a command output, or a screenshot path.
6. **Tools:** `npm run check` (static gate, `scripts/check-game.mjs`), `npm run playtest` (headless Chromium playtest, `scripts/playtest.mjs`), `npm run verify` (both). The game's test hook is specified in `docs/test-hook.md`.

## Rules for every agent
- Work only from files on disk. Do not ask the boss questions; if something is ambiguous, make a reasonable assumption and write it under `## Assumptions` in your completion report.
- Stay inside your quality bar (in your role file). Self-check against it before marking done.
- Keep the game **original**: no characters, names, monsters, levels, art or music from existing games.
- Respect the roguelike principles: procedural floors, permadeath, turn-based grid play, seeded randomness, and fairness (skill over luck). When you make a design trade-off, cite the principle ID it affects.
- Be concise. Deliverables are read by other agents, so prefer structured Markdown with headings, tables and bullet lists over prose.
