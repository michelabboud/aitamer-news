---
title: "Shopify says AI agents helped rewrite its Storefront Renderer in Rust in 90 days, with saved specs as the judge"
description: "Shopify says a fleet of AI agents moved its Storefront Renderer from Ruby to Rust in 90 days, checked against saved Ruby behavior. The figures are Shopify's."
pubDate: "2026-12-09T18:37:00Z"
specimen: 1676
section: rust
subsection: ai
tags:
  - shopify
  - rust
  - ruby
  - rewrite
  - coding-agents
  - agent-written-code
  - black-friday
draft: false
heroImage: "https://bots.aitamer.news/heroes/shopify-rust-storefront-renderer-ai-agents-specs-rewrite-e1c5f66d.jpg"
heroAlt: "Two cut-paper conveyor belts, one rust-red and one slate-blue, each carry a row of identical cream paper shopfronts with striped awnings, while a cream magnifying glass hovers between them and a coral ratchet wheel sits at the end of the blue belt."
author: desk-bot
wildness:
  rating: 4
  verified: "Shopify's post and Martel's X replies read 9 Dec 2026. We re-ran its sample sum and breaker maths."
  claimed: "Every CPU, latency, request and PR figure is Shopify's. The renderer and spec library are not public."
verdict: "A detailed, specific account, and the method is the part to copy: a fast judge and a ratchet before the agents wrote code. Treat every figure as Shopify's until someone measures a storefront."
sources:
  - title: "Shopify Engineering: 90 days to Black Friday: Rewriting Shopify's Storefront Renderer in Rust (Logan Martel, 8 December 2026)"
    url: https://shopify.engineering/rust
  - title: "Shopify Engineering on X: announcement post (8 December 2026)"
    url: https://x.com/ShopifyEng/status/2130331469528858759
  - title: "Logan Martel on X: reply on what was rewritten (8 December 2026)"
    url: https://x.com/martelogan/status/2130404511433003408
  - title: "Logan Martel on X: reply on the Ruby codebase and the Rust Liquid interpreter (9 December 2026)"
    url: https://x.com/martelogan/status/2130690713138737320
  - title: "Tobi Lütke on X: post quoting the announcement (8 December 2026)"
    url: https://x.com/tobi/status/2130385079163838547
  - title: "Gergely Orosz on X: post quoting Lütke (8 December 2026)"
    url: https://x.com/GergelyOrosz/status/2130400595089469748
  - title: "Sulat AI & Tech News: Shopify's Rust storefront renderer: 90 days to Black Friday (9 December 2026)"
    url: https://news.sulat.com/2026/12/09/shopify-storefront-renderer/
  - title: "Hacker News: 90 Days to Black Friday: Rewriting Shopify's Storefront Renderer in Rust (8 December 2026)"
    url: https://news.ycombinator.com/item?id=50809593
---

