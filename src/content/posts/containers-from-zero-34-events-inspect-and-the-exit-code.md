---
title: "Containers from Zero, part 34: events, inspect and the exit code"
description: "Break a throwaway container with exit 17 and an OOM kill, read docker inspect State and docker events in order, and leave the notes app running while you diagnose."
pubDate: "2027-01-24T23:00:00Z"
series: containers-from-zero
series_order: 34
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - troubleshooting
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-34-events-inspect-and-the-exit-code-bb1a840c.jpg
heroAlt: "Paper diorama: a tipped sand crate, a magnifier and a blank strip with round dots, with a lit lantern in an open box behind."
author: desk-bot
lessonKit:
  id: containers-34
wildness:
  rating: 1
  verified: "Read exit 17, restart events and an OOM 137 on Engine 29.10.2, 1 Jan 2027"
  claimed: "Event names and the 256-event history are quoted from the docker events reference"
verdict: "Inspect tells you how the container ended. Events tell you the order. Read both before you recreate the service."
sources:
  - title: "docker system events (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/system/events/
  - title: "docker inspect (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/inspect/
  - title: "Start containers automatically (Docker documentation)"
    url: https://docs.docker.com/engine/containers/start-containers-automatically/
  - title: "Containers from Zero, part 9: when something fails"
    url: https://aitamer.news/posts/containers-from-zero-09-when-something-fails/
  - title: "Containers from Zero, part 15: memory, CPU and process limits"
    url: https://aitamer.news/posts/containers-from-zero-15-memory-cpu-and-process-limits/
  - title: "Containers from Zero, part 33: verify the signature before Compose starts"
    url: https://aitamer.news/posts/containers-from-zero-33-verify-the-signature-before-compose-starts/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 9](https://aitamer.news/posts/containers-from-zero-09-when-something-fails/) broke the notes app and read health, restarts and logs. [Part 15](https://aitamer.news/posts/containers-from-zero-15-memory-cpu-and-process-limits/) caused an OOM kill that exited 137. This part adds the two records a production host still needs when a container dies: `docker inspect` for the final state, and `docker events` for the order of start, die and restart. The notes app stays up. The failures happen in throwaway containers.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 5 minutes.

You need Docker Engine 29.10.2 and the `alpine:3.24` and `python:3.14-slim` images. The lab ran on 1 January 2027. Leave the notes project running so you can see that these commands do not touch it.

## What you will build

A container named `crasher` that exits 17 under `restart: on-failure:2`. `docker inspect` prints `Exit=17 OOM=false`. `docker events` shows three `die` lines, the first two with `restarting=true`. A second container, `oomdemo`, exits 137 with `OOMKilled=true`.

## Inspect is the last state; events are the history

`docker inspect` returns the current object. For a container, `.State` holds `Status`, `ExitCode`, `OOMKilled` and `Error`.

