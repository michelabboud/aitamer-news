---
title: "Containers from Zero, part 32: lock Compose images to their digests"
description: "Write compose.digests.yaml with docker compose config --lock-image-digests, pin nginx and postgres to the digests this host pulled, and see why a locally built notes image stays unpinned."
pubDate: "2027-01-22T23:00:00Z"
series: containers-from-zero
series_order: 32
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - registry
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-32-lock-compose-images-to-their-digests-9c34d11a.jpg
heroAlt: "Paper diorama: a slate tray with a storefront and a cabinet joined by a coral chain, beside a loose crate with a coral chain."
author: desk-bot
lessonKit:
  id: containers-32
wildness:
  rating: 1
  verified: "Locked nginx and postgres digests with Compose v5.8.1 on 1 Jan 2027"
  claimed: "pull_policy defaults and the latest-tag exception are quoted from the Compose container specification"
verdict: "A production Compose file should name the digest it ran. Lock the registry images, keep the tag beside the digest, and treat a local build as a separate case."
sources:
  - title: "docker compose config (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/config/
  - title: "Container specification: image and pull_policy"
    url: https://docs.docker.com/reference/compose-file/container-spec/
  - title: "Merge Compose files (Docker documentation)"
    url: https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/
  - title: "Containers from Zero, part 12: tags, digests and a registry of your own"
    url: https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/
  - title: "Containers from Zero, part 31: the web process reads the secret file"
    url: https://aitamer.news/posts/containers-from-zero-31-the-web-process-reads-the-secret-file/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 12](https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/) showed that a tag can move and a digest names one image. [Part 31](https://aitamer.news/posts/containers-from-zero-31-the-web-process-reads-the-secret-file/) took the password out of `web`'s environment. This part writes the digest into Compose, so a later `up` starts the same nginx and postgres images this host already pulled.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 5 minutes.

You need the notes project from part 31, with `nginx:1.30-alpine` and `postgres:18-alpine` already pulled. Engine 29.10.2, Compose v5.8.1, 1 January 2027. Digests on your machine will match these only if you pulled the same images on the same day.

## What you will build

`compose.digests.yaml`, an override that pins `db` and `proxy` to `sha256` digests. `web` stays unpinned because `notes-web` was built locally. `docker compose -f compose.yaml -f compose.digests.yaml config` shows the merged pins.

## Tags move; Compose can write the digest down

