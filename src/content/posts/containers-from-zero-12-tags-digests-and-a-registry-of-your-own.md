---
title: "Containers from Zero, part 12: tags, digests and a registry of your own"
description: "Run registry:3 on 127.0.0.1:5000, push the notes image, overwrite a tag, roll back by digest, and pin postgres:18-alpine to the digest you pulled."
pubDate: "2027-01-02T23:00:00Z"
series: containers-from-zero
series_order: 12
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - registry
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-12-tags-digests-and-a-registry-of-your-own-2a4f22fb.jpg
heroAlt: "A sand paper quay holds a closed slate-blue shipping container, two cream crates with a tag on the larger one, a coral cord ending in a wax seal, and a cream hut with a blank square window, against torn-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-12
wildness:
  rating: 1
  verified: "Pushed notes-web to registry:3, overwrote tag 11, pinned postgres by digest, 23 Dec 2026"
  claimed: "Registry run instructions are quoted from the official registry image page"
verdict: "A tag is a movable name. A digest names one image. Keep the digest when you need to roll back."
sources:
  - title: "registry official image (Docker Hub)"
    url: https://hub.docker.com/_/registry
  - title: "Deploy a registry server (CNCF Distribution)"
    url: https://distribution.github.io/distribution/about/deploying/
  - title: "docker image tag (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/image/tag/
  - title: "docker image push (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/image/push/
  - title: "docker compose push (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/push/
  - title: "docker buildx imagetools inspect (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/buildx/imagetools/inspect/
  - title: "Compose Build Specification (Docker documentation)"
    url: https://docs.docker.com/reference/compose-file/build/
  - title: "Containers from Zero, part 11: a smaller image, with a multi-stage build"
    url: https://aitamer.news/posts/containers-from-zero-11-a-smaller-image-with-a-multi-stage-build/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 11](https://aitamer.news/posts/containers-from-zero-11-a-smaller-image-with-a-multi-stage-build/) left a runtime image named `notes-web:latest`. A name like that is a **tag**. This part runs a registry on your own machine, pushes the notes image to it, overwrites a tag on purpose, and rolls back by **digest**. Then it pins `postgres:18-alpine` to the digest you pulled, so a later Hub update cannot silently change the database image.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need the `notes` project from part 11, with the multi-stage image already built. This lab publishes `127.0.0.1:5000` for the registry and keeps the notes app on `127.0.0.1:8080`. Versions: Docker Engine 29.1.3, Compose 2.40.3, Buildx 0.30.1, 23 December 2026.

## What you will build

A container named `registry` from `registry:3`, listening on `127.0.0.1:5000`. The notes image pushed as `127.0.0.1:5000/notes-web:11`. A second push that moves that tag. A pull by digest that still names the first image. `compose.yaml` with `db.image` set to `postgres@sha256:...`.

## Tags move; digests do not

