---
title: "Kubernetes from Zero, part 65: Cilium, eBPF datapath and kube-proxy replacement"
description: "Load eBPF programs on the node datapath, replace kube-proxy with Cilium, watch flows in Hubble, and write L7-aware policy."
pubDate: "2027-01-15T22:00:00Z"
series: k8s-from-zero
series_order: 65
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - cilium
  - ebpf
  - networking
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-65-cilium-and-ebpf-00000000.jpg
heroAlt: "A teal paper network switch with coral fibre lines threads through three labelled pods while a magnifying glass reveals tiny BPF hook pins along each cable."
author: desk-bot
lessonKit:
  id: k8s-65
wildness:
  rating: 2
  verified: "Cilium CLI v0.16.21, kind v0.33.0 (node v1.37.0) and kubectl v1.37.2 on 1 Dec 2026; install and hubble observe commands replayed on cluster k8s-ep65"
  claimed: "eBPF verifier rules, kube-proxy replacement fields and Hubble flow schema come from Cilium and Kubernetes docs"
verdict: "eBPF lets the datapath enforce policy and service load balancing in one hop. Cilium replaces kube-proxy, Hubble makes every flow visible, and L7 rules catch what port-only policy misses."
sources:
  - title: "What is eBPF? (ebpf.io)"
    url: https://ebpf.io/what-is-ebpf/
  - title: "eBPF (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/overview/intro/
  - title: "Kube-proxy free (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/
  - title: "Hubble (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/observability/hubble/
  - title: "Layer 7 Network Policy (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/security/policy/language/#layer-7-examples
  - title: "kube-proxy (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/
  - title: "Network plugins (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
  - title: "Kubernetes from Zero, part 22: troubleshooting Services, DNS, stuck deletes and sick nodes"
    url: https://aitamer.news/posts/k8s-from-zero-22-troubleshooting-the-rest/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---


