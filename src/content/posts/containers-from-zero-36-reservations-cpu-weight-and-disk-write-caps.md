---
title: "Containers from Zero, part 36: reservations, CPU weight and disk write caps"
description: "Set a memory reservation, CPU shares and a device write cap, then read memory.low, cpu.weight and io.max inside the container. Part 15 already set the hard caps."
pubDate: "2027-01-26T23:00:00Z"
series: containers-from-zero
series_order: 36
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - cgroups
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-36-reservations-cpu-weight-and-disk-write-caps-2cbdfe01.jpg
heroAlt: "Paper diorama: a crate on a coral cushion, a balance scale with weights, and a funnel with a coral valve dripping sand."
author: desk-bot
lessonKit:
  id: containers-36
wildness:
  rating: 1
  verified: "Read memory.low 33554432, cpu.weight 59 and io.max wbps 1048576, 1 Jan 2027"
  claimed: "memory.low, cpu.weight and io.max meanings are quoted from the kernel cgroup v2 documentation"
verdict: "A hard cap stops a container. A reservation, a CPU weight and a write cap change how it shares the host when the host is busy."
sources:
  - title: "Resource constraints (Docker documentation)"
    url: https://docs.docker.com/engine/containers/resource_constraints/
  - title: "Runtime metrics: cgroup v2 files (Docker documentation)"
    url: https://docs.docker.com/engine/containers/runmetrics/
  - title: "Control Group v2 (Linux kernel documentation)"
    url: https://docs.kernel.org/admin-guide/cgroup-v2.html
  - title: "Container specification: mem_reservation, cpu_shares, blkio_config"
    url: https://docs.docker.com/reference/compose-file/container-spec/
  - title: "docker container run (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/container/run/
  - title: "Containers from Zero, part 15: memory, CPU and process limits"
    url: https://aitamer.news/posts/containers-from-zero-15-memory-cpu-and-process-limits/
  - title: "Containers from Zero, part 35: embedded DNS on a user-defined network"
    url: https://aitamer.news/posts/containers-from-zero-35-embedded-dns-on-a-user-defined-network/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 15](https://aitamer.news/posts/containers-from-zero-15-memory-cpu-and-process-limits/) set `mem_limit`, `cpus` and `pids_limit`, then read `memory.max`, `cpu.max` and `pids.max`. Those are hard caps. This part sets three softer or narrower controls: a memory reservation, CPU shares, and a disk write cap. Then you read the cgroup v2 files those flags wrote.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 5 minutes.

You need a cgroup v2 Linux host. Confirm with `docker info --format '{{.CgroupVersion}}'`, which printed `2` on this lab machine. Engine 29.10.2, 1 January 2027. The write-cap step needs the host device that holds `/`. On this VM that was `/dev/vdc`.

## What you will build

One Alpine container with `--memory 64m --memory-reservation 32m --cpu-shares 512` and `--device-write-bps` of 1 MiB per second. Inside it, `memory.max` was `67108864`, `memory.low` was `33554432`, `memory.high` stayed `max`, `cpu.weight` was `59`, and `io.max` listed `wbps=1048576`.

## Three files beyond the hard caps

Docker's [resource constraints page](https://docs.docker.com/engine/containers/resource_constraints/) says `--memory-reservation` "Allows you to specify a soft limit smaller than `--memory`". `--cpu-shares` sets a relative weight, default 1024, and "This is only enforced when CPU cycles are constrained." The [run reference](https://docs.docker.com/reference/cli/docker/container/run/) lists `--device-write-bps` as "Limit write rate (bytes per second) to a device."

