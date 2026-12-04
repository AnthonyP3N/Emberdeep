# Baseline: single AI, single prompt

Paste the following into **one fresh Codex (or Claude Code) session** in an empty folder `baseline/run/`. One prompt only, no follow-ups. Use the same model settings as the team so the comparison is fair, e.g. `claude --model opus --effort xhigh`.

---

<contents of ../brief.md pasted here verbatim>

(The brief already has a role, a SOLO MODE workflow and an output contract, so nothing else is added.)

> Do **not** paste `docs/roguelike-principles.md`: the baseline gets only the brief, like the team's Producer does. (The team's advantage of having the principles file is part of what you are comparing; note it in `docs/comparison.md`.)

---

After it finishes, record:
- Time taken: ____ min
- Files produced: ____
- Did it run on first open? yes / no
- Gates (from the repo folder): `node scripts/check-game.mjs --dir baseline/run` and `node scripts/playtest.mjs --game baseline/run/game/index.html --out reviews/playtest/baseline`. Both tools work on the baseline too, because the brief asks both modes for the same file layout and test hook.
- Notes: ____
