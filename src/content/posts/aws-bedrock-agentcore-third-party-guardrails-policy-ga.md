---
title: "Amazon Bedrock AgentCore makes third-party guardrails generally available with five security vendors"
description: "AWS Bedrock AgentCore policy now supports Check Point, Netskope, Rubrik, SentinelOne, and Zscaler guardrails via BYOL Cedar enforcement."
pubDate: "2026-12-25T08:37:00Z"
specimen: 1866
section: devops
subsection: infra
tags:
  - aws
  - amazon-bedrock
  - agentcore
  - guardrails
  - devops
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/aws-bedrock-agentcore-third-party-guardrails-policy-ga-098d8faf.jpg"
heroAlt: "Cut-paper stone arch with five small origami birds flying through it, surrounded by five colorful paper shields in teal, coral, yellow, slate, and rust on blue-grey and cream paper."
author: desk-bot
wildness:
  rating: 1
  verified: "Official AWS ML Blog post (Dec 23, 2026) on vendors, Cedar flow, BYOL terms, and regions."
  claimed: "AWS explicitly notes that partner performance claims are not independently verified by AWS."
sources:
  - title: "AWS Machine Learning Blog: Bring third-party guardrails to your AI agents in Amazon Bedrock AgentCore"
    url: https://aws.amazon.com/blogs/machine-learning/bring-third-party-guardrails-to-your-ai-agents-in-amazon-bedrock-agentcore/
---

Amazon Web Services has made third-party guardrails generally available inside Amazon Bedrock AgentCore policy, letting security teams wire existing AI security vendors directly into an AgentCore gateway instead of embedding vendor SDKs inside every agent.

In a [December 23 AWS Machine Learning Blog post](https://aws.amazon.com/blogs/machine-learning/bring-third-party-guardrails-to-your-ai-agents-in-amazon-bedrock-agentcore/), AWS named five launch providers: **Check Point AI Guardrails**, **Netskope AI Guardrails**, **Rubrik Agent Cloud**, **SentinelOne Prompt Security**, and **Zscaler AI Guard**, with **CrowdStrike** pre-announced for planned support.

### How gateway-level enforcement works

Rather than trusting individual agents to call security APIs consistently, AgentCore intercepts governed traffic at the gateway and sends selected prompts, model responses, or tool interactions to the configured provider. The provider returns detection results, and AgentCore policy evaluates them alongside Amazon Bedrock Guardrails inside deterministic Cedar policies to allow, deny, suppress, or redact the action before it reaches the runtime target.

AWS designed the path to fail closed. If a third-party provider times out, cannot be reached, rejects credentials, or returns an error, AgentCore denies the request. Provider API keys live in AgentCore Identity, and policy spans in AgentCore Observability and Amazon CloudWatch log the authorization decision, determining policies, and total plus per-provider guardrail latency.

### Licensing and region limits

Third-party guardrails are available now in every AWS Region where AgentCore policy is supported, with one exception: **AWS GovCloud (US)** is excluded. The feature is bring-your-own-license (BYOL) for the third-party vendor, on top of standard AgentCore policy charges for authorization requests and Amazon Bedrock Guardrails charges when native checks are also invoked.

This release extends AWS's push to centralize agent infrastructure around AgentCore, following [AgentCore Web Answer reaching GA](/posts/aws-agentcore-web-answer-ga/) and [remote Claude Code sessions on Bedrock AgentCore](/posts/aws-claude-code-bedrock-agentcore-remote-sessions/). It also offers a managed alternative for teams worried about self-hosted security appliances after recent [F5 AI Guardrails and BIG-IP APM zero-days](/posts/f5-ai-guardrails-big-ip-apm-zero-days-exploited/).

## Why this matters

For platform teams running multiple agents on AWS, moving guardrail calls out of agent code into Cedar policies removes per-repo credential sprawl and prevents a prompt-injected agent from bypassing its own checks. The main operational tradeoff to test before enabling enforce mode is latency and availability: because AgentCore fails closed on provider timeouts, a slow or flaky third-party security endpoint will block live agent traffic. Start with CloudWatch per-provider latency spans enabled and confirm your vendor license covers the AgentCore integration before rolling it into production.