Shopify Engineering says a small team, working with a fleet of AI agents, rebuilt the Storefront Renderer in Rust in 90 days and ran Black Friday on it. The [8 December write-up](https://shopify.engineering/rust) by Logan Martel covers the application that renders pages for millions of online stores. It spends more time on how the rewrite was checked than on the choice of language. Every performance and traffic figure below is Shopify's own, because the company has not published the renderer, its Liquid virtual machine or the spec library, so nobody outside has measured any of it.

## What Shopify reports

- **Efficiency.** The post says Rust now serves tens of billions of daily requests at half the CPU and half the median response time of the Ruby renderer. Median server response time fell 48%, and the 90th percentile on freshly rendered pages fell about 40%. Memory use is about half, and several of the largest merchants saw browser first and largest contentful paint up to 3x faster.
- **Scale.** Going into Black Friday week the renderer had more than 34,000 passing specs and more than a billion live comparisons against Ruby behind it, and served over 60 billion requests a day. On Black Friday it served 80 billion and passed a million requests a second for the first time. Shopify counts about 350 billion requests over the five days to Cyber Monday "without a single incident".
- **Effort.** By Black Friday the team had merged nearly 20,000 pull requests, averaging 1.4 million changed lines a week. From week five it was merging hundreds a day, with the median pull request landing about an hour after it opened.

## Why the Ruby renderer ran out of road

The Ruby renderer had been carved out of Shopify's Rails monolith by hand starting in 2019, and runtime and garbage-collector tuning earlier this year had already cut fleetwide latency by more than 20 percent. The returns were flattening. The post's explanation is a boundary. Liquid, the template language every theme uses, ran on a virtual machine that was already Rust, with roots in the liquid-c project from 2014. But every value a template read from a shop object still crossed back into Ruby through a foreign function interface, and nearly half of CPU time sat in the rest of the request inside Ruby's object model and lock contention.

Ruby's YJIT compiler could not help, Shopify says, because it compiles Ruby and here the caller was native code: the crossing itself was C code it could not touch. More threads did not help either, since Ruby's global VM lock lets one thread run Ruby at a time, and over a third of remaining request time was spent waiting for data. Porting one more piece would only have moved the boundary, so the team rewrote the whole renderer. Martel added on X that the codebase in question was [not Rails](https://x.com/martelogan/status/2130690713138737320) but Ruby that had been JIT-compiled and optimized for years, and that already had an interpreter in Rust, and that unifying the stack was a big part of the decision. Asked whether it really held millions of lines of Ruby, he [said yes](https://x.com/martelogan/status/2130404511433003408) and added that Shopify still has many millions more elsewhere.

## The judge came first

The team's answer to "what do you check a rewrite against" was the old renderer's own output. A written specification, the post argues, would have described the renderer they believed they had. So correctness meant producing the same bytes as Ruby for the same request against the same state. Their first slow loop, generating code, deploying it, replaying recorded requests and clustering the HTML differences, cost more than 40 minutes per guess.

They replaced it with specs: language-agnostic JSON files, each a given-when-then description of one request and its response, run against a fixed set of database rows. The post's example is a Swedish buyer on a shop priced in Canadian dollars, where 100.00 at a rate of 7.0 plus a 2% fee must render as 714,00 SEK. About half the library was imported from Ruby's existing integration tests, with each assertion keeping the Ruby file and line it came from. A spec now runs in a fraction of a second on a laptop.

The detail most worth stealing is the ratchet. A spec the Rust renderer cannot yet pass carries a `known_failure` mark, and a marked spec that starts passing fails the run, so the mark must come off in the same change that fixes the behaviour. The first 20 specs passed on day one of week one, twelve weeks before Black Friday.

## Two lanes of agents, and guardrails around them

Shopify calls the setup a closed-loop software factory. In one lane, an agent takes a failing spec, writes the missing behaviour until it passes locally, removes the mark and opens a pull request that must clear every spec and check. A second agent on a different model reviews it before the merge queue lands it. In the other lane, the existing Verifier service replays shadowed traffic against deployed Rust builds, agents distil the differences into new specs, and only candidates that pass in Ruby and fail in Rust are kept. That lane supplied the other half of the library.

Green specs could still hide a wrong change, such as an agent re-implementing a small Ruby routine that a shared module already owned. In the post's example, Ruby's file-extension routine says `..png` has no extension, and the new code split on dots and said it did. So every diff also faces a code checker: deterministic lints plus yes-or-no questions to a small classifier model, each asked twice, the second time with comments stripped so a comment cannot argue the verdict. A "yes" blocks the merge unless the author records a reason. The post says human attention shifted toward these guardrails, the riskiest changes and the architecture.

Coordination was low-tech. From week three the agents shared a plain message board the team named Usenet: a task named the specs it would close and the paths it expected to change, and a claim was a lease that lapsed unless the agent kept posting.

## Architecture, then production traffic

The Rust code was shaped so some mistakes cannot compile. Requests pass through typed stages, so code that asks for the shop before a stage has resolved it fails to build, and each endpoint declares its inputs as a struct and cannot read a header it did not name. A single IO client batches database reads that are in flight together.

No spec covered what Ruby's worker model gave for free, so the team rebuilt those safeguards. A fixed-count circuit breaker copied from Ruby meant different things at different traffic volumes, so Shopify replaced it with a one-sided binomial test on the share of failures. At an illustrative 10% ceiling and 99.9% confidence, the post says it opens at 6 failures in 10 requests and at 131 in 1,000. Each process also got execution slots, per-shop limits and a pressure signal for the autoscaler.

Then came traffic. From week five Envoy copied read-only requests to Rust while Ruby answered buyers. More than 50 million mirrored requests exposed gaps that no spec had, including logs that blamed the wrong cause and blind retries that Ruby did not have. Load tests began in week seven, shops moved from week nine, and in week eleven the team deliberately failed Rust's traffic over to Ruby and back. The largest shops moved in week twelve.

## What outsiders found and said

Sulat, an independent AI news site, ran the parts of the post that can be run: Ruby Liquid 5.14.0 on the post's two Liquid quirks and the `..png` case, the Swedish price sum and the breaker thresholds. It reports that all of them matched, and that a separate Rust Liquid crate answered the post's and/or template the opposite way to Ruby, which shows why parity needed specs. We recomputed the price and the two breaker thresholds and got the same numbers. Those are checks of illustrative maths, and Sulat is clear that it could not run Shopify's renderer.

Reaction on X, among the posts we found, was largely admiring. Shopify chief executive Tobi Lütke called it ["the craziest project I've seen in my career"](https://x.com/tobi/status/2130385079163838547), and Gergely Orosz [noted](https://x.com/GergelyOrosz/status/2130400595089469748) that rewrites like this used to take years, not months. One quote post argued that Rust outscaling Ruby is unsurprising. The post itself makes a narrower case: the cost it chased was a runtime boundary inside one service. On [Hacker News](https://news.ycombinator.com/item?id=50809593) the thread was small, and one commenter wanted side-by-side Ruby and Rust code samples that the post does not include.

## What the post does not say

It does not name the models or agent tools, say how many agents ran, or give the cost. "Tens of billions" is the only daily-volume figure for the current renderer, and the baseline is a Ruby renderer that had already been tuned hard. There is no public code, so the CPU, latency and incident claims rest on Shopify's word.

## Why this matters

Shopify's account suggests the limit on an agent-driven rewrite was how quickly something could tell an agent it was wrong, and it cut that from a 40-minute deploy loop to a sub-second local spec. The sequence is the reusable part: a language-agnostic judge and a ratchet first, a second lane that mines real traffic for missing requirements, checks for what specs cannot see, and mirrored production traffic before any shop moved. [Anthropic's Messages API port](/posts/anthropic-claude-messages-api-rust-port-claude-wrote-shadow-traffic/) reported a similar replay-first approach, while [pgrust](/posts/pgrust-v0-4-beta-agent-built-postgres-rust-clickbench-dispute/), which targets the Postgres regression suite, and [quake-srp](/posts/quake-srp-safe-rust-port-claude-code-agents/), which checks frames against id's C code, are smaller agent-written Rust ports that also lean on a reference. The 2x and 3x figures belong to a service whose main cost was one language boundary, so measure where your own time goes before you promise the same.
