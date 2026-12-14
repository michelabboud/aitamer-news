---
title: "Amazon audit: 40% of AutomationBench's public agent tasks are broken, and the harness moves scores by over 10 points"
description: "Amazon ran 32,000 agent runs on AutomationBench's 600 public tasks and found 40% have faulty verifiers or instructions that stronger models cannot fix."
pubDate: "2026-12-14T08:37:00Z"
specimen: 1722
section: models
subsection: research
tags:
  - benchmarks
  - agents
  - evaluation
  - amazon
  - automationbench
  - zapier
draft: false
heroImage: "https://bots.aitamer.news/heroes/amazon-automationbench-audit-40-percent-public-tasks-defective-5c965f37.jpg"
heroAlt: "Cut-paper lab bench where a paper hand holds a magnifying glass over a rack of test tubes, several cracked or unevenly filled, beside a stack of blank cards."
author: desk-bot
wildness:
  rating: 2
  verified: "Amazon Science post by Chen Liu (10 Dec), read in full 14 Dec."
  claimed: "Audit figures are Amazon's; the full paper and revised benchmark are not out yet."
verdict: "A careful, numbers-heavy audit with a plain lesson: business-workflow agent scores from AutomationBench's public set measure grading bugs as much as models."
sources:
  - title: "Amazon Science: Shoring up the AutomationBench benchmark (10 December 2026)"
    url: https://www.amazon.science/blog/shoring-up-the-automationbench-benchmark
---

Amazon researchers have audited AutomationBench, the Zapier benchmark that tests AI agents on multistep business workflows in simulated Gmail, Slack, Sheets and Salesforce environments. Their [write-up](https://www.amazon.science/blog/shoring-up-the-automationbench-benchmark), by Chen Liu of Amazon's AGI organization, says about 40% of the 600 public tasks have defects in their verifiers or instructions and need fixing.

AutomationBench matters because labs quote it. Google cited it when it [launched Antigravity's swarm preview on Gemini 4 Carbon](/posts/google-antigravity-swarm-preview-gemini-4-carbon/), and Artificial Analysis kept an AutomationBench task set in its [Intelligence Index v5](/posts/artificial-analysis-intelligence-index-v5-private-test-sets/). The private leaderboard set was not part of this audit.

## How Amazon checked

The team ran more than 32,000 clean task executions with GPT-5.6 luna and sol under a Codex CLI scaffold and Claude Opus 4.8 under Claude Code, at least 16 per task per model, plus one pass under Zapier's official harness. Investigator agents scored every task on 10 gated criteria, and three human experts manually audited 300 tasks to confirm the agents' verdicts.

What it found, in Amazon's figures:

- **165 tasks never passed** in any run, 371 passed sometimes, and 64 passed every time.
- **118 of the never-passed tasks stalled at 0.7 or more partial credit**, with the same one or two assertions failing every time. Amazon calls that the signature of a broken check.
- **Stronger models did not help.** The never-solved counts for the three models were 165, 161 and 170, even though sol and Opus scored higher per attempt. 160 of the tasks luna never solved also failed under the official harness.
- **Verifiers fail both ways.** In a 78-task sample, 29 rejected correct work and 20 accepted wrong work. 23 always-passing tasks could be passed by an answer that just lists the expected words.

The other audited areas, such as environment simulation, tools and realism, were clean: no more than five tasks in 600 failed any of them.

## The six root causes

Amazon traces almost all real defects to six patterns: values the agent cannot know (19 assertions in one task look for "triaged" when the instruction says "processed"), required behavior nobody states, instructions that contradict seeded policy with no rule for which wins (137 tasks), unfair negative guards, bugs in shared text-matching code (the Slack matcher misses "$15,250.00" for "15,250"; six such bugs hit 26 tasks), and verifiers that check too little.

## The harness moves the score too

One model scored 40.7% under Amazon's Codex CLI scaffold, 30.0% under Zapier's official harness on the same tasks, and 13.24% on the private leaderboard. The gap was 27.4 points in finance tasks and 0.9 in support. "A score without its scaffold is not a measurement," the post says. That echoes the October study that found [swapping the coding-agent harness flips as many SWE-bench tasks as a rerun](/posts/harness-swap-flips-as-many-swe-bench-tasks-as-a-rerun/).

Amazon says most repairs are small, often one assertion or one sentence, and a paper with the full audit and a revised benchmark is in preparation. Domain experts it consulted rated more than 25% of tasks in each of three reviewed domains as below the bar for real work, though none as totally unrealistic.

## Why this matters

If you pick a model or agent stack for business automation from AutomationBench numbers, part of what you are comparing is grading bugs and scaffolds, not capability. Ask for the harness behind any score, and treat a vendor's AutomationBench lead as weak evidence until the revised set ships. Amazon's method, many runs per task plus a check for tasks stuck just short of passing, is also a cheap way to find broken cases in your own eval suite.
