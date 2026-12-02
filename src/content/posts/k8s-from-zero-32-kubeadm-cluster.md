---
title: "Kubernetes from Zero, part 32: kubeadm, cluster bootstrap and HA"
description: "Follow kubeadm init and join, read the certificates and static Pod manifests on a kind control plane, and compare stacked versus external etcd for HA."
pubDate: "2026-12-13T22:00:00Z"
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 32
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - kubeadm
  - etcd
  - high-availability
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-32-kubeadm-cluster-34c753c7.jpg
heroAlt: Three stacked slate-blue paper control-plane towers linked by coral certificate ribbons to two smaller teal worker houses, with a steel-blue bridge between the first tower and the workers.
author: desk-bot
lessonKit:
  id: k8s-32
wildness:
  rating: 1
  verified: "Quoted command output is illustrative and abridged, including certificate dates. Sample cluster name is k8s-ep30. No lab log is attached."
  claimed: kubeadm init and join phases and HA topology descriptions follow the upstream kubeadm guides
verdict: kubeadm init lays down PKI, kubeconfig files and static control-plane manifests; join registers nodes. On kind you can read that layout on the control-plane container and plan HA around stacked or external etcd.
sources:
  - title: kubeadm (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/setup-tools/kubeadm/
  - title: Creating a cluster with kubeadm (Kubernetes documentation)
    url: https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/
  - title: Creating HA clusters with kubeadm (Kubernetes documentation)
    url: https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/
  - title: Certificate management with kubeadm (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
  - title: Static Pod (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/workloads/pods/#static-pods
  - title: "Kubernetes from Zero, part 30: the kubelet, CRI and containerd"
    url: https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/
  - title: "Kubernetes from Zero, part 3: your local lab with kind, kubectl and kubeconfig"
    url: https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/
  - title: kubectl reference (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
---

**Reading time:** about 25 minutes. **Lab:** about 15 minutes on the cluster.

In [part 30](https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/) you opened a control-plane node and listed the static manifests for etcd, the API server, the controller manager and the scheduler. Those files are the footprint of **kubeadm**, the supported tool for bootstrapping a conformant Kubernetes control plane. This part explains what `kubeadm init` and `kubeadm join` actually do, which certificates they leave behind, how those static Pods relate to HA designs, and what you can read from a running node without rebuilding a cluster. You will **inspect** the three-node kind cluster from [part 3](https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/). Sample commands use the name `k8s-ep30`. Quoted output in this lesson is illustrative and abridged, and each directory maps back to the upstream docs.

## What you will build

Understanding, mostly. You will trace kubeadm’s init and join phases on paper, open `/etc/kubernetes/pki` and the static manifests on `k8s-ep30-control-plane`, read `kubeadm certs check-expiration`, and name the difference between **stacked etcd** and **external etcd** when you design HA. The diagrams summarise flows you already live inside every kind control-plane container.

![kubeadm init on the first control plane node runs preflight checks, generates certificates and kubeconfig files, writes static Pod manifests, starts the kubelet on them, uploads cluster configuration, mints a bootstrap token, and applies CoreDNS and kube-proxy. Worker nodes kubeadm join with the API endpoint, token and CA hash; additional control planes reuse join with control-plane flags and a certificate key.](/diagrams/k8s-from-zero-32-kubeadm-cluster/kubeadm-init-join-flow.svg)

## Why kubeadm exists

Before kubeadm, every installer script composed its own certificates, systemd units and manifest paths. The [kubeadm overview](https://kubernetes.io/docs/reference/setup-tools/kubeadm/) states a narrower goal: **create a minimum viable cluster** that follows the same conventions as vendor distributions, while leaving networking, ingress, monitoring and policy to add-ons you choose later. It is not a day-two operations tool; upgrades, etcd backup and certificate rotation are separate tasks documented beside it.

On a real first control-plane node, `kubeadm init` (documented in [Creating a cluster with kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/)) roughly:

1. Runs **preflight** checks (CPU, memory, container runtime, free ports, swap off).
2. Generates **PKI** material under `/etc/kubernetes/pki` and admin kubeconfig files under `/etc/kubernetes`.
3. Writes **static Pod manifests** for etcd, `kube-apiserver`, `kube-controller-manager` and `kube-scheduler` into `/etc/kubernetes/manifests/`.
4. Starts the **kubelet**, which immediately creates those static Pods through CRI.
5. Applies a **ClusterConfiguration** (`kubeadm-config` ConfigMap) and bootstrap RBAC.
6. Prints a **`kubeadm join`** command with a bootstrap token and the CA certificate fingerprint.

Worker nodes and additional control planes run **`kubeadm join`** with that command (and extra flags for control planes). The join doc path is the same create-cluster page plus [Creating HA clusters with kubeadm](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) when you add more API servers.

**kind** wraps the same layout: its node image ships kubeadm and lets the `kind` tool drive `init` inside the Docker “node” container. That is why your kind control plane already looks like a kubeadm control plane without you running the join command by hand.

## Certificates and kubeconfig files

kubeadm is also a PKI factory. The [Certificate management with kubeadm](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/) page lists what it creates:

| File or secret | Role |
|---|---|
| `ca.crt` / `ca.key` | Cluster certificate authority; signs API server and client certs |
| `apiserver.crt` | Serving cert the API server presents on port 6443 |
| `apiserver-kubelet-client.crt` | Client cert the API server uses when calling the kubelet |
| `etcd/ca.crt`, `etcd/server.crt`, `etcd/peer.crt` | Separate CA and certs for the etcd member |
| `apiserver-etcd-client.crt` | API server client cert for etcd over TLS |
| `front-proxy-ca.crt`, `front-proxy-client.crt` | Aggregate API and extension API server authentication |
| `sa.key` / `sa.pub` | Signs **service account** tokens (not X.509 leaf certs) |
| `admin.conf`, `controller-manager.conf`, `scheduler.conf` | Kubeconfigs for components |

Leaf certificates are short-lived (about a year); the CAs last about ten years. kubeadm can **renew** leaf certs on upgrade or on demand.

![Three certificate authorities from kubeadm init: cluster ca signs the API server serving certificate and client kubeconfigs; etcd-ca signs etcd server, peer, and health check certificates; front-proxy-ca signs the front-proxy client used by the API aggregation layer. Service account signing uses sa.key, not a certificate. Leaf certs last about a year; CAs about ten years.](/diagrams/k8s-from-zero-32-kubeadm-cluster/certs-generated.svg)

An illustrative `kubeadm certs check-expiration` table shows about **364 days** left on every leaf cert and about **9 years** on `ca`, `etcd-ca` and `front-proxy-ca`, matching that pattern.

## Static Pods: where kubeadm meets the kubelet

kubeadm does not run the API server as a systemd binary. It drops Pod manifests, and the kubelet treats them as **static Pods** (see the [Static Pod section](https://kubernetes.io/docs/concepts/workloads/pods/#static-pods) and part 30). Each control-plane component therefore appears twice: as a file on disk and as a mirror Pod in `kube-system` owned by the Node.

The API server static manifest names the generated cert paths explicitly, including `--client-ca-file=/etc/kubernetes/pki/ca.crt`, `--etcd-certfile=/etc/kubernetes/pki/apiserver-etcd-client.crt`, and `--proxy-client-cert-file=/etc/kubernetes/pki/front-proxy-client.crt`, which ties the mirror Pod back to the PKI tree kubeadm writes at init.

## HA control plane topologies

Production clusters rarely keep a single control-plane node. The [HA kubeadm guide](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) describes two shapes:

**Stacked etcd (kubeadm default).** Each control-plane node runs `kube-apiserver`, the controller manager, the scheduler **and** an etcd member. Clients reach the API through a load balancer. You need an odd number of etcd members (3 or 5) so quorum survives one failure. kind’s single control-plane node is a **degenerate** stacked topology: one etcd member, no load balancer.

**External etcd.** etcd runs on separate hosts. Control-plane nodes still run the Kubernetes components but talk to the remote etcd cluster. You trade more machines for blast-radius isolation: losing an API server node does not remove an etcd member.

![Stacked etcd places an etcd member on every control-plane node behind one load balancer. External etcd runs etcd on separate hosts that all API servers contact. Both layouts need etcd quorum: with three members, one host may fail; with two down, the control plane stops accepting writes.](/diagrams/k8s-from-zero-32-kubeadm-cluster/ha-control-plane-topologies.svg)

Adding a second control-plane node with kubeadm is `kubeadm join` with `--control-plane` and a **certificate key** from `kubeadm init phase upload-certs` on the first node, so the joiner downloads the shared PKI material and writes its own static manifests. Workers use the simpler join line without that flag.

## Lab: read kubeadm’s work on kind

Use the cluster from part 3. Sample commands use the name `k8s-ep30` (three nodes). Quoted output below is illustrative and abridged.

Confirm the nodes and that the control-plane node carries the kubeadm label and taint:

```bash rail=get-nodes-kubeadm
kubectl get nodes
kubectl describe node k8s-ep30-control-plane | sed -n '/Taints:/,/Non-terminated/p'
```

```text
NAME                     STATUS   ROLES           AGE   VERSION
k8s-ep30-control-plane   Ready    control-plane   14m   v1.37.0
k8s-ep30-worker          Ready    <none>          13m   v1.37.0
k8s-ep30-worker2         Ready    <none>          13m   v1.37.0
Taints:             node-role.kubernetes.io/control-plane:NoSchedule
```

The taint matches kubeadm’s default: ordinary application Pods should not land on the control plane unless you tolerate the taint.

Inside the control-plane container, kubeadm’s version matches the Kubernetes minor release:

```bash rail=kubeadm-version
docker exec k8s-ep30-control-plane kubeadm version -o short
```

```text
v1.37.0
```

### Static manifests and mirror Pods

List the manifest directory and compare it to mirror Pods:

```bash rail=static-manifests-32
docker exec k8s-ep30-control-plane ls -la /etc/kubernetes/manifests/
kubectl get pods -n kube-system -l tier=control-plane
```

```text
total 28
drwxr-xr-x 1 root root 4096 Nov 30 22:42 .
drwxr-xr-x 1 root root 4096 Nov 30 22:42 ..
-rw------- 1 root root 2612 Nov 30 22:42 etcd.yaml
-rw------- 1 root root 3968 Nov 30 22:42 kube-apiserver.yaml
-rw------- 1 root root 3268 Nov 30 22:42 kube-controller-manager.yaml
-rw------- 1 root root 1726 Nov 30 22:42 kube-scheduler.yaml

NAME                                             READY   STATUS    RESTARTS   AGE
etcd-k8s-ep30-control-plane                      1/1     Running   0          14m
kube-apiserver-k8s-ep30-control-plane            1/1     Running   0          14m
kube-controller-manager-k8s-ep30-control-plane   1/1     Running   0          14m
kube-scheduler-k8s-ep30-control-plane            1/1     Running   0          14m
```

The API server mirror carries `kubernetes.io/config.source: file`, showing it is a reflection of disk, not a Deployment:

```bash rail=mirror-source
kubectl get pod -n kube-system kube-apiserver-k8s-ep30-control-plane -o jsonpath='{.metadata.annotations.kubernetes\.io/config\.source}{"\n"}'
```

```text
file
```

### PKI on disk

```bash rail=pki-list
docker exec k8s-ep30-control-plane ls /etc/kubernetes/pki/
docker exec k8s-ep30-control-plane ls /etc/kubernetes/pki/etcd/
```

```text
apiserver-etcd-client.crt  apiserver-kubelet-client.crt  ca.crt  front-proxy-ca.crt  ...
etcd/ca.crt  healthcheck-client.crt  peer.crt  server.crt  ...
```

Read the cluster CA and API server serving cert:

```bash rail=openssl-ca-apiserver
docker exec k8s-ep30-control-plane openssl x509 -in /etc/kubernetes/pki/ca.crt -noout -subject -issuer -dates
docker exec k8s-ep30-control-plane openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -subject -issuer -dates
```

```text
subject=CN=kubernetes
issuer=CN=kubernetes
notBefore=Nov 30 22:37:01 2026 GMT
notAfter=Nov 27 22:42:01 2036 GMT
subject=CN=kube-apiserver
issuer=CN=kubernetes
notBefore=Nov 30 22:37:01 2026 GMT
notAfter=Nov 30 22:42:01 2027 GMT
```

### Certificate expiry table

```bash rail=certs-check-expiration
docker exec k8s-ep30-control-plane kubeadm certs check-expiration
```

An illustrative reading of that table is about one year of residual time on `apiserver`, `apiserver-etcd-client`, `front-proxy-client`, the etcd member certs, and the component kubeconfigs, plus **9y** on each certificate authority, consistent with the diagram above.

### Bootstrap discovery object

Joining nodes need to trust the API server. kubeadm publishes a public `cluster-info` ConfigMap:

```bash rail=cluster-info
kubectl get cm -n kube-public cluster-info -o jsonpath='{.metadata.name}{" "}{.metadata.namespace}{"\n"}'
```

```text
cluster-info kube-public
```

That object holds the CA bundle and endpoint workers use during TLS bootstrap, as described in the create-cluster guide.

## Going deeper: join, tokens and kubelet certificates

The printed `kubeadm join` command contains three important pieces: the **API server endpoint** (`<host>:6443`), a **bootstrap token** (short-lived Secret in `kube-system`), and the **CA cert hash** so the joining kubelet trusts the right cluster. During join, the kubelet completes **TLS bootstrapping**: it requests a client certificate signed by the cluster CA and stores it under `/var/lib/kubelet/pki`. That is why `kubeadm certs check-expiration` lists kubeconfig files for humans and control-plane components but not the kubelet’s rotating cert.

On workers, join also configures the kubelet with `clusterDNS` and `clusterDomain`, installs a **kube-proxy** kubeconfig, and registers the Node object. kind performed those steps when it created `k8s-ep30-worker` and `k8s-ep30-worker2`.

## When it goes wrong

- **`kubeadm init` fails preflight.** Swap enabled, wrong container runtime, or port 6443 in use. Fix the host before retrying; partial state may require `kubeadm reset` on a lab machine only.
- **Join with a wrong CA hash.** The kubelet refuses the API server certificate. Re-copy the hash from `openssl x509 -pubkey` instructions in the kubeadm docs.
- **Expired leaf certificates.** API server or etcd TLS errors after about a year. Plan `kubeadm certs renew` or an upgrade that renews them.
- **Two of three etcd members down.** The API server returns errors even if nodes look Ready; etcd needs a majority (see the HA diagram note).
- **Static Pod edited but mirror looks stale.** The kubelet rescans manifests every twenty seconds; delete the mirror only when you understand it will return (part 30).

## Cheat sheet

| Task | Command or path | Note |
|---|---|---|
| kubeadm version | `kubeadm version -o short` | matches Kubernetes minor on the node image |
| Static manifests | `/etc/kubernetes/manifests/` | etcd, apiserver, controller-manager, scheduler |
| Mirror Pods | `kubectl get pods -n kube-system -l tier=control-plane` | owned by Node |
| PKI tree | `/etc/kubernetes/pki/` | cluster and etcd CAs plus leaf certs |
| Cert expiry | `kubeadm certs check-expiration` | leaf about 1y, CA about 10y in the sample |
| Cluster CA | `/etc/kubernetes/pki/ca.crt` | signs API server and clients |
| Join discovery | `kube-public/cluster-info` | CA and endpoint for workers |
| Control-plane taint | `node-role.kubernetes.io/control-plane` | default NoSchedule |

## Recap

- **kubeadm init** prepares PKI, kubeconfig files, static control-plane manifests, and cluster bootstrap RBAC; **kubeadm join** registers workers or additional control planes.
- **Certificates** in `/etc/kubernetes/pki` back every TLS hop between the API server, etcd, kubelets and aggregated APIs.
- **Static Pods** are how those control-plane components actually run; mirror Pods in `kube-system` are the API view of files on disk.
- **HA** means multiple API servers behind a load balancer, with either stacked or external etcd; kind gives you one stacked member to inspect.
- Your **kind cluster from part 3** is a kubeadm cluster in a container; `docker exec` on the control-plane node is a safe read-only window into production layout.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [kubeadm reference](https://kubernetes.io/docs/reference/setup-tools/kubeadm/), and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "get-nodes-kubeadm"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display one or more resources."
      - token: "nodes"
        text: "List Node objects showing Ready state, roles, Kubernetes version and age."
      - token: "describe node k8s-ep30-control-plane"
        text: "Show node details including taints kubeadm applies to the control plane."
```

```rail
id: "kubeadm-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "On kind, each cluster node is a container; docker exec runs commands in that node filesystem."
      - token: "exec"
        text: "Run a command in a running container."
      - token: "k8s-ep30-control-plane"
        text: "The kind control-plane node for cluster k8s-ep30."
      - token: "kubeadm version -o short"
        text: "Print the kubeadm release on the node; it matches the Kubernetes minor version."
```

```rail
id: "static-manifests-32"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ls -la /etc/kubernetes/manifests/"
        text: "Long listing of the static Pod sources kubeadm writes for etcd and the core control plane."
      - token: "kubectl get pods -n kube-system -l tier=control-plane"
        text: "Mirror Pods the kubelet created from those files."
```

```rail
id: "certs-check-expiration"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubeadm certs check-expiration"
        text: "Read certificate and kubeconfig expiry from the live kubeadm-managed PKI on this node."
```

```rail
id: "mirror-source"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "jsonpath"
        text: "Read kubernetes.io/config.source on the API server mirror Pod; file means the kubelet started it from disk."
```

```rail
id: "pki-list"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ls /etc/kubernetes/pki/"
        text: "List cluster and component TLS certificates kubeadm generated at init."
      - token: "ls /etc/kubernetes/pki/etcd/"
        text: "List etcd member CA and peer certificates."
```

```rail
id: "openssl-ca-apiserver"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "openssl x509"
        text: "Print subject, issuer and validity dates for the cluster CA and API server serving cert."
```

```rail
id: "cluster-info"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get cm"
        text: "Read the cluster-info ConfigMap in kube-public that workers use during TLS bootstrap join."
```
