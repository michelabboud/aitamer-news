---
title: "Containers from Zero, part 20: checkpoint lab: break, fix, and map it to Kubernetes"
description: "Break the notes app with five faults from lessons 11 to 19, fix each from status and logs, and map the Compose file onto Kubernetes from Zero."
pubDate: "2027-01-04T23:00:00Z"
series: containers-from-zero
series_order: 20
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - kubernetes
  - tutorial
  - lab
draft: true
heroAlt: "A cream paper workbench holds five small broken tokens beside a notes crate, a checklist, and a slate-blue ship's wheel in the upper left, with a closed shipping container in the background, against torn-paper hills and layered blue water."
author: caret
lessonKit:
  id: containers-20
wildness:
  rating: 1
  verified: "Labs for parts 11 to 19 ran on Engine 29.1.3; this checkpoint uses those same commands, 23 Dec 2026"
  claimed: "The Kubernetes mapping names objects taught in Kubernetes from Zero; this lesson does not start a cluster"
verdict: "Fix one fault at a time from ps, logs and compose config, then read the Compose file as a map onto Kubernetes objects."
sources:
  - title: "docker compose ps (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/ps/
  - title: "docker compose logs (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/logs/
  - title: "docker compose config (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/compose/config/
  - title: "Containers from Zero, part 19: upgrade and roll back on one machine"
    url: https://aitamer.news/posts/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/
  - title: "Containers from Zero, part 9: when something fails"
    url: https://aitamer.news/posts/containers-from-zero-09-when-something-fails/
  - title: "Kubernetes from Zero, part 1: what Kubernetes is"
    url: https://aitamer.news/posts/k8s-from-zero-01-what-kubernetes-is/
  - title: "Kubernetes from Zero, part 7: Deployments and ReplicaSets"
    url: https://aitamer.news/posts/k8s-from-zero-07-deployments-and-replicasets/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Kubernetes from Zero, part 9: ConfigMaps and Secrets"
    url: https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/
  - title: "Kubernetes from Zero, part 10: probes and graceful shutdown"
    url: https://aitamer.news/posts/k8s-from-zero-10-probes-and-graceful-shutdown/
  - title: "Kubernetes from Zero, part 11: requests, limits and QoS classes"
    url: https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/
  - title: "Kubernetes from Zero, part 15: DaemonSets, Jobs and CronJobs"
    url: https://aitamer.news/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs/
  - title: "Kubernetes from Zero, part 19: Ingress and Gateway API basics"
    url: https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 19](https://aitamer.news/posts/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/) left a notes app with a proxy, a private database, limits, a non-root web process and a secret. This checkpoint plants five faults from parts 11 to 19, asks you to fix each from status and logs, and then maps the Compose file onto objects [Kubernetes from Zero](https://aitamer.news/posts/k8s-from-zero-01-what-kubernetes-is/) teaches. This lesson does not start a cluster.

## Time and setup

- **Reading:** about 10 minutes.
- **Optional lab:** about 35 minutes.
- **Optional advanced step:** about 5 minutes.

You need the working project from part 19 and a fresh backup. Engine 29.1.3, Compose 2.40.3, 23 December 2026. The five faults below are the ones this checkpoint uses. Plant them one at a time.

## What you will build

A repaired notes app after five faults, and a mapping table from Compose to Kubernetes. The smoke test is: `curl` through the proxy lists the notes, `web` runs as UID 10001, and only the proxy publishes 8080.

## The diagnose loop

[Part 9](https://aitamer.news/posts/containers-from-zero-09-when-something-fails/) already used this loop. `docker compose ps` shows health and published ports. `docker compose logs` shows the crash. `docker compose config` shows the merged file. Change one thing, `up --wait`, smoke-test.

![docker compose ps shows health and published ports. logs show the crash. compose config shows the merged file. Change one setting, up --wait, smoke test. Repeat.](/diagrams/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/diagnose-loop.svg)

## Optional lab: five faults

This lab is optional. The commands are the ones parts 11 to 19 ran on 23 December 2026.

> **Safety: this lab breaks the notes app on purpose, one fault at a time.** Take `docker compose exec -T db pg_dump -U notes notes > backup/checkpoint.sql` first. Fault 3 can OOM-kill `web`. Fault 4 can expose the database on the front network. Do not run `docker system prune`. To undo, restore the part 19 files and `docker compose up -d --wait`.

![Fault 1: runtime image missing libpq5. Fault 2: USER dropped so web runs as root. Fault 3: mem_limit 8m OOM. Fault 4: db joined the front network. Fault 5: latest tag moved, digest still names the good image.](/diagrams/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/five-faults.svg)

**Fault 1, part 11.** Remove `libpq5` from the runtime stage, rebuild, and start. `web` fails to import `psycopg`. Fix: put `libpq5` back, rebuild, `up --wait`.

**Fault 2, part 13.** Remove `USER 10001:10001` and Compose `user:`. `docker compose exec web id` prints `uid=0(root)`. Fix: restore both, recreate `web`.

**Fault 3, part 15.** Set `mem_limit: 8m` on `web`. The container exits 137 and `OOMKilled=true`. Fix: set `64m` again.

**Fault 4, part 17.** Add `front` to `db.networks`. From `proxy`, `getent hosts db` now returns a container address on the front network. Fix: leave `db` only on `back`.

**Fault 5, parts 12 and 19.** Point `web` at a tag you then overwrite with the part 11 build-stage image. The app breaks. The previous digest still names the good image. Fix: pin that digest and `up --wait`.

After each fix:

```bash rail=smoke
docker compose ps
curl http://127.0.0.1:8080/notes.txt
docker compose exec web id
```

## Map Compose to Kubernetes

This table names the Kubernetes object. The linked lessons teach it.

| Compose | Kubernetes | Kubernetes from Zero |
|---|---|---|
| service `web` | Deployment | [part 7](https://aitamer.news/posts/k8s-from-zero-07-deployments-and-replicasets/) |
| published proxy port | Service, Ingress | [part 8](https://aitamer.news/posts/k8s-from-zero-08-services/), [part 19](https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/) |
| `.env` title | ConfigMap | [part 9](https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/) |
| Compose secret | Secret | [part 9](https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/) |
| healthcheck | probes | [part 10](https://aitamer.news/posts/k8s-from-zero-10-probes-and-graceful-shutdown/) |
| `mem_limit`, `cpus` | resources limits | [part 11](https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/) |
| `compose run` backup | Job | [part 15](https://aitamer.news/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs/) |
| named volume | PersistentVolumeClaim | part 13 of that series |

![A Compose service maps to a Deployment. A published port maps to a Service. .env maps to a ConfigMap. A Compose secret maps to a Secret. A health check maps to probes. mem_limit maps to resources.limits. A one-off run maps to a Job.](/diagrams/containers-from-zero-20-checkpoint-lab-break-fix-and-map-to-kubernetes/compose-to-k8s.svg)

Compose still runs this app on one machine. Kubernetes keeps a desired state across machines. The names in the table are the bridge.

## Optional advanced: write the mapping from your own file

Open `docker compose config` and tick each row of the table against a field you actually have. If a row has no field, leave it blank.

## Five-minute check

After the five fixes, `curl /notes.txt` lists the notes, `id` shows 10001, and `docker compose ps` shows 8080 only on `proxy`.

## When it goes wrong

**Two faults at once.** The first crash can hide the second. Fix one, smoke-test, then plant the next.

**The volume is gone.** Restore `backup/checkpoint.sql` into a fresh `db`, as part 11 did.

**You started a cluster.** This checkpoint does not need one. Kubernetes from Zero starts at part 1.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Status | `docker compose ps` | health and ports |
| Logs | `docker compose logs web` | first error line |
| Merged file | `docker compose config` | overrides and secrets paths |
| Smoke test | `curl /notes.txt` through the proxy | notes still there |
| Who web is | `docker compose exec web id` | uid 10001 |
| Backup | `pg_dump` to `backup/checkpoint.sql` | before the faults |

## Recap: the arc

- **Parts 11 and 12:** multi-stage images, tags, digests and a local registry.
- **Parts 13 and 14:** non-root, fewer privileges, SBOM and scan, rebuild rather than patch.
- **Parts 15 and 16:** memory, CPU and PID limits; log rotation and stdout.
- **Parts 17 and 18:** proxy and internal network; overrides, profiles and one-off jobs.
- **Parts 19 and 20:** secrets, upgrade and rollback; five faults; a map onto Kubernetes from Zero.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker® is a registered trademark of Docker, Inc. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the Linux Foundation.*

```rail
id: "smoke"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose ps"
        text: "Check health and which ports are published."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The notes should still list through the proxy."
      - token: "docker compose exec web id"
        text: "web should still run as uid 10001."
```
