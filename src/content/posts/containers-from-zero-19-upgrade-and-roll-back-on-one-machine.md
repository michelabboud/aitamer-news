---
title: "Containers from Zero, part 19: upgrade and roll back on one machine"
description: "Move the database password into a Compose secret, upgrade the notes image, smoke-test, retag the saved image, and separate PostgreSQL minor from major."
pubDate: "2027-01-09T23:00:00Z"
series: containers-from-zero
series_order: 19
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - postgresql
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-19-upgrade-and-roll-back-on-one-machine-caf8e3d4.jpg
heroAlt: "A closed slate-blue shipping container sits at the left of a cream surface, a sealed cream envelope with a coral wax seal in front, an open kraft crate of stacked papers, and a second open crate on a raised shelf with a blank tag, against torn kraft-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-19
wildness:
  rating: 1
  verified: "Mounted a Compose secret, rebuilt web, rolled back by tag, 23 Dec 2026"
  claimed: "Minor versus major PostgreSQL upgrades are quoted from the PostgreSQL 18 documentation"
verdict: "Backup first, start the new image, smoke-test, and keep the previous image tagged so you can retag it to roll back."
sources:
  - title: "Manage secrets securely in Docker Compose"
    url: https://docs.docker.com/compose/how-tos/use-secrets/
  - title: "Secrets top-level element (Compose file reference)"
    url: https://docs.docker.com/reference/compose-file/secrets/
  - title: "postgres official image: Docker Secrets"
    url: https://hub.docker.com/_/postgres
  - title: "Upgrading a PostgreSQL Cluster (PostgreSQL 18 documentation)"
    url: https://www.postgresql.org/docs/18/upgrading.html
  - title: "docker compose up (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/up/
  - title: "Containers from Zero, part 18: profiles, overrides and one-off jobs"
    url: https://aitamer.news/posts/containers-from-zero-18-profiles-overrides-and-one-off-jobs/
  - title: "Containers from Zero, part 8: configuration and the database file"
    url: https://aitamer.news/posts/containers-from-zero-08-configuration-and-the-database-file/
  - title: "Containers from Zero, part 12: tags, digests and a registry of your own"
    url: https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/
  - title: "Kubernetes from Zero, part 7: Deployments and ReplicaSets"
    url: https://aitamer.news/posts/k8s-from-zero-07-deployments-and-replicasets/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 8](https://aitamer.news/posts/containers-from-zero-08-configuration-and-the-database-file/) kept a lab password in `.env` and said Compose secrets were the next step. This part mounts that password as a secret for `db`, then walks a one-machine upgrade: backup, build, `up --wait`, smoke test, and rollback by retagging the saved previous image. It also separates a PostgreSQL minor upgrade from a major one.

## Time and setup

- **Reading:** about 13 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need the notes project from part 18, with the proxy in front. Engine 29.1.3, Compose 2.40.3, PostgreSQL 18.7 in this lab, 23 December 2026.

## What you will build

A file `db_password.txt` mounted at `/run/secrets/db_password`. `db` reading `POSTGRES_PASSWORD_FILE`. A saved `notes-web:before` tag for the previous image. A smoke test through the proxy. A rollback path that retags that saved image as `latest`.

## Secrets are files

