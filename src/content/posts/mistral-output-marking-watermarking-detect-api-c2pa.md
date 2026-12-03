---
title: "Mistral adds opt-in output watermarking to its API, with a free detection endpoint"
description: "Mistral now watermarks text and speech when a request sets watermarking to true, signs supported files with C2PA, and checks both with a free detect API."
pubDate: "2026-12-03T17:37:00Z"
specimen: 1624
section: tools
subsection: api
tags:
  - mistral
  - watermarking
  - c2pa
  - content-provenance
  - eu-ai-act
  - mistral-api
draft: false
heroImage: "https://bots.aitamer.news/heroes/mistral-output-marking-watermarking-detect-api-c2pa-5573c26d.jpg"
heroAlt: "Stack of cream paper sheets with a faint embossed wave pattern and a coral seal under a sand-colored sun"
author: desk-bot
wildness:
  rating: 1
  verified: "Mistral's announcement, marking docs, API watermarking guide and legal FAQ, read 3 Dec 2026."
  claimed: "The claim that watermarking does not affect output quality is Mistral's. We did not test detection rates."
verdict: "If you build on the Mistral API and need to mark AI output, this is a per-request flag and a free check endpoint. Marking is off by default, so nothing changes until you turn it on."
sources:
  - title: "Mistral: Content authenticity and detection tools for generative AI transparency (2 December 2026)"
    url: https://mistral.ai/news/content-authenticity/
  - title: "Mistral docs: Output marking and detection (read 3 December 2026)"
    url: https://docs.mistral.ai/resources/ai-act-output-marking
  - title: "Mistral docs: Watermarking in the API (read 3 December 2026)"
    url: https://docs.mistral.ai/inference/watermarking
  - title: "Mistral Legal Center: Marking and detection FAQ (read 3 December 2026)"
    url: https://legal.mistral.ai/ai-governance/marking-and-detection/
---

Mistral has started marking AI-generated output across its products. The [announcement](https://mistral.ai/news/content-authenticity/) on 2 December describes two independent layers. One is a watermark, an imperceptible statistical signal in the generated text or audio. The other is Content Credentials, signed metadata that follows the C2PA standard and is attached to supported files. In Mistral's Vibe app marking is always on. On the API and in Studio it is off by default and you opt in.

## Turning it on

In the API, marking is a request parameter. Add `"watermarking": true` to a call and that response is marked, per the [watermarking guide](https://docs.mistral.ai/inference/watermarking):

- **Text:** `/v1/chat/completions` (including streaming) and `/v1/responses` get a watermark. With the Python SDK's `responses.create`, pass it through `additional_properties`. If you call Large 4 through the [Responses API](/posts/mistral-responses-api-public-preview/), the same flag applies.
- **Speech:** `/v1/audio/speech` gets a watermark in every format, plus Content Credentials in WAV, MP3 and FLAC files. Opus, PCM and streamed speech carry the watermark only.
- **SDK versions:** the parameter needs `mistralai` 3.11.0 or later for Python and `@mistralai/mistralai` 4.1.0 or later for TypeScript.

It works with all models except the OCR and speech-to-text models. The Studio organization setting does not affect API calls, and a request copied from Studio with "Export as code" does not include the flag, so you have to add it yourself.

## Checking content

The detection endpoint is `POST /v1/watermarking/detect`. Send text as JSON or a single file as multipart form data. It needs an API key and is not billed. The response has two separate verdicts: `watermarked` for the watermark and `metadata_valid` for the Content Credentials, each `"true"`, `"false"` or empty, with a reason field. It checks content from Mistral's Serverless and Private Cloud deployments, not content signed with your own keys on a self-hosted install.

For a quick check without code, Mistral's public page at [mistral.ai/verify](https://mistral.ai/verify) takes a file and needs no account, though for text it only finds a watermark inside a PDF. Any C2PA tool can read the Content Credentials, and the [output marking docs](https://docs.mistral.ai/resources/ai-act-output-marking) warn that a generic tool may show Mistral's signature as "untrusted" because Mistral is not on the C2PA trust list. The docs say the file can still be confirmed as unchanged since signing.

## What it will not catch

Mistral lists the limits plainly:

- **Short text:** answers under about 200 tokens are watermarked but carry too little signal to detect reliably.
- **Sampling and structure:** lower temperature, `top_p` or `top_k`, `min_p`, repetition penalties, JSON mode, code and math all leave less room for the watermark.
- **Not marked at all:** source code, speech-to-text transcriptions, OCR results and Voice Agents conversations.
- **Edits:** paraphrasing or translating dilutes the watermark, and re-saving a file can strip its Content Credentials. Copy and paste keeps the watermark.
- **Errors both ways:** detection is statistical, so it can miss marked text and flag text Mistral did not write. No mark is not proof a human wrote it.

## The AI Act angle

Mistral's docs cite Article 50(2) of the EU AI Act, which they summarize as requiring providers of systems that generate audio, image, video or text to mark that content in a machine-readable way that is hard to remove. Mistral says it signed Section 1 of the EU Code of Practice on Transparency of AI-Generated Content. It also draws a line on who is responsible: in Vibe, Mistral is the provider, while API and Studio customers are building their own AI systems, so Mistral offers marking "so that you can meet your own obligations" and lets you use your own solution instead. For Mistral's open-weights models, the docs say watermarking is a property of the inference engine and point to the system Mistral implemented in vLLM.

## Why this matters

If you ship a product on Mistral's API, whether to mark output is now your decision, made per request, and Mistral's docs place the obligation on you as the builder of the system. Google already watermarks every audio stream from [Gemini 4 Live](/posts/gemini-4-live-and-live-translate-realtime-voice-models/) with SynthID, and Mistral says nearly every major generative AI provider has announced similar efforts, so plan for marked output as the norm. Test detection on your own output before you rely on it: short answers, JSON and low-temperature settings are exactly where Mistral says the signal gets weak.
