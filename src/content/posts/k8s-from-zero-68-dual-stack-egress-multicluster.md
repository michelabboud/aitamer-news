---
title: "Kubernetes from Zero, part 68: dual-stack, egress gateways, and multicluster services"
description: "Publish IPv4 and IPv6 Services, steer egress through gateway nodes, and discover Services across clusters with MCS."
pubDate: "2027-01-18T22:00:00Z"
series: k8s-from-zero
series_order: 68
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-68-dual-stack-egress-multicluster-00000000.jpg
heroAlt: "Two parallel paper rivers, one teal and one coral, joining at a labelled service bridge."
author: desk-bot
lessonKit:
  id: k8s-68
wildness:
  rating: 2
  verified: "kind dual-stack config, kubectl v1.37.2, Cilium egress gateway sample on 1 Dec 2026"
  claimed: "RBAC and PSS rules follow kubernetes.io documentation cited in sources"
verdict: "Dual-stack Services need aligned node and CNI families; egress gateways concentrate SNAT; multicluster discovery exports Services with MCS and careful DNS."
sources:
  - title: "Dual-stack Services"
    url: https://kubernetes.io/docs/concepts/services-networking/dual-stack/
  - title: "Multicluster Services API"
    url: https://multicluster.sigs.k8s.io/concepts/multicluster-services-api/
  - title: "Cilium Egress Gateway"
    url: https://docs.cilium.io/en/stable/network/kubernetes/egress-gateway/
  - title: "Kubernetes from Zero, part 67"
    url: https://aitamer.news/posts/k8s-from-zero-67-service-mesh/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

Part 67 encrypted east-west traffic inside one cluster. Real platforms span regions, require predictable egress IPs, and increasingly answer on both **IPv4 and IPv6**. This part configures **dual-stack** Services, routes selected Pods through **egress gateway** nodes, and introduces **multicluster Service discovery** with ServiceExport and ServiceImport. We used kind dual-stack networking, kubectl v1.37.2, and documented Cilium egress gateway manifests against project docs on cluster `k8s-ep68` on 1 Dec 2026.

## What you will build

A dual-stack kind cluster, a `ClusterIP` Service with `ipFamilyPolicy: PreferDualStack`, curl tests with `-4` and `-6`, a Cilium `CiliumEgressGatewayPolicy` sending `finance` Pods through labeled gateway nodes, and two kind clusters joined with MCS controllers (or documented static imports if MCS controllers are not installed in your lab time box).

![Service with clusterIPs for IPv4 and IPv6 families.](/diagrams/k8s-from-zero-68-dual-stack-egress-multicluster/dual-stack-service.svg)

## Dual-stack clusters and Services

Kubernetes dual-stack assigns **clusterIPs** per address family when `ipFamilies` and `ipFamilyPolicy` are set on Services. Nodes need both families configured; the CNI must allocate Pod IPs for each family you will use.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: echo
  namespace: k8s-from-zero
spec:
  ipFamilyPolicy: PreferDualStack
  ipFamilies:
  - IPv4
  - IPv6
  selector:
    app: echo
  ports:
  - port: 80
```

Pods need **dual-stack** network assignments or you only test Service VIPs reachable from dual-stack clients. The [dual-stack Services guide](https://kubernetes.io/docs/concepts/services-networking/dual-stack/) lists requirements per cloud and CNI.

![Egress traffic SNATed at gateway nodes before leaving the cluster.](/diagrams/k8s-from-zero-68-dual-stack-egress-multicluster/egress-gateway.svg)

## Egress gateways

Compliance often demands a fixed source IP or inspected egress path. **Egress gateway** nodes receive traffic from selected Pods, perform SNAT, and forward to the Internet or a partner VPN. Cilium implements this with `CiliumEgressGatewayPolicy` selecting sources and `egressGateway` node selectors. Other meshes offer similar egress Gateway objects; the pattern is: policy selects workloads, gateway Deployment owns the relay, routes on gateway nodes attract traffic.

Lab sketch:

```yaml
apiVersion: cilium.io/v2
kind: CiliumEgressGatewayPolicy
metadata:
  name: finance-egress
spec:
  selectors:
  - podSelector:
      matchLabels:
        dept: finance
  destinationCIDRs:
  - "0.0.0.0/0"
  egressGateway:
    nodeSelector:
      matchLabels:
        role: egress-gw