The [secrets guide](https://docs.docker.com/compose/how-tos/use-secrets/) says secrets "are mounted as a file in `/run/secrets/<secret_name>` inside the container." Environment variables "can also be printed in logs when debugging errors without your knowledge." The [postgres image](https://hub.docker.com/_/postgres) can read `POSTGRES_PASSWORD_FILE`. `POSTGRES_*` still apply only when the data directory is empty, as part 8 showed. Changing the secret file does not change the password inside an existing volume.

![secrets.db_password.file points at db_password.txt. db sets POSTGRES_PASSWORD_FILE to /run/secrets/db_password. cat inside db printed the lab password. The official image reads _FILE variables.](/diagrams/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/secret-file.svg)

## The upgrade loop

On one machine the loop is: dump the database, build or pull the new image, `docker compose up -d --wait`, smoke-test `/healthz` and `/notes.txt` through the proxy, and keep the previous image under a saved tag. [Part 12](https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/) showed that a tag can move. Rollback retags `notes-web:before` as `notes-web:latest`, then recreates `web` without rebuilding.

![The lab dumped the database, rebuilt notes-web, waited until healthy, and curled /healthz which returned ok. Rollback retags the saved notes-web:before image as latest, then recreates web without rebuilding.](/diagrams/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/upgrade-rollback.svg)

## Minor and major PostgreSQL upgrades

The [PostgreSQL 18 upgrade page](https://www.postgresql.org/docs/18/upgrading.html) says: "Minor releases never change the internal storage format and are always compatible with earlier and later minor releases of the same major version number." For a minor upgrade "you simply replace the executables while the server is down and restart the server." For a major release "the internal data storage format is subject to change". The usual path is dump and restore, or `pg_upgrade`. The postgres image also moved `PGDATA` at version 18, as part 8 recorded. Do not point a 19 image at an 18 volume and hope.

![PostgreSQL 18 docs: minor releases never change the storage format; replace the image and restart. Major releases can change the format; dump and restore, or pg_upgrade. This lab ran PostgreSQL 18.7.](/diagrams/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/pg-minor-major.svg)

## Optional lab: secret, upgrade, smoke test

This lab is optional. Commands ran on 23 December 2026.

> **Safety: this lab writes a password file next to Compose and recreates `db`.** The existing volume keeps the old password inside PostgreSQL. `POSTGRES_PASSWORD_FILE` matters on first init. Do not commit `db_password.txt`. To undo, restore `POSTGRES_PASSWORD` in Compose and delete the secret file.

**1. Mount the secret.**

```bash rail=secret
printf 'local-dev-only-7c2f' > db_password.txt
```

On `db`, replace `POSTGRES_PASSWORD` with:

```yaml
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
```

and add:

```yaml
secrets:
  db_password:
    file: ./db_password.txt
```

```bash rail=secret-up
docker compose up -d --wait
docker compose exec db cat /run/secrets/db_password
echo
curl http://127.0.0.1:8080/notes.txt
```

```text
local-dev-only-7c2f
1. First note
2. Buy coffee beans
```

`web` still needs the password in `DATABASE_URL`. This lab keeps that interpolation. A later hardening step can teach the app to read a secret file too.

**2. Backup, rebuild, smoke-test.**

```bash rail=upgrade
docker compose exec -T db pg_dump -U notes notes > backup/pre-upgrade.sql
docker tag notes-web:latest notes-web:before
docker image inspect notes-web:before --format '{{.Id}}'
docker compose build web
docker compose up -d --wait
curl http://127.0.0.1:8080/healthz
docker compose exec db psql -U notes -d notes -c 'select version();'
```

```text
ok
PostgreSQL 18.7 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit
```

`notes-web:before` keeps the image from before the rebuild. An untagged image ID can disappear after the next build, so keep the tag. Yours will differ.

**3. Roll back to that tag.** Point `latest` back at `notes-web:before`, then recreate `web` with `--no-build`. A `--build` would recreate the candidate from the Dockerfile.

```bash rail=rollback
docker tag notes-web:before notes-web:latest
docker compose up -d --wait --no-build --force-recreate web
curl http://127.0.0.1:8080/healthz
curl http://127.0.0.1:8080/notes.txt
docker compose exec web id
```

```text
ok
1. First note
2. Buy coffee beans
uid=10001(notes) gid=10001(notes) groups=10001(notes)
```

The smoke test is the same as the upgrade. The notes stay in the volume. If you pushed the good image to the part 12 registry, pin that digest as the advanced step shows.

## Optional advanced: pin the running image by digest

After a push to the part 12 registry, set:

```yaml
    image: 127.0.0.1:5000/notes-web@sha256:...
```

Then `up --wait` cannot silently pick a moved tag.

## Five-minute check

`curl http://127.0.0.1:8080/healthz` should print `ok`. If it prints `database unavailable`, read `docker compose logs web db`.

## When it goes wrong

**`db` fails after adding the secret.** The volume already has a password. Keep `POSTGRES_PASSWORD_FILE` for the next empty volume, or leave the old env var until you recreate the volume from a backup.

**Smoke test fails after upgrade.** Retag `notes-web:before` as `notes-web:latest`, recreate `web` with `--no-build`, then read the logs.

**A 19 image refuses the 18 volume.** That is a major upgrade. Restore a dump into a new volume.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Secret file | `secrets.db_password.file` | mounted at `/run/secrets/db_password` |
| postgres | `POSTGRES_PASSWORD_FILE` | first init only |
| Backup | `pg_dump` to a file | before upgrade |
| Start and wait | `docker compose up -d --wait` | healthy services |
| Smoke test | `curl /healthz` and `/notes.txt` | through the proxy |
| Rollback | `docker tag notes-web:before notes-web:latest` | keep the tag before rebuild |
| Minor PG | new 18.x image, same volume | storage format unchanged |
| Major PG | dump and restore | new volume |

## Recap

- Compose secrets are files under `/run/secrets`.
- Upgrade on one machine: backup, build, wait, smoke-test, keep the previous image under `notes-web:before`.
- PostgreSQL minor upgrades reuse the data directory. Major upgrades do not.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/), the [postgres image page](https://hub.docker.com/_/postgres) and the [PostgreSQL documentation](https://www.postgresql.org/docs/18/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). PostgreSQL documentation is © The PostgreSQL Global Development Group. Docker Official Image READMEs are licensed under the MIT License, © Docker, Inc. Docker® is a registered trademark of Docker, Inc. PostgreSQL® is a registered trademark of the PostgreSQL Community Association of Canada. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc., the PostgreSQL Global Development Group, or the Linux Foundation.*

```rail
id: "secret"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "printf 'local-dev-only-7c2f' > db_password.txt"
        text: "Write the lab password to a file Compose can mount as a secret."
```

```rail
id: "secret-up"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --wait"
        text: "Recreate db with the secret mount."
      - token: "docker compose exec db cat /run/secrets/db_password"
        text: "The secret is a file inside the container."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The notes still list through the proxy."
```

```rail
id: "upgrade"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose exec -T db pg_dump -U notes notes > backup/pre-upgrade.sql"
        text: "Save a backup before changing the image."
      - token: "docker tag notes-web:latest notes-web:before"
        text: "Keep the current image under a second tag before the rebuild."
      - token: "docker image inspect notes-web:before --format '{{.Id}}'"
        text: "Record the image ID that tag now names."
      - token: "docker compose build web"
        text: "Build the candidate image."
      - token: "docker compose up -d --wait"
        text: "Start it and wait until healthy."
      - token: "curl http://127.0.0.1:8080/healthz"
        text: "Smoke-test the app through the proxy."
      - token: "docker compose exec db psql -U notes -d notes -c 'select version();'"
        text: "Print the PostgreSQL version."
```

```rail
id: "rollback"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker tag notes-web:before notes-web:latest"
        text: "Point latest back at the image kept before the rebuild."
      - token: "docker compose up -d --wait --no-build --force-recreate web"
        text: "Recreate web from that image without building again."
      - token: "curl http://127.0.0.1:8080/healthz"
        text: "The proxy should still answer ok."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The notes should still list."
      - token: "docker compose exec web id"
        text: "web should still run as uid 10001."
```
