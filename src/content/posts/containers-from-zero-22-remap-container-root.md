---
title: "Containers from Zero, part 22: remap container root"
description: "Turn on userns-remap so container root becomes a high host UID, watch existing images disappear from docker image ls, then turn remap off and bring the notes images back."
pubDate: "2027-01-12T23:00:00Z"
series: containers-from-zero
series_order: 22
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - userns
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-22-remap-container-root-aa5e47af.jpg
heroAlt: "Paper diorama: a cream crate on a stepped platform, tied by coral string to a coral token on a high shelf of a tall ladder."
author: caret
lessonKit:
  id: containers-22
wildness:
  rating: 1
  verified: "Enabled userns-remap on Engine 29.10.2 and restored the daemon, 1 Jan 2027"
  claimed: "The containerd image store note is quoted from the Docker storage documentation"
verdict: "userns-remap keeps the daemon as root and maps container IDs onto a subordinate range. Enabling it hides the images you already have."
sources:
  - title: "Isolate containers with a user namespace (Docker documentation)"
    url: https://docs.docker.com/engine/security/userns-remap/
  - title: "Rootless mode (Docker documentation)"
    url: https://docs.docker.com/engine/security/rootless/
  - title: "containerd image store (Docker documentation)"
    url: https://docs.docker.com/engine/storage/containerd/
  - title: "Containers from Zero, part 21: the daemon as your own user"
    url: https://aitamer.news/posts/containers-from-zero-21-the-daemon-as-your-own-user/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 21](https://aitamer.news/posts/containers-from-zero-21-the-daemon-as-your-own-user/) ran a second daemon as your user. This part stays on the system daemon and remaps container user IDs. The daemon still runs as root. A process that is root inside the container becomes a high, unprivileged ID on the host.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes, including two daemon restarts.
- **Optional advanced step:** about 4 minutes.

You need permission to edit `/etc/docker/daemon.json` and restart `dockerd`. This lab ran on 1 January 2027 with Docker Engine 29.10.2. Stop the notes project before the first restart, and start it again after remap is off. Later parts need the containerd image store.

## What you will build

A daemon whose `docker info` security options include `userns`. `docker image ls` is empty right after the change. A new `alpine` container shows `uid=0` inside and a host UID from the `dockremap` range. After you remove the setting and restart, the earlier images are listed again.

## Remap keeps the daemon as root