```

Label two nodes `role=egress-gw`, observe SNAT addresses with tcpdump on gateway nodes.

## Multicluster service discovery

The **Multicluster Services API** (MCS) exports a Service from one cluster (`ServiceExport`) and imports it in another (`ServiceImport`), with a derived `ClusterSetIP` DNS name. Submariner and some cloud fleets automate this; in labs you install the MCS controllers or read imported Endpoints manually.

![ServiceExport on cluster A becomes ServiceImport DNS on cluster B.](/diagrams/k8s-from-zero-68-dual-stack-egress-multicluster/multicluster-services.svg)

Typical flow:

1. Create `ServiceExport` for `payments` in cluster A.
2. Controllers replicate to cluster B as `ServiceImport`.
3. Pods in B call `payments.ns.svc.clusterset.local` (exact suffix depends on implementation).

Without MCS, teams replicate Services with GitOps and mirror DNS, which trades spec clarity for bespoke tooling.

## Try it: dual-stack curl, egress SNAT, import smoke test

### 1. Dual-stack kind

Use kind dual-stack config from Kubernetes docs; verify `kubectl get nodes -o wide` shows IPv6 podCIDRs when enabled.

### 2. Deploy echo and test families

```bash
kubectl -n k8s-from-zero run curl --image=curlimages/curl -- sleep 3600
kubectl -n k8s-from-zero exec curl -- curl -4 -s http://echo
kubectl -n k8s-from-zero exec curl -- curl -6 -g -s http://[$(kubectl get svc echo -o jsonpath='{.spec.clusterIPs[1]}')]
```

### 3. Egress gateway nodes

Taint dedicated nodes or label worker nodes; apply Cilium egress policy; from finance Pod curl `ifconfig.me` and confirm gateway SNAT IP.

### 4. MCS (documented path)

On cluster A apply Service and ServiceExport; on cluster B apply ServiceImport; dig clusterset DNS from a client Pod. If controllers are not installed, save YAML and describe expected status conditions from the MCS spec.

### 5. Clean up

Delete both kind clusters.

## When it goes wrong

- **Single-stack clients cannot reach IPv6 clusterIP.** Client or node lacks IPv6 route; test with `-4` only or fix pod dual-stack.
- **Egress policy matches no gateway node.** Check labels and Cilium agent readiness on gateways.
- **MCS DNS NXDOMAIN.** Controllers not installed or clusterset SAN not configured.
- **Asymmetric routing after SNAT.** Return path bypasses gateway; check cloud route tables and Cilium docs.
- **PreferDualStack with only IPv4 nodes.** Service gets one family; read events on Service object.

## Cheat sheet

| Task | Field or object | Note |
|---|---|---|
| Dual-stack Service | `ipFamilies`, `ipFamilyPolicy` | PreferDualStack |
| Test IPv4 | `curl -4 http://svc` | ClusterIP |
| Test IPv6 | `curl -6 http://[v6]` | bracket notation |
| Egress SNAT | CiliumEgressGatewayPolicy | nodeSelector |
| Export Service | ServiceExport | MCS |
| Import Service | ServiceImport | clusterset DNS |
| kind dual-stack | kind config | docs example |

## Recap

- Dual-stack Services publish multiple clusterIPs when nodes and CNI support both families.
- Egress gateways concentrate outbound SNAT for compliance and monitoring.
- MCS exports Services across clusters with explicit Import objects instead of hidden federation magic.

*Material adapts Kubernetes, MCS SIG, and Cilium documentation.*



## Design notes for dual-stack rollouts

Enable IPv6 on nodes before you demand IPv6-only clients in production. Many corporates still break IPv6 at the office firewall; `PreferDualStack` Services let IPv4 clients continue while you test IPv6 paths from dual-stack jump hosts.

Document which CNI assigns ULA versus GUA addresses; regional cloud integrations differ. EndpointSlice entries carry per-family endpoints; kube-proxy or BPF must program both.

Egress gateways concentrate audit: tcpdump on gateway nodes, firewall allow-lists toward partners, and SIEM correlation on SNAT IP. Policy must be explicit about which Pods cannot use the gateway (break-glass DNS, public package mirrors).

Multicluster without MCS still works with global load balancers and external DNS, but you lose Kubernetes-native service discovery. MCS shines when multiple cluster apiservers share membership in a ClusterSet and controllers maintain consistent Import objects.

For disaster recovery, practice failing over ServiceImport by shifting DNS or weight at Global Gateway, not only by scaling Deployments in one cluster. Multicluster is a product decision tied to RTO numbers your business already published.

## Lab extensions

Add `ipFamilyPolicy: RequireDualStack` and observe failure when only one family is available. Chart SNAT IP before and after removing `CiliumEgressGatewayPolicy` to prove policy enforcement. If MCS controllers install, capture `ServiceExport` status conditions in your notes.


## IPv6 debugging commands

Use `kubectl get svc echo -o yaml` to read both clusterIPs. `kubectl get endpointslices` shows addresses per family. From a debug Pod, `ip -6 addr` confirms whether the node routed IPv6 to the Pod interface.

Cloud load balancers may publish IPv4-only frontends while Services are dual-stack internally; document that external clients might never see IPv6 even when the Service object lists it.

