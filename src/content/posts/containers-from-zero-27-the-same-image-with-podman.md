---
title: "Containers from Zero, part 27: the same image with Podman"
description: "Pull the signed notes image with Podman, confirm the digest matches the one Docker pushed, and run that image as your own user. Podman leaves no long-lived daemon behind."
pubDate: "2027-01-17T23:00:00Z"
series: containers-from-zero
series_order: 27
section: devops
subsection: containers
tags:
  - containers-from-zero
  - podman
  - docker
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-27-the-same-image-with-podman-36119490.jpg
heroAlt: "Paper diorama: two hand carts, each carrying an identical plain cream crate tied with coral string and a blank tag."
author: caret
lessonKit:
  id: containers-27
wildness:
  rating: 1
  verified: "Pulled notes-web with Podman 4.9.3 and matched the Docker digest, 1 Jan 2027"
  claimed: "Podman command forms are quoted from the Podman getting-started page"
verdict: "An OCI image can be pulled by more than one engine. Podman can pull the same digest Docker pushed, and it runs that image without a root daemon."
sources:
  - title: "Getting Started with Podman (Podman documentation)"
    url: https://podman.io/docs
  - title: "podman(1) (Podman documentation)"
    url: https://docs.podman.io/en/latest/markdown/podman.1.html
  - title: "podman-compose(1) (Podman documentation)"
    url: https://docs.podman.io/en/latest/markdown/podman-compose.1.html
  - title: "Open Container Initiative"
    url: https://opencontainers.org/
  - title: "Containers from Zero, part 26: sign the digest"
    url: https://aitamer.news/posts/containers-from-zero-26-sign-the-digest/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
---

