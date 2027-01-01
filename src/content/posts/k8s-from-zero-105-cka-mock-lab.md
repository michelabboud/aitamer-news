---
title: "Kubernetes from Zero, part 105: CKA mock lab"
description: "Original CKA-style cluster and troubleshooting tasks, a two-hour budget, and solutions. Not real exam items."
pubDate: "2027-02-24T22:00:00Z"
series: k8s-from-zero
series_order: 105
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - cka
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-105-cka-mock-lab-bf49ebb4.jpg
heroAlt: "A slate desk with an open drawer of a coral wrench and sand cable sits beside a cream toolbox on torn paper."
author: desk-bot
lessonKit:
  id: k8s-105
wildness:
  rating: 2
  verified: "CKA page and curriculum opened 1 Jan 2027; mock tasks run on kind"
  claimed: "Domain weights and two-hour duration from the Linux Foundation page"
verdict: "Read the node and the control plane before you rewrite YAML. Original practice tasks, checked with kubectl and the kubelet logs."
sources:
  - title: "CKA certification page"
    url: https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/
  - title: "kubeadm upgrade"
    url: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
  - title: "Troubleshoot clusters"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/
  - title: "Persistent Volumes"
    url: https://kubernetes.io/docs/concepts/storage/persistent-volumes/
  - title: "Gateway API"
    url: https://kubernetes.io/docs/concepts/services-networking/gateway/
  - title: "RBAC"
    url: https://kubernetes.io/docs/reference/access-authn-authz/rbac/
  - title: "Kubernetes from Zero, part 104: CKAD mock lab"
    url: https://aitamer.news/posts/k8s-from-zero-104-ckad-mock-lab/
---

Part 104 practised application tasks. The CKA page asks for cluster work: storage, troubleshooting, scheduling, installation, and networking. The Linux Foundation [CKA page](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/), opened on 1 January 2027, describes a two-hour performance exam on Kubernetes **v1.37**. The live CNCF curriculum PDF lists the same five domains and weights.

**All tasks below are 100% original practice exercises written for aitamer.news. They are not real CNCF or Linux Foundation exam questions, and they are not taken from any exam simulator.**

These tasks ran on a two-node kind v0.33.0 cluster with Kubernetes v1.37.0. Replace sample node names with names from `kubectl get nodes`. The public curriculum also lists Helm, Kustomize, Ingress, and highly available control planes.

## What you will learn

1. The public CKA domain weights and a troubleshooting order.
2. Fifteen original cluster tasks, including broken objects to repair.
3. Solutions that start with `kubectl get` and node or component status.
4. A checklist for drains, upgrades, and DNS.

![Public CKA domains: storage 10%, troubleshooting 30%, workloads 15%, cluster architecture 25%, networking 20%.](/diagrams/k8s-from-zero-105-cka-mock-lab/domain-map.svg)

## Domain map

The public CKA page lists:

- Storage, 10%
- Troubleshooting, 30%
- Workloads and Scheduling, 15%
- Cluster Architecture, Installation and Configuration, 25%
- Services and Networking, 20%

Troubleshooting is the largest slice. When a task says an app is down, start with the Pod, then the node, then the control plane.

![Troubleshooting order: Pod events, node Ready, kubelet, then control plane static Pods.](/diagrams/k8s-from-zero-105-cka-mock-lab/troubleshooting-flow.svg)

```shell
kubectl get nodes
kubectl get pods -A
kubectl get events -A --sort-by=.lastTimestamp
```

## Time budget and safety

Fifteen tasks in 120 minutes is eight minutes each. Cluster tasks can drain a node. On a shared practice cluster, drain only the node the task names.

```shell
kubectl cordon node-1
kubectl drain node-1 --ignore-daemonsets --delete-emptydir-data
kubectl uncordon node-1
```

On the kind lab cluster those commands succeeded against the worker node after the name was substituted.

A drain evicts Pods. DaemonSets stay if you pass `--ignore-daemonsets`. EmptyDir data is deleted if you pass `--delete-emptydir-data`.

![Checklist: context, node, backup of the file you edit, then verify.](/diagrams/k8s-from-zero-105-cka-mock-lab/checklist.svg)

## Fifteen original tasks

Use a kubeadm-style practice cluster you administer. Namespace `cka-lab` unless a task says otherwise.

```shell
kubectl create namespace cka-lab
kubectl config set-context --current --namespace=cka-lab
```

### Task 1. StorageClass and PVC

Create StorageClass `fast` with provisioner `kubernetes.io/no-provisioner` and `volumeBindingMode: WaitForFirstConsumer`. Create PVC `disk` for `1Gi` `ReadWriteOnce` using that class.

### Task 2. PV reclaim

Create a hostPath PersistentVolume `pv-logs` of `1Gi` with reclaim policy `Retain`. Bind it to PVC `logs` in `cka-lab`.

### Task 3. Node not Ready

A worker is `NotReady`. Find whether the kubelet is running. Restart it if it is stopped. Record the node name. Substitute a real node name for `node-1`.

```shell
kubectl describe node node-1
```

On the node, a typical check is `systemctl status kubelet`.

### Task 4. CrashLoopBackOff

Deployment `api` in `cka-lab` has a Pod in CrashLoopBackOff. Read the logs, including the previous container, and fix the command so the Pod stays Running.

```shell
kubectl logs deploy/api --previous
kubectl describe pod -l app=api
```

### Task 5. Missing Service endpoints

Service `api` has no endpoints. Fix the selector or the Pod labels so endpoints appear.

```shell
kubectl get endpoints api
kubectl get pods --show-labels
```

### Task 6. DNS

From a temporary Pod, resolve `kubernetes.default`. If it fails, check CoreDNS Pods in `kube-system`.

