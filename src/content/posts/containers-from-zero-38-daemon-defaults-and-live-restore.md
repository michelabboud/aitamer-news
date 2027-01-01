---
title: "Containers from Zero, part 38: daemon defaults and live restore"
description: "Write /etc/docker/daemon.json with live-restore, a json-file log cap and a localhost metrics address, reload the daemon, and watch a sleeper stay up while dockerd is down."
pubDate: "2027-01-28T23:00:00Z"
series: containers-from-zero
series_order: 38
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - daemon
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-38-daemon-defaults-and-live-restore-a6e1a13a.jpg
heroAlt: "Paper diorama: an open slate-blue engine house, a lit lantern crate on a pier, and a blank card with round dials."
author: desk-bot
lessonKit:
  id: containers-38
wildness:
  rating: 1
  verified: "Enabled live-restore with SIGHUP and kept a sleeper running across a dockerd stop, 1 Jan 2027"
  claimed: "Live restore limits and daemon.json location are quoted from the Docker daemon documentation"
verdict: "Host defaults belong in daemon.json. Live restore keeps containers running while the daemon is down, within the limits the docs name."
sources:
  - title: "Docker daemon configuration overview"
    url: https://docs.docker.com/engine/daemon/
  - title: "Live restore (Docker documentation)"
    url: https://docs.docker.com/engine/daemon/live-restore/
  - title: "JSON File logging driver (Docker documentation)"
    url: https://docs.docker.com/engine/logging/drivers/json-file/
  - title: "dockerd reference: metrics-addr and live-restore"
    url: https://docs.docker.com/reference/cli/dockerd/
  - title: "Containers from Zero, part 16: logs that do not fill the disk"
    url: https://aitamer.news/posts/containers-from-zero-16-logs-that-do-not-fill-the-disk/
  - title: "Containers from Zero, part 37: a production Compose overlay"
    url: https://aitamer.news/posts/containers-from-zero-37-a-production-compose-overlay/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 16](https://aitamer.news/posts/containers-from-zero-16-logs-that-do-not-fill-the-disk/) set a log driver on the notes web service. [Part 37](https://aitamer.news/posts/containers-from-zero-37-a-production-compose-overlay/) set restart policy in a Compose overlay. This part sets host defaults in the daemon configuration file, and turns on live restore so a daemon restart does not have to stop every container.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need a Linux host where you can edit `/etc/docker/daemon.json` and reload or restart `dockerd`. Engine 29.10.2, 1 January 2027. This lab host had no systemd, so the daemon was reloaded with `SIGHUP` and later restarted by hand. On a systemd host, the live restore page says you can `systemctl reload docker`.

## What you will build

`/etc/docker/daemon.json` with `live-restore`, a `json-file` log cap, and `metrics-addr` on `127.0.0.1:9323`. `docker info` first printed `LiveRestore=false`, then `LiveRestore=true` after `SIGHUP`. A container named `survivor` stayed running while `dockerd` was stopped, and `docker ps` listed it again after the daemon returned.

## The daemon file is the host default

