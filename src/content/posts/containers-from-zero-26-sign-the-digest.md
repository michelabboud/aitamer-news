---
title: "Containers from Zero, part 26: sign the digest"
description: "Make a Cosign key pair, sign the notes image by digest, verify it with the public key, and see a second key fail. Keyless signing needs an identity login this lab does not use."
pubDate: "2027-01-16T23:00:00Z"
series: containers-from-zero
series_order: 26
section: devops
subsection: containers
tags:
  - containers-from-zero
  - cosign
  - signing
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-26-sign-the-digest-089fd585.jpg
heroAlt: "Paper diorama: a cream crate sealed with coral string and a round coral wax seal, with a blank tag and two paper keys."
author: caret
lessonKit:
  id: containers-26
wildness:
  rating: 1
  verified: "Signed and verified notes-web by digest with Cosign v3.1.7, 1 Jan 2027"
  claimed: "Keyless signing and transparency-log behaviour are quoted from the Sigstore documentation"
verdict: "Sign the digest. A tag can move. Verify with the public key before you trust the pull."
sources:
  - title: "Signing Containers (Sigstore documentation)"
    url: https://docs.sigstore.dev/cosign/signing/signing_with_containers/
  - title: "Signing with Self-Managed Keys (Sigstore documentation)"
    url: https://docs.sigstore.dev/cosign/key_management/signing_with_self-managed_keys/
  - title: "Verifying Signatures (Sigstore documentation)"
    url: https://docs.sigstore.dev/cosign/verifying/verify/
  - title: "Keyless signing overview (Sigstore documentation)"
    url: https://docs.sigstore.dev/cosign/signing/overview/
  - title: "Containers from Zero, part 25: provenance travels with the push"
    url: https://aitamer.news/posts/containers-from-zero-25-provenance-travels-with-the-push/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
---

