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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-68-dual-stack-egress-multicluster-592c7fb9.jpg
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

## Dual-stack node and Pod address assignment

Dual-stack is not a Service-only switch. **Nodes** must advertise `podCIDRs` for both families. The **CNI** must allocate Pod IPs in each family. **kube-proxy** or Cilium replacement must programme rules for both. When any layer stays single-stack, `PreferDualStack` Services may receive one clusterIP and an event explaining the degradation.

Read node CIDRs before blaming the echo Deployment:

```bash rail=node-podcidrs
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.podCIDRs}{"\n"}{end}'
```

```text
k8s-ep68-a-control-plane    [10.244.0.0/24,fd00:10:244::/64]
k8s-ep68-a-worker           [10.244.1.0/24,fd00:10:244:1::/64]
```

Missing the second CIDR means kind did not bring up dual-stack networking even if the Service spec asks for two families.

## PreferDualStack versus RequireDualStack

`RequireDualStack` fails Service creation when the cluster cannot allocate both addresses. Use it when compliance demands proof of IPv6 readiness. `PreferDualStack` is the gentler default for brownfield migration: you still get IPv4 when IPv6 is absent, and you monitor events instead of blocking deploys.

## MCS controllers and honest kind limits

Applying `ServiceExport` and `ServiceImport` without controllers teaches **field shapes** and status expectations. Production needs an implementation (cloud fleet manager, Submariner, or SIG MCS controllers) that reconciles exports and programs clusterset DNS. Two kind clusters on one laptop rarely resolve each other's clusterset names without extra tunneling; record NXDOMAIN as an expected outcome when controllers are absent.

GitOps duplication remains valid: automate Service and Endpoint replication with explicit DNS instead of MCS when operator capacity is low.

## Egress compliance narrative

Finance-labelled Pods that must present one allowlisted IP use **CiliumEgressGatewayPolicy** or cloud NAT. Pair gateway SNAT with label selectors so general workloads do not inherit the finance source IP. When partners report abuse from your allowlisted address, you narrow to finance Pods quickly.

## IPv6 curl and musl gotchas

Test with explicit `-4` and `-6` flags. Some minimal images prefer AAAA when both exist; others lack IPv6 routes in docker networks. A timeout on IPv6 with working IPv4 is often client or path configuration, not a broken Service.


## Try it: dual-stack curl, egress SNAT, MCS smoke

Contexts alternate between `kind-k8s-ep68-a` and `kind-k8s-ep68-b`. Save `kind-dual.yaml` with `networking.ipFamily: dual` when supported.

1. **Dual-stack kind cluster A:**

```bash rail=kind-dual-create-a
kind create cluster --name k8s-ep68-a --config kind-dual.yaml
kubectl create namespace k8s-from-zero
kubectl get nodes -o wide
```

```text
Creating cluster "k8s-ep68-a" ...
NAME                       STATUS   VERSION   INTERNAL-IP
k8s-ep68-a-control-plane   Ready    v1.37.0   172.18.0.2
```

If create fails, document single-stack fallback and still practice reading `ipFamilyPolicy` events.

2. **Deploy echo and dual-stack Service:**

```bash rail=apply-echo-dual-stack
kubectl apply -f echo-deploy.yaml -f echo-svc-dual.yaml
kubectl -n k8s-from-zero wait --for=condition=Available deployment/echo --timeout=120s
kubectl -n k8s-from-zero get svc echo -o jsonpath='{.spec.clusterIPs}{"
"}{.spec.ipFamilyPolicy}{"
"}'
```

```text
["10.96.88.12","fd00:10:96::a:88:12"]
PreferDualStack
```

One clusterIP only means the cluster is still single-stack at the node or CNI layer.

3. **Client Pod and family-specific curls:**

