---
title: "Containers from Zero, part 30: checkpoint, beyond one laptop"
description: "Check the notes app, the signed registry digest, the Podman copy and the runc bundle, and name which engine owns each object this third arc created on the host."
pubDate: "2027-01-20T23:00:00Z"
series: containers-from-zero
series_order: 30
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - podman
  - tutorial
  - lab
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-30-checkpoint-beyond-one-laptop-e0264838.jpg
heroAlt: "Paper diorama: a pier desk with a small notes house, a sealed crate, a crate on a cart, stacked sheets and a blank checklist."
author: caret
lessonKit:
  id: containers-30
wildness:
  rating: 1
  verified: "Checked notes, signature, Podman digest and runc on 1 Jan 2027"
  claimed: "Windows run remains untested here; part 28 recorded the Linux failure"
verdict: "Keep one digest, verify its signature, and know which engine holds each copy. The notes app can stay on Docker while other tools read the same image."
sources:
  - title: "Rootless mode (Docker documentation)"
    url: https://docs.docker.com/engine/security/rootless/
  - title: "Isolate containers with a user namespace (Docker documentation)"
    url: https://docs.docker.com/engine/security/userns-remap/
  - title: "Multi-platform builds (Docker documentation)"
    url: https://docs.docker.com/build/building/multi-platform/
  - title: "Provenance attestations (Docker documentation)"
    url: https://docs.docker.com/build/metadata/attestations/slsa-provenance/
  - title: "Verifying Signatures (Sigstore documentation)"
    url: https://docs.sigstore.dev/cosign/verifying/verify/
  - title: "Getting Started with Podman (Podman documentation)"
    url: https://podman.io/docs
  - title: "Windows and containers (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/
  - title: "Open Container Initiative"
    url: https://opencontainers.org/
  - title: "Containers from Zero, part 29: a bundle and runc"
    url: https://aitamer.news/posts/containers-from-zero-29-a-bundle-and-runc/
  - title: "Containers from Zero, part 20: checkpoint lab: break, fix, and map it to Kubernetes"
    url: https://aitamer.news/posts/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
---

