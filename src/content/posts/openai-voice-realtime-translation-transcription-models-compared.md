---
title: "OpenAI's 7 Voice and Transcription Models Compared"
description: "OpenAI's 7 voice, realtime, translation and transcription models compared: when to use each, prices with worked examples, labs to try, and what developers say."
pubDate: "2026-12-24T10:20:32Z"
specimen: 1844
section: models
subsection: speech
tags:
  - openai
  - voice-models
  - gpt-live-1-2
  - gpt-realtime
  - speech-to-text
  - transcription
  - translation
  - realtime-api
  - comparison
  - voice-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-voice-realtime-translation-transcription-models-compared-8f8401ef.jpg"
heroAlt: "Matte cut-paper scene on deep navy: a coral studio microphone with sulfur-yellow and teal wave ribbons and a cream camera lens at left; two stacked cream and sand speech bubbles crossed by teal and coral ribbons in the center; three transcript strips at right."
author: caret
wildness:
  rating: 3
  verified: "OpenAI model, pricing, changelog, deprecation and guide pages, read 24 Dec 2026"
  claimed: "Partner quotes, competitor translation scores, and developer reports are attributed"
verdict: "Use Live for interruptible calls with optional video, Realtime 2.1 for one-model tools, Transcribe for files, Live-Transcribe for captions, and Translate for live interpretation."
sources:
  - title: "OpenAI docs: Models"
    url: https://developers.openai.com/api/docs/models
  - title: "OpenAI docs: Changelog"
    url: https://developers.openai.com/api/docs/changelog
  - title: "OpenAI docs: GPT-Live-1.2"
    url: https://developers.openai.com/api/docs/models/gpt-live-1.2
  - title: "OpenAI docs: GPT-Live guide"
    url: https://developers.openai.com/api/docs/guides/live
  - title: "OpenAI docs: Realtime WebRTC"
    url: https://developers.openai.com/api/docs/guides/realtime-webrtc
  - title: "OpenAI docs: gpt-realtime-2.1"
    url: https://developers.openai.com/api/docs/models/gpt-realtime-2.1
  - title: "OpenAI docs: Realtime models prompting"
    url: https://developers.openai.com/api/docs/guides/realtime-models-prompting
  - title: "OpenAI docs: Realtime MCP"
    url: https://developers.openai.com/api/docs/guides/realtime-mcp
  - title: "OpenAI docs: Realtime conversations"
    url: https://developers.openai.com/api/docs/guides/realtime-conversations
  - title: "OpenAI docs: gpt-realtime-2.1-mini"
    url: https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini
  - title: "OpenAI docs: gpt-realtime-translate"
    url: https://developers.openai.com/api/docs/models/gpt-realtime-translate
  - title: "OpenAI docs: Realtime translation"
    url: https://developers.openai.com/api/docs/guides/realtime-translation
  - title: "OpenAI Cookbook: Realtime translation guide"
    url: https://developers.openai.com/cookbook/examples/voice_solutions/realtime_translation_guide
  - title: "OpenAI docs: gpt-transcribe"
    url: https://developers.openai.com/api/docs/models/gpt-transcribe
  - title: "OpenAI docs: Speech to text"
    url: https://developers.openai.com/api/docs/guides/speech-to-text
  - title: "OpenAI docs: Realtime transcription"
    url: https://developers.openai.com/api/docs/guides/realtime-transcription
  - title: "OpenAI docs: gpt-live-transcribe"
    url: https://developers.openai.com/api/docs/models/gpt-live-transcribe
  - title: "OpenAI docs: Transcription guide"
    url: https://developers.openai.com/api/docs/guides/transcription
  - title: "OpenAI docs: gpt-realtime-whisper"
    url: https://developers.openai.com/api/docs/models/gpt-realtime-whisper
  - title: "OpenAI docs: Deprecations"
    url: https://developers.openai.com/api/docs/deprecations
  - title: "OpenAI docs: Pricing"
    url: https://developers.openai.com/api/docs/pricing
  - title: "OpenAI docs: Realtime costs"
    url: https://developers.openai.com/api/docs/guides/realtime-costs
  - title: "OpenAI docs: Realtime guide"
    url: https://developers.openai.com/api/docs/guides/realtime
  - title: "OpenAI docs: Voice agents"
    url: https://developers.openai.com/api/docs/guides/voice-agents
  - title: "OpenAI Cookbook: Migrating from Whisper to GPT Transcribe"
    url: https://developers.openai.com/cookbook/examples/migrating_from_whisper_to_gpt_transcribe
  - title: "OpenAI: Introducing GPT-Live-1.2 (18 December 2026)"
    url: https://openai.com/index/introducing-gpt-live-1-2/
  - title: "OpenAI: Introducing GPT-Live-1 in the API (10 September 2026)"
    url: https://openai.com/index/introducing-gpt-live-1-in-the-api/
  - title: "OpenAI community: Introducing GPT-Live-1 in the API"
    url: https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471
  - title: "OpenAI community: GPT-Realtime-2.1 and 2.1 mini"
    url: https://community.openai.com/t/new-realtime-models-on-the-api-gpt-realtime-2-1-and-gpt-realtime-2-1-mini/1385896
  - title: "OpenAI community: Spanish source captions stop in translation"
    url: https://community.openai.com/t/spanish-source-captions-intermittently-stop-while-english-translation-continues-in-realtime-webrtc/1413667
  - title: "OpenAI community: skip speech already in the output language"
    url: https://community.openai.com/t/realtime-translation-api-request-skip-speech-already-in-the-output-language/1435338
  - title: "OpenAI community: prompting gpt-realtime-whisper"
    url: https://community.openai.com/t/is-it-possible-to-whisper-prompt-specific-words-to-the-gpt-realtime-whisper-model/1387943
  - title: "OpenAI community: gpt-live-transcribe no final events"
    url: https://community.openai.com/t/realtime-transcription-problem-gpt-live-transcribe-no-final-events-received/1397959
  - title: "OpenAI community: gpt-live-transcribe deltas stop mid-item"
    url: https://community.openai.com/t/gpt-live-transcribe-deltas-stop-mid-item-with-no-event-and-audio-appended-after-that-is-never-transcribed/1403323
  - title: "OpenAI community: gpt-realtime-whisper rejects turn detection"
    url: https://community.openai.com/t/gpt-realtime-whisper-rejects-turn-detection-despite-docs-showing-it-as-the-canonical-example/1380937
  - title: "eesel AI: GPT-Live-1 review"
    url: https://www.eesel.ai/blog/gpt-live-1-review
  - title: "Desh: Dissecting GPT-Live"
    url: https://desh2608.github.io/2026-09-11-dissecting-gpt-live/
  - title: "Hacker News: GPT-Live-1.2"
    url: https://news.ycombinator.com/item?id=50953208
  - title: "Hacker News: GPT-Live-1 API"
    url: https://news.ycombinator.com/item?id=49653985
  - title: "Reddit: first impression of ChatGPT Live 1"
    url: https://www.reddit.com/r/ChatGPT/comments/1urbi7l/my_first_impression_of_the_new_chatgptlive1/
  - title: "Speko: GPT-Realtime-2.1 mini latency benchmark"
    url: https://speko.com/blog/gpt-realtime-2-1-mini-fastest
  - title: "benchr: GPT-Realtime-2.1 review"
    url: https://benchr.org/articles/gpt-realtime-2-1-review
  - title: "LiveLingo: 2026 translation benchmark"
    url: https://www.livelingo.io/research/benchmark-2026
  - title: "VoiceFrom: live translation head-to-head"
    url: https://voicefrom.ai/blog/live-translation-head-to-head-benchmark/
  - title: "XiaoHu.AI: OpenAI transcription models"
    url: https://xiaohu.ai/en/article/openai-transcription-models/
  - title: "BuildFastWithAI: gpt-transcribe review"
    url: https://www.buildfastwithai.com/blogs/gpt-transcribe-review
