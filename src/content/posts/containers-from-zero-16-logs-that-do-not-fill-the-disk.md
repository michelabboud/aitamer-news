---
title: "Containers from Zero, part 16: logs that do not fill the disk"
description: "Compare json-file and local log drivers, rotate with max-size and max-file, filter logs with --since and --until, and keep request logs on stdout."
pubDate: "2027-01-06T23:00:00Z"
series: containers-from-zero
series_order: 16
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - logging
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-16-logs-that-do-not-fill-the-disk-f020603a.jpg
heroAlt: "A cream paper log roll unwinds a strip of blank ruled lines into a sand tray holding three coiled rolls, with a closed slate-blue shipping container at the left, against torn kraft-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-16
wildness:
  rating: 1
  verified: "Set json-file max-size 1m max-file 3 on notes web and read compose logs, 23 Dec 2026"
  claimed: "Driver defaults are quoted from the json-file and local logging driver pages"
verdict: "Give each service a log driver with a size cap, and write request lines to stdout so docker logs can see them."
sources:
  - title: "JSON File logging driver (Docker documentation)"
    url: https://docs.docker.com/engine/logging/drivers/json-file/
  - title: "Local file logging driver (Docker documentation)"
    url: https://docs.docker.com/engine/logging/drivers/local/
  - title: "View container logs (Docker documentation)"
    url: https://docs.docker.com/engine/logging/
  - title: "docker container logs (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/container/logs/
  - title: "docker compose logs (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/logs/
  - title: "Container specification: logging"
    url: https://docs.docker.com/reference/compose-file/container-spec/
  - title: "nginx official image (Docker Hub)"
    url: https://hub.docker.com/_/nginx
  - title: "Containers from Zero, part 15: memory, CPU and process limits"
    url: https://aitamer.news/posts/containers-from-zero-15-memory-cpu-and-process-limits/
  - title: "Containers from Zero, part 9: when something fails"
    url: https://aitamer.news/posts/containers-from-zero-09-when-something-fails/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 9](https://aitamer.news/posts/containers-from-zero-09-when-something-fails/) read logs to explain a failure. Those logs lived on disk with no size cap. This part sets a logging driver and rotation on the notes web service, filters a time window with `--since` and `--until`, and checks that the app writes request lines to stdout.

## Time and setup

- **Reading:** about 10 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need the notes project from part 15. Engine 29.1.3, Compose 2.40.3, 23 December 2026.

## What you will build

`web` with `logging.driver: json-file`, `max-size: "1m"` and `max-file: "3"`. `docker inspect` showing that `LogConfig`. `docker compose logs --since` and `--until` printing a short window of request lines.

## Two file drivers