[Part 20](https://aitamer.news/posts/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/) checked one machine. This checkpoint checks the third arc. The notes app should still answer on Docker. The registry should still hold the signed digest. Podman should still see that digest. The runc bundle should still print its line. Windows remains an inspect-only result on this Linux host.

## Time and setup

- **Reading:** about 8 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 4 minutes.

You need the objects from parts 21 to 29: the notes project, the `rootless` context, the registry, the Cosign public key, Podman, and the runc bundle. This lab ran on 1 January 2027 with Docker Engine 29.10.2, Compose v5.8.1, Buildx v0.39.1, Podman 4.9.3, Cosign v3.1.7 and runc 1.5.3.

## What you will build

A short record: notes health, signature verify, matching Podman digest, runc output, and the current Docker context. No new service.

## One digest, several readers

Part 25 pushed a digest. Part 26 signed it. Part 27 pulled it with Podman. Those three checks belong together. If the tag moved, the digest and the signature tell you which content you meant.

![The notes app runs on the system Docker daemon. The registry holds notes-web by digest. Cosign verifies that digest. Podman holds a copy with the same digest. runc runs a separate Alpine bundle.](/diagrams/containers-from-zero-30-checkpoint-beyond-one-laptop/who-holds-what.svg)

## What this arc changed

- Part 21: a rootless daemon beside the system daemon.
- Part 22: userns-remap, then off again so the containerd store returned.
- Parts 23 and 24: two architectures, and a builder with its own cache.
- Parts 25 and 26: provenance, SBOM, and a signature on the pushed digest.
- Part 27: Podman reads the same image.
- Part 28: a Windows image does not run on this Linux kernel.
- Part 29: runc starts an OCI bundle.

![A table of the nine earlier parts in this arc, each with the object it left behind: rootless context, remap off, notes-arch index, arc3builder, registry digest, cosign.pub, Podman image, Windows image stored, runc bundle.](/diagrams/containers-from-zero-30-checkpoint-beyond-one-laptop/arc-objects.svg)

## Optional lab: check each object

This lab is optional. Every command ran on 1 January 2027. Digests on your machine will differ.

> **Safety: this lab reads state and reruns short checks.** It does not enable userns-remap, and it does not prune the machine. `cosign verify` needs `cosign.pub` from part 26. To undo, nothing needs undoing if you only run the checks below.

**1. Notes app on the default context.**

```bash rail=notes
docker context use default
docker compose -f ~/notes/compose.yaml ps
curl -sS http://127.0.0.1:8080/notes.txt
```

On this run, `web`, `db` and `proxy` were healthy, and curl printed `no notes yet`.

**2. Rootless context still exists.**

```bash
docker context ls
```

`rootless` was listed, and `default` was current.

**3. Verify the signature and compare Podman.**

```bash rail=digest
DIGEST=$(docker buildx imagetools inspect 127.0.0.1:5000/notes-web:21 --format '{{ .Manifest.Digest }}')
cosign verify --key ~/arc3-sign/cosign.pub --allow-http-registry 127.0.0.1:5000/notes-web@"$DIGEST"
podman image inspect 127.0.0.1:5000/notes-web:21 --format '{{.Digest}}'
```

Verify succeeded. Podman printed the same digest, `sha256:ad32ef8172736c768ca948d77597d358811fb018b84e1b85baeee1bf7e7645e8` on this run.

**4. Rerun the bundle, and recall the Windows result.**

```bash rail=runc
sudo runc run --bundle ~/arc3-bundle arc3check
docker image inspect mcr.microsoft.com/windows/nanoserver:ltsc2022 --format '{{.Os}}'
```

runc printed `hello-from-runc`. The Windows image OS was still `windows`. Part 28 already recorded the failed run.

![Four checks pass: notes curl, cosign verify, matching Podman digest, runc hello. The Windows image stays stored and unrun.](/diagrams/containers-from-zero-30-checkpoint-beyond-one-laptop/four-checks.svg)

## Optional advanced: clean only this arc's extras

Remove `rootless-sleep` if it is still running, `docker rm -f registry` if you are finished with the registry, and `docker buildx rm arc3builder` if you no longer need that builder. Leave the notes project up unless you mean to stop it.

## Five-minute check

Run the digest compare from step 3. If the two digests differ, Podman pulled a different tag or an older copy. Pull again before you trust the copy.

## When it goes wrong

**`docker compose ps` is empty.** The client may be on the rootless context. `docker context use default`.

**`docker context ls` shows an error on `rootless`.** The user daemon is not running. Export the runtime directory from part 21 and start `dockerd-rootless.sh` again. The notes app stays on `default`.

**`cosign verify` fails.** Check that you used the digest you signed, and `cosign.pub` from the matching key pair.

**The registry is gone.** Start it again and push, as part 25 did. A new push gets a new digest and needs a new signature.

**runc cannot find the bundle.** Part 29's directory must still contain `config.json` and `rootfs`.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Notes health | `docker compose ps` and `curl` port 8080 | default context |
| Current context | `docker context ls` | default for the notes app |
| Verify signature | `cosign verify --key cosign.pub IMAGE@DIGEST` | part 26 |
| Podman digest | `podman image inspect --format '{{.Digest}}'` | must match |
| runc bundle | `sudo runc run --bundle DIR ID` | prints hello-from-runc |
| Windows image OS | `docker image inspect --format '{{.Os}}'` | windows; this Linux host cannot run it |

## Recap: the arc

- **Parts 21 and 22:** rootless daemon, then userns-remap turned off again.
- **Parts 23 and 24:** multi-platform images and a container builder.
- **Parts 25 and 26:** provenance and SBOM on a push, then a signature on the digest.
- **Parts 27 and 28:** Podman reads the same image; Windows images need Windows.
- **Parts 29 and 30:** runc runs a bundle; this checkpoint checks the objects.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/), the [Sigstore documentation](https://docs.sigstore.dev/), the [Podman documentation](https://podman.io/docs), [Microsoft Learn](https://learn.microsoft.com/en-us/virtualization/windowscontainers/about/) and the [Open Container Initiative](https://opencontainers.org/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. aitamer.news is not affiliated with or endorsed by Docker, Inc., the Sigstore project, the Podman project, Microsoft, or the Linux Foundation.*

```rail
id: "notes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker context use default"
        text: "Talk to the system daemon that runs the notes app."
      - token: "curl -sS http://127.0.0.1:8080/notes.txt"
        text: "The proxy should still answer."
```

```rail
id: "digest"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cosign verify --key ~/arc3-sign/cosign.pub --allow-http-registry 127.0.0.1:5000/notes-web@\"$DIGEST\""
        text: "Check the signature on the digest the registry currently serves."
      - token: "podman image inspect 127.0.0.1:5000/notes-web:21 --format '{{.Digest}}'"
        text: "Confirm Podman stored the same digest."
```

```rail
id: "runc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sudo runc run --bundle ~/arc3-bundle arc3check"
        text: "Start the part 29 bundle again."
      - token: "docker image inspect mcr.microsoft.com/windows/nanoserver:ltsc2022 --format '{{.Os}}'"
        text: "The stored Windows image is still a Windows image."
```
