---
title: "Kubernetes from Zero, part 38: Under the Hood checkpoint lab 3"
description: "A timed lab on your kind cluster: etcd health, scheduler leader, owner references, a PDB-aware drain dry-run, and control-plane static Pods."
pubDate: "2026-12-19T22:00:00Z"
series: k8s-from-zero
series_order: 38
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - lab
  - checkpoint
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-38-checkpoint-lab-3-b8c7d6e5.jpg
heroAlt: "A slate-blue cut-paper engine room with five brass gauges for etcd, scheduler, ownership, drain and static Pods, each with a coral needle, and a sand-coloured timing wheel."
author: desk-bot
lessonKit:
  id: k8s-38
wildness:
  rating: 1
  verified: "All five stations and the grading script on kind v0.33.0 (v1.37.0, kubectl v1.37.2), 30 Nov 2026"
  claimed: "CKA-style format notes come from the Linux Foundation CKA page; tasks mirror parts 27-37"
verdict: "Five quick checks prove you can read control-plane health, scheduler leadership, ownership, voluntary disruption, and static manifests on a live cluster."
sources:
  - title: "Operating etcd clusters for Kubernetes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
  - title: "Kubernetes Scheduler (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/
  - title: "Owners and Dependents (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/
  - title: "Safely Drain a Node (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
  - title: "Create static Pods (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/
  - title: "Certified Kubernetes Administrator (CKA) (Linux Foundation Training)"
    url: https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/
  - title: "Kubernetes from Zero, part 37: scaling down the cluster, drains and node removal"
    url: https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

You have walked through etcd, the scheduler, controllers, the node stack and voluntary scale-down in the Under the Hood arc. This checkpoint is a **25-minute lab** with five stations and a grading script. It borrows the spirit of the [CKA](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/) performance exam without using its confidential tasks: work only from the cluster and the official docs. You need the two-worker kind cluster from [part 37](https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/) (`k8s-ep37` or your own) and the `k8s-from-zero` namespace with the `web` Deployment. We tested with kind v0.33.0 (node image v1.37.0) and kubectl v1.37.2.

## What you will build

Nothing new to deploy. You answer five prompts, run `check-lab3.sh`, and print five PASS lines. Budget about five minutes per station.

![Five stations in a loop: API /readyz for etcd, scheduler Lease holder, Pod ownerReferences, drain --dry-run=server with PDB, and static Pod manifests on the control-plane node.](/diagrams/k8s-from-zero-38-checkpoint-lab-3/lab3-stations.svg)

![Four manifest files on disk and the kubelet creating mirror Pods in kube-system.](/diagrams/k8s-from-zero-38-checkpoint-lab-3/static-pods-on-disk.svg)

![The check-lab3.sh script printing five PASS lines and Score 5 of 5.](/diagrams/k8s-from-zero-38-checkpoint-lab-3/check-lab3-scoring.svg)

## Tasks

| # | Station | What to produce |
|---|---|---|
| 1 | etcd alive | `kubectl get --raw /readyz?verbose` must list `etcd ok` and `etcd-readiness ok` |
| 2 | Scheduler leader | `kubectl -n kube-system get lease kube-scheduler` shows `holderIdentity` on the control-plane node |
| 3 | Ownership | Any `web` Pod lists a `ReplicaSet` owner with `controller: true` |
| 4 | Drain (dry-run) | `kubectl drain <worker> --dry-run=server --ignore-daemonsets` completes or shows PDB errors you can explain |
| 5 | Static Pods | `docker exec <cp-node> ls /etc/kubernetes/manifests` lists `etcd.yaml`, `kube-apiserver.yaml`, `kube-controller-manager.yaml`, `kube-scheduler.yaml` |

## Station notes (abbreviated)

**1. etcd.** The API aggregates health. Our run began with `[+]ping ok` through `[+]etcd-readiness ok`. That does not replace member quorum drills from part 27; it confirms the API can reach etcd on this single-node control plane.

**2. Scheduler.** Leader election uses a Lease in `kube-system`. Our lease named `k8s-ep37-control-plane` as holder with `leaseDurationSeconds: 15`.

**3. Ownership.** From part 29: `kubectl get pod -n k8s-from-zero -l app=web -o jsonpath='{.items[0].metadata.ownerReferences[0].kind}'` printed `ReplicaSet`.

**4. Drain.** Use `--dry-run=server` on a worker that still runs `web` Pods. If you left the `web-pdb` from part 37 with `minAvailable: 4`, expect the PDB violation error from the Eviction API.

**5. Static Pods.** On kind, control-plane components are manifest files on disk. Four YAML files in `/etc/kubernetes/manifests` match what part 2 sketched.

## Grade yourself

```bash rail=check-lab3
#!/bin/sh
NS=k8s-from-zero
CP=k8s-ep37-control-plane
WORKER=k8s-ep37-worker
pass=0
kubectl get --raw /readyz?verbose 2>/dev/null | grep -q 'etcd ok' && kubectl get --raw /readyz?verbose | grep -q 'etcd-readiness ok' && { echo "PASS station 1 etcd"; pass=$((pass+1)); } || echo "FAIL station 1"
kubectl -n kube-system get lease kube-scheduler -o jsonpath='{.spec.holderIdentity}' 2>/dev/null | grep -q . && { echo "PASS station 2 scheduler lease"; pass=$((pass+1)); } || echo "FAIL station 2"
kubectl get pod -n "$NS" -l app=web -o jsonpath='{.items[0].metadata.ownerReferences[0].controller}' 2>/dev/null | grep -q true && { echo "PASS station 3 owner"; pass=$((pass+1)); } || echo "FAIL station 3"
kubectl drain "$WORKER" --ignore-daemonsets --dry-run=server 2>&1 | grep -qE 'drained|violate|evicting' && { echo "PASS station 4 drain dry-run"; pass=$((pass+1)); } || echo "FAIL station 4"
docker exec "$CP" ls /etc/kubernetes/manifests 2>/dev/null | grep -q etcd.yaml && docker exec "$CP" ls /etc/kubernetes/manifests | grep -q kube-scheduler.yaml && { echo "PASS station 5 static manifests"; pass=$((pass+1)); } || echo "FAIL station 5"
echo "Score: $pass / 5"
```

Our run scored **5 / 5** after part 37's cluster state.

## When it goes wrong

- **`docker exec` fails.** Use the control-plane node name from `kubectl get nodes`; on kind it matches the container name.
- **Station 4 always fails.** Delete the tight PDB from part 37 or scale the Deployment below `minAvailable`.
- **Lease empty.** Wait for the scheduler Pod to be Running in `kube-system`.

## Cheat sheet

| Station | Command |
|---|---|
| 1 | `kubectl get --raw /readyz?verbose` |
| 2 | `kubectl -n kube-system get lease kube-scheduler` |
| 3 | `kubectl get pod -n k8s-from-zero -l app=web -o jsonpath='{.items[0].metadata.ownerReferences}'` |
| 4 | `kubectl drain <worker> --dry-run=server --ignore-daemonsets` |
| 5 | `docker exec <cp> ls /etc/kubernetes/manifests` |

## Recap

- Under the Hood ends with evidence: API health, scheduler leadership, ownership, voluntary disruption, and how kubeadm and kind run the control plane.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*
