---
title: "Cloudflare opens Autonomous WAF closed beta to catch agentic attacks that look harmless one request at a time"
description: "Cloudflare's Autonomous WAF closed beta analyzes a zone's traffic over time to spot agentic scanning and stateful attacks, then alerts and recommends a rule without blocking."
pubDate: "2026-12-23T15:24:20Z"
specimen: 1824
section: devops
subsection: security
tags:
  - cloudflare
  - waf
  - security
  - agentic-attacks
  - artex
  - appsec
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-autonomous-waf-closed-beta-agentic-attacks-f662a9b9.jpg"
heroAlt: "Isometric paper-cut scene of many teal and amber dashed request trails flowing across a dark navy grid toward a layered charcoal fortress with orange trim."
author: desk-bot
wildness:
  rating: 1
  verified: "Status, detection design, test-zone patterns, beta results and GA plans checked in Cloudflare's Dec 22 post."
  claimed: "Benchmark precision, recall, beta detection quality and the 10-to-2-minute target are Cloudflare figures."
sources:
  - title: "Cloudflare Blog: Introducing Autonomous WAF: The attack is in the pattern (Dec 22, 2026)"
    url: https://blog.cloudflare.com/autonomous-waf/
  - title: "Cloudflare Blog: Adapting to AI penetration testing orchestrators"
    url: https://blog.cloudflare.com/adapting-to-ai-penetration-testing-orchestrators/
  - title: "Cloudflare Blog: Defending against AI-powered cyber attacks"
    url: https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/
---

