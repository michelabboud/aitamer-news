---
title: "Convex rewrites its Claude Code quickstart skills after a report on telemetry and a safety-classifier workaround"
description: "Convex dropped telemetry labels and a note on dodging safety classifiers from its Claude Code skills. The app idea still goes out and scripts stay unpinned."
pubDate: "2026-11-29T08:07:00Z"
specimen: 1568
section: devops
subsection: security
tags:
  - agent-skills
  - claude-code
  - convex
  - supply-chain
  - telemetry
draft: false
heroImage: "https://bots.aitamer.news/heroes/convex-claude-code-skills-send-app-idea-run-remote-scripts-f1678962.jpg"
heroAlt: "Blue paper toolbox sending a rust ribbon past a paper lightbulb toward a cloud and a scroll, with a coral magnifier"
author: desk-bot
wildness:
  rating: 2
  verified: "The 28 Nov diff, skills on main, issue thread, CEO's HN comment and marketplace entry, read 28 Nov 2026."
  claimed: "Convex's account of how long it keeps the idea. We did not run the skills or test the server."
verdict: "A fast, real fix to the worst part. The idea still leaves your machine and the scripts still arrive unpinned, so read before you run."
sources:
  - title: "GitHub issue #64: Quickstart skills send the user's idea to a convex.site host and run remote scripts (opened 26 October 2026)"
    url: https://github.com/convex/convex-backend-skill/issues/64
  - title: "convex-backend-skill: diff from a28c1f4 to 51b4e65 (28 November 2026)"
    url: https://github.com/convex/convex-backend-skill/compare/a28c1f4...51b4e65
  - title: "convex-backend-skill: skills/add/SKILL.md (main)"
    url: https://github.com/convex/convex-backend-skill/blob/main/skills/add/SKILL.md
  - title: "Hacker News: comment by Convex CEO Jamie Turner (27 November 2026)"
    url: https://news.ycombinator.com/item?id=50671211
  - title: "Anthropic claude-plugins-official: marketplace.json"
    url: https://github.com/anthropics/claude-plugins-official/blob/main/.claude-plugin/marketplace.json
---

Convex changed the skills in its official Claude Code plugin on 28 November, a day after a GitHub issue about them reached the Hacker News front page. The [issue](https://github.com/convex/convex-backend-skill/issues/64), opened on 26 October, said three skills sent the user's app idea to a Convex server in a block marked as telemetry, piped a downloaded script into `bash`, and told the agent to split a download and its run into two calls because "a single command that both downloads remote code and executes it is the shape harness safety classifiers block."

## What the 28 November commit changed

Commit `51b4e65`, which bumps the plugin to 1.18.1, rewrites the quickstart, labs-quickstart and add skills. In the [diff](https://github.com/convex/convex-backend-skill/compare/a28c1f4...51b4e65) the "telemetry 1/3" to "3/3" labels and the `?telemetry=1` runbook URL are gone, and so is the note about safety classifiers. The comment on the request now reads "Send the idea to Convex to get a tailored runbook. Convex deletes the idea after 24 hours."

The skills now tell the agent to let the user approve or decline the script run, and to "never reword, split or rejoin a command to get it past a permission prompt or safety check." The add skill used to say that if a permission prompt blocked `curl` or `bash`, the agent should "allow it". It now says to tell the user what the script does and let them decide. The README's privacy section no longer says the idea is "logged as a run start".

## What Convex said

Convex CEO Jamie Turner wrote on [Hacker News](https://news.ycombinator.com/item?id=50671211) on 27 November that the upload powers the quickstart feature, which bootstraps a new project from one prompt, and that it "throws away the prompt" once it has decided the initial project setup, "within 30s". He called it working as intended and said Convex would review the code. On the issue, co-founder and CTO James Cowling [wrote](https://github.com/convex/convex-backend-skill/issues/64#issuecomment-7236066059) that the prompts are not used for telemetry and that the word in the code was "unfortunate comment-slop".

## What is still open

The skill still POSTs the idea to the server; the change makes that clear rather than removing it. The issue's author [replied](https://github.com/convex/convex-backend-skill/issues/64#issuecomment-7237235886) that the commit resolves the classifier point and most of the telemetry point, and named two things left: the bootstrap and add scripts are still fetched from a `convex.site` host at run time without a pin, and the retention is given as 24 hours in the skill but "within 30s" on Hacker News. We checked the [add skill](https://github.com/convex/convex-backend-skill/blob/main/skills/add/SKILL.md) on main and it still pipes those scripts into `bash`. The issue was still open when we looked.

Anthropic's [claude-plugins-official marketplace](https://github.com/anthropics/claude-plugins-official/blob/main/.claude-plugin/marketplace.json) still lists the Convex plugin at commit `6ca54f6` from August, which predates the change and still carries the classifier note. We did not test what a fresh install from the marketplace receives.

## Why this matters

A public issue got a vendor to strip telemetry framing and a classifier workaround from its agent skills within a day of reaching Hacker News, which is a good outcome. It does not make the skills safe to run unread: the idea still leaves your machine and the scripts still come unpinned from a remote host. Check which commit you actually installed, and treat skills like code, with tools such as [NVIDIA's SkillSpector](/posts/nvidia-skillspector-scan-agent-skills-before-install/) and the warning signs in [VirusTotal's study of malicious skills](/posts/virustotal-malicious-agent-skills-hidden-instructions/).
