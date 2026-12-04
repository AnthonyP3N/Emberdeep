# Team vs. Single AI: Comparison

Same request: `brief.md`. Team output: `output/`. Baseline output: `baseline/run/`.

## Scores (use the QA rubric from `agents/qa-tester.md`, 1 to 5, total /30)

> Run the same gates on both: `node scripts/check-game.mjs --dir baseline/run` and `node scripts/playtest.mjs --game baseline/run/game/index.html --out reviews/playtest/baseline`. The brief asks both modes for the same files and test hook, so the numbers are directly comparable. Also compare the `AC-01` to `AC-21` tables (`baseline/run/VERIFY.md` vs. the last `reviews/round-N.md`).
> Score both builds with the same rubric. For fairness you can ask the `qa` agent to review `baseline/run/` as well and save it to `reviews/baseline.md`.

| Criterion | Single AI | Team | Notes |
|---|---|---|---|
| Matches brief | | | |
| Roguelike principles (G/D/R checklist) | | | |
| Matches design / internal consistency | | | |
| Correctness (bugs, runs first time) | | | |
| Floor quality (5 procedural floors, fair ramp) | | | |
| Game feel (feedback, UI) | | | |
| **Total /30** | | | |

## Process metrics
| Metric | Single AI | Team |
|---|---|---|
| Wall-clock time | | |
| Number of files | | |
| Design doc present? | | |
| Principle IDs met (of 17) | | |
| Same seed = same floors? | | |
| Bugs found by QA | n/a | round 1: __, round 2: __ |
| Review rounds | 0 | |

## What the team did better
- e.g. QA caught __ before I ever saw the game
- e.g. generation parameters are separate and structured, so floors are actually different and the ramp is tuned
- e.g. QA's principles checklist caught __ (e.g. an unknown item that could kill instantly, R2)
- e.g. design doc gave concrete numbers, so the code matches the plan

## What the team did worse
- e.g. took ~__x longer and used more tokens
- e.g. handoff overhead: the Producer had to wait for each step
- e.g. a mismatch between __ and __ slipped through

## Conclusion
<2 to 3 sentences: when is a multi-agent team worth it, and when is one prompt enough?>
