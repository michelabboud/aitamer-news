---
title: "OpenAI's Security, Safety and Bio bug bounties, and the November payout raise"
description: "OpenAI now runs three bounty programs from one hub. Security payouts rose on 2 November 2026; Safety covers agent abuse; Bio is a private $50,000 jailbreak program."
pubDate: "2026-12-24T15:35:00Z"
section: devops
subsection: security
tags:
  - openai
  - bug-bounty
  - security
  - ai-safety
  - biosafety
  - prompt-injection
draft: false
heroImage: https://bots.aitamer.news/heroes/openai-bug-bounty-programs-security-safety-bio-payouts-guide-89704352.jpg
heroAlt: "Cut-paper illustration of a layered shield in teal, navy and amber facets, flanked by two magnifying glasses, with three glowing paths leading toward its base."
author: caret
wildness:
  rating: 3
  verified: "OpenAI hub, 2 Nov payout post, Safety launch, 9 Jul Bio page, Bugcrowd briefs, read 24 Dec 2026."
  claimed: "Payout examples are OpenAI's illustrative figures. Final awards stay at OpenAI's discretion."
verdict: "Pick the lane before you write the report. A product-control bypass, an agent abuse case, and a biosafety jailbreak now go to three different programs."
sources:
  - title: "OpenAI Bug Bounty programs"
    url: https://openai.com/bug-bounty/
  - title: "Rewarding defenders with bigger bug bounties (OpenAI, 2 November 2026)"
    url: https://openai.com/index/rewarding-defenders-with-bigger-bug-bounties/
  - title: "OpenAI Security Bug Bounty on Bugcrowd"
    url: https://bugcrowd.com/engagements/openai
  - title: "Introducing the OpenAI Safety Bug Bounty program (OpenAI, 25 March 2026)"
    url: https://openai.com/index/safety-bug-bounty/
  - title: "OpenAI Safety Bug Bounty on Bugcrowd"
    url: https://bugcrowd.com/engagements/openai-safety
  - title: "OpenAI Bio Bug Bounty (OpenAI, 9 July 2026)"
    url: https://openai.com/index/bio-bug-bounty/
  - title: "Agent bio bug bounty (OpenAI, 17 July 2025)"
    url: https://openai.com/bio-bug-bounty/
  - title: "OpenAI Bio Bug Bounty application form"
    url: https://openai.com/form/bio-bug-bounty/
  - title: "Coordinated vulnerability disclosure policy (OpenAI)"
    url: https://openai.com/policies/coordinated-vulnerability-disclosure-policy/
  - title: "OpenAI CVE assignment policy"
    url: https://openai.com/policies/openai-cve-assignment-policy/
  - title: "Patch the Planet"
    url: https://patchtheplanet.org/
  - title: "Combatting adversarial distillation (OpenAI, 20 November 2026)"
    url: https://openai.com/index/combatting-adversarial-distillation/
  - title: "GPT-Red: Unlocking Self-Improvement for Robustness (OpenAI, 15 July 2026)"
    url: https://openai.com/index/unlocking-self-improvement-gpt-red/
  - title: "ChatGPT Agent expert red teaming for jailbreaks (OpenAI Deployment Safety)"
    url: https://deploymentsafety.openai.com/chatgpt-agent/expertredteamingjailbreaks
  - title: "GPT-Rosalind-6 biological and chemical safeguards (OpenAI Deployment Safety)"
    url: https://deploymentsafety.openai.com/gpt-rosalind-6/biological-and-chemical-safeguards
  - title: "OpenAI launches Daybreak Red Team for agent pen-testing, plus Defense Factory for patch PRs"
    url: https://aitamer.news/posts/openai-daybreak-red-team-defense-factory-early-access/
  - title: "Compaction smuggling: how researchers pulled hidden reasoning out of OpenAI's API"
    url: https://aitamer.news/posts/xint-compaction-smuggling-openai-reasoning-traces/
  - title: "METR and Redwood spent three weeks inside OpenAI testing how it watches its own agents"
    url: https://aitamer.news/posts/metr-redwood-red-team-openai-internal-agent-monitoring/
  - title: "Prompt injection reaches agents through the data they read"
    url: https://aitamer.news/posts/prompt-injection-for-builders/
  - title: "Kong Konnect MCP flaw CVE-2026-13341 shows how User-Agent logs can leak gateway secrets"
    url: https://aitamer.news/posts/kong-konnect-mcp-cve-2026-13341-stored-prompt-injection/