The [daemon overview](https://docs.docker.com/engine/daemon/) says the preferred configuration is a JSON file, and that on a regular Linux setup the path is `/etc/docker/daemon.json`. Do not set the same option both as a flag and in the file: "the Docker daemon won't start."

The [json-file driver page](https://docs.docker.com/engine/logging/drivers/json-file/) shows a daemon default with `max-size` and `max-file`, and says "`log-opts` ... must be provided as strings." Part 16 set those options on one service. A daemon default covers new containers that do not set their own driver.

![Linux reads /etc/docker/daemon.json. The lab set live-restore, json-file log caps, and metrics-addr 127.0.0.1:9323.](/diagrams/containers-from-zero-38-daemon-defaults-and-live-restore/daemon-json.svg)

## Live restore keeps containers up

The [live restore page](https://docs.docker.com/engine/daemon/live-restore/) says that by default, "when the Docker daemon terminates, it shuts down running containers." With live restore, "containers remain running if the daemon becomes unavailable." Enable it in `daemon.json` or with `--live-restore`, then reload or restart. Live restore "is only supported when installing patch releases (`YY.MM.x`), not for major (`YY.MM`) daemon upgrades." If the daemon is down for a long time, container log FIFOs can fill; the default buffer is 64K.

## Optional lab: write daemon.json, reload, stop the daemon

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab edits daemon.json and stops dockerd.** Running containers can lose daemon management while dockerd is down. Live restore kept the lab sleeper alive here. A mistake in daemon.json can prevent the daemon from starting. Copy the old file first. To undo, restore the copy, reload or restart dockerd, and remove the `survivor` container.

**1. Record the current setting and write the file.**

```bash rail=daemon
docker info --format 'LiveRestore={{.LiveRestoreEnabled}} Logging={{.LoggingDriver}}'
sudo cp /etc/docker/daemon.json /etc/docker/daemon.json.bak 2>/dev/null || true
printf '%s\n' '{"live-restore": true, "log-driver": "json-file", "log-opts": {"max-size": "10m", "max-file": "3"}, "metrics-addr": "127.0.0.1:9323"}' | sudo tee /etc/docker/daemon.json
```

```text
LiveRestore=false Logging=json-file
```

**2. Start a sleeper and reload.**

```bash rail=reload
docker run -d --name survivor alpine:3.24 sleep 300
sudo kill -HUP "$(pidof dockerd)"
docker info --format 'LiveRestore={{.LiveRestoreEnabled}}'
```

```text
AfterHUP LiveRestore=true
```

On this host, `SIGHUP` was enough to turn live restore on. If your daemon ignores the reload, restart it. A restart without live restore already active can stop containers.

![Before the reload, LiveRestore=false. After HUP, LiveRestore=true.](/diagrams/containers-from-zero-38-daemon-defaults-and-live-restore/hup.svg)

**3. Stop dockerd and see whether the sleeper lives.**

```bash rail=stop-daemon
docker inspect --format '{{.State.Pid}}' survivor
sudo pkill dockerd
# check /proc/<pid> for the sleeper
sudo dockerd
docker ps --filter name=survivor
```

```text
survivor host pid 10019
survivor still running after dockerd stop
survivor Up 7 seconds
```

The lab started `dockerd` again by hand because this host has no systemd. On Ubuntu with systemd, use `sudo systemctl start docker`.

![survivor stayed running after dockerd stop, and docker ps listed it again after the daemon returned.](/diagrams/containers-from-zero-38-daemon-defaults-and-live-restore/survivor.svg)

**4. Clean up the sleeper.** Leave daemon.json in place if you want the defaults. Part 39 reads the metrics address.

```bash
docker rm -f survivor
```

## Optional advanced: a bad JSON file

Copy daemon.json, remove a comma, and try to reload. The daemon should refuse the broken file. Restore the valid copy before you continue.

## Five-minute check

Run `docker info --format '{{.LiveRestoreEnabled}}'`. It should print `true` after this lab. Then confirm the notes project is still listed in `docker compose ps`.

## When it goes wrong

**dockerd will not start.** daemon.json is invalid, or an option is set both as a flag and in the file. Restore the backup.

**Live restore stays false after reload.** Restart the daemon after writing the file. Some options need a full restart.

**Containers stopped when dockerd stopped.** Live restore was still off, or a daemon option changed. Enable it first, then test with a throwaway sleeper.

**The notes health checks flap after the daemon returns.** Wait for `--wait` or the next health interval. Live restore keeps processes running; the daemon still has to reattach.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Current setting | `docker info --format '{{.LiveRestoreEnabled}}'` | true or false |
| Daemon file | `/etc/docker/daemon.json` | Linux default |
| Reload | `sudo kill -HUP "$(pidof dockerd)"` | or `systemctl reload docker` |
| Metrics later | `metrics-addr`: `127.0.0.1:9323` | part 39 reads it |

## Recap

- Host defaults belong in daemon.json.
- Live restore keeps containers running while the daemon is down, with the limits the docs name.
- On this host, SIGHUP turned live restore on, and the sleeper survived a dockerd stop.
- Log option values in daemon.json are strings.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "daemon"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker info --format 'LiveRestore={{.LiveRestoreEnabled}} Logging={{.LoggingDriver}}'"
        text: "Prints whether live restore is on and which log driver is the default."
      - token: "sudo tee /etc/docker/daemon.json"
        text: "Writes the daemon configuration file as root."
```

```rail
id: "reload"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run -d --name survivor alpine:3.24 sleep 300"
        text: "Starts a sleeper that the live-restore test will watch."
      - token: "sudo kill -HUP \"$(pidof dockerd)\""
        text: "Asks the daemon to reload its configuration."
      - token: "docker info --format 'LiveRestore={{.LiveRestoreEnabled}}'"
        text: "Confirms live restore is now true."
```

```rail
id: "stop-daemon"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker inspect --format '{{.State.Pid}}' survivor"
        text: "Prints the host PID of the sleeper."
      - token: "sudo pkill dockerd"
        text: "Stops the daemon. With live restore, the sleeper can keep running."
      - token: "sudo dockerd"
        text: "Starts the daemon again on a host without systemd."
      - token: "docker ps --filter name=survivor"
        text: "Confirms the daemon can see the sleeper again."
```
