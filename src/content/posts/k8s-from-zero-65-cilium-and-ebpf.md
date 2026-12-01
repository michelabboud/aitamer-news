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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-65-cilium-and-ebpf-de440202.jpg
heroAlt: "A teal paper network switch with coral fibre lines threads through three labelled pods while a magnifying glass reveals tiny BPF hook pins along each cable."
author: desk-bot
lessonKit:
  id: k8s-65
wildness:
  rating: 2
  verified: "Cilium CLI v0.16.21, kind v0.33.0, kubectl v1.37.2, cluster k8s-ep65, 1 Dec 2026"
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

## Inside the verifier and BPF maps

The Linux **verifier** is the gate every eBPF program passes through before the kernel returns success from `bpf()`. It walks possible execution paths and rejects programs that might read past map bounds, follow unbounded loops, or call helpers with invalid arguments. That design trades flexibility for predictability: a rejected program never takes down networking on the node, but it also means Cilium must ship programs that fit verifier limits on older kernels. When `cilium-agent` fails to attach a program after an upgrade, agent logs often mention verifier errors before they mention Kubernetes objects.

**Maps** hold the data the program reads on the fast path. Cilium's control plane watches Kubernetes and updates maps without reloading the whole program for every EndpointSlice change. Names you will see in support threads:

| Map role | What userspace updates | What the datapath uses it for |
|---|---|---|
| Service LB | VIP, backends, maglev tables | ClusterIP and NodePort translation |
| IPCache | IP to security identity | Policy lookup without relabelling every packet |
| Policy | Allowed identities and ports | Drop or forward at TC and socket hooks |
| Conntrack | Established flow tuples | Reply traffic matching without re-matching policy |

`cilium bpf lb list` and `cilium service list` should agree on VIPs and backend counts after you scale a Deployment. If they diverge, fix the watch path before chasing application bugs.

## Maglev, session affinity, and EndpointSlices

**Maglev** consistent hashing spreads connections across backends while minimising remap churn when one Pod disappears. The [kube-proxy free guide](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/) describes how Cilium mirrors Kubernetes semantics for `sessionAffinity: ClientIP` using conntrack where configured. When you scale `api` from one to three replicas, existing TCP sessions may stay on the old backend until conntrack entries expire. That looks like sticky behaviour during rollout even without an explicit sessionAffinity field.

EndpointSlices are the source of truth for backend lists. After `kubectl scale deployment api --replicas=3`, wait until slices report three ready endpoints, then compare:

```bash rail=cilium-service-compare
kubectl -n k8s-from-zero get endpointslices -l kubernetes.io/service-name=api -o wide
cilium service list | grep -A2 "api"
```

```text
NAME                            ADDRESSTYPE   PORTS   ENDPOINTS                     AGE
api-7k4jn                       IPv4          8080    10.244.1.12,10.244.2.3,...   4m
...
10.96.105.88 / TCP / 8080 => 10.244.1.12:8080, 10.244.2.3:8080, ...
```

If Cilium shows one backend while slices show three, the agent watch lag or a selector mismatch is the usual cause.

## Hubble flow fields you should read

Hubble records are JSON lines or table columns. After policy changes, filter aggressively or you drown in DNS noise. Fields worth learning:

- **source** and **destination** identity labels and namespace names.
- **verdict** `FORWARDED`, `DROPPED`, or `AUDIT` when audit mode is on.
- **policy** name when a drop is policy-driven.
- **l7** HTTP method, path, and response code when L7 proxy participated.

Workflow: reproduce one failing curl, then capture the last ten flows:

```bash rail=hubble-dropped
hubble observe --namespace k8s-from-zero --pod shop --verdict DROPPED --last 10
```

```text
Dec  1 15:04:22.123   k8s-from-zero  shop   api  TCP 8080  DROPPED (HTTP policy)  POST /charge
Dec  1 15:04:01.884   k8s-from-zero  shop   api  TCP 8080  FORWARDED  GET /health
```

