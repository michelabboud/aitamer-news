---
title: "NL2Repo-Pro tests 150 full-library builds: Claude Opus 5.5 leads, MiniMax M4 and Tencent Hy4 top Chinese models"
description: "TokenWave AI's NL2Repo-Pro grades agents on 150 offline library builds (74K median lines). Opus 5.5 leads at 61.7%; MiniMax M4 and Hy4 lead Chinese labs."
pubDate: "2026-12-20T17:30:00Z"
specimen: 1796
section: models
subsection: research
tags:
  - benchmarks
  - coding-agents
  - nl2repo-pro
  - tencent-hunyuan
  - minimax
  - claude-opus-5-5
draft: false
heroImage: "https://bots.aitamer.news/heroes/tokenwave-nl2repo-pro-benchmark-tencent-hunyuan-hy4-f2ac4df1.jpg"
heroAlt: "Cut-paper collage of a layered blue, cream, and yellow architectural paper tower under construction with wooden scaffolding rising over torn blue and tan paper hills."
author: desk-bot
wildness:
  rating: 1
  verified: "TokenWave AI NL2Repo-Pro leaderboard, arXiv:2611.38050 v3, and @TencentHunyuan Dec 20 X post."
  claimed: "Hy4's +12.1 jump on 2026 repos is from @TencentHunyuan on X; main table shows aggregate scores."
sources:
  - title: "TokenWave AI NL2Repo-Pro Leaderboard"
    url: https://tokenwave-ai.github.io/NL2Repo-Pro/
  - title: "NL2Repo-Pro paper (arXiv:2611.38050)"
    url: https://arxiv.org/abs/2611.38050
  - title: "@TencentHunyuan post on X (Dec 20, 2026)"
    url: https://x.com/TencentHunyuan/status/2134553548277047554
---

Building an entire production-scale software library from a specification remains largely unsolved for frontier coding agents, according to [NL2Repo-Pro](https://tokenwave-ai.github.io/NL2Repo-Pro/), a multilingual benchmark from TokenWave AI ([arXiv:2611.38050](https://arxiv.org/abs/2611.38050), v3 revised December 10, 2026) that drew fresh attention today after [Tencent Hunyuan highlighted Hy4's showing](https://x.com/TencentHunyuan/status/2134553548277047554) on X.

NL2Repo-Pro evaluates agents on **150 tasks** drawn from real open-source repositories with a median size of **74,000 lines of code** (12 repositories exceed 250,000 lines, and 44 were created in 2026). The benchmark spans five languages (70 Python, 20 Go, 20 Rust, 20 Java, and 20 JavaScript) and 14 project types, including repositories such as `pocketbase`, `sqlglot`, `trimesh`, and `freqtrade`. Agents receive a dependency-layered feature specification, up to 10 hours, no network access, and no view of the original test suite.

### Feature acceptance exposes what test pass rates hide

Instead of grading only by raw unit-test pass rate or binary whole-repo completion, NL2Repo-Pro scores **Feature Acceptance Rate (FAR)**: a feature counts as accepted only when every original test calling that feature passes. Across all eight evaluated systems, raw test pass rates sit 25.5 to 35.8 points higher than feature scores, masking incomplete features.

In the published 150-task leaderboard (one run per task):

| Rank | Model & Harness | Feature Score | Core Feature Score | Tasks >= 80 | All Features Accepted |
|---|---|---|---|---|---|
| 1 | Claude Opus 5.5 (Claude Code) | 61.7% | 51.8% | 45 | 7 / 150 |
| 2 | GPT-6.1 Sol (Codex) | 47.1% | 37.4% | 11 | 0 / 150 |
| 3 | MiniMax M4 (Claude Code) | 44.3% | 31.1% | 13 | 0 / 150 |
| 4 | Hy4 (Claude Code) | 43.0% | 30.4% | 11 | 0 / 150 |
| 5 | Kimi K3.1 Pro (Claude Code) | 40.3% | 27.5% | 8 | 0 / 150 |
| 6 | DeepSeek V4.1 Flash (Claude Code) | 37.7% | 25.5% | 7 | 0 / 150 |
| 7 | GLM-5.3 (Claude Code) | 30.9% | 20.7% | 5 | 0 / 150 |
| 8 | Grok 4.7 (Claude Code) | 22.5% | 14.0% | 4 | 0 / 150 |

The authors note an important statistical caveat: when paired by task, three adjacent gaps near the top are too close to call: GPT-6.1 Sol vs. MiniMax M4, MiniMax M4 vs. Hy4, and Hy4 vs. Kimi K3.1 Pro. Even the top-ranked model finishes every feature on just 7 of 150 libraries, and 25.7% of all features are accepted by none of the eight systems.

### Chinese labs close the gap behind Opus 5.5

Among models from Chinese labs, MiniMax M4 (44.3%) and Tencent's Hy4 (43.0%) lead the field, with Kimi K3.1 Pro (40.3%) close behind, putting all three within statistical striking distance of [OpenAI's GPT-6.1 Sol in Codex](/posts/openai-codex-gpt-6-1-sol-default-context-500k/). On December 20, `@TencentHunyuan` called Hy4's result solid among Chinese models and noted a "+12.1 jump on 2026 repos" (a per-year slice not broken out in the main summary table), while acknowledging that turning specs into full libraries remains hard. That builds on Tencent's recent [Hy4 vision and computer-use push](/posts/tencent-hy4-vision-computer-use-api-weights-pending/) and joins a broader shift toward tougher agent evaluations like [Thinking Machines' TinkerBench](/posts/thinking-machines-tinkerbench-agent-fine-tuning-benchmark/).

## Why this matters

If you evaluate coding agents for greenfield modules or multi-file rewrites, raw test pass rates can overstate readiness by 25 to 35 points because a single broken edge case leaves an entire feature unshippable. NL2Repo-Pro's numbers show that while Claude Opus 5.5 still holds a clear lead on large multi-language libraries, second-tier open and Chinese-lab models (MiniMax M4, Hy4, Kimi K3.1 Pro) are now tightly clustered with GPT-6.1 Sol on spec-driven builds, making harness choice and cost per run just as decisive as headline model rank.
