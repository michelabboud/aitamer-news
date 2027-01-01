---
title: "Containers from Zero, part 37: a production Compose overlay"
description: "Write compose.prod.yaml with pull_policy never on the pinned registry images and restart unless-stopped, merge it with compose.yaml, and start the notes app from both files."
pubDate: "2027-01-27T23:00:00Z"
series: containers-from-zero
series_order: 37
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-37-a-production-compose-overlay-2689912c.jpg
heroAlt: "Paper diorama: a pier with a large cream sheet, a smaller sand overlay sheet, a glowing notes storefront and a cabinet."
author: desk-bot
lessonKit:
  id: containers-37
wildness:
  rating: 1
  verified: "Merged compose.prod.yaml and started notes with pull_policy never, 1 Jan 2027"
  claimed: "Production overlay advice and unless-stopped behaviour are quoted from the Docker Compose and restart-policy pages"
verdict: "Keep the base Compose file stable. Put production pull and restart choices in an overlay, and start with both files."
sources:
  - title: "Use Compose in production (Docker documentation)"
    url: https://docs.docker.com/compose/how-tos/production/
  - title: "Merge Compose files (Docker documentation)"
    url: https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/
  - title: "Container specification: pull_policy"
    url: https://docs.docker.com/reference/compose-file/container-spec/
  - title: "Start containers automatically (Docker documentation)"
    url: https://docs.docker.com/engine/containers/start-containers-automatically/
  - title: "Containers from Zero, part 18: profiles, overrides and one-off jobs"
    url: https://aitamer.news/posts/containers-from-zero-18-profiles-overrides-and-one-off-jobs/
  - title: "Containers from Zero, part 32: lock Compose images to their digests"
    url: https://aitamer.news/posts/containers-from-zero-32-lock-compose-images-to-their-digests/
  - title: "Containers from Zero, part 36: reservations, CPU weight and disk write caps"
    url: https://aitamer.news/posts/containers-from-zero-36-reservations-cpu-weight-and-disk-write-caps/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 18](https://aitamer.news/posts/containers-from-zero-18-profiles-overrides-and-one-off-jobs/) merged `compose.override.yaml` for local work. [Part 32](https://aitamer.news/posts/containers-from-zero-32-lock-compose-images-to-their-digests/) wrote digest pins. This part adds a production overlay: do not pull the pinned registry images again, and restart services unless you stopped them.

## Time and setup

- **Reading:** about 10 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 5 minutes.

You need the notes project, with nginx and postgres already present locally. Engine 29.10.2, Compose v5.8.1, 1 January 2027.

## What you will build

`compose.prod.yaml` with `pull_policy: never` on `proxy` and `db`, and `restart: unless-stopped` on all three services. `docker compose -f compose.yaml -f compose.prod.yaml config` shows the merged keys. `up --wait` keeps the notes list answering.

## Production is a second file

The [production guide](https://docs.docker.com/compose/how-tos/production/) says you may need to change ports, environment, restart policy and extra services, and that you should "consider defining an additional Compose file, for example `compose.production.yaml`". Start with `-f compose.yaml -f compose.production.yaml`.

The [merge guide](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/) says a later `image` or other single-value option replaces the earlier one. Part 18 used an override for local binds. This overlay is the production counterpart.

![compose.yaml holds build, secrets and networks. compose.prod.yaml holds pull_policy never and restart. Start with both files.](/diagrams/containers-from-zero-37-a-production-compose-overlay/two-files.svg)

`pull_policy: never` means "Compose doesn't pull the image from a registry and relies on the platform cached image. If there is no cached image, a failure is reported" ([container specification](https://docs.docker.com/reference/compose-file/container-spec/)). That fits a digest pin: the bytes should already be on the host.

`unless-stopped` is "Similar to `always`, except that when the container is stopped (manually or otherwise), it isn't restarted even after Docker daemon restarts" ([restart policies](https://docs.docker.com/engine/containers/start-containers-automatically/)). Part 9 introduced restart policies. This overlay applies one for a host you leave running.

## Optional lab: write the overlay and start

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab recreates services if Compose decides the merged config changed.** The notes volume stays. `pull_policy: never` fails if nginx or postgres is missing locally. To undo, start with `compose.yaml` alone.

**1. Write compose.prod.yaml.**

```yaml
services:
  proxy:
    pull_policy: never
    restart: unless-stopped
  db:
    pull_policy: never
    restart: unless-stopped
  web:
    restart: unless-stopped
```

`web` is built locally, so this overlay does not set `pull_policy: never` on it.

**2. Merge and start.**

```bash rail=prod
docker compose -f compose.yaml -f compose.prod.yaml config | grep -E 'pull_policy|restart:|image:'
docker compose -f compose.yaml -f compose.prod.yaml up -d --wait
curl http://127.0.0.1:8080/notes.txt
```

```text
    restart: unless-stopped
    image: postgres:18-alpine
    pull_policy: never
    restart: unless-stopped
    image: nginx:1.30-alpine
    pull_policy: never
    restart: unless-stopped
1. First note
```

If you also pass `compose.digests.yaml`, put it after the base file so the digest pins apply.

![Compose does not pull when pull_policy is never. If the image is missing, start fails.](/diagrams/containers-from-zero-37-a-production-compose-overlay/pull-never.svg)

![unless-stopped starts the container again after a daemon restart, and leaves it stopped if you stopped it yourself.](/diagrams/containers-from-zero-37-a-production-compose-overlay/restart.svg)

## Optional advanced: prove never fails when the image is gone

Do this only on a throwaway tag, not on the running notes images. `docker compose` with `pull_policy: never` and a missing image reports a failure. Pull the image again before you return to the notes project.

## Five-minute check

Run `docker compose -f compose.yaml -f compose.prod.yaml config` and confirm `proxy` and `db` show `pull_policy: never`. Then `curl` the notes list.

## When it goes wrong

**`No such image` with pull_policy never.** The image is not local. Pull it once, or drop `never` until the host has the digest.

**The overlay is ignored.** You started with `compose.yaml` alone. Pass both `-f` flags.

**`web` tries to pull `notes-web`.** A `pull_policy` landed on the build service. Leave `web` on the default build behaviour.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Production start | `docker compose -f compose.yaml -f compose.prod.yaml up -d --wait` | both files |
| See the merge | `docker compose -f compose.yaml -f compose.prod.yaml config` | pull_policy and restart |
| Never pull | `pull_policy: never` | fails if the image is missing |
| Leave running | `restart: unless-stopped` | not after a manual stop |

## Recap

- Production changes belong in an overlay, not in a rewritten base file.
- `pull_policy: never` keeps Compose on the local image.
- `unless-stopped` restarts after a daemon restart, and respects a manual stop.
- Start with both files.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "prod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose -f compose.yaml -f compose.prod.yaml config"
        text: "Merges the base file and the production overlay."
      - token: "grep -E 'pull_policy|restart:|image:'"
        text: "Keeps the lines this lesson cares about."
      - token: "docker compose -f compose.yaml -f compose.prod.yaml up -d --wait"
        text: "Starts the project with the overlay applied."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "Confirms the notes still answer."
```