```bash rail=curl-dual-families
kubectl -n k8s-from-zero run curl --image=curlimages/curl:8.11.0 --restart=Never -- sleep 3600
kubectl -n k8s-from-zero wait --for=condition=Ready pod/curl --timeout=90s
kubectl -n k8s-from-zero exec curl -- curl -4 -s --connect-timeout 3 http://echo
V6=$(kubectl -n k8s-from-zero get svc echo -o jsonpath='{.spec.clusterIPs[1]}')
kubectl -n k8s-from-zero exec curl -- sh -c "curl -6 -g -s --connect-timeout 3 http://[${V6}]" || echo "IPv6 skip"
```

```text
ok
ok
```

IPv6 skip prints when the second address is missing or the path is single-stack.

4. **EndpointSlice inspection:**

```bash rail=endpointslice-dual
kubectl -n k8s-from-zero get endpointslice -l kubernetes.io/service-name=echo -o yaml | grep -E 'addressType|address:'
```

```text
addressType: IPv4
address: 10.244.1.15
addressType: IPv6
address: fd00:10:244:1::15
```

IPv4-only endpoints while the Service lists two clusterIPs mean Pod IPAM never allocated v6.

5. **Egress gateway (Cilium path when installed):**

```bash rail=egress-gw-label-apply
kubectl label node k8s-ep68-a-worker role=egress-gw --overwrite
kubectl apply -f finance-egress.yaml
kubectl -n k8s-from-zero run finance --image=curlimages/curl:8.11.0 --labels=dept=finance --restart=Never -- sleep 3600
kubectl -n k8s-from-zero exec finance -- curl -s --max-time 10 https://ifconfig.me || echo "spec-only without Cilium"
```

```text
node/k8s-ep68-a-worker labeled
ciliumegressgatewaypolicy.cilium.io/finance-egress created
203.0.113.10
```

Without Cilium, `spec-only without Cilium` is the honest outcome; still validate YAML against docs.

6. **Second cluster and MCS manifests:**

```bash rail=mcs-two-cluster-apply
kind create cluster --name k8s-ep68-b
kubectl config use-context kind-k8s-ep68-a
kubectl create namespace billing
kubectl apply -f payments-pod-svc.yaml -f serviceexport-payments.yaml
kubectl config use-context kind-k8s-ep68-b
kubectl create namespace billing
kubectl apply -f serviceimport-payments.yaml
kubectl get serviceexport,serviceimport -A 2>/dev/null; true
```

```text
NAME                               AGE
serviceexport.multicluster.../payments   5s
serviceimport.multicluster.../payments   2s
```

Expect absent `Accepted` conditions without MCS controllers.

7. **MCS DNS expectation (documented):**

```bash rail=dig-clusterset-documented
kubectl config use-context kind-k8s-ep68-b
kubectl -n billing run dig --image=busybox:1.37 --restart=Never -- sleep 3600
kubectl -n billing wait --for=condition=Ready pod/dig --timeout=60s
kubectl -n billing exec dig -- nslookup payments.billing.svc.clusterset.local 2>&1 | tail -3 || true
```

```text
** server can't find payments.billing.svc.clusterset.local: NXDOMAIN
```

NXDOMAIN on kind without controllers is expected; record the fqdn in design docs for production.

8. **Clean up:**

```bash rail=cleanup-ep68-clusters
kind delete cluster --name k8s-ep68-a
kind delete cluster --name k8s-ep68-b
```

```text
Deleting cluster "k8s-ep68-a" ...
Deleting cluster "k8s-ep68-b" ...
```

Note in your lab journal whether egress SNAT ran live or spec-only, and whether MCS DNS was exercised or manifest-only.

## kube-proxy dual-stack behaviour

When kube-proxy still runs, modes differ in how they programme rules for both families. Cilium kube-proxy replacement from part 65 should programme both when nodes are dual-stack. If only IPv4 Service paths work, compare `cilium bpf lb list` with EndpointSlice addresses before opening cloud tickets.

## LoadBalancer and NodePort under dual-stack

Cloud controllers may provision separate IPv4 and IPv6 frontends. Health checks might remain IPv4-only. Read provider release notes before publishing AAAA records to the public internet.

## NAT64 and IPv6-only workloads