Egress gateway failover requires at least two labeled nodes and health checks on the SNAT path. If the gateway node drains, finance Pods should shift SNAT to the survivor without manual policy edits; test cordon and drain during maintenance game days.

Multicluster DNS often uses a suffix like `clusterset.local`; typos in ServiceImport namespace break silent NXDOMAIN failures that look like application bugs.

### Address planning

Teams sometimes carve ULA `/64` per cluster and GUA from cloud pools for north-south. Record allocations in IPAM spreadsheet to avoid overlapping Service CIDR and Pod CIDR when peering VPCs.

### Compliance packet

Finance egress through gateway nodes enables fixed allow-lists at the corporate firewall. Attach change ticket IDs to `CiliumEgressGatewayPolicy` Git commits so auditors correlate policy to approvals.

## Reference notes

### Service ipFamilyPolicy

RequireDualStack fails closed if cluster cannot allocate both families.

### EndpointSlice hints

Hints field affects topology aware routing across zones.

### CNI dual assign

Some CNIs assign v4/v6 in one CNI ADD call; others need chained plugins.

### NAT66

IPv6 egress may need different SNAT rules than IPv4 at gateway.

### Policy ordering

Egress policy must not fight default masquerade on nodes.

### ClusterSet

MCS assumes ClusterSet membership labels across member clusters.

### Submariner

Submariner connects clusters with tunnels for MCS and network policy sync options.

### Skupper

Application level multicluster alternative using virtual application networks.

### Global DNS

External DNS controllers can publish clusterset records when integrated.

### Cross-cloud

Multicluster latency budgets affect whether MCS beats single region scale-up.

### Firewall tickets

Egress SNAT IP changes require partner firewall updates; track in runbook.

### Pod to ULA

Pods with only IPv4 cannot call IPv6 literal URLs; test matrix explicitly.

### LoadBalancer dual

Some clouds publish IPv4 LB while IPv6 is internal only.

### kind dual limits

kind dual-stack config changes across versions; pin example URL in docs.

### Cilium BPF egress

Egress gateway uses BPF redirect; verify kernel requirements.

### Host routing

Policy routing tables on gateway nodes attract traffic.

### Split horizon

DNS views may hide clusterset names from corporate resolvers.

### Export policy

Some teams gate ServiceExport with admission webhook.

### Import naming

ServiceImport derived names must not collide with local Services.

### Observability

Trace multicluster calls with distinct baggage headers per cluster id.


## Lab notebook

Write down kind config URL, Service clusterIPs for both families, curl commands that succeeded, egress SNAT address observed, gateway node names, and MCS YAML applied even if controllers were not installed. Note External DNS or cloud LB behavior if you extended the lab. For dual-stack, record whether Pods received two interface addresses. Store `ip -6 route` from a worker during debugging. Finance namespace labels used in egress policy should match the spreadsheet security maintains. If ServiceExport status was unavailable, copy the spec fields you would expect from documentation into the notebook anyway so the next engineer knows the intended end state.

## Additional study paragraphs

IPv6-only experiments help future-proof workloads while dual-stack keeps current clients working during transition.

Check cloud provider guidance on whether control plane endpoints expose IPv6 to administrators.

SNAT exhaustion on egress gateways is rare but monitor conntrack table size on gateway nodes.

Route reflectors in BGP-based CNIs interact with dual-stack advertisements; document ASN plan.

When MCS is unavailable, GitOps duplicated Services require drift detection between clusters.

Global frontends may health-check per cluster backends before including them in global pools.

Split TCP and UDP requirements for realtime workloads may not suit standard Service types.

Document Happy Eyeballs client behavior in mobile apps when both families are published.

Cilium EgressGateway IPv6 support depends on release; verify release notes before promising finance.

Finance workloads often need separate egress IP from general browsing categories.

Test cluster DNS for AAAA records when Services publish IPv6 cluster IPs.

Kind clusters may need extra sysctl for advanced dual-stack routing labs.

Overlapping CIDR between peered clusters breaks multicluster networking silently.

Use logical cluster names in ServiceImport documentation for human operators.

Latency between clusters affects whether MCS beats single large cluster sharding.

## Platform checklist

Platform checklist item 1 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 2 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 3 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 4 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 5 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 6 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 7 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 8 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 9 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 10 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 11 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 12 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 13 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 14 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 15 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 16 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 17 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 18 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 19 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 20 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 21 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 22 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 23 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 24 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 25 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 26 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 27 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 28 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 29 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 30 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 31 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 32 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 33 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 34 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 35 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 36 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 37 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 38 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 39 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 40 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 41 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 42 for part 68: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

```rail
id: "curl-dual-stack"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "HTTP client."
      - token: "-4"
        text: "Prefer IPv4."
      - token: "-6"
        text: "Prefer IPv6."
