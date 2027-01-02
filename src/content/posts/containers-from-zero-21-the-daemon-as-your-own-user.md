---
title: "Containers from Zero, part 21: the daemon as your own user"
description: "Start a second Docker daemon as your own user, confirm docker info shows rootless, and see that container root maps to your host user while the notes app stays on the system daemon."
pubDate: "2027-01-11T23:00:00Z"
series: containers-from-zero
series_order: 21
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - rootless
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-21-the-daemon-as-your-own-user-b8744ce7.jpg
heroAlt: "Paper diorama: a small cream hut and crate on a personal mat with a lever, beside a larger slate-blue engine house."
author: caret
lessonKit:
  id: containers-21
wildness:
  rating: 1
  verified: "Started a rootless daemon beside rootful Engine 29.10.2, 1 Jan 2027"
  claimed: "Rootless limits without systemd are quoted from the Docker troubleshooting page"
verdict: "Rootless mode runs the daemon and the containers as your user. Keep the system daemon for the notes app, and switch context when you mean the other engine."
sources:
  - title: "Rootless mode (Docker documentation)"
    url: https://docs.docker.com/engine/security/rootless/
  - title: "Rootless troubleshooting (Docker documentation)"
    url: https://docs.docker.com/engine/security/rootless/troubleshoot/
  - title: "Isolate containers with a user namespace (Docker documentation)"
    url: https://docs.docker.com/engine/security/userns-remap/
  - title: "Containers from Zero, part 20: checkpoint lab: break, fix, and map it to Kubernetes"
    url: https://aitamer.news/posts/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 20](https://aitamer.news/posts/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/) left the notes app running on one machine: a proxy, a private database, limits, a non-root web process and a secret. This part starts a third arc. The notes app stays on the system daemon. You start a second Docker daemon that runs as your own user, and you learn how to tell the two engines apart.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need the notes project from part 20, still served on `127.0.0.1:8080`, and a Linux host. This lab ran on 1 January 2027 with Docker Engine 29.10.2, Compose v5.8.1 and Buildx v0.39.1 on Ubuntu 24.04. The series still writes `docker` without `sudo` for ordinary client commands. Rootless setup needs `newuidmap` and `newgidmap` from the `uidmap` package, and at least 65,536 subordinate IDs in `/etc/subuid` and `/etc/subgid`.

## What you will build

A Docker context named `rootless`, pointing at a daemon whose socket lives under your runtime directory. `docker info` on that context lists `rootless` among the security options. A container process that looks like root inside the container is your user on the host. The notes containers stay on the default context.

## Two daemons, two sockets

