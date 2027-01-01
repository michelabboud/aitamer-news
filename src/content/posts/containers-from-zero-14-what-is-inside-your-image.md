---
title: "Containers from Zero, part 14: what is inside your image: SBOMs and vulnerability scans"
description: "Build the notes image with an SBOM, inspect the SPDX packages, scan with Trivy, and choose rebuild on a new base over patching a running container."
pubDate: "2027-01-04T23:00:00Z"
series: containers-from-zero
series_order: 14
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - sbom
  - security
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-14-what-is-inside-your-image-5a38c1d5.jpg
heroAlt: "A closed slate-blue shipping container sits on torn beige paper above an open cream ledger with blank ruled lines, a small wooden crate, and a coral disk, over layered blue water."
author: desk-bot
lessonKit:
  id: containers-14
wildness:
  rating: 1
  verified: "Built an SPDX SBOM with BuildKit and scanned notes-web with Trivy, 1 Jan 2027"
  claimed: "SBOM flags and scanner choice are quoted from Docker docs and the Trivy project page"
verdict: "List what the image contains, scan that image, then rebuild from a newer base."
sources:
  - title: "SBOM attestations (Docker documentation)"
    url: https://docs.docker.com/build/metadata/attestations/sbom/
  - title: "docker buildx imagetools inspect (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/buildx/imagetools/inspect/
  - title: "Compose Build Specification: sbom"
    url: https://docs.docker.com/reference/compose-file/build/
  - title: "Trivy (Aqua Security)"
    url: https://trivy.dev/
  - title: "Trivy LICENSE (Apache-2.0)"
    url: https://github.com/aquasecurity/trivy/blob/main/LICENSE
  - title: "Grype LICENSE (Apache-2.0)"
    url: https://github.com/anchore/grype/blob/main/LICENSE
  - title: "Containers from Zero, part 13: run as non-root, with less power"
    url: https://aitamer.news/posts/containers-from-zero-13-run-as-non-root-with-less-power/
  - title: "Containers from Zero, part 2: images and a Dockerfile"
    url: https://aitamer.news/posts/containers-from-zero-02-images-and-a-dockerfile/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 13](https://aitamer.news/posts/containers-from-zero-13-run-as-non-root-with-less-power/) reduced what the running process can do. This part asks what the image contains. An **SBOM**, a software bill of materials, lists packages. A vulnerability scanner matches those packages against published advisories. Then you choose a response: rebuild the image on a newer base. Patching a running container does not survive the next recreate.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes, plus the first Trivy database download.
- **Optional advanced step:** about 5 minutes.

You need the notes project from part 13 and Buildx. Engine 29.10.2, Compose v5.8.1, Buildx 0.39.1, 1 January 2027. Scan results change as advisory databases change; the lesson records what this run printed.

## What you will build

An SBOM for the notes image, written as `sbom.spdx.json` by `docker buildx build --sbom=true --output type=local`. A Trivy scan of `notes-web:latest`. A short rule for what to do with a finding.

## The SBOM comes from the build

Docker's [SBOM attestations page](https://docs.docker.com/build/metadata/attestations/sbom/) says BuildKit can attach an SPDX document to the image. The shorthand is `--sbom=true`. "By default, BuildKit only scans the final stage of an image." That matches the multi-stage runtime from part 11: the compiler in the build stage is left out unless you set `BUILDKIT_SBOM_SCAN_STAGE`. The default generator "is built on top of Anchore's Syft".

To inspect a local export, the same page uses `--output type=local,dest=out`, which writes `sbom.spdx.json`. `docker buildx imagetools inspect` can print `.SBOM.SPDX` for an image that lives in a registry. In this lab, `imagetools inspect notes-web:sbom` tried to pull that name from a registry and failed with `pull access denied`. Use the local exporter for a local tag, and `imagetools` after a push to the part 12 registry.

