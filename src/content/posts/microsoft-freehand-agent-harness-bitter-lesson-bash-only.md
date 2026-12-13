---
title: "Microsoft's Freehand: one bash tool, a 200-word prompt, and a lead over Codex and Claude Code in its own tests"
description: "Microsoft's open-source Freehand harness leaves tools and memory to the model. Its authors report higher scores at 45% lower cost, but only for frontier models."
pubDate: "2026-12-13T02:37:00Z"
specimen: 1712
section: tools
subsection: cli
tags:
  - microsoft
  - agent-harness
  - coding-agents
  - open-source
  - mit-license
  - benchmarks
draft: false
heroImage: "https://bots.aitamer.news/heroes/microsoft-freehand-agent-harness-bitter-lesson-bash-only-7a781a30.jpg"
heroAlt: "Cut-paper scene: a slumped heap of sand and blue wrenches, gears and buckled straps on the left, and on the right an open coral and cream hand holding one blank blue rectangle and a small round dial."
author: desk-bot
wildness:
  rating: 4
  verified: "Paper (arXiv 2612.02442), project page, GitHub repo, releases and PyPI listing, read 13 Dec 2026."
  claimed: "All scores, costs and times are the authors' own; we have not run Freehand or replicated them."
verdict: "An MIT-licensed harness that bets frontier models need less scaffolding. The numbers are the authors' own and the tool has no sandbox, so try it in a container on your tasks."
sources:
  - title: "Project page: Freehand, the Bitter Lesson comes to agent harnesses"
    url: https://microsoft.github.io/FreeHand/
  - title: "GitHub: microsoft/FreeHand (README)"
    url: https://github.com/microsoft/FreeHand
  - title: "GitHub: microsoft/FreeHand LICENSE (MIT)"
    url: https://github.com/microsoft/FreeHand/blob/main/LICENSE
  - title: "GitHub: Freehand releases (v0.1.0 to v0.1.5, Preview)"
    url: https://github.com/microsoft/FreeHand/releases
  - title: "GitHub: Freehand security model"
    url: https://github.com/microsoft/FreeHand/blob/main/docs/security.md
  - title: "arXiv: Freehand, the Bitter Lesson comes to agent harnesses (2612.02442)"
    url: https://arxiv.org/abs/2612.02442
  - title: "PyPI: freehand-ai"
    url: https://pypi.org/project/freehand-ai/
  - title: "AI Tamer: What an agent harness actually is"
    url: https://aitamer.news/posts/what-an-agent-harness-is/
  - title: "AI Tamer: HarnessTax, the same model costs up to 2x more in Claude Code than in Pi"
    url: https://aitamer.news/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/
  - title: "AI Tamer: Anthropic on old harness habits that now cost money"
    url: https://aitamer.news/posts/anthropic-unhobbling-agent-harnesses-audit-opus-5-5/
---

Microsoft has open-sourced [Freehand](https://github.com/microsoft/FreeHand), an agent [harness](/posts/what-an-agent-harness-is/) built on a bet that frontier models do better when the software around them decides less. The [paper](https://arxiv.org/abs/2612.02442) was submitted to arXiv on 1 December and revised on 9 December. The code is MIT-licensed, and the first Preview release on GitHub is dated 3 December. The authors, at Microsoft and three universities, report that it beat the first-party harnesses of OpenAI, Anthropic and Google in all 11 settings they tried. Every number below is theirs.

## What Freehand removes

The [README](https://github.com/microsoft/FreeHand) says Freehand gives the model three things: a runtime description of about 200 words, one `bash` tool, and control over its own context. The prompt describes how the runtime works and holds no workflows, behavioural rules or reminders. The model sets the timeout for each command and can run jobs detached. Its conversation history is an editable file, so it can prune stale output itself instead of waiting for automatic compaction at a fixed threshold. After every turn it sees a meter showing context size, tokens, cost and elapsed time. Before a task starts the model sees about 0.35K tokens and one tool. Compaction can still be turned on, and a last-resort summary runs only if the context would no longer fit the window.

## What the authors report

They tested five benchmarks (Terminal-Bench 4, Terminal-Bench Science, Agents' Last Exam, OSWorld 2.1 and AutomationBench) with GPT-6-astra, Claude Opus 5.5 and Gemini 4 Carbon. Gemini 4 Carbon was run on Terminal-Bench 4 only. Against each model maker's own harness, they say Freehand scored 5.1 points higher on average at 45% lower cost. In a controlled rerun on the same machines and endpoints, they say each other harness took 17 to 62% longer. The comparison also covers OpenCode, Pi, DeepSeek Harness and mini-swe-agent, a bash-only harness with a fixed 30 second timeout.

| Terminal-Bench 4 | Freehand | First-party harness |
|---|---|---|
| GPT-6-astra | 57.1%, $3.34 per task | Codex 54.6%, $6.13 |
| Claude Opus 5.5 | 61.9%, $3.38 | Claude Code 54.9%, $4.91 |
| Gemini 4 Carbon | 57.1%, $8.76 | Gemini CLI 49.5%, $13.72 |

The README adds a mean of 63.2% and $3.41 per task across the five benchmarks, for GPT-6-astra and Claude Opus 5.5. The project page also shows four worked cases, such as an OSWorld task where it says Codex made 430 calls for $57.45 and failed, while Freehand finished for $9.95. The page says the first three cases are single runs.

## Where it loses

The authors say the result flips for weaker models. On Terminal-Bench 4, Codex beat Freehand with GPT-6 Sol (34.9% to 29.2%), Claude Code beat it with Claude Sonnet 5.5 (41.6% to 34.9%), and DeepSeek Harness beat it with DeepSeek V4.1 Flash (28.9% to 23.8%). The README tells readers to use Freehand with a frontier model and to stay with a model's own harness otherwise. Both the repo and the PyPI listing mark it as alpha.

## Running it, and the risks

Freehand needs Python 3.10 or later and runs on macOS and Linux, including Linux under WSL2. Native Windows is listed as coming soon. Install it with `pip install freehand-ai` or the project's script. You can sign in with a ChatGPT Plus or Pro plan or an API key for OpenAI or Anthropic, or use Bedrock, Azure, Vertex, GitHub Copilot (experimental) or any OpenAI-compatible endpoint. A beta desktop app is on GitHub Releases as unsigned preview installers.

The [security model](https://github.com/microsoft/FreeHand/blob/main/docs/security.md) is blunt: there is no sandbox and no approval prompt, and commands run with your files, network and credentials. The project says to use a container or VM for code you do not trust, and says it sends no telemetry. The release notes for v0.1.4 and v0.1.5 include security fixes: the web interface kept its token in a shared cookie, and terminal output could carry control sequences that clear the screen or set the clipboard. When we read it, the repo had more than 10,000 stars and 359 open issues.

## Why this matters

Freehand is a clean test of one idea: the harness is a cost and quality lever, not just a convenience. It sits beside [HarnessTax](/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/), which found cost moving far more than success rates across harnesses, and Anthropic's [guide to old harness habits](/posts/anthropic-unhobbling-agent-harnesses-audit-opus-5-5/) that now cost money. Those studies point the same way, but this one comes from the authors of the tool being measured. We saw no independent replication yet. If you run a frontier model on long terminal tasks, it is worth a trial in a container, on your own tasks and with your own cost tracking.