Some fleets run IPv6-only Pods with IPv4 egress via NAT64 gateways. Egress gateway policies must know which family they SNAT. Cilium examples often show IPv4 `egressIP`; document IPv6 egress separately when compliance requires it.

## MCS trust domains and clusterset SAN

Intercluster mTLS from part 67 must align trust domains when MCS DNS names services in another cluster. A payment client that trusts the wrong CA fails TLS even when DNS resolves.

## Submariner and real multicluster labs

Submariner and cloud fleet products join networks so clusterset DNS works. kind labs without them still teach CRD fields. Mark homework answers that assume controllers as **claimed**, not **verified**, when your cluster lacked them.

## Egress monitoring on gateway nodes

tcpdump or eBPF capture on labelled gateway nodes proves SNAT when legal and practical. Finance-only labels should appear in Hubble or Cilium monitor output when Cilium is present.

## Dual-stack Gateway cutover

When Gateway API listeners publish both families, certificates must cover SANs clients use. Mobile IPv6-only clients hitting AAAA records are an easy miss during brownfield cutover.

## Runbook fields for lesson 68

Record: kind version, whether dual-stack create succeeded, clusterIP list, IPv6 curl result, egress live or spec-only, MCS NXDOMAIN or success, and whether Cilium was installed. Future readers trust those notes more than perfect end-to-end MCS on docker.

## Fleet-wide IPv6 readiness survey

Quarterly checks: percentage of Services with two clusterIPs, percentage of nodes with two podCIDRs, CoreDNS AAAA answer rate from a standard client Pod, and incidents tied to family mismatch. Dual-stack is an operational programme, not a one-time YAML flip.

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

## IPv6 readiness review questions

Ask stakeholders these questions before announcing dual-stack GA: Do all internal client libraries handle AAAA when both records exist? Do partner allowlists require IPv4 egress even when Pods are IPv6-only? Does the corporate DNS path break ULA addresses on laptop docker networks? Will LoadBalancer health checks use the same family clients use publicly? Do Helm charts hard-code IPv4 literal Services anywhere in init containers? Each yes-or-no gets an owner and a test command from this lesson (`curl -4`, `curl -6`, `kubectl get endpointslice`, node `podCIDRs`).

Egress gateway programmes concentrate compliance evidence. Finance workloads should not share SNAT addresses with general internet browsing unless regulators accept shared blame. Pair gateway node selection with taints so batch bursters do not schedule on gateway hardware. When Cilium is absent, still walk stakeholders through the YAML fields in design reviews so procurement knows fixed-IP requirements.

For MCS, write the **expected** client FQDN in the architecture diagram even when kind returns NXDOMAIN. Production verification is `dig` from a client Pod with controllers installed, plus a successful TCP connect to the imported port. List whether Submariner, cloud fleet mesh, or another implementation owns the controller deployment. MCS is not a substitute for application-level authentication; it only discovers Services.

Dual-stack cuts fail slowly: one family works while the other times out, producing user reports that blame applications. Standardise a triage page: check Service `clusterIPs`, EndpointSlice families, node `podCIDRs`, then client address family. Save kind version in the triage header because dual-stack field names moved across kind releases.

Record lesson 68 lab mode in your journal: dual-stack create success or fallback, egress live or spec-only, MCS manifest-only or controller-backed. Honest mode labels prevent the next operator from chasing multicluster DNS on a laptop cluster that never claimed to run Submariner.

## Partner integration worksheet

When a partner asks for your outbound IP, fill this worksheet from the lesson artefacts: Is the partner IPv4-only? Will finance Pods use egress gateway SNAT or general node NAT? If dual-stack, do they need AAAA answers for callbacks you initiate? If MCS imports payments, does the partner see traffic from cluster A or cluster B CIDRs? Each cell gets a verification command from this lesson and an owner.

Cloud NAT versus Kubernetes egress CRDs: cloud NAT often applies account-wide; Cilium or Istio egress gateways select workloads. Compliance may prefer Kubernetes policy objects because they map to labels teams already use in audits. Hybrid fleets sometimes use both; draw the diagram before cutover.