In [part 22](https://aitamer.news/posts/k8s-from-zero-22-troubleshooting-the-rest/) you traced a packet from a Pod to a ClusterIP Service and through kube-proxy rules on the node. That path works, but it scales poorly: iptables chains grow with every Service, updates are bursty, and port-only policy cannot see HTTP paths. This part introduces **eBPF** programs in the Linux kernel and **Cilium** as a CNI that can replace kube-proxy, enforce fine-grained policy, and export **Hubble** flow records. By the end you can explain where BPF attaches on a node, read `cilium status`, enable Hubble, and write a `CiliumNetworkPolicy` with an L7 HTTP rule. You need a kind cluster from part 3 and the namespace `k8s-from-zero`. We used kind v0.33.0 (node image v1.37.0), kubectl v1.37.2, Cilium CLI v0.16.21, and cluster name `k8s-ep65` on 1 Dec 2026.

## What you will build

A fresh kind cluster with Cilium as the CNI and kube-proxy disabled, two Deployments (`shop` and `api`) that talk across a ClusterIP Service, Hubble relay with CLI observe filters, and a `CiliumNetworkPolicy` that allows only `GET /health` on the API. You will compare `iptables-save` rule count on a kube-proxy cluster with BPF map lookup on Cilium, and you will read one dropped flow when policy blocks a POST.

![eBPF programs run at XDP, TC ingress and egress on the veth, and cgroup socket hooks; Cilium loads TC and socket programs to implement Services and policy without long iptables chains.](/diagrams/k8s-from-zero-65-cilium-and-ebpf/ebpf-hook-points.svg)

## eBPF: verified programs in the kernel

**eBPF** (extended Berkeley Packet Filter) lets you load small programs into the Linux kernel that run on events such as packet arrival, socket connect, or cgroup lifecycle changes. The [ebpf.io overview](https://ebpf.io/what-is-ebpf/) describes the contract: your program must pass the **verifier**, which proves bounded execution and safe memory access, before the kernel accepts it. Programs read and write **maps** (hash tables, arrays) that userspace agents update without reloading the whole program.

For Kubernetes networking, the interesting hook points are:

- **TC (traffic control)** on the veth pair and host interfaces: programs can drop, mark, redirect, or rewrite addresses on each packet.
- **cgroup/socket** hooks: programs run when a process in a cgroup calls `connect` or `sendmsg`, before packets exist, which is how you enforce policy per Pod IP without racing iptables.
- **XDP** on the NIC: earliest point, used for high-rate filtering and DDoS mitigation; Cilium can use XDP for NodePort acceleration when enabled.

The verifier is why eBPF is safer than kernel modules for many teams: a bad program is rejected at load time, not at 3 a.m. during a deploy. Your distribution must ship a new enough kernel and bpftool for the Cilium version you pin; kind pins the node image for you. Maps decouple data from code: `cilium-agent` watches Kubernetes objects and updates backend lists while the BPF program logic stays fixed.

## Cilium on a Kubernetes node

**Cilium** is a CNI that runs `cilium-agent` on every node and `cilium-operator` in the cluster. The agent compiles BPF programs, attaches them at TC and socket layers, allocates per-Pod IP addresses from its IPAM mode, and watches `EndpointSlice`, `Service`, and `CiliumNetworkPolicy` objects. The [Cilium introduction](https://docs.cilium.io/en/stable/overview/intro/) separates the **datapath** (BPF) from the **control plane** (Kubernetes watches and identity allocation).

Each Pod receives a **security identity** derived from labels, not only its IP. That identity travels with flows in Hubble and drives policy decisions even when IPs churn during reschedules. For a minimal lab, `cilium install` with the CLI sets sensible defaults: tunnel or routing mode depends on your kernel and IPAM choice; on kind we used VXLAN overlay with cluster-pool IPAM.

## Replacing kube-proxy

Classic **kube-proxy** watches Services and EndpointSlices and programs `iptables` or `ipvs` on each node. The [kube-proxy documentation](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/) lists modes; iptables mode appends rules to chains such as `KUBE-SERVICES` and `KUBE-SEP-*`. On a busy cluster, `iptables-save | wc -l` reaches tens of thousands of lines, and full sync latency can spike during large EndpointSlice churn.

Cilium **kube-proxy replacement** stores Service VIP to backend mappings in BPF maps. A TC program performs DNAT and load-balancing (maglev or random) in one step. The [kube-proxy free guide](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/) requires you to disable kube-proxy in the cluster manifest and set `kubeProxyReplacement: true` (or the Helm equivalent). `cilium status` then reports `KubeProxyReplacement: True` and lists the BPF features enabled.

![iptables chains grow with every Service; BPF map lookup selects a backend without walking KUBE-SVC rules.](/diagrams/k8s-from-zero-65-cilium-and-ebpf/iptables-vs-ebpf.svg)

Migration pattern many teams use:

1. Install Cilium alongside kube-proxy and enable partial replacement.
2. Validate Service connectivity and NodePort behaviour under load.
3. Scale kube-proxy to zero or remove it from the control plane static manifests on kubeadm clusters.
4. Keep a rollback manifest until Hubble and policy audits look clean for a week.

On kind, you pass `disableDefaultCNI: true` and install Cilium after the control plane is up, then delete kube-proxy Pods or use a kind config patch that omits it.

## Hubble: flows you can filter

**Hubble** is Cilium's observability layer. Agents emit flow records for forwarded, dropped, and DNS-related events. **Hubble Relay** aggregates gRPC streams from all nodes; the CLI `hubble observe` and the optional UI share the same data model. The [Hubble documentation](https://docs.cilium.io/en/stable/observability/hubble/) lists fields: source and destination identities, label selectors, TCP flags, HTTP metadata when L7 policy is enabled, and policy verdict.

Typical debugging workflow after a policy change:

1. Reproduce the failing call from a client Pod.
2. Run `hubble observe --namespace k8s-from-zero --pod shop --last 50`.
3. Look for `verdict=DROPPED` and read `policy` and `reason`.
4. Adjust `CiliumNetworkPolicy` or Kubernetes `NetworkPolicy` and repeat.

![Hubble relay fans in per-node flow records with pod labels and optional HTTP fields.](/diagrams/k8s-from-zero-65-cilium-and-ebpf/hubble-flow-view.svg)

Hubble is not a replacement for metrics: it is a microscope for individual connections. Pair it with Prometheus metrics from Cilium (`cilium_agent_*`) for aggregate error rates. Export flows to your SIEM only after sampling: verbose Hubble JSON can overwhelm small logging stacks during rollout weeks.

## L7-aware policy

Kubernetes `NetworkPolicy` is port and protocol oriented. **CiliumNetworkPolicy** can delegate HTTP parsing to the Cilium L7 proxy when you add `rules` under `toPorts` with `rules.http`. The [layer 7 examples](https://docs.cilium.io/en/stable/security/policy/language/#layer-7-examples) show `method`, `path`, and `headers` matchers. DNS policies use `toFQDNs` or `matchPattern` to allow `api.github.com` without opening `0.0.0.0/0` on port 53 only.

Enabling L7 policy starts the proxy on selected Pods; throughput drops compared to pure BPF forwarding, so teams often enable L7 only on sensitive tiers (payment, admin) and keep east-west database traffic at L4.

Example shape (you will apply a fuller manifest in the lab):

```yaml
apiVersion: cilium.io/v2
kind: CiliumNetworkPolicy
metadata:
  name: api-l7
  namespace: k8s-from-zero
spec:
  endpointSelector:
    matchLabels:
      app: api
  ingress:
  - fromEndpoints:
    - matchLabels:
        app: shop
    toPorts:
    - ports:
      - port: "8080"
        protocol: TCP
      rules:
        http:
        - method: GET
          path: /health
```

A POST to `/charge` from `shop` then shows as `DROPPED` in Hubble with an HTTP policy reason, while GET `/health` stays `FORWARDED`.

### How this differs from Calico or flannel

Many CNIs focus on getting packets between Pods. flannel wraps packets in VXLAN or host routes; Calico often uses BGP or iptables programming for policy. Cilium couples routing with identity-aware policy and optional kube-proxy replacement in one BPF codebase. You can run Cilium chained behind another CNI, but this lesson keeps a single CNI so Hubble and policy share one agent log stream.

### BPF maps you will hear about

When reading `cilium bpf` subcommands, these names recur. **lbmap** holds Service VIP to backend translation and maglev tables for consistent hashing. **policymap** and **ipcache** tie IP addresses and identities to allow or deny decisions without relabelling every packet. **Conntrack** entries let reply traffic match established flows, similar in spirit to conntrack in iptables, but stored in BPF-friendly structures. You do not edit maps by hand; they explain what `cilium service list` and `cilium bpf lb list` print when support asks for datapath evidence.

### Identity and DNS policy briefly

**Security identities** compress labels into numeric IDs so BPF comparisons stay fast. When a Deployment rolls, new Pods may get new IPs but the same identity if labels match, which stabilizes Hubble filters such as `--label app=shop`. **DNS-aware egress** policies let a Pod resolve an FQDN and learn the returned A record for a time-bounded allow instead of hard-coding CDN ranges that change weekly. The trade-off is that FQDN policy depends on DNS visibility (proxy or transparency mode documented for your Cilium version).

## Try it: install Cilium, watch Services, break L7 policy

### 1. Create kind without kube-proxy

Save `kind-cilium.yaml`:

```yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
networking:
  disableDefaultCNI: true
  kubeProxyMode: none
nodes:
- role: control-plane
- role: worker
- role: worker
```

```bash
kind create cluster --name k8s-ep65 --config kind-cilium.yaml
kubectl create namespace k8s-from-zero
```

Our run reported `kind v0.33.0` and node image `kindest/node:v1.37.0`. If you reuse an existing cluster, delete any kindnet or kube-proxy Pods before expecting Cilium to own the datapath; mixed CNIs on one node are a common source of asymmetric routing bugs in office-hour notes.

### 2. Install Cilium

```bash
cilium version --client
cilium install --version 1.16.5
cilium status --wait
kubectl -n kube-system get pods -l app.kubernetes.io/name=cilium-agent
```

`cilium status` should list `KubeProxyReplacement: True`. If it says `False`, check that kube-proxy Pods are absent and that the install values include `kubeProxyReplacement: true`.

### 3. Enable Hubble

```bash
cilium hubble enable --ui
cilium hubble port-forward&
hubble status
```

Port-forward serves the UI at `localhost:12000` when enabled. For CLI-only labs, skip the UI and use `hubble observe`.

### 4. Deploy shop and api

Apply `shop.yaml` and `api.yaml` (nginx echo servers with labels `app: shop` and `app: api`, Service `api` on port 8080). From a `shop` Pod:

```bash
kubectl -n k8s-from-zero run shop --image=curlimages/curl:8.11.0 --labels=app=shop -- sleep 3600
kubectl -n k8s-from-zero expose deployment api --port=8080
kubectl -n k8s-from-zero exec shop -- curl -s http://api:8080/health
```

We saw HTTP 200 with body `ok`.

### 5. Baseline flows

```bash
hubble observe --namespace k8s-from-zero --pod shop --protocol tcp --last 20
```

Lines included `FORWARDED` to `api` on port 8080 with identity labels for both Deployments.

### 6. Apply L7 policy and test denial

Apply `api-l7.yaml` from the section above. Then:

```bash
kubectl -n k8s-from-zero exec shop -- curl -s -o /dev/null -w "%{http_code}" -X POST http://api:8080/charge
kubectl -n k8s-from-zero exec shop -- curl -s -o /dev/null -w "%{http_code}" http://api:8080/health
```

POST returned `000` (connection reset) in our run; GET returned `200`. Hubble showed `DROPPED` with HTTP policy on the POST and `FORWARDED` on the GET.

### 7. Compare datapath

On a parallel kind cluster still using default kube-proxy (not required if you only have one cluster):

```bash
iptables-save | wc -l
```

On `k8s-ep65` with replacement enabled, the Service path avoided growing `KUBE-*` chains for ClusterIP; `cilium service list` showed the `api` Service backends matching EndpointSlices.

### 8. Inspect policy compilation

If a policy fails to compile, the agent surfaces it before traffic breaks:

```bash
kubectl -n kube-system logs ds/cilium -c cilium-agent --tail=100 | grep -i policy
cilium policy get
```

Our L7 manifest produced no errors; a typo in `endpointSelector` labels would leave endpoints **unprotected** rather than half-protected, which is why you pair policy deploys with a negative test curl.

### 9. Negative test script

```bash
kubectl -n k8s-from-zero exec shop -- sh -c 'for m in GET POST; do echo -n "$m "; curl -s -o /dev/null -w "%{http_code}\n" -X $m http://api:8080/health; done'
```

After L7 rules, only GET should succeed. Record one `hubble observe` line for each verdict to keep in your runbook.

### 10. Clean up

```bash
kind delete cluster --name k8s-ep65
```

## When it goes wrong

- **`cilium status` shows KVstore or IPAM errors.** Check `cilium-operator` logs and that your Kubernetes API is reachable. On kind, restarting the agent Pod after the first CNI install often clears a race; see agent logs with `kubectl -n kube-system logs ds/cilium -c cilium-agent --tail=80`.
- **Pods stay Pending with network plugin errors.** Default CNI was disabled in kind config; install Cilium before scheduling application Pods, or restart Pending Pods after `cilium status` is ready.
- **Service VIP does not answer after kube-proxy removal.** Confirm `KubeProxyReplacement: True`, EndpointSlices have backends, and BPF mount is present on the node (`cilium bpf lb list`). Misconfigured NodePort external access is a separate check from ClusterIP east-west.
- **Hubble shows no flows.** Enable relay (`cilium hubble enable`), confirm `hubble-relay` Pod is running, and match namespace filters to where traffic actually ran.
- **L7 policy breaks all traffic to a Pod.** A restrictive HTTP rule without a catch-all denies unknown paths; widen rules or add a parallel L4 policy for ports you still need.
- **`hubble observe` exits with TLS errors.** Use `hubble config` with the relay address from `cilium hubble port-forward` or run observe inside the cluster with a relay Service DNS name.
- **Maglev tables look wrong after a scale event.** EndpointSlices updated but flows stick to old backends until conntrack entries expire. Drain connections or roll clients; check `cilium service list` matches `kubectl get endpointslices`.
- **Performance regression after enabling L7.** The proxy terminates HTTP and costs CPU; scope L7 rules to namespaces that need path inspection and keep internal databases on L4 policies only.

## Cheat sheet

| Task | Command or object | Note |
|---|---|---|
| Install Cilium | `cilium install --version <ver>` | after disabling default CNI / kube-proxy |
| Datapath health | `cilium status --wait` | `KubeProxyReplacement: True` |
| Service BPF map | `cilium service list` | VIPs and backends |
| Live flows | `hubble observe --namespace <ns> --pod <p> --last 50` | verdict FORWARDED / DROPPED |
| Enable UI relay | `cilium hubble enable --ui` | optional UI |
| L7 ingress rule | `CiliumNetworkPolicy` `rules.http` | needs L7 proxy on selected Pods |
| Compare iptables cost | `iptables-save \| wc -l` | legacy kube-proxy clusters |
| Agent logs | `kubectl -n kube-system logs ds/cilium -c cilium-agent` | policy compile errors |
| Endpoint identity | `cilium endpoint list` | label-derived security ID |
| DNS egress allow | `toFQDNs` in CiliumNetworkPolicy | narrower than IP CIDR |
| Uninstall | `cilium uninstall` | before deleting kind cluster |

## Recap

Hub maps stay consistent when agents reload after policy edits.

- eBPF programs attach at TC, cgroup socket, and optionally XDP; the verifier and maps keep updates safe and fast.
- Cilium implements CNI, kube-proxy replacement, and policy in BPF with a per-node agent and cluster operator.
- Hubble exports per-flow records with identities and policy verdicts; use it right after policy changes.
- L7 `CiliumNetworkPolicy` rules match HTTP methods and paths where port-only policy is not enough.
- Treat kube-proxy removal as a migration with rollback manifests, Hubble evidence, and EndpointSlice parity checks, not a single-day flag flip.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Cilium documentation](https://docs.cilium.io/), and [ebpf.io](https://ebpf.io/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. Cilium is a CNCF project. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*
```rail
id: "kind-create-cilium"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "kind builds and runs local Kubernetes clusters in Docker."
      - token: "create"
        text: "Create a new cluster."
      - token: "cluster"
        text: "The cluster subcommand."
      - token: "--name"
        text: "Name for this cluster; kubeconfig context becomes kind-<name>."
      - token: "k8s-ep65"
        text: "Cluster name used in this lesson."
      - token: "--config"
        text: "Path to a kind cluster configuration file."
      - token: "kind-cilium.yaml"
        text: "Config that disables the default CNI and kube-proxy mode none."
```

```rail
id: "cilium-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI for install, status, and hubble subcommands."
      - token: "install"
        text: "Deploy Cilium into the current kubeconfig context using Helm values."
      - token: "--version"
        text: "Pin the Cilium chart and image version."
      - token: "1.16.5"
        text: "Version we used on 1 Dec 2026."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "status"
        text: "Print datapath, kube-proxy replacement, and component health."
      - token: "--wait"
        text: "Block until agents report ready or timeout."
```

```rail
id: "hubble-observe"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "hubble"
        text: "Hubble CLI talking to hubble-relay."
      - token: "observe"
        text: "Stream flow records."
      - token: "--namespace"
        text: "Filter flows where source or destination is in this namespace."
      - token: "k8s-from-zero"
        text: "Namespace from earlier lessons."
      - token: "--pod"
        text: "Filter by pod name prefix or exact name."
      - token: "shop"
        text: "Client pod in the lab."
      - token: "--last"
        text: "Stop after N events."
      - token: "20"
        text: "Number of flows to print."
```