---

OpenAI's [models index](https://developers.openai.com/api/docs/models) groups seven current voice and transcription models in two specialized lists. Four sit under voice and speech: GPT-Live-1.2, GPT-Realtime-2.1, GPT-Realtime-2.1 mini, and GPT-Realtime-Translate. Three sit under transcription: GPT-Transcribe, GPT-Live-Transcribe, and GPT-Realtime-Whisper. Older names such as `whisper-1`, `gpt-4o-transcribe`, and the standalone TTS models remain on the [deprecations page](https://developers.openai.com/api/docs/deprecations), with shutdowns in January and February 2027.

Facts below come from OpenAI's developer docs, pricing, changelog, deprecations page, and launch posts as read on 24 December 2026. Community reports, partner quotes, and competitor benchmarks are labeled. Lab snippets were copied from OpenAI's documentation, checked against those docs, and left unrun: no live API key was used. Recheck the linked pages before you ship.

Related coverage: [GPT-Live-1.2's launch](/posts/openai-gpt-live-1-2-full-duplex-video-voice-model/), the [27 October OpenAI versus Gemini voice comparison](/posts/ai-voice-models-openai-vs-gemini-tts/), the [TTS shutdown note](/posts/openai-tts-models-deprecated-realtime-mini/), and [how a voice agent turns speech into a spoken answer](/posts/voice-agent-pipeline-explained/).

## The seven models at a glance

| Model ID | OpenAI's one-line role | Released | Status on 24 Dec 2026 |
| --- | --- | --- | --- |
| `gpt-live-1.2` | Full-duplex voice model with live video input | 18 Dec 2026 | Current Live model |
| `gpt-realtime-2.1` | Reasoning model with tool use | 6 Jul 2026 | Current Realtime speech-to-speech model |
| `gpt-realtime-2.1-mini` | Reasoning model with tool use | 6 Jul 2026 | Lower-cost Realtime model; named TTS replacement |
| `gpt-realtime-translate` | Streaming speech-to-speech translation | 7 May 2026 | Current interpreter model |
| `gpt-transcribe` | High-accuracy speech-to-text for files and Realtime input | 28 Jul 2026 | Recommended start for file transcription |
| `gpt-live-transcribe` | Low-latency speech-to-text for realtime transcription | 28 Jul 2026 | Recommended start for realtime transcription |
| `gpt-realtime-whisper` | Streaming speech-to-text for realtime transcription | 7 May 2026 | Still listed; not the recommended start for a new transcription integration |

The [changelog](https://developers.openai.com/api/docs/changelog) dates Translate and Realtime-Whisper to 7 May 2026, Realtime 2.1 and mini to 6 July (the community announcement said p95 latency fell "by at least 25% across Realtime voice models through improved caching"), Transcribe and Live-Transcribe to 28 July, GPT-Live-1 API availability to 10 September, and GPT-Live-1.2 to 18 December.

`gpt-realtime-whisper` remains listed. The transcription overview says existing integrations can use it where supported, and that it is not the recommended starting model for a new transcription integration. Start new live captions with `gpt-live-transcribe` and new files with `gpt-transcribe`.

Context window, max output, and knowledge cutoff are unpublished for `gpt-live-1.2`, `gpt-transcribe`, and `gpt-live-transcribe`. Realtime 2.1 and mini publish 128,000 context, 32,000 max output, and a 30 September 2024 cutoff. Translate and Realtime-Whisper publish 16,000 / 2,000 and the same cutoff. On six model pages the Endpoints table looks generic; use the guides below.

## Three voice architectures

OpenAI's [voice agents guide](https://developers.openai.com/api/docs/guides/voice-agents) lists three spoken-agent designs.

**Full-duplex Live, with optional video.** `gpt-live-1.2` listens while it speaks. Callers can share a camera or a screen. GPT-Live holds the conversation. A backend handles delegated tasks such as looking up an order. Video is input only. See the [GPT-Live-1.2 launch note](/posts/openai-gpt-live-1-2-full-duplex-video-voice-model/) and Google's [Gemini Live Duplex 1](/posts/google-gemini-live-duplex-1-full-duplex-gemini-live-1-realtime-voice-models/).

**Turn-based Realtime speech-to-speech, with tool use.** `gpt-realtime-2.1` or mini hears, reasons, calls tools, and speaks in one session. Server voice-activity detection is on by default. Barge-in uses `interrupt_response`. The caller can interrupt; the model still waits for a turn. See [how voice agents decide you are done speaking](/posts/turn-taking-in-voice-agents/). Realtime sessions cap at 60 minutes.

**A chained STT, LLM, and TTS pipeline.** Transcribe with `gpt-live-transcribe` or `gpt-transcribe`, send text to a language model, then speak the result. Use this when the text in the middle must be logged, moderated, or rewritten. The cost is more moving parts and more turn-taking latency. The [pipeline explainer](/posts/voice-agent-pipeline-explained/) covers that chain.

[WebRTC and WebSockets carry voice audio differently](/posts/webrtc-vs-websockets-for-voice/). OpenAI recommends WebRTC for browser Live and Realtime sessions. Servers often use WebSocket. SIP covers telephony.

## Model-by-model deep dive

### GPT-Live-1.2 (`gpt-live-1.2`)

The [model page](https://developers.openai.com/api/docs/models/gpt-live-1.2) and [Live guide](https://developers.openai.com/api/docs/guides/live) describe a full-duplex voice model. Modalities: text and audio in and out; video in only.

Live API: `v1/live/sessions`. WebRTC is recommended (`POST /v1/live/sessions` with `session` and `transport: {type:"webrtc", sdp}`). WebSocket: `wss://api.openai.com/v1/live/sessions`, `session.start` first. SIP plus a sideband WebSocket are supported. Responses delegation runs an OpenAI Responses model; client delegation uses your own service. Function calling works through delegation.

18 December controls: `session.speech_eagerness` (`"low"`, `"high"`, default `"medium"`), `session.audio.output.voice` (ten new voices; launch post says 40 API voices), prompt-to-voice, and `include_input_audio`. Camera and H.264 video share the WebRTC connection; `sender.replaceTrack` toggles video. OpenAI says frames are sampled and resized, and brief movements or small text may be missed.

Billing is per session minute, charged per second. A WebRTC create bills 15 seconds up front, credited against duration. Muting leaves the session active. Standby is WebRTC-only. Backend bills separately. Context, max output, and cutoff are unpublished. Reported migration failures: goodbye without hang-up delegation, empty `response.done.output`, duplicate `response.completed`, missing `session.update` / `response.cancel`.

### GPT-Realtime-2.1 (`gpt-realtime-2.1`)

The [model page](https://developers.openai.com/api/docs/models/gpt-realtime-2.1) says 2.1 improves alphanumeric recognition, silence and noise handling, and interruption behavior over GPT-Realtime-2, with configurable reasoning, instruction following, and tool use.

Modalities: text, audio, and image in; text and audio out. No video. Context 128,000, max output 32,000, cutoff 30 September 2024. Start at `reasoning.effort: "low"` ([prompting guide](https://developers.openai.com/api/docs/guides/realtime-models-prompting)); higher effort can raise latency and output tokens. Endpoints: `/v1/realtime` over WebRTC, WebSocket, or SIP. Server VAD is default; `semantic_vad` is available. Function calling and remote MCP are supported ([MCP guide](https://developers.openai.com/api/docs/guides/realtime-mcp)). Structured outputs are unsupported. OpenAI recommends voices `marin` or `cedar`; the voice cannot change after first audio.

The [conversations guide](https://developers.openai.com/api/docs/guides/realtime-conversations) caps a session at 60 minutes. Rate limits: Free unsupported; Build 400 RPM / 200,000 TPM; Launch 10,000 / 4,000,000; Grow 20,000 / 15,000,000. The Features table's "Streaming: Not supported" is a Responses or Chat flag; Realtime streams audio by design. July-thread reports cite instruction leakage and commentary. Speko, a voice-gateway vendor, measured about twice the latency of original `gpt-realtime`.

### GPT-Realtime-2.1 mini (`gpt-realtime-2.1-mini`)

The [mini page](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini) calls it a distilled, lower-cost realtime model. Specs and rate limits match 2.1. Mini is the named replacement for `tts-1`, `tts-1-hd`, and `gpt-4o-mini-tts` on 6 January 2027, and it does not run on `/v1/audio/speech` ([our note](/posts/openai-tts-models-deprecated-realtime-mini/)). OpenAI says mini is weaker at instruction following and function calling. A SIP report said 2.1-mini stopped calling tools where `gpt-realtime-mini` did.

### GPT-Realtime-Translate (`gpt-realtime-translate`)

The [model page](https://developers.openai.com/api/docs/models/gpt-realtime-translate), [guide](https://developers.openai.com/api/docs/guides/realtime-translation), and [Cookbook](https://developers.openai.com/cookbook/examples/voice_solutions/realtime_translation_guide) describe a streaming interpreter: translated audio and transcript deltas while source audio is still arriving. Audio in; audio and text out. Context 16,000, max output 2,000. Endpoint `/v1/realtime/translations` over WebSocket or WebRTC. Target: `session.audio.output.language`. Cookbook: 70+ input languages and 13 outputs (Spanish, Portuguese, French, Japanese, Russian, Chinese, German, Korean, Hindi, Indonesian, Vietnamese, Italian, English).

No turns, tools, prompts, glossary, or voice choice. Stream continuously, including silence. Output is 200 ms PCM16. End with `session.close`. It tries not to translate speech already in the output language, which can gap code-switched audio. Source captions use `gpt-realtime-whisper`. Rate limits: Build 200, Launch 650, Grow 850 audio-minutes per minute. Price $0.034/min. It replaces `/v1/audio/translations` on 26 February 2027; a model-ID swap does not migrate that endpoint.

### GPT-Transcribe (`gpt-transcribe`)

Start files with `gpt-transcribe` ([model](https://developers.openai.com/api/docs/models/gpt-transcribe), [speech-to-text](https://developers.openai.com/api/docs/guides/speech-to-text), [realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription)). Files go to `POST /v1/audio/transcriptions`, up to 25 MB (flac, mp3, mp4, mpeg, mpga, m4a, ogg, wav, webm). `stream=true` emits deltas. Committed-turn Realtime use is WebSocket only, after `input_audio_buffer.commit`. Send `prompt`, `keywords`, and plural `languages` (not `language`). Codes include `yue`, `cmn`, `zh-cn`, `zh-tw`, `zh-hk`. Response: `{"text": ..., "languages": [{"code": "fr"}]}`. Context and cutoff unpublished. Rate limits: Build 5,000 RPM / 2,000,000 TPM; Launch 10,000 / 10,000,000; Grow 30,000 / 150,000,000. Price $0.0045/min from the model page; the pricing table omits it. No diarization, timestamps, or srt/vtt. Keywords can insert unspoken terms.

### GPT-Live-Transcribe (`gpt-live-transcribe`)

Recommended for realtime transcription ([model](https://developers.openai.com/api/docs/models/gpt-live-transcribe), [guide](https://developers.openai.com/api/docs/guides/transcription)). Connect to `wss://api.openai.com/v1/realtime?intent=transcription` with no `model` in the URL, then `session.update` with `type: "transcription"`. Default audio in the examples is 24 kHz mono PCM16. Turn detection is unsupported: set `turn_detection` to `null` and commit from client VAD. `delay` is `minimal` through `xhigh`; OpenAI gives no milliseconds per level. No timestamps, speaker labels, confidence, or detected-language predictions. Match `.completed` events by `item_id`; they can arrive out of order. Rate limits: Build 2,000 RPM / 210,000 TPM; Launch 10,000 / 600,000; Grow 10,000 / 780,000. Price $0.017/min. Context unpublished.

A 5 October 2026 report: a 70.1 s Cantonese clip sent as one uncommitted item stopped deltas at 60.6 s with no error and lost the tail. Committing every 15 s produced full transcripts. An 82 s English clip was complete. No OpenAI resolution was visible. Commit on a timer as well as on silence.

### GPT-Realtime-Whisper (`gpt-realtime-whisper`)

The [model page](https://developers.openai.com/api/docs/models/gpt-realtime-whisper) lists streaming speech-to-text, 16,000 context, 2,000 max output. `turn_detection` must be `null`. Staff said on 29 July 2026 that it does not support steering. Keep it for existing streams and translation source captions. Rate limits: Build 350, Launch 1,000, Grow 1,300 audio-minutes per minute. Price $0.017/min from the model page; the pricing table omits it. It rejects `server_vad` and is not the recommended start for new work.

## When to use what

| Need | Pick | Why | Watch out for |
| --- | --- | --- | --- |
| Interruptible agent; camera or screen; existing backend | `gpt-live-1.2` | Full duplex; delegates tools; only one of the seven with live video; per-second billing | Two-part control; goodbye flows can skip delegation; backend cost separate; video may miss motion or small text |
| One-model speech-to-speech with tools and MCP | `gpt-realtime-2.1` | Hears, reasons, calls tools, and speaks; reasoning effort; image input | Token cost grows with history; higher effort adds latency; turn-based barge-in |
| Same job, cheaper or higher volume; TTS migration | `gpt-realtime-2.1-mini` | About one-third of 2.1's audio token price | OpenAI says weaker instruction following and function calling |
| Live speech translation plus captions | `gpt-realtime-translate` | Continuous interpreter; 70+ inputs to 13 outputs | No tools, prompts, glossaries, or voice choice; same-language gaps; one session per language and direction |
| Files, archives, post-call QA, detected languages | `gpt-transcribe` | $0.0045/min; recommended for files; returns languages | 25 MB cap; no diarization, timestamps, or srt/vtt |
| Live captions with vocabulary hints | `gpt-live-transcribe` | Recommended for live audio; tunable `delay` | No server VAD; no timestamps, speakers, or confidence; stall report on long uncommitted items |
| Existing streams, or translation source captions | `gpt-realtime-whisper` | Same $0.017/min; still supported | Not recommended for new work; no steering; no VAD |

Recipes:

1. **GPT-Live plus a backend.** `gpt-live-1.2` talks; a Responses model or your service does the work. Use for phone, support, and camera help.
2. **Realtime speech-to-speech.** `gpt-realtime-2.1` or mini runs conversation and tools in one session. Optionally add `gpt-transcribe` for committed-turn user transcripts.
3. **Chained pipeline.** Transcribe, then a text model, then speech out, when the middle text must be logged or rewritten.
4. **Translation plus captions.** `gpt-realtime-translate` for translated audio, `gpt-realtime-whisper` for source captions.
5. **Meeting capture.** Record, then `gpt-transcribe` with keywords; or `gpt-live-transcribe` for live captions. Speaker labels still depend on the deprecated diarize model until 26 February 2027.

## Pricing and worked cost math

Rates from the [pricing page](https://developers.openai.com/api/docs/pricing) and model pages, checked 24 December 2026:

| Model | Billing unit | Rates |
| --- | --- | --- |
| `gpt-live-1.2` | Session minute, billed per second | Active audio $0.05/min; with video $0.07/min ($0.05 + $0.02, only while video is shared); standby $0.02/min. Backend billed separately. |
| `gpt-realtime-2.1` | Tokens, per 1M | Audio in $32.00, cached $0.40, out $64.00. Text in $4.00, cached $0.40, out $24.00. Image in $5.00, cached $0.50. |
| `gpt-realtime-2.1-mini` | Tokens, per 1M | Audio in $10.00, cached $0.30, out $20.00. Text in $0.60, cached $0.06, out $2.40. Image in $0.80, cached $0.08. |
| `gpt-realtime-translate` | Audio minute | $0.034/min |
| `gpt-transcribe` | Audio minute | $0.0045/min (model page; omitted from the pricing table) |
| `gpt-live-transcribe` | Audio minute | $0.017/min |
| `gpt-realtime-whisper` | Audio minute | $0.017/min (model page; omitted from the pricing table) |

The [Realtime costs guide](https://developers.openai.com/api/docs/guides/realtime-costs) counts user audio at 1 token per 100 ms (600/min) and assistant audio at 1 token per 50 ms (1,200/min). History is re-sent on every response. Caching is automatic and best-effort. Input transcription bills separately. Translation and transcription bill by duration.

Derived 2.1 audio rates: user $0.0192/min, assistant $0.0768/min, cached user audio $0.00024/min. Mini: user $0.006, assistant $0.024, cached user $0.00018.

**A 10-minute support call.** Ten turns, 30 s user and 30 s assistant each, plus 800 instruction tokens re-sent every turn. Tools and separate input transcription excluded. User audio: 3,000 full-price tokens and 13,500 re-sent. Assistant audio re-sent as input: 5,400 full price, 21,600 cached. Assistant output: 6,000. Instructions: 800 full price, 7,200 cached. Uncached audio input across turns: 43,500.

| Setup | Cost for the 10-minute call |
| --- | --- |
| `gpt-realtime-2.1`, no cache hits | 43,500 x $32/1M + 6,000 x $64/1M + 8,000 x $4/1M = **$1.81** |
| `gpt-realtime-2.1`, re-sent input cached | **$0.67** |
| `gpt-realtime-2.1-mini`, no cache hits | **$0.56** |
| `gpt-realtime-2.1-mini`, cached | **$0.22** |
| Naive once-per-second bill for 2.1 | $0.48, which undercounts because history is re-sent |
| `gpt-live-1.2`, 10 active voice minutes | **$0.50** plus backend |
| `gpt-live-1.2`, 8 active + 2 standby | **$0.44** plus backend |
| `gpt-live-1.2`, camera on throughout | **$0.70** plus backend |
| Live plus `gpt-transcribe` input transcription | **+$0.045** |

OpenAI's cost-guide example: a two-minute active call with one minute of video costs $0.12 before backend charges.

On 2.1 the uncached bill is about 2.7 times the cached bill here. Cached output audio is the largest line. Live is predictable per minute and adds backend cost. Cache busters: editing earlier items, changing instructions or tools mid-session, and truncation. A `retention_ratio` below 1.0, for example 0.8, reduces truncation.

**The 80 times cached-audio discount.** One minute of user audio is 600 tokens. Uncached: $0.0192 each re-send. Cached: $0.00024, 80 times cheaper. Over the 10-turn call, 13,500 re-sent user-audio tokens plus 21,600 re-sent assistant-audio tokens cost $1.123 uncached versus $0.014 cached.

**One hour of meeting transcription.** File `gpt-transcribe`: **$0.27**. Live `gpt-live-transcribe` or `gpt-realtime-whisper`: **$1.02**. Live is about 3.8 times the file price. If nobody needs captions during the meeting, record it and transcribe afterwards. A 40-hour archive is about $10.80 with `gpt-transcribe`. A third-party review states the same as under $11.

**One hour of live translation.** One direction: **$2.04**. Two-way, one session per direction: **$4.08**. Three output languages: **$6.12**. Source captions with `gpt-realtime-whisper`: +$1.02 per hour per source stream. Our [3 December Gemini note](/posts/gemini-4-live-and-live-translate-realtime-voice-models/) listed Google Live Translate at about $0.037/min, roughly $2.22/hour. That Google price was not rechecked on 24 December.

## Hands-on labs

These six labs are copied from OpenAI's live docs on 24 December 2026, checked against those docs, and unrun: no live API key was used. Keep your own OpenAI API key on the server. Browsers should use short-lived client secrets. None of these seven models is on the Free tier.

### Lab 1: File transcription with gpt-transcribe

Docs: [speech to text](https://developers.openai.com/api/docs/guides/speech-to-text).

```bash
curl https://api.openai.com/v1/audio/transcriptions \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -H "Content-Type: multipart/form-data" \
  -F model="gpt-transcribe" \
  -F file="@/path/to/file/meeting.wav" \
  -F 'prompt=A customer support call about a premium plan and account AC-42.' \
  -F 'keywords[]=premium plan' \
  -F 'keywords[]=AC-42' \
  -F 'keywords[]=billing' \
  -F 'languages[]=en' \
  -F 'languages[]=fr'
```

```python
from openai import OpenAI
client = OpenAI()
with open("meeting.wav", "rb") as audio_file:
    transcription = client.audio.transcriptions.create(
        model="gpt-transcribe",
        file=audio_file,
        prompt="A customer support call about a premium plan and account AC-42.",
        extra_body={"keywords": ["premium plan", "AC-42", "billing"], "languages": ["en", "fr"]},
    )
print(transcription.text)
```

```javascript
import fs from "fs";
import OpenAI from "openai";
const openai = new OpenAI();
const transcription = await openai.audio.transcriptions.create({
  file: fs.createReadStream("fixtures/audio.wav"),
  model: "gpt-transcribe",
});
console.log(transcription.text);
```

Expected shape: `{"text": "Bonjour, pouvez-vous m'entendre ?", "languages": [{"code": "fr"}]}`. Add `stream=true` for `transcript.text.delta` and `transcript.text.done`. See the [Whisper migration notebook](https://developers.openai.com/cookbook/examples/migrating_from_whisper_to_gpt_transcribe).

### Lab 2: Live captions with gpt-live-transcribe

Docs: [realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription).

1. Connect to `wss://api.openai.com/v1/realtime?intent=transcription` with `Authorization: Bearer $OPENAI_API_KEY`. Omit `model` from the URL.
2. Configure:

```json
{
  "type": "session.update",
  "session": {
    "type": "transcription",
    "audio": {
      "input": {
        "format": { "type": "audio/pcm", "rate": 24000 },
        "transcription": {
          "model": "gpt-live-transcribe",
          "prompt": "A customer support call about a premium plan and account AC-42.",
          "keywords": ["premium plan", "AC-42", "billing"],
          "languages": ["en", "fr"],
          "delay": "low"
        },
        "turn_detection": null
      }
    }
  }
}
```

3. Stream base64 mono PCM16 at 24 kHz with `input_audio_buffer.append`.
4. On each client-detected turn end, send `input_audio_buffer.commit`.
5. Read deltas and `.completed` events, matching on `item_id`.

Browser: mint a secret with `POST https://api.openai.com/v1/realtime/client_secrets` and body `{"session":{"type":"transcription","audio":{"input":{"transcription":{"model":"gpt-live-transcribe"}}}}}`, then connect over WebRTC.

### Lab 3: Committed-turn transcription

Same WebSocket as Lab 2, with `"model": "gpt-transcribe"` and `"turn_detection": null`. Transcription starts after commit; the completion event includes detected `languages`. WebSocket only.

Existing `gpt-realtime-whisper` apps use the same shape with `"model": "gpt-realtime-whisper"` and `turn_detection` null. Staff confirmed VAD is unsupported.

### Lab 4: Speech-to-speech agent with gpt-realtime-2.1 or mini

Docs: [Realtime guide](https://developers.openai.com/api/docs/guides/realtime).

```javascript
import { RealtimeAgent, RealtimeSession } from "@openai/agents/realtime";

const ephemeralKey = process.env.OPENAI_REALTIME_EPHEMERAL_KEY; // minted by your server
const agent = new RealtimeAgent({ name: "Assistant", instructions: "You are a helpful voice assistant." });
const session = new RealtimeSession(agent, { model: "gpt-realtime-2.1" }); // or "gpt-realtime-2.1-mini"
await session.connect({ apiKey: ephemeralKey });
```

WebRTC ([guide](https://developers.openai.com/api/docs/guides/realtime-webrtc)): server `POST /v1/realtime/client_secrets` with `{"session":{"type":"realtime","model":"gpt-realtime-2.1","audio":{"output":{"voice":"marin"}}}}`. Browser: `RTCPeerConnection`, mic track, `oai-events` data channel, then `POST /v1/realtime/calls` with the SDP offer.

Server WebSocket: `wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1`, then `session.update` with `"type": "realtime"`. Function tools use `"type": "function"`. Remote MCP tools use `"type": "mcp"`.

### Lab 5: Full-duplex GPT-Live-1.2 with optional live video

Docs: [WebRTC](https://developers.openai.com/api/docs/guides/realtime-webrtc) and [Live](https://developers.openai.com/api/docs/guides/live).

```javascript
const result = await client.live.create({
  session: {
    model: "gpt-live-1.2",
    instructions:
      "Be concise. Answer questions about the camera view directly. If you cannot see a detail, ask for a closer look. Delegate requests that need web search to the backend.",
    delegation: {
      type: "responses",
      responses: {
        model: "gpt-6-luna",
        instructions: "Use web search when current facts are needed. Return concise, grounded results for a spoken conversation.",
        tools: [{ type: "web_search" }],
        tool_choice: "auto",
      },
    },
  },
  transport: { type: "webrtc", sdp: request.body.sdp },
});
```

Browser: `connection.addTransceiver("video", { direction: "sendonly" })` before `createOffer()`. After `session.started`, `sender.replaceTrack(videoTrack)` from a user action; `replaceTrack(null)` stops. Screen share: `getDisplayMedia({ video: true, audio: false })`.

WebSocket: `wss://api.openai.com/v1/live/sessions`, then:

```json
{
  "type": "session.start",
  "event_id": "event_start",
  "session": {
    "model": "gpt-live-1.2",
    "instructions": "Be concise. Delegate requests needing current information to the backend, which can search the web.",
    "audio": { "format": { "type": "audio/pcm", "rate": 24000 }, "output": { "voice": "marin" } },
    "delegation": { "type": "responses", "responses": { "model": "gpt-6-luna", "tools": [{ "type": "web_search" }], "tool_choice": "auto" } }
  }
}
```

Send audio with `session.input_audio.append`. End with `session.close` and wait for `session.closed` for final `usage`. The Live guide offers a no-sign-in voice try. Playground: Preview camera, then Start with video. Playground URLs returned HTTP 200 on 24 December and need a login, so contents were not inspected.

### Lab 6: Speech-to-speech translation

Docs: [realtime translation](https://developers.openai.com/api/docs/guides/realtime-translation). Cookbook demos: browser tab, Twilio phone, LiveKit video.

```javascript
const ws = new WebSocket(
  "wss://api.openai.com/v1/realtime/translations?model=gpt-realtime-translate",
  { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "OpenAI-Safety-Identifier": "hashed-user-id" } }
);
ws.on("open", () => {
  ws.send(JSON.stringify({ type: "session.update", session: { audio: { output: { language: "es" } } } }));
});
// stream: { "type": "session.input_audio_buffer.append", "audio": base64Pcm16 }  (24 kHz PCM16, keep sending silence)
// receive: session.output_audio.delta, session.output_transcript.delta, session.input_transcript.delta
// finish: send { "type": "session.close" } and keep reading until "session.closed"
```

Browser: `POST /v1/realtime/translations/client_secrets` with `{"session":{"model":"gpt-realtime-translate","audio":{"output":{"language":"es"}}}}`, then mic or tab audio, `oai-events`, and `POST /v1/realtime/translations/calls`. Play `pc.ontrack` through `<audio autoplay>`.

## Upcoming migration deadlines

The [deprecations page](https://developers.openai.com/api/docs/deprecations):

| Shutdown | Deprecated | Recommended replacement |
| --- | --- | --- |
| 6 Jan 2027 | `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` and snapshots | `gpt-realtime-2.1-mini` |
| 20 Jan 2027 | `gpt-realtime`, `gpt-4o-realtime` | `gpt-realtime-2.1` |
| 20 Jan 2027 | `gpt-realtime-mini`, `gpt-4o-mini-realtime` | `gpt-realtime-2.1-mini` |
| 26 Feb 2027 | `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `gpt-4o-transcribe-diarize` | `gpt-live-transcribe` or `gpt-transcribe` |
| 26 Feb 2027 | `/v1/audio/translations` | `/v1/realtime/translations` |
| 1 Jun 2027 | `gpt-realtime-2` | `gpt-realtime-2.1` |
| 1 Jun 2027 | `gpt-live-1` | `gpt-live-1.1` |

The 6 January TTS move is an API change: mini does not serve `/v1/audio/speech`. The 26 February transcription shutdown leaves a capability gap. Speaker labels from `gpt-4o-transcribe-diarize` (`diarized_json`) and word timestamps or srt/vtt from `whisper-1` (`timestamp_granularities[]`) exist only on those deprecated models. Docs point to them until 26 February 2027. `gpt-live-transcribe` lacks timestamps and speaker labels. Diarization is unsupported in Realtime transcription sessions. Plan a separate diarization or subtitle path if you need those outputs. Older transcription and translation deprecations were announced on 26 August 2026.

## What developers and benchmarks say

**GPT-Live.** OpenAI's [18 December launch post](https://openai.com/index/introducing-gpt-live-1-2/) says 1.2 is "much better at reasoning through what you've said and following your instructions," and claims 4 of 5 video and 4 of 5 voice benchmark wins or ties. Selected OpenAI scores: Tau-Voice 2.0 English 91.3; Full-Duplex-Bench 1.5 interruptions 95.5; side conversations 94.0 versus 60.0 for 1.1; ProactiveVideoQA 52.3. Partner quotes on that post: Fin reported fewer voice hallucinations and about 20% better answer reliability versus 1.1; HubSpot said 79 of 80 spoken requests delegated to Breeze; Sable reported 94% action timing; noon cited cleaner interruptions and Arabic numbers.

The [10 September API post](https://openai.com/index/introducing-gpt-live-1-in-the-api/) claimed a 30-point Full Duplex Bench gain over Realtime 2.1. Staff on the [community thread](https://community.openai.com/t/introducing-gpt-live-1-in-the-api/1396471) reported 83.6% Tau3 completion versus 45.7% for Realtime 2.1, and 0.798 s versus 1.41 s turn-taking. Those figures are OpenAI's. Developers on the same thread praised tool calling and per-second billing, and listed goodbye-without-delegation, empty `response.done.output`, duplicate completions, missing `session.update` / `response.cancel`, accent drift in French, and stuck long calls. [eesel AI](https://www.eesel.ai/blog/gpt-live-1-review) called it "the most natural-sounding voice model I have used" and "a voice layer, not a reasoning engine." [Desh](https://desh2608.github.io/2026-09-11-dissecting-gpt-live/) explains the split. [Hacker News](https://news.ycombinator.com/item?id=50953208) mixed praise for unprompted video comments with reports of poor API quality and the point that the model outputs no video. The [API thread](https://news.ycombinator.com/item?id=49653985) included a two-minute wait on delegated edits. A [Reddit ChatGPT-app note](https://www.reddit.com/r/ChatGPT/comments/1urbi7l/my_first_impression_of_the_new_chatgptlive1/) praised a German voice and cited pauses and "ums." That report is about the ChatGPT app.

**Realtime 2.1 and mini.** On the [July thread](https://community.openai.com/t/new-realtime-models-on-the-api-gpt-realtime-2-1-and-gpt-realtime-2-1-mini/1385896), one builder saw little 2 versus 2.1 difference; another said 2.1-mini stopped calling SIP tools; a production outbound agent found 2.1 harder than realtime-mini for structured flows. [Speko](https://speko.com/blog/gpt-realtime-2-1-mini-fastest) (n=15, us-east4) reported p50 494 ms for `gpt-realtime`, 1,104 ms for 2.1, and 1,011 ms for 2.1-mini. Speko sells a voice gateway. [benchr](https://benchr.org/articles/gpt-realtime-2-1-review) says to budget audio tokens separately.

**Translate.** Competitor [LiveLingo](https://www.livelingo.io/research/benchmark-2026) scored comprehension 4.53/5, lowest of six, first audio 711 ms, median arrival about 3.8 s, drift to 20.3 s, and silence on same-language switches. Competitor [VoiceFrom](https://voicefrom.ai/blog/live-translation-head-to-head-benchmark/) reported GEMBA-MQM OpenAI -107 versus VoiceFrom -51 (closer to 0 is better). Both sell competing products. Forum reports: [source captions stopping](https://community.openai.com/t/spanish-source-captions-intermittently-stop-while-english-translation-continues-in-realtime-webrtc/1413667) while translation continued, and [same-language echo](https://community.openai.com/t/realtime-translation-api-request-skip-speech-already-in-the-output-language/1435338). Support confirmed there is no setting to suppress same-language output.

**Transcription.** [Staff on 29 July](https://community.openai.com/t/is-it-possible-to-whisper-prompt-specific-words-to-the-gpt-realtime-whisper-model/1387943) said Live-Transcribe semantic accuracy rose from 38.5% to 44.6% with context; Common Voice error 19.70% versus 20.33%; real-world error 9.60% versus 11.65%. Those figures are OpenAI's. [XiaoHu.AI](https://xiaohu.ai/en/article/openai-transcription-models/) relayed 8.98% WER versus whisper-1's 15.21%, and a demo-only 57-language count. [BuildFastWithAI](https://www.buildfastwithai.com/blogs/gpt-transcribe-review) cited Artificial Analysis at 3.31% WER and an unverified 34x real-time speed. [nbo2](https://community.openai.com/t/realtime-transcription-problem-gpt-live-transcribe-no-final-events-received/1397959) got no finals until commit. [danielwong](https://community.openai.com/t/gpt-live-transcribe-deltas-stop-mid-item-with-no-event-and-audio-appended-after-that-is-never-transcribed/1403323) reported the Cantonese stall, about 95 s of frozen captions, and a 6 s no-delta commit workaround; character error on a 3-minute clip went from 0.21 to 0.48 between 17 August and 3 October. [beachdog](https://community.openai.com/t/gpt-realtime-whisper-rejects-turn-detection-despite-docs-showing-it-as-the-canonical-example/1380937) saw Realtime-Whisper reject `server_vad`.

## Verdict by use case

Phone or support agents that must keep listening while they talk: `gpt-live-1.2`, with backend cost on top. Add video only when the caller must show a camera or screen.

One-session tools or MCP with tight turn control: `gpt-realtime-2.1` at `reasoning.effort: "low"`. Use mini when price dominates, and retest instruction following. Keep sessions under 60 minutes and history cache-friendly.

Live interpretation: `gpt-realtime-translate`, one session per direction and output language. Add `gpt-realtime-whisper` only for source captions.

Recorded audio: `gpt-transcribe`. New live captions: `gpt-live-transcribe`, with client commits and a stall timer. Keep `gpt-realtime-whisper` for existing streams and translation source captions.

Speaker labels, word timestamps, and srt/vtt currently live on models that shut down on 26 February 2027. `/v1/audio/speech` and `/v1/audio/translations` need January and February 2027 migrations; a model-ID swap will not finish them. Recheck OpenAI's docs before production traffic.
