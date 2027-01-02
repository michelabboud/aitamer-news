---
title: "Containers from Zero, part 24: a builder in a container"
description: "Create a Buildx builder that runs BuildKit in its own container, keep its cache in a volume, and see why a build with no --load or --push leaves the image only in that cache."
pubDate: "2027-01-14T23:00:00Z"
series: containers-from-zero
series_order: 24
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - buildx
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-24-a-builder-in-a-container-4a4aa997.jpg
heroAlt: "Paper diorama: an open slate-blue container used as a workshop, with a bench, a small crate and a cache chest inside."
author: caret
lessonKit:
  id: containers-24
wildness:
  rating: 1
  verified: "Created a docker-container builder and reused its cache, 1 Jan 2027"
  claimed: "Driver advantages and the missing-output warning are quoted from the Docker builder docs"
verdict: "The default builder writes into the engine. A docker-container builder keeps its own cache, and you must say --load or --push to get the image out."
sources:
  - title: "Builders (Docker documentation)"
    url: https://docs.docker.com/build/builders/
  - title: "Docker container driver (Docker documentation)"
    url: https://docs.docker.com/build/builders/drivers/docker-container/
  - title: "Multi-platform builds (Docker documentation)"
    url: https://docs.docker.com/build/building/multi-platform/
  - title: "Containers from Zero, part 23: one image, two architectures"
    url: https://aitamer.news/posts/containers-from-zero-23-one-image-two-architectures/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 23](https://aitamer.news/posts/containers-from-zero-23-one-image-two-architectures/) built two architectures and ran into the default builder's limits. This part creates a second builder: BuildKit running in a container. That builder can finish a multi-platform build, and it keeps cache in a volume of its own.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need the `~/arc3-multi` folder from part 23. This lab ran on 1 January 2027 with Docker Engine 29.10.2 and Buildx v0.39.1. `docker buildx ls` reported BuildKit `v0.35.2` inside both builders.

## What you will build

A builder named `arc3builder` using the `docker-container` driver. A volume `buildx_buildkit_arc3builder0_state`. A rebuild of `notes-arch:multi` that prints `CACHED` on the second run. The image loaded into the engine with `--load`.

## The default builder lives in the daemon

The [builders page](https://docs.docker.com/build/builders/) says Docker Engine "automatically creates a builder" that uses the BuildKit library bundled with the daemon. That builder's driver is `docker`. `docker build` always uses it. `docker buildx build` uses whichever builder is selected.

Other drivers include `docker-container`, which "creates a dedicated BuildKit container using Docker."

![Left, the default builder sits inside dockerd and writes images straight into the engine. Right, arc3builder is a container running BuildKit, with cache in a named volume. The client talks to whichever builder is selected.](/diagrams/containers-from-zero-24-a-builder-in-a-container/two-builders.svg)

## The image stays in the builder until you ask

The [container driver page](https://docs.docker.com/build/builders/drivers/docker-container/) lists advantages over the default driver: a chosen BuildKit image, multi-arch builds, and cache import and export. It also shows this warning when a build names no output:

```text
WARNING: No output specified with docker-container driver. Build result will only remain in the build cache. To push result image into registry use --push or to load image into docker use --load
```

`--load` copies the result into the engine. `--push` sends it to a registry. Part 25 uses `--push`.

The same page says the driver stores BuildKit state in a dedicated volume, and that `docker buildx rm --keep-state` can leave that volume for a later builder of the same name.

![A build with no output flag ends in the builder cache. --load imports the image into docker image ls. --push sends it to a registry. The notes app still uses images the engine already has.](/diagrams/containers-from-zero-24-a-builder-in-a-container/load-or-push.svg)

## Optional lab: create the builder and reuse its cache

This lab is optional. Every command ran on 1 January 2027 with Buildx v0.39.1.

> **Safety: this lab starts a BuildKit container and a cache volume.** It pulls `moby/buildkit:buildx-stable-1`. It does not stop the notes app. To undo, run `docker buildx rm arc3builder`. That removes the builder container. Add nothing else unless you also want the cache volume gone; `docker buildx rm` without `--keep-state` removes the state volume too.

**1. Create and select the builder.**

```bash rail=create
docker buildx create --name arc3builder --driver docker-container --bootstrap
docker buildx ls
docker volume ls
```

`docker buildx ls` showed `arc3builder` with driver `docker-container` and status `running`. `docker volume ls` included `buildx_buildkit_arc3builder0_state`.

**2. Build with no output flag, and read the warning.**

```bash
cd ~/arc3-multi
docker buildx build --builder arc3builder --platform linux/amd64,linux/arm64 -t notes-arch:multi .
```

The arm64 `RUN` succeeded on this builder even before host emulation was registered. The command then printed the warning that the result remained in the build cache.

**3. Load the image, then build again.**

```bash rail=cache
docker buildx build --builder arc3builder --platform linux/amd64,linux/arm64 -t notes-arch:multi --load .
docker buildx build --builder arc3builder --platform linux/amd64,linux/arm64 -t notes-arch:multi --load .
docker image ls notes-arch
```

The second build printed `CACHED` for the `RUN` steps. `docker image ls` listed `notes-arch:multi`.

**4. Inspect the builder.**

```bash
docker buildx inspect arc3builder
```

The inspect output named driver `docker-container`, BuildKit `v0.35.2`, and platforms including `linux/amd64`.

![First build runs the steps. Second build marks those steps CACHED. The cache lives in the builder volume, separate from the notes images.](/diagrams/containers-from-zero-24-a-builder-in-a-container/cache-hit.svg)

## Optional advanced: host network for a local registry

A container builder has its own network namespace. `127.0.0.1` inside that builder is the builder, not your machine. Part 25 shows the push failure that follows, and the fix `--driver-opt network=host`.

## Five-minute check

Run `docker buildx ls`. You should see `default` and `arc3builder`. Then rebuild `notes-arch:multi` with `--builder arc3builder --load` and confirm the `RUN` lines say `CACHED`.

## When it goes wrong

**The build succeeds and `docker image ls` has no new tag.** The container driver kept the result in cache. Add `--load` or `--push`.

**`docker build` ignores `arc3builder`.** The builders page says `docker build` stays on the default builder. Use `docker buildx build --builder arc3builder`, or set `BUILDX_BUILDER`.

**The builder container cannot start.** Read `docker buildx inspect --bootstrap`. The first create pulls the BuildKit image.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| List builders | `docker buildx ls` | `*` is selected |
| Create a container builder | `docker buildx create --name NAME --driver docker-container --bootstrap` | starts BuildKit |
| Keep the result | `--load` or `--push` | otherwise cache only |
| See cache | rebuild and look for `CACHED` | stored in the builder volume |
| Remove the builder | `docker buildx rm NAME` | removes the state volume unless `--keep-state` |

## Recap

- The default builder is part of the daemon.
- A `docker-container` builder runs BuildKit separately and keeps its own cache.
- Without `--load` or `--push`, that builder does not hand the image to the engine.
- Part 23's multi-platform build can finish on this builder.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx create --name arc3builder --driver docker-container --bootstrap"
        text: "Start a BuildKit container and wait until it is ready."
      - token: "docker buildx ls"
        text: "Confirm the new builder is running."
```

```rail
id: "cache"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx build --builder arc3builder --platform linux/amd64,linux/arm64 -t notes-arch:multi --load ."
        text: "Build both platforms and import the result into the engine."
      - token: "docker image ls notes-arch"
        text: "The loaded tag is now visible to docker run."
```
