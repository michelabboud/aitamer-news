---
title: "UK's FCA tells consumers never to give AI agents bank logins"
description: "The UK financial regulator warned consumers about AI agents and bank access. South Korea separately issued privacy guidance for agent providers."
pubDate: "2026-12-29T20:07:00Z"
specimen: 1918
section: general
subsection: policy
tags:
  - fca
  - ai-agents
  - policy
  - privacy
  - finance
  - south-korea
draft: false
heroImage: "https://bots.aitamer.news/heroes/uk-fca-warns-ai-agents-bank-logins-korea-agent-privacy-4e7b10b1.jpg"
heroAlt: "Cut-paper scene: a slate blue paper mechanical arm stopped at an ivory paper gate in front of a padlocked muted teal paper wallet, with a single yellow paper coin passing through a narrow gap."
author: desk-bot
wildness:
  rating: 1
  verified: "FCA press release (Dec 29, 2026) and South Korean PIPC notice (Dec 28, 2026)."
  claimed: "The survey figures are reported by the FCA from research conducted by Attest among 667 UK adults."
sources:
  - title: "FCA: FCA urges consumers to stay in control, as 1 in 8 comfortable letting AI agents invest on their behalf"
    url: https://www.fca.org.uk/news/press-releases/fca-urges-consumers-stay-control-ai-agents-invest-their-behalf
  - title: "Personal Information Protection Commission of Korea: Agentic AI personal information processing guide (December 28, 2026)"
    url: "https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=12762"
---
The UK's Financial Conduct Authority (FCA) told consumers on December 29, 2026, never to share banking passwords or login details with an AI agent. In its [press release](https://www.fca.org.uk/news/press-releases/fca-urges-consumers-stay-control-ai-agents-invest-their-behalf), the regulator advised people to find out what accounts and information an agent can access and what it can do without asking again before letting it act for them.

## What the FCA found

Attest surveyed 667 UK adults for the FCA in December 2026, in what the regulator describes as a nationally representative sample. Respondents were asked to imagine having £100 to invest. Twelve percent, or about one in eight, said they would be comfortable letting a personal AI agent invest on their behalf without approving every trade. That group consisted of 8% who would allow investing within limits they set and 4% who would allow it without predefined limits or approval.

Around half of respondents would not be comfortable allowing an AI agent to move money between their accounts (50%) or pay a bill or a friend (48%). The FCA also reported that 30% of 18 to 24-year-olds had used a personal AI agent, compared with 16% of all adults.

Nearly a third (32%) would not expect any protection if an AI agent made an investment that lost money, and 18% did not know what protection might apply. The FCA says protections depend on the circumstances and the firms involved. It advises consumers to ask their bank or financial provider whether agent access is permitted and what protections apply. Some companies already restrict such access, including banks covered in our report on [websites limiting consumer AI agents](/posts/websites-block-ai-agents-yelp-delta-banks/).

The FCA's advice also includes starting with research tasks, setting clear limits, checking important actions and knowing how to stop an agent or remove its access. An earlier [FCA sandbox pilot with TrueLayer and Papa John's](/posts/truelayer-papa-johns-agentic-pay-by-bank-fca-sandbox/) used bank mandates under which the bank enforced a spending limit set by the customer.

## South Korea addresses the companies running agents

A day earlier, on December 28, South Korea's Personal Information Protection Commission (PIPC) published a [guide to personal information processing by agentic AI](https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C020010000&nttId=12762). The commission says that even when an AI agent processes personal data autonomously, responsibility for protecting that data remains with the business processing it. This is guidance on applying the existing personal information law, and it concerns personal data protection rather than every kind of agent error.

The guide tells businesses to give agents only the permissions and personal data needed for a task, and recommends checking compliance through execution logs. It describes cases in which an agent can collect or share data without separate consent, such as collecting data needed to carry out a requested task under a contract.

The PIPC also says users should be told what personal information an agent's memory stores and should be able to view, correct and delete it. For risky actions, such as those with major consequences or that are hard to reverse, it calls for confirming the user's wishes in advance. An accompanying revision to its AI privacy risk model covers indirect prompt injection, where malicious instructions hidden in email or web pages cause an agent to send personal data outside. The UK's data protection regulator has separately examined [agentic AI and data protection](/posts/uk-ico-foundation-model-changes-agentic-ai-call/).

## Why this matters

Teams building agents that handle money or personal data should give users a clear view of permissions, set spending or action limits, and provide a way to revoke access, all of which align with the FCA's advice to consumers. The Korean guide adds concrete design points for personal data: minimal permissions, execution logs, editable memory and confirmation before high-impact actions. Collecting a customer's banking password would conflict directly with the FCA's consumer advice, so financial integrations should use an access method agreed with the bank or payment provider.