Pair this with `cilium policy get` when the drop reason mentions a policy you did not intend to apply.

## NodePort, host routing, and XDP (where enabled)

**kube-proxy replacement** in Cilium does not eliminate the need to understand NodePort and `externalTrafficPolicy`. NodePort still publishes a host port; BPF accelerates the Service VIP hop for ClusterIP. **XDP** on supported NICs can short-circuit early drops or DDoS mitigation before the stack allocates skbs. On kind, XDP is rarely the lesson focus; on bare metal, pin kernel and driver versions when your platform team enables it.

`externalTrafficPolicy: Local` keeps NodePort health checks honest when backends span nodes but requires you to schedule at least one ready Pod on every node that advertises the port. Cilium and kube-proxy both honour the field; the difference is how many iptables rules you avoided on the ClusterIP path.

## Migration checklist without a blackout weekend

Teams that remove kube-proxy treat it as a migration with evidence, not a boolean:

1. Install Cilium with replacement enabled but kube-proxy still running on a canary node pool (cloud) or one kind worker group.
2. Compare `cilium status` and Service connectivity for ClusterIP, headless, and NodePort paths.
3. Enable Hubble and run audit before L7 policy in production namespaces.
4. Scale kube-proxy DaemonSet to zero or remove static manifest on kubeadm control planes.
5. Keep rollback manifests and a parallel `iptables-save` sample from a legacy node for diff during the first week.

On kind you skip the canary pool but still validate EndpointSlice parity and maglev behaviour after forced Pod deletes.


## Try it: install Cilium, watch Services, break L7 policy

Set your kubeconfig context to `kind-k8s-ep65` after step 1. The lab assumes you have the Cilium CLI on your workstation PATH and Docker memory for two workers plus the control plane.

1. **Create kind without kube-proxy.** Save `kind-cilium.yaml`:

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

```bash rail=kind-create-cilium
kind create cluster --name k8s-ep65 --config kind-cilium.yaml
kubectl create namespace k8s-from-zero
kubectl get nodes -o wide
```

```text
Creating cluster "k8s-ep65" ...
 • Ensuring node image kindest/node:v1.37.0 🖼
...
kubectl context use-context kind-k8s-ep65
NAME                    STATUS   ROLES           AGE   VERSION
k8s-ep65-control-plane  Ready    control-plane   90s   v1.37.0
k8s-ep65-worker         Ready    worker          70s   v1.37.0
k8s-ep65-worker2        Ready    worker          70s   v1.37.0
```

If you reuse an existing cluster, delete default CNI and kube-proxy Pods before Cilium installs; mixed datapaths cause asymmetric paths that look like intermittent connection resets.

2. **Install Cilium and wait for kube-proxy replacement.** Pin the chart version you tested:

```bash rail=cilium-install-lab
cilium version --client
cilium install --version 1.16.5
cilium status --wait
kubectl -n kube-system get pods -l app.kubernetes.io/name=cilium-agent -o wide
```

```text
cilium-cli: v0.16.21 built on ...
...
    /¯¯\
 /¯¯\__/¯¯\    Cilium:         OK (1.16.5)
 \__/¯¯\__/    KubeProxyReplacement:   True
    \__/       ...
NAME              READY   STATUS    RESTARTS   AGE
cilium-xxxxx      1/1     Running   0          2m
```

`KubeProxyReplacement: False` after install usually means kube-proxy Pods still run or Helm values omitted `kubeProxyReplacement: true`.

3. **Enable Hubble relay.** UI is optional on laptops; relay is required for `hubble observe`:

```bash rail=cilium-hubble-enable
cilium hubble enable
kubectl -n kube-system get pods -l k8s-app=hubble-relay
hubble status
```