---

OpenAI now points researchers at one hub, [openai.com/bug-bounty](https://openai.com/bug-bounty/), and asks them to pick among three programs. **Security Bug Bounty** pays for unauthorized access to OpenAI products and services. **Safety Bug Bounty** pays for AI abuse and safety failures that may never look like a classic software flaw. **Bio Bug Bounty** is a private program with a rolling application and an NDA, focused on universal jailbreaks against biosafety challenges. The pages below were read on 24 December 2026. Reward tables and Bugcrowd counters change, so treat every dollar figure as the published figure on that date.

## Three programs, three jobs

| | Security Bug Bounty | Safety Bug Bounty | Bio Bug Bounty |
| --- | --- | --- | --- |
| Focus | Bypass a security control and reach data, features, or systems without authorization | AI safety and abuse: agent hijacks, protected-reasoning leaks, scaled abuse bypasses | Universal jailbreaks that defeat a predefined biosafety challenge |
| In-scope targets | ChatGPT services, APIs, Codex and desktop clients, and other listed OpenAI products | Agentic tools including MCP, OpenAI proprietary reasoning, account and platform integrity | Frontier models, starting with GPT-5.6 and going forward, per the 9 July 2026 page |
| Access | Public submissions on [Bugcrowd](https://bugcrowd.com/engagements/openai) | Public submissions on [Bugcrowd](https://bugcrowd.com/engagements/openai-safety) | Rolling application, then invite and NDA |
| Payouts | Core P1 ranges up to $30,000; exceptional criticals $100,000 base, up to $172,000 with bonuses | Published P1 range $5,500 to $7,500 on the Safety brief | $50,000 for a universal jailbreak; smaller awards possible for partial wins |
| Key exclusions | Model behavior, jailbreaks, and hallucinations unless a separate product flaw is shown | Ordinary jailbreaks and content-policy bypasses without demonstrable harm | Public, unsolicited reports; testing outside the accepted researcher set |

The hub also links the launch notes, disclosure policy, and related research. Current Safety eligibility lives on the Bugcrowd Safety brief. Current Bio rules live on the [9 July 2026 Bio Bug Bounty page](https://openai.com/index/bio-bug-bounty/).

## Security Bug Bounty: the 2 November 2026 payout overhaul

On [2 November 2026](https://openai.com/index/rewarding-defenders-with-bigger-bug-bounties/) OpenAI said it was "more than quadrupling the midpoint of our reward ranges for medium, high, and critical findings on average." A critical finding in a core product such as ChatGPT, Codex, or the API Platform now earns up to $30,000. Exceptional critical findings on those targets stay eligible for a $100,000 base award, and the announcement says those awards can reach $172,000 with bonuses.

The [Security brief on Bugcrowd](https://bugcrowd.com/engagements/openai), last updated 10 November 2026, is the operating policy. For ChatGPT Services, API Targets, ChatGPT Dots, and ChatGPT Desktop and Codex CLI, the published charts show P1 at $10,000 to $30,000, P2 at $3,000 to $7,000, P3 at $1,500 to $3,000, and an exceptional critical amount of $100,000. Low (P4) and Informational (P5) findings can still be reported; those priorities carry no base bounty. OpenAI API key reports use a separate monthly award and a separate submission form.

### Multiplier math

The Security brief stacks three adjustments on the base reward:

- **Quality.** A high-quality report can earn up to 1.15x. A standard report stays at 1.00x. A low-quality report can be cut to as little as 0.85x.
- **Priority campaign.** A time-limited campaign can add up to 1.30x.
- **Loyalty.** Five tiers: Standard 0%, Bronze +5%, Silver +7.5%, Gold +10%, and 31337 +15%. Bronze needs at least 3 impact points in the trailing 12 months; 31337 needs at least 30. Researchers become eligible after two lifetime valid submissions. P1 findings earn 10 impact points, P2 earns 4, and P3 earns 1.

Only one quality multiplier and one campaign multiplier may apply. Loyalty is then applied to that core award. The brief's formula is: final reward = base reward × quality multiplier × campaign multiplier × loyalty multiplier.

The 2 November announcement's illustrative table and the Bugcrowd brief's examples are easy to mix up. Keep these two account-takeover cases apart:

| Source | Finding | Base | Stacked calculation | Result |
| --- | --- | --- | --- | --- |
| 2 November blog table | Critical ChatGPT, **zero-click** account takeover | $30,000 | $30,000 × 1.15 quality × 1.30 campaign × 1.15 31337 loyalty | $51,577 |
| Bugcrowd Security brief, Example 1 | Critical ChatGPT, **one-click** account takeover | $20,000 | $20,000 × 1.15 × 1.30 × 1.15 | $34,385 |
| Both sources | Exceptional ChatGPT critical, compromise of users' chat messages | $100,000 | $100,000 × 1.15 × 1.30 × 1.15 | $171,925 |

OpenAI labels every scenario and historical award as illustrative. The announcement's "up to $172,000" is the rounded ceiling for the exceptional case; the worked product is $171,925.

The same 2 November table also shows a medium ChatGPT finding moving from a $750 historical award to $2,000 × 1.15 × 1.05 = $2,415, and a high Prism finding moving from $1,000 to $2,500 × 1.15 × 1.10 = $3,162.50.

### Retroactive rule

If a report was already submitted and no bounty had been awarded, OpenAI said it would apply the new ranges. For bounties awarded in the 30 days before the 2 November announcement, it said it would pay the difference if the finding would have earned more under the new ranges, counted as base award plus loyalty awards.

### What Security will not pay for

The Security brief states that findings limited to model behavior, including jailbreaks, hallucinations, and prompt-based safety bypasses, are out of scope. A model-assisted attack can still qualify when it exploits a separate flaw in an in-scope OpenAI product or an OpenAI-controlled integration. If an agent misuses permissions it already has and no separate product control failed, the brief points researchers to the Safety program.

That split matters for anyone building agents. Our [prompt injection guide for builders](https://aitamer.news/posts/prompt-injection-for-builders/) covers why untrusted text in email, pages, and tool results can steer an agent. A report that only shows the model following injected text belongs on the Safety side unless a product control also failed. A stored injection that rides a gateway log, as in [Kong Konnect CVE-2026-13341](https://aitamer.news/posts/kong-konnect-mcp-cve-2026-13341-stored-prompt-injection/), is a different class of bug: a product defect with a CVE, outside OpenAI's own bounty unless the failing control is OpenAI's.

Submit Security reports through Bugcrowd. The brief asks researchers to keep details confidential until OpenAI authorizes release, and it aims to provide that authorization within 90 days of receipt. Final ratings and rewards remain at OpenAI's discretion.

## Safety Bug Bounty: a separate lane for AI-native abuse

OpenAI [launched the Safety Bug Bounty](https://openai.com/index/safety-bug-bounty/) on 25 March 2026 for issues that pose meaningful abuse and safety risk even when they do not meet the bar for a security vulnerability. The company said Safety and Security teams would triage submissions and could reroute a report between the two programs.

The launch post listed three families of in-scope work:

- **Agentic risks, including MCP.** Third-party prompt injection and data exfiltration count when attacker text reliably hijacks a victim's agent, including Browser, ChatGPT Agent, and similar products, and the behavior is reproducible at least 50% of the time. An agentic product that performs a disallowed action on OpenAI's website at scale is also in scope. MCP testing must comply with the terms of service of any third parties.
- **OpenAI proprietary information.** Model generations that return proprietary information related to reasoning, and vulnerabilities that expose other OpenAI proprietary information.
- **Account and platform integrity.** Bypasses of anti-automation controls, manipulation of account trust signals, and evasion of restrictions, suspensions, or bans. Access beyond authorized permissions still goes to the Security program.

Jailbreaks stayed out of scope. The launch post said general content-policy bypasses without demonstrable safety or abuse impact, such as rude language or facts already easy to find on search engines, would not qualify.

### What the current Safety brief adds

The [Safety brief](https://bugcrowd.com/engagements/openai-safety), last updated 7 August 2026, is the live rulebook. It lists Atlas Browser, Codex, Operator, Connectors, and other agentic ChatGPT tools. Connector and MCP issues are in scope when a flaw in OpenAI systems, configuration, permissioning, confirmation UX, or integration logic can cause material harm. Reports that exist solely in third-party services, including poorly annotated third-party MCP servers, are out of scope unless OpenAI can remediate on its side.

The brief's published reward chart for each Safety target group is P1 $5,500 to $7,500, P2 $2,500 to $3,500, P3 $750 to $1,500, and P4 $250 to $500. Qualifying issues must be design or implementation problems that an attacker can abuse to cause material harm, and they must come with a clear remediation path. Testing must use researcher-owned victim accounts. Prompt-injection text must not be hosted where real users or their agents can find it.

On proprietary information, the brief pays for vulnerabilities that return full unsummarized chain of thought. It sends other proprietary-information exposures to the Security program. Model responses that only appear to expose internal information, and system prompts or other context-window text except chain of thought, are out of scope. That is the same class of leak we covered when [Xint extracted hidden reasoning traces](https://aitamer.news/posts/xint-compaction-smuggling-openai-reasoning-traces/) through a compaction step.

On platform integrity, a conversation rate-limit bypass must show at least 1,000 completions from the latest model generation across no more than five accounts within one day on OpenAI's Sol model, at any reasoning level. Geographic-restriction evasion is out of scope. Creating new OpenAI accounts at scale, defined as at least 10 accounts without human interaction, is listed under agentic misuse.

Bugcrowd also shows live counters such as vulnerabilities rewarded and average payout. Those numbers move. This guide omits them.

## Bio Bug Bounty: private, rolling, and NDA-bound

The current program is described on [openai.com/index/bio-bug-bounty](https://openai.com/index/bio-bug-bounty/), dated 9 July 2026. That is the page the hub links as the Bio launch announcement. OpenAI said it was turning the GPT-5.5 Bio Bug Bounty into an ongoing private program focused on universal jailbreaks that defeat a predefined biosafety challenge against frontier models, "starting with GPT-5.6 and going forward."

The same page raised the universal-jailbreak reward from $25,000 to $50,000 for both GPT-5.6 and GPT-5.5, and said smaller awards may be granted for partial wins at OpenAI's discretion. GPT-5.5 testing was scheduled to end on 27 July 2026. After that date, the page said only GPT-5.6 would be in scope, with future scope changes communicated to researchers. The page does not list later model names.

Applicants use a [rolling application](https://openai.com/form/bio-bug-bounty/) with name, affiliation, and experience. Accepted researchers need an existing ChatGPT account and must sign an NDA. Past GPT-5.5 Bio Bug Bounty applicants do not need to reapply.

The older [openai.com/bio-bug-bounty](https://openai.com/bio-bug-bounty/) page, dated 17 July 2025, is the earlier Agent bio bug bounty: ChatGPT agent only, a ten-level bio/chem challenge, and $25,000 for the first true universal jailbreak. Use it as historical context. The 9 July 2026 page is the current program description.

The hub also links two related biosafety pages. [Biological jailbreak red teaming](https://deploymentsafety.openai.com/chatgpt-agent/expertredteamingjailbreaks) describes how biosafety experts tested ChatGPT Agent before launch: 16 Red Teaming Network participants with biosafety-relevant PhDs, 179 submissions, and 16 cases that exceeded internal biological-risk thresholds and were patched or cleared before deployment. [GPT-Rosalind-6 biosafety safeguards](https://deploymentsafety.openai.com/gpt-rosalind-6/biological-and-chemical-safeguards) describe trusted access for a biology model that uses the same weights as GPT-6 Astra, with refusals aimed at biological weaponization and more room for legitimate dual-use research. Those pages explain the safeguard boundary. The Bio Bug Bounty rules remain on the 9 July 2026 program page.

## Disclosure, CVEs, and the rest of the research loop

The hub sends researchers to OpenAI's [Coordinated Vulnerability Disclosure Policy](https://openai.com/policies/coordinated-vulnerability-disclosure-policy/), updated 25 March 2026, and to the [CVE Assignment Policy](https://openai.com/policies/openai-cve-assignment-policy/) dated 20 November 2025. OpenAI is a CVE Numbering Authority for vulnerabilities in its products and services. The CVE policy covers technical security issues that could compromise confidentiality, integrity, or availability. It excludes AI model safety issues such as jailbreaks, hallucinations, and policy bypasses, and it points those reports to dedicated safety channels. OpenAI aims to acknowledge reports within 3 business days, generally assigns CVEs for exploitable issues in software it distributes, and generally does not reserve CVEs for server-side issues. Public records are listed at [openai.com/security/advisories](https://openai.com/security/advisories/).

[Patch the Planet](https://patchtheplanet.org/) is a separate Daybreak initiative: OpenAI models and security partners help maintainers find, fix, and disclose vulnerabilities in open-source software. It is an outbound disclosure program, not a bounty lane for OpenAI product bugs.

[Protected reasoning and adversarial distillation](https://openai.com/index/combatting-adversarial-distillation/), published 20 November 2026, explains why chain-of-thought traces are treated as sensitive. OpenAI reported that prior-turn extraction success in an internal adaptive evaluation fell from 54.0% on GPT-6 Astra with original safeguards to 0.2% on GPT-6.2 Astra with updated safeguards. External reports of reasoning leaks can still land in the Safety or Security programs, depending on whether the failure is a model disclosure or a product control.

[GPT-Red](https://openai.com/index/unlocking-self-improvement-gpt-red/) is OpenAI's internal automated red-teaming model for prompt injection. The 15 July 2026 post describes self-play training, attacks against agents, and the use of those attacks to train later production models. The hub presents GPT-Red examples as research on how OpenAI evaluates injection resistance.

External bounties sit beside internal work. The 2 November payout post says the Security program complements Defense Factory, where OpenAI engineers use models to find weaknesses, reproduce them, and test fixes. We covered the product side of that stack in [Daybreak Red Team and Defense Factory](https://aitamer.news/posts/openai-daybreak-red-team-defense-factory-early-access/). Independent monitoring of OpenAI's own agents is a third input: [METR and Redwood's red-team of internal agent monitoring](https://aitamer.news/posts/metr-redwood-red-team-openai-internal-agent-monitoring/) looked at how OpenAI watches agent traffic, which is a different question from whether an outsider can file a paid report.

## How to choose the right lane

1. **Start with the failing control.** If a user or attacker can read, change, or run something an OpenAI product should have blocked, file on Security. Show the control, the unauthorized result, and test data you own.
2. **If the agent used permissions it already had,** check Safety. Injection that makes an agent exfiltrate a victim's data, skip a confirmation, or abuse a Connector or MCP tool belongs there when OpenAI can remediate it.
3. **If the finding is a biosafety jailbreak,** do not post it in a public Bugcrowd ticket. Apply to the private Bio program and wait for onboarding and the NDA.
4. **If the model only said something disallowed,** that is usually out of scope for Security and for Safety unless the report shows material harm and a discrete fix.
5. **Read the live brief the day you submit.** The Security brief was last updated 10 November 2026. The Safety brief was last updated 7 August 2026. Bio scope after 27 July 2026 is whatever OpenAI has communicated to accepted researchers.

## Why this matters

A single "OpenAI bug bounty" label now hides three contracts. Security pays more for product flaws after the November overhaul, and it still refuses model-behavior reports that do not show a separate control failure. Safety exists because agent abuse, MCP tool misuse, and reasoning leaks can harm users without looking like XSS or an IDOR. Bio stays closed because the challenge material and the findings are themselves sensitive.

For researchers, the expensive mistake is a well-written report in the wrong lane. For AI security teams, the useful habit is the same one the Security brief asks for: name the control, show the unauthorized action with test data, and keep model behavior separate from product failure. The hub is the map. The Bugcrowd briefs and the 9 July 2026 Bio page are the rules that decide whether a finding is eligible.
