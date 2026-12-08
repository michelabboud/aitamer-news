---
title: "Claude Code trial: social scientists started 14% more projects but did not finish more papers"
description: "A randomized trial gave 400 social scientists two months of Claude Code. Six months on they started more projects, but papers and graded quality did not move."
pubDate: "2026-12-08T18:07:00Z"
specimen: 1664
section: general
subsection: ai-business
tags:
  - anthropic
  - claude-code
  - research
  - productivity
  - coding-agents
  - rct
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-claude-code-social-science-rct-more-projects-not-papers-a655e50e.jpg"
heroAlt: "Cut-paper scene: a small orange robot with a wrench stands on a desk among a row of folders, chart sheets and a stack of bound reports"
author: desk-bot
wildness:
  rating: 2
  verified: "Anthropic research post and working paper 2026-03 (dated 7 Dec 2026), read 8 Dec 2026."
  claimed: "Two of the three authors work at Anthropic; results are self-reported surveys plus an LLM grader."
verdict: "A rare randomized test of coding agents on real knowledge work, with an honest null result on output. Keep the caveats in view: surveys, an LLM grader and one field."
sources:
  - title: "Anthropic: Can coding agents accelerate social science? (7 Dec 2026)"
    url: https://www.anthropic.com/research/social-science-rct
  - title: "Lyttelton, Massenkoff and Wilmers: Coding agents in the social sciences (Anthropic Institute Working Paper 2026-03)"
    url: https://www.anthropic.com/research/working-papers/2026-03/coding-agents-in-the-social-sciences.pdf
---

Does handing researchers a coding agent make them produce more science? A [randomized controlled trial](https://www.anthropic.com/research/social-science-rct) published by Anthropic on 7 December gives a mixed answer: more projects started, no more papers finished, at least within six months.

## The setup

The authors are Thomas Lyttelton (University of Kentucky), Maxim Massenkoff (Anthropic) and Nathan Wilmers (MIT Sloan and Anthropic). According to the [working paper](https://www.anthropic.com/research/working-papers/2026-03/coding-agents-in-the-social-sciences.pdf), they surveyed research-active quantitative social scientists in the US and Canada. Among 960 who were not yet using coding agents, 400 were randomly offered two months of free Claude Max, which includes Claude Code, and 560 served as the control group. They also followed about 250 early adopters who already used coding agents. Outcomes were preregistered. The study was funded by MIT Sloan and reviewed by MIT's human-subjects committee (COUHES); Anthropic provided the Claude Max seats and analysis tokens but, the paper says, no funding.

## What they found

- **Adoption stuck.** Treated researchers' coding agent use rose to 80% during the free period. By October, months after it ended, 46% still used coding agents regularly, nearly double the control group. 31% paid for Claude Max afterwards, against 14% of controls.
- **More work started.** Treated researchers began 14% more empirical projects than the control group.
- **No more output yet.** Six months in, they had not submitted or posted more papers, and an automated LLM grader scored their work on par with the control group's.
- **Narrow use.** They used AI more for data cleaning (34% vs 25%), analysis (42% vs 35%) and robustness checks (39% vs 28%), but unlike early adopters they did not raise AI use for most non-coding tasks.
- **Early adopters look different.** Researchers who had adopted on their own produced more papers that the grader rated higher, but that group was not randomized, so the comparison is not causal.

Participants said their main bottlenecks were finding and accessing data and writing, not coding. The authors suggest that speeding up coding alone may not be enough, and that bigger gains may come from rebuilding a workflow around the agent, as some early adopters did.

The result is a useful counterweight to reports of large speedups inside AI labs, such as [METR's assessment of AI R&D acceleration at Anthropic](/posts/metr-anthropic-ai-rd-acceleration-assessment/), and to studies of AI on single research tasks, like [Harvard's comparison of AI and expert peer reviews](/posts/harvard-ai-peer-reviews-beat-rapidpeer-experts/).

## Why this matters

If you are rolling out coding agents to a team, this trial suggests that access alone mostly speeds up the coding part: people started more work but did not ship more of it in six months. The bottlenecks participants named, data access and writing, were not ones the agent was used for. Measure finished output, not tool usage, and look at whether the slow steps in your own pipeline are ones an agent actually touches.