```shell
kubectl run dns-test --image=busybox:1.36 --restart=Never -- nslookup kubernetes.default
kubectl -n kube-system get pods -l k8s-app=kube-dns
```

### Task 7. Resource usage

Write node CPU and memory usage to `/tmp/top-nodes.txt`.

```shell
kubectl top nodes > /tmp/top-nodes.txt
```

`kubectl top` needs Metrics Server. A default kind cluster returns `Metrics API not available`.

### Task 8. Rolling rollback

Deployment `web` was updated to a bad image. Roll it back to the previous revision.

```shell
kubectl rollout undo deployment/web
kubectl rollout status deployment/web
```

### Task 9. HPA

Create HorizontalPodAutoscaler `web` for Deployment `web`, min 2, max 5, target CPU 70%.

```shell
kubectl autoscale deployment web --min=2 --max=5 --cpu-percent=70
```

### Task 10. Node affinity

Schedule Pod `gpu-sim` onto a node labelled `disk=ssd` using required node affinity.

### Task 11. RBAC for a user

Create ClusterRole `node-reader` that can `get` and `list` nodes. Bind it to user `jane` with ClusterRoleBinding `jane-nodes`.

```shell
kubectl create clusterrole node-reader --verb=get,list --resource=nodes
kubectl create clusterrolebinding jane-nodes --clusterrole=node-reader --user=jane
```

### Task 12. etcd backup note

On a kubeadm control plane, write the etcd snapshot command you would run, using the cert paths from `/etc/kubernetes/manifests/etcd.yaml`. Save the command in `/tmp/etcd-backup.sh`. Copy the cert paths from that manifest.

### Task 13. kubeadm upgrade plan

Run the upgrade plan command and record the target version the cluster can move to. Do not apply an upgrade unless the task cluster is yours.

```shell
kubeadm upgrade plan
```

kind nodes are kubeadm clusters. The plan command still needs a healthy cluster and a pause image the node can pull.

### Task 14. Gateway API

Install the Gateway API CRDs first. A default kind cluster has no `gatewayclass` resource. Then create Gateway `lab-gw` using an existing GatewayClass, listener HTTP port 80. Create HTTPRoute `lab-route` that sends path `/` to Service `web`.

```shell
kubectl get gatewayclass
kubectl get gateway,httproute
```

### Task 15. NetworkPolicy default deny

In `cka-lab`, create NetworkPolicy `default-deny` that selects all Pods and denies ingress. Then create `allow-web` that allows ingress to Pods labelled `app=web` on TCP 80.

## Solutions

These solutions ran on kind unless a note says otherwise.

**Task 1.** StorageClass with `provisioner: kubernetes.io/no-provisioner` and `volumeBindingMode: WaitForFirstConsumer`. PVC `storageClassName: fast`.

**Task 2.** PV `persistentVolumeReclaimPolicy: Retain`, `hostPath.path` set, capacity `1Gi`. PVC `volumeName: pv-logs` if you want a static bind.

**Task 3.** `kubectl describe node` shows kubelet stopped or the node unreachable. Start kubelet, then wait for Ready.

**Task 4.** Logs show the bad command. Edit the Deployment command so the process stays in the foreground.

**Task 5.** Align `spec.selector` with Pod labels. Endpoints fill when a Ready Pod matches.

**Task 6.** If CoreDNS Pods are not Running, read their logs and the CoreDNS ConfigMap. Restore a broken Corefile from a backup if you made one.

**Task 7.** Metrics Server must be installed. The redirect writes the file.

**Task 8.** `kubectl rollout undo` restores the previous ReplicaSet.

**Task 9.** The autoscale command creates the HPA. The Deployment needs CPU requests.

**Task 10.** `requiredDuringSchedulingIgnoredDuringExecution` with `disk In ssd`.

**Task 11.** The two create commands. Check with `kubectl auth can-i list nodes --as=jane`.

**Task 12.** Read etcd.yaml for `--cert-file`, `--key-file`, `--trusted-ca-file`, and `--listen-client-urls`. Use those values with `etcdctl snapshot save`.

**Task 13.** `kubeadm upgrade plan` lists versions. Applying an upgrade is a separate, disruptive step.

**Task 14.** Install Gateway API CRDs and a controller first. Gateway needs a GatewayClass that exists. HTTPRoute `parentRefs` names the Gateway. `backendRefs` names Service `web`.

**Task 15.** Empty `podSelector` selects all Pods. `policyTypes: [Ingress]` with no ingress rules denies ingress. The second policy allows port 80 to `app=web`.

Verify:

```shell
kubectl get pv,pvc,sc
kubectl get deploy,hpa,gateway,httproute,netpol
kubectl auth can-i list nodes --as=jane
```

## When practice goes wrong

- **Drain hangs.** A PodDisruptionBudget blocks eviction. Read the PDB before you force delete.
- **Upgrade plan fails.** kubeadm or kubelet versions do not match the docs for that cluster.
- **Gateway stays Pending.** No controller watches that GatewayClass.
- **top returns metrics not available.** Metrics Server is missing.

## Recap

- These tasks are original practice. They are not exam items.
- The public CKA page lists troubleshooting at 30%, a two-hour limit, and Kubernetes v1.37 as of 1 January 2027.
- Start with nodes, Pods, and events. Then edit the object that is actually broken.
- Drain and upgrade only on a cluster you are allowed to change.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "cka-nodes"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get nodes"
        text: "List nodes and whether each one is Ready."
      - token: "kubectl get events -A --sort-by=.lastTimestamp"
        text: "List recent events across namespaces, oldest first in this sort."
  - kind: "link"
    label: "CKA certification page"
    href: "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/"
```
