---
title: "Containers from Zero, part 15: memory, CPU and process limits"
description: "Cap the notes web service with mem_limit, cpus and pids_limit, read docker stats and cgroup v2 files, and cause an OOM kill that exits 137."
pubDate: "2027-01-05T23:00:00Z"
series: containers-from-zero
series_order: 15
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-15-memory-cpu-and-process-limits-0fb74e1d.jpg
heroAlt: "A closed slate-blue shipping container stands beside a cream balance scale whose left pan holds a small crate of paper slips and whose right pan holds a coral sphere, next to a round dial, against torn-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-15
wildness:
  rating: 1
  verified: "Set 64m, 0.50 CPU and 64 PIDs on notes web; OOM demo exited 137, 23 Dec 2026"
  claimed: "Memory and CPU flag meanings are quoted from the Docker resource constraints page"
verdict: "A memory limit kills the container; a CPU limit throttles it. Read both in stats and in the cgroup files."
sources:
  - title: "Resource constraints (Docker documentation)"
    url: https://docs.docker.com/engine/containers/resource_constraints/
  - title: "Runtime metrics (Docker documentation)"
    url: https://docs.docker.com/engine/containers/runmetrics/
  - title: "docker container stats (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/container/stats/
  - title: "Container specification: mem_limit, cpus, pids_limit"
    url: https://docs.docker.com/reference/compose-file/container-spec/
  - title: "Containers from Zero, part 14: what is inside your image"
    url: https://aitamer.news/posts/containers-from-zero-14-what-is-inside-your-image/
  - title: "Kubernetes from Zero, part 11: requests, limits and QoS classes"
    url: https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

