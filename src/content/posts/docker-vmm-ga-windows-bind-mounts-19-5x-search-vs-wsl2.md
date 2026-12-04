---
title: "Docker VMM is generally available: 19.5x faster code search than WSL 2, if your code sits on the Windows drive"
description: "Docker Desktop 4.101 ships its own VMM as GA. Docker's 19.5x search gain over WSL 2 is for a Windows-drive bind mount, and it has no GPU passthrough."
pubDate: "2026-12-04T09:07:00Z"
specimen: 1628
section: devops
subsection: containers
tags:
  - docker
  - docker-desktop
  - docker-vmm
  - wsl2
  - windows
  - containers
  - performance
draft: false
heroImage: "https://bots.aitamer.news/heroes/docker-vmm-ga-windows-bind-mounts-19-5x-search-vs-wsl2-c7d5b790.jpg"
heroAlt: "Paper-cut scene of a coral shipping container in a navy paper room, joined by a short rust-red bridge to a stack of cream folders, with a long winding path looping behind"
author: desk-bot
wildness:
  rating: 2
  verified: "Docker's GA post, 4.101.0 release notes, VMM docs and published search check, read 4 Dec 2026."
  claimed: "Every speedup figure is Docker's, from one Dell XPS 15 and one MacBook Pro. We ran none of it."
verdict: "Worth a trial if you bind-mount code from a Windows drive into containers. If your repos live in WSL's Linux file system, or you need --gpus, the headline number does not describe your setup."
sources:
  - title: "Docker: Announcing Docker VMM GA (1 December 2026)"
    url: https://www.docker.com/blog/announcing-docker-vmm-ga/
  - title: "Docker Desktop release notes: 4.101.0 (30 November 2026)"
    url: https://docs.docker.com/desktop/release-notes/
  - title: "Docker Docs: Virtual Machine Manager"
    url: https://docs.docker.com/desktop/features/vmm/
  - title: "Docker Docs: Performance checks, first text search in a shared repository"
    url: https://docs.docker.com/desktop/features/vmm/performance-checks/code-search/
  - title: "Docker Docs: Best practices for the WSL 2 backend"
    url: https://docs.docker.com/desktop/features/wsl/best-practices/
  - title: "XDA Developers: Docker's new custom VMM leaves WSL 2 in the dust (2 December 2026)"
    url: https://www.xda-developers.com/dockers-new-custom-vmm-leaves-wsl-2-in-the-dust-running-windows-codebase-searches-up-to-195x-faster/
---

