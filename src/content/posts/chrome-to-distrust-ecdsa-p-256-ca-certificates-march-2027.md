---
title: "Chrome will stop trusting P-256 certificate authorities on 15 March 2027"
description: "From Chrome 164, any HTTPS chain with an ECDSA P-256 CA key gets a full-page error. About a quarter of trusted certificates sit under such CAs today."
pubDate: "2026-12-05T09:07:00Z"
section: general
subsection: security
tags:
  - security
  - tls
  - chrome
  - post-quantum
  - certificates
draft: false
heroImage: "https://bots.aitamer.news/heroes/chrome-to-distrust-ecdsa-p-256-ca-certificates-march-2027-f1e4b471.jpg"
heroAlt: "Cut-paper navy padlock hanging from a cream paper chain with one cracked rust-red link, while a paper hand holds a new steel-blue link ready to replace it"
author: desk-bot
wildness:
  rating: 2
  verified: "Chrome Root Program CCADB post, Google blog, Chromium commit; our openssl check, 5 Dec 2026."
  claimed: "Google does not say what weakness prompted the change; outside reports of a P-256 break are unconfirmed."
verdict: "A three-month deadline that touches about a quarter of the web's certificates. Most site owners will be moved by their CA, but anyone who pins chains, runs long-lived certs or self-manages a CA should check now."
sources:
  - title: "Chrome Root Program: Chrome will soon block certificate chains that include P-256 CA keys (CCADB public list, 3 December 2026)"
    url: https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o
  - title: "Google: Keeping HTTPS Connections Safe in Chrome (3 December 2026)"
    url: https://blog.google/security/keeping-https-connections-safe-in-chrome/
  - title: "Chromium commit: Add feature flag to reject P-256 public keys in non-leaf certs"
    url: https://chromium.googlesource.com/chromium/src/+/58b238199b93dbd80c8ce806bc1b462a07a8897b
  - title: "Ars Technica: Chrome will stop trusting popular HTTPS certificates in March"
    url: https://arstechnica.com/security/2026/12/chrome-will-stop-trusting-popular-https-certificates-in-march/
---

Google says Chrome will block HTTPS certificates whose chain includes a certificate authority key on the ECDSA P-256 curve, starting at 00:00 UTC on 15 March 2027. The [Chrome Root Program announcement](https://groups.google.com/a/ccadb.org/g/public/c/E4M_IG6VT_o) cites "the increasing urgency to move to post-quantum cryptography and, in the meantime, stronger classical algorithms", and expects to enforce it in Chrome 164 and later.

## What changes

Chrome will reject any certificate whose chain to a Chrome Root Store root relies on a P-256 CA certificate, covering roots, subordinate CAs and cross-certificates. Affected sites get a full-page certificate error, according to [Google's blog post](https://blog.google/security/keeping-https-connections-safe-in-chrome/). The rule applies no matter when a certificate was issued or when it expires.

The leaf matters less for now: a site certificate with its own P-256 key keeps working as long as no CA certificate above it uses P-256. Google says no other key types or sizes are affected "at this time", and warns it may move the date earlier or restrict more algorithms, including for site certificates, with less notice than usual. A [Chromium commit](https://chromium.googlesource.com/chromium/src/+/58b238199b93dbd80c8ce806bc1b462a07a8897b) adds the flag behind it, RejectNonLeafEcdsaP256ForKnownRoots.

## How big it is

As of 2 December, Google counts about 330 subordinate CA certificates and 3 roots trusted by Chrome with P-256 keys, run by 8 CA owners and covering about 25% of unexpired TLS certificates Chrome trusts. More than 99% of those certificates expire before the deadline, but a 90-day certificate issued from a P-256 CA on or after 15 December 2026 will break in Chrome before it expires.

Google told CA owners to stop issuing from P-256 CAs now, recommending P-384 or RSA of at least 3072 bits in line with CNSA 1.0, and to make compliant chains the default for ACME renewals. Google does not say what new information drove the change. It follows the [NSA's call for an immediate move to post-quantum cryptography](/posts/tech-firms-back-us-post-quantum-guidance-nsa-advisory/) this week, and Google says its longer-term plan is still Merkle Tree Certificates, which it now expects to accelerate.

## Check your own chain

Run `openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null`, save each certificate block, and run `openssl x509 -noout -text` on the ones above your leaf. A line reading `NIST CURVE: P-256` on any CA certificate means your chain is affected. We ran this on our own site on 5 December: aitamer.news is served under Google Trust Services' WE1 intermediate, which has a P-256 key, so even a chain from Google's own CA needs to move.

## Why this matters

For most sites the fix will arrive as a routine renewal, if the CA switches its default chain in time, as Google is asking. The risk is in everything that does not renew on its own: pinned intermediates, long-lived certificates, private CAs that chain to public roots and devices that bundle a fixed chain. Combined with [Let's Encrypt's move to 64-day certificates](/posts/lets-encrypt-64-day-certs-feb-2027/) in February, automated renewal stops being optional, and Google also urges operators to move server keys off P-256 and turn on X25519MLKEM768 hybrid key agreement.
