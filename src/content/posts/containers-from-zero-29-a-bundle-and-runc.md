---
title: "Containers from Zero, part 29: a bundle and runc"
description: "Export an Alpine filesystem, write an OCI runtime config with runc spec, and start that bundle with runc. Docker still calls a container runtime to start the process."
pubDate: "2027-01-19T23:00:00Z"
series: containers-from-zero
series_order: 29
section: devops
subsection: containers
tags:
  - containers-from-zero
  - oci
  - runc
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-29-a-bundle-and-runc-c5d48578.jpg
heroAlt: "Paper diorama: an open cream crate with layered paper sheets spilling out, a blank card and a slate-blue lever tool."
author: caret
lessonKit:
  id: containers-29
wildness:
  rating: 1
  verified: "Ran an Alpine OCI bundle with runc 1.5.3, 1 Jan 2027"
  claimed: "OCI roles for image, runtime and distribution are quoted from opencontainers.org"
verdict: "An image is layers and config. A runtime bundle is an unpacked root filesystem plus config.json. runc starts that bundle."
sources:
  - title: "Open Container Initiative"
    url: https://opencontainers.org/
  - title: "OCI Runtime Specification, configuration"
    url: https://github.com/opencontainers/runtime-spec/blob/main/config.md
  - title: "OCI Image Format Specification"
    url: https://github.com/opencontainers/image-spec/blob/main/spec.md
  - title: "runc (Open Container Initiative)"
    url: https://github.com/opencontainers/runc
  - title: "Containers from Zero, part 1: what a container is"
    url: https://aitamer.news/posts/containers-from-zero-01-what-a-container-is/
  - title: "Containers from Zero, part 28: Windows images need Windows"
    url: https://aitamer.news/posts/containers-from-zero-28-windows-images-need-windows/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
---

