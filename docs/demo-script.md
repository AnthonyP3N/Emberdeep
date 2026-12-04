# Demo video script (target 1:45)

Record your screen with Herdr full-screen. Speed up waiting parts (2x to 8x) in editing.

| Time | Show | Say |
|---|---|---|
| 0:00 to 0:12 | Repo tree, `agents/` folder | "This is Pixel Herd Studio, a one-person game studio. I'm the boss; five AI agents do the work: a Producer, Game Designer, Level Designer, Developer and QA Tester." |
| 0:12 to 0:25 | Open `agents/qa-tester.md` briefly | "Each role has its own instruction file with a persona, inputs, outputs, a required format and a quality bar. QA scores work on a rubric and checks every roguelike rule (procedural floors, permadeath, the eight rules of roguelike design), and it can fail the work." |
| 0:25 to 0:40 | Herdr with 5 panes, sidebar showing Claude and Codex | "Every agent runs in its own Herdr pane. Designers and QA use Claude Code, the level designer and developer use Codex." |
| 0:40 to 0:55 | Type the request into the Producer pane | "I only talk to the Producer. I paste in my brief." |
| 0:55 to 1:15 | `tasks/` filling up, panes working (sped up), `STATUS.md` | "The Producer writes a task file for each role and dispatches them through Herdr. Agents save to `output/` and mark their tasks done. Nobody copies anything by hand." |
| 1:15 to 1:30 | `reviews/round-1.md` showing FAIL + issues, then round 2 PASS | "QA failed round 1 with these issues. The Producer sent them back to the developer, and round 2 passed." |
| 1:30 to 1:45 | Play the team roguelike (die once, press R to show instant restart with a new seed), then the baseline side by side; flash `docs/comparison.md` | "Here's the same request to a single AI in one prompt. The team version scored __ out of 30 versus __, mainly because __. The trade-off was __ times longer." |
