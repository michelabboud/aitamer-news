---
title: "Containers from Zero, part 25: provenance travels with the push"
description: "Push the notes image with provenance and an SBOM, inspect both attestations on the registry copy, and see why a container builder cannot reach a registry bound to 127.0.0.1."
pubDate: "2027-01-15T23:00:00Z"
series: containers-from-zero
series_order: 25
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - sbom
  - provenance
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-25-provenance-travels-with-the-push-be11cb1d.jpg
heroAlt: "Paper diorama: a cream crate tied with coral string, a blank tag and a small blank booklet, beside a cream registry hut."
author: caret
lessonKit:
  id: containers-25
wildness:
  rating: 1
  verified: "Pushed notes-web with provenance and SBOM to registry:3, 1 Jan 2027"
  claimed: "Attestation contents and CI defaults are quoted from the Docker build documentation"
verdict: "Provenance records how the image was built. Push the image so the attestation stays with the digest, then inspect that digest."
sources:
  - title: "Provenance attestations (Docker documentation)"
    url: https://docs.docker.com/build/metadata/attestations/slsa-provenance/
  - title: "SBOM attestations (Docker documentation)"
    url: https://docs.docker.com/build/metadata/attestations/sbom/
  - title: "Add attestations with GitHub Actions (Docker documentation)"
    url: https://docs.docker.com/build/ci/github-actions/attestations/
  - title: "Deploy a registry server (CNCF Distribution)"
    url: https://distribution.github.io/distribution/about/deploying/
  - title: "Containers from Zero, part 24: a builder in a container"
    url: https://aitamer.news/posts/containers-from-zero-24-a-builder-in-a-container/
  - title: "Containers from Zero, part 14: what is inside your image: SBOMs and vulnerability scans"
    url: https://aitamer.news/posts/containers-from-zero-14-what-is-inside-your-image-sboms-and-vulnerability-scans/
  - title: "Containers from Zero, part 12: tags, digests and a registry of your own"
    url: https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 14](https://aitamer.news/posts/containers-from-zero-14-what-is-inside-your-image-sboms-and-vulnerability-scans/) wrote an SBOM to a local folder. [Part 12](https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/) pushed an image to a registry on this machine. This part puts those two steps together: the notes image is pushed with provenance and an SBOM attached, and you read both from the registry copy.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes, most of it the notes image rebuild.
- **Optional advanced step:** about 5 minutes.

You need the notes project, Buildx, and port 5000 free on `127.0.0.1`. This lab ran on 1 January 2027 with Docker Engine 29.10.2 and Buildx v0.39.1. Part 14 already covered scanning. This part attaches the SBOM and leaves the scan to that earlier lesson.

## What you will build

A `registry:3` container on `127.0.0.1:5000`. The tag `127.0.0.1:5000/notes-web:21`, whose index digest on this run was `sha256:ad32ef8172736c768ca948d77597d358811fb018b84e1b85baeee1bf7e7645e8`. `imagetools inspect` shows a `linux/amd64` manifest and an attestation manifest. The SBOM lists `psycopg@3.3.9`.

## Provenance describes the build

The [provenance page](https://docs.docker.com/build/metadata/attestations/slsa-provenance/) says provenance attestations "describe how and where your image was built," including timestamps, build parameters, and materials. The shorthand is `--provenance=true`. `mode=min` is the default. `mode=max` adds the Dockerfile and the build steps. The page warns that `mode=max` "exposes the values of build arguments."

Part 14's SBOM page still applies: `--sbom=true` attaches an SPDX document. After a push, `docker buildx imagetools inspect` can print `.Provenance` and `.SBOM`.

The [GitHub Actions attestations page](https://docs.docker.com/build/ci/github-actions/attestations/) says a CI build that loads the image onto the runner adds no attestations, because that output "doesn't support attestations." The documented CI path pushes the image. This lab uses the same push, against the local registry from part 12.

![The build produces an image manifest and an attestation manifest. Both are pushed. The tag points at an index. imagetools inspect reads provenance and the SBOM from that index.](/diagrams/containers-from-zero-25-provenance-travels-with-the-push/push-attestations.svg)

## A container builder and localhost

The registry listens on the host. The default builder shares the daemon, so `127.0.0.1:5000` works. A `docker-container` builder that uses the default bridge sees its own loopback. On this lab, `--builder arc3builder --push` failed with `dial tcp 127.0.0.1:5000: connect: connection refused`. Recreating the builder with `--driver-opt network=host` made the same push succeed.

![Host registry on 127.0.0.1:5000. The default builder can push to it. The container builder on the default network cannot. The same builder with network=host can.](/diagrams/containers-from-zero-25-provenance-travels-with-the-push/localhost-trap.svg)

## Optional lab: push the notes image with attestations

This lab is optional. Every command ran on 1 January 2027. Digests on your machine will differ.

> **Safety: this lab publishes a registry on 127.0.0.1:5000 and pushes the notes image.** The registry has no TLS and no login, which the [deploy guide](https://distribution.github.io/distribution/about/deploying/) calls appropriate only for testing. `mode=max` provenance includes the Dockerfile. Do not put secrets in build arguments. To undo, `docker rm -f registry` and delete the pushed tags from your notes. The notes app on port 8080 can stay up.

**1. Start the registry.**

```bash rail=registry
docker run -d --name registry -p 127.0.0.1:5000:5000 -e OTEL_TRACES_EXPORTER=none registry:3
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5000/v2/
```

The curl check printed `200`.

**2. Push with the default builder.**

```bash rail=push
cd ~/notes
docker buildx build --builder default --platform linux/amd64 \
  --provenance=mode=max --sbom=true \
  -t 127.0.0.1:5000/notes-web:21 --push .
```

**3. Inspect the pushed index.**

```bash rail=inspect
docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21
docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21 \
  --format '{{ json .Provenance.SLSA.buildDefinition.internalParameters }}'
docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21 \
  --format '{{ range .SBOM.SPDX.packages }}{{ .name }}@{{ .versionInfo }}{{ println }}{{ end }}'
```

The index listed `linux/amd64` and an attestation manifest. Provenance named `builderPlatform` `linux/amd64`. The SBOM listed 127 packages, including `psycopg@3.3.9`, `psycopg-c@3.3.9` and `libpq5@17.12-0+deb13u1`.

**4. See the container-builder localhost failure, then fix it.**

```bash
docker buildx build --builder arc3builder --platform linux/amd64 \
  --provenance=mode=max --sbom=true \
  -t 127.0.0.1:5000/notes-web:21 --push .
```

That command failed with connection refused. Then:

```bash
docker buildx rm arc3builder
docker buildx create --name arc3builder --driver docker-container --driver-opt network=host --bootstrap
docker buildx build --builder arc3builder --platform linux/amd64 \
  --provenance=mode=min --sbom=true \
  -t 127.0.0.1:5000/notes-web:21-hostnet --push .
```

The host-network push printed a digest and finished.

![imagetools inspect of the pushed tag shows the image digest, the attestation manifest, builderPlatform linux/amd64, and package lines for psycopg.](/diagrams/containers-from-zero-25-provenance-travels-with-the-push/inspect-output.svg)

## Optional advanced: min and max

Rebuild once with `--provenance=mode=min` and once with `mode=max`. `mode=max` provenance is larger because it carries the Dockerfile. Use `mode=min` when build arguments might hold values you do not want in the attestation.

## Five-minute check

Run `docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21 --format '{{ len .SBOM.SPDX.packages }}'`. You should see a package count greater than zero. If the command says `not found`, the push did not land.

## When it goes wrong

**`connection refused` on `127.0.0.1:5000` from a container builder.** The builder's loopback is not the host. Use the default builder, or recreate the container builder with `network=host`.

**`imagetools inspect` shows no SBOM.** The build omitted `--sbom=true`, or you inspected a local tag that was never pushed.

**The registry port is busy.** Part 12 used the same port. Stop the old registry container first.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Start a test registry | `docker run -d -p 127.0.0.1:5000:5000 registry:3` | localhost only |
| Attach provenance and SBOM | `--provenance=mode=max --sbom=true --push` | push, do not only load |
| Read the index | `docker buildx imagetools inspect REG/NAME:TAG` | image plus attestation |
| Read packages | `--format` with `.SBOM.SPDX.packages` | after the push |
| Container builder to localhost | `--driver-opt network=host` | otherwise 127.0.0.1 is the builder |

## Recap

- Part 14 made a local SBOM. This part attaches provenance and the SBOM to a pushed image.
- The digest is what later parts sign.
- A container builder cannot push to a registry that is only on the host loopback unless it shares the host network.
- CI docs use the same push, because loading the image drops attestations.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [CNCF Distribution documentation](https://distribution.github.io/distribution/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Distribution is a CNCF project. Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the CNCF.*

```rail
id: "registry"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run -d --name registry -p 127.0.0.1:5000:5000 -e OTEL_TRACES_EXPORTER=none registry:3"
        text: "Start a test registry on localhost port 5000."
      - token: "curl -sS -o /dev/null -w '%{http_code}\\n' http://127.0.0.1:5000/v2/"
        text: "A 200 means the registry is answering."
```

```rail
id: "push"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx build --builder default --platform linux/amd64 --provenance=mode=max --sbom=true -t 127.0.0.1:5000/notes-web:21 --push ."
        text: "Build the notes image, attach provenance and an SBOM, and push."
```

```rail
id: "inspect"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21"
        text: "Show the pushed index, including the attestation manifest."
```
