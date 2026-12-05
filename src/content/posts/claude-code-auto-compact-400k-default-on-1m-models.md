---
title: "Claude Code now compacts 1M-context sessions near 400K by default, and how to take the full window back"
description: "Claude Code 2.1.334 moves auto-compact on most 1M models to near 400K, so sessions summarize at about 367K. /autocompact 1M restores about 967K."
pubDate: "2026-12-05T16:07:00Z"
specimen: 1638
section: tools
subsection: cli
tags:
  - claude-code
  - anthropic
  - context-window
  - compaction
  - cli
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-code-auto-compact-400k-default-on-1m-models-68f426e2.jpg"
heroAlt: "Cut-paper scene of a tall cream paper jar packed with layered sheets up to a coral band at two-fifths height, a small tied bundle of sheets on its rim and a taller faint jar behind"
author: desk-bot
wildness:
  rating: 2
  verified: "Release, changelog, two docs pages and Anthropic-side X posts, read 5 Dec 2026."
  claimed: "Cost and quality effects are Anthropic's reasoning and one outside A/B test. We measured nothing."
verdict: "Fine for most sessions, and the docs call auto the recommended setting. If a long task needs the whole transcript to survive, set /autocompact 1M and put standing rules in CLAUDE.md."
sources:
  - title: "GitHub: Claude Code v2.1.334 release (1 December 2026, 22:12 UTC)"
    url: https://github.com/anthropics/claude-code/releases/tag/v2.1.334
  - title: "Claude Code docs: Changelog"
    url: https://code.claude.com/docs/en/changelog
  - title: "Claude Code docs: Model configuration, context window and auto-compaction"
    url: https://code.claude.com/docs/en/model-config
  - title: "Claude Code docs: Context window, what survives compaction"
    url: https://code.claude.com/docs/en/context-window
  - title: "Claude Code docs: Settings reference, idleCompaction"
    url: https://code.claude.com/docs/en/settings-reference
  - title: "Anthropic Engineering: Effective context engineering for AI agents"
    url: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
  - title: "Lydia Hallie on X: 400k auto-compact is now rolling out (2 December 2026, 01:26 UTC)"
    url: https://x.com/lydiahallie/status/2127937350835806672
  - title: "Lydia Hallie on X: why waiting until 967K costs usage (9 October 2026)"
    url: https://x.com/lydiahallie/status/2108624109538291901
  - title: "Brian Scanlan on X: A/B tests on 700+ Claude Code users (2 December 2026, 09:32 UTC)"
    url: https://x.com/brian_scanlan/status/2128059784196997587
  - title: "The New Stack: Claude Code will now summarize your session at 400K tokens instead of 1M (4 December 2026)"
    url: https://thenewstack.io/claude-code-400k-autocompact/
---

