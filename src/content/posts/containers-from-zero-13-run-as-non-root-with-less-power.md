---
title: "Containers from Zero, part 13: run as non-root, with less power"
description: "Run the notes web process as UID 10001, drop every capability, set a read-only root filesystem, and read Uid, CapEff and NoNewPrivs from /proc/1/status."
pubDate: "2027-01-03T23:00:00Z"
series: containers-from-zero
series_order: 13
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - security
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-13-run-as-non-root-with-less-power-941685ab.jpg
heroAlt: "A closed slate-blue shipping container stands left of a cream paper clerk with a blank badge behind a dark counter, with an empty four-hook key rack on the right, against torn-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-13
wildness:
  rating: 1
  verified: "Ran notes web as 10001 with read_only, cap_drop ALL, no-new-privileges, 23 Dec 2026"
  claimed: "Capability defaults are quoted from the Docker Engine security page"
verdict: "Give the process a non-root user, drop capabilities, and make the root filesystem read-only."
sources:
  - title: "Dockerfile reference: USER"
    url: https://docs.docker.com/reference/dockerfile/#user
  - title: "Docker Engine security (Docker documentation)"
    url: https://docs.docker.com/engine/security/
  - title: "Container specification: cap_drop, read_only, security_opt, user"
    url: https://docs.docker.com/reference/compose-file/container-spec/
  - title: "proc_pid_status(5) (Linux man-pages)"
    url: https://man7.org/linux/man-pages/man5/proc_pid_status.5.html
  - title: "Containers from Zero, part 12: tags, digests and a registry of your own"
    url: https://aitamer.news/posts/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/
  - title: "Containers from Zero, part 1: what a container is"
    url: https://aitamer.news/posts/containers-from-zero-01-what-a-container-is/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