The [rootless mode page](https://docs.docker.com/engine/security/rootless/) says rootless mode "lets you run the Docker daemon and containers as a non-root user". Both the daemon and the container run without root privileges. That is the difference from `userns-remap`, which the next part covers: remap still leaves the daemon running as root.

The same page says that if the system-wide daemon is already running, you either stop it or pass `--force` to `dockerd-rootless-setuptool.sh install`. "There are no known issues, but until you shutdown and disable you're still running rootful Docker." This lab keeps the system daemon, because the notes app is on it, and uses `--force`.

After install, the client talks to whichever context is current. `docker context ls` marks the current one with `*`. `docker context use default` returns you to the system socket.

![Left, the system daemon runs as root and owns /var/run/docker.sock and the notes containers. Right, a second daemon runs as your user, owns a socket under your runtime directory, and stores images under your home folder. The docker client follows the current context.](/diagrams/containers-from-zero-21-the-daemon-as-your-own-user/two-daemons.svg)

## What the host sees

Inside a rootless container, `id` can still print `uid=0(root)`. On the host, that process belongs to your user. The subordinate ID range in `/etc/subuid` lets the user namespace map more than one ID. The [prerequisites](https://docs.docker.com/engine/security/rootless/) ask for 65,536 IDs.

Rootless mode has limits. The [troubleshooting page](https://docs.docker.com/engine/security/rootless/troubleshoot/) says cgroup limits work "only when running with cgroup v2 and systemd". On a host without a systemd user session, `docker info` warns that the daemon is running without cgroups, and `--memory` is ignored.

![A process table. Inside the container, sleep runs as uid 0. On the host, the same PID belongs to uid 1000, the lab user. The system daemon's containers are a separate list.](/diagrams/containers-from-zero-21-the-daemon-as-your-own-user/uid-on-the-host.svg)

## Optional lab: start the user daemon

This lab is optional. Every command ran on 1 January 2027 with Docker Engine 29.10.2 as the user `ubuntu`. Your UIDs, paths and PIDs will differ.

> **Safety: this lab starts a second daemon and leaves the system daemon running.** It creates a `rootless` context, images under your home folder, and short-lived containers named `rootless-sleep` and `rootless-nginx`. It publishes `127.0.0.1:18080` for the nginx test. The notes app on port 8080 stays on the default context. To undo, switch back with `docker context use default`, stop the rootless daemon, and remove `~/.local/share/docker` only if you want those images gone. Do not delete `/var/lib/docker`.

**1. Check the prerequisites.**

```bash rail=prereq
id -u
grep "^$(whoami):" /etc/subuid /etc/subgid
ls -l /usr/bin/newuidmap /usr/bin/dockerd-rootless-setuptool.sh
```

On this host the user ID was 1000, and both subordinate files listed `ubuntu:100000:65536`.

**2. Install the rootless context.** The system daemon stays up, so the install needs `--force`. On a normal Ubuntu install with systemd, `dockerd-rootless-setuptool.sh install --force` is the documented form. This lab host could not load `nf_tables`, so the setup tool's iptables check failed. The tool itself says that check can be disabled with `--skip-iptables`. This lab then ran:

```bash rail=install
dockerd-rootless-setuptool.sh install --force
```

If that command stops at the iptables check, run `dockerd-rootless-setuptool.sh install --force --skip-iptables`.

Without systemd, the tool prints that `dockerd-rootless.sh` must be started by hand, and it prints the `XDG_RUNTIME_DIR` to export. On this host the tool printed `/home/ubuntu/.docker/run`. The [troubleshooting page](https://docs.docker.com/engine/security/rootless/troubleshoot/) uses `$HOME/.docker/xrd` as the example directory when `XDG_RUNTIME_DIR` is unset. This lab exported the directory the tool printed:

```bash
export XDG_RUNTIME_DIR="$HOME/.docker/run"
mkdir -p "$XDG_RUNTIME_DIR"
dockerd-rootless.sh
```

On a systemd host, `systemctl --user start docker` is the documented start command, and the socket is usually `/run/user/1000/docker.sock`.

**3. Confirm the context.**

```bash rail=info
docker context ls
docker info
```

```text
NAME         DESCRIPTION                               DOCKER ENDPOINT
default      Current DOCKER_HOST based configuration   unix:///var/run/docker.sock
rootless *   Rootless mode                             unix:///home/ubuntu/.docker/run/docker.sock
```

`docker info` showed `Context: rootless`, `Docker Root Dir: /home/ubuntu/.local/share/docker`, and security options including `rootless`. It also printed `WARNING: Running in rootless-mode without cgroups. Systemd is required to enable cgroups in rootless-mode.`

**4. Run a container and compare UIDs.**

```bash rail=uids
docker run --rm hello-world
docker run -d --name rootless-sleep alpine:3.24 sleep 120
docker exec rootless-sleep id
PID=$(docker inspect --format '{{.State.Pid}}' rootless-sleep)
ps -o user,uid,pid,cmd -p "$PID"
```

Inside the container, `id` printed `uid=0(root)`. On the host, `ps` showed that PID owned by `ubuntu` with UID 1000. `hello-world` had to pull the image again: the rootless daemon has its own image store.

**5. See the cgroup limit ignored on this host.**

```bash
docker run --rm --memory 64m alpine:3.24 cat /sys/fs/cgroup/memory.max
```

```text
max
```

Part 15 saw `67108864` for the same limit on the system daemon. Here the file stayed `max`.

**6. Publish a high port, then return to the notes app.**

```bash rail=back
docker run -d --name rootless-nginx -p 127.0.0.1:18080:80 nginx:1.30-alpine
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18080/
docker rm -f rootless-sleep rootless-nginx
docker context use default
docker compose -f ~/notes/compose.yaml ps
curl -sS http://127.0.0.1:8080/notes.txt
```

The nginx check printed `200`. After `docker context use default`, `docker compose ps` listed the notes services again.

![Three checks. docker context ls shows which socket is current. docker info lists rootless. ps of the container PID shows your host user. Then docker context use default returns the client to the notes app.](/diagrams/containers-from-zero-21-the-daemon-as-your-own-user/context-switch.svg)

## Optional advanced: privileged ports

The troubleshooting page says publishing a host port below 1024 fails in rootless mode unless you lower `net.ipv4.ip_unprivileged_port_start` or grant the bind capability. Port 18080 in this lab is above that line.

## Five-minute check

Run `docker context show` and `docker info --format '{{json .SecurityOptions}}'`. On the default context you should see the system daemon, and `rootless` should be absent. Then `docker context use rootless` and repeat. The second `docker info` should include `rootless`. Switch back to `default` before you touch the notes app.

## When it goes wrong

**The setup tool stops at an iptables or `modprobe` check.** The tool prints `--skip-iptables`. Use that flag with `--force` on this kind of host, then start the daemon by hand.

**`could not get XDG_RUNTIME_DIR`.** Export the directory the setup tool printed, or a directory you own as the troubleshooting page shows, and start `dockerd-rootless.sh` again. The `rootless` context must point at that daemon's socket.

**`rootlesskit` fails with `fork/exec /proc/self/exe: operation not permitted`.** Unprivileged user namespaces are blocked. Ubuntu 24.04 can require the AppArmor profile that the `docker-ce-rootless-extras` package installs.

**`docker compose ps` shows no notes project.** The client is still on the rootless context. Run `docker context use default`.

**`--memory` has no effect.** This host had no systemd user session. The troubleshooting page says cgroup limits need cgroup v2 and systemd.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Install beside rootful Docker | `dockerd-rootless-setuptool.sh install --force` | system daemon stays up |
| List contexts | `docker context ls` | `*` is current |
| Confirm rootless | `docker info` | look for `rootless` |
| Host owner of a container PID | `ps -o user,uid,pid -p PID` | your user, even if inside is root |
| Return to the notes app | `docker context use default` | system socket |

## Recap

- Part 20 left the notes app on the system daemon.
- Rootless mode runs both the daemon and the containers as your user.
- A second context keeps that daemon separate from the notes app.
- On this lab host, missing systemd meant cgroup limits were ignored.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc.*

```rail
id: "prereq"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "id -u"
        text: "Print your numeric user ID."
      - token: "grep \"^$(whoami):\" /etc/subuid /etc/subgid"
        text: "Show the subordinate ID ranges rootless mode needs."
      - token: "ls -l /usr/bin/newuidmap /usr/bin/dockerd-rootless-setuptool.sh"
        text: "Confirm the uidmap helper and the setup tool are installed."
```

```rail
id: "install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "dockerd-rootless-setuptool.sh install --force"
        text: "Create the rootless context while the system daemon stays up."
```

```rail
id: "info"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker context ls"
        text: "Show both sockets and which one is current."
      - token: "docker info"
        text: "Confirm the server is the rootless daemon."
```

```rail
id: "uids"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker run --rm hello-world"
        text: "Pull and run the test image on the rootless daemon."
      - token: "docker exec rootless-sleep id"
        text: "Inside the container the process can still look like root."
      - token: "ps -o user,uid,pid,cmd -p \"$PID\""
        text: "On the host the same process belongs to your user."
```

```rail
id: "back"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker context use default"
        text: "Point the client back at the system daemon."
      - token: "curl -sS http://127.0.0.1:8080/notes.txt"
        text: "The notes app is still served by the system daemon."
```
