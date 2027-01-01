---
title: "Containers from Zero, part 18: profiles, overrides and one-off jobs"
description: "Use compose.override.yaml, a tools profile, docker compose run --rm for a backup job, and docker compose config to see the merged file."
pubDate: "2027-01-08T23:00:00Z"
series: containers-from-zero
series_order: 18
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-18-profiles-overrides-and-one-off-jobs-3a949950.jpg
heroAlt: "A closed slate-blue shipping container sits at the upper left of a cream surface, beside a lined cream sheet with a smaller sand sheet clipped on top by a coral paperclip, and a navy tray holding one cream slip, against torn kraft-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-18
wildness:
  rating: 1
  verified: "Merged compose.override.yaml, ran a profiled backup job, 23 Dec 2026"
  claimed: "Merge and profile rules are quoted from the Docker Compose documentation"
verdict: "Keep the base file stable. Put local changes in an override, and run backup as a one-off job."
sources:
  - title: "Merge Compose files (Docker documentation)"
    url: https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/
  - title: "Merge Compose files (Compose file reference)"
    url: https://docs.docker.com/reference/compose-file/merge/
  - title: "Using profiles with Compose (Docker documentation)"
    url: https://docs.docker.com/compose/how-tos/profiles/
  - title: "docker compose run (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/run/
  - title: "docker compose config (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/config/
  - title: "Containers from Zero, part 17: a public front and a private back"
    url: https://aitamer.news/posts/containers-from-zero-17-a-public-front-and-a-private-back/
  - title: "Containers from Zero, part 9: when something fails"
    url: https://aitamer.news/posts/containers-from-zero-09-when-something-fails/
  - title: "Kubernetes from Zero, part 15: DaemonSets, Jobs and CronJobs"
    url: https://aitamer.news/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 9](https://aitamer.news/posts/containers-from-zero-09-when-something-fails/) already merged a second file with `-f`. This part uses the automatic override file, a **profile** for a backup service, and `docker compose run --rm` for a one-off job. `docker compose config` prints the merged result before you start anything.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need the three-service notes project from part 17. Engine 29.1.3, Compose 2.40.3, 23 December 2026.

## What you will build

A `compose.override.yaml` that changes `APP_TITLE`. A `backup` service on profile `tools` that runs `pg_dump`. `docker compose config` showing the merged title. A dump file of 98 lines after `docker compose run --rm backup`.

## Overrides merge; profiles hide

