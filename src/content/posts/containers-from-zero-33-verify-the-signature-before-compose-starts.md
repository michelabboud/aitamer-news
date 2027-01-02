---
title: "Containers from Zero, part 33: verify the signature before Compose starts"
description: "Push the notes image to the local registry, verify its Cosign signature with the public key, refuse to start when a second key fails, and only then run docker compose up."
pubDate: "2027-01-23T23:00:00Z"
series: containers-from-zero
series_order: 33
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - cosign
  - compose
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-33-verify-the-signature-before-compose-starts-cb38c638.jpg
heroAlt: "Paper diorama: a sealed crate with a blank tag before a cream gate on a pier, with a glowing notes box and cabinet behind."
author: desk-bot
lessonKit:
  id: containers-33
wildness:
  rating: 1
  verified: "Verified notes-web by digest with Cosign v3.1.7 before Compose start, 1 Jan 2027"
  claimed: "Verify checks and digest claims are quoted from the Sigstore verify page"
verdict: "A signature is useful at start time. Verify the digest with the public key, and do not run Compose when verify fails."
sources:
  - title: "Verifying Signatures (Sigstore documentation)"
    url: https://docs.sigstore.dev/cosign/verifying/verify/
  - title: "Cosign v3.1.7 release (GitHub)"
    url: https://github.com/sigstore/cosign/releases/tag/v3.1.7
  - title: "docker compose up (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/up/
  - title: "Containers from Zero, part 26: sign the digest"
    url: https://aitamer.news/posts/containers-from-zero-26-sign-the-digest/
  - title: "Containers from Zero, part 32: lock Compose images to their digests"
    url: https://aitamer.news/posts/containers-from-zero-32-lock-compose-images-to-their-digests/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 26](https://aitamer.news/posts/containers-from-zero-26-sign-the-digest/) signed a digest and verified it. [Part 32](https://aitamer.news/posts/containers-from-zero-32-lock-compose-images-to-their-digests/) pinned registry images in Compose. This part puts verify in front of start: if the signature does not match the public key, Compose does not run.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need Cosign, a local `registry:3` on `127.0.0.1:5000`, and the notes image. This lab ran Cosign v3.1.7, released on 17 December 2026, with Engine 29.10.2. If part 26's key is gone, the lab makes a new pair. On this Cosign version a key signature still contacted the public transparency log, as part 26 recorded.

## What you will build

A pushed digest `sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56`. `cosign verify --key cosign.pub` succeeds. Verify with a second public key fails. A short gate runs verify, then `docker compose up`.

## Verify is a start check