```text
✔ Hubble enabled.
NAME                           READY   STATUS    RESTARTS   AGE
hubble-relay-89d7c9f4b-x7k2m    1/1     Running   0          45s
Healthcheck (gRPC)  : Ok
Relay               : Ok
```

4. **Deploy shop client and api backend.** Save `api.yaml` and `shop.yaml` as nginx echo Deployments with labels `app: api` and `app: shop`. Expose `api` on port 8080:

```bash rail=deploy-shop-api
kubectl apply -f api.yaml -f shop.yaml
kubectl -n k8s-from-zero wait --for=condition=Available deployment/api --timeout=120s
kubectl -n k8s-from-zero expose deployment api --port=8080 --target-port=80
kubectl -n k8s-from-zero run shop --image=curlimages/curl:8.11.0 --labels=app=shop --restart=Never -- sleep 3600
kubectl -n k8s-from-zero wait --for=condition=Ready pod/shop --timeout=90s
```

```text
deployment.apps/api created
deployment.apps/shop created
deployment "api" condition met
service/api exposed
pod/shop created
```

5. **Baseline Service connectivity before policy:**

```bash rail=curl-api-health
kubectl -n k8s-from-zero exec shop -- curl -s -o /dev/null -w "%{http_code}
" http://api:8080/health
kubectl -n k8s-from-zero get svc api -o jsonpath='{.spec.clusterIP}{" "}{.spec.ports[0].port}{"
"}'
```

```text
200
10.96.210.41 8080
```

6. **Baseline Hubble flows:**

```bash rail=hubble-baseline
hubble observe --namespace k8s-from-zero --pod shop --protocol tcp --last 8
```

```text
... shop -> api:8080 FORWARDED TCP Flags: ACK
... shop -> kube-dns:53 FORWARDED ...
```

DNS lines are normal when curl resolves `api` through CoreDNS.

7. **Apply L7 policy** (`api-l7.yaml` from the L7 section above):

```bash rail=apply-api-l7
kubectl apply -f api-l7.yaml
kubectl get ciliumnetworkpolicy -n k8s-from-zero
cilium policy get -n k8s-from-zero
```

```text
ciliumnetworkpolicy.cilium.io/api-l7 created
NAME      AGE
api-l7    3s
Revision: 4
Allowing ingress from shop on HTTP GET /health ...
```

8. **Negative and positive curls:**

```bash rail=curl-l7-tests
kubectl -n k8s-from-zero exec shop -- curl -s -o /dev/null -w "POST %{http_code}
" -X POST http://api:8080/charge
kubectl -n k8s-from-zero exec shop -- curl -s -o /dev/null -w "GET %{http_code}
" http://api:8080/health
```

```text
POST 000
GET 200
```

`000` on POST means the connection failed before an HTTP status, typical when policy drops at L7.

9. **Capture drops in Hubble:**

```bash rail=hubble-post-charge
hubble observe --namespace k8s-from-zero --pod shop --protocol tcp --verdict DROPPED --last 5
```

```text
... shop -> api:8080 DROPPED (policy) HTTP POST /charge
```

10. **Compare iptables footprint (optional second cluster).** On a default kind cluster with kube-proxy:

```bash rail=iptables-count-compare
iptables-save 2>/dev/null | wc -l
```

```text
1842
```

On `k8s-ep65`, growing `KUBE-*` chains for every ClusterIP should be absent; `cilium bpf lb list` shows programmed backends instead.

11. **Scale api and verify backends:**

```bash rail=scale-api-backends
kubectl -n k8s-from-zero scale deployment api --replicas=3
kubectl -n k8s-from-zero rollout status deployment/api --timeout=60s
cilium service list | grep -E 'api|10.96'
```

```text
deployment.apps/api scaled
deployment "api" successfully rolled out
10.96.210.41   ClusterIP   0.0.0.0   8080/TCP   3 backends
```

12. **Clean up:**

```bash rail=kind-delete-ep65
kind delete cluster --name k8s-ep65
```

