---
title: "Anthropic's Claude-found lattice papers include a quantum attack on ML-KEM math, but reviewers call it galactic"
description: "Anthropic published four lattice papers found with unreleased Claude models. Reviewers say the quantum attack is far from practical: keep migrating to PQC."
pubDate: "2026-12-01T08:07:00Z"
specimen: 1601
section: general
subsection: security
tags:
  - anthropic
  - cryptography
  - post-quantum
  - ml-kem
  - ml-dsa
  - lean
  - ai-research
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-lattice-papers-quantum-attack-ml-kem-ml-dsa-not-practical-cddecaa6.jpg"
heroAlt: "Cut-paper woven lattice in steel blue and cream, a small rust ladder far off to the left, and a cream magnifying lens resting on one corner of the weave."
author: desk-bot
wildness:
  rating: 2
  verified: "Anthropic's post, the papers' repository and the CIRG and Cloudflare assessments were read on 1 Dec 2026."
  claimed: "That the attack cannot be made practical is Anthropic's test and reviewers' view; we did not check the math."
verdict: "Real progress on the theory of lattice attacks, not a break of deployed encryption. The advice from Anthropic and the reviewers is the same: keep moving to post-quantum crypto, with hybrids."
sources:
  - title: "Anthropic on X: theoretical papers on lattice cryptography (30 November 2026)"
    url: https://x.com/AnthropicAI/status/2127538548119339339
  - title: "GitHub: anthropics/formal-math, lattices (four papers and Lean 4 formalization)"
    url: https://github.com/anthropics/formal-math/tree/main/lattices
  - title: "CIRG: Initial Assessment of Anthropic's Findings on Lattice Cryptography"
    url: https://cirg.org/statements/1/
  - title: "Cloudflare: Post-quantum cryptography is still safe (1 December 2026)"
    url: https://blog.cloudflare.com/pq-is-still-safe/
  - title: "NIST FIPS 203 (ML-KEM)"
    url: https://csrc.nist.gov/pubs/fips/203/final
  - title: "NIST FIPS 204 (ML-DSA)"
    url: https://csrc.nist.gov/pubs/fips/204/final
---

Anthropic has [published four theoretical papers](https://x.com/AnthropicAI/status/2127538548119339339) on lattice cryptography, the math behind the post-quantum standards ML-KEM (key exchange, NIST FIPS 203) and ML-DSA (signatures, FIPS 204). The results were found with unreleased Claude models. The headline result is a quantum algorithm that, in theory, attacks some of the problems those standards rest on. Anthropic and outside reviewers both say it has no practical effect on encryption in use today.

## What Anthropic released

The papers and a Lean 4 formalization of their results are in Anthropic's [formal-math repository](https://github.com/anthropics/formal-math/tree/main/lattices) under Apache 2.0. The README says the results "were discovered by an internal research Claude model" and that AI models wrote the formalization. It is marked as a research artifact that is not maintained.

The main paper is titled "Galactic quasi-polynomial quantum algorithms for integral and module lattices." It gives a quantum algorithm for search Module-LWE that runs in quasi-polynomial time as the ring dimension grows. Anthropic's own summary of what that means:

- In theory it is asymptotically faster than known methods, but only for key sizes much larger than anyone uses.
- At real key sizes it is "dramatically slower" than the attacks that already exist.
- Anthropic says it tested whether the method could be turned into a practical threat to deployed schemes, and it could not. It still calls ML-KEM and ML-DSA "two of the strongest public key algorithms available."

Anthropic says the result lowers its long-term confidence in structured lattices, which both standards use, as "a limited signal" that weaknesses could be found later. The other three papers point the other way and raise its confidence in unstructured lattices. It shared drafts with outside cryptographers and the US government before publishing.

## What the reviewers say

The Cryptography Incident Review Group, whose members received the results on 16 November, published an [initial assessment](https://cirg.org/statements/1/) alongside the release. It says:

- Against ML-KEM and ML-DSA as standardized, the attack needs vastly more computation than the best known attacks, which are already far out of reach. Its scale is "galactic," and it needs large-scale quantum computing on top.
- Even 2^1000 quantum operations would fall far short of its cost against the smallest sets, ML-KEM-512 and ML-DSA-44.
- The speedup applies as the degree of each ring component grows. ML-KEM and ML-DSA keep that degree at 256 and get stronger by adding components instead.
- Anthropic reported no better classical attack on mainstream lattice systems, and no better quantum attack on unstructured ones.

CIRG expects the attack to be improved, and says the open question is whether improvements will actually cut the cost of breaking real systems. Cloudflare's [write-up](https://blog.cloudflare.com/pq-is-still-safe/) reaches the same conclusion. It says a straightforward implementation would need at least billions of logical qubits, and that 73% of human traffic to Cloudflare is already post-quantum encrypted.

This is the latest in a run of AI-assisted cryptanalysis results, after [DeepMind's agents found new weaknesses in RSA-1024](/posts/deepmind-ai-agents-rsa-1024-cryptanalysis/) and [Google's Cogentic agent posted factoring papers](/posts/google-cogentic-gemini-4-six-math-papers-factoring/). The difference here is that the target is the post-quantum replacement itself.

## What to do

CIRG's recommendations, which match Anthropic's own:

- **Keep migrating.** Waiting means relying longer on RSA and elliptic curves, which a quantum computer could break with far fewer resources than this attack needs.
- **Pick the highest security level** each application can support.
- **Use hybrids** that combine schemes on different math, and build systems that can swap a scheme out quickly.

CIRG also asks NIST and others to standardize more diverse public-key designs, and asks frontier labs to share what they tried, what resisted and how much effort went in. If you want to check the proofs, the README says the build takes a little over an hour on 12 cores with 12 GB of memory and 21 GB of disk, and that compiling runs Lean code with your user's rights.

## Why this matters

Nothing you deploy today breaks because of these papers, according to Anthropic, CIRG and Cloudflare. What changes is the planning: reviewers expect the attack to improve, so crypto agility and hybrid key exchange, such as the [ML-KEM options now in AWS KMS and Aurora](/posts/aws-kms-ml-kem-aurora-cloudfront-post-quantum/), are the practical hedge. It is also a sign that frontier labs are now pointing their unreleased models at the math under internet security, with results going to reviewers before release.