The [json-file driver](https://docs.docker.com/engine/logging/drivers/json-file/) is the default. "By default, Docker captures the standard output (and standard error) of all your containers, and writes them in files using the JSON format." `max-size` defaults to unlimited. `max-file` defaults to 1 and "Only effective when `max-size` is also set."

The [local driver](https://docs.docker.com/engine/logging/drivers/local/) "writes them to an internal storage that's optimized for performance and disk use." By default it "preserves 100MB of log messages per container", from `max-size` 20m and `max-file` 5, with compression on.

Both pages warn that the files are for the Docker daemon. Read them with `docker logs`, not with tools that edit the files.

Compose sets the driver under `logging`, in the [container specification](https://docs.docker.com/reference/compose-file/container-spec/). Changing the driver recreates the container. Existing containers keep the old driver until then.

![json-file stores JSON lines with stream and time. max-size defaults to unlimited and max-file to 1. local defaults to 20m files, 5 files, compression on. The lab set json-file max-size 1m max-file 3.](/diagrams/containers-from-zero-16-logs-that-do-not-fill-the-disk/two-drivers.svg)

## Stdout is what Docker collects

The [view logs page](https://docs.docker.com/engine/logging/) says `docker logs` shows the command's stdout and stderr. The official [nginx image](https://hub.docker.com/_/nginx) sends access logs to stdout by linking the log files to `/dev/stdout` and `/dev/stderr`. The notes app already prints each request with `flush=True`. A process that writes only to a file inside the container is invisible to `docker logs`.

[`docker logs --since` and `--until`](https://docs.docker.com/reference/cli/docker/container/logs/) accept a timestamp or a duration such as `42m`. [`docker compose logs`](https://docs.docker.com/reference/cli/docker/compose/logs/) has the same two flags.

![docker compose logs --since and --until accept a timestamp or a duration such as 30s. The notes app already prints each request to stdout. nginx in the official image links access.log to stdout.](/diagrams/containers-from-zero-16-logs-that-do-not-fill-the-disk/since-until-stdout.svg)

## Optional lab: rotate, then filter

This lab is optional. Commands ran on 23 December 2026.

> **Safety: this lab recreates the web container.** The notes volume stays. A 1m cap is small enough to see rotation on a busy service; this lab's traffic will not fill it. To undo, remove the `logging` block and recreate `web`.

**1. See the default, then set rotation.**

```bash rail=logging
docker inspect notes-web-1 --format '{{json .HostConfig.LogConfig}}'
```

```text
{"Type":"json-file","Config":{}}
```

Add to `web`:

```yaml
    logging:
      driver: json-file
      options:
        max-size: "1m"
        max-file: "3"
```

```bash rail=rotate
docker compose up -d --wait
docker inspect notes-web-1 --format '{{json .HostConfig.LogConfig}}'
```

```text
{"Type":"json-file","Config":{"max-file":"3","max-size":"1m"}}
```

![With max-size 1m and max-file 3, Docker keeps at most three files of about 1 megabyte. When a fourth would appear, the oldest is removed. inspect LogConfig showed max-size 1m and max-file 3.](/diagrams/containers-from-zero-16-logs-that-do-not-fill-the-disk/rotation.svg)

**2. Filter a window.**

```bash rail=window
curl -sS http://127.0.0.1:8080/notes.txt
docker compose logs --since 2m --timestamps web | tail -5
docker compose logs --since 30s --until 1s web | tail -6
```

`--timestamps` adds the time Docker recorded. `--since 30s --until 1s` is a short window that ends one second ago.

## Optional advanced: switch to the local driver

```yaml
    logging:
      driver: local
      options:
        max-size: "1m"
        max-file: "3"
```

Recreate `web`. `docker compose logs` still works. The files on disk use the local driver's format.

## Five-minute check

Run `docker inspect notes-web-1 --format '{{json .HostConfig.LogConfig}}'`. You should see `max-size` and `max-file`. An empty `Config` means rotation is still off.

## When it goes wrong

**Logs still grow without bound.** `max-file` does nothing until `max-size` is set, and the container must be recreated after the Compose change.

**`docker logs` is empty for nginx.** Check that the image sends logs to stdout. The official image does.

**`--since` shows nothing.** The window is too narrow, or the service name is wrong.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Default driver | `json-file` | unlimited size unless you set max-size |
| Compact driver | `local` | 20m times 5 by default |
| Rotate | `max-size` and `max-file` | recreate the container |
| Time window | `docker compose logs --since 30s --until 1s web` | duration or timestamp |
| App logs | print to stdout | Docker collects stdout and stderr |

## Recap

- json-file is the default and has no size cap until you set one.
- The local driver rotates and compresses by default.
- `--since` and `--until` cut a time window.
- Write request logs to stdout.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [nginx image page](https://hub.docker.com/_/nginx). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker Official Image READMEs are licensed under the [MIT License](https://opensource.org/licenses/MIT), © Docker, Inc. nginx is licensed under a 2-clause BSD-like license. Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the nginx project.*

```rail
id: "logging"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker inspect notes-web-1 --format '{{json .HostConfig.LogConfig}}'"
        text: "Show the logging driver and options Docker applied."
```

```rail
id: "rotate"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --wait"
        text: "Recreate web so the new logging options take effect."
      - token: "docker inspect notes-web-1 --format '{{json .HostConfig.LogConfig}}'"
        text: "Confirm max-size and max-file."
```

```rail
id: "window"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl -sS http://127.0.0.1:8080/notes.txt"
        text: "Make a request so the app writes a stdout line."
      - token: "docker compose logs --since 2m --timestamps web | tail -5"
        text: "Show recent web logs with timestamps."
      - token: "docker compose logs --since 30s --until 1s web | tail -6"
        text: "Show a short window that ends one second ago."
```