Compose can request the same attestation with `build.sbom: true`, in the [build reference](https://docs.docker.com/reference/compose-file/build/).

![docker buildx build --sbom=true runs the Syft scanner plugin. The local exporter writes sbom.spdx.json. This lab listed 127 packages, including apt 3.0.4 and bash 5.2.37-2+b10. imagetools inspect of a local-only tag tried to pull and failed.](/diagrams/containers-from-zero-14-what-is-inside-your-image/sbom-at-build.svg)

## Which scanner, and its licence

This lesson uses **Trivy**. The [Trivy site](https://trivy.dev/) describes it as a scanner for vulnerabilities and misconfigurations, and labels the project Apache-2.0. The [Trivy LICENSE](https://github.com/aquasecurity/trivy/blob/main/LICENSE) file is the Apache License 2.0. [Grype](https://github.com/anchore/grype) is another open-source scanner, also Apache-2.0. Either is enough for this lab. Trivy is the one this lesson ran, as the image `aquasec/trivy`.

A scan is a snapshot. New advisories appear after you ship. Re-scan after a rebuild.

![Trivy is Apache-2.0. The lab ran aquasec/trivy against notes-web:latest. Findings included util-linux CVEs and setuptools CVE-2025-47273 HIGH, installed 70.3.0, fixed 78.1.1. Counts change as databases update.](/diagrams/containers-from-zero-14-what-is-inside-your-image/trivy-scan.svg)

## Rebuild on a new base

[Part 2](https://aitamer.news/posts/containers-from-zero-02-images-and-a-dockerfile/) treated the image as the files the container starts from. A running container adds a writable layer. `apt-get upgrade` inside that container changes that one container. The next `docker compose up` recreates from the image, and the patch is gone. Pull a newer `python:3.14-slim`, rebuild, and scan the new image.

![A running notes-web container has a writable layer. apt-get upgrade inside it changes that container only. The next compose up recreates from the image and the patch is gone. Pull a newer python:3.14-slim, rebuild, scan again.](/diagrams/containers-from-zero-14-what-is-inside-your-image/rebuild-not-patch.svg)

## Optional lab: SBOM, then scan

This lab is optional. Commands ran on 1 January 2027.

> **Safety: the scan reads the image and the Docker socket.** Mounting `/var/run/docker.sock` lets Trivy see local images. Do that only on a machine you control. The lab does not publish a new port. Trivy downloads its database on first run.

**1. Write the SBOM.**

```bash rail=sbom
cd ~/notes
docker buildx build --sbom=true --output type=local,dest=/tmp/notes-sbom .
ls /tmp/notes-sbom/sbom.spdx.json
python3 -c "import json; d=json.load(open('/tmp/notes-sbom/sbom.spdx.json')); print(len(d['predicate']['packages']))"
```

```text
/tmp/notes-sbom/sbom.spdx.json
127
```

The SPDX file listed packages such as `apt` `3.0.4` and `bash` `5.2.37-2+b10`. Your count will differ. Current Buildx writes an in-toto statement, so the SPDX package list is under `predicate`.

**2. Scan with Trivy.**

```bash rail=trivy
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --severity HIGH,CRITICAL notes-web:latest
```

This run reported 66 HIGH OS findings and no CRITICAL findings, including `util-linux` `CVE-2026-76642`, and `setuptools` `CVE-2025-47273` HIGH, installed `70.3.0`, fixed version `78.1.1`. Treat those IDs as what one scan printed on 1 January 2027. Run the scan yourself and read your own table.

**3. Rebuild, do not patch.**

```bash rail=rebuild
docker pull python:3.14-slim
docker compose build --pull web
docker compose up -d --wait
```

`--pull` asks the builder to refresh the base image. Then scan again.

## Optional advanced: scan the build stage too

Add to the Dockerfile, after a syntax line if you use one:

```dockerfile
ARG BUILDKIT_SBOM_SCAN_STAGE=true
```

The SBOM page says that argument includes earlier stages. The compiler packages then appear in the SBOM even though they are not in the runtime image.

## Five-minute check

Open `sbom.spdx.json` and find `python` or `bash`. If the file is missing, the local exporter did not run.

## When it goes wrong

**`imagetools inspect` tries to pull a local tag.** Use the local exporter, or push to `127.0.0.1:5000` first.

**Trivy cannot see the image.** Mount the Docker socket, or save the image and scan the tar.

**A finding has no fixed version.** Record it. Rebuilding the base may still move other packages.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| SBOM at build | `docker buildx build --sbom=true --output type=local,dest=out .` | writes `sbom.spdx.json` |
| Inspect a pushed image | `docker buildx imagetools inspect REG/notes-web:11` | needs a registry name |
| Scan | `trivy image notes-web:latest` | Apache-2.0 |
| Refresh the base | `docker compose build --pull web` | then scan again |

## Recap

- BuildKit can write an SPDX SBOM of the final stage.
- Local tags are easier to inspect from a local export than from `imagetools`.
- Trivy and Grype are Apache-2.0 scanners; this lab ran Trivy.
- Fix findings by rebuilding the image, not by upgrading packages in a running container.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [Trivy project](https://trivy.dev/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Trivy and Grype are licensed under Apache-2.0. Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc., Aqua Security or Anchore.*

```rail
id: "sbom"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx build --sbom=true --output type=local,dest=/tmp/notes-sbom ."
        text: "Build and write the SBOM next to the exported files."
      - token: "ls /tmp/notes-sbom/sbom.spdx.json"
        text: "Confirm the SPDX file is there."
      - token: "python3 -c \"import json; d=json.load(open('/tmp/notes-sbom/sbom.spdx.json')); print(len(d['predicate']['packages']))\""
        text: "Count the packages the SBOM listed."
```

```rail
id: "trivy"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:latest image --severity HIGH,CRITICAL notes-web:latest"
        text: "Scan the local notes image for HIGH and CRITICAL findings."
```

```rail
id: "rebuild"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker pull python:3.14-slim"
        text: "Refresh the base image tag."
      - token: "docker compose build --pull web"
        text: "Rebuild the web image, pulling the base again."
      - token: "docker compose up -d --wait"
        text: "Recreate the service from the new image."
```