The [merge guide](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/) says: "By default, Compose reads two files, a `compose.yaml` and an optional `compose.override.yaml` file." Mappings merge. For a single value such as an environment entry, the later file wins. `docker compose config` "renders the actual data model", as the [config reference](https://docs.docker.com/reference/cli/docker/compose/config/) says.

[Profiles](https://docs.docker.com/compose/how-tos/profiles/) "selectively activating services". "Services without a `profiles` attribute are always enabled." A profiled service starts when you pass `--profile` or when you name it: `docker compose run backup` starts `backup` even if the `tools` profile is off.

[`docker compose run`](https://docs.docker.com/reference/cli/docker/compose/run/) "Runs a one-time command against a service." `--rm` removes the container when it exits. `run` does not publish the service ports.

![Without -f, Compose reads compose.yaml and compose.override.yaml. The override set APP_TITLE to Override notes. docker compose config printed APP_TITLE Override notes. Removing the override restored Kitchen notes from .env.](/diagrams/containers-from-zero-18-profiles-overrides-and-one-off-jobs/override-merge.svg)

## Optional lab: override, profile, backup

This lab is optional. Commands ran on 23 December 2026.

> **Safety: the override recreates `web` and changes the page title.** The backup job writes `./backup/notes.sql` and does not delete the volume. To undo, delete `compose.override.yaml` and the `backup` folder, remove the `backup` service, and run `docker compose up -d --wait`.

**1. Override the title.**

```bash rail=override
printf 'services:\n  web:\n    environment:\n      APP_TITLE: Override notes\n' > compose.override.yaml
docker compose config | grep APP_TITLE
docker compose up -d --wait
curl -s http://127.0.0.1:8080/ | grep -o '<h1>[^<]*</h1>'
```

```text
APP_TITLE: Override notes
<h1>Override notes</h1>
```

**2. Add a profiled backup service.** On `db`'s network `back`, add:

```yaml
  backup:
    image: postgres:18-alpine
    profiles:
      - tools
    depends_on:
      db:
        condition: service_healthy
    networks:
      - back
    volumes:
      - ./backup:/backup
    entrypoint: ["pg_dump"]
    command: ["-h", "db", "-U", "notes", "-d", "notes", "-f", "/backup/notes.sql"]
    environment:
      PGPASSWORD: ${POSTGRES_PASSWORD:?set it in .env}
```

`pg_dump` needs a password when it connects over the network. The lab still uses the `.env` password for this one-off job. Part 19 moves the database password to a secret.

```bash rail=profile
mkdir -p backup
docker compose config --services
docker compose --profile tools config --services
docker compose run --rm backup
wc -l backup/notes.sql
```

```text
db
web
proxy
db
web
proxy
backup
98 backup/notes.sql
```

Without the profile, `config --services` hides `backup`. `run --rm backup` still works because the service is named.

![backup has profiles tools. docker compose config --services listed db, web, proxy. With --profile tools it also listed backup. docker compose run --rm backup still ran because the service was named.](/diagrams/containers-from-zero-18-profiles-overrides-and-one-off-jobs/profiles.svg)

![The backup service uses the postgres image, pg_dump, and a bind mount ./backup. run started db because of depends_on. The dump was 98 lines. --rm deleted the one-off container.](/diagrams/containers-from-zero-18-profiles-overrides-and-one-off-jobs/run-rm-backup.svg)

**3. Remove the override.**

```bash rail=no-override
rm compose.override.yaml
docker compose up -d --wait
curl -s http://127.0.0.1:8080/ | grep -o '<h1>[^<]*</h1>'
```

```text
<h1>Kitchen notes</h1>
```

## Optional advanced: `-f` skips the automatic override

`docker compose -f compose.yaml config` reads only the file you name. Use that when an override is present and you want the base file alone.

## Five-minute check

With no override file, `docker compose config --services` should list `db`, `web` and `proxy`, and not `backup`.

## When it goes wrong

**The title did not change.** The override file name must be `compose.override.yaml`, or you must pass `-f`.

**`run backup` cannot connect.** `backup` must join `back`, and `PGPASSWORD` must match the database password.

**`config --services` lists `backup` without a profile.** The `profiles` key is missing.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| See the merge | `docker compose config` | includes override and .env |
| Local change | `compose.override.yaml` | loaded automatically |
| Hide a tool | `profiles: [tools]` | off unless enabled or named |
| One-off job | `docker compose run --rm backup` | removes the container |
| List services | `docker compose config --services` | respects profiles |

## Recap

- Compose merges `compose.override.yaml` without `-f`.
- Profiled services stay out of a default `up`.
- `docker compose run --rm` is the one-off job.
- `docker compose config` shows the file Compose will apply.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the Linux Foundation.*

```rail
id: "override"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose config | grep APP_TITLE"
        text: "Show the merged title, including the override."
      - token: "docker compose up -d --wait"
        text: "Recreate web with the override title."
      - token: "curl -s http://127.0.0.1:8080/ | grep -o '<h1>[^<]*</h1>'"
        text: "The page heading should say Override notes."
```

```rail
id: "profile"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose config --services"
        text: "List services that a default up would start."
      - token: "docker compose --profile tools config --services"
        text: "Include profiled services."
      - token: "docker compose run --rm backup"
        text: "Run the backup job once and remove the container."
      - token: "wc -l backup/notes.sql"
        text: "The dump should not be empty."
```

```rail
id: "no-override"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "rm compose.override.yaml"
        text: "Remove the local override."
      - token: "docker compose up -d --wait"
        text: "Recreate web with the .env title."
      - token: "curl -s http://127.0.0.1:8080/ | grep -o '<h1>[^<]*</h1>'"
        text: "The heading should say Kitchen notes again."
```