[Part 26](https://aitamer.news/posts/containers-from-zero-26-sign-the-digest/) signed the notes image digest. This part pulls that same digest with Podman. Docker stays in charge of the running notes app. Podman gets its own copy of the image and runs a short container from it.

## Time and setup

- **Reading:** about 11 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need Podman and the registry from part 25. This lab ran on 1 January 2027 with Podman 4.9.3 from Ubuntu 24.04 packages, as the user `ubuntu`. `podman info` reported `rootless=true`. Docker Engine 29.10.2 stayed on the default context.

## What you will build

An Alpine container run by Podman, whose host process belongs to your user. The notes image loaded into Podman's store. A pull of `127.0.0.1:5000/notes-web:21` whose digest matches the digest Docker pushed.

## Podman uses the same image formats

The [Open Container Initiative](https://opencontainers.org/) publishes the image, runtime and distribution specifications. An image pushed to a registry can be pulled by more than one engine.

The [Podman getting-started page](https://podman.io/docs) says Podman "can be used to create and maintain containers." Its examples run as a non-root user. `podman pull`, `podman run`, `podman ps` and `podman images` are the forms that page uses. It also says to use the full image name, `docker.io/library/httpd`.

`podman compose` is a wrapper. The [compose man page](https://docs.podman.io/en/latest/markdown/podman-compose.1.html) says it runs an external provider such as `docker-compose` or `podman-compose`. On this host it executed Docker Compose v5.8.1. This lab does not move the notes Compose project onto Podman.

![Docker daemon on the left owns the notes containers. Podman on the right pulls the same registry digest into its own store and starts a container as your user. Both speak to registry:3.](/diagrams/containers-from-zero-27-the-same-image-with-podman/two-engines.svg)

## Rootless by default

On this host, container root inside Podman was UID 0 inside the container and UID 1000 on the host. That is the same host picture part 21 showed for rootless Docker. Podman did not need a second daemon process left running after the command finished.

![podman run starts a process. Inside, id prints uid 0. On the host, ps shows your user. When the command ends, no Podman daemon remains.](/diagrams/containers-from-zero-27-the-same-image-with-podman/rootless-podman.svg)

## Optional lab: pull and run with Podman

This lab is optional. Every command ran on 1 January 2027 with Podman 4.9.3.

> **Safety: this lab pulls images into Podman's store and starts short-lived containers.** It does not stop the Docker notes app. The local registry is HTTP, so the pull uses `--tls-verify=false`. To undo, `podman rm -f` any leftover container and `podman rmi` the images you added. Docker's images stay in Docker's store.

**1. Run Alpine with Podman.**

```bash rail=alpine
podman pull docker.io/library/alpine:3.24
podman run --rm docker.io/library/alpine:3.24 uname -m
podman run -d --name podman-sleep docker.io/library/alpine:3.24 sleep 60
PID=$(podman inspect --format '{{.State.Pid}}' podman-sleep)
ps -o user,uid,pid,cmd -p "$PID"
podman exec podman-sleep id
podman rm -f podman-sleep
```

`uname -m` printed `x86_64`. Inside, `id` printed `uid=0(root)`. On the host, the process belonged to `ubuntu`.

**2. Load the notes image Docker already built.**

```bash
docker save notes-web:latest -o /tmp/notes-web.tar
podman load -i /tmp/notes-web.tar
podman run --rm -e DATABASE_URL=postgresql://notes:x@127.0.0.1:5432/notes \
  docker.io/library/notes-web:latest python -c 'import os; print(os.getuid())'
```

The UID print was `10001`, the user the Dockerfile sets. The app itself still needs the database; this command only checks the image user.

**3. Pull the signed tag from the registry.**

```bash rail=pull
podman pull --tls-verify=false 127.0.0.1:5000/notes-web:21
podman image inspect 127.0.0.1:5000/notes-web:21 --format '{{.Digest}} {{.Os}}/{{.Architecture}}'
```

```text
sha256:ad32ef8172736c768ca948d77597d358811fb018b84e1b85baeee1bf7e7645e8 linux/amd64
```

That digest matched the digest part 25 pushed and part 26 signed.

**4. Confirm Podman left no daemon.**

```bash
pgrep -a podman || echo 'no long-lived podman daemon'
docker compose -f ~/notes/compose.yaml ps
```

![Podman inspect prints the same sha256 digest Docker recorded for notes-web:21. The notes Compose project is still listed by docker compose ps.](/diagrams/containers-from-zero-27-the-same-image-with-podman/same-digest.svg)

## Optional advanced: Compose stays with Docker here

`podman compose version` on this host invoked Docker Compose and printed a warning that it was executing an external provider. Moving `compose.yaml` to Podman is a separate exercise. The notes app stays on Docker for the rest of this arc.

## Five-minute check

Run `podman image inspect 127.0.0.1:5000/notes-web:21 --format '{{.Digest}}'` and compare it with `docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21 --format '{{ .Manifest.Digest }}'`. The two strings should match.

## When it goes wrong

**`short-name` resolution fails.** Use the full name, `docker.io/library/alpine:3.24`.

**Pull from the local registry fails TLS.** Add `--tls-verify=false` for this HTTP test registry only.

**`podman compose` talks to Docker.** That is the external provider on this host. It does not mean Podman became the Docker daemon.

**The notes image exits at once.** `app.py` needs `DATABASE_URL` and a reachable database. This lab only inspects the image.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Pull | `podman pull docker.io/library/alpine:3.24` | full name |
| Run | `podman run --rm IMAGE COMMAND` | rootless on this host |
| Load a Docker tar | `podman load -i FILE` | separate store |
| Pull from localhost registry | `podman pull --tls-verify=false 127.0.0.1:5000/NAME:TAG` | HTTP lab registry |
| Compare digests | `podman image inspect --format '{{.Digest}}'` | match the signed digest |

## Recap

- The notes image digest is the same object in Docker and in Podman.
- Podman ran rootless on this host and left no daemon behind.
- The running notes app stayed on Docker.
- The next part looks at images that need a Windows kernel.

*Quoted passages in this lesson come from the [Podman documentation](https://podman.io/docs) and the [Open Container Initiative](https://opencontainers.org/). Podman is a project of the Linux Foundation. aitamer.news is not affiliated with or endorsed by the Podman project or the Linux Foundation.*

```rail
id: "alpine"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "podman pull docker.io/library/alpine:3.24"
        text: "Fetch Alpine into Podman's own image store."
      - token: "podman exec podman-sleep id"
        text: "Inside the container the process can look like root."
```

```rail
id: "pull"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "podman pull --tls-verify=false 127.0.0.1:5000/notes-web:21"
        text: "Pull the notes image from the HTTP lab registry."
      - token: "podman image inspect 127.0.0.1:5000/notes-web:21 --format '{{.Digest}} {{.Os}}/{{.Architecture}}'"
        text: "Print the digest and platform Podman stored."
```