The kernel [cgroup v2 documentation](https://docs.kernel.org/admin-guide/cgroup-v2.html) describes the files. "`memory.low`" is "Best-effort memory protection." "`cpu.weight`" "proportionally distributes CPU cycles to active children" and "The default is 100." "`io.max`" is a "BPS and IOPS based IO limit" keyed by device numbers, with `wbps` as "Max write bytes per second." "`memory.high`" is a throttle: "Going over the high limit never invokes the OOM killer."

On this Engine 29.10.2 host, `--memory-reservation 32m` wrote `memory.low`, and `memory.high` stayed `max`. Read the files on your host and record the mapping you see.

![memory.low 33554432 from --memory-reservation 32m. cpu.weight 59 from --cpu-shares 512. io.max wbps=1048576 from --device-write-bps 1mb.](/diagrams/containers-from-zero-36-reservations-cpu-weight-and-disk-write-caps/three-files.svg)

Compose names the same ideas `mem_reservation`, `cpu_shares` and `blkio_config.device_write_bps` in the [container specification](https://docs.docker.com/reference/compose-file/container-spec/).

## Optional lab: set the three controls, then read the files

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab starts one throwaway container and applies a write cap to the host disk that holds `/`.** The notes project stays up. A 1 MiB per second write cap can slow that one container. To undo, the container exits because of `--rm`.

**1. Find the device and run the container.**

```bash rail=cgroup
findmnt -n -o SOURCE /
docker run --rm --memory 64m --memory-reservation 32m --cpu-shares 512 --device-write-bps /dev/vdc:1mb alpine:3.24 sh -c 'echo memory.max=$(cat /sys/fs/cgroup/memory.max); echo memory.low=$(cat /sys/fs/cgroup/memory.low); echo memory.high=$(cat /sys/fs/cgroup/memory.high); echo cpu.weight=$(cat /sys/fs/cgroup/cpu.weight); echo io.max=$(cat /sys/fs/cgroup/io.max)'
```

```text
/dev/vdc
memory.max=67108864
memory.low=33554432
memory.high=max
cpu.weight=59
io.max=254:32 rbps=max wbps=1048576 riops=max wiops=max
```

Replace `/dev/vdc` with the device `findmnt` printed. 33554432 is 32 MiB. 1048576 is 1 MiB. Default `cpu.weight` on this host was 100; shares 512 produced 59.

![memory.low default is 0; the lab reservation set 33554432. cpu.weight default is 100; shares 512 became 59. memory.high stayed max.](/diagrams/containers-from-zero-36-reservations-cpu-weight-and-disk-write-caps/defaults.svg)

**2. Compare with an unlimited container.**

```bash
docker run --rm alpine:3.24 sh -c 'echo memory.low=$(cat /sys/fs/cgroup/memory.low); echo cpu.weight=$(cat /sys/fs/cgroup/cpu.weight)'
```

Without the flags, expect `memory.low` 0 or the parent default, and `cpu.weight` 100.

![Part 15 set memory.max, cpu.max and pids.max. This lesson reads memory.low, cpu.weight and io.max.](/diagrams/containers-from-zero-36-reservations-cpu-weight-and-disk-write-caps/part15.svg)

## Optional advanced: Compose keys

```yaml
    mem_reservation: 32m
    cpu_shares: 512
    blkio_config:
      device_write_bps:
        - path: /dev/vdc
          rate: 1mb
```

Add those under `web` only if you want the notes process to carry the same controls. Recreate `web` and read the three files with `docker compose exec web`.

## Five-minute check

Run the lab container and confirm `memory.low` is 33554432 and `cpu.weight` is not 100. If `io.max` is empty, the device path was wrong.

## When it goes wrong

**`memory.low` stays 0.** The reservation flag was omitted, or this Engine mapped it elsewhere. Read `memory.high` and `memory.low` and record what your host did.

**`io.max` is empty.** `--device-write-bps` needs a real block device. `findmnt -n -o SOURCE /` on this VM printed `/dev/vdc`. A device mapper name can differ.

**`cpu.weight` stays 100.** `--cpu-shares` was omitted. Default shares are 1024, which this host showed as weight 100.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Reservation | `--memory-reservation 32m` | lab saw memory.low 33554432 |
| CPU weight | `--cpu-shares 512` | lab saw cpu.weight 59 |
| Write cap | `--device-write-bps /dev/vdc:1mb` | lab saw wbps=1048576 |
| Read files | `cat /sys/fs/cgroup/memory.low /sys/fs/cgroup/cpu.weight /sys/fs/cgroup/io.max` | inside the container |
| Device | `findmnt -n -o SOURCE /` | host root device |

## Recap

- Part 15 set hard caps. This part set a reservation, a CPU weight and a write cap.
- On this host, reservation wrote `memory.low`, and `memory.high` stayed `max`.
- `--cpu-shares 512` became `cpu.weight` 59. The default weight is 100.
- `io.max` listed the write cap in bytes per second.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [Linux kernel cgroup v2 documentation](https://docs.kernel.org/admin-guide/cgroup-v2.html). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "cgroup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "findmnt -n -o SOURCE /"
        text: "Prints the device that holds the host root filesystem."
      - token: "docker run --rm --memory 64m --memory-reservation 32m --cpu-shares 512"
        text: "Sets a hard memory cap, a reservation, and CPU shares."
      - token: "--device-write-bps /dev/vdc:1mb"
        text: "Caps writes to that device at 1 MiB per second. Use your own device."
      - token: "cat /sys/fs/cgroup/memory.max"
        text: "Reads the cgroup v2 files inside the container."
```