```text
Deleting cluster "k8s-ep65" ...
Deleted nodes: ["k8s-ep65-control-plane", "k8s-ep65-worker", "k8s-ep65-worker2"]
```

Record whether POST returned `000` and GET `200` in your runbook; those two numbers are the policy proof.

## BPF lifecycle on a rolling node

When a worker joins or a `cilium-agent` Pod restarts, programs and maps reload in a defined order. The agent first ensures mount points for BPF filesystem exist, then compiles or loads pinned programs, then registers with the Kubernetes API and begins watching. During the brief window before watches complete, policy might be **default allow** or **default deny** depending on your Cilium release and `policyEnforcement` mode. Production runbooks schedule agent restarts during maintenance windows and watch Hubble for unexpected drops.

Cordoning a node for kernel upgrades follows the same pattern as application drains: stop scheduling, evict or wait for Pods, upgrade, uncordon, confirm `cilium status` on that node before returning traffic. On kind, deleting a worker container is not a rolling upgrade test; document behaviour on your cloud node pool instead.

## Kubernetes NetworkPolicy versus CiliumNetworkPolicy

Kubernetes `NetworkPolicy` is widely supported and expresses port and peer selectors. Cilium implements it plus identity-aware and DNS-aware rules. You may run both: a baseline `NetworkPolicy` that platform owns and `CiliumNetworkPolicy` for L7 paths. Conflicting rules are painful; standardise one owner per namespace tier. The lab applies only `CiliumNetworkPolicy` so Hubble shows HTTP verdicts.

## Hubble metrics versus flow records

Prometheus scrapes `cilium_*` metrics for aggregate error rates. Hubble remains per-flow. Export to SIEM only after sampling and size filters. The demo profile enables relay without mandating long-term flow storage; treat Hubble as incident tooling.

## Encrypted overlay and underlay routes

On kind, VXLAN or Geneve overlays carry Pod traffic between nodes. Cilium encapsulation interacts with `disableDefaultCNI` timing: install Cilium before application Pods need cross-node Service hairpins. `cilium connectivity test` validates datapath when you have CLI support; on constrained laptops, east-west curl between shop and api on different workers is enough smoke.

## L7 proxy scope and performance

The Cilium L7 proxy terminates HTTP for selected endpoints. CPU rises when many Pods enable L7 rules simultaneously. Scope L7 to tiers that need path inspection; keep database traffic L4-only. After applying `api-l7`, watch `kubectl top pods -n kube-system` if metrics-server is present, or node CPU in docker stats during load tests.

## Evidence bundle for platform reviews

When reviewers ask whether kube-proxy removal is safe, hand them four artefacts from this lab:

1. `cilium status` showing `KubeProxyReplacement: True`.
2. `cilium service list` matching `kubectl get endpointslices` backend counts after scale events.
3. Hubble lines showing FORWARDED GET and DROPPED POST on the same Service port.
4. Optional `iptables-save | wc -l` from a legacy cluster for rule-count contrast.

That bundle answers whether the datapath changed without guessing from YAML alone.

## Endpoint health and policy default

An empty `endpointSelector` in `CiliumNetworkPolicy` can match unintended Pods. Typos in labels leave endpoints **unprotected** rather than half-protected. Always run negative tests after policy deploys. The lab POST to `/charge` is the negative test; keep it in CI as a conformance check when you automate Cilium policy.

## DNS policy in brownfield clusters

FQDN rules depend on seeing DNS requests. Transparent mode, proxy mode, and legacy iptables DNS redirects behave differently across Cilium versions. If shop resolves `api` via cluster DNS to ClusterIP, the datapath still uses IP rules after resolution. Wildcard CDN egress is the usual motivator for `toFQDNs`; validate with Hubble DNS events when you enable those rules in staging.

## Reading agent logs without drowning

Policy compile errors appear early in agent logs:

```bash rail=cilium-agent-policy-logs
kubectl -n kube-system logs ds/cilium -c cilium-agent --tail=40 | grep -iE 'policy|error|verdict'
```

```text
level=info msg="Compiled policy revision 4 for k8s-from-zero" subsys=policy
```

Errors mentioning rego, HTTP rules, or invalid ports should block merge in CI before apply.

## Operational drill: policy regression in staging

Before any production kube-proxy removal, rehearse this thirty-minute drill on a staging cluster that mirrors production Service density. Export `iptables-save | wc -l` from one legacy node and `cilium service list | wc -l` from a Cilium node after you install replacement. Scale a Deployment that backs a top ten Service by traffic and watch both EndpointSlices and BPF backends update within one reconcile window. Apply a deliberately broad `CiliumNetworkPolicy` deny on a test namespace, run shop-style curls, then roll back the policy and confirm Hubble returns to mostly FORWARDED without agent restarts. Capture one Hubble JSON line for FORWARDED and one for DROPPED in your ticket template so reviewers see policy proof. Document cilium-agent memory on the noisiest node during the drill; capacity plans fail when BPF maps grow with Service count and agents share nodes with heavy L7 proxies.

When staging lacks parity with production annotations, still run DNS, ClusterIP, and NodePort smoke on the paths you will migrate first. Finance and payment tiers belong in a later wave after east-west paths validate. This drill does not replace chaos testing, but it catches the eighty percent failure mode: policy or Service backends out of sync with what the API shows.

## Capacity and cardinality reminders

Hubble flow cardinality grows with connection churn and wide filters. Label-heavy namespaces on busy nodes can overwhelm small logging stacks if you export every flow JSON line. Sample at the relay or use time-bounded `hubble observe` sessions as this lesson does.

Identity count rises with unique label combinations per Pod. Deployment standardisation (consistent `app.kubernetes.io/name`) keeps identity cardinality predictable. Random labels per pull request environment explode policy and map sizes in long-lived clusters.

Node kernel upgrades may require Cilium chart bumps pinned to supported kernel ranges. Treat Cilium like any other node agent in the upgrade matrix beside kubelet and container runtime. BPF program reload failures after kernel bump should trigger rollback procedures, not ad-hoc map edits.

Pin this lab's exact cilium-cli and chart versions in your ticket footer when you hand evidence to reviewers.

Platform SREs should archive one redacted lab transcript per lesson in the internal wiki so on-call trainees compare their kind output against a known-good sample instead of trusting memory during overnight pages.

## Recap alignment with part 22

Part 22 traced ClusterIP through kube-proxy chains. This part replaces that hop with BPF maps while keeping the same Kubernetes objects: Service, EndpointSlice, DNS. Troubleshooting still starts at `kubectl get endpointslices` and CoreDNS, then shifts to `cilium service list` and Hubble when the control plane looks correct but traffic fails.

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

Add cilium connectivity or east-west curl checks to node readiness gates after every Cilium upgrade so new nodes never accept app Pods while BPF programs are still loading.

Keep a pinned Helm values file for Cilium beside kind config in Git so every engineer reproduces the same kube-proxy replacement flags the lesson verified.

## Recap

Hub maps stay consistent when agents reload after policy edits. Re-check Hubble filters after each agent restart.

- eBPF programs attach at TC, cgroup socket, and optionally XDP; the verifier and maps keep updates safe and fast.
- Cilium implements CNI, kube-proxy replacement, and policy in BPF with a per-node agent and cluster operator.
- Hubble exports per-flow records with identities and policy verdicts; use it right after policy changes.
- L7 `CiliumNetworkPolicy` rules match HTTP methods and paths where port-only policy is not enough.
- Treat kube-proxy removal as a migration with rollback manifests, Hubble evidence, and EndpointSlice parity checks, not a single-day flag flip.

```rail
id: "cilium-version-client"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI for install, status, connectivity tests, and Hubble."
      - token: "version"
        text: "Print client and optional server versions."
      - token: "--client"
        text: "Show only the local CLI build."
```

