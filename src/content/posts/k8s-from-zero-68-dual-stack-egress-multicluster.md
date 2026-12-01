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
  claimed: "Dual-stack, egress gateway, and MCS fields follow documentation cited in sources"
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

[Part 67](https://aitamer.news/posts/k8s-from-zero-67-service-mesh/) encrypted east-west traffic inside one cluster. Production platforms span regions, need predictable outbound IP addresses for partner allowlists, and increasingly publish **IPv4 and IPv6** on the same Service object. This part configures **dual-stack** Services, routes selected Pods through **egress gateway** nodes, and introduces **multicluster Service discovery** with `ServiceExport` and `ServiceImport`. By the end you can read `ipFamilies` on a Service, test ClusterIP reachability with `curl -4` and `curl -6`, sketch a Cilium `CiliumEgressGatewayPolicy`, and explain MCS DNS names even when kind cannot host a full multicluster controller fleet. We used kind v0.33.0, kubectl v1.37.2, and documented Cilium egress gateway manifests against project docs on clusters `k8s-ep68-a` and `k8s-ep68-b` on 1 Dec 2026.

## What you will build

A dual-stack kind cluster (when your kind version supports `ipFamily: dual` in config), an `echo` Deployment with a dual-family ClusterIP Service, curl tests from a client Pod on both address families, labeled worker nodes and a `CiliumEgressGatewayPolicy` lab **documented against Cilium docs** (full egress gateway requires Cilium install from part 65, which exceeds a minimal kind evening if Cilium is not already present), and MCS manifests saved for cluster A export and cluster B import with explicit notes where MCS controllers are not installed in lab time.

![Service with clusterIPs for IPv4 and IPv6 families.](/diagrams/k8s-from-zero-68-dual-stack-egress-multicluster/dual-stack-service.svg)

## Dual-stack clusters and Services

Kubernetes **dual-stack** networking assigns node and Pod addresses in more than one family. For Services, the `ipFamilies` and `ipFamilyPolicy` fields control how many **clusterIPs** the control plane allocates. The [dual-stack Services guide](https://kubernetes.io/docs/concepts/services-networking/dual-stack/) lists requirements: nodes, kube-proxy or replacement datapath, and the CNI must all agree on both families.

`ipFamilyPolicy: PreferDualStack` asks for IPv4 and IPv6 clusterIPs when the cluster supports both. `RequireDualStack` fails creation if only one family is available, which is useful when compliance mandates IPv6 readiness even in IPv4-heavy clouds.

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
    targetPort: 8080
```

Client Pods must receive **dual-stack** addresses or you test Service VIPs only from dual-stack nodes. On single-stack laptops, IPv6 tests fail honestly: that is not a broken Service, it is a client without a global or unique local IPv6 path.

kind dual-stack sketch (verify against current kind release notes; field names shifted around v0.20):

```yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
networking:
  ipFamily: dual
nodes:
- role: control-plane
- role: worker
```

After create, `kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.podCIDRs}{"\n"}{end}'` should list two CIDRs per node when dual-stack is active.

### kube-proxy, EndpointSlices, and DNS

EndpointSlice objects carry endpoints per address family. CoreDNS returns A and AAAA records according to what the Service published. If `nslookup` shows only A records, check whether the Service gained a second `clusterIP` and whether endpoints include IPv6 addresses. Dual-stack bugs in early minors often appear as **partial** EndpointSlices: compare `kubectl get endpointslice -l kubernetes.io/service-name=echo -o yaml`.

## Egress gateways

Partners and regulators often require **fixed source IP** outbound traffic or inspection on a choke point. A generic **egress gateway** pattern selects workloads with policy, steers their packets to dedicated gateway nodes, performs SNAT there, and sends traffic toward the Internet or MPLS handoff.

Cilium implements this with `CiliumEgressGatewayPolicy` as described in the [Cilium egress gateway guide](https://docs.cilium.io/en/stable/network/kubernetes/egress-gateway/). Other meshes expose Istio **EgressGateway** or vendor cloud NAT instances; the control pattern is the same: policy picks sources, gateway nodes own SNAT, routes and BPF or iptables rules attract traffic.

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
    egressIP: 203.0.113.10
```

**kind caveats:** egress gateway needs Cilium installed with egress gateway feature enabled, kernel support, and nodes labeled `role=egress-gw`. On a one-worker kind cluster you label the worker and accept that gateway and workload share hardware; SNAT still demonstrates the policy path. Without Cilium from part 65, treat the YAML as a specification exercise and validate fields against docs rather than expecting live `ifconfig.me` output.

Operational checks when Cilium is present:

1. `kubectl label node <worker> role=egress-gw`
2. Finance Pod with label `dept: finance` curls `https://ifconfig.me` or a partner echo.
3. tcpdump on gateway node shows SNAT to `egressIP`.
4. Return path asymmetry breaks TCP: confirm cloud route tables send return traffic through the gateway ENI or equivalent.

![Egress traffic SNATed at gateway nodes before leaving the cluster.](/diagrams/k8s-from-zero-68-dual-stack-egress-multicluster/egress-gateway.svg)

## Multicluster service discovery

The **Multicluster Services API** (MCS) exports a Service from cluster A and imports it in cluster B without copying full cluster state. `ServiceExport` names an existing Service for export; controllers create `ServiceImport` and derived DNS in member clusters. The [MCS concept doc](https://multicluster.sigs.k8s.io/concepts/multicluster-services-api/) defines `clusterset.local` style names; exact suffixes vary slightly by implementation (Submariner, cloud fleet managers, or SIG MCS controllers).

![ServiceExport on cluster A becomes ServiceImport DNS on cluster B.](/diagrams/k8s-from-zero-68-dual-stack-egress-multicluster/multicluster-services.svg)

Typical flow:

1. Cluster A: Service `payments` in namespace `billing`, then `ServiceExport` with `metadata.name: payments` in the same namespace.
2. Cluster B: `ServiceImport` appears (name and namespace match export contract).
3. Client Pod in B calls `payments.billing.svc.clusterset.local` (confirm suffix in your controller docs).

Without installed MCS controllers, applying YAML still teaches field shapes; `kubectl get serviceexport` stays empty of status conditions until the implementation runs. **kind honesty:** two kind clusters with merged kubeconfig contexts are enough to apply export and import manifests and read **expected** status from the spec; end-to-end DNS across docker networks often needs extra Submariner or cloud plumbing not worth a single lab night. Document what you would verify in production: clusterset SAN, trust domain alignment, and whether east-west mesh from part 67 already encrypts intercluster traffic.

GitOps-only alternative: replicate Services and Endpoints with explicit automation and centralized DNS. MCS trades bespoke scripting for CRDs and controller complexity.

### Service types under dual-stack

`ClusterIP` dual-stack behaviour is the focus of this lesson because it is where EndpointSlices and DNS must agree. `NodePort` and `LoadBalancer` Services inherit families from `ipFamilies` but cloud controllers vary: some provision separate IPv4 and IPv6 load balancers, others require annotations per provider. Before changing a production LoadBalancer, read your cloud controller release notes and test health check behaviour on both families.

Headless Services (`clusterIP: None`) still publish A and AAAA records per ready Pod IP. StatefulSets that rely on stable network identity need Pod dual-stack hostname records verified after rollout, not only Service VIP tests from a jump Pod.

### kind resource limits

Dual-stack kind plus two clusters for MCS already stresses laptop RAM. Shrink worker count to one per cluster, delete unused ingress controllers, and skip egress gateway live tests when Cilium is not installed. Honest lab notes beat pretending full Submariner tunnels ran locally when only YAML was applied.

## Cloud and on-prem dual-stack rollout patterns

Teams rarely flip entire fleets to IPv6 overnight. Common patterns:

1. **Dual-stack Services, IPv4-first clients:** publish both clusterIPs but keep legacy apps on IPv4 until libraries support AAAA handling.
2. **IPv6-only Pods behind IPv4 egress NAT:** workloads speak IPv6 internally; egress gateway performs NAT64 or dual-stack SNAT toward partners still on IPv4 allowlists.
3. **PreferDualStack with fallback:** monitor Service events; when only one IP appears, treat it as a CNI or cloud VPC feature flag issue, not an application bug.

Document which upstream load balancers terminate IPv6 and which still require IPv4 health checks. Gateway API status from part 66 should list listener addresses per family when the controller supports it.

### DNS and stub resolver behaviour

Pods use cluster DNS (CoreDNS) which returns A and/or AAAA records based on EndpointSlice addresses. Some musl-based images prefer IPv6 when both exist; others fail on AAAA if the node lacks routes. When curl behaviour surprises you, test explicitly with `-4` and `-6` instead of assuming happy eyeballs match your laptop browser.

## Egress compliance and monitoring

Concentrating egress on gateway nodes lets security teams tap mirrors or forwarders on a small set of interfaces instead of every worker. Pair SNAT policies with **NetworkPolicy or Cilium policy** so only `dept: finance` labels use the gateway; other Pods should not inherit the same source IP by accident.

Log correlation: when a partner sees abuse from your allowlisted IP, you narrow to finance-labelled Pods quickly. Without gateway concentration, every node NAT address complicates abuse response.

For multicloud, egress IPs may live on cloud NAT gateways instead of Kubernetes egress CRDs; the policy object changes but the compliance story stays fixed source IP.

## Mesh, Gateway, and dual-stack interactions

If part 67 mesh spans clusters, validate that intercluster traffic uses the mesh gateway or east-west gateway before layering MCS DNS. Dual-stack meshes must publish both families on gateways or you strand IPv6-only clients. Gateway API listeners from part 66 can terminate public dual-stack LoadBalancers while MCS handles internal payment Service discovery.

## Try it: dual-stack curl, egress SNAT, MCS smoke

### 1. Dual-stack kind

```bash
kind create cluster --name k8s-ep68-a --config kind-dual.yaml
kubectl create namespace k8s-from-zero
kubectl get nodes -o wide
```

If dual-stack create fails on your kind build, fall back to single-stack and still practice `ipFamilyPolicy` behaviour by reading Service events when IPv6 is unavailable.

### 2. Deploy echo

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: echo
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app: echo
  template:
    metadata:
      labels:
        app: echo
    spec:
      containers:
      - name: echo
        image: hashicorp/http-echo:1.0.0
        args: ["-text=ok", "-listen=:8080"]
```

Apply echo Service with `PreferDualStack`. Record clusterIPs:

```bash
kubectl -n k8s-from-zero get svc echo -o jsonpath='{.spec.clusterIPs}{"\n"}'
```

### 3. Test address families

```bash
kubectl -n k8s-from-zero run curl --image=curlimages/curl:8.11.0 --restart=Never -- sleep 3600
kubectl -n k8s-from-zero exec curl -- curl -4 -s --connect-timeout 3 http://echo
kubectl -n k8s-from-zero exec curl -- sh -c 'V6=$(kubectl get svc echo -o jsonpath="{.spec.clusterIPs[1]}"); curl -6 -g -s --connect-timeout 3 "http://[$V6]"' 2>/dev/null || echo "IPv6 skip: client or cluster single-stack"
```

We always saw IPv4 succeed on our dual-stack kind run. IPv6 succeeded only when the second clusterIP existed and curl ran inside a dual-stack Pod.

### 4. Egress gateway (Cilium path)

If Cilium is installed with egress gateway enabled from part 65:

```bash
kubectl label node k8s-ep68-a-worker role=egress-gw --overwrite
kubectl apply -f finance-egress.yaml
kubectl -n k8s-from-zero run finance --image=curlimages/curl --labels=dept=finance -- sleep 3600
kubectl -n k8s-from-zero exec finance -- curl -s --max-time 10 https://ifconfig.me
```

Compare returned IP to `egressIP`. Without Cilium, write expected behaviour in your notes and skip live SNAT.

### 5. MCS documented path

Create second cluster:

```bash
kind create cluster --name k8s-ep68-b
kubectl config use-context kind-k8s-ep68-a
kubectl apply -f payments-service.yaml -f serviceexport-payments.yaml
kubectl config use-context kind-k8s-ep68-b
kubectl apply -f serviceimport-payments.yaml
```

```yaml
apiVersion: multicluster.x-k8s.io/v1alpha1
kind: ServiceExport
metadata:
  name: payments
  namespace: billing
---
apiVersion: multicluster.x-k8s.io/v1alpha1
kind: ServiceImport
metadata:
  name: payments
  namespace: billing
spec:
  type: ClusterSetIP
  ports:
  - port: 443
    protocol: TCP
```

Inspect conditions:

```bash
kubectl get serviceexport,serviceimport -A
```

Without controllers, objects exist without `Accepted` conditions. Production checklist: install MCS implementation, verify clusterset DNS from a client Pod with `dig payments.billing.svc.clusterset.local`.

### 6. EndpointSlice inspection

```bash
kubectl -n k8s-from-zero get endpointslice -l kubernetes.io/service-name=echo -o yaml
```

Confirm `endpoints` entries include `addresses` for each family the Service published. Empty IPv6 slices while IPv4 works usually mean Pod IPAM never allocated v6 addresses.

### 7. Reference manifests for payments MCS

On cluster A:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: payments
  namespace: billing
spec:
  selector:
    app: payments
  ports:
  - port: 443
    targetPort: 8443
---
apiVersion: v1
kind: Pod
metadata:
  name: payments
  namespace: billing
  labels:
    app: payments
spec:
  containers:
  - name: srv
    image: hashicorp/http-echo:1.0.0
    args: ["-listen=:8443", "-text=pay"]
```

Export follows Service presence. On cluster B, client Pod resolves clusterset DNS only when implementation is live; otherwise record **expected** fqdn in design doc.

### 8. Clean up

```bash
kind delete cluster --name k8s-ep68-a
kind delete cluster --name k8s-ep68-b
```

## Design review talking points

When stakeholders ask for multicluster Services, answer with three questions: Is DNS federation or MCS already chosen? Does mesh encrypt intercluster traffic? Do partners require egress allowlisting per cluster or per fleet? Part 67 mesh and part 68 MCS solve different slices; combining them without a diagram invites duplicate gateways.

IPv6-only mobile clients hitting dual-stack Gateways need certificates covering both SAN types where TLS terminates. That is Gateway configuration, not MCS, but dual-stack cutovers fail in obscure TLS warnings if ignored.

## When it goes wrong

- **Service has one clusterIP only.** Nodes or CNI lack IPv6; read Service events and node `podCIDRs`.
- **IPv6 curl times out while IPv4 works.** Client Pod single-stack, missing route to ULA or global IPv6, or firewall on host docker network.
- **Egress policy matches no gateway.** Node labels wrong, Cilium agent not ready, or `egressIP` not configured on interface.
- **MCS DNS NXDOMAIN.** Controllers absent, wrong trust domain, or import in namespace that does not match export name rules.
- **Asymmetric routing after SNAT.** Return traffic bypasses gateway; fix cloud routing and verify Cilium egress node is not also receiving unrelated ingress.
- **PreferDualStack degrades to single family silently.** Some cloud SDNs require explicit enablement per VPC; audit quarterly.
- **EndpointSlice shows IPv4 only.** Pod network single-stack; fix CNI ipam before blaming the Service.
- **Two kind clusters cannot resolve each other.** Expected without Submariner tunnels; MCS lab here is manifest literacy, not production connectivity proof.

## Cheat sheet

| Task | Field or object | Note |
|---|---|---|
| Dual-stack Service | `ipFamilies`, `ipFamilyPolicy` | PreferDualStack |
| Node families | `kubectl get nodes -o wide` | podCIDRs |
| Test IPv4 | `curl -4 http://svc` | ClusterIP |
| Test IPv6 | `curl -6 http://[addr]` | bracket notation |
| Egress SNAT | `CiliumEgressGatewayPolicy` | label gateway nodes |
| Export Service | `ServiceExport` | same name as Service |
| Import Service | `ServiceImport` | ClusterSetIP type |
| MCS DNS | `*.svc.clusterset.local` | impl-specific |
| kind dual-stack | `networking.ipFamily: dual` | check kind version |
| Without MCS | GitOps duplicate | explicit trade |

## Recap

Dual-stack and MCS both demand alignment across nodes, CNI, and DNS; when one layer is single-stack, read Service and EndpointSlice status before chasing application bugs.

Record kind version, whether Cilium egress ran live or as spec-only, and MCS controller presence in your lab notes so the next operator does not interpret NXDOMAIN as a personal failure.

- Dual-stack Services publish up to two clusterIPs when nodes, kube-proxy or replacement, and CNI support both families.
- Egress gateways concentrate outbound SNAT and monitoring on labeled nodes for compliance and partner allowlists.
- MCS exports Services across clusters with explicit Import objects instead of hidden federation magic.
- kind proves Service fields and curl paths; full egress gateway and MCS DNS often need Cilium and multicluster controllers beyond a minimal local cluster pair.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Kubernetes dual-stack documentation](https://kubernetes.io/docs/concepts/services-networking/dual-stack/), [Multicluster Services API](https://multicluster.sigs.k8s.io/), and [Cilium documentation](https://docs.cilium.io/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "curl-dual-stack"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "HTTP client for testing Services from inside a Pod."
      - token: "-4"
        text: "Resolve and connect using IPv4 only."
      - token: "-6"
        text: "Resolve and connect using IPv6 only."
      - token: "-g"
        text: "Disable glob parsing so bracketed IPv6 addresses pass through."
```

```rail
id: "service-ipfamilies"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "ipFamilyPolicy"
        text: "Whether the Service requires or prefers multiple address families."
      - token: "PreferDualStack"
        text: "Allocate IPv4 and IPv6 clusterIPs when the cluster supports both."
      - token: "ipFamilies"
        text: "Ordered list of families for clusterIP assignment."
```

```rail
id: "serviceexport-mcs"
items:
  - kind: "explain"
    label: "Explain this object"
    lines:
      - token: "ServiceExport"
        text: "MCS object marking a Service for export to a ClusterSet."
      - token: "ServiceImport"
        text: "Derived or applied import representing the Service in a peer cluster."
      - token: "ClusterSetIP"
        text: "Import type that participates in clusterset DNS naming."
```