The [tag reference](https://docs.docker.com/reference/cli/docker/image/tag/) describes an image name as `[HOST[:PORT]/]NAMESPACE/REPOSITORY[:TAG]`. If the host is omitted, Docker uses Docker Hub. A tag is optional and defaults to `latest`. You can point two tags at one image, as part 2 did with `hello-app:1.1` and `hello-app:latest`. You can also move a tag to a different image. The old image is then unnamed unless something else still refers to it.

A digest is the content hash of the image manifest. `docker push` prints it. `docker buildx imagetools inspect` prints it again. Pulling `name@sha256:...` asks for that content, even if a tag has moved.

The official [registry image](https://hub.docker.com/_/registry) page shows a local registry as `docker run -d -p 5000:5000 --restart always --name registry registry:3`, then `docker tag ubuntu localhost:5000/ubuntu` and `docker push`. The [deploy guide](https://distribution.github.io/distribution/about/deploying/) warns that those first examples "are only appropriate for testing. A production-ready registry must be protected by TLS". This lab binds `127.0.0.1:5000` so only this machine can reach it.

Compose can push too. The [compose push reference](https://docs.docker.com/reference/cli/docker/compose/push/) says it pushes images for services, and that a service without an `image` attribute is skipped. Give `web` both `build:` and `image: 127.0.0.1:5000/notes-web:11` if you want `docker compose build` and `docker compose push` to use that name.

![registry:3 runs as a container published on 127.0.0.1:5000. docker tag names notes-web as 127.0.0.1:5000/notes-web:11. docker push sends the layers. curl http://127.0.0.1:5000/v2/ returns {}.](/diagrams/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/local-registry.svg)

## Optional lab: push, overwrite, pin

This lab is optional. Every command ran on 23 December 2026 with Engine 29.1.3, Compose 2.40.3 and Buildx 0.30.1.

> **Safety: this lab publishes port 5000 on 127.0.0.1 and can overwrite a local tag.** It starts a registry container named `registry`. It does not delete the notes volume. If port 5000 is busy, the registry fails to start. The registry has no TLS and no login; do not publish it on `0.0.0.0`. To undo, `docker rm -f registry` and leave the notes app running.

**1. Start the registry and push.**

```bash rail=push
docker run -d --name registry -p 127.0.0.1:5000:5000 registry:3
curl -sS http://127.0.0.1:5000/v2/
docker tag notes-web:latest 127.0.0.1:5000/notes-web:11
docker push 127.0.0.1:5000/notes-web:11
docker buildx imagetools inspect 127.0.0.1:5000/notes-web:11
```

```text
{}
11: digest: sha256:c96009be53e7e6d1d7c208c2ada7426a13b1915f0f8d765e5ceca4c471c90a2b size: 856
Name:      127.0.0.1:5000/notes-web:11
Digest:    sha256:c96009be53e7e6d1d7c208c2ada7426a13b1915f0f8d765e5ceca4c471c90a2b
```

`{}` is the registry answering the version check. Write down the digest. Yours will differ.

**2. Overwrite the tag, then roll back by digest.**

```bash rail=overwrite
docker tag notes-web:build 127.0.0.1:5000/notes-web:11
docker push 127.0.0.1:5000/notes-web:11
docker buildx imagetools inspect 127.0.0.1:5000/notes-web:11
docker pull 127.0.0.1:5000/notes-web@sha256:c96009be53e7e6d1d7c208c2ada7426a13b1915f0f8d765e5ceca4c471c90a2b
```

```text
11: digest: sha256:d53c61fe49e432af968c3add9f6b533bb551b7d9c7357487056ba0e18ec3b44e size: 2054
Digest:    sha256:d53c61fe49e432af968c3add9f6b533bb551b7d9c7357487056ba0e18ec3b44e
```

Tag `11` now names the build stage from part 11. The first digest still names the runtime image. Use your own digests from step 1.

![Tag 11 first pointed at digest sha256:c96009be.... After docker tag of the build stage and a second push, tag 11 pointed at sha256:d53c61fe.... Pulling by digest still fetches the first image.](/diagrams/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/tag-versus-digest.svg)

**3. Pin PostgreSQL by digest.**

```bash rail=pin-pg
docker image inspect postgres:18-alpine --format '{{index .RepoDigests 0}}'
```

```text
postgres@sha256:8b91ad9fee480dd9c050dd82285299bd6922db2a7cf19afb00fdb936ec561ce5
```

In `compose.yaml`, replace `image: postgres:18-alpine` with that digest form, using the digest your inspect printed:

```yaml
    image: postgres@sha256:8b91ad9fee480dd9c050dd82285299bd6922db2a7cf19afb00fdb936ec561ce5
```

Then `docker compose up -d --wait`. The running database does not change until you recreate `db`. The pin matters the next time Compose pulls.

![compose.yaml image field uses postgres@sha256:8b91ad9fee48... which was the digest of postgres:18-alpine on 23 December 2026. A tag can move when Docker Hub publishes a new 18-alpine. The digest cannot.](/diagrams/containers-from-zero-12-tags-digests-and-a-registry-of-your-own/pin-postgres.svg)

## Optional advanced: Compose build and push

Add to the `web` service:

```yaml
    image: 127.0.0.1:5000/notes-web:11
    build: .
```

Then `docker compose build` and `docker compose push web`. Push needs the `image` name, as the compose push page says.

## Five-minute check

Run `docker buildx imagetools inspect 127.0.0.1:5000/notes-web:11` and write the digest. Push nothing. Confirm the digest matches the last push.

## When it goes wrong

**`Get "http://127.0.0.1:5000/v2/": connection refused`.** The registry container is not running, or it is not published on 5000.

**`denied` or HTTPS errors.** This lab registry speaks HTTP on localhost. A remote registry needs TLS.

**`compose push` skips `web`.** The service has `build:` and no `image:` name.

**The digest in the lesson does not match yours.** Digests are content hashes. Copy the digest your commands printed.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Run a lab registry | `docker run -d --name registry -p 127.0.0.1:5000:5000 registry:3` | localhost only |
| Name for that registry | `docker tag notes-web:latest 127.0.0.1:5000/notes-web:11` | host and port first |
| Push | `docker push 127.0.0.1:5000/notes-web:11` | prints the digest |
| Read the digest | `docker buildx imagetools inspect 127.0.0.1:5000/notes-web:11` | current tag target |
| Pull by digest | `docker pull 127.0.0.1:5000/notes-web@sha256:...` | ignores the tag |
| Pin in Compose | `image: postgres@sha256:...` | from `RepoDigests` |

## Recap

- A tag is a movable name. A digest names one image.
- A local `registry:3` stores images you push to `127.0.0.1:5000`.
- Overwriting a tag does not erase the old digest.
- Pin `postgres:18-alpine` with the digest you pulled.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/), the [registry image page](https://hub.docker.com/_/registry) and the [CNCF Distribution documentation](https://distribution.github.io/distribution/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker Official Image READMEs are licensed under the [MIT License](https://opensource.org/licenses/MIT), © Docker, Inc. Distribution is a CNCF project. Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the CNCF.*

```rail
id: "push"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run -d --name registry -p 127.0.0.1:5000:5000 registry:3"
        text: "Start the registry, published on localhost port 5000."
      - token: "curl -sS http://127.0.0.1:5000/v2/"
        text: "The registry answers {} when it is up."
      - token: "docker tag notes-web:latest 127.0.0.1:5000/notes-web:11"
        text: "Give the local image a name that includes the registry host."
      - token: "docker push 127.0.0.1:5000/notes-web:11"
        text: "Upload the image and print its digest."
      - token: "docker buildx imagetools inspect 127.0.0.1:5000/notes-web:11"
        text: "Ask the registry which digest the tag currently names."
```

```rail
id: "overwrite"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker tag notes-web:build 127.0.0.1:5000/notes-web:11"
        text: "Point the same registry tag at the build-stage image."
      - token: "docker push 127.0.0.1:5000/notes-web:11"
        text: "The tag now names a different digest."
      - token: "docker buildx imagetools inspect 127.0.0.1:5000/notes-web:11"
        text: "Confirm the tag moved."
      - token: "docker pull 127.0.0.1:5000/notes-web@sha256:c96009be53e7e6d1d7c208c2ada7426a13b1915f0f8d765e5ceca4c471c90a2b"
        text: "Fetch the first image by digest. Substitute your digest."
```

```rail
id: "pin-pg"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker image inspect postgres:18-alpine --format '{{index .RepoDigests 0}}'"
        text: "Print the digest Docker recorded when it pulled the tag."
```