[Part 25](https://aitamer.news/posts/containers-from-zero-25-provenance-travels-with-the-push/) pushed the notes image and recorded its digest. A digest names content. It does not say who published that content. This part signs that digest with Cosign and verifies the signature with the matching public key.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need Cosign, the registry from part 25, and the pushed tag `127.0.0.1:5000/notes-web:21`. This lab ran on 1 January 2027 with Cosign v3.1.7. The Cosign binary is separate from Docker.

## What you will build

Files `cosign.key` and `cosign.pub`. A signature attached to `127.0.0.1:5000/notes-web@sha256:ad32ef8172736c768ca948d77597d358811fb018b84e1b85baeee1bf7e7645e8`. `cosign verify --key cosign.pub` succeeds. Verify with a different public key fails. `cosign tree` lists the signature.

## Sign the digest

The [signing page](https://docs.sigstore.dev/cosign/signing/signing_with_containers/) shows `cosign sign --key cosign.key $IMAGE`. The [self-managed keys page](https://docs.sigstore.dev/cosign/key_management/signing_with_self-managed_keys/) says `cosign generate-key-pair` writes `cosign.key` and `cosign.pub`, and that `COSIGN_PASSWORD` can supply the password.

The [verify page](https://docs.sigstore.dev/cosign/verifying/verify/) shows `cosign verify --key cosign.pub user/demo`. It also says signature payloads include the digest, and that verify checks that digest.

A tag can move, as part 12 showed. Sign `name@sha256:...`.

![A tag points at a digest. Cosign signs the digest and uploads the signature to the registry. Verify reads the signature and checks it with cosign.pub.](/diagrams/containers-from-zero-26-sign-the-digest/sign-the-digest.svg)

## Keyless signing is a different path

The [keyless overview](https://docs.sigstore.dev/cosign/signing/overview/) says keyless signing binds an ephemeral key to an OpenID Connect identity, and records the event in the Rekor transparency log. That path needs a browser or an identity token. This lab uses a local key pair so it can run without that login.

On this Cosign version, a key signature still contacted the public transparency log. The first `cosign sign` printed the Sigstore terms of use. The digest of the lab image was submitted to that log. Use a digest you are willing to publish, or follow current Cosign documentation for a signing config that omits the log.

![Two paths. Key pair: generate-key-pair, sign --key, verify --key. Keyless: identity login, short-lived certificate, transparency log. This lab uses the key pair.](/diagrams/containers-from-zero-26-sign-the-digest/key-or-keyless.svg)

## Optional lab: sign and verify

This lab is optional. Every command ran on 1 January 2027 with Cosign v3.1.7. Your digest will differ; copy it from `imagetools inspect`.

> **Safety: this lab writes a private key and uploads a signature.** `cosign.key` can sign anything that key is trusted for. Keep it out of the notes image and out of git. The default sign uploaded the signature record to the public transparency log. The registry is still the unauthenticated localhost registry from part 25. To undo, delete `cosign.key`, `cosign.pub` and the extra key pair. The signature on the registry stays until the registry is removed.

**1. Generate a key pair.**

```bash rail=keys
mkdir -p ~/arc3-sign && cd ~/arc3-sign
export COSIGN_PASSWORD=''
cosign generate-key-pair
```

Empty `COSIGN_PASSWORD` is only for this lab. A real key needs a password.

**2. Sign the digest from part 25.**

```bash rail=sign
DIGEST=$(docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21 --format '{{ .Manifest.Digest }}')
echo "$DIGEST"
cosign sign --key cosign.key --yes --allow-http-registry 127.0.0.1:5000/notes-web@"$DIGEST"
```

`--allow-http-registry` is required because the test registry speaks HTTP. `--yes` accepts the upload prompt. On this run the digest was `sha256:ad32ef8172736c768ca948d77597d358811fb018b84e1b85baeee1bf7e7645e8`, and Cosign printed `Pushing signature to: 127.0.0.1:5000/notes-web`.

**3. Verify, then try the wrong key.**

```bash rail=verify
cosign verify --key cosign.pub --allow-http-registry 127.0.0.1:5000/notes-web@"$DIGEST"
cosign generate-key-pair --output-key-prefix other
cosign verify --key other.pub --allow-http-registry 127.0.0.1:5000/notes-web@"$DIGEST"
cosign tree --allow-http-registry 127.0.0.1:5000/notes-web@"$DIGEST"
```

The matching key printed that the claims were validated and the signature matched the public key. The other key failed. `cosign tree` listed a signature artifact under the digest.

![Verify with cosign.pub succeeds. Verify with other.pub fails. An unsigned tag has no signature for tree to list.](/diagrams/containers-from-zero-26-sign-the-digest/verify-or-fail.svg)

## Optional advanced: sign the tag

Sign `127.0.0.1:5000/notes-web:21` and then move that tag with a new push. Verify the old digest. The signature stays with the digest that was signed.

## Five-minute check

Run `cosign verify --key cosign.pub --allow-http-registry` against the digest you signed. It should succeed. Run the same command against `127.0.0.1:5000/notes-web:21-hostnet`, the unsigned tag from part 25. It should fail.

## When it goes wrong

**`http: server gave HTTP response to HTTPS client`.** The local registry is HTTP. Add `--allow-http-registry`.

**`no signatures found`.** You verified a tag or digest that was never signed, or the sign command failed.

**Cosign asks for a password.** `COSIGN_PASSWORD` is unset, or it does not match the key.

**Sign stops at a terms prompt.** Read the prompt. `--yes` accepts it. The transparency log then stores a record of the signature.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Make a key pair | `cosign generate-key-pair` | writes cosign.key and cosign.pub |
| Sign a digest | `cosign sign --key cosign.key IMAGE@sha256:...` | the digest names the content |
| Verify | `cosign verify --key cosign.pub IMAGE@sha256:...` | fails with the wrong key |
| List signatures | `cosign tree IMAGE@sha256:...` | registry must support referrers |
| Local HTTP registry | `--allow-http-registry` | test registries only |

## Recap

- A digest names content. A signature says which key attested to that digest.
- This lab used a local key pair. Keyless signing needs an identity login.
- Verify failed with a different public key.
- The next part pulls the same image with Podman.

*Quoted passages in this lesson come from the [Sigstore documentation](https://docs.sigstore.dev/). aitamer.news is not affiliated with or endorsed by the Sigstore project or the Linux Foundation.*

```rail
id: "keys"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign generate-key-pair"
        text: "Write a private key and a public key for this lab."
```

```rail
id: "sign"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign sign --key cosign.key --yes --allow-http-registry 127.0.0.1:5000/notes-web@\"$DIGEST\""
        text: "Sign that digest and upload the signature to the local registry."
```

```rail
id: "verify"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign verify --key cosign.pub --allow-http-registry 127.0.0.1:5000/notes-web@\"$DIGEST\""
        text: "Check the signature with the matching public key."
      - token: "cosign tree --allow-http-registry 127.0.0.1:5000/notes-web@\"$DIGEST\""
        text: "List the signature attached to the digest."
```