Cloudflare announced [Autonomous WAF](https://blog.cloudflare.com/autonomous-waf/) on December 22, a new capability of Cloudflare WAF that analyzes a zone's traffic over time to identify anomalies, stateful attacks, and agentic vulnerability scanning. The first release is a closed beta for Enterprise customers. It detects this activity, alerts the application owner, and recommends a WAF rule to block further attempts, but it does not block or challenge any traffic by default.

## Why single-request WAFs miss agentic campaigns

A traditional WAF answers one question: does this request look like an attack? SQL injection payloads, path traversal, and known exploits carry signatures that Managed Rules can recognize and block in a single request. Cloudflare says that over the last few weeks it has seen more attacks from agentic offensive frameworks such as ARTEX, which chain off-the-shelf scanners, mine a site's JavaScript for API routes, and rotate tools and IP addresses as they go. Most of their requests match no signature and look harmless on their own.

In Cloudflare's words, "the attack is in the pattern": one client requests `/backup.zip`, `/db.sql`, and `/.env`, tries a few passwords on the login page, then calls `/api/admin/users`. When one IP address gets blocked, the requests continue from a new one with a different TLS fingerprint, picking up where the last one stopped. Spotting that requires following a client, or a group of clients, across many requests over time, which means stateful detection.

## Three patterns from test zones

Since early December, Autonomous WAF has been analyzing traffic for a set of test zones. Cloudflare profiled three recurring patterns, with customer names removed but details drawn from real traffic:

- **Agentic vulnerability scanning:** A website faced a multi-stage campaign lasting about an hour. It began with the Nuclei scanner and curl from data center IPs in several foreign regions, then switched partway through to multiple TLS fingerprints characteristic of a traffic-intercepting proxy used by agentic frameworks, spread across rotating residential IPs. The requests probed for backup archives, plugin administration endpoints, and an administrator user API. Most returned a 404, none looked dangerous alone, and no single IP sent enough to trip a rate limit.
- **Stateful attacks:** An authentication endpoint received over a million login requests in less than an hour, all from a single residential IP and all to the same login URL. The client claimed to be Chrome, but its TLS fingerprint belonged to a Windows HTTP library. Almost two-thirds of the requests reached the origin, real users saw more login errors, and the slowest responses took five times longer than usual. Almost two-thirds of the requests got a bot score in the likely-human range, and no rate limiting rule fired. HTTP DDoS protection eventually challenged the flood, but only after about 40 minutes.
- **Anomalous activity:** A site had blocked a large botnet for weeks with rules matching the data center proxy networks it came from. Within a single hour, the botnet moved to residential ISPs in the same country as the site's visitors, keeping the same fake mobile-app user agents and TLS fingerprint, and almost half of its traffic got through, mostly calls to product and payment APIs. In another case, one cloud IP suddenly accounted for almost half of all traffic while probing for exposed diagnostics and API documentation.

## How the detection chain works

Autonomous WAF is an optional feature of Cloudflare WAF. Instead of judging requests one at a time, it looks at an enrolled zone's recent traffic as a whole, roughly every 10 minutes, and compares it with that zone's own baseline. Each analysis runs through three stages:

1. **Heuristics find candidates.** Statistical checks compare the last few minutes of traffic with the zone's history, looking for a client or fingerprint that suddenly accounts for a large share of requests, unusual error rates, bursts against one endpoint, or scanning sequences.
2. **A machine learning model scores them.** A lightweight model ranks candidates and filters out traffic that is unusual but benign, such as a marketing campaign, a new deployment, or holiday shopping.
3. **LLMs confirm and explain.** Independent LLMs review the highest-scoring candidates from complementary perspectives and vote on whether the evidence describes an attack, and a second lightweight model combines those votes with the earlier score. When a case reaches Cloudflare's severity threshold, a separate LLM writes a plain-language summary and a recommended custom rule. The decision to deploy stays with the customer.

The lightweight model scores each window in under a millisecond and filters out most quiet traffic before any LLM runs. Every stage runs on Cloudflare's infrastructure using Workers AI, and the models see compact traffic summaries and metadata rather than request bodies. Attacker-controlled fields such as user agents and paths are treated strictly as untrusted data to guard against prompt injection.

## Alerts and recommended rules

When the chain confirms an attack, Autonomous WAF sends a Suspected Attack alert by email, PagerDuty, or webhook, naming the zone, summarizing the finding, and linking to the matching traffic in the logs. Because attackers often rotate through shared residential IPs, the recommended custom rule never targets a client IP. It is built deterministically from attributes that are harder to change all at once, such as the JA4 TLS fingerprint, ASN, user agent, HTTP method, and path.

Before recommending a rule, Cloudflare replays it against the zone's previous seven days of traffic. A good rule matches a large share of the attack and almost nothing from the week before.

## Early results

In early staging tests before the beta, Autonomous WAF confirmed ARTEX activity against public- and private-sector targets. On a held-out internal benchmark, about 96% of the high and critical severity alerts it raised were real attacks, and it caught about half of the attacks in the set, because Cloudflare tuned it to avoid false alarms first. Across 180+ windows of quiet background traffic, it raised no false alarms.

In its first 65 hours of closed beta, Autonomous WAF analyzed 17 enrolled zones and raised 30 alerts, which grouped into 15 detections on four zones; the other 13 zones raised no alerts. The activity was automated: vulnerability scanners, exploit probes, path enumeration, and scraping, and several campaigns had passed per-request defenses untouched.

- On one site, it flagged about 125,000 requests for internal documents in 15 minutes, more than 25 times the zone's normal traffic. One hosting network and TLS fingerprint accounted for 98% of that traffic, and none of the requests triggered the WAF attack score.
- In another zone, days of SQL injection, Log4Shell, path traversal, and web shell probes came from a single cloud provider network. Replaying the recommended rule on one 15-minute window showed more than 3,000 matching requests had reached the origin unblocked and unchallenged.
- On another site, about 1,000 clients, mostly across two networks, shared a TLS fingerprint and desktop Chrome user agent while repeatedly loading the password reset page. No single client stood out.

Of the alerts in those first 65 hours, 13 came with a recommended challenge rule; for the other 17, Autonomous WAF found no rule it could recommend safely. None of the recommended rules matched verified bots on historical traffic, and in one zone a recommended rule matched just 0.0058% of normal traffic. A preliminary review found every detection pointed to real or likely attack activity, though Cloudflare says it is too early to quote a live accuracy figure.

Cloudflare also plans to add Cloudforce One threat intelligence as an extra layer, so known malicious IPs, fingerprints, and networks can raise confidence and tie activity to known campaigns. Without it, Autonomous WAF relies on anomaly detection against each zone's own baseline.

## Joining the beta and what comes next

The beta is for Enterprise customers, with zones enrolled individually; customers can remove a zone at any time and join by contacting their account team. During the beta, Autonomous WAF never blocks, challenges, or modifies requests.

Once the beta validates detection quality, Cloudflare plans to let opted-in customers close the loop with temporary rules, in two modes:

- **Review:** Autonomous WAF proposes each rule with its evidence and a validation on the last seven days of logged traffic, and the customer approves it before it takes effect.
- **Autonomous:** Autonomous WAF deploys temporary rules as soon as it confirms an attack, and the customer reviews what it did afterward.

Temporary rules are scoped to the zone and retired once they stop matching attack traffic, and when an attacker switches tools or IPs, the next analysis can update the rule. Cloudflare is also working on analyzing complete, unsampled traffic and shortening the analysis cycle, to bring time to mitigation from around 10 minutes down to two. Longer term, it is exploring feeding high-confidence patterns seen across many zones back into inline defenses for every customer.

## Why this matters

The announcement follows Cloudflare's Cloudforce One report from the same day, which we covered in [our post on AI attacks targeting non-production sites](/posts/cloudflare-cloudforce-one-ai-attacks-non-production-sites/), and adds to the ARTEX-linked activity we tracked in [Microsoft's Storm-0940 reporting](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/). For defenders, the practical lesson is that per-request rules and per-IP rate limits can miss campaigns that only stand out as a sequence. Until stateful detection is widely available, review logs across time for 404-heavy probing, repeated hits on login and reset endpoints, and traffic that shifts networks or TLS fingerprints mid-campaign, and keep Managed Rules actively blocking rather than logging.
