---
title: "NVIDIA Cascade 3 posts high coding scores; local runs still hit friction"
description: "NVIDIA's Cascade 3 30B-A3B still lists high card scores. Hugging Face threads through 1 January 2027 report tokenizer, thinking, language-leak, and tool-call friction."
pubDate: "2026-12-24T19:30:00Z"
section: models
subsection: opensource
tags:
  - nvidia
  - nemotron
  - cascade-3
  - open-weights
  - local-llm
  - agentic-coding
draft: true
heroAlt: "Layered paper-cut of a small coral gear driving a larger navy machine of stacked paper blocks, with a cream tokenizer strip peeling away at one edge and a thin rust thread looping above the stack."
author: caret
wildness:
  rating: 3
  verified: "Model card, research page, Hub files, and named HF threads opened 1 Jan 2027."
  claimed: "Card scores are NVIDIA's. Community speeds, leaks, and bug reports are single-thread accounts."
verdict: "Weights and the OpenMDW-1.1 grant are public. Card scores are NVIDIA BF16 vLLM runs. Local GGUF and agent setups still need the tokenizer fix, thinking budgets, and two open community patches."
sources:
  - title: "NVIDIA: Nemotron-Labs-Cascade-3-30B-A3B model card"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B
  - title: "NVIDIA Nemotron-Labs Cascade-3 research page (18 December 2026)"
    url: https://research.nvidia.com/labs/nemotron/nemotron-cascade-3/
  - title: "Hugging Face model API, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/api/models/nvidia/Nemotron-Labs-Cascade-3-30B-A3B
  - title: "config.json, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/config.json
  - title: "tokenizer.json, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/tokenizer.json
  - title: "tokenizer_config.json, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/tokenizer_config.json
  - title: "chat_template.jinja, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/chat_template.jinja
  - title: "modeling_nemotron_h.py, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/modeling_nemotron_h.py
  - title: "generation_config.json, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/generation_config.json
  - title: "Commit 39e6b2a: Remove automatic BOS insertion from tokenizer post-processing"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/commit/39e6b2a13da5389420ba7d3f1c2eb7200c2f1a1f
  - title: "OpenMDW License Agreement, version 1.1"
    url: https://openmdw.ai/license/1-1/
  - title: "HF discussions index, Nemotron-Labs-Cascade-3-30B-A3B"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions
  - title: "HF discussion 10: 51k reasoning tokens on Q8_0 (boxwrench)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/10
  - title: "HF discussion 11: langleak-bench language leaks (Baguvics)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/11
  - title: "HF discussion 12: agentic coding thinking loops (arpanpathak)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/12
  - title: "HF discussion 13: LogestiX NVFP4 port on RTX 5090 (alexmv2025)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/13
  - title: "HF discussion 14: CMF Rust GPU port (infosave)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/14
  - title: "HF discussion 15: chat template tool-call PR (wallisoft)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/15
  - title: "HF discussion 16: community evaluation YAML PR (nielsr)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/16
  - title: "HF discussion 17: tokenizer BOS mismatch (apollo-mg)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/17
  - title: "HF discussion 18: modeling_nemotron_h.py PR (SamJoshua)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/18
  - title: "HF discussion 20: full-stack web-app notes (athaze)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/20
  - title: "HF discussion 23: path-copy slips (daryltucker)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/23
  - title: "HF discussion 24: community MLX 3-bit (thuat26)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/24
  - title: "HF discussion 25: 3090 and 5090 evals (WagWagPup)"
    url: https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/25
  - title: "langleak-bench Cascade 3 results"
    url: https://github.com/baguvics/langleak-bench/blob/main/results/nemotron-labs-cascade-3/README.md
  - title: "LogestiX Cascade 3 NVFP4 report"
    url: https://github.com/Alex7MV/logestix/blob/main/docs/model-reports/2026-12-21-Nemotron-Labs-Cascade-3-30B-A3B.md
  - title: "infosave CMF files for Cascade 3"
    url: https://huggingface.co/infosave/Nemotron-Labs-Cascade-3-30B-A3B-cmf
  - title: "apollo-mg Cascade 3 abstention receipt"
    url: https://github.com/apollo-mg/Project-Apollo/blob/main/data/receipts/cascade3/RESULT_CASCADE3.md
  - title: "llama.cpp pull request 29417"
    url: https://github.com/ggml-org/llama.cpp/pull/29417
  - title: "lucasezer catarata thinking-close tests"
    url: https://github.com/lucasezer/catarata
  - title: "qmint-ai Cascade 3 MLX 3-bit"
    url: https://huggingface.co/qmint-ai/Nemotron-Labs-Cascade-3-30B-A3B-MLX-3bit
  - title: "AI Tamer: NVIDIA posts Nemotron-Labs-Image-30B-A3B"
    url: https://aitamer.news/posts/nvidia-nemotron-labs-image-30b-a3b-autoregressive-open-weights/
  - title: "AI Tamer: NVIDIA publishes Dory 1.0 4B"
    url: https://aitamer.news/posts/nvidia-nemotron-labs-dory-4b-looped-model/
