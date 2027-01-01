---
title: "Containers from Zero, part 28: Windows images need Windows"
description: "Inspect a Windows Nano Server image from a Linux host, pull it, and read the run failure. A container shares the host kernel, so a Windows image needs a Windows host."
pubDate: "2027-01-18T23:00:00Z"
series: containers-from-zero
series_order: 28
section: devops
subsection: containers
tags:
  - containers-from-zero
  - windows
  - docker
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-28-windows-images-need-windows-e5ea5ae5.jpg
heroAlt: "Paper diorama: a pale blue-grey crate before a cream doorway of the wrong shape, with a small house on a separate island."
author: caret
lessonKit:
  id: containers-28
wildness:
  rating: 2
  verified: "Inspected and pulled nanoserver:ltsc2022 on Linux Engine 29.10.2, 1 Jan 2027"
  claimed: "Windows host needs are quoted from Microsoft Learn; this lab did not run one"
verdict: "You can inspect a Windows image from Linux. Running it needs a Windows kernel, which this Linux host does not have."
sources:
  - title: "Windows and containers (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/
  - title: "Set up Linux containers on Windows (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/virtualization/windowscontainers/deploy-containers/set-up-linux-containers
  - title: "Prepare Windows for containers (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/virtualization/windowscontainers/quick-start/set-up-environment
  - title: "Multi-platform builds (Docker documentation)"
    url: https://docs.docker.com/build/building/multi-platform/
  - title: "Containers from Zero, part 27: the same image with Podman"
    url: https://aitamer.news/posts/containers-from-zero-27-the-same-image-with-podman/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
---

