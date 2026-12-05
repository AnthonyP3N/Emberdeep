# Pixel Herd Studio: a one-person AI game studio

Agents Live Website: https://anthonyp3n.github.io/Emberdeep/output/game/

One Prompt Website: https://anthonyp3n.github.io/emberdeep-oneprompt/game/index.html

CS4680 Assignment 5. I am the boss. A team of five AI agents, running in separate [Herdr](https://herdr.dev) panes with **Claude Code** and **Codex**, designs, builds and tests a small browser **tactical roguelike** with melee and spells: procedurally generated decks, permadeath, turn-based grid play, HP / MP / Torch meters and use-to-identify items. I only talk to the Producer.

The request is [brief.md](brief.md) (v2, "Emberdeep": a knight descends a cursed keep to relight the Heartflame). It is written to work in two modes: in **TEAM MODE** the Producer routes its sections to roles (`<team_routing>`) and QA scores the `AC-01` to `AC-21` acceptance criteria; in **SOLO MODE** the same text is the single-prompt baseline, with its own step-by-step workflow and self-verification. Both modes produce the same files and test hook, so the same check and playtest score both. The original brief is archived in `docs/archive/`.

## The team

| Agent | Role file | Tool | Job | Writes |
|---|---|---|---|---|
| `producer` | [agents/producer.md](agents/producer.md) | Claude Code | Coordinator. Breaks the brief into tasks, dispatches, runs the review loop | `tasks/`, `STATUS.md`, `output/RELEASE_NOTES.md` |
| `designer` | [agents/game-designer.md](agents/game-designer.md) | Claude Code | Core loop, turn/combat rules, enemies, items and identification, principles compliance | `output/game-design.md` |
| `level` | [agents/level-designer.md](agents/level-designer.md) | Codex | Procedural generation rules for 5 floors (spawn tables, budgets, fairness) as JSON | `output/levels.json`, `output/levels.md` |
| `dev` | [agents/developer.md](agents/developer.md) | Codex | Single-file HTML5 canvas roguelike: seeded mapgen, turn loop, FOV, items, meta progress | `output/game/` |
| `qa` | [agents/qa-tester.md](agents/qa-tester.md) | Claude Code | **Reviewer.** Runs the static check and headless playtest, plays the game through Playwright, principles checklist, rubric score, PASS/FAIL, issues with owners | `reviews/round-N.md`, `reviews/playtest/` |

**Models.** Claude Code agents run `--model opus --effort xhigh` (Opus 5.5, extra high effort). Codex agents run `-m gpt-6.2-sol -c model_reasoning_effort=xhigh` (GPT-6.2 Sol, extra high). Max effort is available with `-ClaudeEffort max` but uses your 5-hour allowance much faster. Both are parameters of the start scripts.

Shared rules for every agent are in [AGENTS.md](AGENTS.md), including the **Hard rules**: ASCII-only files, no PowerShell redirects on source, a pasted self-test before any task is `done`, and only the task's scope. Genre rules are in [docs/roguelike-principles.md](docs/roguelike-principles.md): core requirements (G1 to G5), Daniel Doan's four principles for a compelling roguelike (D1 to D4), and the eight rules of roguelike design from Game Developer (R1 to R8). Every role cites these IDs and QA checks each one.

## Workflow

```
Boss ──brief.md──▶ Producer ──tasks/01..04──▶ Designer ─▶ Level Designer ─▶ Developer ─▶ QA
                       ▲                                                                 │
                       └──────── reviews/round-N.md (FAIL → changes_requested) ◀──────────┘
```

1. **Task handoff.** The Producer writes `tasks/NN-<role>.md` (goal, inputs, output paths, acceptance criteria, out-of-scope list, self-test commands, `status: todo`) and dispatches each agent with `herdr agent prompt <name> "... do tasks/NN-<role>.md" --wait`. The Developer works in three small milestones (M1 core, M2 items, M3 content), with a QA gate after M1.
2. Agents read their inputs **from disk**, write deliverables to `output/`, run their self-test (`npm run check`, `npm run playtest`), paste the final lines into the completion report and set `status: done`. Nothing is copied between agents by hand.
3. **Gates.** After every Level and Developer task the Producer runs `npm run check` / `npm run playtest` itself and does not move on until they pass.
4. **Review loop.** QA runs both gates, plays the game through Playwright (screenshots it reads), and writes `reviews/round-N.md` with a rubric score and a PASS/FAIL/BLOCKED verdict. On FAIL the Producer sets the owners' tasks to `changes_requested`, lists the issue IDs to fix, and re-dispatches them and then QA. Up to 5 rounds.
5. **No ship on fail.** Only a review PASS plus `PLAYTEST PASS` ships (`output/RELEASE_NOTES.md`). Otherwise the notes say `NOT SHIPPED` with the open issues and the Producer asks the boss what to do.

## Verification tools

| Command | What it checks |
|---|---|
| `npm run check` | `scripts/check-game.mjs`: every game file is pure ASCII with no BOM, inline JS parses, no `Math.random`, no network calls, `levels.js` matches `levels.json`, 5 floors ending in the core, all names exist in the design |
| `npm run check:levels` | the same, `levels.json` only |
| `npm run playtest` | `scripts/playtest.mjs`: opens the game in headless Chromium, checks spell targeting, `Esc` cancel and MP costs, through the `window.GAME_TEST` hook ([docs/test-hook.md](docs/test-hook.md)); same seed = same floors, 150 floors connected, no spawns near the player, nothing moves while idle, log/HUD do not cover the map, a bot wins all 5 floors, a real-rules bot plays until it dies, shake stops after a hit, `R` restarts in under 1 s, a throw stops at the first enemy, throwing does not identify unless designed, every key works, zero console errors. Saves screenshots and `report.json` |

These checks were tested against a mock game with each of the last build's bugs planted (corrupted characters, endless shake, log over the map, throws passing enemies, free identification on throw): every one is caught.

## Prompt engineering techniques used

| Technique | Where |
|---|---|
| Role and persona prompting | `<role>` in `brief.md`; Persona section in every `agents/*.md` |
| XML-tagged sections, one concern per tag | `brief.md` (`<objective>`, `<technical_contract>`, `<acceptance_criteria>`, ...) |
| Mode switch / conditional instructions (same prompt, team or solo) | `<how_to_use_this_brief>`, `<solo_workflow>`, `<team_routing>` in `brief.md` |
| Explicit priority tiers and a length budget (MUST / SHOULD / COULD) | `<scope_priorities>` in `brief.md` |
| Concrete default numbers to remove guesswork | meter, spell and enemy tables in `brief.md` |
| Structured inputs and outputs (fixed headings, JSON schema, table formats) | `game-design.md` headings, `levels.json` schema, QA report format |
| Explicit quality bar and self-check checklists | "Quality bar" in every role file |
| Rubric-based evaluation (LLM as judge) with a hard verdict rule | `agents/qa-tester.md` |
| Grounding in a shared domain reference with rule IDs (retrieval-style context) | `docs/roguelike-principles.md`, cited by every role |
| Decomposition / step-by-step planning | Producer workflow, Developer plan comment |
| Generate several options, then self-select | Game Designer scores 3 concepts before choosing |
| Constraints and negative instructions (scope, no assets, originality, "never edit others' files") | `AGENTS.md`, role files |
| Few-shot style templates | `tasks/TEMPLATE.md`, `levels.json` example |
| Iterative refinement with targeted feedback (issue IDs routed to owners) | Review loop |
| Tool-verified self-checks and executable acceptance tests (no claim without output) | `AGENTS.md` hard rules, `scripts/check-game.mjs`, `scripts/playtest.mjs` |
| Incremental milestones with an early gate | Producer task plan (dev M1/M2/M3, QA gate after M1) |
| Regression checklist from past failures | QA verdict rules |

## How to run it

**Requirements:** Herdr, Claude Code (`claude`), Codex (`codex`), Node.js 18+, and a browser. Once per machine, in the repo folder:

```
npm install
npx playwright install chromium
```

Update the CLIs first so the model and effort flags exist: `npm install -g @anthropic-ai/claude-code@latest` (or `claude update`) and `npm install -g @openai/codex@latest` (GPT-6.2 Sol needs Codex CLI 0.171.0 or newer; check with `codex --version`).

You need **6 panes** in one Herdr workspace: one "control" pane where you run the start script, and five agent panes (producer, designer, level, dev, qa).

### Windows (PowerShell, native Herdr)

```powershell
cd C:\path\to\a5-game-studio
herdr integration install claude
herdr integration install codex

# Option A (recommended): the script creates the 5 agent panes, reads their IDs, and starts the agents
powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1 -Split

# Resume: panes already exist (e.g. after fixing a startup prompt). Defaults match the -Split layout.
powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1
# Agents already running in their panes: only send the role prompts
powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1 -SkipStart
# Custom pane IDs (see `herdr pane list`)
powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1 -Producer w1:p2 -Dev w1:p3 -Designer w1:p4 -Level w1:p5 -QA w1:p6
# Different models or effort (defaults: opus / xhigh, gpt-6.2-sol / xhigh)
powershell -ExecutionPolicy Bypass -File .\scripts\start-studio.ps1 -Split -CodexModel gpt-6-luna -CodexEffort high
```

- **Check the settings took:** in a Claude pane type `/effort status` (should say xhigh) and `/status` (model Opus 5.5); in a Codex pane type `/status`. If Codex says the model is unavailable on your plan, rerun with `-CodexModel` set to one `/model` lists.
- **Fewer permission prompts:** Claude agents will ask before running `node`, `npm run ...` and `herdr ...`. Answer "Yes, and don't ask again" once per agent, or add those commands to `permissions.allow` in `.claude/settings.local.json` yourself.

- **Splitting panes by hand:** press the prefix key (`ctrl+b` by default; some versions use `ctrl+s`), let go, then press `v` to split right or `-` to split down. Press the prefix then `?` to see your actual bindings. From the CLI: `herdr pane split --direction right` (or `down`) splits the focused pane. Don't use `--current` in the Herdr desktop app: it needs `HERDR_PANE_ID`, which that app's PowerShell pane doesn't set.
- **First-run prompts:** the first time Claude Code or Codex opens in this folder, it may ask you to trust the folder or sign in. Herdr reports that as `agent_not_ready ... blocked during startup`. The script pauses: click each pane, use the **arrow keys** to highlight "Yes, I trust this folder" and press **Enter** (don't type the words), then press Enter in the control pane.
- **Panes open in your home folder:** Herdr desktop panes start in `C:\Users\<you>`. The script creates panes with `--cwd <repo>` and also runs `Set-Location <repo>` in each pane before starting its agent, so agents always start in the project folder.
- **Clean restart with existing panes:** in each agent pane press Esc, then Ctrl+C twice (or `/exit`) until you see `PS>`. Then run the script without `-Split`.
- **Checking pane IDs:** run `herdr pane list` in the control pane. IDs look like `w1:p2`. Pass them to `-Producer`, `-Designer`, `-Level`, `-Dev`, `-QA`.
- **"Running scripts is disabled":** use the `powershell -ExecutionPolicy Bypass -File ...` form above, or run `Set-ExecutionPolicy -Scope Process Bypass` once in that window.

### macOS / Linux

```bash
cd a5-game-studio
herdr integration install claude
herdr integration install codex
herdr                                # opens a workspace in this folder
# split into 6 panes: prefix then v (right) or - (down); run the script in the first pane
./scripts/start-studio.sh            # names the agents and loads their roles
```

If your pane IDs differ, set them first, e.g. `PANE_DEV=w1:p5 ./scripts/start-studio.sh`.

### Fallback: start agents by hand
If `herdr agent start` fails on your version, run `claude` in the producer, designer and qa panes and `codex` in the level and dev panes, then paste each agent's "Read AGENTS.md and agents/<role>.md ..." line from the script. Check the Agents sidebar (or `herdr agent --help` for a list command) for the names Herdr gave them, and tell the Producer those names so it can still dispatch with `herdr agent prompt`.

Then, in the **producer** pane only, type:

> Here is my request: read `brief.md` and run the studio workflow from `agents/producer.md`.

When it finishes, open `output/game/index.html` in a browser. Add `?seed=1234` to the URL to replay a specific run. You can re-run the gates yourself at any time with `npm run verify`.

### Rerunning after a previous attempt
Move the old run out of the way first so agents do not build on it: move `tasks/0*.md`, `reviews/round-*.md`, `reviews/m1.md`, `reviews/playtest/` and everything in `output/` (except `.gitkeep`) into an `archive/run-1/` folder, and reset `STATUS.md` to its empty table. Then start the studio as above.

## Baseline comparison

`baseline/prompt.md` gives the exact same brief to one AI in one prompt. Results are compared in [docs/comparison.md](docs/comparison.md) using the same QA rubric.

## Repo layout

```
AGENTS.md            shared protocol
brief.md             the boss's request
STATUS.md            studio board (Producer)
agents/              one instruction file per role
tasks/               task files (Producer creates, agents update status)
output/              deliverables: design, generation rules (levels.json), game/
reviews/             QA reports per round
baseline/            single-prompt baseline and its output
docs/                roguelike principles, comparison write-up, demo video script
scripts/             Herdr startup scripts (start-studio.ps1, start-studio.sh) and the verification tools (check-game.mjs, playtest.mjs)
package.json         npm scripts: check, check:levels, playtest, verify
```

## Submission
- Repo: <GitHub URL>
- Demo video: <YouTube URL>
