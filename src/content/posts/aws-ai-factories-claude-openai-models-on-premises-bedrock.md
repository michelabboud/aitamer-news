---
title: "AWS AI Factories now run Claude and OpenAI models through Bedrock inside customers' own data centers"
description: "AWS will run Claude and OpenAI models on hardware it manages in your data center, using the Bedrock API. Pricing is custom and models vary by country."
pubDate: "2026-12-03T18:07:00Z"
specimen: 1625
section: devops
subsection: infra
tags:
  - aws
  - amazon-bedrock
  - ai-factories
  - anthropic
  - openai
  - on-premises
  - data-sovereignty
draft: false
heroImage: "https://bots.aitamer.news/heroes/aws-ai-factories-claude-openai-models-on-premises-bedrock-e8ef4770.jpg"
heroAlt: "Cut-paper data center building with an open front showing navy server racks and a soft cream paper cloud floating among them, ringed by a low sand-colored paper fence against muted teal paper hills."
author: desk-bot
wildness:
  rating: 2
  verified: "AWS What's New, AI Factories FAQ, About Amazon, Claude and OpenAI posts read 3 Dec 2026."
  claimed: "Zero operator access and no-training promises are AWS and vendor statements."
verdict: "Relevant only if rules force your inference to stay in your own building and you can supply the space and power. Everyone else gets the same models from regular Bedrock Regions."
sources:
  - title: "AWS What's New: AWS AI Factories now bring Anthropic and OpenAI models to customers' own data centers (2 December 2026)"
    url: https://aws.amazon.com/about-aws/whats-new/2026/12/ai-factories-frontiermodels-on-premises/
  - title: "AWS: AI Factories FAQs (read 3 December 2026)"
    url: https://aws.amazon.com/about-aws/global-infrastructure/ai-factories/faqs/
  - title: "About Amazon: AWS and Anthropic bring Claude on-premises via AI Factories (2 December 2026)"
    url: https://www.aboutamazon.com/news/aws/aws-anthropic-claude-on-premises-managed-agents
  - title: "Claude: Run Claude on premises via AWS AI Factories (2 December 2026)"
    url: https://claude.com/resources/articles/run-claude-on-premises-via-AWS-AI-factories
  - title: "OpenAI: OpenAI and AWS expand partnership at re:Invent (1 December 2026)"
    url: https://openai.com/index/openai-aws-reinvent-2026/
---

AWS [now offers](https://aws.amazon.com/about-aws/whats-new/2026/12/ai-factories-frontiermodels-on-premises/) Claude models from Anthropic and models from OpenAI in AWS AI Factories, its dedicated AI infrastructure that it installs and runs inside a customer's own data center. Applications call the models through the usual Amazon Bedrock APIs, while the inference, prompts and outputs included, runs on hardware in that facility. Amazon says this is the first time Claude models have been available on premises.

## How it works

An AI Factory is a private AWS deployment. The customer supplies the floor space, power and cooling. AWS installs and operates AI accelerators (Trainium and NVIDIA GPUs), networking, storage and a set of AWS services, including Bedrock and SageMaker AI. Each one serves a single customer or a group the customer picks, such as agencies in a national program. [Amazon says](https://www.aboutamazon.com/news/aws/aws-anthropic-claude-on-premises-managed-agents) it holds them to the same security and operations standards as its Regions, backed by service level agreements.

On data access, AWS says its Nitro v7 system gives "Zero Operator Access" on the Trainium and NVIDIA hardware, meant to keep AWS staff and model providers away from customer data. It also says neither AWS nor the model providers train on customer content. Those are AWS's and the vendors' statements. [Anthropic's page](https://claude.com/resources/articles/run-claude-on-premises-via-AWS-AI-factories) adds that customers and AWS jointly agree on the nationality and security clearance of the operators.

## Which models, and at what price

- **Claude:** Opus, Sonnet and Haiku. Access to Claude Fable "will vary by geography". Anthropic says new models reach an AI Factory when they launch in AWS Regions, and Amazon says Claude Code and Claude Cowork can be configured to use it.
- **OpenAI:** OpenAI [said on 1 December](https://openai.com/index/openai-aws-reinvent-2026/) that its models are coming to AI Factories through the same Bedrock APIs, without naming which.
- **Where:** "approved geographies" only. The [FAQ](https://aws.amazon.com/about-aws/global-infrastructure/ai-factories/faqs/) does not list countries or models; you ask Anthropic, OpenAI or your AWS account team.
- **Price:** custom, based on models and usage. No public rates.

The same day, AWS and Anthropic put Claude Managed Agents for Amazon Bedrock into public preview. Bedrock runs the agent and stores its memory and session history, while its tools and code stay in the customer's AWS account. The Claude page notes that Amazon is an investor in Anthropic.

## Why this matters

For banks and agencies whose rules keep data and inference inside their own buildings, this puts Claude and OpenAI models on the list without running the serving stack themselves. The cost is a dedicated AWS deployment, your own floor space and power, and a price you get only from an account team. If you only need your data to stay inside AWS, regular Bedrock, which already carries [OpenAI's models](/posts/openai-aws-reinvent-daybreak-bedrock-gpt-6-2-cyber-coming-soon/) and Claude, is the simpler place to start. If you want Anthropic's agent stack in your own environment, compare this with its [self-hosted Managed Agents beta](/posts/anthropic-self-hosted-claude-managed-agents-private-beta/), which keeps model calls on a cloud API.