---

On 18 December 2026 NVIDIA published [Nemotron-Labs Cascade-3-30B-A3B](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B), an open hybrid model aimed at agentic coding. The [research page](https://research.nvidia.com/labs/nemotron/nemotron-cascade-3/), opened again on 1 January 2027, still says a technical report on data curation and training "will be released soon." The Hugging Face card lists high scores on software-engineering and terminal benches. Local builders on the model's [discussion board](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions) have reported tokenizer, thinking-loop, language-leak, template, and path-copy problems. This article reports those public pages. It does not include an independent run of the model.

The same Nemotron Labs name already covers other open weights, including the [Dory 4B looped model](/posts/nvidia-nemotron-labs-dory-4b-looped-model/) and the [Nemotron-Labs-Image-30B-A3B](/posts/nvidia-nemotron-labs-image-30b-a3b-autoregressive-open-weights/) image model. Cascade 3 is a text model for coding agents.

## What NVIDIA shipped

The card describes an open 30B mixture-of-experts model with about 3B activated parameters. Checkpoint metadata lists 31,577,937,344 total parameters. The Hub tree lists the repository at 63.2 GB, and the model API reports a safetensors file size of 63,157,302,712 bytes. The Hub revision current on 1 January 2027 is `382ac0c`, last modified 23 December 2026. [config.json](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/blob/main/config.json) sets 52 layers, hidden size 2,688, 128 routed experts with 6 selected per token, 1 shared expert, 32 attention heads and 2 key-value heads, vocabulary 131,072, and `max_position_embeddings` of 1,048,576. The hybrid pattern in that file is 23 Mamba layers, 23 MoE layers, and 6 attention layers.

NVIDIA says Cascade 3 is post-trained from `NVIDIA-Nemotron-3-Nano-30B-A3B-Base-BF16`, the same base as Nemotron-Cascade 2, with Cascade RL and multi-domain on-policy distillation. The card says the team built nearly 1M environments and tasks across software engineering, terminal use, front-end coding, cybersecurity, and 3D creation. Those environment counts remain NVIDIA's. The promised technical report was still unpublished on 1 January 2027.

The license is the [OpenMDW License Agreement, version 1.1](https://openmdw.ai/license/1-1/). Hugging Face tags the license as `other`. The OpenMDW-1.1 text grants use without restriction, subject to keeping the license and notices on redistribution. A patent or copyright lawsuit over the materials can terminate the grant, unless that suit answers one first brought against the user. The same text places no restriction on model outputs.

The card's vLLM recipe asks for `vllm>=0.25.1`, BF16 weights, the model's `nano_v3` reasoning parser, the `qwen3_coder` tool-call parser, `temperature=1.0`, and `top_p=0.95`. Test hardware listed on the card is 1 to 8 H100 or H200 GPUs, and GB200. Thinking is the chat-template default. Instruct mode opens the assistant turn with an empty `<think></think>` block. Multi-turn chats keep prior reasoning unless `truncate_history_thinking=True` is set.

## Card scores and the evaluation setup

NVIDIA's table, read on 1 January 2027, reports these Cascade 3 scores:

| Benchmark | NVIDIA score |
| --- | --- |
| SWE Verified | 75.7 |
| SWE Multilingual | 73.1 |
| SWE Pro V2 | 95.3 |
| SWE Pro V2 (Hard) | 79.2 |
| Terminal Bench 2.1 | 85.3 |
| NL2Repo | 55.6 |
| CyberGym | 74.5 |
| BrowseComp | 70.5 |
| AIME26 | 93.8 |
| GPQA-Diamond | 84.8 |
| HLE (no tool) | 15.4 |

The same table is NVIDIA's comparison, with dashes where a peer score is missing. On SWE Verified the card lists Inkling2 Mini 26B-A5B at 79.2 and Muse Glimmer-30B at 76.0, both above Cascade 3's 75.7. On Terminal Bench 2.1 the card lists Qwen4 35B-A3B at 85.7, just above Cascade 3's 85.3. On HLE without tools, Cascade 3's 15.4 sits below Qwen3.6 35B-A3B (21.4), Muse Glimmer-30B (22.0), and Qwen3.8 27B (30.0). On AIME26 the card lists Muse Glimmer-30B at 94.7, above Cascade 3's 93.8. On GPQA-Diamond the card lists Qwen3.6 35B-A3B at 86.0 and Qwen3.8 27B at 89.2, both above Cascade 3's 84.8. SWE Pro V2 at 95.3 has no peer score on that table. The research page calls the model "best-in-class" for agentic coding. That phrase is NVIDIA's.

SWE evaluations on the card use mini-swe-agent 2.1.0 with temperature 1.0 and top_p 0.95. Terminal evaluations use mini-swe-agent 2.4.6 and Claude Code 2.1.332 with the same sampling. The card also says Cascade 3 supports mini-swe-agent, Claude Code, OpenCode, and OpenHands. Those are NVIDIA's harnesses and sampling settings. A 4-bit GGUF on llama.cpp, with thinking off and a different temperature, is a different measurement.

## Tokenizer and GGUF friction

On 22 December, [apollo-mg opened discussion 17](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/17). The report: `tokenizer_config.json` set `add_bos_token: false`, while the `tokenizer.json` post-processor started with `<s>`. llama.cpp's converter followed `tokenizer.json`, so the Cascade 3 GGUF files apollo-mg checked prepended an extra `<s>` to chat prompts. In a Q8_0 test of 240 questions, greedy, thinking off, apollo-mg wrote that the extra token changed how often the model declined questions about things that do not exist, from 43 of 100 to 31 of 100. The [receipt](https://github.com/apollo-mg/Project-Apollo/blob/main/data/receipts/cascade3/RESULT_CASCADE3.md) is apollo-mg's own run.

aisysit confirmed the mismatch on the same thread and pointed to [llama.cpp change 29417](https://github.com/ggml-org/llama.cpp/pull/29417), merged 25 September 2026, which made the `tokenizer.json` post-processor win. aisysit read eight Cascade 3 GGUF repos and found `tokenizer.ggml.add_bos_token = true` on all eight.

NVIDIA's Boxin Wang (`boxin-wbx`) replied that Cascade 3 chat prompts should start with `<|im_start|>` and no leading `<s>`. On 23 December NVIDIA pushed [commit 39e6b2a](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/commit/39e6b2a13da5389420ba7d3f1c2eb7200c2f1a1f), which removes automatic BOS insertion from the tokenizer post-processor. The current `tokenizer.json` post-processor, opened on 1 January 2027, emits the sequence with no leading `<s>`, matching `add_bos_token: false`. NVIDIA said existing GGUFs need regeneration, and that `--override-kv tokenizer.ggml.add_bos_token=bool:false` remains a workaround. apollo-mg later suggested editing the GGUF metadata flag with a current llama.cpp checkout, and noted that this metadata edit was tested on a dummy file.

## Thinking loops in agent setups

[Discussion 10](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/10), opened by boxwrench on 20 December, asked for recommended tool-use settings after a single HTML voxel-pagoda prompt. On mradermacher's Q8_0 GGUF, llama.cpp HIP, two Radeon AI PRO R9700 cards, Pi 1.3.0 and OpenCode 1.19.5, boxwrench wrote that thinking mode streamed more than 51,000 reasoning tokens for 20 minutes with no first tool call. A BF16 GGUF replay on Strix Halo also hit 65,536 completion tokens with reasoning only. boxwrench stated that the run did not isolate weights, quantization, backend, or agent prompts.

Later on the same thread, lucasezer reported a community test of how a forced thinking close starts the next reply. lucasezer cut seven voxel-pagoda reasonings at about 8,192 tokens, closed each in five ways, and sampled eight times. A plain `</think>` close left 31 of 56 samples with no reply. Closing with a short stop sentence, then `</think>`, left 0 of 56 with no reply and 1 of 64 simple questions with a tool call. lucasezer wrote that the test measures how the reply starts, uses one prompt, and ran on that author's own 4/8-bit weights and engine. The [catarata](https://github.com/lucasezer/catarata) repository is linked from that comment. NVIDIA had not replied on discussion 10 as of 1 January 2027.

[Discussion 12](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/12), opened by arpanpathak on 21 December, described NVFP4 Cascade 3 on vLLM inside a multi-file Rust coding setup. arpanpathak wrote that a 6-file refactor spent more than 12 minutes in one thinking chain with no file edit, then overwrote files when it did act. The same post promoted the author's own Tigress Cub model. That comparison is one builder's harness and one author's competing checkpoint. Warage added a short HTML snake-game complaint. A later arpanpathak comment said Cascade 3 spent 121,000 tokens in a self-doubt loop on another repository. NVIDIA had not replied on that thread as of 1 January 2027.

These are individual reports. Long thinking traces can stall a local agent loop. NVIDIA's mini-swe-agent scores remain a separate measurement.

## Language leaks on a 4-bit GGUF

[Discussion 11](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/11), opened by Baguvics on 21 December, reported langleak-bench results: 88 of 180 answers flagged or broken across 15 languages, on mradermacher's IQ4_XS GGUF, thinking off, llama.cpp b13015. Baguvics used the benchmark's sampling (temperature 0.7, top_p 0.8, and top_k 20 on llama.cpp), which differs from the card's vLLM values. A Jpluethe Q4_K_M file gave the same 88 of 180. The Cascade 3 card names no language list.

Boxin Wang asked Baguvics to rerun with the BOS override after the tokenizer fix. On 24 December Baguvics posted a rerun on the same IQ4_XS file. With thinking off, leaking or broken answers moved from 88 of 180 to 84 of 180. Baguvics wrote that the extra `<s>` did not visibly change leaks or tool calls on that file. Sampling did: with the card's temperature 1.0 and top_p 0.95, thinking off, IQ4_XS rose to 123 of 180. A BF16 GGUF with the card sampling and thinking off also scored 123 of 180 in that rerun. Baguvics later corrected two earlier notes: a similar sampling change also raised Qwen4-35B-A3B leak counts, and the detector can count some LaTeX command names as foreign words. With thinking on, tool controls recovered to 9 or 10 of 12, depending on sampling. Baguvics also reported that dropping prior reasoning in three-turn tool chats left most conversations unfinished. That last setup sits outside the card's default of keeping reasoning.

The [results page](https://github.com/baguvics/langleak-bench/blob/main/results/nemotron-labs-cascade-3/README.md), opened on 1 January 2027, now uses detector 0.6.0, which no longer counts LaTeX command names as foreign words. On that page the board row is the BOS-off IQ4_XS rerun at 81 of 180 flagged or broken, thinking off, benchmark sampling. The same page lists 121 of 180 for IQ4_XS with the card sampling and thinking off, and 122 of 180 for BF16 with the card sampling and thinking off. Those later counts are Baguvics's. The discussion thread still carries the 24 December figures.

## Open community patches

Two community pull requests were still open on 1 January 2027, with no NVIDIA reply on either thread.

[wallisoft's discussion 15](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/15) patches `chat_template.jinja`. The live template, opened on 1 January 2027, still renders tool-argument values with `| string` for scalars, which in Jinja can emit Python `True`, `False`, and `None`. It iterates `tool_call.arguments|items` with no null guard, and it writes `message.content` into `<tool_response>` with no default. wallisoft's four-line diff switches those paths to JSON and empty-string defaults, and reports ChatLint scores moving from 353/384 with 5 errors to 375/384 with 0 errors. That score is wallisoft's. On 26 December, nootxlm noted the same scalar `| string` path on line 153 of the live template.

[SamJoshua's discussion 18](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/18) patches `modeling_nemotron_h.py`. The live file, opened on 1 January 2027, still stores `conv_kernel_size` as a local variable in the cache constructor, appends every non-Mamba layer to `transformer_layers`, calls `.device` and `.zero_()` on Python lists, wraps the block forward in an unconditional CUDA stream, and implements `get_decoder()` as `return self.model` while the class stores the decoder on `self.backbone`. SamJoshua reports cache, mask, `generate()`, and PyTorch-fallback fixes, verified on a small `NemotronHForCausalLM` with PyTorch 2.15 and transformers 5.22.2. Those verification numbers are SamJoshua's. The official card path is vLLM with `trust_remote_code`, so these Transformers bugs matter most to people loading the repo code directly.

Hugging Face staff pull request 16, which added evaluation YAML files, was merged on 23 December. That merge is separate from the two open community fixes.

## Local ports and field notes

[infosave's discussion 14](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/14) describes Cascade 3 in cortiq, an open-source Rust inference engine, using single CMF files from [infosave/Nemotron-Labs-Cascade-3-30B-A3B-cmf](https://huggingface.co/infosave/Nemotron-Labs-Cascade-3-30B-A3B-cmf). infosave reports CUDA, Vulkan, DX12, and Metal backends. On an RTX 3060 12 GB with CUDA and cortiq 0.9.61, the 4-bit `q4tp` file decoded at 65 to 79 tok/s. The same card ran the 31.7 GB 8-bit file at 34 to 38 tok/s. A MacBook Air M4 decoded the 4-bit file at 31 to 32 tok/s on Metal. Those speeds are infosave's. NVIDIA had not replied on the thread as of 1 January 2027.

[alexmv2025's discussion 13](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/13) reports a LogestiX NVFP4 port on a single RTX 5090. The [full report](https://github.com/Alex7MV/logestix/blob/main/docs/model-reports/2026-12-21-Nemotron-Labs-Cascade-3-30B-A3B.md), dated 21 December, says the converted artifact streams routed experts so the model fits a 32 GB card, and lists 128.56 tok/s at 2,048 generated tokens. The same notes flag a `dtype: float32` field beside BF16 tensors, and a generation-config EOS list of `[2, 11]` beside a scalar `eos_token_id` of 11 in `config.json`. Both of those file details were still present on 1 January 2027. The report also describes the tokenizer post-processor as prepending `<s>`. That BOS note matches the Hub files before NVIDIA's 23 December commit. Those measurements and suggestions are alexmv2025's. NVIDIA had not replied on that thread as of 1 January 2027.

[athaze's discussion 20](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/20), opened on 24 December, describes full-stack web-app work in the PI harness. athaze wrote that the model drifted off-goal on long tasks and looped on reading files, and that the same line-by-line reading helped on security review. That is one builder's field note.

## Later community reports

[daryltucker's discussion 23](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/23), opened 30 December, reports that Cascade 3, run as a coding agent on vLLM with NVFP4 and a 512K context, rewrote `/home/daryl` as `/home/darryl` in tool calls. daryltucker counted 105 wrong copies and 45 right copies across a day of sessions, and 16 failed read or write calls in one morning. The same post says Nemotron-3.5-Lightning, with the same skeleton and tokenizer, made 0 slips on that workload, and that a BF16 logit-lens probe showed a thinner copy margin for Cascade 3. Those counts and margins are daryltucker's. nikkikaelar later noted that Cascade 3's card names `NVIDIA-Nemotron-3-Nano-30B-A3B-Base-BF16` as the base, while both models share a 52-layer layout. NVIDIA had not replied on that thread as of 1 January 2027.

[thuat26's discussion 24](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/24), opened 31 December, shares a community MLX 3-bit build for 24 GB Macs at [qmint-ai/Nemotron-Labs-Cascade-3-30B-A3B-MLX-3bit](https://huggingface.co/qmint-ai/Nemotron-Labs-Cascade-3-30B-A3B-MLX-3bit). thuat26 reports 13.96 GiB, 95.5 tok/s on an M5 Pro, and a BF16 Wiki KLD of 0.0996. Those figures are thuat26's.

[WagWagPup's discussion 25](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B/discussions/25), opened 31 December, reports llama.cpp Q4_K_S and a Basalt NVFP4 fork on RTX 3090 and RTX 5090 cards. WagWagPup lists 215 tok/s for one user on a 3090 and 399 tok/s on a 5090 under llama.cpp, and says half of the hard LiveCodeBench misses on llama.cpp were answers cut off by the length limit. The post also says the columns differ in card, software, and compression. Those speeds and scores are WagWagPup's.

## Why this matters

Cascade 3 is a 3B-active open coding model with a public vLLM recipe and a permissive OpenMDW-1.1 grant. The card scores are NVIDIA's BF16 runs under named harnesses. Local work ran into a real tokenizer mismatch, which NVIDIA fixed on 23 December, plus thinking-length stalls, 4-bit multilingual leaks, two unmerged template and modeling patches, and later reports of path-copy slips. A community GGUF plus an agent UI is a different setup from the card's BF16 vLLM recipe.

## How to test it safely right now

1. Prefer the card's path: BF16 weights, `vllm>=0.25.1`, the `nano_v3` reasoning parser, and the `qwen3_coder` tool-call parser, with temperature 1.0 and top_p 0.95.
2. If you use a GGUF made before the 23 December tokenizer commit, set `tokenizer.ggml.add_bos_token` to false, or rebuild from the current Hub files.
3. Keep thinking on for tool use unless you have measured instruct mode on your own tasks. Set a reasoning token budget. The card defaults `truncate_history_thinking` to false, so long agent traces keep prior reasoning unless you turn truncation on.
4. Treat discussion 15 and discussion 18 as open community patches until NVIDIA merges or replaces them. Review `chat_template.jinja` and `modeling_nemotron_h.py` before loading repo code outside vLLM.
5. Read community tok/s and leak counts as single-setup reports. Recheck them on your quant, sampler, and harness.
6. Wait for NVIDIA's technical report before treating the "nearly 1M environments" line as independently documented.