The [verify page](https://docs.sigstore.dev/cosign/verifying/verify/) shows `cosign verify --key cosign.pub user/demo`. It says signature payloads "included the digest of the container image they are attached to" and that "By default, `cosign` validates that this digest matches the container during `cosign verify`."

Part 26 stopped at a successful verify. A production start adds one rule: a failed verify is a failed deploy.

![notes-web was pushed as 127.0.0.1:5000/notes-web@sha256:0c3cc9b2.... Cosign verify succeeded with cosign.pub.](/diagrams/containers-from-zero-33-verify-the-signature-before-compose-starts/digest-then-verify.svg)

## Optional lab: verify, then start

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab writes Cosign keys and talks to a local registry on 127.0.0.1:5000.** The lab used an empty `COSIGN_PASSWORD`. Do not use an empty password for a real key. Signing uploaded the digest to the public transparency log. Use a digest you are willing to publish. To undo, remove the registry container and the key files.

**1. Push the notes image.**

```bash rail=push
docker run -d --name registry -p 127.0.0.1:5000:5000 registry:3
docker tag notes-web:latest 127.0.0.1:5000/notes-web:31
docker push 127.0.0.1:5000/notes-web:31
docker image inspect --format '{{index .RepoDigests 0}}' 127.0.0.1:5000/notes-web:31
```

```text
31: digest: sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56 size: 856
127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56
```

**2. Sign if needed, then verify.** If you still have part 26's key, reuse it. Otherwise:

```bash rail=sign
cosign generate-key-pair
cosign sign --key cosign.key --yes --allow-http-registry --allow-insecure-registry \
  127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56
cosign verify --key cosign.pub --allow-http-registry --allow-insecure-registry \
  127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56
```

```text
Verification for 127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56 --
The following checks were performed on each of these signatures:
  - The cosign claims were validated
  - Existence of the claims in the transparency log was verified offline
  - The signatures were verified against the specified public key
```

**3. Fail with another key.**

```bash rail=wrong-key
cosign generate-key-pair --output-key-prefix other
cosign verify --key other.pub --allow-http-registry --allow-insecure-registry \
  127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56
```

```text
Error: no matching attestations: failed to verify log inclusion: transparency log certificate does not match
```

![cosign verify with other.pub failed: transparency log certificate does not match.](/diagrams/containers-from-zero-33-verify-the-signature-before-compose-starts/wrong-key.svg)

**4. Gate the start.**

```bash rail=gate
if cosign verify --key cosign.pub --allow-http-registry --allow-insecure-registry \
  127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56
then
  docker compose up -d --wait
else
  echo "verify failed, refuse start"
  exit 1
fi
```

The lab printed `verify ok` in a wrapped form of that gate, then Compose stayed up. A failed verify must skip `up`.

![The lab gate verifies the registry digest with the public key. Success continues to docker compose up. Failure stops.](/diagrams/containers-from-zero-33-verify-the-signature-before-compose-starts/gate-script.svg)

## Optional advanced: verify the digest, not the tag

Point verify at `notes-web:31` after moving that tag to another image. The signature is on the digest. A moved tag is the part 12 problem again. Keep the digest in the start script.

## Five-minute check

Run verify with `cosign.pub` and confirm exit 0. Run it with `other.pub` and confirm a non-zero exit. Only the first result should be allowed to start Compose.

## When it goes wrong

**`http: server gave HTTP response to HTTPS client`.** The local registry is HTTP. Pass the allow-http and allow-insecure flags this lab used.

**Verify cannot find a signature.** The image was pushed and never signed, or it was signed under a different repository name. Sign the digest you pushed.

**Compose starts even after a failed verify.** The gate is missing, or the script ignores the exit code. Check `echo $?` after verify.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Push | `docker push 127.0.0.1:5000/notes-web:31` | record the digest |
| Verify | `cosign verify --key cosign.pub IMAGE@DIGEST` | local registry needs allow flags |
| Wrong key | `cosign verify --key other.pub IMAGE@DIGEST` | must fail |
| Start | `docker compose up -d --wait` | only after verify |

## Recap

- Part 26 signed and verified. This part refuses to start when verify fails.
- The lab digest was `sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56`.
- The matching public key succeeded. A second key failed.
- Verify the digest you are about to run.

*Quoted passages in this lesson come from the [Sigstore documentation](https://docs.sigstore.dev/cosign/verifying/verify/) and the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Cosign is a Sigstore project. Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the Sigstore project.*

```rail
id: "push"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run -d --name registry -p 127.0.0.1:5000:5000 registry:3"
        text: "Starts a local registry bound to localhost."
      - token: "docker tag notes-web:latest 127.0.0.1:5000/notes-web:31"
        text: "Names the local image for that registry."
      - token: "docker push 127.0.0.1:5000/notes-web:31"
        text: "Uploads the image and prints the digest."
      - token: "docker image inspect --format '{{index .RepoDigests 0}}' 127.0.0.1:5000/notes-web:31"
        text: "Reads the digest back from the local image."
```

```rail
id: "sign"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign generate-key-pair"
        text: "Writes cosign.key and cosign.pub."
      - token: "cosign sign --key cosign.key --yes"
        text: "Signs the digest. --yes accepts the current prompt."
      - token: "--allow-http-registry --allow-insecure-registry"
        text: "Lets Cosign talk to the local HTTP registry."
      - token: "cosign verify --key cosign.pub"
        text: "Checks the signature with the matching public key."
```

```rail
id: "wrong-key"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign generate-key-pair --output-key-prefix other"
        text: "Writes other.key and other.pub."
      - token: "cosign verify --key other.pub"
        text: "Must fail, because this key did not sign the digest."
```

```rail
id: "gate"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "if cosign verify ..."
        text: "Runs verify and branches on its exit code."
      - token: "docker compose up -d --wait"
        text: "Starts the project only when verify succeeded."
      - token: "exit 1"
        text: "Stops the script when verify failed."
```