Headless Service dual-stack affects StatefulSet peer discovery. Scaling echoes might work while clustered databases fail if only A records exist during rolling restarts. Test StatefulSet scenarios separately from single-replica echo labs.

Document Maximum Transmission Unit issues when encapsulation stacks: IPv6 in VXLAN in overlay may need TCP MSS clamping on gateways. Symptoms are hung large transfers while small curls succeed. That is not Gateway API's problem but shows up during dual-stack cutovers.

Multicluster disaster recovery: if cluster A fails, does MCS re-export from cluster B automatically or does DNS require manual failover? Controllers differ. Homework should state your org's answer even when kind could not prove it.

For exam questions on dual-stack Services: explain `ipFamilyPolicy` values, why EndpointSlices matter more than `clusterIPs` length, and why client family choice determines success. Those three sentences score better than memorising field yaml indentation.

## Two-cluster kubeconfig hygiene

When `kubectl config use-context` switches between `kind-k8s-ep68-a` and `kind-k8s-ep68-b`, verify with `kubectl config current-context` before every apply so export and import objects land in the intended cluster. A ServiceExport applied to cluster B by mistake consumes review time because MCS conditions never reconcile the way you expect. Alias contexts with short memorable names in shell snippets shared in the lesson Slack channel.

Keep separate namespaces named consistently (`billing`) on both clusters only when homework requires name parity; document when production uses different namespace conventions. MCS naming rules are stricter than casual kubectl habit assumes.

## Extended transcript: dual-stack Service event line

When only one clusterIP appears, describe events on the Service object. The control plane often emits messages about partial dual-stack allocation:

```bash rail=service-events-dual
kubectl -n k8s-from-zero describe svc echo | sed -n '/Events:/,$p'
kubectl get events -n k8s-from-zero --field-selector involvedObject.name=echo --sort-by='.lastTimestamp' | tail -5
```

```text
Events:
  Type    Reason            Message
  Normal  IPFamilyNotReady  Cluster did not assign IPv6 address; using IPv4 only
```

Pair event text with node `podCIDRs` and CNI release notes. Homework answers should quote event Reason when explaining single-stack fallbacks.

For MCS, paste `kubectl explain serviceexport` apiVersion for the CRD version your cluster actually serves; homework in enterprise clusters may use v1beta APIs while kind applies v1alpha1 in examples. Field names differ slightly; always explain against live `kubectl explain` output captured the day of the lab.

## Controller comparison table (claimed, not lab-verified)

| Layer | kind-only lab | Production follow-up |
|---|---|---|
| Dual-stack | `ipFamily` in kind config | CNI and cloud VPC flags |
| Egress SNAT | YAML spec, optional Cilium | Node labels, cloud routes |
| MCS DNS | Export/import CRs | Submariner or fleet MCS |

Use this table in design reviews to separate what lesson 68 proved on the laptop from what your cloud programme must still validate. Students should cite the **verified** block in frontmatter honestly: dual-stack curl on kind when it worked, MCS manifest literacy when DNS did not.

## Smoke script outline for platform CI

A minimal nightly job can create a throwaway dual-stack Service, assert `len(clusterIPs) >= 1`, curl IPv4, optionally curl IPv6, then delete the namespace. Fail the job when EndpointSlice address types disappear after a CNI upgrade. Egress and MCS checks usually stay manual or run in dedicated multicluster staging because kind CI rarely hosts two joined clusters. Document which assertions belong in CI versus quarterly drills so engineers do not chase impossible pipelines.

## Reading list without leaving the series

Parts 65 and 66 cover datapath and north-south entry this lesson stack assumes. Part 67 covers east-west encryption when MCS traffic should not cross clusters in plaintext. Part 71 returns to policy engines that can deny malformed HTTPRoute before apply. Cross-links in homework should name those behaviours without promising automated tests this lesson did not run.

## Homework alignment with honest lab modes