[Part 27](https://aitamer.news/posts/containers-from-zero-27-the-same-image-with-podman/) pulled a Linux notes image with a second engine. This part looks at an image built for a different kernel. The notes app stays on Linux. You inspect Microsoft's Nano Server image, pull it onto this Linux host, and read why `docker run` fails.

## Time and setup

- **Reading:** about 10 minutes.
- **Optional lab:** about 12 minutes.
- **Optional advanced step:** about 3 minutes.

You need Docker on Linux and network access to `mcr.microsoft.com`. This lab ran on 1 January 2027 with Docker Engine 29.10.2 on Ubuntu 24.04, `x86_64`. It did not use a Windows machine.

## What you will build

Nothing that stays running. `docker buildx imagetools inspect` shows `windows/amd64` for `mcr.microsoft.com/windows/nanoserver:ltsc2022`. `docker pull --platform windows/amd64` stores the layers. `docker image inspect` reports `Os=windows`. `docker run` fails. The notes app keeps serving on port 8080.

## A container shares the host kernel

The [Windows containers overview](https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/) says a container "is an isolated, lightweight package for running an application on the host operating system" and "runs on top of the host operating system's kernel." The base image supplies the user-mode system files the kernel does not. Microsoft lists Nano Server as "the smallest Windows Server image."

The [Linux containers on Windows page](https://learn.microsoft.com/en-us/virtualization/windowscontainers/deploy-containers/set-up-linux-containers) says the reverse case in one sentence: "Since containers share a kernel with the container host, however, running Linux containers directly on Windows isn't an option." Windows uses a Linux VM for that. A Linux host has no matching Windows kernel for a Windows container.

Docker's [multi-platform page](https://docs.docker.com/build/building/multi-platform/) says the same limit: you cannot run a Windows container on a Linux host.

The [Windows setup page](https://learn.microsoft.com/en-us/virtualization/windowscontainers/quick-start/set-up-environment) says Windows 10 and 11 need Professional or Enterprise and Hyper-V, and Windows Server can run Windows containers with a supported runtime. This lab quotes those requirements. It does not install them.

![A Linux host runs Linux containers on the Linux kernel. A Windows host runs Windows containers on the Windows kernel. An arrow from a Windows image to the Linux host stops at the kernel.](/diagrams/containers-from-zero-28-windows-images-need-windows/two-kernels.svg)

## Inspect and pull stop before a running container

A registry can serve a Windows manifest to a Linux client. Pulling stores the layers. Starting the process needs the matching kernel and the Windows user names in the image config.

On this host, `docker run` printed a platform warning and then `unable to find user ContainerUser: no matching entries in passwd file`. That error is what this Linux engine reported. The image inspect still said `Os=windows`.

![imagetools inspect lists windows/amd64. docker pull stores the image. docker image inspect prints Os=windows. docker run fails. notes-web stays linux/amd64.](/diagrams/containers-from-zero-28-windows-images-need-windows/inspect-then-fail.svg)

## Optional lab: inspect a Windows image on Linux

This lab is optional. Every command ran on 1 January 2027 with Docker Engine 29.10.2. The Nano Server pull is large; sizes on your machine will differ.

> **Safety: this lab pulls a Windows base image onto a Linux host and tries to run it.** The run is expected to fail. The pull uses disk space. It does not change the notes project. To undo, `docker image rm mcr.microsoft.com/windows/nanoserver:ltsc2022`.

**1. Inspect the index without pulling.**

```bash rail=inspect
docker buildx imagetools inspect mcr.microsoft.com/windows/nanoserver:ltsc2022
```

```text
MediaType: application/vnd.docker.distribution.manifest.list.v2+json
Digest:    sha256:c977d4012a88237627951f917efb2e2f4098c952dd9d86b3423838bfa16e279b
  Platform:  windows/amd64
  OSVersion: 10.0.20348.6019
```

**2. Pull and inspect the local image.**

A plain `docker pull` of that name failed on this Linux host with `no matching manifest for linux/amd64/v4`. Pass the Windows platform so the engine stores the layers:

```bash rail=pull
docker pull --platform windows/amd64 mcr.microsoft.com/windows/nanoserver:ltsc2022
docker image inspect mcr.microsoft.com/windows/nanoserver:ltsc2022 --format 'Os={{.Os}} Arch={{.Architecture}} OsVersion={{.OsVersion}}'
```

```text
Os=windows Arch=amd64 OsVersion=10.0.20348.6019
```

**3. Try to run it.**

```bash rail=run
uname -s -m
docker run --rm mcr.microsoft.com/windows/nanoserver:ltsc2022 cmd /c echo hi
```

```text
Linux x86_64
WARNING: The requested image's platform (windows/amd64) does not match the detected host platform (linux/amd64/v4) and no specific platform was requested
docker: Error response from daemon: unable to find user ContainerUser: no matching entries in passwd file
```

**4. Confirm the notes app is still Linux.**

```bash
docker compose -f ~/notes/compose.yaml ps
docker image inspect notes-web:latest --format '{{.Os}}/{{.Architecture}}'
```

![The lab host is Linux x86_64. The Windows image is stored and labelled windows/amd64. The run command fails. The notes services stay up.](/diagrams/containers-from-zero-28-windows-images-need-windows/lab-result.svg)

## Optional advanced: what a Windows host would change

On Windows Server, the setup page says you install a container runtime and then run a Windows image. On Windows 10 or 11, Docker Desktop can switch between Linux containers and Windows containers. This series does not run those steps.

## Five-minute check

Run `docker image inspect mcr.microsoft.com/windows/nanoserver:ltsc2022 --format '{{.Os}}'` and `uname -s`. You should see `windows` and `Linux`. Those two words are the whole point of the lab.

## When it goes wrong

**The pull is slow or fails.** A plain pull on this Linux host failed with `no matching manifest`. Pass `--platform windows/amd64`. The Nano Server image is much larger than Alpine. Check disk space and registry access.

**`docker run` fails with a user or platform error.** That is the expected result on Linux. Read `docker image inspect` and stop.

**You need to run the image.** Use a Windows host that meets the Microsoft requirements. This Linux lab cannot do that.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Read the remote index | `docker buildx imagetools inspect mcr.microsoft.com/windows/nanoserver:ltsc2022` | platform windows/amd64 |
| Pull on Linux | `docker pull --platform windows/amd64` that name | stores layers; does not make them runnable |
| See the stored OS | `docker image inspect --format '{{.Os}}'` | windows |
| Try to run | `docker run --rm IMAGE cmd /c echo hi` | fails on this Linux host |
| Host kernel | `uname -s` | Linux here |

## Recap

- Containers share the host kernel.
- A Windows image can be inspected and pulled from Linux.
- This lab's `docker run` failed, and the image OS stayed `windows`.
- The notes app remains a Linux image.

*Quoted passages in this lesson come from [Microsoft Learn](https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/) and the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. Windows is a trademark of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft or Docker, Inc.*

```rail
id: "inspect"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker buildx imagetools inspect mcr.microsoft.com/windows/nanoserver:ltsc2022"
        text: "Read the remote manifest list and its Windows platform."
```

```rail
id: "pull"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker pull --platform windows/amd64 mcr.microsoft.com/windows/nanoserver:ltsc2022"
        text: "Store the Windows image layers on this Linux host."
      - token: "docker image inspect mcr.microsoft.com/windows/nanoserver:ltsc2022 --format 'Os={{.Os}} Arch={{.Architecture}} OsVersion={{.OsVersion}}'"
        text: "Confirm the stored image is a Windows image."
```

```rail
id: "run"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run --rm mcr.microsoft.com/windows/nanoserver:ltsc2022 cmd /c echo hi"
        text: "Attempt to start the Windows image. On this Linux host the daemon refuses."
```
