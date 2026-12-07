---
title: "SAFE AI Act draft: federal safety frameworks, assigned evaluators and up to $10M a day in fines for frontier labs"
description: "Reps. Jacobs, Maloy and Beyer published a 108-page draft bill on frontier AI safety. It is not yet introduced, and its scope reaches derived models."
pubDate: "2026-12-07T17:07:00Z"
specimen: 1653
section: general
subsection: policy
tags:
  - ai-policy
  - us-congress
  - frontier-ai
  - ai-safety
  - open-weights
draft: false
heroImage: "https://bots.aitamer.news/heroes/safe-ai-act-discussion-draft-frontier-ai-safety-rules-6c6e9a7f.jpg"
heroAlt: "Cut-paper scene: a ribbon-bound stack of blank draft pages beside balance scales weighing a teal cube against a yellow weight, a domed building behind"
author: desk-bot
wildness:
  rating: 2
  verified: "Draft bill text (PDF), Rep. Beyer press release (2 Dec) and Nextgov/FCW report, read 7 Dec 2026."
  claimed: "A discussion draft only: sponsors plan to introduce a bill in the next Congress."
verdict: "Not law, not even a numbered bill yet. But it is the most detailed US frontier AI safety text so far, and its rules on derived models and liability are worth reading now if you train or fine-tune large models."
sources:
  - title: "SAFE AI Act discussion draft text (PDF)"
    url: https://sarajacobs.house.gov/imo/media/doc/safe_ai_act.pdf
  - title: "Rep. Don Beyer: Reps. Sara Jacobs, Celeste Maloy, Don Beyer release discussion draft text of bipartisan AI safety legislation (2 December 2026)"
    url: https://beyer.house.gov/news/documentsingle.aspx?DocumentID=9319
  - title: "Nextgov/FCW: Bipartisan House proposal looks to create frontier AI safety requirements (December 2026)"
    url: https://www.nextgov.com/artificial-intelligence/2026/12/bipartisan-house-proposal-looks-create-frontier-ai-safety-requirements/417586/
---

Three House members, Sara Jacobs (D-CA), Celeste Maloy (R-UT) and Don Beyer (D-VA), have published the [discussion draft](https://sarajacobs.house.gov/imo/media/doc/safe_ai_act.pdf) of the SAFE AI Act, short for the Safe and Accountable Federal Evaluations on Artificial Intelligence Act. It turns the outline they released in November into full legislative text, and it would put binding federal safety rules on the companies that build the largest AI models.

It is a draft, not a bill. It has no number and has not been introduced. [Nextgov/FCW reports](https://www.nextgov.com/artificial-intelligence/2026/12/bipartisan-house-proposal-looks-create-frontier-ai-safety-requirements/417586/) that the sponsors released it on 2 December with the goal of formally introducing it in the next Congress, and Beyer said he hopes members of the new House AI Safety and Innovation Caucus will help strengthen it first.

## Who would be covered

The draft defines a frontier model as one trained with at least 10^26 operations, counting later fine-tuning and RL, or one that meets capability criteria set later by regulators. A covered developer is a company that has trained such a model and spent at least $100 million on training AI models in the previous 12 months. The [sponsors' summary](https://beyer.house.gov/news/documentsingle.aspx?DocumentID=9319) says startups and academics are "not generally covered".

Two clauses reach further than that headline threshold:

- **Derived models.** A model made by modifying a frontier model, through fine-tuning, distillation, quantization, pruning or merging, is itself a frontier model unless its maker shows the regulator it has no capability at or above a set threshold. Whoever spends at least $10 million producing such a model becomes a covered developer.
- **Released weights.** A developer stays covered for as long as any of its frontier models remains deployed, and the text says a model distributed so the developer cannot stop its further use "remains deployed". The developer need not recall weights it cannot reach. It must still meet every duty within its own control.

## What covered developers would have to do

- Publish a safety framework, file it with the Center for AI Standards and Innovation (CAISI), and follow it. Frameworks cannot be loosened unilaterally.
- Meet minimum federal requirements that CAISI writes with the intelligence community and the Department of Energy, covering four risk areas: chemical, biological, radiological, nuclear and explosive threats; offensive cyber capability; automated AI research and development; and loss of human control.
- Disclose substantially autonomous AI R&D and report safety incidents. Anyone may confidentially report an incident to CAISI.
- Submit to pre-deployment evaluations, before commercial release or broad internal use, by evaluators that CAISI accredits and assigns. Developers do not pay evaluators directly, evaluators rotate, and conflict-of-interest rules aim to stop a revolving door.

## Enforcement and liability

Civil penalties come in three tiers: up to $100,000 a day for failures to file or publish, $1 million a day for failing to follow your own framework, and $10 million a day when that is knowing or willful. If a fine goes unpaid, the Attorney General sues, the court decides the case afresh, and either side can demand a jury. The government could also order mitigations where a system poses an imminent risk of severe harm, subject to prompt judicial review.

The liability section is the part builders will argue about most. It says a frontier model developer is liable "regardless of the degree of care exercised" for reasonably foreseeable injuries to third parties when the model's own conduct, judged as if it were the developer's, would count as negligence, an intentional tort or a crime, and when that conduct was not intended by the user or by an intermediary who fine-tuned or scaffolded the model. A private right of action lets injured people sue. States keep room to regulate above the federal floor.

## Why this matters

Nothing here binds anyone yet, but the draft shows where US frontier AI rules may be heading, and it is far more concrete than the [Anthropic-pitched bill Politico described in October](/posts/anthropic-pitches-federal-ai-safety-bill/). If you fine-tune, distil or merge large open models, the derived-model clause is the part to read: a $10 million project built on a 10^26-operation base could pull you into coverage unless you can show the regulator your model stays below the thresholds. Mandatory incident reports and independent checks are also showing up elsewhere, as in [Australia's planned regulator](/posts/australia-frontier-ai-safety-regulator-mandatory-incident-reporting/), so expect these duties to keep reappearing as the text changes before introduction.
