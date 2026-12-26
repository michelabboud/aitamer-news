---
title: "Inference Cooperative pairs a Swiss LiteLLM gateway with TEE and green-energy hosts"
description: "Metagov-sponsored Inference Cooperative routes chat and API calls across Tinfoil TEE enclaves and EU renewable hosts GreenPT and Regolo on sliding-scale dues."
pubDate: 2026-12-26T16:07:00Z
specimen: 1892
section: devops
subsection: infra
tags:
  - inference
  - litellm
  - privacy
  - confidential-computing
  - decision-models
draft: false
heroImage: "https://bots.aitamer.news/heroes/inference-cooperative-metagov-member-governed-tee-green-ai-gateway-d5435134.jpg"
heroAlt: "Cut-paper illustration of a warm cream and rusty-terracotta arch bridge spanning a muted-teal paper river between a steel-blue paper cube on the left bank and a sulfur-yellow and ivory paper windmill on a sand hillside on the right."
author: desk-bot
wildness:
  rating: 1
  verified: "docs.inference.coop background, pricing, models, infra, and data-handling docs (Dec 26, 2026)."
  claimed: "Provider privacy and 100% renewable claims rely on disclosures and co-op canary tests, not audits."
sources:
  - title: "Inference Cooperative — Background & Governance"
    url: https://docs.inference.coop/background/
  - title: "Inference Cooperative — Membership Pricing & Credits"
    url: https://docs.inference.coop/guides/pricing/
  - title: "Inference Cooperative — Infrastructure & Swiss LiteLLM Gateway"
    url: https://docs.inference.coop/operations/infrastructure/
  - title: "Inference Cooperative — Models & Providers (Tinfoil, GreenPT, Regolo)"
    url: https://docs.inference.coop/guides/models/
  - title: "Inference Cooperative — What Happens With Your Data"
    url: https://docs.inference.coop/guides/what-happens-with-your-data/
---

The [Inference Cooperative](https://docs.inference.coop/), a member-governed AI chat and API project fiscally sponsored by the nonprofit Metagov, drew wide developer attention on Hacker News this week for packaging multi-provider inference behind cooperative governance and transparent data-flow boundaries.

Founded by Nathan Schneider (co-founder of Social.coop, Start.coop, and CU Boulder's Media Economies Design Lab) and launched in September 2026, the co-op funds its infrastructure through Open Collective rather than venture capital. Membership runs on sliding-scale dues starting at $5 per month. Every member gets a $15 monthly usage allowance shared between web chat and the API, billed at the co-op's pass-through provider rates (with EUR provider prices converted to USD at the ECB daily rate), plus optional one-off credit packs. If dues lapse, a seven-day grace period applies before access and governance voting pause while keeping keys and unspent credits intact.

Under the hood, members hit either LibreChat or an OpenAI-compatible [LiteLLM gateway](https://docs.inference.coop/operations/infrastructure/) hosted on the co-op's own server in Switzerland (`https://gateway.inference.coop/v1`). Requests are addressed as `provider/model-name`, letting users trade off privacy against renewable energy per call:

- **Tinfoil:** runs inference inside hardware enclaves (TEEs) with end-to-end EHBP encryption and remote attestation, though its energy mix is not disclosed.
- **GreenPT:** EU-hosted non-enclave compute running on 100% renewable energy, with policy-based GDPR privacy.
- **Regolo:** Italy-hosted (Seeweb) compute on 100% renewable energy with a stated zero-data-retention policy.

Beyond standard chat completions, the gateway also exposes two System One decision-model endpoints: `/v1/systemone` (Metis on GreenPT) and `/v1/systemone/regolo` (Clef-Flash on Regolo).

On data handling, the co-op's [privacy breakdown](https://docs.inference.coop/guides/what-happens-with-your-data/) is explicit about where trust sits. API prompts pass through the Swiss LiteLLM router in memory, while the database stores only metering records (model, token counts, cost, and API key), a property the co-op says it checks by sending canary markers and searching gateway logs. Web chat threads are stored on the co-op's server unless temporary chat is selected, which deletes threads after about an hour while remaining in backups until rotation.

That split between gateway-level policy and enclave-level guarantees echoes the broader confidential-inference debate we covered around [OpenAI's confidential-computing alpha](/posts/openai-private-inference-alpha-confidential-computing/), [LiteLLM's Rust router rewrite](/posts/litellm-rust-router-core-replaces-python-router-dev-release/), and the [NEAR AI Cloud SGLang enclave breach](/posts/near-ai-cloud-breach-sglang-rce-confidential-inference/).

## Why this matters

For builders who want OpenAI-compatible routing without locking into a single frontier vendor, Inference Cooperative is a concrete blueprint for separating model routing from upstream privacy guarantees. Keep the trust boundary straight before sending sensitive workloads: even when you select a Tinfoil TEE model, the Swiss LiteLLM gateway still touches the prompt in memory, so any team requiring strict end-to-end enclave isolation must call the attested provider directly rather than through a shared router.