Until now the notes web process ran as root inside the container. Root in a container is not root on the host, as [part 1](https://aitamer.news/posts/containers-from-zero-01-what-a-container-is/) showed, and it is still more power than this app needs. This part creates user `10001`, sets `USER 10001:10001` in the runtime stage, then asks Compose to drop every capability, mount the root filesystem read-only, and set `no-new-privileges`. You read the result in `/proc/1/status`.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 4 minutes.

You need the notes project from part 12, still serving the restored notes. Engine 29.1.3, Compose 2.40.3, 23 December 2026.

## What you will build

A runtime image whose process is UID 10001. A `web` service with `user`, `read_only`, `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]` and a `tmpfs` on `/tmp`. `id` prints `uid=10001(notes)`. `/proc/1/status` shows `CapEff` of zeros and `NoNewPrivs: 1`.

## USER, capabilities, and a read-only root

The [USER instruction](https://docs.docker.com/reference/dockerfile/#user) "sets the user name (or UID) and optionally the user group (or GID) to use as the default user and group for the remainder of the current stage." `USER 10001:10001` is the numeric form. Create the user in the image first, or the name will not exist; a numeric UID can run even without a passwd entry, and `id` then prints the number.

Docker's [security page](https://docs.docker.com/engine/security/) says that by default "Docker drops all capabilities except those needed, an allowlist instead of a denylist approach." It also says "The best practice for users would be to remove all capabilities except those explicitly required for their processes." The notes app listens on port 8000, so it needs no capability at all.

The [container specification](https://docs.docker.com/reference/compose-file/container-spec/) documents the Compose fields: `user` overrides the image user; `read_only` creates the container "with a read-only filesystem"; `cap_drop` lists capabilities to drop; `security_opt` accepts `no-new-privileges`. With a read-only root, the app still needs a writable place for temporary files. A `tmpfs` on `/tmp` is that place, and it disappears when the container stops.

[`/proc/pid/status`](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html) lists `Uid` as "Real, effective, saved set, and filesystem UIDs", `CapEff` as the effective capability mask, and `NoNewPrivs` as the `no_new_privs` bit. PID 1 in the container is the app.

![Default python:3.14-slim starts as Uid 0 with CapEff a80425fb. After USER 10001:10001, id prints uid=10001(notes) and /proc/1/status shows Uid 10001 and CapEff 0.](/diagrams/containers-from-zero-13-run-as-non-root-with-less-power/who-the-process-is.svg)

## Optional lab: drop power, then read status

This lab is optional. Commands ran on 23 December 2026 with Engine 29.1.3 and Compose 2.40.3.

> **Safety: this lab recreates the web container and publishes 8080 on 127.0.0.1.** The database volume stays. A read-only root will make writes under `/app` fail; that is the point of one check. To undo, restore the previous Dockerfile and Compose service and run `docker compose up -d --build --wait`.

**1. Add the user in the runtime stage.** Replace the runtime stage with this. The `useradd` line belongs in the same `RUN` as the `libpq5` install:

```dockerfile
FROM python:3.14-slim AS runtime
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 10001 --user-group --no-create-home --shell /usr/sbin/nologin notes
COPY --from=build /install /usr/local
COPY app.py .
EXPOSE 8000
USER 10001:10001
CMD ["python", "app.py"]
```

```bash rail=rebuild-user
docker compose up -d --build --wait
docker compose exec web id
docker compose exec web cat /proc/1/status | grep -E '^(Name|Uid|Gid|CapEff|NoNewPrivs):'
docker run --rm python:3.14-slim cat /proc/1/status | grep -E '^(Uid|CapEff|NoNewPrivs):'
```

```text
uid=10001(notes) gid=10001(notes) groups=10001(notes)
Name:	python
Uid:	10001	10001	10001	10001
CapEff:	0000000000000000
NoNewPrivs:	0
Uid:	0	0	0	0
CapEff:	00000000a80425fb
NoNewPrivs:	0
```

UID 10001 already has an empty effective capability set. The default slim image still runs as root, with a non-empty `CapEff`.

**2. Harden the Compose service.** On `web`, add:

```yaml
    user: "10001:10001"
    read_only: true
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    tmpfs:
      - /tmp
```

```bash rail=harden
docker compose up -d --wait
docker compose exec web cat /proc/1/status | grep -E '^(Uid|CapEff|NoNewPrivs):'
docker compose exec web sh -c 'touch /app/x 2>&1 || true; touch /tmp/x && echo tmp-ok'
docker inspect notes-web-1 --format 'ReadonlyRootfs={{.HostConfig.ReadonlyRootfs}} CapDrop={{json .HostConfig.CapDrop}} SecurityOpt={{json .HostConfig.SecurityOpt}} User={{.Config.User}}'
curl http://127.0.0.1:8080/notes.txt
```

```text
Uid:	10001	10001	10001	10001
CapEff:	0000000000000000
NoNewPrivs:	1
touch: cannot touch '/app/x': Read-only file system
tmp-ok
ReadonlyRootfs=true CapDrop=["ALL"] SecurityOpt=["no-new-privileges:true"] User=10001:10001
1. First note
2. Buy coffee beans
```

![Compose sets user 10001:10001, read_only true, cap_drop ALL, security_opt no-new-privileges, and a tmpfs on /tmp. touch /app/x fails with Read-only file system. touch /tmp/x succeeds. NoNewPrivs becomes 1.](/diagrams/containers-from-zero-13-run-as-non-root-with-less-power/read-only-and-caps.svg)

![Uid shows four IDs. CapEff is the effective capability mask. NoNewPrivs is 0 by default and 1 after no-new-privileges. The man page proc_pid_status describes each field.](/diagrams/containers-from-zero-13-run-as-non-root-with-less-power/proc-status-fields.svg)

## Optional advanced: the database image

The official postgres image can run as a non-root user with caveats, including that `initdb` needs the user to exist. This series leaves `db` as the image ships it, and hardens `web`, which is the process that accepts HTTP.

## Five-minute check

Run `docker compose exec web id` and confirm `uid=10001`. If you see `uid=0(root)`, the USER line or `user:` field is missing.

## When it goes wrong

**`id` shows root after a rebuild.** The runtime stage has no `USER`, or Compose `user:` is unset and an old image is still running.

**The app cannot write a temp file.** Add `tmpfs: [/tmp]` when `read_only` is true.

**Health checks fail after `cap_drop: ALL`.** The check uses Python and localhost, which needs no extra capability. Read `docker compose logs web`.

## Cheat sheet

| Task | Setting | Note |
|---|---|---|
| Non-root image | `USER 10001:10001` | create the user first |
| Non-root service | `user: "10001:10001"` | overrides the image |
| Drop capabilities | `cap_drop: [ALL]` | add back only what you need |
| Read-only root | `read_only: true` | pair with tmpfs if needed |
| No new privileges | `security_opt: [no-new-privileges:true]` | `NoNewPrivs: 1` |
| Read the process | `cat /proc/1/status` | Uid, CapEff, NoNewPrivs |

## Recap

- The notes web process can run as UID 10001.
- `cap_drop: ALL` leaves an empty effective capability set.
- `read_only` blocks writes to `/app`; `/tmp` can be a tmpfs.
- `/proc/1/status` shows Uid, CapEff and NoNewPrivs.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [Linux man-pages](https://man7.org/linux/man-pages/man5/proc_pid_status.5.html). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). The Linux man-pages are used under their own terms. Docker® is a registered trademark of Docker, Inc. Linux® is a registered trademark of Linus Torvalds. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "rebuild-user"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --build --wait"
        text: "Rebuild the image with USER 10001 and start the services."
      - token: "docker compose exec web id"
        text: "Print the user the web process runs as."
      - token: "docker compose exec web cat /proc/1/status | grep -E '^(Name|Uid|Gid|CapEff|NoNewPrivs):'"
        text: "Read UID, capabilities and NoNewPrivs of PID 1."
      - token: "docker run --rm python:3.14-slim cat /proc/1/status | grep -E '^(Uid|CapEff|NoNewPrivs):'"
        text: "Compare with a default root process."
```

```rail
id: "harden"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --wait"
        text: "Recreate web with the new Compose security fields."
      - token: "docker compose exec web cat /proc/1/status | grep -E '^(Uid|CapEff|NoNewPrivs):'"
        text: "NoNewPrivs should now be 1."
      - token: "docker compose exec web sh -c 'touch /app/x 2>&1 || true; touch /tmp/x && echo tmp-ok'"
        text: "The root filesystem is read-only; /tmp is writable."
      - token: "docker inspect notes-web-1 --format 'ReadonlyRootfs={{.HostConfig.ReadonlyRootfs}} CapDrop={{json .HostConfig.CapDrop}} SecurityOpt={{json .HostConfig.SecurityOpt}} User={{.Config.User}}'"
        text: "Confirm the runtime settings Docker applied."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The notes still list."
```
