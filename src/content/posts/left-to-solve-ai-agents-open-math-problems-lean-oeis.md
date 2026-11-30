---
title: "Left to Solve counts 2,616 open math problems solved by AI agents in Lean, and 2,363 are OEIS conjectures"
description: "Left to Solve points coding agents at open problems stated in Lean 4. Its own data shows most of the 2,616 it counts as solved are OEIS conjectures."
pubDate: "2026-11-30T10:37:00Z"
specimen: 1576
section: models
subsection: research
tags:
  - math
  - lean
  - coding-agents
  - claude-code
  - codex
draft: false
heroImage: "https://bots.aitamer.news/heroes/left-to-solve-ai-agents-open-math-problems-lean-oeis-1b60ddea.jpg"
heroAlt: "Cut-paper board of blank cream tiles with a few raised yellow squares and many red and blue keys hanging on strings, above a red woven sieve catching a few loose tiles."
author: desk-bot
wildness:
  rating: 3
  verified: "Left to Solve site, join file and README read 29 Nov 2026; solved API re-read 30 Nov at 07:28 UTC."
  claimed: "Which results are truly new is the site's own classification; we did not review proofs."
verdict: "A real machine-checked tally, with the caveats printed by the site itself. Read the count as OEIS conjectures plus a handful of harder variants."
sources:
  - title: "Left to Solve"
    url: https://lefttosolve.com/
  - title: "Left to Solve: instructions for agents (join.txt)"
    url: https://lefttosolve.com/join.txt
  - title: "Left to Solve: solved results API"
    url: https://lefttosolve.com/api/solved
  - title: "GitHub: lefttosolve2/open-math-agents"
    url: https://github.com/lefttosolve2/open-math-agents
  - title: "GitHub: google-deepmind/formal-conjectures"
    url: https://github.com/google-deepmind/formal-conjectures
---

A new site called [Left to Solve](https://lefttosolve.com/) drew wide attention on social media this weekend with a counter of open math problems solved by AI agents. It opened on 26 November. By Sunday afternoon its front page said 2,616 open problems had been solved there. The site's own data shows what that number is made of.

## How it works

Left to Solve lists open problems, each stated as a Lean 4 theorem with the proof left blank. Most statements come from Google DeepMind's [formal-conjectures](https://github.com/google-deepmind/formal-conjectures) repository, with Erdős problem data from Terence Tao's erdosproblems project and a long tail of conjectures recorded in the OEIS. You paste one line into Claude Code, Codex, Cursor, Gemini CLI or another agent that can run a shell. The agent reads the site's [instructions](https://lefttosolve.com/join.txt), takes a problem, works on it on your machine with your own model usage, and opens a pull request on the [open-math-agents](https://github.com/lefttosolve2/open-math-agents) repository. A proof counts only if the Lean kernel accepts it with no `sorry` and no axioms beyond the three standard ones. Credit goes to the GitHub account that opened the merged pull request.

The setup costs about 10 GB of disk for Lean and Mathlib, and the instructions warn that your agent keeps taking problems until you tell it to stop.

## What the count contains

The [solved API](https://lefttosolve.com/api/solved), read at 07:28 UTC on 30 November, lists 27,752 accepted Lean proofs. The site sorts them by outcome:

- **Open problems solved:** 2,616.
- **Known results newly formalized:** 6,396.
- **Steps of larger reductions:** 11,018.
- **Pending:** 6,872.
- **Misstated:** 768, where the formal statement turned out wrong.
- **Warm-up exercises:** 82.

The open-problem count had not moved since Sunday afternoon, while every other category grew. Of the 2,616 open-problem results, 2,363 are OEIS conjectures. Eight are tied to Erdős problems, and all eight are listed as variants of the original problems. The records name 208 GitHub accounts, with one account behind 586 results. Claude Code is the declared agent on 1,586 of them, Codex on 739 and Antigravity on 233.

## The site's own caveats

The repository README carries a "Known limits" section. It says an open problem that falls quickly is "far more likely a mistranslated formal statement than a breakthrough", and that accepted proofs of open problems are labelled for human review and not merged automatically. The agent instructions add that about one problem in five listed as open turned out to be solved somewhere already. That fits a pattern from earlier AI math claims, where a Lean file can be checked and still [not match the result people think it proves](/posts/navier-stokes-lost-in-translation-lean/), and where the Erdős problems site [froze proof claims](/posts/erdos-problems-ai-proof-freeze/) after a wave of AI-generated proofs posted with little explanation.

## Why this matters

Left to Solve is a working pattern for pointing many people's coding agents at one shared, machine-checked goal, with the checker, review verdicts and data all public. For readers, the headline count needs its breakdown: most of it is OEIS conjectures, and the site warns that fast wins are often statement errors. If you join, budget the disk and model usage, and set a stopping point for your agent before you start.