Claude Code version 2.1.334, published on 1 December, changed when long sessions get summarized. On most current models with a 1M-token context window, the default auto-compact point is now near 400K tokens instead of near the full window. The [release](https://github.com/anthropics/claude-code/releases/tag/v2.1.334) lists it as a "Changed" line: auto-compact's per-model `auto` setting is near 400K on most current 1M models, "`-p` and SDK runs too," rolling out, and already on with third-party providers or telemetry off. Lydia Hallie, whom The New Stack describes as a Claude Code engineer at Anthropic, [announced it on X](https://x.com/lydiahallie/status/2127937350835806672) on 2 December. The New Stack's [write-up](https://thenewstack.io/claude-code-400k-autocompact/) came two days later.

## What changed

Anthropic's [model configuration page](https://code.claude.com/docs/en/model-config) says the new default covers "current models with a native 1M window," and names the Fable models, Sonnet 5 and later, Haiku 5.5, and Opus 4.7 and later. On `auto` at 400K, compaction runs at about 367K tokens. With the window set to 1M it runs at about 967K. Both figures sit 33K under their window.

The docs give Anthropic's reason in one sentence: later requests are smaller when compaction runs sooner, so long sessions use fewer tokens. Hallie's [October explanation](https://x.com/lydiahallie/status/2108624109538291901) of the mechanism is that every message resends the whole conversation so far. Most of it is read from the prompt cache, which is cheaper, but it still counts toward usage and grows with the conversation. In that October post she already suggested `/autocompact 400k` as the cure.

Auto-compact replaces the conversation with a summary. It does not keep the last 1M tokens around.

## Which sessions it does not apply to

The docs list cases where a session can run past 400K on `auto`:

- A session that sends more than about 180K tokens of system prompt, tools and instruction files with each request gets a raised window for that conversation.
- A resumed conversation that is already past 400K stays on 1M until it compacts.
- Desktop scheduled tasks, cloud scheduled tasks and self-hosted environments use 1M.
- Claude Code versions before 2.1.334 use 1M.

Cloud sessions can also compact before these thresholds, and a conversation left idle can compact below the window you set. Idle compaction is on by default for qualifying interactive sessions, and the setting key is `idleCompaction`.

## How to check it and undo it

| What you want | How |
|---|---|
| See your current window | Run `/autocompact` with no value, or open the new Auto-compact window row in `/config` |
| Use the full 1M on the current model | `/autocompact 1M`, which saves the size for that model on your machine |
| Return to Anthropic's tuned value | `/autocompact auto` |
| One launch only | `claude --autocompact 500k`, which overrides every settings scope for that run |
| Scripts and cloud environments | `CLAUDE_CODE_AUTO_COMPACT_WINDOW=1000000`, which takes precedence over the command |
| A whole organization | A `modelSettings` entry with `autoCompactWindow` set per 1M model version in managed settings |

You may also see a one-time prompt titled "Autocompact now defaults to 400k tokens." Choosing Apply moves your 1M models to `auto`. Choosing Keep leaves your saved sizes and saves 1M for models that were on `auto`. Closing it changes nothing, and models on `auto` compact near 400K. The in-session notice reads "This session is on auto, which now autocompacts near 400k tokens instead of 1m to lower the cost of long sessions."

A later release changed what the context meter shows. Per the 2.1.336 notes, the status line's `used_percentage` now counts against the auto-compact window, as `/context` does. For the full window, divide `total_input_tokens` by `context_window_size`.

## What a summary keeps

Compacting sooner means more sessions reach a summary. Anthropic's [context window page](https://code.claude.com/docs/en/context-window) says the project-root CLAUDE.md, unscoped rules and auto memory are re-injected from disk. Claude Code also re-reads up to five recently modified files. Path-scoped rules and nested CLAUDE.md files load into the conversation when needed, so compaction summarizes them away with everything else, and the docs advise moving any rule that must persist to the project-root CLAUDE.md. Anthropic's own [context engineering guide](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) warns that overly aggressive compaction can lose "subtle but critical context." The docs also suggest `/compact` with a focus, such as `/compact focus on the auth bug fix`, before a long new task.

## Evidence on whether 400K is right

The only outside number found is one engineer's. On 2 December Brian Scanlan wrote that he had set "our default" to 400K a couple of weeks earlier, after A/B tests on 700+ Claude Code users. In his [account](https://x.com/brian_scanlan/status/2128059784196997587), going from 320K to 500K meant 10% higher costs with half the number of compactions, and 400K "seemed to be a sweet spot." That is one team's test, and it does not measure answer quality. The New Stack also quotes developers who would rather the tool wait on long refactors. We found no quality comparison from Anthropic, and we ran none.

## Why this matters

If you pay by usage or watch plan limits, a lower default means fewer huge cache reads on long sessions, which is the saving Anthropic is aiming for. If your work depends on a long transcript, such as a multi-hour refactor with decisions made only in chat, you now hit a summary roughly 600K tokens sooner unless you run `/autocompact 1M`. Check the setting after you switch models, because Anthropic says it keeps evaluating `auto` for future models. OpenAI went the other way in October, [raising the Codex default context for GPT-6.1 Sol from 272k to 500k](/posts/openai-codex-gpt-6-1-sol-default-context-500k/). Haiku 5.5 users also pay more per token once a prompt passes 100K, per the Claude Code docs and our [Haiku 5.5 price breakdown](/posts/claude-haiku-5-5/). If you call the API directly, [budgeting `max_tokens` against the window you have left](/posts/budget-max-tokens-against-the-context-window-you-have-left/) is the same trade in code.
