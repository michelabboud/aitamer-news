---
title: "Containers from Zero, part 39: watch disk, metrics and the daemon"
description: "Read docker system df for images, volumes and build cache, fetch Prometheus metrics from 127.0.0.1:9323, and name the two directories Engine 29 uses for images and volumes."
pubDate: "2027-01-29T23:00:00Z"
series: containers-from-zero
series_order: 39
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - observability
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-39-watch-disk-metrics-and-the-daemon-5b9e8d2d.jpg
heroAlt: "Paper diorama: three stacked trays, a blank gauge and a coral tube leading to a small slate engine box."
author: desk-bot
lessonKit:
  id: containers-39
wildness:
  rating: 1
  verified: "Read docker system df and HTTP 200 from 127.0.0.1:9323/metrics, 1 Jan 2027"
  claimed: "Engine 29 containerd store paths and metrics-addr behaviour are quoted from the Docker daemon docs"
verdict: "Watch disk with docker system df, and scrape daemon metrics on localhost. Image layers and volumes can live in two directories."
sources:
  - title: "docker system df (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/system/df/
  - title: "Collect Docker metrics with Prometheus"
    url: https://docs.docker.com/engine/daemon/prometheus/
  - title: "Docker daemon configuration overview: data directory"
    url: https://docs.docker.com/engine/daemon/
  - title: "dockerd reference: metrics-addr"
    url: https://docs.docker.com/reference/cli/dockerd/
  - title: "Containers from Zero, part 10: clean up, and the edge of one machine"
    url: https://aitamer.news/posts/containers-from-zero-10-clean-up-and-the-edge-of-one-machine/
  - title: "Containers from Zero, part 38: daemon defaults and live restore"
    url: https://aitamer.news/posts/containers-from-zero-38-daemon-defaults-and-live-restore/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 10](https://aitamer.news/posts/containers-from-zero-10-clean-up-and-the-edge-of-one-machine/) used `docker system df` to prove a cleanup. [Part 38](https://aitamer.news/posts/containers-from-zero-38-daemon-defaults-and-live-restore/) set `metrics-addr` on localhost. This part uses those two tools as a watch, and names where Engine 29 stores image layers and volumes.

## Time and setup

- **Reading:** about 10 minutes.
- **Optional lab:** about 12 minutes.
- **Optional advanced step:** about 5 minutes.

You need the daemon settings from part 38, including `metrics-addr` `127.0.0.1:9323`. Engine 29.10.2 with the containerd image store, 1 January 2027. Sizes on your host will differ.

## What you will build

A `docker system df` summary. A metrics scrape that returns HTTP 200 and `engine_daemon_` lines. A note of `/var/lib/containerd` for image content and `/var/lib/docker` for volumes.

## Disk first

`docker system df` "displays information regarding the amount of disk space used by the Docker daemon" ([df reference](https://docs.docker.com/reference/cli/docker/system/df/)). `-v` adds per-image and per-volume rows. Networks are omitted because they do not consume disk space.

![docker system df on this lab host: Images 6 and 827.8MB, Containers 4, Local Volumes 2 and 118.1MB, Build Cache 12 and 213MB.](/diagrams/containers-from-zero-39-watch-disk-metrics-and-the-daemon/system-df.svg)

The [daemon overview](https://docs.docker.com/engine/daemon/) says that with the containerd image store, "the default for Docker Engine 29.0 and later on fresh installations", image contents and container snapshots live in `/var/lib/containerd`, while volumes and other daemon data stay in `/var/lib/docker`. This lab host used that store: `docker info` reported driver `overlayfs`.

![Engine 29 keeps image contents in /var/lib/containerd. Volumes stay in /var/lib/docker.](/diagrams/containers-from-zero-39-watch-disk-metrics-and-the-daemon/stores.svg)

## Metrics on localhost

The [Prometheus page](https://docs.docker.com/engine/daemon/prometheus/) says to set `metrics-addr` in daemon.json. "You can only monitor Docker itself. You can't currently monitor your application using the Docker target." Binding `0.0.0.0` exposes the port; the lab used `127.0.0.1:9323`. The [dockerd reference](https://docs.docker.com/reference/cli/dockerd/) says requests to `127.0.0.1:9323/metrics` receive Prometheus format metrics.

![curl http://127.0.0.1:9323/metrics returned HTTP 200 and engine_daemon_container_actions_seconds_count.](/diagrams/containers-from-zero-39-watch-disk-metrics-and-the-daemon/metrics.svg)

## Optional lab: disk, then metrics

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab reads disk and metrics. It does not prune.** Do not run `docker system prune` here. Part 10 already covered cleanup. The metrics port stays on localhost.

**1. Disk.**

```bash rail=df
docker system df
docker system df -v | head
```

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          6         4         827.8MB   2.299MB (0%)
Containers      4         4         110.6kB   0B (0%)
Local Volumes   2         2         118.1MB   0B (0%)
Build Cache     12        0         213MB     28.67kB
```

**2. Metrics.**

```bash rail=metrics
curl -sS -o /dev/null -w 'metrics_http=%{http_code}\n' http://127.0.0.1:9323/metrics
curl -sS http://127.0.0.1:9323/metrics | grep '^engine_daemon_container_actions_seconds_count'
```

```text
metrics_http=200
engine_daemon_container_actions_seconds_count{action="changes"} 1
```

If curl fails, part 38's `metrics-addr` is missing or the daemon was not reloaded.

## Optional advanced: confirm the store

```bash
docker info --format '{{.Driver}}'
sudo du -sh /var/lib/docker /var/lib/containerd
```

On this host the driver was `overlayfs`. Directory sizes will differ. A classic `overlay2` install keeps image data under `/var/lib/docker`.

## Five-minute check

Run `docker system df` and `curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:9323/metrics`. You want a disk table and HTTP 200.

## When it goes wrong

**Metrics connection refused.** `metrics-addr` is unset, or the daemon was not reloaded after part 38.

**`/var/lib/containerd` is missing.** This host may still use the classic image store. `docker info` names the driver.

**df sizes look huge after many labs.** Images and build cache accumulate. Read the table; prune only when you mean to delete unused objects.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Disk summary | `docker system df` | images, containers, volumes, cache |
| Detail | `docker system df -v` | per object |
| Metrics | `curl http://127.0.0.1:9323/metrics` | Prometheus text |
| Store | `docker info --format '{{.Driver}}'` | overlayfs on this lab |

## Recap

- `docker system df` is the disk watch. Part 10 used it after cleanup.
- Daemon metrics are on localhost when `metrics-addr` is set.
- Engine 29's containerd store puts image layers in `/var/lib/containerd`.
- This lesson reads. It does not prune.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Prometheus is a project of the Linux Foundation. Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the Linux Foundation.*

```rail
id: "df"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker system df"
        text: "Prints disk use for images, containers, volumes and build cache."
      - token: "docker system df -v"
        text: "Adds per-object rows."
```

```rail
id: "metrics"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl -sS -o /dev/null -w 'metrics_http=%{http_code}\\n' http://127.0.0.1:9323/metrics"
        text: "Fetches the metrics endpoint and prints only the HTTP status."
      - token: "curl -sS http://127.0.0.1:9323/metrics"
        text: "Prints the Prometheus text."
      - token: "grep '^engine_daemon_container_actions_seconds_count'"
        text: "Keeps one daemon metric line."
```
