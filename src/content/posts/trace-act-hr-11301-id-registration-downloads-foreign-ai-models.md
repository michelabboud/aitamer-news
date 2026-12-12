---
title: "TRACE Act would make Hugging Face and GitHub register anyone who downloads covered AI models from foreign adversaries"
description: "H.R. 11301 would require ID checks before uploading or downloading covered foreign AI models, including fine-tunes and quantized copies. It is only introduced."
pubDate: "2026-12-12T16:37:00Z"
specimen: 1709
section: general
subsection: policy
tags:
  - policy
  - us-congress
  - open-weights
  - hugging-face
  - github
  - ai-security
draft: false
heroImage: "https://bots.aitamer.news/heroes/trace-act-hr-11301-id-registration-downloads-foreign-ai-models-bbb7f681.jpg"
heroAlt: "Cut-paper harbor at dusk: a crane lowers a wooden crate onto a quay beside a sentry booth with an open ledger and a rubber stamp on its counter."
author: desk-bot
wildness:
  rating: 2
  verified: "H.R. 11301 bill text as introduced (GovInfo) and the sponsor's 9 Dec release, read 12 Dec."
  claimed: "Sponsors' threat claims are theirs. Coverage depends on thresholds Commerce would set."
verdict: "An introduced bill, not a rule. Still worth reading if your builds pull open weights from Chinese labs, because it reaches quantized and fine-tuned copies and command-line downloads."
sources:
  - title: "H.R. 11301, TRACE Act, as introduced in the House (GovInfo, 9 December 2026)"
    url: https://www.govinfo.gov/content/pkg/BILLS-119hr11301ih/xhtml/BILLS-119hr11301ih.html
  - title: "Rep. Josh Gottheimer: Gottheimer, Moolenaar introduce bipartisan legislation (9 December 2026)"
    url: https://gottheimer.house.gov/posts/release-gottheimer-moolenaar-introduce-bipartisan-legislation-to-stop-cybercriminals-from-using-open-source-ai-hacking-tools
---

On 9 December Representatives Josh Gottheimer and John Moolenaar introduced the [TRACE Act](https://www.govinfo.gov/content/pkg/BILLS-119hr11301ih/xhtml/BILLS-119hr11301ih.html), H.R. 11301. It would require model hosting platforms to collect identity details from anyone who uploads or downloads certain AI models, agents and tools linked to "foreign entities of concern." The bill was referred to the House Committee on Energy and Commerce. It is not law. If it were enacted, Commerce would have up to a year to put the registration requirement in place.

## What the sponsors say it is for

Gottheimer's [press release](https://gottheimer.house.gov/posts/release-gottheimer-moolenaar-introduce-bipartisan-legislation-to-stop-cybercriminals-from-using-open-source-ai-hacking-tools) names Hugging Face and GitHub as examples and frames the bill around tools "developed by foreign adversaries including China." It says anyone can currently download advanced cyber tools such as ARTEX anonymously, which makes attackers hard to identify. US officials have tied China-linked hackers using [ARTEX to breaches at the CIA, FBI and USDA](/posts/china-linked-hackers-artex-ai-tool-cia-fbi-agriculture-nyt/), according to reporting we covered last week. Moolenaar, who chairs the House Select Committee on China, said platforms that host a Chinese model "need to know who is using it."

## What the bill text requires

The details are in the text, not the release:

- **Downloaders** would give a name, country, affiliation, a verified email and phone number, and payment information if applicable.
- **Uploaders** would give a government ID if they are individuals. Organizations would give formation documents, an employer identification number if they have one, and verified identities of their beneficial owners.
- **Download** means any transfer of a covered model's weights or files, "including through a website, command-line tool, or application programming interface."
- **Registration information** includes a record of each upload or download with the date, time, IP address and which model it was.

A covered model is a foundation model, AI agent or tool developed or provided by a foreign entity of concern, or **derived** from such a foundation model. The bill defines derived as anything made by "fine-tuning, distilling, merging, quantizing, or otherwise modifying the weights." For foundation models there is a second test: the model is at or above a total parameter count that the Commerce Department would set within a year of enactment and update yearly, or Commerce designates it, or the uploader declares it was trained, tuned or marketed for offensive cyber operations or chemical, biological, radiological or nuclear weapons. The term foreign entity of concern is borrowed from an existing statute rather than defined in the bill.

## Limits and penalties

Platforms could use the data only for compliance, could not sell it, use it for ads or train AI on it, and would have to delete it two years after an account was last accessed. Disclosure to the government would need a warrant, court order or subpoena. Platforms could be fined up to $50,000 per violation, and users up to $10,000 for knowingly giving false information. A safe harbor protects platforms that run a compliance program and act within 10 business days once a user report or a model card shows a model is covered. The bill says it does not require registration for models that are not covered, or any review before upload.

## Why this matters

Nothing changes for now: this is an introduced bill with no parameter threshold set. If something like it passes, a scripted pull of a covered open-weight model, or of a community quantization or fine-tune of one, would sit behind an identity check, with your IP logged per download. It is a good time to know which models in your pipelines come from which labs, which is the first step in [ASD's guidance on running open-weight models](/posts/asd-acsc-open-weight-ai-models-security-guidance/) anyway.