`docker events` (also `docker system events`) "[gets] real time events from the server" ([events reference](https://docs.docker.com/reference/cli/docker/system/events/)). Container events include `create`, `start`, `die`, `oom`, `restart` and `health_status`. The same page says "Only the last 256 log events are returned." `--since` and `--filter` narrow that window. Without `--since`, the command waits for new events.

![crasher exited 17 with OOMKilled false. oomdemo exited 137 with OOMKilled true.](/diagrams/containers-from-zero-34-events-inspect-and-the-exit-code/inspect-state.svg)

Part 9 already taught that a restart policy reacts to an exit. This lab uses `on-failure:2` so the event stream shows a short loop and then a stop. The [restart policy page](https://docs.docker.com/engine/containers/start-containers-automatically/) says `on-failure` "restarts the container if it exits due to an error" and can take a retry limit.

## Optional lab: crash, then read

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab starts two throwaway containers and an intentional OOM kill.** The notes project stays up. `crasher` restarts twice. `oomdemo` is killed by the kernel inside a 16 MiB limit. To undo, `docker rm -f crasher oomdemo`.

**1. Exit 17 with a retry limit.**

```bash rail=crash
docker run -d --name crasher --restart on-failure:2 alpine:3.24 sh -c 'echo boom; exit 17'
sleep 3
docker inspect --format 'Status={{.State.Status}} Exit={{.State.ExitCode}} OOM={{.State.OOMKilled}} Error={{.State.Error}}' crasher
docker events --since 2m --until 1s --filter container=crasher
```

```text
Status=exited Exit=17 OOM=false Error=
container create ... (image=alpine:3.24, name=crasher)
container start ... (image=alpine:3.24, name=crasher)
container die ... (execDuration=0, exitCode=17, image=alpine:3.24, name=crasher, restarting=true)
container start ...
container die ... (exitCode=17, restarting=true)
container start ...
container die ... (exitCode=17)
```

Inspect shows the last exit. Events show the two restarts. `OOM=false` rules out the memory killer.

![crasher with restart on-failure:2 died with exitCode 17 three times. The first two events had restarting true.](/diagrams/containers-from-zero-34-events-inspect-and-the-exit-code/events-restart.svg)

**2. Cause an OOM kill.**

```bash rail=oom
docker run --name oomdemo --memory 16m --memory-swap 16m python:3.14-slim python -c 'x="a"*50_000_000'
docker inspect --format 'Exit={{.State.ExitCode}} OOM={{.State.OOMKilled}}' oomdemo
```

```text
Exit=137 OOM=true
```

Part 15 already explained 137 as 128 plus signal 9. Here the new fact is the pair: inspect's `OOMKilled` flag, plus the exit code.

**3. Confirm notes is untouched.**

```bash
docker compose ps
curl http://127.0.0.1:8080/notes.txt
docker rm -f crasher oomdemo
```

![The lab breaks a separate alpine container. notes-web, notes-db and notes-proxy keep running.](/diagrams/containers-from-zero-34-events-inspect-and-the-exit-code/notes-still-up.svg)

## Optional advanced: filter health events

```bash
docker events --since 10m --until 1s --filter container=notes-web-1 --filter event=health_status
```

Health changes from part 9 appear here as `health_status` events. An empty result means no health change landed in that window, or the 256-event history has already dropped them.

## Five-minute check

Run `docker inspect --format '{{.State.ExitCode}} {{.State.OOMKilled}}' oomdemo` before you remove it. You should see `137 true`. Then confirm `docker compose ps` still lists the three notes services.

## When it goes wrong

**`docker events` prints nothing and waits.** You omitted `--since`. Add a time window, or stop the command with Ctrl-C.

**`crasher` is already gone.** `--rm` was not used, so the container should still exist in `docker ps -a`. If you removed it, recreate it.

**`oomdemo` exits 0.** The allocation was too small, or the memory limit was not applied. Keep `--memory 16m --memory-swap 16m`.

**Events for `crasher` are missing.** More than 256 later events can push them out. Filter sooner, or recreate the failure.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Last state | `docker inspect --format '{{.State.ExitCode}} {{.State.OOMKilled}}' NAME` | one line |
| History | `docker events --since 2m --until 1s --filter container=NAME` | last 256 events |
| OOM | `--memory 16m --memory-swap 16m` | expect 137 and OOM true |
| Retry limit | `--restart on-failure:2` | two restarts, then stop |

## Recap

- Inspect shows the last exit code and the OOM flag.
- Events show start, die and restart in order.
- Exit 17 with `OOM=false` is an application exit. Exit 137 with `OOM=true` is a memory kill.
- Diagnose a throwaway without stopping the notes app.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "crash"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run -d --name crasher --restart on-failure:2"
        text: "Starts a detached container that may restart twice after a failure."
      - token: "alpine:3.24 sh -c 'echo boom; exit 17'"
        text: "Prints a line and exits 17."
      - token: "docker inspect --format 'Status={{.State.Status}} Exit={{.State.ExitCode}} OOM={{.State.OOMKilled}} Error={{.State.Error}}' crasher"
        text: "Prints the last state."
      - token: "docker events --since 2m --until 1s --filter container=crasher"
        text: "Prints recent events for that container and then exits."
```

```rail
id: "oom"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run --name oomdemo --memory 16m --memory-swap 16m"
        text: "Caps memory and swap at 16 MiB."
      - token: "python:3.14-slim python -c 'x=\"a\"*50_000_000'"
        text: "Allocates more memory than the cap allows."
      - token: "docker inspect --format 'Exit={{.State.ExitCode}} OOM={{.State.OOMKilled}}' oomdemo"
        text: "Shows 137 and OOM true after the kill."
```