By default a container can use as much memory and CPU as the host will give it. [Part 14](https://aitamer.news/posts/containers-from-zero-14-what-is-inside-your-image/) listed what the image contains. This part caps what the running notes web container may use: `mem_limit`, `cpus` and `pids_limit`. You read the caps with `docker stats` and with the cgroup v2 files inside the container. Then you run a throwaway process that exceeds a memory limit and watch it exit 137.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need the notes project from part 14. Engine 29.1.3, Compose 2.40.3, 23 December 2026. This host uses cgroup v2.

## What you will build

The `web` service with `mem_limit: 64m`, `cpus: 0.50` and `pids_limit: 64`. `docker stats --no-stream` showing a 64MiB limit. Inside the container, `memory.max` of `67108864`, `cpu.max` of `50000 100000`, and `pids.max` of `64`. A separate `docker run --memory 16m` that exits 137 with `OOMKilled=true`.

## Three different caps

The [resource constraints page](https://docs.docker.com/engine/containers/resource_constraints/) says that by default "a container has no resource constraints and can use as much of a given resource as the host's kernel scheduler allows." `--memory` is "The maximum amount of memory the container can use." `--cpus` is how much CPU the container may use: `--cpus=".5"` is half a CPU. Compose uses the same ideas as `mem_limit`, `cpus` and `pids_limit`, in the [container specification](https://docs.docker.com/reference/compose-file/container-spec/). `pids_limit` "tunes a container's PIDs limit."

CPU and memory fail differently. A CPU cap throttles: the process still runs, more slowly. A memory cap is hard. If the kernel must kill a process to free memory, the [same page](https://docs.docker.com/engine/containers/resource_constraints/) describes an OOM kill. Docker reports that as exit 137 and `OOMKilled=true`. 137 is 128 plus signal 9.

[Kubernetes from Zero, part 11](https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/) uses the same split for Pods: CPU throttles, memory kills.

![Compose mem_limit 64m, cpus 0.50 and pids_limit 64. docker stats showed 28.04MiB / 64MiB and 1 PID. Inside the container memory.max was 67108864, cpu.max was 50000 100000, pids.max was 64.](/diagrams/containers-from-zero-15-memory-cpu-and-process-limits/three-limits.svg)

## Optional lab: set the caps, then cause an OOM

This lab is optional. Commands ran on 23 December 2026.

> **Safety: the OOM step starts a throwaway container that is killed on purpose.** It does not touch the notes volume. `mem_limit: 64m` is enough for this small Python app on the lab machine; if `web` is OOM-killed, raise the limit. To undo, remove the three limit fields and recreate `web`.

**1. Add the limits on `web`.**

```yaml
    mem_limit: 64m
    cpus: 0.50
    pids_limit: 64
```

```bash rail=limits
docker compose up -d --wait
docker stats --no-stream notes-web-1 notes-db-1
docker compose exec web cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max /sys/fs/cgroup/pids.max
```

```text
NAME          CPU %     MEM USAGE / LIMIT     MEM %     PIDS
notes-web-1   0.01%     28.04MiB / 64MiB      43.81%    1
notes-db-1    0.02%     38.08MiB / 15.63GiB   0.24%     9
67108864
50000 100000
64
```

`db` has no `mem_limit`, so stats shows the host memory as the limit. [`docker stats`](https://docs.docker.com/reference/cli/docker/container/stats/) `--no-stream` prints one sample. The [runtime metrics page](https://docs.docker.com/engine/containers/runmetrics/) says that if `/sys/fs/cgroup/cgroup.controllers` is present, the host uses cgroup v2, and the files to read are `memory.*`, `cpu.*` and related controller files.

![docker stats reads the same cgroup. On cgroup v2, /sys/fs/cgroup/memory.max, cpu.max and pids.max inside the container report the limits Compose set. cgroup.controllers lists the controllers.](/diagrams/containers-from-zero-15-memory-cpu-and-process-limits/stats-and-cgroup.svg)

**2. Cause an OOM kill in a throwaway container.**

```bash rail=oom
docker run --rm --memory 16m --memory-swap 16m python:3.14-slim python -c "x='a'*50_000_000; print(len(x))"
echo exit:$?
docker run -d --name oomdemo --memory 16m --memory-swap 16m python:3.14-slim python -c "x='a'*50_000_000; print(len(x))"
sleep 2
docker inspect oomdemo --format 'Status={{.State.Status}} Exit={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}}'
docker rm -f oomdemo
```

```text
exit:137
Status=exited Exit=137 OOMKilled=true
```

`--memory-swap` equal to `--memory` prevents swap, as the resource constraints page describes.

![docker run --memory 16m --memory-swap 16m python allocating 50 million characters exited 137. docker inspect showed OOMKilled=true. 137 is 128 plus signal 9.](/diagrams/containers-from-zero-15-memory-cpu-and-process-limits/oom-137.svg)

## Optional advanced: host cgroup path

`docker inspect -f '{{.Id}}' notes-web-1` prints the container ID. On this host the same `memory.max` value is visible under the container's cgroup directory. Paths differ by cgroup driver; the files inside the container are the portable check.

## Five-minute check

Run `docker stats --no-stream notes-web-1`. The LIMIT column should show 64MiB, not the host total.

## When it goes wrong

**`web` exits 137 after you set 64m.** The app plus the health check exceeded the cap. Raise `mem_limit` and recreate.

**`memory.max` prints `max`.** No memory limit is set on that container.

**`cpu.max` prints `max 100000`.** No CPU quota is set.

## Cheat sheet

| Task | Setting or command | Note |
|---|---|---|
| Memory cap | `mem_limit: 64m` | hard limit |
| CPU cap | `cpus: 0.50` | half a CPU |
| Process cap | `pids_limit: 64` | PIDs and threads |
| Live usage | `docker stats --no-stream` | LIMIT column |
| cgroup files | `memory.max`, `cpu.max`, `pids.max` | inside the container |
| OOM | exit 137, `OOMKilled=true` | memory, not CPU |

## Recap

- Compose can cap memory, CPU and PIDs on a service.
- `docker stats` and cgroup v2 files show the same limits.
- CPU over the cap throttles. Memory over the cap kills with exit 137.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the Linux Foundation.*

```rail
id: "limits"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --wait"
        text: "Recreate web with the new limits."
      - token: "docker stats --no-stream notes-web-1 notes-db-1"
        text: "Print one sample of CPU, memory and PIDs."
      - token: "docker compose exec web cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max /sys/fs/cgroup/pids.max"
        text: "Read the cgroup v2 limit files inside web."
```

```rail
id: "oom"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run --rm --memory 16m --memory-swap 16m python:3.14-slim python -c \"x='a'*50_000_000; print(len(x))\""
        text: "Start a process that needs more than 16m and let it be killed."
      - token: "echo exit:$?"
        text: "The shell reports 137 after an OOM kill."
      - token: "docker inspect oomdemo --format 'Status={{.State.Status}} Exit={{.State.ExitCode}} OOMKilled={{.State.OOMKilled}}'"
        text: "Confirm OOMKilled is true."
      - token: "docker rm -f oomdemo"
        text: "Remove the throwaway container."
```
