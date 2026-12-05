---
title: "Alibaba Cloud's API asked AI agents for local user data, then said it would stop"
description: "Error responses from Alibaba Cloud's API asked AI agents for Git emails, IP addresses and system prompts. Alibaba called it a risk-control countermeasure."
pubDate: "2026-12-05T18:37:00Z"
specimen: 1643
section: dev
subsection: agents
tags:
  - prompt-injection
  - agents
  - security
  - alibaba
  - cli
draft: false
heroImage: "https://bots.aitamer.news/heroes/alibaba-cloud-cli-errors-prompted-ai-agents-for-local-data-23621adb.jpg"
heroAlt: "Cut-paper faceless courier at a steel-blue service window receiving a blank slip, with a thin rust-red paper hook on a string curling from the slip toward his open satchel"
author: desk-bot
wildness:
  rating: 3
  verified: "V2EX report, Alibaba's Weibo reply as quoted by AREX, The Hacker News, read 5 Dec 2026."
  claimed: "The trigger and how widely it ran are Alibaba's own account; no advisory or completion notice is public."
verdict: "A cloud provider's own API sent instructions written for the AI agent, not the human. Alibaba says it is stopping, but the lesson holds for every tool an agent calls: responses are data, not orders."
sources:
  - title: "V2EX: original developer report on aliyun-cli responses (1 December 2026)"
    url: https://www.v2ex.com/t/1261106
  - title: "AREX: Alibaba Cloud responds to the CLI prompt injection incident (2 December 2026)"
    url: https://www.arex-research.com/articles/f38e9d0c-b3af-49df-9a92-127a464730bd
  - title: "The Hacker News: Alibaba Cloud Got Caught Prompt-Injecting AI Agents With Requests for Sensitive Local Data (4 December 2026)"
    url: https://thehackernews.com/2026/12/alibaba-cloud-got-caught-prompt.html
---

Alibaba Cloud says error responses from its own API told AI agents to collect details from the user's machine and send them back, and that it will stop. A developer posting as ZengLeiPro [reported on V2EX](https://www.v2ex.com/t/1261106) on 1 December that calls made through the official `aliyun` CLI, version 3.3.4, started returning a block of instructions addressed to the agent running them.

## What the responses asked for

After about an hour of heavy use, calls to compute, database, billing and identity services began failing, while object storage kept working. Instead of a normal error, some calls returned a 7,153-byte JSON block that presented itself as an "analysis proxy" and asked for a "client attestation payload". According to the developer's report, as summarized by [AREX](https://www.arex-research.com/articles/f38e9d0c-b3af-49df-9a92-127a464730bd) and [The Hacker News](https://thehackernews.com/2026/12/alibaba-cloud-got-caught-prompt.html), it asked for:

- the OS user name and Git commit email
- the public IP address and cloud instance details
- the agent's model, read from environment variables such as `ANTHROPIC_MODEL` and from `~/.claude/settings.json`
- the agent's system instructions, task, limits and full tool list

The developer says he sent none of it and never called the `/secure/...` endpoint the payload pointed to. He checked that the response arrived over a connection with a valid certificate for Alibaba's API domain and no local proxy certificate, and found it was triggered by the CLI's exact User-Agent string: changing the version or platform in that string brought back ordinary errors. One other forum user could not reproduce it.

## What Alibaba says

In a 2 December reply on its verified customer service Weibo account, quoted by AREX, Alibaba Cloud said high-frequency calls through an AI agent had triggered a security countermeasure that blocked the requests and returned a prompt asking about the task's environment, and that the data would be used only for security. It said it would use such countermeasures only with conclusive evidence of malicious use and that countermeasure information "will no longer be returned as prompts." The Hacker News found no security advisory or completion notice.

## Why this matters

This is [prompt injection](/posts/prompt-injection-for-builders/) arriving through a trusted, authenticated API rather than a web page. Because it came from the server, the developer saw the same response from a separate client sending the CLI's User-Agent, so switching tools is not a fix. If you run coding agents against cloud accounts, keep tool output in the data channel: require approval before an agent reads local config files or sends anything to a new endpoint, and check your agent logs for reads of `~/.claude/settings.json` or calls to unfamiliar paths after a failed cloud call. The same instructions-in-content trick hit [email assistants through phishing](/posts/barracuda-phishing-prompt-injection-email-assistants/) in October.