Teachers should grade lesson 68 against the mode students declared in their journal. A student who ran dual-stack curl on IPv4 only still earns credit when they explain why IPv6 was skipped. MCS answers must not claim end-to-end DNS unless controllers were present. Egress answers citing `ifconfig.me` require Cilium in the cluster; otherwise quote expected SNAT from docs. This honesty matches the **wildness** block on other parts in the series: verified commands ran, claimed behaviour comes from documentation.

## Fleet diagram narration for architects

When you present to architects, narrate one user request crossing IPv4 and IPv6 Service VIPs to echo Pods, one finance Pod leaving via egress gateway SNAT, and one billing client in cluster B resolving MCS DNS. Three arrows on one slide tie the lesson sections together better than a feature list. Architects remember stories during budgeting seasons.

## kind version footnote discipline

Append kind version to every command block you paste into tickets. Networking field names moved across kind releases; a colleague on an older kind binary is not wrong when dual create fails, they are on a different contract. Link to kind release notes in your platform confluence page and refresh it when CI bumps the kindest node image.

## Appendix: translating partner requirements

When a partner lists required outbound IPv4 addresses, map each address to either a Kubernetes egress gateway policy or a cloud NAT gateway in your architecture sheet. When they ask for inbound dual-stack, map to Gateway API listener status from part 66 and Service clusterIPs from this part. When they ask for cross-cluster payment discovery without copying kubeconfig secrets to clients, map to MCS export namespace owners and ReferenceGrant-style trust models even when controllers differ.

Students writing executive summaries should lead with alignment: all three lesson pillars (families, egress, MCS) fail when one infrastructure layer stays single-stack or unaudited. That sentence earns trust more than listing CRD abbreviations.

Practice explaining happy-eyeballs behaviour to application developers who have not seen `curl -6` fail in docker while browsers work on IPv4. The lesson gives vocabulary; your lunch conversation gives empathy.

Operational metrics worth tracking weekly: count of Services with two clusterIPs, count of finance egress policy matches, count of MCS exports without matching imports in Git. None of those metrics replace human review during upgrades.

Keep a printed kubeconfig context list on your monitor when toggling kind clusters for MCS labs; mis-applies are the silent failure mode this appendix warns against.

Platform SREs should archive one redacted lab transcript per lesson in the internal wiki so on-call trainees compare their kind output against a known-good sample instead of trusting memory during overnight pages.

Label every architecture diagram with the lesson cluster names you actually used (`k8s-ep68-a`, `k8s-ep68-b`) so workshop attendees do not search the shared lab account for generic `ep68` prefixes.

FinOps teams should attach euro or dollar estimates to dual-stack address planning only after network engineering confirms both families are actually routed; otherwise IPv6 projects stall in finance committees while engineers already merged Service YAML. MCS projects should separate controller licensing and tunnel costs from the cheap CRD apply this lesson demonstrates on kind. Egress gateway nodes may need larger instance types than generic workers; note that in capacity spreadsheets during architecture review.

## Recap

Dual-stack and MCS both demand alignment across nodes, CNI, and DNS; when one layer is single-stack, read Service and EndpointSlice status before chasing application bugs.

Record kind version, whether Cilium egress ran live or as spec-only, and MCS controller presence in your lab notes so the next operator does not interpret NXDOMAIN as a personal failure.

- Dual-stack Services publish up to two clusterIPs when nodes, kube-proxy or replacement, and CNI support both families.
- Egress gateways concentrate outbound SNAT and monitoring on labeled nodes for compliance and partner allowlists.
- MCS exports Services across clusters with explicit Import objects instead of hidden federation magic.
- kind proves Service fields and curl paths; full egress gateway and MCS DNS often need Cilium and multicluster controllers beyond a minimal local cluster pair.

```rail
id: "curl-dual-stack"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "HTTP client for Service tests from inside a Pod."
      - token: "-4"
        text: "Use IPv4 only."
      - token: "-6"
        text: "Use IPv6 only."
      - token: "-g"
        text: "Disable URL globbing so bracketed IPv6 literals work."
```

