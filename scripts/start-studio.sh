#!/usr/bin/env bash
# Pixel Herd Studio: name the five agents in an open Herdr workspace.
#
# Before running:
#   1. cd into this repo and run `herdr`.
#   2. Split the tab into 6 panes (ctrl+b then v / -). Run this script in the first
#      pane (a control pane); the five agents go into the other five.
#   3. Run `herdr workspace list` and `herdr pane list` (or check the sidebar) to find
#      the pane IDs, and edit the PANE_* values below if they differ.
#
# Command flags come from Herdr's CLI (`herdr agent --help`). If your Herdr version
# differs, run `herdr agent start --help` and adjust.
set -euo pipefail

PANE_PRODUCER="${PANE_PRODUCER:-w1:p2}"
PANE_DESIGNER="${PANE_DESIGNER:-w1:p3}"
PANE_LEVEL="${PANE_LEVEL:-w1:p4}"
PANE_DEV="${PANE_DEV:-w1:p5}"
PANE_QA="${PANE_QA:-w1:p6}"

# Model and effort (extra high on both by default). Override with env vars, e.g.
#   CODEX_MODEL=gpt-6-luna CODEX_EFFORT=high ./scripts/start-studio.sh
CLAUDE_MODEL="${CLAUDE_MODEL:-opus}"          # newest Opus (Opus 5.5)
CLAUDE_EFFORT="${CLAUDE_EFFORT:-xhigh}"         # low | medium | high | xhigh | max
CODEX_MODEL="${CODEX_MODEL:-gpt-6.2-sol}"     # GPT-6.2 Sol (Codex CLI 0.171.0+)
CODEX_EFFORT="${CODEX_EFFORT:-xhigh}"         # low | medium | high | xhigh | max (per model)
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

command -v node >/dev/null || echo "WARNING: node not found; self-tests and the QA playtest need Node.js 18+."
[ -d "$ROOT/node_modules/playwright" ] || echo "WARNING: run 'npm install && npx playwright install chromium' first, or QA cannot playtest."

start_claude() {  # name pane
  # CLAUDE_CODE_EFFORT_LEVEL outranks every other effort setting.
  herdr pane run "$2" "cd '$ROOT' && export CLAUDE_CODE_EFFORT_LEVEL=$CLAUDE_EFFORT" || true
  herdr agent start "$1" --kind claude --pane "$2" -- --add-dir "$ROOT" --model "$CLAUDE_MODEL" --effort "$CLAUDE_EFFORT"
}
start_codex() {   # name pane
  herdr pane run "$2" "cd '$ROOT'" || true
  herdr agent start "$1" --kind codex --pane "$2" -- --cd "$ROOT" -m "$CODEX_MODEL" -c "model_reasoning_effort=$CODEX_EFFORT"
}

start_claude producer "$PANE_PRODUCER"
start_claude designer "$PANE_DESIGNER"
start_codex  level    "$PANE_LEVEL"
start_codex  dev      "$PANE_DEV"
start_claude qa       "$PANE_QA"

# Give every worker its standing role so it is ready before tasks arrive.
# (The Hard rules in AGENTS.md apply to all of them: ASCII-only files, run your self-tests.)
herdr agent prompt designer "Read AGENTS.md, agents/game-designer.md and docs/roguelike-principles.md. You are the Game Designer. Reply READY and wait for a task."
herdr agent prompt level    "Read AGENTS.md, agents/level-designer.md and docs/roguelike-principles.md. You are the Level Designer. Reply READY and wait for a task."
herdr agent prompt dev      "Read AGENTS.md, agents/developer.md and docs/roguelike-principles.md. You are the Developer. Reply READY and wait for a task."
herdr agent prompt qa       "Read AGENTS.md, agents/qa-tester.md and docs/roguelike-principles.md. You are the QA Tester. Reply READY and wait for a task."
herdr agent prompt producer "Read AGENTS.md, agents/producer.md and docs/roguelike-principles.md. You are the Producer and the only agent I talk to. Reply READY and wait for my request."

echo "Studio is up. Talk only to the 'producer' pane."
