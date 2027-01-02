---
title: "Containers from Zero, part 23: one image, two architectures"
description: "Inspect a multi-platform image index, build linux/amd64 and linux/arm64 variants of a small image, and see why a foreign binary needs emulation before it can run."
pubDate: "2027-01-13T23:00:00Z"
series: containers-from-zero
series_order: 23
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - buildx
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-23-one-image-two-architectures-dcc073be.jpg
heroAlt: "Paper diorama: two identical tagged cream crates, one on a sand platform and one on a slate-blue platform, with a magnifier."
author: caret
lessonKit:
  id: containers-23
wildness:
  rating: 1
  verified: "Built and ran amd64 and arm64 variants with Buildx 0.39.1, 1 Jan 2027"
  claimed: "QEMU speed and builder requirements are quoted from the Docker multi-platform page"
verdict: "A multi-platform tag names an index. Each platform has its own manifest, and a foreign binary runs only when the host can emulate it."
sources:
  - title: "Multi-platform builds (Docker documentation)"
    url: https://docs.docker.com/build/building/multi-platform/
  - title: "containerd image store (Docker documentation)"
    url: https://docs.docker.com/engine/storage/containerd/
  - title: "docker buildx imagetools inspect (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/buildx/imagetools/inspect/
  - title: "Containers from Zero, part 22: remap container root"
    url: https://aitamer.news/posts/containers-from-zero-22-remap-container-root/
  - title: "Containers from Zero, part 12: tags, digests and a registry of your own"
    url: https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 22](https://aitamer.news/posts/containers-from-zero-22-remap-container-root/) put the system daemon back on the containerd image store. This part uses that store to hold one image name with two CPU architectures. The notes image stays `linux/amd64` on this host. You build a tiny image for `linux/amd64` and `linux/arm64`, then run each variant.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need Buildx and the containerd image store. This lab ran on 1 January 2027 with Docker Engine 29.10.2 and Buildx v0.39.1, on an `x86_64` host. `uname -m` printed `x86_64`.

## What you will build

A folder with a two-line Dockerfile. A local tag `notes-arch:multi` whose index lists `linux/amd64` and `linux/arm64`. `docker run --platform linux/amd64` prints `x86_64`. `docker run --platform linux/arm64` prints `aarch64` after emulation is registered.

## An index points at platform manifests

The [multi-platform page](https://docs.docker.com/build/building/multi-platform/) says a multi-platform image "contain[s] a manifest list, pointing to multiple manifests, each of which points to a different configuration and set of layers." When you pull, Docker "automatically selects the correct variant based on the host's architecture."

Part 12 already treated a digest as the name of one manifest. An index has its own digest, and each platform manifest has another.

The same page says containers share the host kernel, so you cannot run a `linux/amd64` container on an arm64 host without emulation, and you cannot run a Windows container on a Linux host. Part 28 returns to Windows.

Engine 29 uses the containerd image store by default on a fresh install. That store "supports multi-platform images out of the box." Part 22 showed that `userns-remap` turns that store off, which is why remap stayed off.

![python:3.14-slim is an index. Arrows point at a linux/amd64 manifest, a linux/arm64 manifest, and attestation manifests marked unknown/unknown. A pull on this host selects amd64.](/diagrams/containers-from-zero-23-one-image-two-architectures/index-and-manifests.svg)

## Building the foreign platform

`--platform linux/amd64,linux/arm64` asks Buildx for both variants. A `RUN` step for arm64 executes an arm64 binary. On this host the first attempt failed with `exec /bin/sh: exec format error`.

The Docker page describes three strategies: QEMU emulation, several native builders, and cross-compilation. Emulation "can be much slower than native builds." The documented install for a missing emulator is:

```bash
docker run --privileged --rm tonistiigi/binfmt --install all
```

That command is privileged. The lab uses it only to register `arm64`, and only after the failure above.

![Left, an amd64 RUN succeeds on this host. Right, an arm64 RUN fails with exec format error until qemu-aarch64 is registered in binfmt_misc. After registration, uname -m prints aarch64.](/diagrams/containers-from-zero-23-one-image-two-architectures/emulation.svg)

## Optional lab: build and run both variants

This lab is optional. Every command ran on 1 January 2027 with Docker Engine 29.10.2 and Buildx v0.39.1.

> **Safety: one step runs a privileged container to register CPU emulation.** `tonistiigi/binfmt --install arm64` changes host kernel state so foreign binaries can run. It does not touch the notes project. To undo emulation, reboot, or follow that image's uninstall instructions. Remove the lab image with `docker image rm notes-arch:multi`.

**1. Inspect a published index.**

```bash rail=inspect
uname -m
docker buildx imagetools inspect python:3.14-slim
```

The inspect output listed `linux/amd64`, other Linux platforms, and manifests with `Platform: unknown/unknown` and `vnd.docker.reference.type: attestation-manifest`. Part 25 reads those attestations.

**2. Try a foreign binary before emulation.**

```bash
docker run --rm --platform linux/arm64 alpine:3.24 uname -m
```

```text
exec /bin/uname: exec format error
```

**3. Build both platforms.**

```bash rail=build
mkdir -p ~/arc3-multi && cd ~/arc3-multi
printf '%s\n' 'FROM alpine:3.24' 'RUN uname -m > /arch' > Dockerfile
docker buildx build --platform linux/amd64,linux/arm64 -t notes-arch:multi .
```

On this host the default builder failed at the arm64 `RUN` with `exec format error`. After host emulation was registered, the same default builder finished the multi-platform build and `--load` imported the index. The next part's container builder can also finish that build, because BuildKit ships emulators for the build itself. Running the result still needs host emulation.

**4. Register arm64 emulation, then build and run.**

```bash rail=run
docker run --privileged --rm tonistiigi/binfmt --install arm64
docker buildx build --platform linux/amd64,linux/arm64 -t notes-arch:multi --load .
docker run --rm --platform linux/amd64 notes-arch:multi cat /arch
docker run --rm --platform linux/arm64 notes-arch:multi cat /arch
```

The binfmt container printed `installing: arm64 OK`. After that, the two runs printed `x86_64` and `aarch64`. If the install reports OK and `uname -m` still prints `exec format error`, check that `/proc/sys/fs/binfmt_misc` is mounted and lists `qemu-aarch64`.

`--load` imported the index into this Engine's containerd store. `docker image ls notes-arch` showed `notes-arch:multi`.

![Three results. amd64 run prints x86_64. arm64 run before binfmt prints exec format error. arm64 run after binfmt prints aarch64.](/diagrams/containers-from-zero-23-one-image-two-architectures/two-runs.svg)

## Optional advanced: cross-compilation

The multi-platform page shows `FROM --platform=$BUILDPLATFORM` so a compile step runs on the builder's own architecture and writes a binary for `TARGETARCH`. That path avoids emulating the compiler. The notes Dockerfile compiles `psycopg-c` inside the build stage, so an arm64 notes image still needs either emulation or a cross toolchain.

## Five-minute check

Run `docker run --rm --platform linux/arm64 alpine:3.24 uname -m`. After this lab it should print `aarch64`. If it prints `exec format error`, emulation is not registered.

## When it goes wrong

**`exec format error` during build or run.** The host cannot execute that architecture. Register the emulator, or build only the host platform. If `tonistiigi/binfmt` reports OK and the error remains, mount `binfmt_misc` and confirm `qemu-aarch64` is listed.

**`docker buildx imagetools inspect notes-arch:multi` tries to pull from a registry.** A local tag with no registry host is not a registry name. Push first, as part 12 did, or inspect the remote name.

**The default builder cannot load a multi-platform result.** Use the containerd image store, or the container builder in the next part, and pass `--load` or `--push`.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Host architecture | `uname -m` | `x86_64` on this lab |
| Read an index | `docker buildx imagetools inspect NAME` | one manifest per platform |
| Build two platforms | `docker buildx build --platform linux/amd64,linux/arm64` | needs a builder that can produce both |
| Run one variant | `docker run --platform linux/arm64 IMAGE` | foreign binaries need emulation |
| Register emulation | `docker run --privileged --rm tonistiigi/binfmt --install arm64` | privileged |

## Recap

- A multi-platform tag is an index of per-platform manifests.
- This host runs `x86_64` binaries unless emulation is registered.
- The containerd image store can keep the index locally.
- The notes app stays on `linux/amd64` until a later push asks for more platforms.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "inspect"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "uname -m"
        text: "Print the host CPU architecture."
      - token: "docker buildx imagetools inspect python:3.14-slim"
        text: "List the platform manifests behind the tag."
```

```rail
id: "build"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx build --platform linux/amd64,linux/arm64 -t notes-arch:multi --load ."
        text: "Ask for both architectures in one build and import the index."
```

```rail
id: "run"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run --privileged --rm tonistiigi/binfmt --install arm64"
        text: "Register the arm64 emulator on this host."
      - token: "docker run --rm --platform linux/arm64 notes-arch:multi cat /arch"
        text: "Run the arm64 variant and print the architecture it recorded."
```