The [user namespace page](https://docs.docker.com/engine/security/userns-remap/) says: "With `userns-remap`, the Docker daemon still runs as root." Rootless mode, from part 21, runs both the daemon and the containers without root.

The mapping uses `/etc/subuid` and `/etc/subgid`. If the daemon setting is `"userns-remap": "default"`, Docker creates a `dockremap` user and uses that user's range. UID 0 inside the namespace becomes the first ID in the range.

The same page warns that enabling remap "effectively masks existing image and container layers". Disabling it hides whatever was created while remap was on. The page recommends enabling the feature on a new installation.

![Two columns. Rootless: daemon and container run as your user. userns-remap: daemon stays root, container IDs shift by the dockremap range. Both use a user namespace. Only remap hides the old image store.](/diagrams/containers-from-zero-22-remap-container-root/rootless-and-remap.svg)

## The image store changes too

The [containerd image store page](https://docs.docker.com/engine/storage/containerd/) says that store "is not available when using user namespace remapping". On this host, Engine 29 started with the containerd snapshotter. After remap, `docker info` reported storage driver `overlay2`. After remap was removed, the containerd snapshotter returned, and the earlier images were listed again.

![Before remap, images live in the containerd store. During remap, docker image ls is empty and new layers sit under /var/lib/docker/100000.100000. After remap is removed, the earlier images are listed again.](/diagrams/containers-from-zero-22-remap-container-root/hidden-images.svg)

## Optional lab: enable remap, then turn it off

This lab is optional. Every command ran on 1 January 2027 with Docker Engine 29.10.2. Your `dockremap` IDs and subordinate ranges will differ.

> **Safety: this lab restarts the system daemon and hides every image and container on it.** Stop the notes project first with `docker compose down` in `~/notes`. The database volume stays if you omit `-v`. Remap writes `/etc/docker/daemon.json` and creates the `dockremap` user. Privileged containers fail until you pass `--userns=host`. To undo, delete `daemon.json` if this lab created it, restart `dockerd`, and start the notes project again. Images created while remap was on stay hidden after you turn it off.

**1. Stop the notes app and record the image list.**

```bash
cd ~/notes
docker compose down
docker image ls
```

**2. Enable remap and restart the daemon.**

```bash rail=enable
printf '%s\n' '{' '  "userns-remap": "default"' '}' | sudo tee /etc/docker/daemon.json
sudo systemctl restart docker
```

This lab host had no systemd, so the daemon was stopped and started by hand. On a normal install, `sudo systemctl restart docker` is the documented restart.

**3. Check the new state.**

```bash rail=check
docker info --format '{{json .SecurityOptions}} {{.Driver}}'
docker image ls
id dockremap
grep dockremap /etc/subuid /etc/subgid
```

```text
["name=seccomp,profile=builtin","name=userns","name=cgroupns"] overlay2
IMAGE   ID             DISK USAGE   CONTENT SIZE   EXTRA
uid=101(dockremap) gid=103(dockremap) groups=103(dockremap)
/etc/subuid:dockremap:100000:65536
/etc/subgid:dockremap:100000:65536
```

On this host `dockremap` received `100000:65536`, the same range already assigned to `ubuntu`. The documentation says ranges should not overlap. Check both files after Docker creates the user, and ask the machine owner before you edit them.

**4. Run a container and compare IDs.**

```bash rail=ids
docker run -d --name remap-sleep alpine:3.24 sleep 60
PID=$(docker inspect --format '{{.State.Pid}}' remap-sleep)
ps -o user,uid,pid,cmd -p "$PID"
docker exec remap-sleep id
sudo ls -ld /var/lib/docker/100000.100000
docker rm -f remap-sleep
```

Inside, `id` printed `uid=0(root)`. On the host, `ps` showed UID `100000`. The namespaced directory `/var/lib/docker/100000.100000` existed.

**5. Privileged mode needs the host user namespace.**

```bash
docker run --rm --privileged alpine:3.24 true
docker run --rm --privileged --userns=host alpine:3.24 true
```

The first command failed with `privileged mode is incompatible with user namespaces`. The second succeeded.

**6. Turn remap off and restore the notes app.**

```bash rail=disable
sudo rm /etc/docker/daemon.json
sudo systemctl restart docker
docker image ls
cd ~/notes
docker compose up -d --wait
```

After the restart, `notes-web`, `postgres:18-alpine` and `nginx:1.30-alpine` were listed again, and the storage driver was the containerd snapshotter.

![A cycle. Write daemon.json, restart, images hidden, run a remapped container, remove daemon.json, restart, old images return. The notes volume is left in place.](/diagrams/containers-from-zero-22-remap-container-root/enable-and-undo.svg)

## Optional advanced: one container without remap

The user namespace page documents `--userns=host` for a single container. Image layers stay remapped even then, so programs that check file owners can still behave oddly.

## Five-minute check

With remap off, `docker info --format '{{json .SecurityOptions}}'` should omit `userns`, and `docker image ls` should list `notes-web`. If `userns` is still present, the daemon did not reload the old configuration.

## When it goes wrong

**`docker image ls` is empty after a restart you did not mean.** Check `/etc/docker/daemon.json` for `userns-remap`. Removing the setting and restarting brings the earlier store back.

**The daemon refuses to start.** Read the daemon log. A bad `daemon.json` stops `dockerd`.

**`dockremap` and your user share a subordinate range.** The documentation says ranges must not overlap. Stop and ask the machine owner.

**The notes app cannot start after remap.** Remap hid the images. Turn remap off before you continue this arc.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Enable remap | `"userns-remap": "default"` in `daemon.json` | then restart the daemon |
| Confirm | `docker info` | security option `userns` |
| See the mapped host UID | `ps -o uid -p PID` | first ID of the dockremap range |
| Privileged container | `--privileged --userns=host` | remap otherwise refuses |
| Undo | remove the setting and restart | earlier images return |

## Recap

- userns-remap leaves the daemon as root and shifts container IDs.
- Enabling it hides the images already on the daemon.
- On Engine 29 this host also left the containerd image store while remap was on.
- Later parts need that store, so the lab turns remap off again.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "enable"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "printf '%s\\n' '{' '  \"userns-remap\": \"default\"' '}' | sudo tee /etc/docker/daemon.json"
        text: "Ask the daemon to remap container IDs through the dockremap user."
      - token: "sudo systemctl restart docker"
        text: "Reload the daemon so the new setting takes effect."
```

```rail
id: "check"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker info --format '{{json .SecurityOptions}} {{.Driver}}'"
        text: "Confirm userns is on and see which storage driver is active."
      - token: "docker image ls"
        text: "The earlier images are hidden while remap is on."
      - token: "id dockremap"
        text: "Show the user Docker created for the default mapping."
```

```rail
id: "ids"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker exec remap-sleep id"
        text: "Inside the container the process is still root."
      - token: "ps -o user,uid,pid,cmd -p \"$PID\""
        text: "On the host the same process uses the remapped UID."
```

```rail
id: "disable"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sudo rm /etc/docker/daemon.json"
        text: "Remove the remap setting this lab added."
      - token: "sudo systemctl restart docker"
        text: "Bring the earlier image store back."
      - token: "docker compose up -d --wait"
        text: "Start the notes app again on the restored daemon."
```
