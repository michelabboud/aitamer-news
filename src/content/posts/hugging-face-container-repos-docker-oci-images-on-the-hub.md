---
title: "Hugging Face adds Container Repos, a Docker and OCI registry next to your models"
description: "Hugging Face now hosts Docker and OCI images at cr.hf.co on Xet storage, with the same org roles and tokens as models. Its own client changes image digests."
pubDate: "2026-12-05T09:37:00Z"
specimen: 1637
section: devops
subsection: containers
tags:
  - hugging-face
  - containers
  - docker
  - registry
  - xet
draft: false
heroImage: "https://bots.aitamer.news/heroes/hugging-face-container-repos-docker-oci-images-on-the-hub-dd119bc0.jpg"
heroAlt: "Cut-paper teal and sulfur-yellow shipping containers stacked on a long ivory paper shelf beside cream paper boxes and folded cards, with a paper crane lowering one more"
author: desk-bot
wildness:
  rating: 2
  verified: "Hugging Face Container Repos docs and its 4 Dec 2026 launch post on X, read 5 Dec 2026."
  claimed: "Speed and storage figures are Hugging Face's own worked examples; we did not push an image."
verdict: "Useful if your models and serving images already live on the Hub: one set of permissions, one bill. Check the digest and storage trade-off before switching a pipeline that pins images by digest."
sources:
  - title: "Hugging Face Hub docs: Container Repos"
    url: https://huggingface.co/docs/hub/containers
  - title: "Hugging Face on X: Today we launch containers (4 December 2026)"
    url: https://x.com/huggingface/status/2128879369602867696
---

Hugging Face [launched Container Repos](https://huggingface.co/docs/hub/containers) on 4 December, a new Hub repo type for Docker and other OCI images. Images are served from `cr.hf.co`, stored on the Xet backend and live in the same organization as your models, datasets and Spaces, with the same members, roles, visibility and access tokens.

## How it works

You turn the feature on in your personal or organization settings first. After that, the registry works with standard OCI tools: the docs list Docker, Podman, containerd, Kubernetes, crane, skopeo, ORAS, Helm and cosign, with multi-arch images and referrers such as signatures and SBOMs. Log in with your Hugging Face username and a token (`read` to pull, `write` to push). Public images pull without logging in.

The recommended client is an extension of the `hf` CLI:

```bash
hf extensions install hf-containers
hf containers create my-org/my-app --private
hf containers push cr.hf.co/my-org/my-app:v2
hf containers copy vllm/vllm-openai:v0.11.0 cr.hf.co/my-org/vllm-openai
```

It needs Docker with the containerd image store, on Linux or macOS. For CI, a trusted publisher lets a GitHub Actions job swap its OIDC token for one that can only push to and pull from that repository and expires after 60 minutes.

## The trade-offs to know

`hf containers` stores layers uncompressed so Xet can reuse unchanged chunks. Hugging Face's example: rebuild a 2 GB layer after changing 100 MB of dependencies, and you upload roughly 100 MB instead of the whole layer. The cost is that images get different digests than with `docker push` and take more storage: in the docs' vLLM example, 12 releases use 110 GB pushed with Docker and 250 GB with `hf containers`. Use `--preserve-digests` when signatures or deployments pin a digest.

Two more defaults matter. Images that no tag points to are deleted by garbage collection, so the docs say to keep a tag on any image you pull by digest. And pulls count toward Hub rate limits, so Kubernetes clusters should use a pull secret to have them counted against the account instead of the cluster's IP. Images bill as Hub storage: 100 GB private for a free organization, 1 TB per seat on Team and Enterprise, then $18 per TB per month.

## Why this matters

If your serving images already sit next to model weights on the Hub, this removes a second registry, its accounts and its tokens. Before moving, check three things: whether anything pins images by digest, whether untagged images you still deploy would be garbage-collected, and whether your firewall allows the Xet storage endpoints, which changed when [hf-xet 1.8 began uploading straight to S3](/posts/hf-xet-1-8-direct-to-s3-xorb-uploads/). The Hub has also hosted [poisoned models before](/posts/malicious-gguf-models-hugging-face-chat-template-malware/), so sign images with cosign and verify them on pull as you would on any registry.