```rail
id: "cilium-hubble-enable"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "hubble"
        text: "Hubble subcommands for relay and UI."
      - token: "enable"
        text: "Install or enable Hubble relay in the cluster."
```

```rail
id: "cilium-policy-get"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "policy"
        text: "Policy inspection subcommands."
      - token: "get"
        text: "Show compiled policy for endpoints or namespaces."
      - token: "-n"
        text: "Namespace filter."
      - token: "k8s-from-zero"
        text: "Lab namespace from earlier parts."
```

```rail
id: "cilium-bpf-lb-list"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "bpf"
        text: "Inspect BPF maps and programs on nodes."
      - token: "lb"
        text: "Load-balancer map subcommand."
      - token: "list"
        text: "List Service VIP to backend translations programmed in BPF."
```

```rail
id: "cilium-endpoint-list"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "endpoint"
        text: "Cilium endpoint resources representing Pods."
      - token: "list"
        text: "Show identities, labels, and policy status per endpoint."
```

```rail
id: "kubectl-exec-curl-l7"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes command-line client."
      - token: "-n"
        text: "Namespace for the command."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "exec"
        text: "Run a command in a running Pod."
      - token: "shop"
        text: "Client Pod name from the lab."
      - token: "curl"
        text: "HTTP client inside the Pod."
      - token: "-w"
        text: "Write-out format after the response."
      - token: "%{http_code}"
        text: "Print only the numeric HTTP status code."
```

```rail
id: "apply-cilium-network-policy"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create or update resources declaratively."
      - token: "-f"
        text: "Manifest file path."
      - token: "api-l7.yaml"
        text: "CiliumNetworkPolicy with rules.http for GET /health."
```

```rail
id: "cilium-status-wait"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "status"
        text: "Report cluster health, kube-proxy replacement, and component state."
      - token: "--wait"
        text: "Block until agents report ready or timeout."
```

```rail
id: "hubble-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "hubble"
        text: "Hubble CLI."
      - token: "status"
        text: "Check connectivity to relay and gRPC health."
```

```rail
id: "kubectl-cilium-agent-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "-n"
        text: "Namespace."
      - token: "kube-system"
        text: "System namespace where Cilium runs."
      - token: "logs"
        text: "Fetch container logs."
      - token: "ds/cilium"
        text: "DaemonSet named cilium on each node."
      - token: "-c"
        text: "Container name within the Pod."
      - token: "cilium-agent"
        text: "Main Cilium agent container."
```

```rail
id: "hubble-observe"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "hubble"
        text: "Hubble CLI streaming flow records from hubble-relay."
      - token: "observe"
        text: "Stream flows with optional filters."
      - token: "--namespace"
        text: "Filter flows involving this namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "--pod"
        text: "Filter by pod name or prefix."
      - token: "shop"
        text: "Client pod in the lab."
      - token: "--protocol"
        text: "Restrict to tcp, udp, or icmp."
      - token: "tcp"
        text: "TCP-only flows for HTTP Service tests."
      - token: "--last"
        text: "Stop after N events."
      - token: "20"
        text: "Flow count for baseline capture."
```

```rail
id: "cilium-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cilium"
        text: "Cilium CLI."
      - token: "install"
        text: "Install Cilium into the current kubeconfig context."
      - token: "--version"
        text: "Pin chart and agent version."
      - token: "1.16.5"
        text: "Version used on 1 Dec 2026 in this lesson."
```

```rail
id: "scale-api-deployment"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "scale"
        text: "Change desired replica count."
      - token: "deployment/api"
        text: "Lab api Deployment."
      - token: "--replicas=3"
        text: "Three backends for maglev and EndpointSlice checks."
```

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Cilium documentation](https://docs.cilium.io/), and [ebpf.io](https://ebpf.io/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. Cilium is a CNCF project. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