The Compose [container specification](https://docs.docker.com/reference/compose-file/container-spec/) says `image` "must follow the Open Container Specification addressable image format, as `[registry]/[project]/image[:tag|@digest]`". Both `redis:5` and `redis@sha256:…` are valid. A digest names content. A tag is a label the registry can move.

`docker compose config` "renders the actual data model to be applied" ([config reference](https://docs.docker.com/reference/cli/docker/compose/config/)). Two flags write digests: `--lock-image-digests` "Produces an override file with image digests", and `--resolve-image-digests` "Pin image tags to digests".

![nginx:1.30-alpine is a movable tag. The digest sha256:83cc137b... names the image pulled on 1 January 2027.](/diagrams/containers-from-zero-32-lock-compose-images-to-their-digests/tag-moves.svg)

`pull_policy` decides when Compose pulls. The same specification says `missing` is the default when you are not also using the build specification, and "The `latest` tag is always pulled even when the `missing` pull policy is used." A digest does not move, so a later lesson can set `pull_policy: never` for those pinned services.

## Optional lab: lock the registry images

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab writes compose.digests.yaml next to the project.** It does not delete notes. Keep the file with the backup if you want a record of the images that ran. To undo, delete compose.digests.yaml and start with compose.yaml alone.

**1. Write the lock file.**

```bash rail=lock
docker compose config --lock-image-digests -o compose.digests.yaml
cat compose.digests.yaml
```

```text
services:
  db:
    image: docker.io/library/postgres:18-alpine@sha256:8b91ad9fee480dd9c050dd82285299bd6922db2a7cf19afb00fdb936ec561ce5
  proxy:
    image: docker.io/library/nginx:1.30-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
  web: {}
```

Compose kept the tag and added the digest. `web` is empty: `notes-web` has no registry digest on this host. `docker image inspect --format '{{index .RepoDigests 0}}'` printed the same nginx and postgres digests.

![The override pinned postgres and nginx. web stayed empty because notes-web is a local build with no registry digest.](/diagrams/containers-from-zero-32-lock-compose-images-to-their-digests/lock-file.svg)

**2. Read the merged model.**

```bash rail=merge
docker compose -f compose.yaml -f compose.digests.yaml config | grep image:
docker compose images
```

```text
    image: docker.io/library/postgres:18-alpine@sha256:8b91ad9fee480dd9c050dd82285299bd6922db2a7cf19afb00fdb936ec561ce5
    image: docker.io/library/nginx:1.30-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
```

The [merge guide](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/) says Compose merges files in the order of `-f`, and a later `image` value replaces the earlier one. Start the project with both files when you want the pins.

![docker compose -f compose.yaml -f compose.digests.yaml up uses the pinned registry images. A locally built web image still comes from the build.](/diagrams/containers-from-zero-32-lock-compose-images-to-their-digests/start-with-lock.svg)

**3. Confirm the notes still answer.**

```bash rail=up-lock
docker compose -f compose.yaml -f compose.digests.yaml up -d --wait
curl http://127.0.0.1:8080/notes.txt
```

## Optional advanced: resolve in place

```bash
docker compose config --resolve-image-digests
```

This prints the full merged file with tags pinned, including the `docker.io/library/` prefix. `--lock-image-digests` is the form that writes a small override you can keep beside a backup.

## Five-minute check

Open `compose.digests.yaml` and confirm `web: {}`. Then run `docker compose images` and match the nginx and postgres image IDs to the first 12 hex characters of the pinned digests.

## When it goes wrong

**`--lock-image-digests` fails with a network error.** Compose looks the digest up. The lab needs the registry, or a previously resolved digest already stored locally.

**`web` gained a digest you did not expect.** Someone pushed `notes-web` and Compose resolved that registry copy. Pin the digest you mean to run.

**`up` recreates proxy and db after adding the lock file.** The image field changed from a tag to a digest. That recreate is expected. The named volume stays.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Write pins | `docker compose config --lock-image-digests -o compose.digests.yaml` | override file |
| Show pins in full | `docker compose config --resolve-image-digests` | whole model |
| Start with pins | `docker compose -f compose.yaml -f compose.digests.yaml up -d` | merge order |
| Local digest | `docker image inspect --format '{{index .RepoDigests 0}}' nginx:1.30-alpine` | after a pull |

## Recap

- Part 12 taught tags and digests. This part writes those digests into Compose.
- `--lock-image-digests` pinned nginx and postgres and left the local `web` build unpinned.
- Keep the tag beside the digest so a later update can find a newer image.
- Start with both files when the pins should apply.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. nginx is a trademark of F5, Inc. PostgreSQL® is a registered trademark of the PostgreSQL Community Association of Canada. aitamer.news is not affiliated with or endorsed by Docker, Inc., F5, Inc. or the PostgreSQL Community Association of Canada.*

```rail
id: "lock"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose config --lock-image-digests"
        text: "Asks Compose to write an override that pins each registry image to its digest."
      - token: "-o compose.digests.yaml"
        text: "Saves that override to this file."
      - token: "cat compose.digests.yaml"
        text: "Shows the pins Compose wrote."
```

```rail
id: "merge"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose -f compose.yaml -f compose.digests.yaml config"
        text: "Merges the base file and the digest override, then prints the result."
      - token: "grep image:"
        text: "Keeps the image lines."
      - token: "docker compose images"
        text: "Lists the images the running project uses."
```

```rail
id: "up-lock"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose -f compose.yaml -f compose.digests.yaml up -d --wait"
        text: "Starts the project with the digest pins and waits for health."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "Confirms the notes still answer through the proxy."
```