[Part 1](https://aitamer.news/posts/containers-from-zero-01-what-a-container-is/) said `docker` is a client, and `dockerd` does the work with containerd and runc underneath. This part opens that last step. You unpack an Alpine image into a folder, write the runtime config, and start the process with `runc` directly.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 15 minutes.
- **Optional advanced step:** about 4 minutes.

You need Linux, Docker, and `runc`. This lab ran on 1 January 2027 with runc 1.5.3, which reported runtime spec `1.3.0`, and Docker Engine 29.10.2. `runc run` needs root on this host.

## What you will build

A directory `bundle` with `rootfs/` and `config.json`. `runc run` prints `hello-from-runc`. `runc list` is empty after the process exits.

## Three OCI specifications

The [Open Container Initiative](https://opencontainers.org/) says it maintains three specifications: the Runtime Specification, the Image Specification and the Distribution Specification. "An OCI implementation would download an OCI Image then unpack that image into an OCI Runtime filesystem bundle. At this point the OCI Runtime Bundle would be run by an OCI Runtime."

The [image specification](https://github.com/opencontainers/image-spec/blob/main/spec.md) defines a manifest, optional index, filesystem layers and configuration. Part 23's multi-platform tag was an image index.

The [runtime configuration](https://github.com/opencontainers/runtime-spec/blob/main/config.md) says `config.json` holds "the process to run, environment variables to inject, sandboxing features to use." `ociVersion` is required. On Linux, `root.path` names the root filesystem, conventionally `rootfs`.

[runc](https://github.com/opencontainers/runc) describes itself as "a CLI tool for spawning and running containers on Linux according to the OCI specification." `runc --help` says a bundle "is a directory that includes a specification file named config.json and a root filesystem."

![A registry holds an OCI image. The engine unpacks layers into rootfs. config.json names the process and namespaces. runc starts that bundle. Docker and Podman both end at a runtime like runc.](/diagrams/containers-from-zero-29-a-bundle-and-runc/image-to-bundle.svg)

## What this lab leaves out

Docker adds networking, image pull, logs and restart policy above the runtime. This lab starts one process and lets it exit. It does not rebuild the notes app as a bundle.

![config.json fields used here: ociVersion 1.3.0, root path rootfs, process args /bin/echo hello-from-runc, namespaces pid network ipc uts mount cgroup.](/diagrams/containers-from-zero-29-a-bundle-and-runc/config-fields.svg)

## Optional lab: run Alpine with runc

This lab is optional. Every command ran on 1 January 2027 with runc 1.5.3.

> **Safety: this lab uses sudo to start a container with runc.** It unpacks Alpine into `~/arc3-bundle` or `/tmp`, and starts a process that prints one line and exits. It does not stop the notes app. To undo, `sudo runc delete` any leftover ID and remove the bundle directory.

**1. Export a root filesystem.**

```bash rail=export
mkdir -p ~/arc3-bundle/rootfs
cd ~/arc3-bundle
CID=$(docker create alpine:3.24)
docker export "$CID" | tar -C rootfs -xf -
docker rm "$CID"
```

`docker create` makes a container without starting it. `docker export` writes its filesystem.

**2. Write a default spec and edit the process.**

```bash rail=spec
runc spec
python3 - <<'PY'
import json
from pathlib import Path
path = Path("config.json")
cfg = json.loads(path.read_text())
cfg["process"]["terminal"] = False
cfg["process"]["args"] = ["/bin/echo", "hello-from-runc"]
path.write_text(json.dumps(cfg, indent=2) + "\n")
PY
```

`runc spec` writes `config.json`. The Python edit sets `process.terminal` to `false` and `process.args` to `/bin/echo` and `hello-from-runc`. After that edit, the file showed `ociVersion` `1.3.0`, `root.path` `rootfs`, hostname `runc`, and namespaces `pid`, `network`, `ipc`, `uts`, `mount` and `cgroup`.

**3. Run the bundle.**

```bash rail=run
sudo runc run --bundle ~/arc3-bundle arc3demo
sudo runc list
```

```text
hello-from-runc
ID          PID         STATUS      BUNDLE      CREATED     OWNER
```

The process exited, so `runc list` showed no container.

![The bundle directory contains config.json and rootfs. sudo runc run prints hello-from-runc. runc list is empty afterwards.](/diagrams/containers-from-zero-29-a-bundle-and-runc/run-result.svg)

## Optional advanced: compare with docker run

`docker run --rm alpine:3.24 echo hello-from-runc` prints the same line. Docker pulled or reused the image, created the bundle, and called the runtime for you.

## Five-minute check

Run `sudo runc run --bundle ~/arc3-bundle arc3check` again. It should print `hello-from-runc`. If `config.json` is missing, `runc spec` was not run in that directory.

## When it goes wrong

**`runc` says it needs a bundle.** Run the command from the directory that holds `config.json`, or pass `--bundle`.

**`permission denied`.** This lab's `runc run` needed `sudo`.

**The process fails to exec.** `rootfs` is empty or the args name a binary that is not in that filesystem.

**A container ID is still listed.** `sudo runc delete ID` removes a leftover state.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Make a stopped container | `docker create alpine:3.24` | no start |
| Export its files | `docker export CID \| tar -C rootfs -xf -` | the bundle rootfs |
| Write a default spec | `runc spec` | creates config.json |
| Start the bundle | `sudo runc run --bundle DIR ID` | OCI runtime |
| List runc containers | `sudo runc list` | empty after exit |

## Recap

- OCI splits image, distribution and runtime.
- A runtime bundle is `config.json` plus an unpacked root filesystem.
- runc started that bundle and printed one line.
- Docker remains the tool that builds and runs the notes app.

*Quoted passages in this lesson come from the [Open Container Initiative](https://opencontainers.org/) specifications and the [runc](https://github.com/opencontainers/runc) project. OCI specifications are maintained by the Linux Foundation. aitamer.news is not affiliated with or endorsed by the Open Container Initiative or the Linux Foundation.*

```rail
id: "export"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "CID=$(docker create alpine:3.24)"
        text: "Create an Alpine container without starting it."
      - token: "docker export \"$CID\" | tar -C rootfs -xf -"
        text: "Unpack that container filesystem into the bundle."
```

```rail
id: "spec"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "runc spec"
        text: "Write a default OCI config.json for this bundle."
```

```rail
id: "run"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sudo runc run --bundle ~/arc3-bundle arc3demo"
        text: "Start the bundle with runc and print the process output."
      - token: "sudo runc list"
        text: "Confirm no runc container is left after the process exits."
```
