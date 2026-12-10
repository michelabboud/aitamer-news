---
title: "Kubernetes from Zero, part 34: backup and DR with Velero"
description: Decide what to back up (etcd, API resources, volumes), follow Velero backup and restore flows, and practise etcd snapshots on kind.
pubDate: "2026-12-15T22:00:00Z"
specimen: 1687
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 34
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - backup
  - velero
  - disaster-recovery
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-34-backup-and-dr-velero-aa2a4b78.jpg
heroAlt: Layered sand-coloured paper filing drawers with a teal vault door and a coral ribbon reaching toward a muted slate-blue cloud shape.
author: desk-bot
lessonKit:
  id: k8s-34
wildness:
  rating: 1
  verified: "Illustrative, abridged etcd and kubectl output. Velero is not installed. No lab log."
  claimed: Velero workflow and etcd snapshot steps follow upstream documentation
verdict: Back up etcd, API intent, and volume data; use Velero for namespaced restore; measure RPO and RTO with restore drills.
sources:
  - title: Velero documentation
    url: https://velero.io/docs/
  - title: Operating etcd clusters for Kubernetes (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
  - title: Snapshotting a running etcd cluster (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/#snapshotting-a-running-etcd-cluster
  - title: "Kubernetes from Zero, part 27: etcd deep dive"
    url: https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/
  - title: "Kubernetes from Zero, part 33: cluster upgrades"
    url: https://aitamer.news/posts/k8s-from-zero-33-cluster-upgrades/
  - title: kubectl reference (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
---

**Reading time:** about 25 minutes. **Lab:** about 15 minutes on the cluster.

In [part 33](https://aitamer.news/posts/k8s-from-zero-33-cluster-upgrades/) you planned control-plane and kubelet upgrades and tied them to etcd backups before `kubeadm upgrade apply`. [Part 27](https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/) already opened etcd: Raft, quorum, and a real snapshot restore on kind. This part pulls the lenses together for **disaster recovery**: what to back up, how **Velero** packages cluster objects and volume data, and how **RPO** and **RTO** turn backup schedules into contracts you can test. The sample commands take an etcd snapshot on kind cluster `k8s-ep30`, export a namespace-scoped manifest set with `kubectl`, and follow Velero’s workflow from the upstream docs. This lesson does not install Velero: the controller, node agent, and object storage credentials are too heavy for a shared lab. Quoted output is illustrative and abridged.

## What you will build

A backup map you could paste into a runbook: three scopes (etcd, API objects, volumes), when each tool fits, and a restore drill checklist. In the lab you will save an etcd snapshot from the control-plane etcd Pod, list namespaced resources in `k8s-from-zero`, and dry-run a partial export with `kubectl`.

![Three stacked layers: etcd at the bottom, API resources in the middle, PersistentVolume files on top, each with a different tool.](/diagrams/k8s-from-zero-34-backup-and-dr-velero/backup-scope-layers.svg)

## Three scopes: etcd, API resources, volumes

Kubernetes clusters fail in different ways, and each failure class needs a different artifact.

**etcd** holds the authoritative state the API server serves: every object, every `resourceVersion`, RBAC bindings, admission webhooks, and lease records. A consistent [etcd snapshot](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/#snapshotting-a-running-etcd-cluster) captured while etcd is healthy is the fastest way to put the **whole** cluster back to a point in time. It is also what you want immediately before a control-plane upgrade. Part 27 walked through `etcdctl snapshot save` and restore with `etcdutl`. That path does not replace application thinking: restoring etcd on a live cluster is a control-plane surgery, not a “undelete one Deployment” button.

**API resources** are the YAML-shaped intent: Deployments, Services, Ingresses, ConfigMaps, Secrets, CRD instances, and namespaces. Tools like **[Velero](https://velero.io/docs/)** walk the API, serialise matching objects, optionally run hooks, and store tarballs in object storage. The same intent often lives in Git when you use GitOps; Velero still matters for cluster-scoped objects, namespaces you forgot to commit, and Secrets that never entered the repo. `kubectl get --all-namespaces -o yaml` is a blunt export; Velero adds filters, schedules, and restore mapping.

**Volume data** is whatever your Pods wrote through a **PersistentVolume**: database files, uploaded blobs, Prometheus TSDB blocks. The PVC and PV objects are in etcd; the bytes on disk are not. You need **VolumeSnapshot** objects (when the CSI driver supports them), or Velero’s **file system backup** (Kopia) or **CSI snapshot** integrations, or vendor backup of the underlying disk. Restoring only a Deployment manifest with a bound PVC recreates an **empty** disk.

![Velero Backup custom resources write tarballs to object storage; Restore custom resources read them back into a target cluster.](/diagrams/k8s-from-zero-34-backup-and-dr-velero/velero-backup-restore-flow.svg)

## RPO and RTO

**Recovery point objective (RPO)** is how much data you are willing to lose, measured as time (or transactions) since the last good backup. Hourly etcd snapshots on the control plane cap RPO for **cluster state** at one hour; a nightly Velero backup of one namespace caps RPO for **that namespace’s API view** at a day unless you schedule more often.

**Recovery time objective (RTO)** is how long the business can wait until the service is healthy again after a disaster. RTO includes finding the backup, standing up a cluster (or namespace), running restore, waiting for Pods, and re-pointing DNS or load balancers.

![A timeline with last backup, failure, and service restored, with RPO as the gap before failure and RTO as the gap after failure.](/diagrams/k8s-from-zero-34-backup-and-dr-velero/rpo-rto-chart.svg)

Schedules are contracts: if marketing promises “at most one hour of lost orders”, your database backup and snapshot frequency must match that RPO, and your restore drill must complete within the RTO you promised.

## Velero in brief

Velero is a CNCF-style backup tool for Kubernetes (see the [Velero documentation](https://velero.io/docs/)). You install:

- A **Velero server** Deployment in a `velero` namespace.
- A **node agent** (it replaced the old restic DaemonSet) on each node when you back up volume filesystems.
- A **BackupStorageLocation** pointing at S3-compatible storage (or another supported provider).

An administrator creates a **`Backup`** custom resource (or runs `velero backup create`). The controller lists API objects, optionally executes **hooks** (freeze a database, flush buffers), snapshots selected volumes, and writes a tarball. **`Restore`** reads that tarball into the same cluster or a DR cluster. `velero schedule create` turns the same spec into cron-like backups.

Velero complements etcd: etcd is one binary snapshot of everything; Velero lets you restore **one namespace** or **one label set** without rolling the control plane. Production teams often keep **both**: etcd snapshots for control-plane disaster, Velero for application namespaces and volume files.

## etcd snapshot on k8s-ep30

On kubeadm and kind control planes, etcd runs as a static Pod. From the node you can exec into that container and call `etcdctl` with the certificates under `/etc/kubernetes/pki/etcd`, as in [part 27](https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/).

```bash rail=etcd-snapshot-34
docker exec k8s-ep30-control-plane sh -c '
  ID=$(crictl ps -q --name etcd | head -1)
  crictl exec "$ID" etcdctl \
    --endpoints=https://127.0.0.1:2379 \
    --cacert=/etc/kubernetes/pki/etcd/ca.crt \
    --cert=/etc/kubernetes/pki/etcd/server.crt \
    --key=/etc/kubernetes/pki/etcd/server.key \
    snapshot save /tmp/k8s-ep30-snap.db
'
```

```text
{"level":"info","ts":"2026-12-01T00:12:21.915546Z","caller":"snapshot/v3_snapshot.go:83","msg":"created temporary db file","path":"/tmp/k8s-ep30-snap.db.part"}
...
{"level":"info","ts":"2026-12-01T00:12:21.956729Z","caller":"snapshot/v3_snapshot.go:121","msg":"saved","path":"/tmp/k8s-ep30-snap.db"}
Snapshot saved at /tmp/k8s-ep30-snap.db
Server version 3.7.0
```

An illustrative size for this snapshot is about **3.0 MB**. A real file depends on the database. Store it off the node: copy it out of the etcd container first, encrypt at rest, and test restore in a lab before you rely on it. Secrets in etcd are stored encoded; anyone with the snapshot file can read them, which is why the [Kubernetes etcd page](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) recommends encryption at rest and treating snapshots like crown jewels.

You can confirm a namespace key still exists under the `registry` prefix:

```bash rail=etcd-get-namespace
docker exec k8s-ep30-control-plane sh -c '
  ID=$(crictl ps -q --name etcd | head -1)
  crictl exec "$ID" etcdctl \
    --endpoints=https://127.0.0.1:2379 \
    --cacert=/etc/kubernetes/pki/etcd/ca.crt \
    --cert=/etc/kubernetes/pki/etcd/server.crt \
    --key=/etc/kubernetes/pki/etcd/server.key \
    get /registry/namespaces/k8s-from-zero --print-value-only | head -c 40 | od -c | head -n 2
'
```

```text
0000000   k   8   s  \0  \n 017  \n 002   v   1 022  \t   N   a   m   e
0000020   s   p   a   c   e 022 222 002  \n 367 001  \n  \r   k   8   s
```

## API export without Velero

When Velero is not installed, you can still practise the **intent** layer with `kubectl`. List what is in the teaching namespace:

```bash rail=kubectl-get-all-34
kubectl get all -n k8s-from-zero
```

```text
NAME                            READY   STATUS             RESTARTS      AGE
pod/duo                         2/2     Running            2 (19m ago)   81m
pod/ssa-flag-868f6b878c-lqkjc   0/1     ImagePullBackOff   0             51m
...

NAME                       READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/ssa-flag   0/3     3            0           76m
```

Export everything namespaced into one file for offline review (not a substitute for Velero hooks or volume data):

```bash rail=kubectl-export-ns
kubectl get all,cm,secret,ingress,pvc -n k8s-from-zero -o yaml > /tmp/k8s-from-zero-export.yaml
wc -l /tmp/k8s-from-zero-export.yaml
```

An illustrative line count for this export is **765**. A real namespace prints whatever it holds. Restore practice: apply into a **new** namespace on a throwaway cluster, fix immutable fields, and delete what you do not need. Never blind-apply a full export onto a live production namespace; object names and `resourceVersion` collisions cause pain.

## Restore drill (what Velero would automate)

A restore drill answers three questions before an incident:

1. **Do we have a recent artifact?** Check backup age against RPO (etcd file timestamp or `velero backup get`).
2. **Does restore finish within RTO?** Time the steps end to end in a staging cluster.
3. **Does the app actually work?** Run smoke tests on data, not only `kubectl get pods`.

With Velero, a minimal drill looks like: create a labeled test Deployment, run `velero backup create drill --include-namespaces apps`, delete the namespace, then `velero restore create --from-backup drill` and verify Pods and PVC contents. This lesson documents that flow. Velero is not installed in the sample, so the drill stays on the page.

## kind versus production

| Action | Safe on shared kind `k8s-ep30`? | Production |
|---|---|---|
| etcd snapshot to `/tmp` on control plane | Yes, read-only | Yes, on schedule, copy off node |
| `kubectl` export of one namespace | Yes | Yes, plus Velero for volume data |
| Install Velero with real object store | **No** on shared lab | Yes, with IAM-scoped credentials |
| Restore etcd into live control plane | **No** on shared lab | Only in a controlled DR procedure |
| Quarterly restore drill | Use personal kind cluster | Required for serious RPO/RTO claims |

## When it goes wrong

- **Only Git, no volumes.** Manifests return; database files do not.
- **Only etcd snapshot, no volume backup.** Cluster objects return; PVC contents may be empty or stale.
- **Stale Secrets after restore.** Tokens and certificates may be invalid; rotate what your IdP issues.
- **Velero restore into wrong namespace mapping.** Use `namespaceMapping` in the Restore spec.
- **Untested snapshot.** Corrupt or permission-denied files surface during an outage, not during backup.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| etcd snapshot | `crictl exec` into etcd Pod, `etcdctl snapshot save` | certificates under `/etc/kubernetes/pki/etcd` |
| List namespace workloads | `kubectl get all -n NS` | intent layer |
| Export namespace YAML | `kubectl get all,cm,secret,ingress,pvc -n NS -o yaml` | no volume bytes |
| Velero backup | `velero backup create NAME` | needs Velero installed |
| Velero restore | `velero restore create --from-backup NAME` | drill in staging |
| Check backup age | file `mtime` or `velero backup get` | compare to RPO |

## Recap

- Back up **three scopes**: etcd for cluster state, API resources for intent, volumes for application data.
- **Velero** packages API objects and optional volume snapshots into object storage with Backup and Restore custom resources.
- **RPO** and **RTO** turn schedules into promises; measure them with restore drills.
- The sample commands snapshot etcd and export YAML on cluster name **k8s-ep30**. Install Velero on your own cluster to practise a full restore.
- Keep **etcd snapshots** before control-plane upgrades (part 33) and **namespace backups** for application recovery.

*Command explanations and quoted passages in this lesson come from or adapt the [Velero documentation](https://velero.io/docs/), licensed under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0); the [Kubernetes etcd administration guide](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/); the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/); and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. Velero is a registered trademark of the Linux Foundation; aitamer.news is not affiliated with or endorsed by the CNCF, the Linux Foundation or Velero.*

```rail
id: "etcd-snapshot-34"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "crictl exec"
        text: "Run etcdctl inside the static etcd container on the kind control-plane node."
      - token: "snapshot save"
        text: "Write a point-in-time etcd database file; copy it off the node for safe storage."
```

```rail
id: "kubectl-export-ns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get"
        text: "Read the named API objects."
      - token: "-n k8s-from-zero"
        text: "Limit export to the teaching namespace in the sample commands."
      - token: "-o yaml"
        text: "Serialize matching API objects for offline review or partial re-apply."
```

```rail
id: "etcd-get-namespace"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd client, run inside the static etcd container."
      - token: "get /registry/namespaces/k8s-from-zero"
        text: "Read the namespace key under the registry prefix. An illustrative dump shows the key is present."
```

```rail
id: "kubectl-get-all-34"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get all"
        text: "List common namespaced workload types in k8s-from-zero before a YAML export."
```
