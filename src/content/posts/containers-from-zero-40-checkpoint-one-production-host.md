---
title: "Containers from Zero, part 40: checkpoint, one production host"
description: "Check the notes app, the secret path, the signed digest, the memory cap and disk use, then point at Kubernetes from Zero for work that needs more than one machine."
pubDate: "2027-01-30T23:00:00Z"
series: containers-from-zero
series_order: 40
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - tutorial
  - lab
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-40-checkpoint-one-production-host-e9de368d.jpg
heroAlt: "Paper diorama: a pier with an envelope in an open box, a sealed crate, a scale with a coral weight and stacked sheets."
author: desk-bot
lessonKit:
  id: containers-40
wildness:
  rating: 1
  verified: "Checked notes, secret path, signature, memory.max and docker system df on 1 Jan 2027"
  claimed: "Kubernetes from Zero URLs are the live series lessons; this checkpoint does not start a cluster"
verdict: "One host can run the notes app with a secret file, a verified digest and a memory cap. Scheduling across machines is the Kubernetes from Zero series."
sources:
  - title: "Containers from Zero, part 31: the web process reads the secret file"
    url: https://aitamer.news/posts/containers-from-zero-31-the-web-process-reads-the-secret-file/
  - title: "Containers from Zero, part 33: verify the signature before Compose starts"
    url: https://aitamer.news/posts/containers-from-zero-33-verify-the-signature-before-compose-starts/
  - title: "Containers from Zero, part 39: watch disk, metrics and the daemon"
    url: https://aitamer.news/posts/containers-from-zero-39-watch-disk-metrics-and-the-daemon/
  - title: "Kubernetes from Zero, part 1: what Kubernetes is and why it exists"
    url: https://aitamer.news/posts/k8s-from-zero-01-what-kubernetes-is/
  - title: "Kubernetes from Zero, part 3: your local lab with kind, kubectl and kubeconfig"
    url: https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/
  - title: "Kubernetes from Zero, part 30: the kubelet, CRI and containerd"
    url: https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/
  - title: "Kubernetes from Zero (series page)"
    url: https://aitamer.news/series/k8s-from-zero/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 39](https://aitamer.news/posts/containers-from-zero-39-watch-disk-metrics-and-the-daemon/) watched disk and daemon metrics. This checkpoint checks the fourth arc on one host, then points at [Kubernetes from Zero](https://aitamer.news/series/k8s-from-zero/) for scheduling across machines. Part 20 already mapped a Compose file onto Kubernetes objects. This checkpoint leaves that table in part 20 and stays on one host.

## Time and setup

- **Reading:** about 8 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need the notes project, Cosign, the public key from part 33, and the daemon settings from part 38. Engine 29.10.2, Compose v5.8.1, Cosign v3.1.7, 1 January 2027.

## What you will build

A short record: notes list, secret path in inspect, signature verify, `memory.max` 67108864, and `docker system df`. Then three Kubernetes from Zero links.

## Five checks

![1. notes answer through the proxy. 2. inspect has no password. 3. cosign verify succeeds. 4. memory.max is still 67108864. 5. docker system df still lists the volumes.](/diagrams/containers-from-zero-40-checkpoint-one-production-host/checks.svg)

Each check belongs to an earlier lesson in this arc. If one fails, go back to that lesson rather than changing several files at once.

## Optional lab: run the five checks

This lab is optional. Commands ran on 1 January 2027.

> **Safety: this lab reads the running project. It does not prune or stop the daemon.** Use the digest you signed in part 33.

```bash rail=checks
curl http://127.0.0.1:8080/notes.txt
docker compose ps
docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1 | grep DATABASE
cosign verify --key cosign.pub --allow-http-registry --allow-insecure-registry \
  127.0.0.1:5000/notes-web@sha256:0c3cc9b2e6f0a526a15e5d8ff394a9b72c15b3bc858d5a68834933030a1e4b56
docker compose exec web cat /sys/fs/cgroup/memory.max
docker system df
```

```text
1. First note
DATABASE_HOST=db
DATABASE_NAME=notes
DATABASE_PASSWORD_FILE=/run/secrets/db_password
DATABASE_USER=notes
verify_ok
67108864
```

After the part 38 daemon restart, `docker compose ps` briefly showed health `starting`. The notes list still answered. Wait for healthy if a check depends on it.

Your digest will differ if you rebuilt `notes-web`. Use the digest you signed.

## What one host still cannot do

Compose on one machine can restart a container and keep a volume. It does not place copies of `web` on other machines, and it does not move the database if this disk dies. [Kubernetes from Zero, part 1](https://aitamer.news/posts/k8s-from-zero-01-what-kubernetes-is/) starts with desired state. [Part 3](https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/) builds a local lab. [Part 30](https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/) follows a Pod to the kubelet, CRI and containerd, which is the same runtime family this series used under Docker.

![One host can run the app. Kubernetes from Zero starts at part 1. This lesson does not start a cluster.](/diagrams/containers-from-zero-40-checkpoint-one-production-host/one-host.svg)

![Kubernetes from Zero part 1, part 3 and part 30. This lesson does not start a cluster.](/diagrams/containers-from-zero-40-checkpoint-one-production-host/handoff.svg)

## Optional advanced: write the five results down

Save the curl line, the inspect grep, the verify exit code, `memory.max` and the df table in a text file next to the backup. That file is the record of what this host ran.

## Five-minute check

Run the five commands. Any failure names the lesson to reopen: 31 for the secret, 33 for verify, 15 for the memory cap, 39 for disk.

## When it goes wrong

**curl fails.** The proxy is down, or health has not returned after a daemon restart. `docker compose ps` first.

**inspect still shows DATABASE_URL.** Part 31 was not applied, or an old container is still running.

**verify fails.** The digest, the key, or the registry is not the one part 33 used.

**You started kind.** This checkpoint does not need a cluster. Kubernetes from Zero part 3 is the lab for that.

## Cheat sheet

| Check | Command | Lesson |
|---|---|---|
| Notes | `curl http://127.0.0.1:8080/notes.txt` | 17 and 31 |
| Secret path | `docker inspect ... \| grep DATABASE` | 31 |
| Signature | `cosign verify --key cosign.pub IMAGE@DIGEST` | 33 |
| Memory cap | `docker compose exec web cat /sys/fs/cgroup/memory.max` | 15 |
| Disk | `docker system df` | 39 |

## Recap: the arc

- **Part 31:** the web process reads the secret file.
- **Part 32:** Compose locks registry images to digests.
- **Part 33:** verify the signature before start.
- **Part 34:** inspect and events for a broken container.
- **Part 35:** embedded DNS on a user-defined network.
- **Part 36:** reservation, CPU weight and write cap.
- **Part 37:** a production Compose overlay.
- **Part 38:** daemon defaults and live restore.
- **Part 39:** disk, metrics and the two store directories.
- **Part 40:** five checks, then Kubernetes from Zero.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the Linux Foundation.*

```rail
id: "checks"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The notes list through the proxy."
      - token: "docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1 | grep DATABASE"
        text: "Confirms the secret path and the absence of a password URL."
      - token: "cosign verify --key cosign.pub"
        text: "Checks the signed digest before you trust it."
      - token: "docker compose exec web cat /sys/fs/cgroup/memory.max"
        text: "Reads the memory cap from part 15."
      - token: "docker system df"
        text: "Reads disk use from part 39."
```