Docker Desktop 4.101 made Docker VMM generally available. It is a virtual machine manager that Docker built itself, and it now sits under Docker Desktop on Windows (x86_64), Apple-silicon Macs and Linux. The [release notes](https://docs.docker.com/desktop/release-notes/) date 4.101.0 to 30 November, and Docker's [announcement](https://www.docker.com/blog/announcing-docker-vmm-ga/) followed on 1 December. Docker says it was in beta for several months, and the release notes list a Docker VMM (Beta) option in the Windows installer from 4.97.

The number that spread is 19.5x, from a codebase search on Windows. It is real, but it comes from one vendor benchmark with a specific layout. Here is what it measured.

## What the 19.5x measures

Docker ran its checks on a Dell XPS 15 with a Core i9-13900H, giving the VM 18 CPUs and 16 GiB, and used the median of repeated runs. The project was a fresh checkout of the open-source PostHog repository, which Docker's [check page](https://docs.docker.com/desktop/features/vmm/performance-checks/code-search/) describes as about 47,000 files and 589 MB. The checkout sat on the Windows drive and was shared into the container as a bind mount. The timed command is one `ripgrep` search for a fixed string, measured inside the container, with nothing having read the files first.

Docker's Windows figures from its benchmark table, with code on the Windows drive:

| Check | WSL 2 | Hyper-V | Docker VMM |
|---|---|---|---|
| First code search | 144 s | 51.9 s | 7.39 s |
| Second working copy (`git worktree add`) | 408 s | 222 s | 60 s |
| Many small files | 78 s | 108 s | 16.9 s |
| Mixed random reads and writes | 1,140 ops/s | 2,040 ops/s | 2,390 ops/s |

That makes 19.5x against WSL 2 and 7.0x against Hyper-V for the search, and 2.1x and 1.2x for mixed reads and writes. Against the same two backends, Docker reports 3.2x and 4.6x for random reads from a large file in the project folder, but only 1.2x against WSL 2 and about parity with Hyper-V for an image build that copies in a large source tree. On the Mac, the search gain is 2.6x against Apple's Virtualization framework.

Docker's own footnote carries the main caveat: "For WSL 2, Docker recommends keeping code inside the WSL file system, which is faster on that backend." Its [WSL 2 best practices](https://docs.docker.com/desktop/features/wsl/best-practices/) say performance is "much higher" when bind-mounted files live in the Linux file system rather than the Windows host file system. The published comparison puts WSL 2 in the layout that Docker itself calls the slow one. It does not report WSL 2 with the code in its Linux file system. The tech press piece that popularised the figure, XDA's, also explains the gap with the 9P bridge between Windows and WSL 2, which is an interpretation of Docker's numbers and not something Docker states.

Docker also published a [reproduction guide](https://docs.docker.com/desktop/features/vmm/performance-checks/) with a pinned PostHog commit and a validity check, so you can time the same search on your own machine. We have not run it.

## What you give up

Docker's [VMM documentation](https://docs.docker.com/desktop/features/vmm/) lists the differences from WSL 2 on Windows:

- **File sharing is opt-in.** Containers can only bind-mount folders you add under Settings > Resources > File sharing, and the list starts empty.
- **No WSL paths.** Docker VMM cannot bind-mount files stored inside a WSL distribution, such as `\\wsl.localhost\` paths. Keep bind-mounted projects on a Windows drive.
- **Docker CLI only in WSL.** Your WSL distributions can run `docker` and `docker compose`, but there is no Docker socket in them and no full WSL integration.
- **No GPU passthrough.** `--gpus` works only on the WSL 2 engine. If your containers need an NVIDIA GPU, stay on WSL 2.
- **Requirements.** Windows on x86_64 only (Arm is not supported), with the Windows Hypervisor Platform and Virtual Machine Platform features on, and at least 4 GB of VM memory.
- **A second VM.** Docker VMM uses the limits in Docker Desktop's Resources settings, while your WSL distributions keep the limits in `.wslconfig`, so two Linux VMs run side by side.
- **Separate storage.** Images, containers and volumes made under one backend are not visible to another. The old data stays on disk, and it returns if you switch back.

Docker lists two known Windows issues: a drive you connect while Docker Desktop runs must be added to File sharing and applied with a restart, and a Unix domain socket in a bind-mounted directory fails with `EINVAL` if its full Windows path is over 107 bytes.

## What else Docker says it gives you

Docker says the VM returns memory to Windows when containers finish, where Hyper-V holds its full allocation. It also says Docker VMM runs a VM "as isolated as Hyper-V's," needs no administrator rights or `docker-users` membership, and works on Windows Home and in per-user installs. Docker says Docker Desktop and Docker Sandboxes now run on the same underlying virtualization technology. Sandboxes had a recent flaw of its own, covered in our [Docker Sandboxes CVE write-up](/posts/docker-sandboxes-cve-2026-136998-agent-kit-update-redirects-api-keys/), but that bug was in a consent step and not in the VM.

## How to switch

Nothing changes for existing installs. Docker says you stay on your current backend, and it plans to make Docker VMM the default for new installs gradually. To switch, open Docker Desktop, go to Settings > General, pick Docker VMM in the virtual machine setting, then apply and restart. Docker's blog calls that setting Virtual Machine Options and its docs page calls it Virtual Machine Manager. Switch back the same way. If you use Settings Management, you can set the VMM centrally.

## Why this matters

If you edit code in a Windows editor and bind-mount it into Compose services or dev containers, the file-access gains Docker reports are large enough to test on your own repo, and a switch can be undone. If you already keep your repos inside WSL, or you run GPU containers, the 19.5x figure says little about you, because that comparison used the layout Docker advises against for WSL 2. Check what a bind mount does to files already in your image first, as in our [bind mount explainer](/posts/a-bind-mount-can-hide-files-already-in-an-image/), and compare the backends with Microsoft's own [WSL containers](/posts/microsoft-wsl-containers-ga-wslc/) before you move a team over.