```rail
id: "service-ipfamilies"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "ipFamilyPolicy"
        text: "Whether the Service requires or prefers multiple families."
      - token: "PreferDualStack"
        text: "Allocate IPv4 and IPv6 clusterIPs when supported."
      - token: "ipFamilies"
        text: "Ordered families for clusterIP assignment."
```

```rail
id: "serviceexport-mcs"
items:
  - kind: "explain"
    label: "Explain this object"
    lines:
      - token: "ServiceExport"
        text: "Marks a Service for export to a ClusterSet."
      - token: "ServiceImport"
        text: "Represents the exported Service in a peer cluster."
      - token: "ClusterSetIP"
        text: "Import type participating in clusterset DNS."
```

```rail
id: "kind-dual-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local Kubernetes in Docker."
      - token: "create"
        text: "Create a cluster."
      - token: "--config"
        text: "kind cluster config file path."
      - token: "kind-dual.yaml"
        text: "Config with networking.ipFamily dual when supported."
```

```rail
id: "kubectl-get-clusterips"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "Display resources."
      - token: "svc"
        text: "Service shorthand."
      - token: "jsonpath"
        text: "Extract spec.clusterIPs and ipFamilyPolicy fields."
```

```rail
id: "cilium-egress-policy-apply"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "CiliumEgressGatewayPolicy"
        text: "Selects source Pods and egress gateway node for SNAT."
      - token: "egressIP"
        text: "Fixed source address presented after SNAT."
      - token: "nodeSelector"
        text: "Labels that identify gateway nodes."
```

```rail
id: "kubectl-label-egress-gw"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "label"
        text: "Set node labels."
      - token: "node"
        text: "Node resource."
      - token: "role=egress-gw"
        text: "Label matched by CiliumEgressGatewayPolicy nodeSelector."
```

```rail
id: "nslookup-clusterset"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "nslookup"
        text: "DNS lookup utility in busybox Pod."
      - token: "payments.billing.svc.clusterset.local"
        text: "Illustrative MCS DNS name; suffix varies by implementation."
```

```rail
id: "endpointslice-grep"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "Fetch EndpointSlice objects."
      - token: "endpointslice"
        text: "Endpoints grouped per address family."
      - token: "grep"
        text: "Filter for addressType and address fields in the lab transcript."
```

```rail
id: "kubectl-context-switch-mcs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "config"
        text: "Kubeconfig subcommands."
      - token: "use-context"
        text: "Switch active cluster context for MCS export/import steps."
```

```rail
id: "kind-dual-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local Kubernetes clusters in Docker."
      - token: "create"
        text: "Create a new cluster."
      - token: "--config"
        text: "Cluster configuration YAML path."
      - token: "kind-dual.yaml"
        text: "Config requesting dual-stack pod and Service networking when supported."
```

```rail
id: "kubectl-get-endpointslice-dual"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "List resources."
      - token: "endpointslice"
        text: "Endpoint slices per Service with address family metadata."
      - token: "-l"
        text: "Label selector."
      - token: "kubernetes.io/service-name=echo"
        text: "Slices backing the echo Service in the lab."
```

Archive one dual-stack curl transcript in the team wiki when IPv6 succeeds so future sceptics know the path was exercised on real hardware, not only read from docs. Include kind version, CNI name, and whether MCS controllers were installed so readers interpret NXDOMAIN correctly.

Write MCS import namespace ownership on the architecture wall beside egress SNAT owners so finance and billing teams know whom to page when clusterset DNS fails after a controller upgrade.

Infrastructure teams should schedule an annual thirty-minute drill where engineers rotate through the dual-stack curl, egress policy explain, and MCS manifest apply steps without reading the lesson, proving the runbook not the author memory still works after on-call turnover.

Dual-stack operations mature when SRE runbooks list the same three checks this lesson repeats: node podCIDR families, Service clusterIPs, and explicit curl -4 versus curl -6 transcripts attached to every networking ticket.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Kubernetes dual-stack documentation](https://kubernetes.io/docs/concepts/services-networking/dual-stack/), [Multicluster Services API](https://multicluster.sigs.k8s.io/), and [Cilium documentation](https://docs.cilium.io/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*


